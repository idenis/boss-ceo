'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Button, Badge, Select } from '@/components/ui';
import { Microphone01, StopCircle, Download01, Save01 } from '@untitledui/icons';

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
          <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <Microphone01 className="size-8 text-gray-400" />
          </div>
          <h2 className="text-xl font-bold mb-2">Browser Not Supported</h2>
          <p className="text-gray-500 text-sm">Speech recognition requires Chrome, Edge, or Safari. Firefox is not supported yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-4xl mx-auto px-6 py-6">

        {/* Header controls */}
        <div className="flex items-center justify-between mb-4">
          <Select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-44">
            {languages.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </Select>
          {isListening && (
            <div className="flex items-center gap-2">
              <Badge color="error" size="sm">
                <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse mr-1" />
                {formatTime(duration)}
              </Badge>
            </div>
          )}
        </div>

        {/* Transcript area */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 min-h-[480px] mb-4 relative">
          {!transcript && !interimText && !isListening && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-300">
              <Microphone01 className="size-10 mb-3 text-gray-200" />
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
            <Button onClick={startListening} color="primary-teal" size="lg" iconLeading={Microphone01}>
              Start Listening
            </Button>
          ) : (
            <Button onClick={stopListening} color="destructive" size="lg" iconLeading={StopCircle}>
              Stop
            </Button>
          )}
          {transcript && !isListening && (
            <>
              <Button onClick={() => copyToClipboard(transcript)} color="secondary" size="lg">Copy</Button>
              <Button onClick={() => downloadTranscript(transcript, `boss-scribe-${Date.now()}`)} color="secondary" size="lg" iconLeading={Download01}>Download</Button>
              <Button onClick={saveTranscript} color="primary-teal" size="lg" iconLeading={Save01}>Save</Button>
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
                    <Button onClick={() => copyToClipboard(s.text)} color="link-color" size="xs">Copy</Button>
                    <Button onClick={() => downloadTranscript(s.text, `scribe-${i + 1}`)} color="link-color" size="xs" iconLeading={Download01}>Download</Button>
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
