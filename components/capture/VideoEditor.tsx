'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { extractThumbnail, trimVideo } from '@/lib/capture/editor';

interface VideoEditorProps {
  videoUrl: string;
  onSave?: (blob: Blob, thumbnail: string) => void;
  onClose?: () => void;
}

export default function VideoEditor({ videoUrl, onSave, onClose }: VideoEditorProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [tab, setTab] = useState<'trim' | 'thumbnail' | 'annotate'>('trim');

  // Annotation state
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawColor, setDrawColor] = useState('#EF4444');
  const [drawSize, setDrawSize] = useState(4);
  const [drawTool, setDrawTool] = useState<'pen' | 'arrow' | 'rect' | 'text'>('pen');
  const [annotations, setAnnotations] = useState<string[]>([]); // history for undo
  const [annotateImage, setAnnotateImage] = useState<string | null>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.onloadedmetadata = () => { setDuration(v.duration); setTrimEnd(v.duration); };
    v.ontimeupdate = () => setCurrentTime(v.currentTime);
  }, [videoUrl]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // Seek video
  const seekTo = (time: number) => {
    if (videoRef.current) videoRef.current.currentTime = time;
  };

  // Generate thumbnail at current time
  const captureThumbnail = async () => {
    try {
      const thumb = await extractThumbnail(videoUrl, currentTime);
      setThumbnail(thumb);
    } catch { alert('Failed to capture thumbnail'); }
  };

  // Trim video
  const handleTrim = async () => {
    if (trimStart >= trimEnd) { alert('Invalid trim range'); return; }
    setProcessing(true);
    try {
      const blob = await trimVideo(videoUrl, trimStart, trimEnd);
      const thumb = thumbnail || await extractThumbnail(videoUrl, trimStart + 1);
      onSave?.(blob, thumb);
    } catch (err: any) {
      alert('Trim failed: ' + err.message || err);
    }
    setProcessing(false);
  };

  // Capture frame for annotation
  const captureForAnnotation = () => {
    const v = videoRef.current;
    if (!v) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(v, 0, 0);
    setAnnotateImage(canvas.toDataURL('image/png'));
    setTab('annotate');
  };

  // Drawing on annotation canvas
  const annotateCanvasRef = useRef<HTMLCanvasElement>(null);
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!annotateImage || !annotateCanvasRef.current) return;
    const canvas = annotateCanvasRef.current;
    const ctx = canvas.getContext('2d')!;
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
    };
    img.src = annotateImage;
  }, [annotateImage]);

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = annotateCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    lastPos.current = { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
    setIsDrawing(true);
    // Save state for undo
    setAnnotations(prev => [...prev, canvas.toDataURL()]);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !lastPos.current || !annotateCanvasRef.current) return;
    const canvas = annotateCanvasRef.current;
    const ctx = canvas.getContext('2d')!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    ctx.strokeStyle = drawColor;
    ctx.lineWidth = drawSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (drawTool === 'pen') {
      ctx.beginPath();
      ctx.moveTo(lastPos.current.x, lastPos.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    lastPos.current = { x, y };
  };

  const endDraw = () => { setIsDrawing(false); lastPos.current = null; };

  const undoAnnotation = () => {
    if (annotations.length === 0 || !annotateCanvasRef.current) return;
    const canvas = annotateCanvasRef.current;
    const ctx = canvas.getContext('2d')!;
    const last = annotations[annotations.length - 1];
    const img = new Image();
    img.onload = () => { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0); };
    img.src = last;
    setAnnotations(prev => prev.slice(0, -1));
  };

  const downloadAnnotation = () => {
    if (!annotateCanvasRef.current) return;
    const a = document.createElement('a');
    a.href = annotateCanvasRef.current.toDataURL('image/png');
    a.download = 'boss-annotated.png';
    a.click();
  };

  return (
    <div style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
      {/* Tabs */}
      <div className="flex gap-1 mb-3 bg-gray-100 p-0.5 rounded-lg text-xs">
        <button onClick={() => setTab('trim')} className={`flex-1 py-1.5 rounded-md font-medium ${tab === 'trim' ? 'bg-white shadow-sm' : 'text-gray-500'}`}>✂️ Trim</button>
        <button onClick={() => setTab('thumbnail')} className={`flex-1 py-1.5 rounded-md font-medium ${tab === 'thumbnail' ? 'bg-white shadow-sm' : 'text-gray-500'}`}>🖼️ Thumbnail</button>
        <button onClick={() => { if (!annotateImage) captureForAnnotation(); setTab('annotate'); }} className={`flex-1 py-1.5 rounded-md font-medium ${tab === 'annotate' ? 'bg-white shadow-sm' : 'text-gray-500'}`}>🖊️ Annotate</button>
      </div>

      {/* Video preview */}
      {tab !== 'annotate' && (
        <div className="bg-black rounded-xl overflow-hidden mb-3">
          <video ref={videoRef} src={videoUrl} controls className="w-full max-h-[300px]" />
        </div>
      )}

      {/* ═══ TRIM ═══ */}
      {tab === 'trim' && (
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs text-gray-500 w-12">{formatTime(trimStart)}</span>
            <div className="flex-1 relative">
              {/* Trim range */}
              <input type="range" min={0} max={duration} step={0.1} value={trimStart}
                onChange={(e) => { setTrimStart(Number(e.target.value)); seekTo(Number(e.target.value)); }}
                className="w-full accent-[#5DCAA5]" />
              <input type="range" min={0} max={duration} step={0.1} value={trimEnd}
                onChange={(e) => { setTrimEnd(Number(e.target.value)); seekTo(Number(e.target.value)); }}
                className="w-full accent-[#D85A30] -mt-2" />
            </div>
            <span className="text-xs text-gray-500 w-12 text-right">{formatTime(trimEnd)}</span>
          </div>
          <div className="text-xs text-gray-400 text-center mb-3">
            Duration: {formatTime(trimEnd - trimStart)} (original: {formatTime(duration)})
          </div>
          <div className="flex gap-2">
            <button onClick={handleTrim} disabled={processing}
              className="flex-1 py-2.5 rounded-xl bg-[#5DCAA5] text-white font-semibold text-sm hover:bg-[#0F8A8A] disabled:opacity-50">
              {processing ? '✂️ Trimming...' : '✂️ Trim & Save'}
            </button>
            <button onClick={() => { setTrimStart(0); setTrimEnd(duration); }}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-500">Reset</button>
          </div>
        </div>
      )}

      {/* ═══ THUMBNAIL ═══ */}
      {tab === 'thumbnail' && (
        <div>
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs text-gray-500">{formatTime(currentTime)}</span>
            <input type="range" min={0} max={duration} step={0.1} value={currentTime}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="flex-1 accent-[#6B5CE7]" />
            <button onClick={captureThumbnail}
              className="px-4 py-1.5 bg-[#6B5CE7] text-white rounded-lg text-xs font-semibold">📸 Capture Frame</button>
          </div>
          {thumbnail && (
            <div className="mb-3">
              <img src={thumbnail} alt="Thumbnail" className="w-full max-h-[200px] object-contain rounded-xl border border-gray-200" />
              <div className="flex gap-2 mt-2">
                <button onClick={() => { const a = document.createElement('a'); a.href = thumbnail; a.download = 'thumbnail.jpg'; a.click(); }}
                  className="flex-1 py-2 rounded-lg bg-[#5DCAA5] text-white text-xs font-semibold">⬇ Download</button>
                <button onClick={() => navigator.clipboard.write([new ClipboardItem({ 'image/jpeg': fetch(thumbnail).then(r => r.blob()) as any })])}
                  className="flex-1 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600">📋 Copy</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ ANNOTATE ═══ */}
      {tab === 'annotate' && (
        <div>
          {!annotateImage ? (
            <div className="text-center py-8">
              <button onClick={captureForAnnotation}
                className="px-6 py-3 bg-[#6B5CE7] text-white rounded-xl font-semibold">📸 Capture Current Frame to Annotate</button>
            </div>
          ) : (
            <>
              {/* Tools */}
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {([['pen', '🖊️'], ['arrow', '➡️'], ['rect', '⬜'], ['text', 'Aa']] as [typeof drawTool, string][]).map(([t, icon]) => (
                  <button key={t} onClick={() => setDrawTool(t)}
                    className={`text-xs px-2.5 py-1.5 rounded-lg border ${drawTool === t ? 'bg-[#6B5CE7]/10 border-[#6B5CE7] text-[#6B5CE7]' : 'border-gray-200 text-gray-500'}`}>
                    {icon}
                  </button>
                ))}
                <div className="w-px h-5 bg-gray-200" />
                {['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#000000', '#FFFFFF'].map(c => (
                  <button key={c} onClick={() => setDrawColor(c)}
                    className={`w-6 h-6 rounded-full border-2 ${drawColor === c ? 'border-gray-900 scale-110' : 'border-gray-200'}`}
                    style={{ background: c }} />
                ))}
                <div className="w-px h-5 bg-gray-200" />
                <input type="range" min={1} max={12} value={drawSize} onChange={(e) => setDrawSize(Number(e.target.value))}
                  className="w-16 accent-[#6B5CE7]" />
                <button onClick={undoAnnotation} className="text-xs text-gray-400 hover:text-gray-600">↩ Undo</button>
              </div>

              {/* Canvas */}
              <div className="border border-gray-200 rounded-xl overflow-hidden mb-3 cursor-crosshair">
                <canvas ref={annotateCanvasRef}
                  onMouseDown={startDraw} onMouseMove={draw} onMouseUp={endDraw} onMouseLeave={endDraw}
                  className="w-full max-h-[350px] object-contain" />
              </div>

              <div className="flex gap-2">
                <button onClick={downloadAnnotation}
                  className="flex-1 py-2.5 rounded-xl bg-[#5DCAA5] text-white font-semibold text-sm">⬇ Download</button>
                <button onClick={() => { if (annotateCanvasRef.current) navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise(r => annotateCanvasRef.current!.toBlob(b => r(b!))) })]); }}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600">📋 Copy</button>
                <button onClick={() => { setAnnotateImage(null); captureForAnnotation(); }}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-500">🔄 New Frame</button>
              </div>
            </>
          )}
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
