'use client';

import { useState, useRef, useCallback } from 'react';

interface ImageInfo {
  name: string;
  originalSize: number;
  width: number;
  height: number;
  url: string;
  type: string;
}

export default function ImagePage() {
  const [image, setImage] = useState<ImageInfo | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [newWidth, setNewWidth] = useState(0);
  const [newHeight, setNewHeight] = useState(0);
  const [quality, setQuality] = useState(80);
  const [format, setFormat] = useState('image/jpeg');
  const [outputSize, setOutputSize] = useState(0);
  const [keepRatio, setKeepRatio] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFile = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImage({ name: file.name, originalSize: file.size, width: img.width, height: img.height, url, type: file.type });
      setNewWidth(img.width);
      setNewHeight(img.height);
      setOutputUrl(null);
    };
    img.src = url;
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith('image/')) handleFile(file);
  }, [handleFile]);

  const updateWidth = (w: number) => {
    setNewWidth(w);
    if (keepRatio && image) setNewHeight(Math.round((w / image.width) * image.height));
  };

  const updateHeight = (h: number) => {
    setNewHeight(h);
    if (keepRatio && image) setNewWidth(Math.round((h / image.height) * image.width));
  };

  const process = () => {
    if (!image) return;
    const canvas = canvasRef.current!;
    canvas.width = newWidth;
    canvas.height = newHeight;
    const ctx = canvas.getContext('2d')!;
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, newWidth, newHeight);
      canvas.toBlob((blob) => {
        if (blob) {
          setOutputUrl(URL.createObjectURL(blob));
          setOutputSize(blob.size);
        }
      }, format, quality / 100);
    };
    img.src = image.url;
  };

  const download = () => {
    if (!outputUrl || !image) return;
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
    const a = document.createElement('a');
    a.href = outputUrl;
    a.download = image.name.replace(/\.[^.]+$/, '') + `-${newWidth}x${newHeight}.${ext}`;
    a.click();
  };

  const formatBytes = (b: number) => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB';

  return (
    <div className="h-full overflow-auto">
      <canvas ref={canvasRef} className="hidden" />
      <div className="max-w-2xl mx-auto px-4 py-6">
        {!image ? (
          /* Drop zone */
          <div onDrop={handleDrop} onDragOver={(e) => e.preventDefault()}
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-gray-200 rounded-xl p-16 text-center cursor-pointer hover:border-[#5DCAA5] transition-colors">
            <div className="text-4xl mb-3">🖼️</div>
            <div className="text-[15px] font-medium text-gray-700">Drop an image or click to select</div>
            <div className="text-xs text-gray-400 mt-1">JPEG, PNG, WebP, GIF supported</div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
          </div>
        ) : (
          <>
            {/* Preview */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
              <img src={outputUrl || image.url} alt="Preview" className="max-h-[300px] mx-auto rounded-lg" />
            </div>

            {/* Info */}
            <div className="flex gap-2 text-xs text-gray-500 mb-4 justify-center">
              <span className="bg-gray-100 px-2 py-1 rounded">{image.name}</span>
              <span className="bg-gray-100 px-2 py-1 rounded">{image.width}x{image.height}</span>
              <span className="bg-gray-100 px-2 py-1 rounded">{formatBytes(image.originalSize)}</span>
              {outputSize > 0 && (
                <span className={`px-2 py-1 rounded ${outputSize < image.originalSize ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                  → {formatBytes(outputSize)} ({outputSize < image.originalSize ? '-' : '+'}{Math.abs(Math.round((1 - outputSize / image.originalSize) * 100))}%)
                </span>
              )}
            </div>

            {/* Controls */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <label className="text-xs text-gray-500">
                  Width
                  <input type="number" value={newWidth} onChange={(e) => updateWidth(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
                </label>
                <label className="text-xs text-gray-500">
                  Height
                  <input type="number" value={newHeight} onChange={(e) => updateHeight(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
                </label>
                <label className="text-xs text-gray-500">
                  Quality ({quality}%)
                  <input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full mt-2" />
                </label>
                <label className="text-xs text-gray-500">
                  Format
                  <select value={format} onChange={(e) => setFormat(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none">
                    <option value="image/jpeg">JPEG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                </label>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <input type="checkbox" id="ratio" checked={keepRatio} onChange={(e) => setKeepRatio(e.target.checked)} />
                <label htmlFor="ratio" className="text-xs text-gray-500">Keep aspect ratio</label>
              </div>
            </div>

            {/* Quick presets */}
            <div className="flex gap-1.5 mb-4 flex-wrap justify-center">
              {[{ l: '50%', w: Math.round(image.width / 2) }, { l: '25%', w: Math.round(image.width / 4) }, { l: '1920w', w: 1920 }, { l: '1280w', w: 1280 }, { l: '800w', w: 800 }, { l: '400w', w: 400 }].map((p) => (
                <button key={p.l} onClick={() => updateWidth(p.w)}
                  className="text-xs px-3 py-1 rounded border border-gray-200 text-gray-500 hover:border-[#5DCAA5] transition-colors">{p.l}</button>
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-2 justify-center">
              <button onClick={process} className="px-6 py-2.5 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold hover:bg-[#0F8A8A] transition-colors">Process</button>
              {outputUrl && <button onClick={download} className="px-6 py-2.5 bg-[#6B5CE7] text-white rounded-lg text-sm font-semibold hover:bg-[#534AB7] transition-colors">⬇ Download</button>}
              <button onClick={() => { setImage(null); setOutputUrl(null); }} className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-50">New Image</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
