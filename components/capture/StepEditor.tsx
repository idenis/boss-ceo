'use client';

import { useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import type { GuideStep } from '@/lib/capture/types';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

interface StepEditorProps {
  steps: GuideStep[];
  title: string;
  onUpdate: (steps: GuideStep[], title: string) => void;
}

function uid() { return 'step-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5); }

export default function StepEditor({ steps, title, onUpdate }: StepEditorProps) {
  const [editingTitle, setEditingTitle] = useState(title);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const [enhancingStep, setEnhancingStep] = useState<string | null>(null);
  const [enhancingAll, setEnhancingAll] = useState(false);
  const [generatingImage, setGeneratingImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);

  // Update title
  const updateTitle = (t: string) => {
    setEditingTitle(t);
    onUpdate(steps, t);
  };

  // Update a step
  const updateStep = (id: string, updates: Partial<GuideStep>) => {
    onUpdate(steps.map(s => s.id === id ? { ...s, ...updates } : s), editingTitle);
  };

  // Add new step
  const addStep = (afterId?: string) => {
    const newStep: GuideStep = {
      id: uid(),
      stepNumber: steps.length + 1,
      title: '',
      description: '',
    };
    if (afterId) {
      const idx = steps.findIndex(s => s.id === afterId);
      const newSteps = [...steps];
      newSteps.splice(idx + 1, 0, newStep);
      // Re-number
      onUpdate(newSteps.map((s, i) => ({ ...s, stepNumber: i + 1 })), editingTitle);
    } else {
      onUpdate([...steps, newStep].map((s, i) => ({ ...s, stepNumber: i + 1 })), editingTitle);
    }
    setExpandedStep(newStep.id);
  };

  // Delete step
  const deleteStep = (id: string) => {
    onUpdate(steps.filter(s => s.id !== id).map((s, i) => ({ ...s, stepNumber: i + 1 })), editingTitle);
  };

  // Move step
  const moveStep = (id: string, direction: -1 | 1) => {
    const idx = steps.findIndex(s => s.id === id);
    if (idx < 0) return;
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= steps.length) return;
    const arr = [...steps];
    [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
    onUpdate(arr.map((s, i) => ({ ...s, stepNumber: i + 1 })), editingTitle);
  };

  // Duplicate step
  const duplicateStep = (id: string) => {
    const step = steps.find(s => s.id === id);
    if (!step) return;
    const idx = steps.findIndex(s => s.id === id);
    const newStep = { ...step, id: uid(), title: step.title + ' (copy)' };
    const arr = [...steps];
    arr.splice(idx + 1, 0, newStep);
    onUpdate(arr.map((s, i) => ({ ...s, stepNumber: i + 1 })), editingTitle);
  };

  // Upload image/video for a step
  const handleFileUpload = (stepId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (file.type.startsWith('image/')) {
        updateStep(stepId, { screenshot: dataUrl });
      } else if (file.type.startsWith('video/')) {
        updateStep(stepId, { screenshot: dataUrl }); // store as media
      }
    };
    reader.readAsDataURL(file);
  };

  // AI: Enhance a single step
  const enhanceStep = async (step: GuideStep) => {
    setEnhancingStep(step.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { alert('Sign in first'); return; }
      const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({
          provider: 'anthropic', app: 'capture', model: 'claude-sonnet-4-20250514', max_tokens: 1000,
          messages: [{ role: 'user', content: `Enhance this step-by-step guide step. Make it more detailed, clearer, and professional. Add specific UI elements, expected results, and troubleshooting tips.

Guide: "${editingTitle}"
Step ${step.stepNumber}: "${step.title}"
Current description: "${step.description}"

Return ONLY a JSON object:
{
  "title": "Improved title (imperative verb, specific)",
  "description": "Enhanced description with:\n- What to do (specific clicks, fields, buttons)\n- What you should see (expected result)\n- Why this matters\n${step.description?.includes('⚠️') ? '' : '- ⚠️ WARNING if applicable'}\n${step.description?.includes('💡') ? '' : '- 💡 TIP for efficiency'}"
}` }],
        }),
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || '';
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        const enhanced = JSON.parse(match[0]);
        updateStep(step.id, { title: enhanced.title, description: enhanced.description });
      }
    } catch (err: any) { alert('Enhance failed: ' + err.message); }
    setEnhancingStep(null);
  };

  // AI: Enhance all steps
  const enhanceAllSteps = async () => {
    setEnhancingAll(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({
          provider: 'anthropic', app: 'capture', model: 'claude-sonnet-4-20250514', max_tokens: 6000,
          messages: [{ role: 'user', content: `Enhance this entire step-by-step guide. Improve every step, add missing steps if needed, improve titles and descriptions.

Guide: "${editingTitle}"
Steps:
${steps.map(s => `${s.stepNumber}. ${s.title}\n   ${s.description}`).join('\n\n')}

Return ONLY a JSON object:
{
  "title": "Improved guide title",
  "steps": [
    {
      "stepNumber": 1,
      "title": "Clear imperative title",
      "description": "Detailed description with what/why/expected result/tips/warnings"
    }
  ]
}

Rules:
- Keep all existing steps but improve them
- Add 1-3 new steps if the guide is missing important parts
- Every description should be 2-4 sentences minimum
- Include ⚠️ WARNING and 💡 TIP where relevant` }],
        }),
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || '';
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        const enhanced = JSON.parse(match[0]);
        const newSteps = (enhanced.steps || []).map((s: any, i: number) => ({
          id: steps[i]?.id || uid(),
          stepNumber: i + 1,
          title: s.title,
          description: s.description,
          screenshot: steps[i]?.screenshot,
          action: s.action || steps[i]?.action,
          url: steps[i]?.url,
        }));
        onUpdate(newSteps, enhanced.title || editingTitle);
        setEditingTitle(enhanced.title || editingTitle);
      }
    } catch (err: any) { alert('Enhance failed: ' + err.message); }
    setEnhancingAll(false);
  };

  // AI: Generate illustration for a step
  const generateStepImage = async (step: GuideStep) => {
    setGeneratingImage(step.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      // Generate an SVG illustration description, then create it
      const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({
          provider: 'anthropic', app: 'capture', model: 'claude-sonnet-4-20250514', max_tokens: 2000,
          messages: [{ role: 'user', content: `Generate an SVG illustration for this guide step. Create a clean, minimal, instructional diagram.

Step: "${step.title}"
Description: "${step.description}"

Return ONLY a valid SVG element (no markdown, no explanation). The SVG should:
- Be 600x400 viewBox
- Use clean, flat design
- Include relevant icons/arrows/labels
- Use these colors: #5DCAA5 (teal), #6B5CE7 (violet), #1a1a1a (text), #f3f4f6 (bg)
- Show the action described in the step (clicking a button, navigating, typing, etc.)
- Include text labels
- Be self-contained (no external references)

Start with <svg and end with </svg>` }],
        }),
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || '';
      const svgMatch = text.match(/<svg[\s\S]*<\/svg>/);
      if (svgMatch) {
        const svgDataUrl = 'data:image/svg+xml;base64,' + btoa(svgMatch[0]);
        updateStep(step.id, { screenshot: svgDataUrl });
      } else {
        alert('Could not generate illustration');
      }
    } catch (err: any) { alert('Generation failed: ' + err.message); }
    setGeneratingImage(null);
  };

  return (
    <div>
      {/* Title */}
      <div className="mb-4">
        <input value={editingTitle} onChange={(e) => updateTitle(e.target.value)}
          className="w-full text-lg font-bold tracking-tight outline-none bg-transparent border-b border-transparent hover:border-gray-200 focus:border-[#5DCAA5] pb-1 transition-colors"
          placeholder="Guide title..." />
      </div>

      {/* Bulk actions */}
      <div className="flex gap-2 mb-4">
        <button onClick={enhanceAllSteps} disabled={enhancingAll}
          className="text-xs font-semibold text-[#6B5CE7] px-3 py-1.5 rounded-lg border border-[#6B5CE7]/30 hover:bg-[#6B5CE7]/5 disabled:opacity-50">
          {enhancingAll ? '✨ Enhancing all...' : '✨ AI Enhance All Steps'}
        </button>
        <button onClick={() => addStep()}
          className="text-xs font-semibold text-[#5DCAA5] px-3 py-1.5 rounded-lg border border-[#5DCAA5]/30 hover:bg-[#5DCAA5]/5">
          + Add Step
        </button>
        <span className="text-xs text-gray-400 ml-auto self-center">{steps.length} steps</span>
      </div>

      {/* Steps */}
      <div className="space-y-3">
        {steps.map((step, i) => {
          const isExpanded = expandedStep === step.id;
          return (
            <div key={step.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-gray-300 transition-colors" style={{ animation: `fadeUp 0.2s var(--ease-out) ${i * 0.03}s both` }}>
              {/* Step header */}
              <div className="flex items-start gap-3 p-4 cursor-pointer" onClick={() => setExpandedStep(isExpanded ? null : step.id)}>
                <div className="w-8 h-8 rounded-full bg-[#6B5CE7] text-white flex items-center justify-center text-sm font-bold shrink-0">{step.stepNumber}</div>
                <div className="flex-1 min-w-0">
                  <input value={step.title} onChange={(e) => updateStep(step.id, { title: e.target.value })}
                    onClick={(e) => e.stopPropagation()}
                    placeholder="Step title..."
                    className="w-full text-sm font-semibold outline-none bg-transparent" />
                  {!isExpanded && step.description && (
                    <div className="text-xs text-gray-400 mt-0.5 truncate">{step.description.slice(0, 80)}...</div>
                  )}
                </div>
                {step.screenshot && <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden shrink-0"><img src={step.screenshot} alt="" className="w-full h-full object-cover" /></div>}
                <span className="text-xs text-gray-300 shrink-0">{isExpanded ? '▲' : '▼'}</span>
              </div>

              {/* Expanded editor */}
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-gray-100" style={{ animation: 'slideDown 0.2s var(--ease-out)' }}>
                  {/* Description */}
                  <textarea value={step.description} onChange={(e) => updateStep(step.id, { description: e.target.value })}
                    placeholder="Describe what to do, what to expect, and why it matters..."
                    className="w-full mt-3 px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5] resize-y min-h-[100px]"
                    rows={4} />

                  {/* Media */}
                  {step.screenshot && (
                    <div className="mt-3 relative group">
                      <img src={step.screenshot} alt={step.title} className="w-full max-h-[250px] object-contain rounded-lg border border-gray-200" />
                      <button onClick={() => updateStep(step.id, { screenshot: undefined })}
                        className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-500 text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">✕</button>
                    </div>
                  )}

                  {/* Media actions */}
                  <div className="flex gap-1.5 mt-3 flex-wrap">
                    <button onClick={() => { setUploadingFor(step.id); fileInputRef.current?.click(); }}
                      className="text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-gray-200 text-gray-500 hover:border-[#5DCAA5]">
                      📎 Upload Image/Video
                    </button>
                    <button onClick={() => generateStepImage(step)} disabled={generatingImage === step.id}
                      className="text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-[#6B5CE7]/30 text-[#6B5CE7] hover:bg-[#6B5CE7]/5 disabled:opacity-50">
                      {generatingImage === step.id ? '🎨 Generating...' : '🎨 AI Generate Illustration'}
                    </button>
                    <button onClick={() => enhanceStep(step)} disabled={enhancingStep === step.id}
                      className="text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-[#5DCAA5]/30 text-[#0F8A8A] hover:bg-[#5DCAA5]/5 disabled:opacity-50">
                      {enhancingStep === step.id ? '✨ Enhancing...' : '✨ AI Enhance Step'}
                    </button>
                  </div>

                  {/* Step actions */}
                  <div className="flex gap-1.5 mt-3 pt-3 border-t border-gray-100">
                    <button onClick={() => moveStep(step.id, -1)} disabled={i === 0} className="text-[10px] text-gray-400 px-2 py-1 rounded border border-gray-200 disabled:opacity-30">▲ Up</button>
                    <button onClick={() => moveStep(step.id, 1)} disabled={i === steps.length - 1} className="text-[10px] text-gray-400 px-2 py-1 rounded border border-gray-200 disabled:opacity-30">▼ Down</button>
                    <button onClick={() => duplicateStep(step.id)} className="text-[10px] text-gray-400 px-2 py-1 rounded border border-gray-200">📋 Duplicate</button>
                    <button onClick={() => addStep(step.id)} className="text-[10px] text-[#5DCAA5] px-2 py-1 rounded border border-[#5DCAA5]/30">+ Insert Below</button>
                    <button onClick={() => deleteStep(step.id)} className="text-[10px] text-red-400 px-2 py-1 rounded border border-red-200 ml-auto">🗑 Delete</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add step at end */}
      <button onClick={() => addStep()}
        className="w-full mt-3 py-3 border-2 border-dashed border-gray-200 rounded-xl text-sm font-semibold text-gray-400 hover:border-[#5DCAA5] hover:text-[#5DCAA5] transition-colors">
        + Add Step
      </button>

      {/* Hidden file input */}
      <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0] && uploadingFor) {
            handleFileUpload(uploadingFor, e.target.files[0]);
            setUploadingFor(null);
          }
          e.target.value = '';
        }} />
    </div>
  );
}
