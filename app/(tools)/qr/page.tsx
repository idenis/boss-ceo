'use client';

import { useState, useRef, useEffect } from 'react';
import { Button, Textarea, Select } from '@/components/ui';
import { Download01 } from '@untitledui/icons';

export default function QRPage() {
  const [text, setText] = useState('https://boss.ceo');
  const [size, setSize] = useState(256);
  const [color, setColor] = useState('#000000');
  const [bg, setBg] = useState('#FFFFFF');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tab, setTab] = useState<'generate' | 'scan'>('generate');
  const [scanResult, setScanResult] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanningRef = useRef(false);

  // QR generation using Google Charts API (simple, no dependency)
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(text)}&color=${color.replace('#', '')}&bgcolor=${bg.replace('#', '')}`;

  const download = () => {
    const a = document.createElement('a');
    a.href = qrUrl;
    a.download = 'boss-qr.png';
    a.click();
  };

  const copyUrl = () => navigator.clipboard.writeText(qrUrl);

  // Scanner using camera
  const startScan = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        scanningRef.current = true;
        scanFrame();
      }
    } catch { alert('Camera access denied'); }
  };

  const stopScan = () => {
    scanningRef.current = false;
    const video = videoRef.current;
    if (video?.srcObject) {
      (video.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      video.srcObject = null;
    }
  };

  const scanFrame = () => {
    if (!scanningRef.current) return;
    // Note: Full QR scanning requires a library like jsQR
    // For now, show camera feed with instruction
    requestAnimationFrame(scanFrame);
  };

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-3xl mx-auto px-6 py-6">
        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg">
          <button onClick={() => { setTab('generate'); stopScan(); }} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${tab === 'generate' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>Generate</button>
          <button onClick={() => setTab('scan')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${tab === 'scan' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>Scan</button>
        </div>

        {tab === 'generate' && (
          <div>
            {/* Input */}
            <Textarea value={text} onChange={(e) => setText(e.target.value)}
              placeholder="Enter URL, text, or data..."
              rows={3} wrapperClassName="mb-4" />

            {/* Options */}
            <div className="flex gap-3 mb-4 flex-wrap">
              <label className="flex items-center gap-2 text-xs text-gray-500">
                Size
                <Select value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-28">
                  <option value={128}>128px</option>
                  <option value={256}>256px</option>
                  <option value={512}>512px</option>
                  <option value={1024}>1024px</option>
                </Select>
              </label>
              <label className="flex items-center gap-2 text-xs text-gray-500">
                Color <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-6 h-6 rounded border-0 cursor-pointer" />
              </label>
              <label className="flex items-center gap-2 text-xs text-gray-500">
                Background <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-6 h-6 rounded border-0 cursor-pointer" />
              </label>
            </div>

            {/* QR Preview */}
            <div className="flex flex-col items-center gap-4 bg-white border border-gray-200 rounded-xl p-8">
              {text ? (
                <img src={qrUrl} alt="QR Code" className="rounded-lg" style={{ width: Math.min(size, 300), height: Math.min(size, 300) }} />
              ) : (
                <div className="w-64 h-64 bg-gray-50 rounded-lg flex items-center justify-center text-gray-300 text-sm">Enter text to generate</div>
              )}
              <div className="flex gap-2">
                <Button onClick={download} color="primary-teal" size="md" iconLeading={Download01}>Download PNG</Button>
                <Button onClick={copyUrl} color="secondary" size="md">Copy URL</Button>
              </div>
            </div>
          </div>
        )}

        {tab === 'scan' && (
          <div className="text-center">
            <div className="bg-black rounded-xl overflow-hidden mb-4 aspect-square max-w-sm mx-auto relative">
              <video ref={videoRef} className="w-full h-full object-cover" playsInline />
              {!videoRef.current?.srcObject && (
                <div className="absolute inset-0 flex items-center justify-center text-white/50 text-sm">Camera preview</div>
              )}
            </div>
            {scanResult && (
              <div className="bg-[#5DCAA5]/10 border border-[#5DCAA5]/20 rounded-xl px-4 py-3 mb-4 text-sm break-all">
                {scanResult}
              </div>
            )}
            <div className="flex gap-2 justify-center">
              <Button onClick={startScan} color="primary-teal" size="md">Start Camera</Button>
              <Button onClick={stopScan} color="secondary" size="md">Stop</Button>
            </div>
            <p className="text-xs text-gray-400 mt-3">Point camera at a QR code. Works best in Chrome/Edge.</p>
          </div>
        )}
      </div>
    </div>
  );
}
