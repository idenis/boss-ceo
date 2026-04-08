'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { DEFAULT_BLOCKS, CATEGORY_LABELS, getCategoryMeta, SOURCE_PLATFORMS } from '@/lib/prompts/blocks';
import { VARIABLE_OPTIONS } from '@/lib/prompts/variables';
import { getAppSuggestions, getAgentSuggestions, getWorkflowSuggestions, getAppKeywords } from '@/lib/prompts/factory-suggestions';
import { compile, enhance, runPrompt } from '@/lib/prompts/compiler';
import { useAnthropicKey } from '@/lib/use-anthropic-key';
import { AnthropicBanner } from '@/lib/anthropic-banner';
import type { PromptBlockDefinition, PromptBlockInstance, PromptMode, BlockCategory } from '@/lib/prompts/types';

type View = 'composer' | 'enhance' | 'test' | 'factory' | 'library';
type FactoryType = 'app' | 'agent' | 'workflow' | 'skill' | 'playbook' | 'integration';

interface PromptVersion {
  versionNumber: number;
  blocks: PromptBlockInstance[];
  mode: PromptMode;
  changelog?: string;
  tokenEstimate: number;
  createdAt: string;
}

interface PromptComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

interface SavedPrompt {
  id: string;
  name: string;
  mode: PromptMode;
  blocks: PromptBlockInstance[];
  createdAt: string;
  updatedAt: string;
  versions?: PromptVersion[];
  comments?: PromptComment[];
  currentVersion?: number;
}

function uid() { return 'blk-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7); }

export default function PromptManagerPage() {
  const { user, hasKey, loading: authLoading } = useAnthropicKey();
  const [view, setView] = useState<View>('composer');
  const [blocks, setBlocks] = useState<PromptBlockInstance[]>([]);
  const [promptMode, setPromptMode] = useState<PromptMode>('enterprise');
  const [previewMode, setPreviewMode] = useState<'structured' | 'raw' | 'json'>('structured');
  const [showGuide, setShowGuide] = useState(false);
  const [collapsedBlocks, setCollapsedBlocks] = useState<Set<string>>(new Set());
  const [collapseAll, setCollapseAll] = useState(false);
  const [blockFilter, setBlockFilter] = useState('');

  const toggleCollapse = (id: string) => {
    setCollapsedBlocks(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleCollapseAll = () => {
    if (collapseAll) {
      setCollapsedBlocks(new Set());
    } else {
      setCollapsedBlocks(new Set(blocks.map(b => b.id)));
    }
    setCollapseAll(!collapseAll);
  };

  // Custom blocks + categories
  const [customBlocks, setCustomBlocks] = useState<PromptBlockDefinition[]>([]);
  const [customCategories, setCustomCategories] = useState<Record<string, { label: string; icon: string; color: string; description?: string }>>({});
  const [showNewBlock, setShowNewBlock] = useState(false);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCatKey, setNewCatKey] = useState('');
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('📦');
  const [newCatColor, setNewCatColor] = useState('#2563EB');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [editingCatKey, setEditingCatKey] = useState<string | null>(null);
  const [newBlockLabel, setNewBlockLabel] = useState('');
  const [newBlockContent, setNewBlockContent] = useState('');
  const [newBlockCategory, setNewBlockCategory] = useState<BlockCategory>('constraints');
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);

  // Saved prompts library
  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>([]);
  const [promptName, setPromptName] = useState('');
  const [currentPromptId, setCurrentPromptId] = useState<string | null>(null);

  // Load custom blocks + saved prompts + guide preference from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cb = localStorage.getItem('boss_custom_blocks');
    if (cb) setCustomBlocks(JSON.parse(cb));
    const cc = localStorage.getItem('boss_custom_categories');
    if (cc) setCustomCategories(JSON.parse(cc));
    const sp = localStorage.getItem('boss_saved_prompts');
    if (sp) setSavedPrompts(JSON.parse(sp));
    const guided = localStorage.getItem('boss_prompt_guided');
    if (!guided) setShowGuide(true);
  }, []);

  // Persist custom blocks + categories
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('boss_custom_blocks', JSON.stringify(customBlocks));
  }, [customBlocks]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('boss_custom_categories', JSON.stringify(customCategories));
  }, [customCategories]);

  // Persist saved prompts
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('boss_saved_prompts', JSON.stringify(savedPrompts));
  }, [savedPrompts]);

  // Save custom block
  const saveCustomBlock = () => {
    if (!newBlockLabel.trim() || !newBlockContent.trim()) return;
    if (editingBlockId) {
      setCustomBlocks(prev => prev.map(b => b.id === editingBlockId ? { ...b, label: newBlockLabel, contentTemplate: newBlockContent, category: newBlockCategory } : b));
      setEditingBlockId(null);
    } else {
      const cid = Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      setCustomBlocks(prev => [...prev, {
        id: 'custom-' + cid,
        key: 'custom-' + cid,
        label: newBlockLabel,
        category: newBlockCategory,
        contentTemplate: newBlockContent,
        description: 'Custom block',
        defaultWeight: 7,
        isSystem: false,
        isLocked: false,
      }]);
    }
    setNewBlockLabel('');
    setNewBlockContent('');
    setShowNewBlock(false);
  };

  const editCustomBlock = (block: PromptBlockDefinition) => {
    setNewBlockLabel(block.label);
    setNewBlockContent(block.contentTemplate);
    setNewBlockCategory(block.category);
    setEditingBlockId(block.id);
    setShowNewBlock(true);
  };

  const deleteCustomBlock = (id: string) => {
    setCustomBlocks(prev => prev.filter(b => b.id !== id));
  };

  // Save current prompt with version tracking
  const [changelogInput, setChangelogInput] = useState('');
  const [showVersions, setShowVersions] = useState<string | null>(null);
  const [showComments, setShowComments] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');

  const savePrompt = () => {
    const name = promptName || `Prompt ${savedPrompts.length + 1}`;
    const tokenEst = compiled.tokenEstimate;

    if (currentPromptId) {
      setSavedPrompts(prev => prev.map(p => {
        if (p.id !== currentPromptId) return p;
        const versions = p.versions || [];
        const newVersion: PromptVersion = {
          versionNumber: versions.length + 1,
          blocks: [...p.blocks], // snapshot of PREVIOUS state
          mode: p.mode,
          changelog: changelogInput || `Updated ${new Date().toLocaleTimeString()}`,
          tokenEstimate: tokenEst,
          createdAt: new Date().toISOString(),
        };
        return {
          ...p,
          name,
          mode: promptMode,
          blocks: [...blocks],
          updatedAt: new Date().toISOString(),
          versions: [...versions, newVersion],
          currentVersion: versions.length + 1,
        };
      }));
      setChangelogInput('');
    } else {
      const id = 'prompt-' + Date.now();
      const firstVersion: PromptVersion = {
        versionNumber: 1,
        blocks: [...blocks],
        mode: promptMode,
        changelog: 'Initial version',
        tokenEstimate: tokenEst,
        createdAt: new Date().toISOString(),
      };
      setSavedPrompts(prev => [{
        id, name, mode: promptMode, blocks: [...blocks],
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        versions: [firstVersion], currentVersion: 1, comments: [],
      }, ...prev]);
      setCurrentPromptId(id);
    }
    setPromptName(name);
  };

  const restoreVersion = (promptId: string, version: PromptVersion) => {
    setBlocks(version.blocks.map(b => ({ ...b })));
    setPromptMode(version.mode);
    setCurrentPromptId(promptId);
    const p = savedPrompts.find(pr => pr.id === promptId);
    if (p) setPromptName(p.name);
    setView('composer');
    setShowVersions(null);
  };

  const addPromptComment = (promptId: string) => {
    if (!commentInput.trim()) return;
    setSavedPrompts(prev => prev.map(p => {
      if (p.id !== promptId) return p;
      const comments = p.comments || [];
      return {
        ...p,
        comments: [...comments, {
          id: 'cmt-' + Date.now(),
          author: user?.email || 'You',
          text: commentInput,
          createdAt: new Date().toISOString(),
        }],
      };
    }));
    setCommentInput('');
  };

  const deleteComment = (promptId: string, commentId: string) => {
    setSavedPrompts(prev => prev.map(p => {
      if (p.id !== promptId) return p;
      return { ...p, comments: (p.comments || []).filter(c => c.id !== commentId) };
    }));
  };

  const loadPrompt = (prompt: SavedPrompt) => {
    setBlocks(prompt.blocks.map(b => ({ ...b })));
    setPromptMode(prompt.mode);
    setPromptName(prompt.name);
    setCurrentPromptId(prompt.id);
    setView('composer');
  };

  const deletePrompt = (id: string) => {
    setSavedPrompts(prev => prev.filter(p => p.id !== id));
    if (currentPromptId === id) { setCurrentPromptId(null); setPromptName(''); }
  };

  const clonePrompt = (prompt: SavedPrompt) => {
    const id = 'prompt-' + Date.now();
    setSavedPrompts(prev => [{ ...prompt, id, name: prompt.name + ' (copy)', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, ...prev]);
  };

  // Import & Analyze
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importName, setImportName] = useState('');
  const [importSource, setImportSource] = useState('');
  const [importModel, setImportModel] = useState('');
  const [importUrl, setImportUrl] = useState('');
  const [importNotes, setImportNotes] = useState('');
  const [importAnalyzing, setImportAnalyzing] = useState(false);
  const [importResult, setImportResult] = useState<{ blocks: PromptBlockDefinition[]; summary: string; detectedSource?: string } | null>(null);

  const analyzeImportedPrompt = async () => {
    if (!importText.trim()) return;
    setImportAnalyzing(true);
    setImportResult(null);
    try {
      const result = await runPrompt({
        prompt: `Analyze this prompt and extract its modular components. Break it into reusable blocks.

PROMPT TO ANALYZE:
${importText.slice(0, 6000)}

${importSource ? `USER SAYS SOURCE IS: ${importSource}` : 'SOURCE NOT PROVIDED — try to detect where this prompt was likely created or intended for.'}

Return ONLY a JSON object:
{
  "summary": "One-sentence description of what this prompt does",
  "detectedSource": "If user didn't provide source, your best guess: chatgpt|claude|gemini|copilot|perplexity|mistral|grok|meta|boss|custom — based on prompt style, formatting, conventions",
  "blocks": [
    {
      "label": "Short block name (e.g., 'Expert Coder Role')",
      "category": "Any descriptive category string. Common ones: role, objective, constraints, platform_rules, architecture, features, execution, security, observability, testing, output, style, guardrails. But you can create NEW categories if the prompt contains patterns that don't fit existing ones (e.g., 'memory_management', 'tool_usage', 'persona', 'tone', 'examples', 'chain_of_thought', 'context_window', 'error_handling', 'data_format', 'ethical_rules'). Be specific and descriptive.",
      "content": "The extracted text for this block",
      "weight": 7
    }
  ]
}

Rules:
- Extract as many blocks as needed — no artificial limit. A complex enterprise prompt might have 20+ blocks.
- Each block should be a reusable, self-contained instruction
- Categories are OPEN — create new ones when the content warrants it
- Preserve the original language and intent
- Weight 1-10: 10=critical, 7=important, 4=nice-to-have
- If the prompt has examples, extract them as an "examples" category block
- If it has chain-of-thought instructions, use "chain_of_thought" category
- If it has tool/function definitions, use "tool_usage" category`,
        provider: 'anthropic',
        maxTokens: 4000,
      });

      const jsonMatch = result.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        const sourceInfo = {
          platform: importSource || parsed.detectedSource || 'custom',
          model: importModel || undefined,
          url: importUrl || undefined,
          author: user?.email || undefined,
          importedAt: new Date().toISOString(),
          notes: importNotes || undefined,
        };

        setImportResult({
          summary: parsed.summary || '',
          detectedSource: parsed.detectedSource,
          blocks: (parsed.blocks || []).map((b: any, i: number) => ({
            id: 'import-' + Date.now() + '-' + i,
            key: 'import-' + Date.now() + '-' + i,
            label: b.label || `Block ${i + 1}`,
            category: b.category || 'constraints',
            contentTemplate: b.content || '',
            description: 'Imported from ' + (importSource || parsed.detectedSource || 'external prompt'),
            defaultWeight: b.weight || 7,
            isSystem: false,
            isLocked: false,
            source: sourceInfo,
          })),
        });

        // Auto-detect source if user didn't provide one
        if (!importSource && parsed.detectedSource) {
          setImportSource(parsed.detectedSource);
        }
      }
    } catch (err: any) {
      alert('Analysis failed: ' + err.message);
    }
    setImportAnalyzing(false);
  };

  const saveImportedPrompt = () => {
    if (!importText.trim()) return;
    const name = importName || `Imported ${savedPrompts.length + 1}`;
    const importedBlocks: PromptBlockInstance[] = importResult?.blocks.map((b, i) => ({
      id: uid(),
      definitionId: b.id,
      category: b.category,
      label: b.label,
      content: b.contentTemplate,
      sortOrder: i,
      weight: b.defaultWeight,
      enabled: true,
      locked: false,
      required: false,
    })) || [{
      id: uid(),
      category: 'constraints' as BlockCategory,
      label: 'Full Prompt',
      content: importText,
      sortOrder: 0,
      weight: 8,
      enabled: true,
      locked: false,
      required: false,
    }];

    const id = 'prompt-' + Date.now();
    setSavedPrompts(prev => [{
      id, name, mode: promptMode, blocks: importedBlocks,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }, ...prev]);

    setShowImport(false);
    setImportText('');
    setImportName('');
    setImportResult(null);
  };

  const saveBlockToLibrary = (block: PromptBlockDefinition) => {
    const ts = Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    setCustomBlocks(prev => [...prev, { ...block, id: 'custom-' + ts, key: 'custom-' + ts }]);
  };

  const [showHelp, setShowHelp] = useState(false);

  const helpContent: Record<View, { title: string; tips: string[] }> = {
    composer: {
      title: 'Composer Help',
      tips: [
        'Click blocks from the left library to add them to your prompt canvas',
        'Drag the weight slider (1-10) to control how strongly each block influences the output',
        'Click the green dot ● to enable/disable a block without removing it',
        'Click 💾 on any canvas block to save it as a reusable custom block',
        'Use {{variable}} syntax in blocks for dynamic content',
        'The right panel shows your compiled prompt in real-time with token estimate',
        'Warnings appear if your prompt is missing key blocks (role, output format)',
        'Name your prompt and click Save to add it to your Library',
      ],
    },
    library: {
      title: 'Library Help',
      tips: [
        'Your saved prompts and custom blocks are stored here',
        'Click "Import & Analyze" to paste a prompt from ChatGPT, Claude, or any LLM',
        'AI auto-detects the source platform and extracts reusable blocks with categories',
        'Clone any prompt to create a variation without changing the original',
        'Custom blocks appear in the Composer library, organized by category',
        'Categories are dynamic — the AI can create new ones during analysis',
        'Each imported block tracks its source (platform, model, URL)',
      ],
    },
    enhance: {
      title: 'Enhance Help',
      tips: [
        'Paste any raw prompt and get 4 enhanced versions instantly',
        'Safe: conservative, well-guarded, includes validation steps',
        'Bold: confident, decisive, action-oriented',
        'Experimental: creative, boundary-pushing, unconventional',
        'Enterprise: governance-compliant, auditable, with security/observability',
        'Each variant is a complete, usable prompt — not just a summary',
        'Copy any variant to use directly or load into the Composer',
      ],
    },
    test: {
      title: 'Test Lab Help',
      tips: [
        'Run any prompt against your Anthropic API key to see the output',
        'Load the compiled prompt from Composer with one click',
        'See latency, token count (in/out), and estimated cost per run',
        'Save runs with a name for later recall and comparison',
        'Open a saved run to see the full prompt and output',
        'Click "Edit & Re-run" to modify and test again',
        'Token usage is tracked across all runs (resettable)',
      ],
    },
    factory: {
      title: 'Factory Help',
      tips: [
        'App Factory: generates a full build prompt (architecture, data model, APIs, UI)',
        'Agent Factory: generates an agent system prompt (role, tools, personality, governance)',
        'Workflow Factory: generates a workflow definition (trigger, steps, outputs)',
        'Fill in the form fields and click Generate',
        'Generated prompts can be tested in Test Lab or copied to clipboard',
        'Use these as starting points — customize further in the Composer',
      ],
    },
  };

  const dismissGuide = () => {
    setShowGuide(false);
    localStorage.setItem('boss_prompt_guided', 'true');
  };

  // All blocks = system + custom
  const allBlocks = useMemo(() => [...DEFAULT_BLOCKS, ...customBlocks], [customBlocks]);

  // Merge custom categories into the lookup
  const getCatMeta = (cat: string) => {
    if (customCategories[cat]) return customCategories[cat];
    return getCategoryMeta(cat);
  };

  // All category keys (system + custom + from blocks)
  const allCategoryKeys = useMemo(() => {
    const keys = new Set([...Object.keys(CATEGORY_LABELS), ...Object.keys(customCategories)]);
    allBlocks.forEach(b => keys.add(b.category));
    return [...keys];
  }, [customCategories, allBlocks]);

  const saveCategory = () => {
    const key = editingCatKey || newCatKey.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    if (!key || !newCatLabel) return;
    setCustomCategories(prev => ({ ...prev, [key]: { label: newCatLabel, icon: newCatIcon, color: newCatColor, description: newCatDesc } }));
    setShowNewCategory(false);
    setNewCatKey(''); setNewCatLabel(''); setNewCatIcon('📦'); setNewCatColor('#2563EB'); setNewCatDesc('');
    setEditingCatKey(null);
  };

  const deleteCategory = (key: string) => {
    if (CATEGORY_LABELS[key]) { alert('Cannot delete system categories'); return; }
    if (customBlocks.some(b => b.category === key)) { alert('Cannot delete — blocks use this category. Reassign them first.'); return; }
    setCustomCategories(prev => { const next = { ...prev }; delete next[key]; return next; });
  };

  const editCategory = (key: string) => {
    const meta = getCatMeta(key);
    setEditingCatKey(key);
    setNewCatKey(key);
    setNewCatLabel(meta.label);
    setNewCatIcon(meta.icon);
    setNewCatColor(meta.color);
    setNewCatDesc((customCategories[key] as any)?.description || '');
    setShowNewCategory(true);
  };

  // Prompt sharing
  const [showSharePrompt, setShowSharePrompt] = useState<string | null>(null);
  const [shareComment, setShareComment] = useState('');

  const sharePrompt = async (promptId: string) => {
    const prompt = savedPrompts.find(p => p.id === promptId);
    if (!prompt) return;
    // Save to Supabase boss_projects for sharing
    try {
      const { supabase } = await import('@/lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { alert('Sign in to share prompts'); return; }
      const compiled = compile({ blocks: prompt.blocks, mode: prompt.mode, platform: 'boss_ceo' });
      const { data, error } = await supabase.from('boss_projects').insert({
        user_id: session.user.id,
        app: 'prompts',
        title: prompt.name,
        content: {
          type: 'shared_prompt',
          blocks: prompt.blocks,
          mode: prompt.mode,
          compiledText: compiled.compiledText,
          tokenEstimate: compiled.tokenEstimate,
          comments: shareComment ? [{ text: shareComment, author: session.user.email, createdAt: new Date().toISOString() }] : [],
        },
        is_public: true,
      }).select('id').single();
      if (error) throw error;
      // Generate short link
      const shareRes = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ captureId: data.id, expiry: 'never' }),
      });
      const shareData = await shareRes.json();
      const url = shareData.shortUrl || `${window.location.origin}/prompts/view/${data.id}`;
      await navigator.clipboard.writeText(url);
      alert('Prompt shared! Short link copied: ' + url);
      setShowSharePrompt(null);
      setShareComment('');
    } catch (err: any) {
      alert('Share failed: ' + err.message);
    }
  };

  // Enhance state
  const [enhanceInput, setEnhanceInput] = useState('');
  const [enhanceResult, setEnhanceResult] = useState<any>(null);
  const [enhancing, setEnhancing] = useState(false);

  // Test Lab state
  const [testPrompt, setTestPrompt] = useState('');
  const [testOutput, setTestOutput] = useState('');
  const [testMeta, setTestMeta] = useState<any>(null);
  const [testing, setTesting] = useState(false);
  const [testRunName, setTestRunName] = useState('');
  const [savedRuns, setSavedRuns] = useState<{ id: string; name: string; prompt: string; output: string; meta: any; createdAt: string }[]>([]);
  const [showRuns, setShowRuns] = useState(false);
  const [tokenUsage, setTokenUsage] = useState<{ totalIn: number; totalOut: number; totalCost: number; runCount: number }>({ totalIn: 0, totalOut: 0, totalCost: 0, runCount: 0 });

  // Load/persist token usage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const tu = localStorage.getItem('boss_token_usage');
    if (tu) setTokenUsage(JSON.parse(tu));
  }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('boss_token_usage', JSON.stringify(tokenUsage));
  }, [tokenUsage]);

  // Load saved runs
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sr = localStorage.getItem('boss_test_runs');
    if (sr) setSavedRuns(JSON.parse(sr));
  }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('boss_test_runs', JSON.stringify(savedRuns));
  }, [savedRuns]);

  // Factory state
  const [factoryType, setFactoryType] = useState<FactoryType>('app');
  const [factoryInputs, setFactoryInputs] = useState<Record<string, string>>({});
  const [factoryOutput, setFactoryOutput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<any>(null);
  const [analyzingIdea, setAnalyzingIdea] = useState(false);
  const analyzeTimerRef = useRef<NodeJS.Timeout>(null);
  const [ghQuery, setGhQuery] = useState('');
  const [ghResults, setGhResults] = useState<any[]>([]);
  const [ghSearching, setGhSearching] = useState(false);
  const [showGhSearch, setShowGhSearch] = useState(false);
  const [savedRepos, setSavedRepos] = useState<any[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sr = localStorage.getItem('boss_saved_repos');
    if (sr) setSavedRepos(JSON.parse(sr));
  }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('boss_saved_repos', JSON.stringify(savedRepos));
  }, [savedRepos]);

  const searchGitHub = async (query?: string) => {
    const q = query || ghQuery || factoryInputs.name;
    if (!q) return;
    setGhSearching(true);
    try {
      const res = await fetch('/api/github?q=' + encodeURIComponent(q + ' ' + factoryType));
      const data = await res.json();
      setGhResults(data.repos || []);
    } catch { setGhResults([]); }
    setGhSearching(false);
  };

  const saveRepo = (repo: any) => {
    if (!savedRepos.some((r: any) => r.id === repo.id)) {
      setSavedRepos((prev: any[]) => [...prev, { ...repo, savedAt: new Date().toISOString(), factoryType }]);
    }
  };

  // Auto-analyze when name changes and no preset match
  const analyzeIdea = useCallback(async (name: string, type: FactoryType) => {
    if (!name || name.length < 3) { setAiSuggestions(null); return; }
    // Check if preset already covers it
    if (type === 'app' && getAppSuggestions(name)) { setAiSuggestions(null); return; }
    if (type === 'agent' && getAgentSuggestions(name)) { setAiSuggestions(null); return; }
    if (type === 'workflow' && getWorkflowSuggestions(name)) { setAiSuggestions(null); return; }

    if (!user || !hasKey) return;

    setAnalyzingIdea(true);
    try {
      const schemas: Record<string, string> = {
        app: `{"description":"...","types":["3 app types"],"features":["8-12 features"],"aiLevel":"none|basic|heavy|core","uiLevel":"minimal|standard|premium"}`,
        agent: `{"description":"...","roles":["3 roles"],"tools":["4-6 tools"],"personalities":["3 traits"]}`,
        workflow: `{"description":"...","triggers":["3 triggers"],"steps":["5-7 steps"],"outputs":["3 formats"]}`,
        skill: `{"description":"...","capabilities":["5-8 capabilities"],"inputFormats":["input types"],"outputFormats":["output types"]}`,
        playbook: `{"description":"...","phases":["4-6 phases"],"roles":["team roles"],"risks":["potential risks"]}`,
        integration: `{"description":"...","capabilities":["5-8 features"],"dataTypes":["data formats"],"authMethods":["auth options"]}`,
      };
      const result = await runPrompt({
        prompt: `Analyze this ${type} idea and suggest implementation details.

${type.charAt(0).toUpperCase() + type.slice(1)} idea: "${name}"

Return ONLY a JSON object matching this schema:
${schemas[type] || schemas.app}`,
        provider: 'anthropic',
        maxTokens: 1000,
      });
      const jsonMatch = result.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) setAiSuggestions(JSON.parse(jsonMatch[0]));
    } catch { /* silent fail */ }
    setAnalyzingIdea(false);
  }, [user, hasKey]);

  // Debounced analyze on name change
  const handleFactoryNameChange = (name: string) => {
    setFactoryInputs(prev => ({ ...prev, name }));
    setAiSuggestions(null);
    if (analyzeTimerRef.current) clearTimeout(analyzeTimerRef.current);
    analyzeTimerRef.current = setTimeout(() => analyzeIdea(name, factoryType), 800);
  };

  // Compiled output
  const compiled = useMemo(() => compile({
    blocks, mode: promptMode, platform: 'boss_ceo',
  }), [blocks, promptMode]);

  // Add block from library
  const addBlock = useCallback((def: typeof DEFAULT_BLOCKS[0]) => {
    setBlocks((prev) => [...prev, {
      id: uid(),
      definitionId: def.id,
      category: def.category,
      label: def.label,
      content: def.contentTemplate,
      sortOrder: prev.length,
      weight: def.defaultWeight,
      enabled: true,
      locked: def.isLocked,
      required: false,
    }]);
  }, []);

  const removeBlock = (id: string) => setBlocks((prev) => prev.filter((b) => b.id !== id));
  const toggleBlock = (id: string) => setBlocks((prev) => prev.map((b) => b.id === id ? { ...b, enabled: !b.enabled } : b));
  const updateBlockContent = (id: string, content: string) => setBlocks((prev) => prev.map((b) => b.id === id ? { ...b, content } : b));
  const updateBlockWeight = (id: string, weight: number) => setBlocks((prev) => prev.map((b) => b.id === id ? { ...b, weight } : b));
  const moveBlock = (id: string, dir: -1 | 1) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      if (idx < 0) return prev;
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const arr = [...prev];
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr.map((b, i) => ({ ...b, sortOrder: i }));
    });
  };

  // Enhance
  const handleEnhance = async () => {
    if (!enhanceInput.trim()) return;
    setEnhancing(true);
    try {
      const result = await enhance({ rawText: enhanceInput, mode: promptMode, target: 'general', platform: 'boss_ceo' });
      setEnhanceResult(result);
    } catch (err: any) {
      alert('Enhance failed: ' + err.message);
    }
    setEnhancing(false);
  };

  // Test
  const handleTest = async () => {
    const prompt = testPrompt || compiled.compiledText;
    if (!prompt.trim()) return;
    setTesting(true); setTestOutput(''); setTestMeta(null);
    try {
      const result = await runPrompt({ prompt, provider: 'anthropic' });
      setTestOutput(result.text);
      setTestMeta(result);
      setTokenUsage(prev => ({
        totalIn: prev.totalIn + result.tokenIn,
        totalOut: prev.totalOut + result.tokenOut,
        totalCost: prev.totalCost + result.estimatedCost,
        runCount: prev.runCount + 1,
      }));
    } catch (err: any) {
      setTestOutput('Error: ' + err.message);
    }
    setTesting(false);
  };

  // Factory
  const handleFactory = async () => {
    setGenerating(true); setFactoryOutput('');
    const prompts: Record<FactoryType, string> = {
      app: `Generate a comprehensive build prompt for a BOSS/Cintrico app:\nApp Name: ${factoryInputs.name || 'My App'}\nType: ${factoryInputs.type || 'web app'}\nFeatures: ${factoryInputs.features || 'CRUD, auth, dashboard'}\nUI Level: ${factoryInputs.ui || 'premium'}\nAI Usage: ${factoryInputs.ai || 'basic'}\nPlatform: boss_ceo\n\nReturn a complete, production-ready build prompt that could be handed to Claude Code or Codex. Include architecture, file structure, data model, API routes, UI components, and deployment instructions.`,
      agent: `Generate a system prompt for a BOSS AI agent:\nAgent Name: ${factoryInputs.name || 'My Agent'}\nRole: ${factoryInputs.role || 'assistant'}\nTools: ${factoryInputs.tools || 'web search, code execution'}\nPersonality: ${factoryInputs.personality || 'professional, helpful'}\nMemory: ${factoryInputs.memory || 'session'}\nGovernance: ${factoryInputs.governance || 'basic'}\n\nReturn a complete agent system prompt with persona, capabilities, constraints, and example interactions.`,
      workflow: `Generate a workflow automation prompt:\nWorkflow: ${factoryInputs.name || 'My Workflow'}\nTrigger: ${factoryInputs.trigger || 'manual'}\nSteps: ${factoryInputs.steps || 'collect data, process, output'}\nApproval: ${factoryInputs.approval || 'none'}\nOutput: ${factoryInputs.output || 'report'}\n\nReturn a complete workflow definition with trigger conditions, step-by-step logic, error handling, and output format.`,
      skill: `Generate a reusable AI skill prompt:\nSkill Name: ${factoryInputs.name || 'My Skill'}\nDescription: ${factoryInputs.description || 'A reusable capability'}\nInput: ${factoryInputs.input || 'text'}\nOutput: ${factoryInputs.output || 'structured data'}\nCapabilities: ${factoryInputs.capabilities || 'process, analyze, transform'}\n\nReturn a complete skill definition prompt that can be used by any agent or workflow. Include input validation, processing steps, output schema, error handling, and example usage.`,
      playbook: `Generate an operational playbook/runbook:\nPlaybook: ${factoryInputs.name || 'My Playbook'}\nScenario: ${factoryInputs.scenario || 'operational procedure'}\nPhases: ${factoryInputs.phases || 'assess, act, verify'}\nRoles: ${factoryInputs.roles || 'team lead, operator'}\nSuccess Criteria: ${factoryInputs.success || 'issue resolved'}\n\nReturn a complete step-by-step playbook with phases, decision trees, escalation paths, communication templates, and verification checklists. Make it actionable — someone should be able to follow it during an incident without prior knowledge.`,
      integration: `Generate an integration/connector prompt:\nIntegration: ${factoryInputs.name || 'My Integration'}\nSource: ${factoryInputs.source || 'System A'}\nDestination: ${factoryInputs.destination || 'System B'}\nData Flow: ${factoryInputs.dataFlow || 'sync data between systems'}\nAuth: ${factoryInputs.auth || 'API key'}\n\nReturn a complete integration specification including: data mapping, authentication setup, error handling, retry logic, rate limiting, data transformation rules, webhook configuration, and monitoring/alerting. Include code examples.`,
    };
    try {
      const result = await runPrompt({ prompt: prompts[factoryType], provider: 'anthropic', maxTokens: 6000 });
      setFactoryOutput(result.text);
    } catch (err: any) {
      setFactoryOutput('Error: ' + err.message);
    }
    setGenerating(false);
  };

  // Group blocks by category for the library
  const categories = useMemo(() => {
    const cats: Record<string, PromptBlockDefinition[]> = {};
    for (const b of allBlocks) {
      if (!cats[b.category]) cats[b.category] = [];
      cats[b.category].push(b);
    }
    return cats;
  }, [allBlocks]);

  return (
    <div className="h-full overflow-auto">
      <AnthropicBanner user={user} hasKey={hasKey} loading={authLoading} />

      {/* Quick-start guide */}
      {showGuide && (
        <div className="mx-4 mt-3 bg-gradient-to-r from-[#6B5CE7]/5 to-[#5DCAA5]/5 border border-[#6B5CE7]/20 rounded-xl p-5 relative">
          <button onClick={dismissGuide} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 text-sm">✕</button>
          <h3 className="text-sm font-bold mb-3">👋 Welcome to BOSS Prompt Manager</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="bg-white rounded-lg p-3 border border-gray-100">
              <div className="text-lg mb-1">🧱</div>
              <div className="font-semibold mb-0.5">Compose</div>
              <div className="text-gray-500">Add blocks from the library. Edit, adjust weight, reorder. Live preview with token count.</div>
            </div>
            <div className="bg-white rounded-lg p-3 border border-gray-100">
              <div className="text-lg mb-1">📚</div>
              <div className="font-semibold mb-0.5">Library</div>
              <div className="text-gray-500">Save, load, clone prompts. Import from ChatGPT/Claude/Gemini — AI extracts reusable blocks automatically.</div>
            </div>
            <div className="bg-white rounded-lg p-3 border border-gray-100">
              <div className="text-lg mb-1">✨</div>
              <div className="font-semibold mb-0.5">Enhance</div>
              <div className="text-gray-500">Paste any prompt → AI generates 4 variants: Safe, Bold, Experimental, Enterprise.</div>
            </div>
            <div className="bg-white rounded-lg p-3 border border-gray-100">
              <div className="text-lg mb-1">🧪</div>
              <div className="font-semibold mb-0.5">Test Lab</div>
              <div className="text-gray-500">Run prompts against your API key. Save results, compare runs, track latency and cost.</div>
            </div>
            <div className="bg-white rounded-lg p-3 border border-gray-100">
              <div className="text-lg mb-1">🏭</div>
              <div className="font-semibold mb-0.5">Factory</div>
              <div className="text-gray-500">Fill a form → AI generates complete build prompts for Apps, Agents, or Workflows.</div>
            </div>
            <div className="bg-white rounded-lg p-3 border border-gray-100">
              <div className="text-lg mb-1">📦</div>
              <div className="font-semibold mb-0.5">Custom Blocks</div>
              <div className="text-gray-500">Create reusable blocks. Save blocks from any prompt. Dynamic categories — no limits.</div>
            </div>
          </div>
          <p className="text-[10px] text-gray-400 mt-3">Start by importing an existing prompt from the Library, or build one from scratch in the Composer. All data saved locally in your browser.</p>
        </div>
      )}

      {/* View tabs */}
      <div className="flex gap-1 mx-4 mt-3 mb-3 bg-gray-100 p-0.5 rounded-lg text-xs">
        {([['composer', '🧱 Composer'], ['library', `📚 Library (${savedPrompts.length})`], ['enhance', '✨ Enhance'], ['test', '🧪 Test Lab'], ['factory', '🏭 Factory']] as [View, string][]).map(([v, label]) => (
          <button key={v} onClick={() => setView(v)}
            className={`flex-1 py-2 rounded-md font-medium transition-colors ${view === v ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* ═══ COMPOSER ═══ */}
      {/* ═══ LIBRARY ═══ */}
      {view === 'library' && (
        <div className="max-w-3xl mx-auto px-4 pb-6 animate-[fadeUp_0.3s_ease]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold tracking-tight">Prompt Library</h2>
            <div className="flex gap-2">
              <button onClick={() => setShowImport(true)}
                className="text-xs font-semibold text-[#6B5CE7] px-3 py-1.5 rounded-lg border border-[#6B5CE7]/30 hover:bg-[#6B5CE7]/5">📥 Import & Analyze</button>
              <button onClick={() => { setBlocks([]); setPromptName(''); setCurrentPromptId(null); setView('composer'); }}
                className="text-xs font-semibold text-[#5DCAA5] px-3 py-1.5 rounded-lg border border-[#5DCAA5]/30 hover:bg-[#5DCAA5]/5">+ New Prompt</button>
            </div>
          </div>

          {savedPrompts.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <div className="text-4xl mb-3">📚</div>
              <div className="text-sm font-medium">No saved prompts yet</div>
              <div className="text-xs mt-1">Go to Composer → build a prompt → click Save</div>
            </div>
          ) : (
            <div className="space-y-2">
              {savedPrompts.map((p) => (
                <div key={p.id} className="bg-white border border-gray-200 rounded-xl p-4 hover:border-[#5DCAA5]/30 transition-colors group">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="text-sm font-semibold">{p.name}</div>
                      <div className="text-xs text-gray-400">
                      {p.blocks.length} blocks · {p.mode} · {new Date(p.updatedAt).toLocaleDateString()}
                      {(p.versions?.length || 0) > 0 && <span> · v{p.currentVersion || p.versions?.length}</span>}
                      {(p.comments?.length || 0) > 0 && <span> · 💬{p.comments?.length}</span>}
                    </div>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${p.mode === 'enterprise' ? 'bg-[#6B5CE7]/10 text-[#6B5CE7]' : p.mode === 'bold' ? 'bg-[#D85A30]/10 text-[#D85A30]' : p.mode === 'experimental' ? 'bg-[#E8C86A]/10 text-[#E8C86A]' : 'bg-[#5DCAA5]/10 text-[#5DCAA5]'}`}>
                      {p.mode}
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => loadPrompt(p)} className="text-xs font-semibold text-[#5DCAA5] px-2.5 py-1 rounded border border-gray-200 hover:border-[#5DCAA5]">Open</button>
                    <button onClick={() => { navigator.clipboard.writeText(compile({ blocks: p.blocks, mode: p.mode, platform: 'boss_ceo' }).compiledText); }}
                      className="text-xs font-semibold text-gray-500 px-2.5 py-1 rounded border border-gray-200 hover:border-gray-300">📋 Copy</button>
                    <button onClick={() => clonePrompt(p)} className="text-xs font-semibold text-[#6B5CE7] px-2.5 py-1 rounded border border-gray-200 hover:border-[#6B5CE7]">Clone</button>
                    <button onClick={() => setShowVersions(p.id)} className="text-xs font-semibold text-gray-500 px-2.5 py-1 rounded border border-gray-200 hover:border-gray-300">📜 v{p.currentVersion || 1}</button>
                    <button onClick={() => setShowComments(p.id)} className="text-xs font-semibold text-gray-500 px-2.5 py-1 rounded border border-gray-200 hover:border-gray-300">💬 {p.comments?.length || 0}</button>
                    <button onClick={() => { setShowSharePrompt(p.id); setShareComment(''); }} className="text-xs font-semibold text-[#D85A30] px-2.5 py-1 rounded border border-gray-200 hover:border-[#D85A30]">🔗 Share</button>
                    <button onClick={() => deletePrompt(p.id)} className="text-xs font-semibold text-red-400 px-2.5 py-1 rounded border border-red-200 hover:bg-red-50 opacity-0 group-hover:opacity-100">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Custom Blocks section */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold">Custom Blocks ({customBlocks.length})</h3>
              <button onClick={() => { setShowNewBlock(true); setEditingBlockId(null); setNewBlockLabel(''); setNewBlockContent(''); }}
                className="text-xs font-semibold text-[#6B5CE7] px-3 py-1 rounded-lg border border-[#6B5CE7]/30 hover:bg-[#6B5CE7]/5">+ New Block</button>
            </div>
            {customBlocks.length === 0 ? (
              <div className="text-xs text-gray-400 text-center py-6">No custom blocks. Create reusable blocks for your prompts.</div>
            ) : (
              <div className="space-y-2">
                {customBlocks.map((b, bIdx) => {
                  const meta = getCatMeta(b.category);
                  return (
                    <div key={b.id + '-' + bIdx} className="bg-white border border-gray-200 rounded-lg px-4 py-3 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold flex items-center gap-1.5"><span style={{ color: meta?.color }}>{meta?.icon}</span> {b.label}</div>
                        <div className="text-[11px] text-gray-400 truncate max-w-md">{b.contentTemplate.slice(0, 80)}...</div>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => editCustomBlock(b)} className="text-xs text-gray-400 hover:text-gray-600">Edit</button>
                        <button onClick={() => deleteCustomBlock(b.id)} className="text-xs text-red-400 hover:text-red-600">Delete</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          {/* Block Types / Categories section */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold">Block Types ({allCategoryKeys.length})</h3>
              <button onClick={() => { setShowNewCategory(true); setEditingCatKey(null); setNewCatKey(''); setNewCatLabel(''); setNewCatIcon('📦'); setNewCatColor('#2563EB'); }}
                className="text-xs font-semibold text-[#D85A30] px-3 py-1 rounded-lg border border-[#D85A30]/30 hover:bg-[#D85A30]/5">+ New Type</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {allCategoryKeys.map((key) => {
                const meta = getCatMeta(key);
                const isSystem = !!CATEGORY_LABELS[key];
                const blockCount = allBlocks.filter(b => b.category === key).length;
                const desc = (customCategories[key] as any)?.description || '';
                return (
                  <div key={key} className="bg-white border border-gray-200 rounded-xl p-3 group hover:border-gray-300 transition-colors">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-base" style={{ color: meta.color }}>{meta.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold">{meta.label}</div>
                      </div>
                      <span className="text-[10px] text-gray-400">{blockCount}</span>
                      {!isSystem && (
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => editCategory(key)} className="text-[10px] text-gray-400 hover:text-[#D85A30]">Edit</button>
                          <button onClick={() => deleteCategory(key)} className="text-[10px] text-red-400 hover:text-red-600">Del</button>
                        </div>
                      )}
                    </div>
                    {desc && <p className="text-[10px] text-gray-400 leading-relaxed">{desc}</p>}
                    {!desc && isSystem && <p className="text-[10px] text-gray-300 leading-relaxed">{key === 'role' ? 'Defines the AI persona and expertise level' : key === 'objective' ? 'What the AI should accomplish' : key === 'constraints' ? 'Boundaries and limitations on behavior' : key === 'security' ? 'Security, validation, and data protection rules' : key === 'output' ? 'Response format and structure' : key === 'style' ? 'Visual design and formatting rules' : key === 'guardrails' ? 'Safety and ethical boundaries' : key === 'architecture' ? 'Technical stack and patterns' : key === 'features' ? 'Required capabilities and functionality' : key === 'execution' ? 'How tasks should be performed' : key === 'observability' ? 'Logging, metrics, and monitoring' : key === 'testing' ? 'Test requirements and quality gates' : key === 'platform_rules' ? 'Platform-specific constraints' : 'System block type'}</p>}
                    <div className="text-[9px] text-gray-300 mt-1">{isSystem ? 'system' : 'custom'} · {blockCount} block{blockCount !== 1 ? 's' : ''}</div>
                  </div>
                );
              })}
            </div>
          </div>
          </div>
        </div>
      )}

      {/* ═══ VERSION HISTORY MODAL ═══ */}
      {showVersions && (() => {
        const prompt = savedPrompts.find(p => p.id === showVersions);
        if (!prompt) return null;
        const versions = prompt.versions || [];
        return (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowVersions(null)}>
            <div className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-bold mb-1">📜 Version History</h3>
              <p className="text-xs text-gray-500 mb-4">{prompt.name} — {versions.length} version{versions.length !== 1 ? 's' : ''}</p>

              {versions.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">No version history yet. Save the prompt to start tracking.</div>
              ) : (
                <div className="space-y-2">
                  {[...versions].reverse().map((v, i) => (
                    <div key={i} className={`border rounded-lg p-3 ${v.versionNumber === prompt.currentVersion ? 'border-[#5DCAA5] bg-[#5DCAA5]/5' : 'border-gray-200'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold">v{v.versionNumber}</span>
                          {v.versionNumber === prompt.currentVersion && <span className="text-[9px] bg-[#5DCAA5]/20 text-[#0F8A8A] px-1.5 py-0.5 rounded-full font-semibold">current</span>}
                          <span className="text-[10px] text-gray-400">{new Date(v.createdAt).toLocaleString()}</span>
                        </div>
                        <button onClick={() => restoreVersion(showVersions, v)}
                          className="text-[10px] font-semibold text-[#6B5CE7] hover:underline">Restore</button>
                      </div>
                      {v.changelog && <p className="text-xs text-gray-600 mb-1">{v.changelog}</p>}
                      <div className="flex gap-2 text-[10px] text-gray-400">
                        <span>{v.blocks.length} blocks</span>
                        <span>·</span>
                        <span>{v.mode} mode</span>
                        <span>·</span>
                        <span>~{v.tokenEstimate} tokens</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end mt-4">
                <button onClick={() => setShowVersions(null)} className="text-xs text-gray-400 hover:text-gray-600">Close</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ═══ COMMENTS MODAL ═══ */}
      {showComments && (() => {
        const prompt = savedPrompts.find(p => p.id === showComments);
        if (!prompt) return null;
        const comments = prompt.comments || [];
        return (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowComments(null)}>
            <div className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-bold mb-1">💬 Comments</h3>
              <p className="text-xs text-gray-500 mb-4">{prompt.name} — {comments.length} comment{comments.length !== 1 ? 's' : ''}</p>

              {comments.length === 0 ? (
                <div className="text-center py-6 text-gray-400 text-sm">No comments yet.</div>
              ) : (
                <div className="space-y-2 mb-4">
                  {comments.map((c) => (
                    <div key={c.id} className="border border-gray-200 rounded-lg px-4 py-3 group">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold">{c.author}</span>
                          <span className="text-[10px] text-gray-400">{new Date(c.createdAt).toLocaleString()}</span>
                        </div>
                        <button onClick={() => deleteComment(showComments, c.id)}
                          className="text-[10px] text-red-400 opacity-0 group-hover:opacity-100">Delete</button>
                      </div>
                      <p className="text-sm text-gray-600">{c.text}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Add comment */}
              <div className="flex gap-2">
                <input value={commentInput} onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') addPromptComment(showComments); }}
                  placeholder="Add a comment..."
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
                <button onClick={() => addPromptComment(showComments)} disabled={!commentInput.trim()}
                  className="px-4 py-2 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold disabled:opacity-40">Post</button>
              </div>

              <div className="flex justify-end mt-4">
                <button onClick={() => setShowComments(null)} className="text-xs text-gray-400 hover:text-gray-600">Close</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ═══ SHARE PROMPT MODAL ═══ */}
      {showSharePrompt && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowSharePrompt(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-1">Share Prompt</h3>
            <p className="text-xs text-gray-500 mb-4">Share this prompt with your team for review. They can view, comment, and clone it.</p>

            <label className="text-xs font-semibold text-gray-500 mb-1 block">Add a note for reviewers (optional)</label>
            <textarea value={shareComment} onChange={(e) => setShareComment(e.target.value)}
              placeholder="e.g., 'Please review the security constraints — are they too strict for our use case?'"
              rows={3} className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5] resize-none mb-4" />

            <div className="flex gap-2">
              <button onClick={() => setShowSharePrompt(null)} className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-500">Cancel</button>
              <button onClick={() => sharePrompt(showSharePrompt)}
                className="flex-1 py-2.5 rounded-lg bg-[#D85A30] text-white text-sm font-bold hover:bg-[#b94820]">
                Share & Copy Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ NEW/EDIT CATEGORY MODAL ═══ */}
      {showNewCategory && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowNewCategory(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-1">{editingCatKey ? 'Edit Block Type' : 'New Block Type'}</h3>
            <p className="text-xs text-gray-500 mb-4">Block types organize your prompt components. Each type represents a different purpose in prompt engineering.</p>

            <label className="text-xs font-semibold text-gray-500 mb-1 block">Type Name</label>
            <input value={newCatLabel} onChange={(e) => { setNewCatLabel(e.target.value); if (!editingCatKey) setNewCatKey(e.target.value.toLowerCase().replace(/\s+/g, '_')); }}
              placeholder="e.g., Chain of Thought, Few-Shot Examples, Tool Definitions"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5] mb-3" />

            <label className="text-xs font-semibold text-gray-500 mb-1 block">Description — How does this type help in prompt generation?</label>
            <textarea value={newCatDesc} onChange={(e) => setNewCatDesc(e.target.value)}
              placeholder="Describe what blocks in this type do. Example: 'Chain of Thought blocks instruct the AI to break down complex reasoning into explicit steps before arriving at a conclusion. This improves accuracy on math, logic, and multi-step problems.'"
              rows={4} className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5] resize-none mb-3" />

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Icon (emoji)</label>
                <input value={newCatIcon} onChange={(e) => setNewCatIcon(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none text-center text-lg" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Color</label>
                <div className="flex gap-2 items-center">
                  <input type="color" value={newCatColor} onChange={(e) => setNewCatColor(e.target.value)} className="w-10 h-10 rounded-lg border-0 cursor-pointer" />
                  <input value={newCatColor} onChange={(e) => setNewCatColor(e.target.value)}
                    className="flex-1 px-2 py-2.5 border border-gray-200 rounded-lg text-xs font-mono outline-none" />
                </div>
              </div>
            </div>

            {!editingCatKey && (
              <div className="text-[10px] text-gray-400 mb-3">Key: <code className="bg-gray-100 px-1 rounded">{newCatKey || '...'}</code></div>
            )}

            {/* Suggestions */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
              <div className="text-[10px] font-bold text-gray-400 uppercase mb-1">💡 Common block types in prompt engineering</div>
              <div className="flex flex-wrap gap-1.5">
                {['Chain of Thought', 'Few-Shot Examples', 'Tool Definitions', 'Memory Context', 'Persona', 'Tone & Voice', 'Error Handling', 'Data Format', 'Ethical Rules', 'Domain Knowledge', 'Response Schema', 'Evaluation Criteria'].map(s => (
                  <button key={s} onClick={() => { if (!newCatLabel) { setNewCatLabel(s); setNewCatKey(s.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')); } }}
                    className="text-[10px] px-2 py-0.5 rounded bg-white border border-gray-200 text-gray-500 hover:border-[#D85A30] hover:text-[#D85A30]">{s}</button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setShowNewCategory(false)} className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-500">Cancel</button>
              <button onClick={saveCategory} disabled={!newCatLabel.trim()}
                className="flex-1 py-2.5 rounded-lg bg-[#D85A30] text-white text-sm font-bold hover:bg-[#b94820] disabled:opacity-40">
                {editingCatKey ? 'Save Changes' : 'Create Type'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ NEW/EDIT BLOCK MODAL ═══ */}
      {showNewBlock && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowNewBlock(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-1">{editingBlockId ? 'Edit Block' : 'Create Custom Block'}</h3>
            <p className="text-xs text-gray-500 mb-4">Blocks are reusable prompt components. Build them once, use everywhere.</p>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Block Name</label>
                <input value={newBlockLabel} onChange={(e) => setNewBlockLabel(e.target.value)} placeholder="e.g., Our API Standards"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Category</label>
                <select value={newBlockCategory} onChange={(e) => setNewBlockCategory(e.target.value as BlockCategory)}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none">
                  {allCategoryKeys.map((key) => {
                    const meta = getCatMeta(key);
                    return <option key={key} value={key}>{meta.icon} {meta.label}</option>;
                  })}
                  <option value="custom_new">+ New Type...</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-gray-500">Content</label>
              <div className="flex gap-1.5">
                <button onClick={async () => {
                  if (!newBlockContent.trim() || !hasKey) return;
                  const prev = newBlockContent;
                  try {
                    const result = await runPrompt({
                      prompt: `Improve this prompt block. Make it clearer, more specific, and more effective. Keep the same intent but enhance the instructions.\n\nCategory: ${newBlockCategory}\nOriginal:\n${newBlockContent}\n\nReturn ONLY the improved text, no explanation.`,
                      provider: 'anthropic', maxTokens: 1000,
                    });
                    setNewBlockContent(result.text.trim());
                    // Track version
                    const key = editingBlockId || 'new';
                    const hist = JSON.parse(localStorage.getItem('boss_block_history_' + key) || '[]');
                    hist.push({ content: prev, timestamp: new Date().toISOString(), action: 'before AI enhance' });
                    localStorage.setItem('boss_block_history_' + key, JSON.stringify(hist));
                  } catch (err: any) { alert('Enhance failed: ' + err.message); }
                }} className="text-[10px] font-semibold text-[#6B5CE7] px-2 py-0.5 rounded border border-[#6B5CE7]/30 hover:bg-[#6B5CE7]/5" title="AI will improve this block">✨ Enhance</button>
                <button onClick={() => {
                  const key = editingBlockId || 'new';
                  const hist = JSON.parse(localStorage.getItem('boss_block_history_' + key) || '[]');
                  if (hist.length > 0) {
                    const last = hist.pop();
                    setNewBlockContent(last.content);
                    localStorage.setItem('boss_block_history_' + key, JSON.stringify(hist));
                  }
                }} className="text-[10px] font-semibold text-gray-400 px-2 py-0.5 rounded border border-gray-200 hover:bg-gray-50" title="Undo last change">↩ Undo</button>
                {editingBlockId && (
                  <button onClick={() => {
                    const hist = JSON.parse(localStorage.getItem('boss_block_history_' + editingBlockId) || '[]');
                    if (hist.length === 0) { alert('No history yet'); return; }
                    const list = hist.map((h: any, i: number) => `${i + 1}. [${new Date(h.timestamp).toLocaleTimeString()}] ${h.action}: "${h.content.slice(0, 50)}..."`).join('\n');
                    alert('Block History:\n\n' + list);
                  }} className="text-[10px] font-semibold text-gray-400 px-2 py-0.5 rounded border border-gray-200 hover:bg-gray-50">📜 History</button>
                )}
              </div>
            </div>
            <textarea value={newBlockContent} onChange={(e) => {
              // Track version on manual edit (debounced)
              const key = editingBlockId || 'new';
              const hist = JSON.parse(localStorage.getItem('boss_block_history_' + key) || '[]');
              if (hist.length === 0 || Date.now() - new Date(hist[hist.length - 1]?.timestamp || 0).getTime() > 30000) {
                if (newBlockContent.trim()) {
                  hist.push({ content: newBlockContent, timestamp: new Date().toISOString(), action: 'manual edit' });
                  localStorage.setItem('boss_block_history_' + key, JSON.stringify(hist.slice(-20)));
                }
              }
              setNewBlockContent(e.target.value);
            }}
              placeholder="Write the prompt instruction for this block. Use {{variable}} for dynamic placeholders.&#10;&#10;Example:&#10;You are a {{expertise}} expert specializing in {{domain}}.&#10;Always provide code examples and cite sources."
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm font-mono outline-none focus:border-[#5DCAA5] resize-y min-h-[200px] mb-2" />

            <div className="text-xs text-gray-400 mb-4 flex items-center gap-3">
              <span>{newBlockContent.length} chars</span>
              <span>~{Math.round(newBlockContent.length / 4)} tokens</span>
              {newBlockContent.includes('{{') && <span className="text-[#6B5CE7]">Has variables</span>}
              {(() => { const hist = JSON.parse(localStorage.getItem('boss_block_history_' + (editingBlockId || 'new')) || '[]'); return hist.length > 0 ? <span className="text-gray-300">{hist.length} versions tracked</span> : null; })()}
            </div>

            {/* Suggestions panel */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-4">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">💡 Tips & Suggestions</div>
              <ul className="space-y-1.5 text-xs text-gray-600">
                {!newBlockContent.trim() && (
                  <li className="flex gap-1.5">📝 Start by describing what this block should instruct the AI to do</li>
                )}
                {newBlockContent.length > 0 && newBlockContent.length < 30 && (
                  <li className="flex gap-1.5">⚠️ Very short — consider adding more detail for clarity</li>
                )}
                {newBlockContent.length > 500 && (
                  <li className="flex gap-1.5">💡 Long block — consider splitting into multiple focused blocks for better reusability</li>
                )}
                {newBlockContent.trim() && !newBlockContent.includes('.') && (
                  <li className="flex gap-1.5">💡 Consider using complete sentences for clearer instructions</li>
                )}
                {newBlockCategory === 'role' && !newBlockContent.toLowerCase().includes('you are') && newBlockContent.trim() && (
                  <li className="flex gap-1.5">💡 Role blocks typically start with &quot;You are...&quot; to define the persona</li>
                )}
                {newBlockCategory === 'output' && !newBlockContent.toLowerCase().includes('return') && !newBlockContent.toLowerCase().includes('format') && newBlockContent.trim() && (
                  <li className="flex gap-1.5">💡 Output blocks should specify the response format (JSON, markdown, code, etc.)</li>
                )}
                {newBlockCategory === 'constraints' && !newBlockContent.toLowerCase().includes('not') && !newBlockContent.toLowerCase().includes('never') && !newBlockContent.toLowerCase().includes('avoid') && newBlockContent.trim() && (
                  <li className="flex gap-1.5">💡 Constraints work best with explicit boundaries — &quot;Do not...&quot;, &quot;Never...&quot;, &quot;Avoid...&quot;</li>
                )}
                {newBlockCategory === 'security' && !newBlockContent.toLowerCase().includes('validat') && !newBlockContent.toLowerCase().includes('encrypt') && !newBlockContent.toLowerCase().includes('sanitiz') && newBlockContent.trim() && (
                  <li className="flex gap-1.5">💡 Security blocks should mention validation, sanitization, or encryption</li>
                )}
                {newBlockContent.includes('{{') && (
                  <li className="flex gap-1.5 text-[#6B5CE7]">✨ Variables detected — these will be fillable when the block is used in a prompt</li>
                )}
                {newBlockContent.trim() && (
                  <>
                    <li className="flex gap-1.5 text-green-600">✅ Be specific — vague instructions produce vague output</li>
                    <li className="flex gap-1.5 text-green-600">✅ Include examples when possible — LLMs learn best from examples</li>
                    <li className="flex gap-1.5 text-green-600">✅ Use imperative verbs — &quot;Generate&quot;, &quot;Analyze&quot;, &quot;Return&quot;, &quot;Ensure&quot;</li>
                  </>
                )}
              </ul>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setShowNewBlock(false)} className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-500">Cancel</button>
              <button onClick={saveCustomBlock} disabled={!newBlockLabel.trim() || !newBlockContent.trim()}
                className="flex-1 py-2.5 rounded-lg bg-[#6B5CE7] text-white text-sm font-bold hover:bg-[#534AB7] disabled:opacity-40">
                {editingBlockId ? 'Save Changes' : 'Create Block'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ IMPORT & ANALYZE MODAL ═══ */}
      {showImport && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowImport(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-1">Import & Analyze Prompt</h3>
            <p className="text-xs text-gray-500 mb-4">Paste any prompt from ChatGPT, Claude, Gemini, or anywhere. AI will extract reusable blocks and detect the source.</p>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Prompt Name</label>
                <input value={importName} onChange={(e) => setImportName(e.target.value)} placeholder="e.g., My Code Review Prompt"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Source Platform</label>
                <select value={importSource} onChange={(e) => setImportSource(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]">
                  <option value="">Auto-detect</option>
                  {SOURCE_PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>{p.icon} {p.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Model (optional)</label>
                <input value={importModel} onChange={(e) => setImportModel(e.target.value)} placeholder="e.g., gpt-4o, claude-sonnet"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Source URL (optional)</label>
                <input value={importUrl} onChange={(e) => setImportUrl(e.target.value)} placeholder="Link to original conversation"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
              </div>
            </div>

            <label className="text-xs font-semibold text-gray-500 mb-1 block">Notes (optional)</label>
            <input value={importNotes} onChange={(e) => setImportNotes(e.target.value)} placeholder="Any context about this prompt"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5] mb-3" />

            <label className="text-xs font-semibold text-gray-500 mb-1 block">Full Prompt Text</label>
            <textarea value={importText} onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste your entire prompt here..."
              rows={8} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono outline-none focus:border-[#5DCAA5] resize-none mb-3" />

            <div className="flex gap-2 mb-4">
              <button onClick={analyzeImportedPrompt} disabled={importAnalyzing || !importText.trim()}
                className="px-4 py-2 bg-[#6B5CE7] text-white rounded-lg text-sm font-semibold hover:bg-[#534AB7] disabled:opacity-40">
                {importAnalyzing ? 'Analyzing...' : 'Analyze & Extract Blocks'}
              </button>
              <button onClick={saveImportedPrompt} disabled={!importText.trim()}
                className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-50">
                Save Raw (no analysis)
              </button>
            </div>

            {importResult && (
              <div className="animate-[fadeUp_0.3s_ease]">
                <div className="bg-[#6B5CE7]/5 border border-[#6B5CE7]/20 rounded-xl p-4 mb-4">
                  <div className="flex items-center justify-between mb-1">
                    <div className="text-xs font-semibold text-[#6B5CE7]">Summary</div>
                    {importResult.detectedSource && !importSource && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        🔍 Detected source: {SOURCE_PLATFORMS.find(p => p.id === importResult.detectedSource)?.label || importResult.detectedSource}
                      </span>
                    )}
                    {importSource && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#5DCAA5]/10 text-[#0F8A8A]">
                        {SOURCE_PLATFORMS.find(p => p.id === importSource)?.icon} {SOURCE_PLATFORMS.find(p => p.id === importSource)?.label || importSource}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-700">{importResult.summary}</div>
                </div>

                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Extracted Blocks ({importResult.blocks.length})</div>
                <div className="space-y-2 mb-4">
                  {importResult.blocks.map((block, i) => {
                    const meta = getCatMeta(block.category);
                    const srcPlatform = block.source?.platform ? SOURCE_PLATFORMS.find(p => p.id === block.source?.platform) : null;
                    return (
                      <div key={i} className="bg-white border border-gray-200 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs" style={{ color: meta.color }}>{meta.icon}</span>
                            <span className="text-xs font-semibold">{block.label}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded capitalize" style={{ background: meta.color + '15', color: meta.color }}>{block.category.replace(/_/g, ' ')}</span>
                            {srcPlatform && <span className="text-[10px] text-gray-400">{srcPlatform.icon} {srcPlatform.label}</span>}
                          </div>
                          <button onClick={() => saveBlockToLibrary(block)}
                            className="text-[10px] text-[#5DCAA5] font-semibold hover:underline shrink-0">+ Save to blocks</button>
                        </div>
                        <div className="text-xs text-gray-600 leading-relaxed">{block.contentTemplate.slice(0, 200)}{block.contentTemplate.length > 200 ? '...' : ''}</div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <button onClick={() => {
                    importResult.blocks.forEach(b => saveBlockToLibrary(b));
                    alert(importResult.blocks.length + ' blocks saved to your library!');
                  }} className="px-4 py-2 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold">Save All Blocks</button>
                  <button onClick={saveImportedPrompt}
                    className="px-4 py-2 bg-[#6B5CE7] text-white rounded-lg text-sm font-semibold">Save as Prompt</button>
                </div>
              </div>
            )}

            <div className="flex justify-end mt-4">
              <button onClick={() => { setShowImport(false); setImportResult(null); }}
                className="text-xs text-gray-400 hover:text-gray-600">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ COMPOSER ═══ */}
      {view === 'composer' && (
        <div className="flex gap-3 px-4 pb-4" style={{ height: 'calc(100% - 80px)' }}>
          {/* Left: Block Library */}
          <div className="w-56 bg-white border border-gray-200 rounded-xl overflow-hidden shrink-0 flex flex-col">
            <div className="p-2.5 border-b border-gray-100 flex items-center justify-between shrink-0">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Blocks</span>
              <button onClick={() => { setShowNewBlock(true); setEditingBlockId(null); setNewBlockLabel(''); setNewBlockContent(''); }}
                className="text-[10px] text-[#6B5CE7] font-semibold hover:underline">+ Custom</button>
            </div>
            {/* Filter chips */}
            <div className="px-2 py-1.5 border-b border-gray-100 flex flex-wrap gap-1 shrink-0">
              <button onClick={() => setBlockFilter('')}
                className={`text-[9px] px-1.5 py-0.5 rounded ${!blockFilter ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}>All</button>
              {Object.keys(categories).slice(0, 8).map(cat => {
                const meta = getCatMeta(cat);
                return (
                  <button key={cat} onClick={() => setBlockFilter(blockFilter === cat ? '' : cat)}
                    className={`text-[9px] px-1.5 py-0.5 rounded ${blockFilter === cat ? 'text-white' : 'text-gray-400 hover:bg-gray-100'}`}
                    style={blockFilter === cat ? { background: meta.color } : {}}>{meta.icon}</button>
                );
              })}
            </div>
            <div className="flex-1 overflow-auto">
            {Object.entries(categories).filter(([cat]) => !blockFilter || cat === blockFilter).map(([cat, defs]) => {
              const meta = getCatMeta(cat);
              return (
                <div key={cat}>
                  <div className="px-3 pt-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1" style={{ color: meta.color }}>
                    {meta.icon} {meta.label} <span className="text-gray-300 font-normal">({defs.length})</span>
                  </div>
                  {defs.map((def, defIdx) => (
                    <button key={def.id + '-' + defIdx} onClick={() => addBlock(def)}
                      className="w-full text-left px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors truncate">
                      + {def.label}
                    </button>
                  ))}
                </div>
              );
            })}
            </div>
          </div>

          {/* Center: Canvas */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Save bar */}
            <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 mb-2">
              <div className="flex items-center gap-2">
                <input value={promptName} onChange={(e) => setPromptName(e.target.value)}
                  placeholder="Prompt name..."
                  className="flex-1 text-sm font-semibold outline-none bg-transparent" />
                {currentPromptId && (
                  <span className="text-[10px] text-gray-400">v{savedPrompts.find(p => p.id === currentPromptId)?.currentVersion || 1}</span>
                )}
                <button onClick={savePrompt}
                  className="text-xs font-semibold text-white bg-[#5DCAA5] hover:bg-[#0F8A8A] px-3 py-1 rounded-md transition-colors">
                  {currentPromptId ? '💾 Save v' + ((savedPrompts.find(p => p.id === currentPromptId)?.currentVersion || 0) + 1) : '💾 Save'}
                </button>
                {currentPromptId && (
                  <>
                    <button onClick={() => setShowVersions(currentPromptId)} className="text-xs text-[#6B5CE7] hover:underline">History</button>
                    <button onClick={() => { setBlocks([]); setPromptName(''); setCurrentPromptId(null); }}
                      className="text-xs text-gray-400 hover:text-gray-600">New</button>
                  </>
                )}
              </div>
              {currentPromptId && (
                <input value={changelogInput} onChange={(e) => setChangelogInput(e.target.value)}
                  placeholder="What changed? (optional changelog)"
                  className="w-full text-[11px] text-gray-500 outline-none bg-transparent mt-1" />
              )}
            </div>

            {/* Mode selector */}
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs text-gray-400">Mode:</span>
              {(['safe', 'bold', 'experimental', 'enterprise'] as PromptMode[]).map((m) => (
                <button key={m} onClick={() => setPromptMode(m)}
                  className={`text-xs px-2.5 py-1 rounded-md font-medium capitalize transition-colors ${promptMode === m ? 'bg-[#5DCAA5] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                  {m}
                </button>
              ))}
              <span className="ml-auto text-xs text-gray-400">~{compiled.tokenEstimate} tokens</span>
            </div>

            {/* Blocks */}
            <div className="flex-1 overflow-auto space-y-1.5 mb-3">
              {blocks.length === 0 && (
                <div className="text-center py-16 text-gray-400">
                  <div className="text-3xl mb-2">🧱</div>
                  <div className="text-sm font-medium">Add blocks from the library</div>
                  <div className="text-xs mt-1">Click blocks on the left to compose your prompt</div>
                </div>
              )}
              {blocks.length > 2 && (
                <div className="flex items-center justify-between pb-1">
                  <span className="text-[10px] text-gray-400">{blocks.length} blocks · {blocks.filter(b => b.enabled).length} enabled</span>
                  <button onClick={toggleCollapseAll} className="text-[10px] text-[#6B5CE7] font-semibold hover:underline">
                    {collapseAll ? 'Expand all' : 'Collapse all'}
                  </button>
                </div>
              )}
              {blocks.map((block, i) => {
                const meta = getCatMeta(block.category);
                const isCollapsed = collapsedBlocks.has(block.id);
                // Detect {{variables}} in content
                const vars = [...block.content.matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]);

                return (
                  <div key={block.id + '-' + i} className={`bg-white border rounded-lg transition-colors ${block.enabled ? 'border-gray-200' : 'border-gray-100 opacity-40'}`}>
                    {/* Header — always visible */}
                    <div className="flex items-center gap-2 px-3 py-2 cursor-pointer" onClick={() => toggleCollapse(block.id)}>
                      <span className="text-xs transition-transform" style={{ color: meta.color, transform: isCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)' }}>▼</span>
                      <span className="text-xs" style={{ color: meta.color }}>{meta.icon}</span>
                      <span className="text-xs font-semibold flex-1 truncate">{block.label}</span>
                      {isCollapsed && <span className="text-[10px] text-gray-300 truncate max-w-[150px]">{block.content.slice(0, 40)}...</span>}
                      <span className="text-[10px] text-gray-400 tabular-nums">w:{block.weight}</span>

                      {/* Action buttons — stop propagation to avoid collapse toggle */}
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <input type="range" min={1} max={10} value={block.weight} onChange={(e) => updateBlockWeight(block.id, Number(e.target.value))}
                          className="w-12 h-1 accent-[#5DCAA5]" />
                        <button onClick={() => moveBlock(block.id, -1)} className="text-xs text-gray-300 hover:text-gray-600" disabled={i === 0}>▲</button>
                        <button onClick={() => moveBlock(block.id, 1)} className="text-xs text-gray-300 hover:text-gray-600" disabled={i === blocks.length - 1}>▼</button>
                        <button onClick={() => toggleBlock(block.id)} className={`text-xs ${block.enabled ? 'text-green-500' : 'text-gray-300'}`}>
                          {block.enabled ? '●' : '○'}
                        </button>
                        <button onClick={() => { setNewBlockLabel(block.label + ' (custom)'); setNewBlockContent(block.content); setNewBlockCategory(block.category); setEditingBlockId(null); setShowNewBlock(true); }}
                          className="text-xs text-gray-300 hover:text-[#6B5CE7]" title="Save as custom block">💾</button>
                        {!block.locked && <button onClick={() => removeBlock(block.id)} className="text-xs text-red-300 hover:text-red-500">✕</button>}
                        {block.locked && <span className="text-xs text-gray-300">🔒</span>}
                      </div>
                    </div>

                    {/* Body — collapsible */}
                    {!isCollapsed && (
                      <div className="px-3 pb-3">
                        {/* Variable dropdowns */}
                        {vars.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-2">
                            {vars.map((v) => {
                              const opts = VARIABLE_OPTIONS[v];
                              if (!opts) return null;
                              return (
                                <div key={v} className="flex items-center gap-1">
                                  <span className="text-[10px] text-gray-400">{opts.label}:</span>
                                  <select
                                    className="text-[11px] border border-gray-200 rounded px-1.5 py-0.5 outline-none focus:border-[#5DCAA5] bg-white"
                                    onChange={(e) => {
                                      if (e.target.value) {
                                        updateBlockContent(block.id, block.content.replace(`{{${v}}}`, e.target.value));
                                      }
                                    }}
                                    defaultValue=""
                                  >
                                    <option value="">{`{{${v}}}`}</option>
                                    {opts.options.map((opt) => (
                                      <option key={opt} value={opt}>{opt}</option>
                                    ))}
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        <textarea value={block.content} onChange={(e) => updateBlockContent(block.id, e.target.value)}
                          className="w-full text-xs font-mono bg-gray-50 rounded px-2 py-1.5 outline-none focus:bg-white focus:ring-1 focus:ring-[#5DCAA5] resize-y min-h-[40px]"
                          rows={Math.max(3, block.content.split('\n').length)} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Warnings */}
            {compiled.warnings.length > 0 && (
              <div className="flex gap-2 flex-wrap mb-2">
                {compiled.warnings.map((w, i) => (
                  <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">{w}</span>
                ))}
              </div>
            )}
          </div>

          {/* Right: Preview (wider) */}
          <div className="w-96 bg-white border border-gray-200 rounded-xl overflow-auto shrink-0 flex flex-col">
            <div className="p-3 border-b border-gray-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Preview</span>
              <div className="flex gap-1">
                {(['structured', 'raw'] as const).map((m) => (
                  <button key={m} onClick={() => setPreviewMode(m)}
                    className={`text-[10px] px-2 py-0.5 rounded capitalize ${previewMode === m ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500'}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 p-4 overflow-auto">
              {previewMode === 'structured' ? (
                <div className="space-y-4">
                  {blocks.filter((b) => b.enabled).map((block) => {
                    const meta = getCatMeta(block.category);
                    return (
                      <div key={block.id} className="border-l-2 pl-3" style={{ borderColor: meta?.color }}>
                        <div className="text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1" style={{ color: meta?.color }}>
                          {meta?.icon} {block.label}
                          {block.weight >= 8 && <span className="text-[9px] bg-red-50 text-red-500 px-1 rounded">critical</span>}
                        </div>
                        <div className="text-xs text-gray-700 leading-relaxed">{block.content}</div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <pre className="text-xs font-mono text-gray-700 whitespace-pre-wrap leading-relaxed">{compiled.compiledText}</pre>
              )}
            </div>

            {/* Warnings + Suggestions */}
            {(compiled.warnings.length > 0 || blocks.length > 0) && (
              <div className="px-4 py-2 border-t border-gray-100 bg-gray-50">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Suggestions</div>
                <ul className="space-y-1">
                  {compiled.warnings.map((w, i) => (
                    <li key={'w' + i} className="text-[11px] text-amber-600 flex items-start gap-1">⚠️ {w}</li>
                  ))}
                  {blocks.length > 0 && !blocks.some(b => b.enabled && b.category === 'role') && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 Add a Role block to define the AI persona</li>
                  )}
                  {blocks.length > 0 && !blocks.some(b => b.enabled && b.category === 'output') && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 Add an Output block to specify response format</li>
                  )}
                  {blocks.length > 0 && !blocks.some(b => b.enabled && b.category === 'constraints') && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 Consider adding Constraints to prevent unwanted behavior</li>
                  )}
                  {blocks.length > 5 && blocks.filter(b => b.enabled && b.weight >= 8).length > 3 && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 Many blocks marked critical — consider lowering some weights for better balance</li>
                  )}
                  {compiled.tokenEstimate > 3000 && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 Prompt is large (~{compiled.tokenEstimate} tokens). Consider condensing for cost efficiency</li>
                  )}
                  {blocks.length > 0 && blocks.every(b => b.enabled) && blocks.length > 4 && (
                    <li className="text-[11px] text-green-600 flex items-start gap-1">✅ All blocks enabled — comprehensive prompt</li>
                  )}
                  {blocks.length === 0 && (
                    <li className="text-[11px] text-gray-400">Add blocks from the library to get started</li>
                  )}
                  {blocks.length >= 2 && !blocks.some(b => b.category === 'guardrails') && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 Add Guardrails for safety boundaries</li>
                  )}
                  {blocks.length >= 3 && !blocks.some(b => b.content.includes('example') || b.content.includes('Example')) && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 Consider adding examples — LLMs perform better with few-shot examples</li>
                  )}
                  {blocks.filter(b => b.enabled).length >= 5 && blocks.every(b => b.weight >= 7) && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 All blocks are high-weight — vary priorities for better focus</li>
                  )}
                  {promptMode === 'enterprise' && !blocks.some(b => b.category === 'observability') && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 Enterprise mode: add observability requirements (logging, metrics)</li>
                  )}
                  {promptMode === 'enterprise' && !blocks.some(b => b.category === 'testing') && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 Enterprise mode: add testing requirements for quality assurance</li>
                  )}
                  {blocks.some(b => b.content.length > 300) && (
                    <li className="text-[11px] text-blue-500 flex items-start gap-1">💡 Some blocks are very long — consider splitting for better modularity</li>
                  )}
                </ul>

                {/* Quick-add suggestions */}
                {blocks.length > 0 && blocks.length < 8 && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <div className="text-[10px] font-bold text-gray-400 mb-1">Quick add:</div>
                    <div className="flex flex-wrap gap-1">
                      {!blocks.some(b => b.category === 'role') && (
                        <button onClick={() => addBlock(DEFAULT_BLOCKS.find(b => b.id === 'role-expert')!)} className="text-[9px] px-1.5 py-0.5 rounded bg-[#6B5CE7]/10 text-[#6B5CE7] hover:bg-[#6B5CE7]/20">+ Role</button>
                      )}
                      {!blocks.some(b => b.category === 'objective') && (
                        <button onClick={() => addBlock(DEFAULT_BLOCKS.find(b => b.id === 'obj-build')!)} className="text-[9px] px-1.5 py-0.5 rounded bg-[#D85A30]/10 text-[#D85A30] hover:bg-[#D85A30]/20">+ Objective</button>
                      )}
                      {!blocks.some(b => b.category === 'output') && (
                        <button onClick={() => addBlock(DEFAULT_BLOCKS.find(b => b.id === 'out-code')!)} className="text-[9px] px-1.5 py-0.5 rounded bg-[#059669]/10 text-[#059669] hover:bg-[#059669]/20">+ Output</button>
                      )}
                      {!blocks.some(b => b.category === 'constraints') && (
                        <button onClick={() => addBlock(DEFAULT_BLOCKS.find(b => b.id === 'con-concise')!)} className="text-[9px] px-1.5 py-0.5 rounded bg-[#E8C86A]/10 text-[#E8C86A] hover:bg-[#E8C86A]/20">+ Constraints</button>
                      )}
                      {!blocks.some(b => b.category === 'security') && (
                        <button onClick={() => addBlock(DEFAULT_BLOCKS.find(b => b.id === 'sec-input')!)} className="text-[9px] px-1.5 py-0.5 rounded bg-[#DC2626]/10 text-[#DC2626] hover:bg-[#DC2626]/20">+ Security</button>
                      )}
                      {!blocks.some(b => b.category === 'guardrails') && (
                        <button onClick={() => addBlock(DEFAULT_BLOCKS.find(b => b.id === 'guard-safe')!)} className="text-[9px] px-1.5 py-0.5 rounded bg-[#B91C1C]/10 text-[#B91C1C] hover:bg-[#B91C1C]/20">+ Guardrails</button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="p-3 border-t border-gray-100 flex gap-2">
              <button onClick={() => navigator.clipboard.writeText(compiled.compiledText)}
                className="flex-1 py-1.5 rounded-lg bg-[#5DCAA5] text-white text-xs font-semibold">📋 Copy</button>
              <button onClick={() => { setTestPrompt(compiled.compiledText); setView('test'); }}
                className="flex-1 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600">🧪 Test</button>
              <button onClick={() => { setEnhanceInput(compiled.compiledText); setView('enhance'); }}
                className="flex-1 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600">✨ Enhance</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ ENHANCE ═══ */}
      {view === 'enhance' && (
        <div className="max-w-3xl mx-auto px-4 pb-6">
          <textarea value={enhanceInput} onChange={(e) => setEnhanceInput(e.target.value)}
            placeholder="Paste a raw prompt to enhance into 4 variants (Safe, Bold, Experimental, Enterprise)..."
            rows={6} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5] resize-none mb-3" />
          <button onClick={handleEnhance} disabled={enhancing || !enhanceInput.trim()}
            className="px-6 py-2.5 bg-[#6B5CE7] text-white rounded-lg text-sm font-semibold hover:bg-[#534AB7] disabled:opacity-40 mb-4">
            {enhancing ? 'Enhancing...' : '✨ Enhance (4 variants)'}
          </button>

          {enhanceResult && (
            <div className="space-y-3">
              {(['safe', 'bold', 'experimental', 'enterprise'] as const).map((mode) => (
                <div key={mode} className="bg-white border border-gray-200 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 capitalize">{mode}</span>
                    <button onClick={() => navigator.clipboard.writeText(enhanceResult[mode])}
                      className="text-xs text-[#5DCAA5] font-semibold">Copy</button>
                  </div>
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed max-h-48 overflow-auto">{enhanceResult[mode]}</pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ TEST LAB ═══ */}
      {view === 'test' && (
        <div className="max-w-3xl mx-auto px-4 pb-6">
          {/* Token usage bar */}
          {tokenUsage.runCount > 0 && (
            <div className="flex items-center gap-4 mb-3 px-4 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-500">
              <span className="font-semibold text-gray-700">Usage</span>
              <span>🔢 {tokenUsage.runCount} runs</span>
              <span>📥 {tokenUsage.totalIn.toLocaleString()} in</span>
              <span>📤 {tokenUsage.totalOut.toLocaleString()} out</span>
              <span>📊 {(tokenUsage.totalIn + tokenUsage.totalOut).toLocaleString()} total</span>
              <span>💰 ${tokenUsage.totalCost.toFixed(4)}</span>
              <button onClick={() => setTokenUsage({ totalIn: 0, totalOut: 0, totalCost: 0, runCount: 0 })}
                className="ml-auto text-[10px] text-gray-300 hover:text-red-400">Reset</button>
            </div>
          )}

          {/* Toggle between Run and History */}
          <div className="flex gap-1 mb-3 bg-gray-100 p-0.5 rounded-lg text-xs">
            <button onClick={() => setShowRuns(false)} className={`flex-1 py-1.5 rounded-md font-medium ${!showRuns ? 'bg-white shadow-sm' : 'text-gray-500'}`}>▶ Run</button>
            <button onClick={() => setShowRuns(true)} className={`flex-1 py-1.5 rounded-md font-medium ${showRuns ? 'bg-white shadow-sm' : 'text-gray-500'}`}>📋 Saved Runs ({savedRuns.length})</button>
          </div>

          {!showRuns ? (
            <>
              <textarea value={testPrompt} onChange={(e) => setTestPrompt(e.target.value)}
                placeholder="Enter a prompt to test (or use the compiled prompt from Composer)..."
                rows={6} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-mono outline-none focus:border-[#5DCAA5] resize-none mb-3" />
              <div className="flex gap-2 mb-4">
                <button onClick={handleTest} disabled={testing}
                  className="px-6 py-2.5 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold hover:bg-[#0F8A8A] disabled:opacity-40">
                  {testing ? 'Running...' : '▶ Run'}
                </button>
                {compiled.compiledText && (
                  <button onClick={() => setTestPrompt(compiled.compiledText)}
                    className="px-4 py-2.5 border border-gray-200 rounded-lg text-xs font-semibold text-gray-600">Load from Composer</button>
                )}
              </div>

              {testMeta && (
                <div className="flex gap-3 text-xs text-gray-500 mb-3">
                  <span>⏱ {testMeta.latencyMs}ms</span>
                  <span>📥 {testMeta.tokenIn} in</span>
                  <span>📤 {testMeta.tokenOut} out</span>
                  <span>💰 ~${testMeta.estimatedCost?.toFixed(4)}</span>
                </div>
              )}

              {(testOutput || testing) && (
                <div className="bg-[#0d1117] rounded-xl p-5 overflow-auto max-h-[350px] mb-3">
                  {testing ? (
                    <div className="flex items-center gap-2 text-gray-400"><div className="w-4 h-4 border-2 border-gray-600 border-t-[#5DCAA5] rounded-full animate-spin" /> Running...</div>
                  ) : (
                    <pre className="text-sm text-[#e6edf3] font-mono whitespace-pre-wrap leading-relaxed">{testOutput}</pre>
                  )}
                </div>
              )}

              {/* Save run */}
              {testOutput && !testing && (
                <div className="flex gap-2 items-center">
                  <input value={testRunName} onChange={(e) => setTestRunName(e.target.value)} placeholder="Run name (optional)"
                    className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
                  <button onClick={() => {
                    setSavedRuns(prev => [{
                      id: 'run-' + Date.now(),
                      name: testRunName || `Run ${prev.length + 1}`,
                      prompt: testPrompt,
                      output: testOutput,
                      meta: testMeta,
                      createdAt: new Date().toISOString(),
                    }, ...prev]);
                    setTestRunName('');
                  }} className="px-4 py-2 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold shrink-0">💾 Save Run</button>
                </div>
              )}
            </>
          ) : (
            /* Saved runs list */
            <div>
              {savedRuns.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <div className="text-3xl mb-2">📋</div>
                  <div className="text-sm">No saved runs yet. Run a prompt and save the result.</div>
                </div>
              ) : (
                <div className="space-y-2">
                  {savedRuns.map((run) => (
                    <div key={run.id} className="bg-white border border-gray-200 rounded-xl p-4 group">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <div className="text-sm font-semibold">{run.name}</div>
                          <div className="text-xs text-gray-400 flex gap-2">
                            <span>{new Date(run.createdAt).toLocaleString()}</span>
                            {run.meta && <><span>·</span><span>⏱ {run.meta.latencyMs}ms</span><span>·</span><span>{run.meta.tokenIn + run.meta.tokenOut} tokens</span></>}
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500 mb-2 line-clamp-2 font-mono bg-gray-50 rounded p-2">{run.prompt.slice(0, 150)}...</div>
                      <div className="text-xs text-gray-600 mb-3 line-clamp-2">{run.output.slice(0, 200)}...</div>
                      <div className="flex gap-1.5">
                        <button onClick={() => { setTestPrompt(run.prompt); setTestOutput(run.output); setTestMeta(run.meta); setShowRuns(false); }}
                          className="text-xs font-semibold text-[#5DCAA5] px-2.5 py-1 rounded border border-gray-200 hover:border-[#5DCAA5]">Open</button>
                        <button onClick={() => { setTestPrompt(run.prompt); setShowRuns(false); }}
                          className="text-xs font-semibold text-[#6B5CE7] px-2.5 py-1 rounded border border-gray-200 hover:border-[#6B5CE7]">Edit & Re-run</button>
                        <button onClick={() => navigator.clipboard.writeText(run.output)}
                          className="text-xs font-semibold text-gray-500 px-2.5 py-1 rounded border border-gray-200">📋 Copy Output</button>
                        <button onClick={() => setSavedRuns(prev => prev.filter(r => r.id !== run.id))}
                          className="text-xs font-semibold text-red-400 px-2.5 py-1 rounded border border-red-200 hover:bg-red-50 opacity-0 group-hover:opacity-100">Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ═══ FACTORY ═══ */}
      {view === 'factory' && (
        <div className="max-w-3xl mx-auto px-4 pb-6">
          <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-lg">
            {([['app', '📱 App'], ['agent', '🤖 Agent'], ['workflow', '⚙️ Flow'], ['skill', '🧩 Skill'], ['playbook', '📋 Playbook'], ['integration', '🔌 Integration']] as [FactoryType, string][]).map(([t, label]) => (
              <button key={t} onClick={() => { setFactoryType(t); setFactoryOutput(''); }}
                className={`flex-1 py-2 rounded-md text-sm font-medium ${factoryType === t ? 'bg-white shadow-sm' : 'text-gray-500'}`}>
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-3 mb-4">
            {/* Name input with keyword suggestions */}
            <div>
              <div className="relative">
                <input placeholder={factoryType === 'app' ? 'App name (e.g., CRM Dashboard, Pet Grooming Scheduler)' : factoryType === 'agent' ? 'Agent name (e.g., Code Review Agent, Sales Coach)' : 'Workflow name (e.g., Lead Onboarding, Bug Triage)'}
                  value={factoryInputs.name || ''} onChange={(e) => handleFactoryNameChange(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                {analyzingIdea && <div className="absolute right-3 top-2.5 w-4 h-4 border-2 border-gray-200 border-t-[#6B5CE7] rounded-full animate-spin" />}
              </div>
              {factoryType === 'app' && !factoryInputs.name && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  <span className="text-[10px] text-gray-400">Ideas:</span>
                  {getAppKeywords().map(k => (
                    <button key={k} onClick={() => setFactoryInputs({ ...factoryInputs, name: k.charAt(0).toUpperCase() + k.slice(1) + ' App' })}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-gray-50 text-gray-500 hover:bg-[#D85A30]/10 hover:text-[#D85A30] capitalize">{k}</button>
                  ))}
                </div>
              )}
            </div>

            {/* App Factory with suggestions */}
            {factoryType === 'app' && (() => {
              const suggestions = getAppSuggestions(factoryInputs.name || '');
              const aiSug = !suggestions ? aiSuggestions : null;
              return (
                <>
                  {/* AI-generated suggestions when no preset match */}
                  {aiSug && (
                    <div className="bg-[#6B5CE7]/5 border border-[#6B5CE7]/15 rounded-xl p-3 text-xs">
                      <div className="font-semibold text-[#6B5CE7] mb-1">🤖 AI Analysis: {aiSug.description}</div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Types:</span>
                        {(aiSug.types || []).map((t: string) => (
                          <button key={t} onClick={() => setFactoryInputs(prev => ({ ...prev, type: t }))}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${factoryInputs.type === t ? 'bg-[#6B5CE7]/10 border-[#6B5CE7] text-[#6B5CE7]' : 'border-gray-200 text-gray-500 hover:border-[#6B5CE7]'}`}>{t}</button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Features:</span>
                        {(aiSug.features || []).map((f: string) => (
                          <button key={f} onClick={() => {
                            const current = (factoryInputs.features || '').split(',').map((s: string) => s.trim()).filter(Boolean);
                            if (!current.includes(f)) setFactoryInputs(prev => ({ ...prev, features: [...current, f].join(', ') }));
                          }}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${(factoryInputs.features || '').includes(f) ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-500 hover:border-[#5DCAA5]'}`}>{f}</button>
                        ))}
                      </div>
                      <button onClick={() => setFactoryInputs(prev => ({ ...prev, type: (aiSug.types || [])[0], features: (aiSug.features || []).join(', '), ui: aiSug.uiLevel || 'premium', ai: aiSug.aiLevel || 'basic' }))}
                        className="text-[10px] font-semibold text-[#6B5CE7] hover:underline mt-1">Apply all AI suggestions</button>
                    </div>
                  )}
                  {suggestions && (
                    <div className="bg-[#D85A30]/5 border border-[#D85A30]/15 rounded-xl p-3 text-xs">
                      <div className="font-semibold text-[#D85A30] mb-1">💡 {suggestions.description}</div>
                      <div className="text-gray-500 mb-2">Suggested configuration based on &quot;{factoryInputs.name}&quot;:</div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Types:</span>
                        {suggestions.types.map(t => (
                          <button key={t} onClick={() => setFactoryInputs(prev => ({ ...prev, type: t }))}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${factoryInputs.type === t ? 'bg-[#D85A30]/10 border-[#D85A30] text-[#D85A30]' : 'border-gray-200 text-gray-500 hover:border-[#D85A30]'}`}>{t}</button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Features:</span>
                        {suggestions.features.map(f => (
                          <button key={f} onClick={() => {
                            const current = (factoryInputs.features || '').split(',').map(s => s.trim()).filter(Boolean);
                            if (!current.includes(f)) setFactoryInputs(prev => ({ ...prev, features: [...current, f].join(', ') }));
                          }}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${(factoryInputs.features || '').includes(f) ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-500 hover:border-[#5DCAA5]'}`}>{f}</button>
                        ))}
                      </div>
                      <button onClick={() => setFactoryInputs(prev => ({ ...prev, type: suggestions.types[0], features: suggestions.features.join(', '), ui: suggestions.uiLevel, ai: suggestions.aiLevel }))}
                        className="text-[10px] font-semibold text-[#D85A30] hover:underline mt-1">Apply all suggestions</button>
                    </div>
                  )}
                  <input placeholder="App type (e.g., dashboard, SaaS, marketplace)" value={factoryInputs.type || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, type: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                  <textarea placeholder="Features (comma-separated)" value={factoryInputs.features || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, features: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5] resize-y min-h-[40px]" rows={2} />
                  <div className="flex gap-2">
                    <select value={factoryInputs.ui || suggestions?.uiLevel || 'premium'} onChange={(e) => setFactoryInputs({ ...factoryInputs, ui: e.target.value })}
                      className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none">
                      <option value="minimal">Minimal UI</option><option value="standard">Standard</option><option value="premium">Premium</option>
                    </select>
                    <select value={factoryInputs.ai || suggestions?.aiLevel || 'basic'} onChange={(e) => setFactoryInputs({ ...factoryInputs, ai: e.target.value })}
                      className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none">
                      <option value="none">No AI</option><option value="basic">Basic AI</option><option value="heavy">Heavy AI</option><option value="core">AI-core</option>
                    </select>
                  </div>
                </>
              );
            })()}

            {/* Agent Factory with suggestions */}
            {factoryType === 'agent' && (() => {
              const suggestions = getAgentSuggestions(factoryInputs.name || '');
              const aiSug = !suggestions ? aiSuggestions : null;
              return (
                <>
                  {aiSug && (
                    <div className="bg-[#6B5CE7]/5 border border-[#6B5CE7]/15 rounded-xl p-3 text-xs">
                      <div className="font-semibold text-[#6B5CE7] mb-1">🤖 AI Analysis: {aiSug.description}</div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Roles:</span>
                        {(aiSug.roles || []).map((r: string) => (
                          <button key={r} onClick={() => setFactoryInputs(prev => ({ ...prev, role: r }))}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${factoryInputs.role === r ? 'bg-[#6B5CE7]/10 border-[#6B5CE7] text-[#6B5CE7]' : 'border-gray-200 text-gray-500 hover:border-[#6B5CE7]'}`}>{r}</button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Tools:</span>
                        {(aiSug.tools || []).map((t: string) => (
                          <button key={t} onClick={() => {
                            const current = (factoryInputs.tools || '').split(',').map((s: string) => s.trim()).filter(Boolean);
                            if (!current.includes(t)) setFactoryInputs(prev => ({ ...prev, tools: [...current, t].join(', ') }));
                          }}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${(factoryInputs.tools || '').includes(t) ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-500 hover:border-[#5DCAA5]'}`}>{t}</button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[10px] text-gray-400">Style:</span>
                        {(aiSug.personalities || []).map((p: string) => (
                          <button key={p} onClick={() => setFactoryInputs(prev => ({ ...prev, personality: p }))}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${factoryInputs.personality === p ? 'bg-[#E8C86A]/10 border-[#E8C86A] text-[#BA7517]' : 'border-gray-200 text-gray-500 hover:border-[#E8C86A]'}`}>{p}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  {suggestions && (
                    <div className="bg-[#6B5CE7]/5 border border-[#6B5CE7]/15 rounded-xl p-3 text-xs">
                      <div className="font-semibold text-[#6B5CE7] mb-2">💡 Suggestions for &quot;{factoryInputs.name}&quot;</div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Roles:</span>
                        {suggestions.roles.map(r => (
                          <button key={r} onClick={() => setFactoryInputs(prev => ({ ...prev, role: r }))}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${factoryInputs.role === r ? 'bg-[#6B5CE7]/10 border-[#6B5CE7] text-[#6B5CE7]' : 'border-gray-200 text-gray-500 hover:border-[#6B5CE7]'}`}>{r}</button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Tools:</span>
                        {suggestions.tools.map(t => (
                          <button key={t} onClick={() => {
                            const current = (factoryInputs.tools || '').split(',').map(s => s.trim()).filter(Boolean);
                            if (!current.includes(t)) setFactoryInputs(prev => ({ ...prev, tools: [...current, t].join(', ') }));
                          }}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${(factoryInputs.tools || '').includes(t) ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-500 hover:border-[#5DCAA5]'}`}>{t}</button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[10px] text-gray-400">Style:</span>
                        {suggestions.personalities.map(p => (
                          <button key={p} onClick={() => setFactoryInputs(prev => ({ ...prev, personality: p }))}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${factoryInputs.personality === p ? 'bg-[#E8C86A]/10 border-[#E8C86A] text-[#BA7517]' : 'border-gray-200 text-gray-500 hover:border-[#E8C86A]'}`}>{p}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  <input placeholder="Agent role" value={factoryInputs.role || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, role: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                  <input placeholder="Tools (comma-separated)" value={factoryInputs.tools || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, tools: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                  <input placeholder="Personality" value={factoryInputs.personality || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, personality: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                </>
              );
            })()}

            {/* Workflow Factory with suggestions */}
            {factoryType === 'workflow' && (() => {
              const suggestions = getWorkflowSuggestions(factoryInputs.name || '');
              const aiSug = !suggestions ? aiSuggestions : null;
              return (
                <>
                  {aiSug && (
                    <div className="bg-[#0F8A8A]/5 border border-[#0F8A8A]/15 rounded-xl p-3 text-xs">
                      <div className="font-semibold text-[#0F8A8A] mb-1">🤖 AI Analysis: {aiSug.description}</div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Triggers:</span>
                        {(aiSug.triggers || []).map((t: string) => (
                          <button key={t} onClick={() => setFactoryInputs(prev => ({ ...prev, trigger: t }))}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${factoryInputs.trigger === t ? 'bg-[#0F8A8A]/10 border-[#0F8A8A] text-[#0F8A8A]' : 'border-gray-200 text-gray-500 hover:border-[#0F8A8A]'}`}>{t}</button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Steps:</span>
                        {(aiSug.steps || []).map((s: string) => (
                          <button key={s} onClick={() => {
                            const current = factoryInputs.steps || '';
                            if (!current.includes(s)) setFactoryInputs(prev => ({ ...prev, steps: current ? current + '\n' + s : s }));
                          }}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${(factoryInputs.steps || '').includes(s) ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-500 hover:border-[#5DCAA5]'}`}>{s}</button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[10px] text-gray-400">Outputs:</span>
                        {(aiSug.outputs || []).map((o: string) => (
                          <button key={o} onClick={() => setFactoryInputs(prev => ({ ...prev, output: o }))}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${factoryInputs.output === o ? 'bg-[#E8C86A]/10 border-[#E8C86A] text-[#BA7517]' : 'border-gray-200 text-gray-500 hover:border-[#E8C86A]'}`}>{o}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  {suggestions && (
                    <div className="bg-[#0F8A8A]/5 border border-[#0F8A8A]/15 rounded-xl p-3 text-xs">
                      <div className="font-semibold text-[#0F8A8A] mb-2">💡 Suggestions for &quot;{factoryInputs.name}&quot;</div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Triggers:</span>
                        {suggestions.triggers.map(t => (
                          <button key={t} onClick={() => setFactoryInputs(prev => ({ ...prev, trigger: t }))}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${factoryInputs.trigger === t ? 'bg-[#0F8A8A]/10 border-[#0F8A8A] text-[#0F8A8A]' : 'border-gray-200 text-gray-500 hover:border-[#0F8A8A]'}`}>{t}</button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        <span className="text-[10px] text-gray-400">Steps:</span>
                        {suggestions.steps.map(s => (
                          <button key={s} onClick={() => {
                            const current = factoryInputs.steps || '';
                            if (!current.includes(s)) setFactoryInputs(prev => ({ ...prev, steps: current ? current + '\n' + s : s }));
                          }}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${(factoryInputs.steps || '').includes(s) ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-500 hover:border-[#5DCAA5]'}`}>{s}</button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[10px] text-gray-400">Outputs:</span>
                        {suggestions.outputs.map(o => (
                          <button key={o} onClick={() => setFactoryInputs(prev => ({ ...prev, output: o }))}
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${factoryInputs.output === o ? 'bg-[#E8C86A]/10 border-[#E8C86A] text-[#BA7517]' : 'border-gray-200 text-gray-500 hover:border-[#E8C86A]'}`}>{o}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  <input placeholder="Trigger" value={factoryInputs.trigger || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, trigger: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                  <textarea placeholder="Steps (describe the workflow)" value={factoryInputs.steps || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, steps: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5] resize-y min-h-[60px]" rows={3} />
                  <input placeholder="Output format" value={factoryInputs.output || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, output: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                </>
              );
            })()}

            {/* Skill Factory */}
            {factoryType === 'skill' && (
              <>
                {aiSuggestions && (
                  <div className="bg-[#C026A6]/5 border border-[#C026A6]/15 rounded-xl p-3 text-xs">
                    <div className="font-semibold text-[#C026A6] mb-1">🤖 AI Analysis: {aiSuggestions.description}</div>
                    <div className="flex flex-wrap gap-1">{(aiSuggestions.features || aiSuggestions.capabilities || []).map((f: string) => (
                      <button key={f} onClick={() => setFactoryInputs(prev => ({ ...prev, capabilities: (prev.capabilities || '') + (prev.capabilities ? ', ' : '') + f }))}
                        className="text-[10px] px-1.5 py-0.5 rounded border border-gray-200 text-gray-500 hover:border-[#C026A6]">{f}</button>
                    ))}</div>
                  </div>
                )}
                <input placeholder="Skill description (what does this skill do?)" value={factoryInputs.description || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, description: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                <input placeholder="Input format (e.g., text, JSON, file, URL)" value={factoryInputs.input || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, input: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                <input placeholder="Output format (e.g., summary, report, code, data)" value={factoryInputs.output || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, output: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                <textarea placeholder="Capabilities (comma-separated)" value={factoryInputs.capabilities || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, capabilities: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5] resize-y" rows={2} />
              </>
            )}

            {/* Playbook Factory */}
            {factoryType === 'playbook' && (
              <>
                {aiSuggestions && (
                  <div className="bg-[#E8C86A]/5 border border-[#E8C86A]/15 rounded-xl p-3 text-xs">
                    <div className="font-semibold text-[#BA7517] mb-1">🤖 AI Analysis: {aiSuggestions.description}</div>
                    <div className="flex flex-wrap gap-1">{(aiSuggestions.steps || aiSuggestions.phases || []).map((s: string) => (
                      <button key={s} onClick={() => setFactoryInputs(prev => ({ ...prev, phases: (prev.phases || '') + (prev.phases ? '\n' : '') + s }))}
                        className="text-[10px] px-1.5 py-0.5 rounded border border-gray-200 text-gray-500 hover:border-[#E8C86A]">{s}</button>
                    ))}</div>
                  </div>
                )}
                <input placeholder="Scenario (e.g., Incident Response, New Client Onboarding)" value={factoryInputs.scenario || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, scenario: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                <textarea placeholder="Phases / Steps (describe the runbook)" value={factoryInputs.phases || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, phases: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5] resize-y" rows={4} />
                <input placeholder="Team roles involved" value={factoryInputs.roles || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, roles: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                <input placeholder="Success criteria" value={factoryInputs.success || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, success: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
              </>
            )}

            {/* Integration Factory */}
            {factoryType === 'integration' && (
              <>
                {aiSuggestions && (
                  <div className="bg-[#2563EB]/5 border border-[#2563EB]/15 rounded-xl p-3 text-xs">
                    <div className="font-semibold text-[#2563EB] mb-1">🤖 AI Analysis: {aiSuggestions.description}</div>
                    <div className="flex flex-wrap gap-1">{(aiSuggestions.features || aiSuggestions.capabilities || []).map((f: string) => (
                      <button key={f} onClick={() => setFactoryInputs(prev => ({ ...prev, dataFlow: (prev.dataFlow || '') + (prev.dataFlow ? ', ' : '') + f }))}
                        className="text-[10px] px-1.5 py-0.5 rounded border border-gray-200 text-gray-500 hover:border-[#2563EB]">{f}</button>
                    ))}</div>
                  </div>
                )}
                <input placeholder="Source system (e.g., Slack, Gmail, Shopify)" value={factoryInputs.source || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, source: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                <input placeholder="Destination system (e.g., CRM, Database, Notion)" value={factoryInputs.destination || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, destination: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
                <textarea placeholder="Data flow description (what data moves, how it transforms)" value={factoryInputs.dataFlow || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, dataFlow: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5] resize-y" rows={3} />
                <input placeholder="Authentication method (API key, OAuth, webhook)" value={factoryInputs.auth || ''} onChange={(e) => setFactoryInputs({ ...factoryInputs, auth: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5]" />
              </>
            )}
          </div>

          {/* GitHub Repo Search */}
          <div className="mb-4">
            <button onClick={() => setShowGhSearch(!showGhSearch)}
              className="text-xs font-semibold text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">
              {showGhSearch ? '▼' : '▶'} 🔍 Find relevant GitHub repos
              {savedRepos.length > 0 && <span className="text-[10px] text-[#5DCAA5]">({savedRepos.length} saved)</span>}
            </button>
            {showGhSearch && (
              <div className="bg-white border border-gray-200 rounded-xl p-3" style={{ animation: 'slideDown 0.2s var(--ease-out)' }}>
                <div className="flex gap-2 mb-2">
                  <input value={ghQuery} onChange={(e) => setGhQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && searchGitHub()}
                    placeholder={`Search GitHub for ${factoryType} repos...`}
                    className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
                  <button onClick={() => searchGitHub()} disabled={ghSearching}
                    className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-semibold">{ghSearching ? '...' : 'Search'}</button>
                  {factoryInputs.name && (
                    <button onClick={() => { setGhQuery(factoryInputs.name); searchGitHub(factoryInputs.name); }}
                      className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold text-gray-600">Auto</button>
                  )}
                </div>

                {ghResults.length > 0 && (
                  <div className="space-y-1.5 max-h-[250px] overflow-auto">
                    {ghResults.map((repo) => (
                      <div key={repo.id} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50 group">
                        <div className="min-w-0 flex-1">
                          <a href={repo.url} target="_blank" rel="noopener" className="text-xs font-semibold text-gray-900 hover:text-[#5DCAA5] truncate block">{repo.name}</a>
                          <div className="text-[10px] text-gray-400 truncate">{repo.description}</div>
                          <div className="flex gap-2 mt-0.5">
                            <span className="text-[9px] text-gray-400">⭐ {repo.stars?.toLocaleString()}</span>
                            {repo.language && <span className="text-[9px] text-gray-400">{repo.language}</span>}
                            {repo.license && <span className="text-[9px] text-gray-400">{repo.license}</span>}
                          </div>
                        </div>
                        <button onClick={() => saveRepo(repo)}
                          className={`text-[10px] px-2 py-0.5 rounded shrink-0 ml-2 ${savedRepos.some((r: any) => r.id === repo.id) ? 'bg-[#5DCAA5]/10 text-[#0F8A8A]' : 'bg-gray-100 text-gray-500 hover:bg-[#5DCAA5]/10 hover:text-[#0F8A8A]'}`}>
                          {savedRepos.some((r: any) => r.id === repo.id) ? '✓ Saved' : '+ Save'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Saved repos */}
                {savedRepos.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Saved Repos ({savedRepos.length})</div>
                    <div className="flex flex-wrap gap-1">
                      {savedRepos.map((repo: any) => (
                        <div key={repo.id} className="flex items-center gap-1 text-[10px] bg-[#5DCAA5]/10 text-[#0F8A8A] px-2 py-0.5 rounded group">
                          <a href={repo.url} target="_blank" rel="noopener" className="hover:underline">{repo.name.split('/')[1]}</a>
                          <span className="text-gray-400">⭐{repo.stars}</span>
                          <button onClick={() => setSavedRepos((prev: any[]) => prev.filter((r: any) => r.id !== repo.id))}
                            className="text-red-400 opacity-0 group-hover:opacity-100">×</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <button onClick={handleFactory} disabled={generating || !factoryInputs.name}
            className="px-6 py-2.5 bg-[#D85A30] text-white rounded-lg text-sm font-semibold hover:bg-[#b94820] disabled:opacity-40 mb-4">
            {generating ? '⏳ Generating...' : `🏭 Generate ${factoryType.charAt(0).toUpperCase() + factoryType.slice(1)} Prompt`}
          </button>

          {factoryOutput && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-400 uppercase">Generated Prompt</span>
                <div className="flex gap-2">
                  <button onClick={() => navigator.clipboard.writeText(factoryOutput)} className="text-xs text-[#5DCAA5] font-semibold">📋 Copy</button>
                  <button onClick={() => { setTestPrompt(factoryOutput); setView('test'); }} className="text-xs text-[#6B5CE7] font-semibold">🧪 Test</button>
                  <button onClick={() => {
                    const name = `${factoryType}: ${factoryInputs.name || 'Untitled'}`;
                    setSavedPrompts(prev => [{ id: 'prompt-' + Date.now(), name, mode: 'enterprise', blocks: [{ id: uid(), category: factoryType === 'app' ? 'architecture' : factoryType === 'agent' ? 'role' : 'execution', label: name, content: factoryOutput, sortOrder: 0, weight: 9, enabled: true, locked: false, required: false }], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, ...prev]);
                    alert('Saved to Library!');
                  }} className="text-xs text-[#D85A30] font-semibold">💾 Save to Library</button>
                </div>
              </div>
              <pre className="bg-[#0d1117] text-[#e6edf3] rounded-xl p-5 text-sm font-mono overflow-auto max-h-[300px] whitespace-pre-wrap leading-relaxed">{factoryOutput}</pre>
            </div>
          )}

          {/* AI Suggestions — based on existing prompts */}
          {!generating && !factoryOutput && savedPrompts.length > 0 && (
            <div className="mt-6 bg-gradient-to-r from-[#6B5CE7]/5 to-[#D85A30]/5 border border-[#6B5CE7]/10 rounded-xl p-4">
              <div className="text-xs font-bold text-[#6B5CE7] mb-2">💡 Suggestions based on your {savedPrompts.length} saved prompts</div>
              <div className="space-y-2">
                {savedPrompts.slice(0, 3).map((p) => {
                  const hasRole = p.blocks.some(b => b.category === 'role');
                  const hasOutput = p.blocks.some(b => b.category === 'output');
                  const hasSecurity = p.blocks.some(b => b.category === 'security');
                  return (
                    <div key={p.id} className="text-xs text-gray-600">
                      <span className="font-semibold">{p.name}</span>:
                      {!hasRole && <span className="text-amber-600 ml-1">Missing role definition.</span>}
                      {!hasOutput && <span className="text-amber-600 ml-1">No output format specified.</span>}
                      {!hasSecurity && <span className="text-blue-500 ml-1">Consider adding security constraints.</span>}
                      {hasRole && hasOutput && hasSecurity && <span className="text-green-600 ml-1">Well-structured prompt ✓</span>}
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 pt-3 border-t border-gray-200">
                <div className="text-xs font-bold text-[#D85A30] mb-1.5">🏭 App ideas from your prompt patterns</div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    savedPrompts.some(p => p.blocks.some(b => b.content.toLowerCase().includes('api'))) && 'API Documentation Generator',
                    savedPrompts.some(p => p.blocks.some(b => b.content.toLowerCase().includes('test'))) && 'Test Suite Builder',
                    savedPrompts.some(p => p.blocks.some(b => b.content.toLowerCase().includes('data'))) && 'Data Pipeline Designer',
                    savedPrompts.some(p => p.blocks.some(b => b.content.toLowerCase().includes('report'))) && 'Report Generator',
                    savedPrompts.some(p => p.blocks.some(b => b.content.toLowerCase().includes('email'))) && 'Email Campaign Builder',
                    savedPrompts.some(p => p.blocks.some(b => b.content.toLowerCase().includes('code'))) && 'Code Review Automation',
                    'Custom Agent Team',
                    'Workflow Automation Hub',
                  ].filter(Boolean).slice(0, 5).map((idea) => (
                    <button key={idea as string} onClick={() => setFactoryInputs({ ...factoryInputs, name: idea as string })}
                      className="text-[10px] px-2 py-1 rounded bg-white border border-gray-200 text-gray-600 hover:border-[#D85A30] hover:text-[#D85A30]">
                      {idea}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ FLOATING HELP BUTTON + PANEL ═══ */}
      <button onClick={() => setShowHelp(!showHelp)}
        className="fixed bottom-20 right-4 w-10 h-10 rounded-full bg-[#6B5CE7] text-white flex items-center justify-center text-lg shadow-lg hover:bg-[#534AB7] transition-colors z-40"
        title="Help">
        ?
      </button>

      {showHelp && (
        <div className="fixed bottom-32 right-4 w-80 bg-white border border-gray-200 rounded-xl shadow-xl z-40 animate-[fadeUp_0.2s_ease] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-[#6B5CE7]/5">
            <span className="text-sm font-bold text-[#6B5CE7]">{helpContent[view]?.title || 'Help'}</span>
            <div className="flex gap-2">
              <button onClick={() => setShowGuide(true)} className="text-[10px] text-[#6B5CE7] hover:underline">Full Guide</button>
              <button onClick={() => setShowHelp(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
          </div>
          <div className="p-4 max-h-64 overflow-auto">
            <ul className="space-y-2">
              {helpContent[view]?.tips.map((tip, i) => (
                <li key={i} className="text-xs text-gray-600 flex gap-2">
                  <span className="text-[#6B5CE7] shrink-0">•</span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
