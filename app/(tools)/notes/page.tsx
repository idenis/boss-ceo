'use client';

import { useState, useEffect, useCallback } from 'react';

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
            <button onClick={newNote} className="text-xs font-semibold text-[#5DCAA5] hover:text-[#0F8A8A]">+ New</button>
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
            <button onClick={() => setShowSidebar(!showSidebar)} className="text-xs px-2 py-1 rounded border border-gray-200 text-gray-500 hover:bg-gray-50">
              {showSidebar ? '◁' : '▷'}
            </button>
            {activeNote && <span className="text-sm font-medium text-gray-700 truncate max-w-[200px]">{activeNote.title}</span>}
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setPreview(!preview)}
              className={`text-xs px-2.5 py-1 rounded border transition-colors ${preview ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
              {preview ? 'Edit' : 'Preview'}
            </button>
            {activeNote && (
              <>
                <button onClick={downloadNote} className="text-xs px-2.5 py-1 rounded border border-gray-200 text-gray-500 hover:bg-gray-50">⬇ .md</button>
                <button onClick={() => navigator.clipboard.writeText(content)} className="text-xs px-2.5 py-1 rounded border border-gray-200 text-gray-500 hover:bg-gray-50">📋</button>
                <button onClick={() => deleteNote(activeNote.id)} className="text-xs px-2.5 py-1 rounded border border-red-200 text-red-400 hover:bg-red-50">🗑</button>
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
              <button onClick={newNote} className="mt-4 text-sm px-4 py-2 bg-[#5DCAA5] text-white rounded-lg font-semibold hover:bg-[#0F8A8A] transition-colors">
                Create Note
              </button>
            </div>
          ) : preview ? (
            <div className="p-6 max-w-3xl mx-auto prose prose-sm text-[15px] leading-relaxed"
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
