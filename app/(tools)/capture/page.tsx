'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { getAIProvider } from '@/lib/capture/ai-provider';
import { trackCaptureEvent } from '@/lib/capture/analytics';
import { uploadVideo, saveSOP, listCaptures, deleteCapture, setShareExpiry, updateCapture } from '@/lib/capture/storage';
import type { CaptureMode, CaptureStatus, CaptureEvent, GuideStep } from '@/lib/capture/types';
import VideoEditor from '@/components/capture/VideoEditor';
import StepEditor from '@/components/capture/StepEditor';

type Tab = 'capture' | 'library' | 'settings';
type ShareExpiry = '1h' | '24h' | '7d' | '30d' | 'never';

export default function CapturePage() {
  const [tab, setTab] = useState<Tab>('capture');
  const [mode, setMode] = useState<CaptureMode>('video');
  const [status, setStatus] = useState<CaptureStatus>('idle');
  const [duration, setDuration] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  // Settings (persisted to localStorage)
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [resolution, setResolution] = useState('1080');
  const [frameRate, setFrameRate] = useState(30);
  const [defaultExpiry, setDefaultExpiry] = useState<ShareExpiry>('7d');
  const [autoSave, setAutoSave] = useState(true);
  const [countdown, setCountdown] = useState(0);

  // Load settings from localStorage on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setAudioEnabled(localStorage.getItem('capture_audio') !== 'false');
    setCameraEnabled(localStorage.getItem('capture_camera') === 'true');
    setResolution(localStorage.getItem('capture_resolution') || '1080');
    setFrameRate(Number(localStorage.getItem('capture_fps')) || 30);
    setDefaultExpiry((localStorage.getItem('capture_expiry') as ShareExpiry) || '7d');
    setAutoSave(localStorage.getItem('capture_autosave') !== 'false');
    setCountdown(Number(localStorage.getItem('capture_countdown')) || 0);
  }, []);

  // Persist settings
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('capture_audio', String(audioEnabled));
    localStorage.setItem('capture_camera', String(cameraEnabled));
    localStorage.setItem('capture_resolution', resolution);
    localStorage.setItem('capture_fps', String(frameRate));
    localStorage.setItem('capture_expiry', defaultExpiry);
    localStorage.setItem('capture_autosave', String(autoSave));
    localStorage.setItem('capture_countdown', String(countdown));
  }, [audioEnabled, cameraEnabled, resolution, frameRate, defaultExpiry, autoSave, countdown]);

  // Guide mode state
  const [guideEvents, setGuideEvents] = useState<CaptureEvent[]>([]);
  const [guideSteps, setGuideSteps] = useState<GuideStep[]>([]);
  const [guideTitle, setGuideTitle] = useState('');
  const [generating, setGenerating] = useState(false);

  // AI Generate mode
  const [genTopic, setGenTopic] = useState('');
  const [genAudience, setGenAudience] = useState('');
  const [genDetail, setGenDetail] = useState<'brief' | 'standard' | 'detailed'>('standard');
  const [genStyle, setGenStyle] = useState<'tutorial' | 'sop' | 'checklist' | 'walkthrough'>('walkthrough');
  const [genWarnings, setGenWarnings] = useState(true);
  const [genTips, setGenTips] = useState(true);

  // Recordings history (session + saved)
  const [recordings, setRecordings] = useState<{ name: string; url?: string; type: CaptureMode; duration: number; date: string; steps?: GuideStep[]; shareUrl?: string; id?: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [lastBlob, setLastBlob] = useState<Blob | null>(null);
  const [savedCaptures, setSavedCaptures] = useState<any[]>([]);
  const [shareModalId, setShareModalId] = useState<string | null>(null);
  const [shareModalExpiry, setShareModalExpiry] = useState<ShareExpiry>('7d');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [generatingLink, setGeneratingLink] = useState(false);

  // Refs
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Timer
  useEffect(() => {
    if (status === 'recording') {
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [status]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  /* ── Video Mode ────────────────────────────────────────── */

  const startVideoRecording = useCallback(async () => {
    try {
      trackCaptureEvent({ type: 'capture_started', mode: 'video' });

      // Countdown before recording
      if (countdown > 0) {
        for (let i = countdown; i > 0; i--) {
          setStatus('idle'); // reuse to show countdown
          await new Promise((r) => setTimeout(r, 1000));
        }
      }

      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate, height: { ideal: Number(resolution) } },
        audio: audioEnabled,
      });

      let combinedStream = displayStream;
      if (audioEnabled) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const ctx = new AudioContext();
          const dest = ctx.createMediaStreamDestination();
          for (const track of displayStream.getAudioTracks()) {
            ctx.createMediaStreamSource(new MediaStream([track])).connect(dest);
          }
          ctx.createMediaStreamSource(micStream).connect(dest);
          combinedStream = new MediaStream([...displayStream.getVideoTracks(), ...dest.stream.getAudioTracks()]);
        } catch { /* mic denied — use display audio only */ }
      }

      streamRef.current = combinedStream;
      const recorder = new MediaRecorder(combinedStream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm',
      });

      chunks.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.current.push(e.data); };

      recorder.onstop = () => {
        const blob = new Blob(chunks.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        setLastBlob(blob);
        setShareUrl(null);
        setStatus('done');
        trackCaptureEvent({ type: 'capture_completed', mode: 'video', duration });

        setRecordings((prev) => [{
          name: `Recording ${prev.length + 1}`,
          url,
          type: 'video',
          duration,
          date: new Date().toLocaleTimeString(),
        }, ...prev]);

        combinedStream.getTracks().forEach((t) => t.stop());
      };

      displayStream.getVideoTracks()[0].onended = () => {
        if (mediaRecorder.current?.state !== 'inactive') mediaRecorder.current?.stop();
      };

      recorder.start(1000);
      mediaRecorder.current = recorder;
      setDuration(0);
      setStatus('recording');
    } catch (err: any) {
      if (err.name !== 'NotAllowedError') {
        trackCaptureEvent({ type: 'capture_error', mode: 'video', error: err.message });
      }
    }
  }, [audioEnabled, duration]);

  const pauseRecording = () => {
    if (mediaRecorder.current?.state === 'recording') { mediaRecorder.current.pause(); setStatus('paused'); }
    else if (mediaRecorder.current?.state === 'paused') { mediaRecorder.current.resume(); setStatus('recording'); }
  };

  const stopRecording = () => { mediaRecorder.current?.stop(); };

  /* ── Guide Mode ────────────────────────────────────────── */

  const startGuideCapture = useCallback(async () => {
    trackCaptureEvent({ type: 'capture_started', mode: 'guide' });
    setGuideEvents([]);
    setGuideSteps([]);
    setGuideTitle('');
    setDuration(0);
    setStatus('recording');

    // In browser mode, we capture from the current tab via a simple overlay
    // Full DOM tracking requires a Chrome Extension (Phase 2)
    // For now, let user manually add steps with screenshots
  }, []);

  const addGuideStep = useCallback(async () => {
    // Capture current viewport as screenshot
    try {
      const canvas = document.createElement('canvas');
      // Use html2canvas-like approach or just prompt for description
      const event: CaptureEvent = {
        action: 'click',
        selector: '',
        elementText: '',
        url: window.location.href,
        timestamp: Date.now(),
      };
      setGuideEvents((prev) => [...prev, event]);
    } catch { /* */ }
  }, []);

  const generateSOP = useCallback(async () => {
    if (guideEvents.length === 0) return;
    setGenerating(true);
    trackCaptureEvent({ type: 'ai_generation_start' });

    const startTime = Date.now();
    try {
      const provider = getAIProvider();
      const result = await provider.generateSteps({ events: guideEvents });
      setGuideSteps(result.steps);
      setGuideTitle(result.title);
      setStatus('done');
      trackCaptureEvent({ type: 'ai_generation_complete', tokensUsed: result.tokensUsed, latencyMs: Date.now() - startTime });

      setRecordings((prev) => [{
        name: result.title,
        type: 'guide',
        duration,
        date: new Date().toLocaleTimeString(),
        steps: result.steps,
      }, ...prev]);
    } catch (err: any) {
      trackCaptureEvent({ type: 'ai_generation_error', error: err.message });
      alert('SOP generation failed: ' + err.message);
    }
    setGenerating(false);
  }, [guideEvents, duration]);

  /* ── AI Generate mode ───────────────────────────────────── */

  const handleGenerate = useCallback(async () => {
    if (!genTopic.trim()) return;
    setGenerating(true);
    setGuideSteps([]);
    setGuideTitle('');
    setStatus('processing');
    trackCaptureEvent({ type: 'ai_generation_start' });

    const startTime = Date.now();
    try {
      const provider = getAIProvider();
      const result = await provider.generateGuide({
        topic: genTopic,
        audience: genAudience || undefined,
        detail: genDetail,
        style: genStyle,
        includeWarnings: genWarnings,
        includeTips: genTips,
      });
      setGuideSteps(result.steps);
      setGuideTitle(result.title);
      setMode('guide'); // switch to guide view to show results
      setStatus('done');
      trackCaptureEvent({ type: 'ai_generation_complete', tokensUsed: result.tokensUsed, latencyMs: Date.now() - startTime });

      setRecordings(prev => [{
        name: result.title,
        type: 'guide',
        duration: 0,
        date: new Date().toLocaleTimeString(),
        steps: result.steps,
      }, ...prev]);
    } catch (err: any) {
      trackCaptureEvent({ type: 'ai_generation_error', error: err.message });
      alert('Generation failed: ' + err.message);
      setStatus('idle');
    }
    setGenerating(false);
  }, [genTopic, genAudience, genDetail, genStyle, genWarnings, genTips]);

  /* ── Actions ───────────────────────────────────────────── */

  const downloadVideo = () => {
    if (!videoUrl) return;
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `boss-capture-${Date.now()}.webm`;
    a.click();
  };

  const downloadSOP = () => {
    if (guideSteps.length === 0) return;
    const md = `# ${guideTitle}\n\n${guideSteps.map((s) => `## Step ${s.stepNumber}: ${s.title}\n\n${s.description}\n`).join('\n')}`;
    const blob = new Blob([md], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${guideTitle || 'boss-sop'}.md`;
    a.click();
  };

  const saveAndShare = async () => {
    setSaving(true);
    try {
      let captureId = '';
      if (mode === 'video' && lastBlob) {
        const result = await uploadVideo(lastBlob, `Recording ${recordings.length + 1}`, duration);
        captureId = result.captureId;
      } else if (mode === 'guide' && guideSteps.length > 0) {
        const result = await saveSOP(guideTitle, guideSteps);
        captureId = result.captureId;
      }

      if (captureId) {
        // Generate short code client-side and update the record
        const shortCode = captureId.slice(0, 4) + Math.random().toString(36).slice(2, 6);
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            const { data: existing } = await supabase.from('boss_projects').select('content').eq('id', captureId).single();
            if (existing) {
              await supabase.from('boss_projects').update({
                content: { ...existing.content, shortCode },
                updated_at: new Date().toISOString(),
              }).eq('id', captureId);
            }
          }
          const link = `${window.location.origin}/s/${shortCode}`;
          setShareUrl(link);
          setGeneratedLink(link);
          setShareModalId('save-result');
        } catch {
          const link = `${window.location.origin}/capture/view/${captureId}`;
          setShareUrl(link);
          setGeneratedLink(link);
          setShareModalId('save-result');
        }
        // Refresh library
        listCaptures().then(setSavedCaptures).catch(() => {});
      }
    } catch (err: any) {
      alert('Save failed: ' + err.message + '\n\nMake sure the "captures" storage bucket exists in Supabase.');
    }
    setSaving(false);
  };

  // Load saved captures on mount
  useEffect(() => {
    listCaptures().then(setSavedCaptures).catch(() => {});
  }, []);

  const resetCapture = () => {
    setVideoUrl(null);
    setGuideSteps([]);
    setGuideEvents([]);
    setGuideTitle('');
    setDuration(0);
    setStatus('idle');
  };

  /* ── Render ────────────────────────────────────────────── */

  const generateShortLink = async (captureId: string, expiry: ShareExpiry) => {
    setGeneratingLink(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { alert('Sign in first'); setGeneratingLink(false); return; }

      const shortCode = captureId.slice(0, 4) + Math.random().toString(36).slice(2, 6);

      const expiryMap: Record<string, number | null> = { '1h': 3600000, '24h': 86400000, '7d': 604800000, '30d': 2592000000, 'never': null };
      const ms = expiryMap[expiry];
      const shareExpiry = ms ? new Date(Date.now() + ms).toISOString() : null;

      const { data: existing } = await supabase.from('boss_projects').select('content').eq('id', captureId).single();
      if (existing) {
        await supabase.from('boss_projects').update({
          content: { ...existing.content, shortCode, shareExpiry },
          updated_at: new Date().toISOString(),
        }).eq('id', captureId);
      }

      const link = `${window.location.origin}/s/${shortCode}`;
      setGeneratedLink(link);
      listCaptures().then(setSavedCaptures);
    } catch (err: any) {
      alert('Failed: ' + err.message);
    }
    setGeneratingLink(false);
  };

  const togglePublic = async (captureId: string, isPublic: boolean) => {
    await updateCapture(captureId, { is_public: !isPublic });
    listCaptures().then(setSavedCaptures);
  };

  return (
    <div className="h-full overflow-auto bg-[#FAFAF8]">
      <div className="max-w-3xl mx-auto px-4 py-6">

        {/* Top tabs — Capture / Library / Settings */}
        {status === 'idle' && !videoUrl && guideSteps.length === 0 && (
          <div className="flex gap-1 mb-4 bg-gray-100 p-0.5 rounded-lg text-xs">
            {(['capture', 'library', 'settings'] as Tab[]).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`flex-1 py-2 rounded-md font-medium transition-colors capitalize ${tab === t ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
                {t === 'capture' ? '🎬 Capture' : t === 'library' ? `📁 Library (${savedCaptures.length})` : '⚙️ Settings'}
              </button>
            ))}
          </div>
        )}

        {/* ═══ SETTINGS TAB ═══ */}
        {tab === 'settings' && status === 'idle' && (
          <div className="animate-[fadeUp_0.3s_ease]">
            <h2 className="text-lg font-bold tracking-tight mb-4">Capture Settings</h2>

            <div className="space-y-3">
              {/* Audio */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                <div><div className="text-sm font-semibold">🎤 Microphone</div><div className="text-xs text-gray-400">Record audio from your microphone</div></div>
                <button onClick={() => setAudioEnabled(!audioEnabled)}
                  className={`w-11 h-6 rounded-full transition-colors relative ${audioEnabled ? 'bg-[#5DCAA5]' : 'bg-gray-200'}`}>
                  <div className={`w-5 h-5 rounded-full bg-white shadow absolute top-0.5 transition-all ${audioEnabled ? 'left-5.5' : 'left-0.5'}`} style={{ left: audioEnabled ? 22 : 2 }} />
                </button>
              </div>

              {/* Camera */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                <div><div className="text-sm font-semibold">📹 Camera overlay</div><div className="text-xs text-gray-400">Show webcam in corner of recording</div></div>
                <button onClick={() => setCameraEnabled(!cameraEnabled)}
                  className={`w-11 h-6 rounded-full transition-colors relative ${cameraEnabled ? 'bg-[#5DCAA5]' : 'bg-gray-200'}`}>
                  <div className={`w-5 h-5 rounded-full bg-white shadow absolute top-0.5 transition-all`} style={{ left: cameraEnabled ? 22 : 2 }} />
                </button>
              </div>

              {/* Resolution */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                <div><div className="text-sm font-semibold">📐 Resolution</div><div className="text-xs text-gray-400">Video capture quality</div></div>
                <select value={resolution} onChange={(e) => setResolution(e.target.value)}
                  className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none">
                  <option value="720">720p</option>
                  <option value="1080">1080p</option>
                  <option value="1440">1440p</option>
                  <option value="2160">4K</option>
                </select>
              </div>

              {/* Frame rate */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                <div><div className="text-sm font-semibold">🎞 Frame rate</div><div className="text-xs text-gray-400">Frames per second</div></div>
                <select value={frameRate} onChange={(e) => setFrameRate(Number(e.target.value))}
                  className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none">
                  <option value={15}>15 fps</option>
                  <option value={24}>24 fps</option>
                  <option value={30}>30 fps</option>
                  <option value={60}>60 fps</option>
                </select>
              </div>

              {/* Countdown */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                <div><div className="text-sm font-semibold">⏱ Countdown</div><div className="text-xs text-gray-400">Delay before recording starts</div></div>
                <select value={countdown} onChange={(e) => setCountdown(Number(e.target.value))}
                  className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none">
                  <option value={0}>None</option>
                  <option value={3}>3 seconds</option>
                  <option value={5}>5 seconds</option>
                  <option value={10}>10 seconds</option>
                </select>
              </div>

              {/* Default share expiry */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                <div><div className="text-sm font-semibold">🔗 Default share expiry</div><div className="text-xs text-gray-400">How long share links stay active</div></div>
                <select value={defaultExpiry} onChange={(e) => setDefaultExpiry(e.target.value as ShareExpiry)}
                  className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none">
                  <option value="1h">1 hour</option>
                  <option value="24h">24 hours</option>
                  <option value="7d">7 days</option>
                  <option value="30d">30 days</option>
                  <option value="never">Never expire</option>
                </select>
              </div>

              {/* Auto-save */}
              <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                <div><div className="text-sm font-semibold">💾 Auto-save</div><div className="text-xs text-gray-400">Automatically save recordings to cloud</div></div>
                <button onClick={() => setAutoSave(!autoSave)}
                  className={`w-11 h-6 rounded-full transition-colors relative ${autoSave ? 'bg-[#5DCAA5]' : 'bg-gray-200'}`}>
                  <div className="w-5 h-5 rounded-full bg-white shadow absolute top-0.5 transition-all" style={{ left: autoSave ? 22 : 2 }} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══ LIBRARY TAB ═══ */}
        {tab === 'library' && status === 'idle' && (
          <div className="animate-[fadeUp_0.3s_ease]">
            <h2 className="text-lg font-bold tracking-tight mb-4">Capture Library</h2>

            {savedCaptures.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <div className="text-4xl mb-3">📁</div>
                <div className="text-sm">No captures yet. Record something!</div>
              </div>
            ) : (
              <div className="space-y-2">
                {savedCaptures.map((c) => {
                  const isVideo = c.content?.type === 'video';
                  const hasShortCode = !!c.content?.shortCode;
                  const expiry = c.content?.shareExpiry;
                  return (
                    <div key={c.id} className="bg-white border border-gray-200 rounded-xl p-4 group">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg ${isVideo ? 'bg-[#C026A6]/10' : 'bg-[#6B5CE7]/10'}`}>
                            {isVideo ? '🎥' : '📘'}
                          </div>
                          <div>
                            <div className="text-sm font-semibold">{c.title}</div>
                            <div className="text-xs text-gray-400 flex items-center gap-2">
                              <span>{new Date(c.created_at).toLocaleDateString()}</span>
                              <span>·</span>
                              <span>{c.content?.type}</span>
                              {c.content?.views > 0 && <><span>·</span><span>👁 {c.content.views}</span></>}
                              {hasShortCode && <span className="text-[#5DCAA5]">🔗 shared</span>}
                              {expiry && new Date(expiry) < new Date() && <span className="text-red-400">expired</span>}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex gap-1.5 flex-wrap">
                        <a href={`/capture/view/${c.id}`} className="text-xs font-semibold text-[#5DCAA5] hover:text-[#0F8A8A] px-2 py-1 rounded border border-gray-200 hover:border-[#5DCAA5]">View</a>
                        <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/capture/view/${c.id}`); }}
                          className="text-xs font-semibold text-gray-500 px-2 py-1 rounded border border-gray-200 hover:border-gray-300">📋 Full Link</button>
                        <button onClick={() => { setShareModalId(c.id); setShareModalExpiry(defaultExpiry); }}
                          className="text-xs font-semibold text-[#6B5CE7] px-2 py-1 rounded border border-gray-200 hover:border-[#6B5CE7]">🔗 Short Link</button>
                        <button onClick={() => togglePublic(c.id, c.is_public)}
                          className={`text-xs font-semibold px-2 py-1 rounded border ${c.is_public ? 'text-green-600 border-green-200' : 'text-red-400 border-red-200'}`}>
                          {c.is_public ? '🌐 Public' : '🔒 Private'}
                        </button>
                        <button onClick={async () => { if (confirm('Delete this capture?')) { await deleteCapture(c.id); setSavedCaptures((p) => p.filter((x: any) => x.id !== c.id)); } }}
                          className="text-xs font-semibold text-red-400 px-2 py-1 rounded border border-red-200 hover:bg-red-50">🗑 Delete</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═══ SHARE MODAL ═══ */}
        {shareModalId && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => { setShareModalId(null); setGeneratedLink(null); }}>
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>

              {!generatedLink || generatedLink === null ? (
                <>
                  {/* Step 1: Choose expiry */}
                  <h3 className="text-lg font-bold mb-1">Share Capture</h3>
                  <p className="text-xs text-gray-500 mb-4">Choose how long the link stays active</p>

                  <div className="space-y-2 mb-4">
                    {([['1h', '1 Hour'], ['24h', '24 Hours'], ['7d', '7 Days'], ['30d', '30 Days'], ['never', 'Never Expire']] as [ShareExpiry, string][]).map(([val, label]) => (
                      <button key={val} onClick={() => setShareModalExpiry(val)}
                        className={`w-full text-left px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${shareModalExpiry === val ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <button onClick={() => { setShareModalId(null); setGeneratedLink(null); }} className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-500">Cancel</button>
                    <button onClick={() => generateShortLink(shareModalId, shareModalExpiry)} disabled={generatingLink}
                      className="flex-1 py-2.5 rounded-lg bg-[#5DCAA5] text-white text-sm font-bold hover:bg-[#0F8A8A] disabled:opacity-50">
                      {generatingLink ? 'Generating...' : 'Generate Link'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Step 2: Link generated — copy + QR */}
                  <h3 className="text-lg font-bold mb-1">Link Ready!</h3>
                  <p className="text-xs text-gray-500 mb-4">Share this link with anyone</p>

                  {/* Link display + copy */}
                  <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 mb-4">
                    <span className="flex-1 text-sm font-mono text-[#0F8A8A] truncate">{generatedLink}</span>
                    <button onClick={() => { navigator.clipboard.writeText(generatedLink); }}
                      className="text-xs font-semibold text-white bg-[#5DCAA5] px-3 py-1.5 rounded-md hover:bg-[#0F8A8A] shrink-0">
                      📋 Copy
                    </button>
                  </div>

                  {/* QR Code */}
                  <div className="flex justify-center mb-4">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(generatedLink)}&color=0F8A8A&bgcolor=FAFAF8`}
                      alt="QR Code"
                      className="w-48 h-48 rounded-xl border border-gray-200"
                    />
                  </div>

                  {/* Share options */}
                  <div className="flex gap-2 mb-4">
                    <button onClick={() => { navigator.clipboard.writeText(generatedLink); }}
                      className="flex-1 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50">
                      📋 Copy Link
                    </button>
                    <a href={`mailto:?subject=Check this out&body=${encodeURIComponent(generatedLink)}`}
                      className="flex-1 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 text-center">
                      📧 Email
                    </a>
                    <a href={`https://wa.me/?text=${encodeURIComponent(generatedLink)}`} target="_blank" rel="noopener"
                      className="flex-1 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 text-center">
                      💬 WhatsApp
                    </a>
                  </div>

                  <button onClick={() => { setShareModalId(null); setGeneratedLink(null); }}
                    className="w-full py-2.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-500">Done</button>
                </>
              )}
            </div>
          </div>
        )}

        {/* ═══ CAPTURE TAB ═══ */}
        {tab === 'capture' && status === 'idle' && !videoUrl && guideSteps.length === 0 && (
          <>
            <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg">
              <button onClick={() => setMode('video')}
                className={`flex-1 py-2.5 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${mode === 'video' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
                🎥 Record
              </button>
              <button onClick={() => setMode('guide')}
                className={`flex-1 py-2.5 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${mode === 'guide' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
                📘 Capture Steps
              </button>
              <button onClick={() => setMode('generate')}
                className={`flex-1 py-2.5 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${mode === 'generate' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
                ✨ AI Generate
              </button>
            </div>

            {/* Video mode idle */}
            {mode === 'video' && (
              <div className="text-center pt-4">
                <div className="w-20 h-20 rounded-2xl bg-[#C026A6]/10 flex items-center justify-center text-4xl mx-auto mb-6">🎥</div>
                <h2 className="text-xl font-bold tracking-tight mb-2">Screen Recording</h2>
                <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">Record your screen, camera, and microphone. Download or share instantly.</p>

                <div className="flex items-center justify-center gap-3 mb-6">
                  <button onClick={() => setAudioEnabled(!audioEnabled)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${audioEnabled ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-400'}`}>
                    {audioEnabled ? '🎤 Mic On' : '🔇 Mic Off'}
                  </button>
                  <button onClick={() => setCameraEnabled(!cameraEnabled)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${cameraEnabled ? 'bg-[#6B5CE7]/10 border-[#6B5CE7] text-[#534AB7]' : 'border-gray-200 text-gray-400'}`}>
                    📹 Camera {cameraEnabled ? 'On' : 'Off'}
                  </button>
                </div>

                <button onClick={startVideoRecording}
                  className="inline-flex items-center gap-2 px-10 py-3.5 rounded-xl bg-red-500 text-white font-bold text-base hover:bg-red-600 active:scale-95 transition-all shadow-lg shadow-red-500/20">
                  <div className="w-3 h-3 rounded-full bg-white animate-pulse" />
                  Start Recording
                </button>
              </div>
            )}

            {/* Guide mode idle */}
            {mode === 'guide' && (
              <div className="text-center pt-4">
                <div className="w-20 h-20 rounded-2xl bg-[#6B5CE7]/10 flex items-center justify-center text-4xl mx-auto mb-6">📘</div>
                <h2 className="text-xl font-bold tracking-tight mb-2">Step-by-Step Guide</h2>
                <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">Walk through a process and AI will generate a professional SOP document. Click &quot;Add Step&quot; at each action.</p>

                <button onClick={startGuideCapture}
                  className="inline-flex items-center gap-2 px-10 py-3.5 rounded-xl bg-[#6B5CE7] text-white font-bold text-base hover:bg-[#534AB7] active:scale-95 transition-all shadow-lg shadow-[#6B5CE7]/20">
                  📘 Start Guide Capture
                </button>

                <div className="mt-8 bg-white border border-gray-200 rounded-xl p-5 text-left max-w-md mx-auto">
                  <h3 className="text-sm font-semibold mb-3">How it works:</h3>
                  <ol className="text-sm text-gray-600 space-y-2">
                    <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-[#6B5CE7]/10 text-[#6B5CE7] text-xs flex items-center justify-center font-bold shrink-0">1</span> Start capture and perform your workflow</li>
                    <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-[#6B5CE7]/10 text-[#6B5CE7] text-xs flex items-center justify-center font-bold shrink-0">2</span> Click &quot;Add Step&quot; at each important action</li>
                    <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-[#6B5CE7]/10 text-[#6B5CE7] text-xs flex items-center justify-center font-bold shrink-0">3</span> Describe what you did (or let AI infer it)</li>
                    <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-[#6B5CE7]/10 text-[#6B5CE7] text-xs flex items-center justify-center font-bold shrink-0">4</span> AI generates a polished SOP document</li>
                  </ol>
                </div>
              </div>
            )}
          </>
        )}

            {/* Generate mode idle */}
            {mode === 'generate' && (
              <div style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#6B5CE7]/10 to-[#5DCAA5]/10 flex items-center justify-center text-3xl mx-auto mb-4">✨</div>
                  <h2 className="text-lg font-bold tracking-tight mb-1">AI Guide Generator</h2>
                  <p className="text-gray-500 text-sm max-w-md mx-auto">Describe any process and AI will create a professional step-by-step guide. No recording needed.</p>
                </div>

                {/* Topic input */}
                <div className="mb-4">
                  <label className="text-xs font-semibold text-gray-500 mb-1.5 block">What process do you want to document?</label>
                  <textarea value={genTopic} onChange={(e) => setGenTopic(e.target.value)}
                    placeholder="e.g., How to set up a Vercel deployment with custom domain&#10;How to create a new React component with Tailwind&#10;How to onboard a new employee in BOSS"
                    rows={3} className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#5DCAA5] resize-y" />
                </div>

                {/* Quick templates */}
                {!genTopic && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {[
                      'How to deploy a Next.js app to Vercel',
                      'How to set up Supabase Auth with OAuth',
                      'How to create a new BOSS tool',
                      'How to configure DNS for a custom domain',
                      'How to set up a CI/CD pipeline with GitHub Actions',
                      'How to create a pull request and code review process',
                    ].map(t => (
                      <button key={t} onClick={() => setGenTopic(t)}
                        className="text-[11px] px-2.5 py-1 rounded-lg border border-gray-200 text-gray-500 hover:border-[#5DCAA5] hover:text-[#0F8A8A] text-left">
                        {t}
                      </button>
                    ))}
                  </div>
                )}

                {/* Options */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Audience (optional)</label>
                    <input value={genAudience} onChange={(e) => setGenAudience(e.target.value)}
                      placeholder="e.g., developers, new employees, clients"
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Style</label>
                    <select value={genStyle} onChange={(e) => setGenStyle(e.target.value as any)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none">
                      <option value="walkthrough">Walkthrough (visual, step-by-step)</option>
                      <option value="tutorial">Tutorial (educational, with explanations)</option>
                      <option value="sop">SOP (formal, enterprise-grade)</option>
                      <option value="checklist">Checklist (concise, checkable items)</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-4 mb-6">
                  <div className="flex gap-1">
                    {(['brief', 'standard', 'detailed'] as const).map(d => (
                      <button key={d} onClick={() => setGenDetail(d)}
                        className={`text-xs px-3 py-1.5 rounded-lg border font-medium capitalize ${genDetail === d ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-500'}`}>
                        {d}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-gray-500">
                    <input type="checkbox" checked={genWarnings} onChange={(e) => setGenWarnings(e.target.checked)} /> ⚠️ Warnings
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-gray-500">
                    <input type="checkbox" checked={genTips} onChange={(e) => setGenTips(e.target.checked)} /> 💡 Tips
                  </label>
                </div>

                <button onClick={handleGenerate} disabled={!genTopic.trim() || generating}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#6B5CE7] to-[#5DCAA5] text-white font-bold text-base hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-40">
                  {generating ? '✨ Generating guide...' : '✨ Generate Step-by-Step Guide'}
                </button>
              </div>
            )}

        {/* ── Recording state (Video) ────────────────────── */}
        {status === 'recording' && mode === 'video' && (
          <div className="text-center pt-8">
            <div className="text-6xl font-mono font-bold tracking-tight mb-2 tabular-nums">{formatTime(duration)}</div>
            <div className="flex items-center justify-center gap-2 mb-8">
              <div className={`w-3 h-3 rounded-full ${status === 'recording' ? 'bg-red-500 animate-pulse' : 'bg-amber-500'}`} />
              <span className="text-sm font-medium text-gray-500">Recording...</span>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button onClick={pauseRecording} className="px-6 py-3 rounded-xl border border-gray-200 bg-white text-sm font-semibold hover:bg-gray-50">⏸ Pause</button>
              <button onClick={stopRecording} className="px-8 py-3 rounded-xl bg-red-500 text-white text-sm font-bold hover:bg-red-600">⏹ Stop</button>
            </div>
          </div>
        )}

        {/* ── Recording state (Guide) ────────────────────── */}
        {status === 'recording' && mode === 'guide' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#6B5CE7] animate-pulse" />
                <span className="text-sm font-medium text-gray-500">Capturing... {formatTime(duration)}</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { setStatus('processing'); generateSOP(); }}
                  className="px-4 py-2 rounded-lg bg-[#6B5CE7] text-white text-sm font-semibold hover:bg-[#534AB7]" disabled={guideEvents.length === 0}>
                  ✨ Generate SOP ({guideEvents.length} steps)
                </button>
                <button onClick={resetCapture} className="px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-500">Cancel</button>
              </div>
            </div>

            {/* Manual step entry */}
            <div className="space-y-2 mb-4">
              {guideEvents.map((e, i) => (
                <div key={i} className="bg-white border border-gray-200 rounded-lg px-4 py-3 flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#6B5CE7]/10 text-[#6B5CE7] text-xs flex items-center justify-center font-bold">{i + 1}</span>
                  <input
                    placeholder="Describe what you did..."
                    className="flex-1 outline-none text-sm"
                    defaultValue={e.elementText}
                    onChange={(ev) => {
                      setGuideEvents((prev) => prev.map((p, j) => j === i ? { ...p, elementText: ev.target.value } : p));
                    }}
                  />
                  <button onClick={() => setGuideEvents((prev) => prev.filter((_, j) => j !== i))}
                    className="text-gray-300 hover:text-red-400 text-sm">✕</button>
                </div>
              ))}
            </div>

            <button onClick={() => {
              setGuideEvents((prev) => [...prev, {
                action: 'click', selector: '', elementText: '', url: window.location.href, timestamp: Date.now(),
              }]);
            }} className="w-full py-3 border-2 border-dashed border-[#6B5CE7]/30 rounded-xl text-sm font-semibold text-[#6B5CE7] hover:border-[#6B5CE7] hover:bg-[#6B5CE7]/5 transition-colors">
              + Add Step
            </button>
          </div>
        )}

        {/* ── Processing ─────────────────────────────────── */}
        {(status === 'processing' || generating) && (
          <div className="text-center pt-16">
            <div className="w-8 h-8 border-3 border-gray-200 border-t-[#6B5CE7] rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm text-gray-500">AI is generating your SOP...</p>
            <p className="text-xs text-gray-400 mt-1">This usually takes 10-20 seconds</p>
          </div>
        )}

        {/* ── Done: Video ────────────────────────────────── */}
        {status === 'done' && mode === 'video' && videoUrl && (
          <div style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
            {/* Editor: Trim + Thumbnail + Annotate */}
            <VideoEditor videoUrl={videoUrl} onSave={(blob, thumb) => {
              const url = URL.createObjectURL(blob);
              setVideoUrl(url);
              setLastBlob(blob);
            }} />

            {/* Action bar */}
            <div className="flex gap-2 mt-4">
              <button onClick={downloadVideo} className="flex-1 py-3 rounded-xl bg-[#5DCAA5] text-white font-semibold text-sm hover:bg-[#0F8A8A]">⬇ Download</button>
              <button onClick={saveAndShare} disabled={saving} className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-semibold hover:bg-gray-50">{saving ? '⏳ Saving...' : shareUrl ? '✅ Shared!' : '💾 Save & Share'}</button>
              <button onClick={resetCapture} className="px-6 py-3 rounded-xl border border-gray-200 text-sm font-semibold hover:bg-gray-50">New</button>
            </div>
          </div>
        )}

        {/* ── Done: SOP Guide ────────────────────────────── */}
        {status === 'done' && (mode === 'guide' || mode === 'generate') && guideSteps.length > 0 && (
          <div style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
            {/* Full Step Editor */}
            <StepEditor
              steps={guideSteps}
              title={guideTitle}
              onUpdate={(newSteps, newTitle) => { setGuideSteps(newSteps); setGuideTitle(newTitle); }}
            />

            {/* Action bar */}
            <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
              <button onClick={downloadSOP} className="px-4 py-2.5 rounded-xl bg-[#5DCAA5] text-white text-sm font-semibold hover:bg-[#0F8A8A]">⬇ Download .md</button>
              <button onClick={() => { navigator.clipboard.writeText(guideSteps.map(s => `${s.stepNumber}. ${s.title}\n   ${s.description}`).join('\n\n')); }}
                className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600">📋 Copy</button>
              <button onClick={saveAndShare} disabled={saving}
                className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600">{saving ? '⏳...' : shareUrl ? '✅ Shared!' : '💾 Save & Share'}</button>
              <button onClick={resetCapture} className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-500 ml-auto">New</button>
            </div>
          </div>
        )}

        {/* ── Recordings history ──────────────────────────── */}
        {/* Saved captures from Supabase */}
        {savedCaptures.length > 0 && status === 'idle' && (
          <div className="mt-8">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Saved Captures</div>
            {savedCaptures.map((c) => (
              <div key={c.id} className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3 mb-2">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${c.content?.type === 'video' ? 'bg-[#C026A6]/10' : 'bg-[#6B5CE7]/10'}`}>
                    {c.content?.type === 'video' ? '🎥' : '📘'}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{c.title}</div>
                    <div className="text-xs text-gray-400">{new Date(c.created_at).toLocaleDateString()} · {c.content?.type}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <a href={`/capture/view/${c.id}`} className="text-xs font-semibold text-[#5DCAA5]">View</a>
                  <button onClick={async () => { await navigator.clipboard.writeText(`${window.location.origin}/capture/view/${c.id}`); }} className="text-xs font-semibold text-gray-400 hover:text-gray-600">🔗</button>
                  <button onClick={async () => { await deleteCapture(c.id); setSavedCaptures((p) => p.filter((x) => x.id !== c.id)); }} className="text-xs font-semibold text-red-400 hover:text-red-600">✕</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {recordings.length > 0 && status === 'idle' && (
          <div className="mt-8">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">This Session</div>
            {recordings.map((r, i) => (
              <div key={i} className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3 mb-2">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${r.type === 'video' ? 'bg-[#C026A6]/10' : 'bg-[#6B5CE7]/10'}`}>
                    {r.type === 'video' ? '🎥' : '📘'}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{r.name}</div>
                    <div className="text-xs text-gray-400">{formatTime(r.duration)} · {r.date} · {r.type}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  {r.url && <a href={r.url} download className="text-xs font-semibold text-[#5DCAA5]">Download</a>}
                  {r.steps && <button onClick={() => { setGuideSteps(r.steps!); setGuideTitle(r.name); setMode('guide'); setStatus('done'); }} className="text-xs font-semibold text-[#6B5CE7]">View SOP</button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
