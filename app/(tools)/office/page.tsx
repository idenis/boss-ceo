'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

const OFFICE_SERVER = 'https://boss-office.fly.dev';
const BUCKET = 'office';

type DocType = 'docx' | 'xlsx' | 'pptx';
type ViewMode = 'files' | 'editor';

interface OfficeFile {
  name: string;
  path: string;
  type: DocType;
  size: number;
  url: string;
  createdAt: string;
  updatedAt: string;
}

const DOC_TYPES: { type: DocType; label: string; icon: string; color: string; template: string }[] = [
  { type: 'docx', label: 'Document', icon: '📄', color: '#2563EB', template: 'New Document' },
  { type: 'xlsx', label: 'Spreadsheet', icon: '📊', color: '#059669', template: 'New Spreadsheet' },
  { type: 'pptx', label: 'Presentation', icon: '📽️', color: '#D85A30', template: 'New Presentation' },
];

export default function OfficePage() {
  const [view, setView] = useState<ViewMode>('files');
  const [files, setFiles] = useState<OfficeFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFile, setActiveFile] = useState<OfficeFile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Load files from Supabase Storage
  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setLoading(false); return; }
      setUserId(session.user.id);

      const { data, error } = await supabase.storage.from(BUCKET).list(session.user.id, { sortBy: { column: 'updated_at', order: 'desc' } });

      if (!error && data) {
        const fileList: OfficeFile[] = data
          .filter(f => f.name.match(/\.(docx|xlsx|pptx)$/i))
          .map(f => {
            const ext = f.name.split('.').pop()?.toLowerCase() as DocType;
            const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(`${session.user.id}/${f.name}`);
            return {
              name: f.name,
              path: `${session.user.id}/${f.name}`,
              type: ext,
              size: f.metadata?.size || 0,
              url: urlData.publicUrl,
              createdAt: f.created_at || '',
              updatedAt: f.updated_at || f.created_at || '',
            };
          });
        setFiles(fileList);
      }
      setLoading(false);
    })();
  }, []);

  // Create new document
  const createNew = async (type: DocType) => {
    if (!userId) { alert('Sign in first'); return; }
    const name = prompt(`Name your ${type === 'docx' ? 'document' : type === 'xlsx' ? 'spreadsheet' : 'presentation'}:`, `Untitled.${type}`);
    if (!name) return;
    const fileName = name.endsWith(`.${type}`) ? name : `${name}.${type}`;

    // Create empty file (OnlyOffice will initialize it)
    const emptyBlob = new Blob([''], { type: 'application/octet-stream' });
    const { error } = await supabase.storage.from(BUCKET).upload(`${userId}/${fileName}`, emptyBlob, { upsert: false });

    if (error) {
      if (error.message.includes('already exists')) alert('File already exists');
      else alert('Error: ' + error.message);
      return;
    }

    const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(`${userId}/${fileName}`);
    const newFile: OfficeFile = {
      name: fileName,
      path: `${userId}/${fileName}`,
      type,
      size: 0,
      url: urlData.publicUrl,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setFiles(prev => [newFile, ...prev]);
    openFile(newFile);
  };

  // Upload existing file
  const uploadFile = async (file: File) => {
    if (!userId) return;
    setUploading(true);
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['docx', 'xlsx', 'pptx', 'doc', 'xls', 'ppt', 'odt', 'ods', 'odp', 'pdf', 'txt', 'csv'].includes(ext || '')) {
      alert('Unsupported file type');
      setUploading(false);
      return;
    }

    const { error } = await supabase.storage.from(BUCKET).upload(`${userId}/${file.name}`, file, { upsert: true });
    if (error) { alert('Upload failed: ' + error.message); setUploading(false); return; }

    const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(`${userId}/${file.name}`);
    const newFile: OfficeFile = {
      name: file.name,
      path: `${userId}/${file.name}`,
      type: (ext as DocType) || 'docx',
      size: file.size,
      url: urlData.publicUrl,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setFiles(prev => [newFile, ...prev.filter(f => f.name !== file.name)]);
    setUploading(false);
  };

  // Open file in editor
  const openFile = (file: OfficeFile) => {
    setActiveFile(file);
    setView('editor');
  };

  // Delete file
  const deleteFile = async (file: OfficeFile) => {
    if (!confirm(`Delete "${file.name}"?`)) return;
    await supabase.storage.from(BUCKET).remove([file.path]);
    setFiles(prev => prev.filter(f => f.path !== file.path));
  };

  // Download file
  const downloadFile = (file: OfficeFile) => {
    const a = document.createElement('a');
    a.href = file.url;
    a.download = file.name;
    a.click();
  };

  const formatSize = (b: number) => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB';

  // OnlyOffice editor URL
  const getEditorUrl = (file: OfficeFile) => {
    const config = {
      document: {
        fileType: file.type,
        key: file.path.replace(/[^a-zA-Z0-9]/g, '') + Date.now(),
        title: file.name,
        url: file.url,
      },
      editorConfig: {
        mode: 'edit',
        lang: 'en',
        customization: {
          compactHeader: true,
          hideRightMenu: false,
          about: false,
          feedback: false,
          customer: {
            name: 'BOSS Office by Cintrico',
            www: 'https://boss.ceo',
          },
        },
      },
    };
    return `${OFFICE_SERVER}/web-apps/apps/documenteditor/main/index.html?_dc=${Date.now()}`;
  };

  if (!userId && !loading) {
    return (
      <div className="h-full flex items-center justify-center text-center p-8">
        <div>
          <div className="text-5xl mb-4">📄</div>
          <h2 className="text-xl font-bold mb-2">BOSS Office</h2>
          <p className="text-gray-500 text-sm mb-4">Create and edit documents, spreadsheets, and presentations.</p>
          <a href="/settings" className="text-sm font-semibold text-white bg-[#5DCAA5] px-6 py-2.5 rounded-lg hover:bg-[#0F8A8A]">Sign in to start</a>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {view === 'files' && (
        <div className="flex-1 overflow-auto">
          <div className="max-w-4xl mx-auto px-4 py-6">
            {/* Create new */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {DOC_TYPES.map(d => (
                <button key={d.type} onClick={() => createNew(d.type)}
                  className="bg-white border border-gray-200 rounded-xl p-4 text-center hover-lift hover:border-gray-300 transition-all"
                  style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
                  <div className="text-3xl mb-2">{d.icon}</div>
                  <div className="text-sm font-semibold">{d.template}</div>
                  <div className="text-[10px] text-gray-400 mt-0.5 uppercase">.{d.type}</div>
                </button>
              ))}
            </div>

            {/* Quick open in full editor */}
            <div className="flex gap-2 mb-4">
              <a href={`${OFFICE_SERVER}/example/editor?fileExt=docx`} target="_blank" rel="noopener"
                className="flex-1 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold text-center hover:bg-[#1d4ed8] transition-colors">📄 Open Word Editor</a>
              <a href={`${OFFICE_SERVER}/example/editor?fileExt=xlsx`} target="_blank" rel="noopener"
                className="flex-1 py-2.5 rounded-xl bg-[#059669] text-white text-sm font-semibold text-center hover:bg-[#047857] transition-colors">📊 Open Spreadsheet</a>
              <a href={`${OFFICE_SERVER}/example/editor?fileExt=pptx`} target="_blank" rel="noopener"
                className="flex-1 py-2.5 rounded-xl bg-[#D85A30] text-white text-sm font-semibold text-center hover:bg-[#b94820] transition-colors">📽️ Open Slides</a>
            </div>

            {/* Upload */}
            <div className="flex gap-2 mb-4">
              <label className="flex-1 py-3 border-2 border-dashed border-gray-200 rounded-xl text-center text-sm text-gray-400 hover:border-[#5DCAA5] hover:text-[#5DCAA5] cursor-pointer transition-colors">
                {uploading ? '⏳ Uploading...' : '📎 Upload a document (.docx, .xlsx, .pptx, .pdf, .csv)'}
                <input type="file" accept=".docx,.xlsx,.pptx,.doc,.xls,.ppt,.odt,.ods,.odp,.pdf,.txt,.csv" className="hidden"
                  onChange={(e) => { if (e.target.files?.[0]) uploadFile(e.target.files[0]); }} />
              </label>
            </div>

            {/* File list */}
            {loading ? (
              <div className="text-center py-12"><div className="w-6 h-6 border-2 border-gray-200 border-t-[#5DCAA5] rounded-full animate-spin mx-auto" /></div>
            ) : files.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <div className="text-4xl mb-3">📂</div>
                <div className="text-sm">No documents yet. Create one above or upload a file.</div>
              </div>
            ) : (
              <div className="space-y-1.5">
                {files.map((f, i) => {
                  const meta = DOC_TYPES.find(d => d.type === f.type) || DOC_TYPES[0];
                  return (
                    <div key={f.path} className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3 hover:border-gray-300 transition-colors group cursor-pointer"
                      onClick={() => openFile(f)}
                      style={{ animation: `fadeUp 0.2s var(--ease-out) ${i * 0.03}s both` }}>
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{meta.icon}</span>
                        <div>
                          <div className="text-sm font-semibold">{f.name}</div>
                          <div className="text-[10px] text-gray-400">
                            {formatSize(f.size)} · {new Date(f.updatedAt || f.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => downloadFile(f)} className="text-[10px] text-gray-400 px-2 py-1 rounded border border-gray-200 hover:bg-gray-50">⬇</button>
                        <button onClick={() => deleteFile(f)} className="text-[10px] text-red-400 px-2 py-1 rounded border border-red-200 hover:bg-red-50">🗑</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="text-[10px] text-gray-300 text-center mt-6">BOSS Office · Powered by OnlyOffice (AGPL)</p>
          </div>
        </div>
      )}

      {view === 'editor' && activeFile && (
        <div className="flex-1 flex flex-col">
          {/* Editor toolbar */}
          <div className="flex items-center justify-between px-3 py-1.5 bg-white border-b border-gray-200 shrink-0">
            <div className="flex items-center gap-2">
              <button onClick={() => { setView('files'); setActiveFile(null); }} className="text-xs text-gray-500 hover:text-gray-700">← Back</button>
              <span className="text-sm font-semibold">{activeFile.name}</span>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => downloadFile(activeFile)} className="text-[10px] text-gray-500 px-2 py-1 rounded border border-gray-200">⬇ Download</button>
              <button onClick={() => { navigator.clipboard.writeText(activeFile.url); alert('File URL copied!'); }}
                className="text-[10px] text-gray-500 px-2 py-1 rounded border border-gray-200">🔗 Share</button>
              <a href={`${OFFICE_SERVER}/example/`} target="_blank" rel="noopener"
                className="text-[10px] text-[#5DCAA5] px-2 py-1 rounded border border-[#5DCAA5]/30 hover:bg-[#5DCAA5]/5">Full Editor ↗</a>
            </div>
          </div>

          {/* OnlyOffice Editor — use the example editor which handles file creation */}
          <div className="flex-1 bg-gray-100">
            <iframe
              src={`${OFFICE_SERVER}/example/editor?fileExt=${activeFile.type}`}
              className="w-full h-full border-none"
              allow="clipboard-write; clipboard-read"
            />
          </div>

          <div className="text-[9px] text-gray-300 text-center py-1 bg-white border-t border-gray-100">
            BOSS Office · Powered by OnlyOffice (AGPL) · {activeFile.type.toUpperCase()}
          </div>
        </div>
      )}
    </div>
  );
}
