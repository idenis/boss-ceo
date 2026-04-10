'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui';
import { Download01, Trash01 } from '@untitledui/icons';

interface Note {
  id: string;
  title: string;
  content: string;
  updated: string;
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [preview, setPreview] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('boss_notes');
    if (saved) {
      const parsed = JSON.parse(saved);
      setNotes(parsed);
      if (parsed.length > 0) { setActive(parsed[0].id); setContent(parsed[0].content); }
    }
  }, []);

  const save = useCallback((updated: Note[]) => {
    setNotes(updated);
    localStorage.setItem('boss_notes', JSON.stringify(updated));
  }, []);

  const activeNote = notes.find((n) => n.id === active);

  const newNote = () => {
    const note: Note = { id: Date.now().toString(), title: 'Untitled', content: '', updated: new Date().toISOString() };
    const updated = [note, ...notes];
    save(updated);
    setActive(note.id);
    setContent('');
  };

  const updateContent = (text: string) => {
    setContent(text);
    const title = text.split('\n')[0]?.replace(/^#+\s*/, '').trim().slice(0, 40) || 'Untitled';
    const updated = notes.map((n) => n.id === active ? { ...n, content: text, title, updated: new Date().toISOString() } : n);
    save(updated);
  };

  const deleteNote = (id: string) => {
    const updated = notes.filter((n) => n.id !== id);
    save(updated);
    if (active === id) {
      if (updated.length > 0) { setActive(updated[0].id); setContent(updated[0].content); }
      else { setActive(null); setContent(''); }
    }
  };

  const selectNote = (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (note) { setActive(id); setContent(note.content); setPreview(false); }
  };

  const downloadNote = () => {
    if (!activeNote) return;
    const blob = new Blob([content], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (activeNote.title || 'note') + '.md';
    a.click();
  };

  // Simple markdown to HTML
  const renderMarkdown = (md: string) => {
    return md
      .replace(/^### (.+)$/gm, '<h3 class="text-lg font-semibold mt-4 mb-2">$1</h3>')
      .replace(/^## (.+)$/gm, '<h2 class="text-xl font-bold mt-5 mb-2">$1</h2>')
      .replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold mt-6 mb-3">$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code class="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono text-pink-600">$1</code>')
      .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc">$1</li>')
      .replace(/^(\d+)\. (.+)$/gm, '<li class="ml-4 list-decimal">$2</li>')
      .replace(/\n\n/g, '<br/><br/>')
      .replace(/\n/g, '<br/>');
  };

  return (
    <div className="h-full flex overflow-hidden">
      {/* Sidebar */}
      {showSidebar && (
        <div className="w-56 bg-white border-r border-gray-200 flex flex-col shrink-0">
          <div className="p-3 border-b border-gray-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Notes</span>
            <Button onClick={newNote} color="link-color" size="xs">+ New</Button>
          </div>
          <div className="flex-1 overflow-auto">
            {notes.length === 0 && (
              <div className="p-4 text-xs text-gray-400 text-center">No notes yet</div>
            )}
            {notes.map((n) => (
              <div key={n.id} onClick={() => selectNote(n.id)}
                className={`px-3 py-2.5 cursor-pointer border-b border-gray-50 transition-colors ${active === n.id ? 'bg-[#5DCAA5]/5 border-l-2 border-l-[#5DCAA5]' : 'hover:bg-gray-50'}`}>
                <div className="text-sm font-medium truncate">{n.title}</div>
                <div className="text-[10px] text-gray-400 mt-0.5">{new Date(n.updated).toLocaleDateString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Editor */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-gray-200 bg-white shrink-0">
          <div className="flex items-center gap-2">
            <Button onClick={() => setShowSidebar(!showSidebar)} color="secondary" size="xs">
              {showSidebar ? '◁' : '▷'}
            </Button>
            {activeNote && <span className="text-sm font-medium text-gray-700 truncate max-w-[200px]">{activeNote.title}</span>}
          </div>
          <div className="flex items-center gap-1.5">
            <Button onClick={() => setPreview(!preview)} color={preview ? 'primary-teal' : 'secondary'} size="xs">
              {preview ? 'Edit' : 'Preview'}
            </Button>
            {activeNote && (
              <>
                <Button onClick={downloadNote} color="secondary" size="xs" iconLeading={Download01}>.md</Button>
                <Button onClick={() => navigator.clipboard.writeText(content)} color="secondary" size="xs">Copy</Button>
                <Button onClick={() => deleteNote(activeNote.id)} color="destructive-tertiary" size="xs" iconLeading={Trash01} />
              </>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto">
          {!active ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <div className="text-4xl mb-3">📝</div>
              <div className="text-sm font-medium">BOSS Notes</div>
              <div className="text-xs mt-1 text-gray-300">Markdown editor. Saved in your browser.</div>
              <Button onClick={newNote} color="primary-teal" size="md" className="mt-4">Create Note</Button>
            </div>
          ) : preview ? (
            <div className="p-6 max-w-4xl mx-auto prose prose-sm text-[15px] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }} />
          ) : (
            <textarea
              value={content}
              onChange={(e) => updateContent(e.target.value)}
              placeholder="Start writing in Markdown..."
              className="w-full h-full p-6 outline-none resize-none text-[15px] leading-relaxed font-mono bg-transparent"
              autoFocus
            />
          )}
        </div>

        {/* Status bar */}
        {active && (
          <div className="flex items-center justify-between px-3 py-1 border-t border-gray-100 text-[10px] text-gray-400 bg-white shrink-0">
            <span>{content.split(/\s+/).filter(Boolean).length} words · {content.length} chars</span>
            <span>Saved to browser · Markdown</span>
          </div>
        )}
      </div>
    </div>
  );
}
