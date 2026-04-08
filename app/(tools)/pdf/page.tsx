'use client';

import { useState, useRef } from 'react';

export default function PDFPage() {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [tab, setTab] = useState<'view' | 'merge' | 'images'>('view');
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);
  const [images, setImages] = useState<{ name: string; url: string }[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const mergeRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLInputElement>(null);

  const loadPDF = (f: File) => {
    setFile(f);
    setUrl(URL.createObjectURL(f));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f?.type === 'application/pdf') loadPDF(f);
  };

  const addMergeFiles = (files: FileList) => {
    const pdfs = Array.from(files).filter(f => f.type === 'application/pdf');
    setMergeFiles(prev => [...prev, ...pdfs]);
  };

  const removeMergeFile = (i: number) => {
    setMergeFiles(prev => prev.filter((_, idx) => idx !== i));
  };

  const addImages = (files: FileList) => {
    const imgs = Array.from(files).filter(f => f.type.startsWith('image/'));
    const newImages = imgs.map(f => ({ name: f.name, url: URL.createObjectURL(f) }));
    setImages(prev => [...prev, ...newImages]);
  };

  const formatSize = (b: number) => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB';

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg">
          <button onClick={() => setTab('view')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${tab === 'view' ? 'bg-white shadow-sm' : 'text-gray-500'}`}>📄 View PDF</button>
          <button onClick={() => setTab('images')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${tab === 'images' ? 'bg-white shadow-sm' : 'text-gray-500'}`}>🖼 Images to PDF</button>
        </div>

        {/* View PDF */}
        {tab === 'view' && (
          <div>
            {!url ? (
              <div onDrop={handleDrop} onDragOver={(e) => e.preventDefault()}
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-gray-200 rounded-xl p-16 text-center cursor-pointer hover:border-[#5DCAA5] transition-colors">
                <div className="text-4xl mb-3">📄</div>
                <div className="text-[15px] font-medium text-gray-700">Drop a PDF or click to select</div>
                <div className="text-xs text-gray-400 mt-1">Opens in your browser. Nothing uploaded.</div>
                <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={(e) => { if (e.target.files?.[0]) loadPDF(e.target.files[0]); }} />
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold">{file?.name}</span>
                    <span className="text-gray-400">{file ? formatSize(file.size) : ''}</span>
                  </div>
                  <div className="flex gap-2">
                    <a href={url} download={file?.name} className="text-xs px-3 py-1.5 rounded-md bg-[#5DCAA5] text-white font-semibold">⬇ Download</a>
                    <button onClick={() => { setFile(null); setUrl(null); }} className="text-xs px-3 py-1.5 rounded-md border border-gray-200 text-gray-600">New PDF</button>
                  </div>
                </div>
                <div className="border border-gray-200 rounded-xl overflow-hidden bg-gray-100" style={{ height: '600px' }}>
                  <iframe src={url} className="w-full h-full border-none" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Images to PDF */}
        {tab === 'images' && (
          <div>
            <p className="text-sm text-gray-500 mb-4">Select images to combine into a single PDF. Drag to reorder.</p>

            {images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-4">
                {images.map((img, i) => (
                  <div key={i} className="relative bg-white border border-gray-200 rounded-lg overflow-hidden group">
                    <img src={img.url} alt={img.name} className="w-full h-24 object-cover" />
                    <button onClick={() => setImages(prev => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                    <div className="px-2 py-1 text-[10px] text-gray-400 truncate">{i + 1}. {img.name}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2 justify-center">
              <button onClick={() => imgRef.current?.click()}
                className="px-6 py-2.5 border border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-[#5DCAA5] transition-colors">
                + Add Images
              </button>
              <input ref={imgRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) addImages(e.target.files); }} />

              {images.length > 0 && (
                <button onClick={() => {
                  // Create printable HTML and use browser print-to-PDF
                  const html = `<!DOCTYPE html><html><head><style>@page{margin:0}img{width:100%;page-break-after:always;display:block}</style></head><body>${images.map(img => `<img src="${img.url}">`).join('')}</body></html>`;
                  const w = window.open('', '_blank');
                  if (w) { w.document.write(html); w.document.close(); setTimeout(() => w.print(), 500); }
                }}
                  className="px-6 py-2.5 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold hover:bg-[#0F8A8A] transition-colors">
                  🖨 Print as PDF
                </button>
              )}
            </div>

            {images.length === 0 && (
              <div className="text-center pt-8 text-gray-400">
                <div className="text-4xl mb-3">🖼</div>
                <div className="text-sm">Select images to combine into a PDF</div>
                <div className="text-xs text-gray-300 mt-1">Uses browser print — no server upload</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
