'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

type RecordingState = 'idle' | 'recording' | 'paused' | 'done';

export default function CapturePage() {
  const [state, setState] = useState<RecordingState>('idle');
  const [duration, setDuration] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [recordings, setRecordings] = useState<{ name: string; url: string; duration: number; date: string }[]>([]);

  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Timer
  useEffect(() => {
    if (state === 'recording') {
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [state]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const startRecording = useCallback(async () => {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: audioEnabled,
      });

      // Combine with microphone if enabled
      let combinedStream = displayStream;
      if (audioEnabled) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const ctx = new AudioContext();
          const dest = ctx.createMediaStreamDestination();
          // Mix display audio + mic
          for (const track of displayStream.getAudioTracks()) {
            ctx.createMediaStreamSource(new MediaStream([track])).connect(dest);
          }
          ctx.createMediaStreamSource(micStream).connect(dest);
          combinedStream = new MediaStream([
            ...displayStream.getVideoTracks(),
            ...dest.stream.getAudioTracks(),
          ]);
        } catch {
          // Mic denied — just use display audio
        }
      }

      // Camera overlay
      if (cameraEnabled) {
        try {
          const cam = await navigator.mediaDevices.getUserMedia({ video: true });
          setCameraStream(cam);
          if (cameraRef.current) {
            cameraRef.current.srcObject = cam;
          }
        } catch {
          // Camera denied
        }
      }

      streamRef.current = combinedStream;

      const recorder = new MediaRecorder(combinedStream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm',
      });

      chunks.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.current.push(e.data); };

      recorder.onstop = () => {
        const blob = new Blob(chunks.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        setState('done');

        // Add to recordings list
        setRecordings((prev) => [{
          name: `Recording ${prev.length + 1}`,
          url,
          duration,
          date: new Date().toLocaleTimeString(),
        }, ...prev]);

        // Cleanup streams
        combinedStream.getTracks().forEach((t) => t.stop());
        if (cameraStream) cameraStream.getTracks().forEach((t) => t.stop());
        setCameraStream(null);
      };

      // Stop when user stops screen share
      displayStream.getVideoTracks()[0].onended = () => {
        if (mediaRecorder.current?.state !== 'inactive') {
          mediaRecorder.current?.stop();
        }
      };

      recorder.start(1000); // Collect data every second
      mediaRecorder.current = recorder;
      setDuration(0);
      setState('recording');
    } catch (err: any) {
      if (err.name !== 'NotAllowedError') {
        alert('Recording error: ' + err.message);
      }
    }
  }, [audioEnabled, cameraEnabled, cameraStream, duration]);

  const pauseRecording = () => {
    if (mediaRecorder.current?.state === 'recording') {
      mediaRecorder.current.pause();
      setState('paused');
    } else if (mediaRecorder.current?.state === 'paused') {
      mediaRecorder.current.resume();
      setState('recording');
    }
  };

  const stopRecording = () => {
    mediaRecorder.current?.stop();
  };

  const downloadRecording = () => {
    if (!videoUrl) return;
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `boss-capture-${Date.now()}.webm`;
    a.click();
  };

  const newRecording = () => {
    setVideoUrl(null);
    setDuration(0);
    setState('idle');
  };

  return (
    <div className="h-full overflow-auto bg-[#FAFAF8]">
      <div className="max-w-2xl mx-auto px-4 py-8">

        {/* Idle state */}
        {state === 'idle' && !videoUrl && (
          <div className="text-center pt-8">
            <div className="w-20 h-20 rounded-2xl bg-[#C026A6]/10 flex items-center justify-center text-4xl mx-auto mb-6">📷</div>
            <h1 className="text-2xl font-bold tracking-tight mb-2">BOSS Capture</h1>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">Record your screen, camera, or both. Download instantly. No uploads, no accounts, everything stays on your device.</p>

            {/* Options */}
            <div className="flex items-center justify-center gap-4 mb-8">
              <button onClick={() => setAudioEnabled(!audioEnabled)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${audioEnabled ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-400'}`}>
                {audioEnabled ? '🎤' : '🔇'} Microphone {audioEnabled ? 'On' : 'Off'}
              </button>
              <button onClick={() => setCameraEnabled(!cameraEnabled)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${cameraEnabled ? 'bg-[#6B5CE7]/10 border-[#6B5CE7] text-[#534AB7]' : 'border-gray-200 text-gray-400'}`}>
                {cameraEnabled ? '📹' : '📹'} Camera {cameraEnabled ? 'On' : 'Off'}
              </button>
            </div>

            {/* Record button */}
            <button onClick={startRecording}
              className="inline-flex items-center gap-2 px-10 py-4 rounded-xl bg-red-500 text-white font-bold text-lg hover:bg-red-600 active:scale-95 transition-all shadow-lg shadow-red-500/20">
              <div className="w-4 h-4 rounded-full bg-white animate-pulse" />
              Start Recording
            </button>

            <p className="text-xs text-gray-400 mt-4">Your browser will ask which screen or window to share</p>
          </div>
        )}

        {/* Recording state */}
        {(state === 'recording' || state === 'paused') && (
          <div className="text-center pt-12">
            {/* Timer */}
            <div className="text-6xl font-mono font-bold tracking-tight mb-2 tabular-nums">
              {formatTime(duration)}
            </div>
            <div className="flex items-center justify-center gap-2 mb-8">
              <div className={`w-3 h-3 rounded-full ${state === 'recording' ? 'bg-red-500 animate-pulse' : 'bg-amber-500'}`} />
              <span className="text-sm font-medium text-gray-500">{state === 'recording' ? 'Recording...' : 'Paused'}</span>
            </div>

            {/* Camera preview */}
            {cameraEnabled && cameraStream && (
              <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow-lg mx-auto mb-6">
                <video ref={cameraRef} autoPlay muted playsInline className="w-full h-full object-cover" />
              </div>
            )}

            {/* Controls */}
            <div className="flex items-center justify-center gap-3">
              <button onClick={pauseRecording}
                className="px-6 py-3 rounded-xl border border-gray-200 bg-white text-sm font-semibold hover:bg-gray-50 transition-colors">
                {state === 'recording' ? '⏸ Pause' : '▶ Resume'}
              </button>
              <button onClick={stopRecording}
                className="px-8 py-3 rounded-xl bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition-colors">
                ⏹ Stop
              </button>
            </div>
          </div>
        )}

        {/* Done state */}
        {state === 'done' && videoUrl && (
          <div>
            <div className="bg-black rounded-xl overflow-hidden mb-4">
              <video ref={videoRef} src={videoUrl} controls className="w-full max-h-[400px]" />
            </div>

            <div className="flex gap-2 mb-8">
              <button onClick={downloadRecording}
                className="flex-1 py-3 rounded-xl bg-[#5DCAA5] text-white font-semibold text-sm hover:bg-[#0F8A8A] transition-colors">
                ⬇ Download .webm
              </button>
              <button onClick={newRecording}
                className="px-6 py-3 rounded-xl border border-gray-200 bg-white text-sm font-semibold hover:bg-gray-50 transition-colors">
                New Recording
              </button>
            </div>
          </div>
        )}

        {/* Past recordings (session only) */}
        {recordings.length > 0 && state === 'idle' && (
          <div className="mt-8">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">This Session</div>
            {recordings.map((r, i) => (
              <div key={i} className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3 mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#C026A6]/10 flex items-center justify-center text-sm">📷</div>
                  <div>
                    <div className="text-sm font-semibold">{r.name}</div>
                    <div className="text-xs text-gray-400">{formatTime(r.duration)} · {r.date}</div>
                  </div>
                </div>
                <a href={r.url} download={`boss-capture-${i + 1}.webm`} className="text-xs font-semibold text-[#5DCAA5] hover:text-[#0F8A8A]">Download</a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
