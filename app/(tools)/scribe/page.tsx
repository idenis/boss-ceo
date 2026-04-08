'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

export default function ScribePage() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [language, setLanguage] = useState('en-US');
  const [duration, setDuration] = useState(0);
  const [saved, setSaved] = useState<{ text: string; duration: number; date: string; lang: string }[]>([]);
  const [supported, setSupported] = useState(true);

  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<NodeJS.Timeout>(null);

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          final += result[0].transcript + ' ';
        } else {
          interim += result[0].transcript;
        }
      }
      if (final) setTranscript((prev) => prev + final);
      setInterimText(interim);
    };

    recognition.onerror = (event: any) => {
      if (event.error === 'no-speech') return; // Normal, just waiting
      console.error('[Scribe] Error:', event.error);
      if (event.error === 'not-allowed') {
        alert('Microphone access denied. Please allow microphone access and try again.');
      }
    };

    recognition.onend = () => {
      // Auto-restart if still listening (browser stops after silence)
      if (recognitionRef.current?._shouldListen) {
        try { recognition.start(); } catch { /* already started */ }
      }
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.abort();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [language]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) return;
    recognitionRef.current._shouldListen = true;
    recognitionRef.current.lang = language;
    recognitionRef.current.start();
    setIsListening(true);
    setDuration(0);
    timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
  }, [language]);

  const stopListening = useCallback(() => {
    if (!recognitionRef.current) return;
    recognitionRef.current._shouldListen = false;
    recognitionRef.current.stop();
    setIsListening(false);
    setInterimText('');
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const saveTranscript = () => {
    if (!transcript.trim()) return;
    setSaved((prev) => [{
      text: transcript.trim(),
      duration,
      date: new Date().toLocaleTimeString(),
      lang: language,
    }, ...prev]);
    setTranscript('');
    setDuration(0);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const downloadTranscript = (text: string, name: string) => {
    const blob = new Blob([text], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name}.txt`;
    a.click();
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const languages = [
    { code: 'en-US', label: 'English (US)' },
    { code: 'en-GB', label: 'English (UK)' },
    { code: 'es-ES', label: 'Spanish' },
    { code: 'fr-FR', label: 'French' },
    { code: 'de-DE', label: 'German' },
    { code: 'pt-BR', label: 'Portuguese' },
    { code: 'it-IT', label: 'Italian' },
    { code: 'ja-JP', label: 'Japanese' },
    { code: 'ko-KR', label: 'Korean' },
    { code: 'zh-CN', label: 'Chinese' },
    { code: 'ar-SA', label: 'Arabic' },
    { code: 'hi-IN', label: 'Hindi' },
  ];

  if (!supported) {
    return (
      <div className="h-full flex items-center justify-center text-center p-8">
        <div>
          <div className="text-5xl mb-4">🎤</div>
          <h2 className="text-xl font-bold mb-2">Browser Not Supported</h2>
          <p className="text-gray-500 text-sm">Speech recognition requires Chrome, Edge, or Safari. Firefox is not supported yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-2xl mx-auto px-4 py-6">

        {/* Header controls */}
        <div className="flex items-center justify-between mb-4">
          <select value={language} onChange={(e) => setLanguage(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white outline-none focus:border-[#5DCAA5]">
            {languages.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          {isListening && (
            <div className="flex items-center gap-2 text-sm">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              <span className="font-mono font-medium">{formatTime(duration)}</span>
            </div>
          )}
        </div>

        {/* Transcript area */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 min-h-[300px] mb-4 relative">
          {!transcript && !interimText && !isListening && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-300">
              <div className="text-4xl mb-3">📝</div>
              <div className="text-sm font-medium">Your transcript will appear here</div>
              <div className="text-xs mt-1">Click the microphone to start</div>
            </div>
          )}
          <div className="text-[15px] leading-relaxed whitespace-pre-wrap">
            {transcript}
            {interimText && <span className="text-gray-400 italic">{interimText}</span>}
          </div>
          {isListening && !transcript && !interimText && (
            <div className="text-gray-400 text-sm animate-pulse">Listening...</div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3 mb-6">
          {!isListening ? (
            <button onClick={startListening}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#5DCAA5] text-white font-bold text-base hover:bg-[#0F8A8A] active:scale-95 transition-all shadow-lg shadow-[#5DCAA5]/20">
              🎤 Start Listening
            </button>
          ) : (
            <button onClick={stopListening}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-red-500 text-white font-bold text-base hover:bg-red-600 active:scale-95 transition-all">
              ⏹ Stop
            </button>
          )}
          {transcript && !isListening && (
            <>
              <button onClick={() => copyToClipboard(transcript)}
                className="px-5 py-3.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold hover:bg-gray-50 transition-colors">
                📋 Copy
              </button>
              <button onClick={() => downloadTranscript(transcript, `boss-scribe-${Date.now()}`)}
                className="px-5 py-3.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold hover:bg-gray-50 transition-colors">
                ⬇ Download
              </button>
              <button onClick={saveTranscript}
                className="px-5 py-3.5 rounded-xl border border-[#5DCAA5] bg-[#5DCAA5]/10 text-sm font-semibold text-[#0F8A8A] hover:bg-[#5DCAA5]/20 transition-colors">
                💾 Save
              </button>
            </>
          )}
        </div>

        {/* Word count */}
        {transcript && (
          <div className="text-center text-xs text-gray-400 mb-8">
            {transcript.split(/\s+/).filter(Boolean).length} words · {transcript.length} characters
          </div>
        )}

        {/* Saved transcripts */}
        {saved.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Saved Transcripts</div>
            {saved.map((s, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-lg p-4 mb-2">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-500">{s.date}</span>
                    <span className="text-xs text-gray-300">·</span>
                    <span className="text-xs text-gray-400">{formatTime(s.duration)}</span>
                    <span className="text-xs text-gray-300">·</span>
                    <span className="text-xs text-gray-400">{s.lang}</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => copyToClipboard(s.text)} className="text-xs text-[#5DCAA5] font-medium hover:text-[#0F8A8A]">Copy</button>
                    <button onClick={() => downloadTranscript(s.text, `scribe-${i + 1}`)} className="text-xs text-[#5DCAA5] font-medium hover:text-[#0F8A8A]">Download</button>
                  </div>
                </div>
                <div className="text-sm text-gray-600 line-clamp-3">{s.text}</div>
              </div>
            ))}
          </div>
        )}

        {/* Info */}
        {!isListening && !transcript && saved.length === 0 && (
          <div className="text-center mt-4">
            <p className="text-xs text-gray-400">Runs 100% in your browser. No audio is sent to any server.</p>
            <p className="text-xs text-gray-300 mt-1">Works best in Chrome or Edge · {languages.length} languages supported</p>
          </div>
        )}
      </div>
    </div>
  );
}
