'use client';

// ─────────────────────────────────────────────────────────────
// BOSS Video · VideoPlayer
// CSS-animation-based video player that renders VideoComposition
// scenes sequentially with smooth cross-fades and controls.
// v2: + image/video-clip scenes, Ken Burns, voice narration
// ─────────────────────────────────────────────────────────────

import { useEffect, useRef, useState, useCallback } from 'react';
import type { VideoComposition, VideoScene, VideoStyle } from '@/lib/video/scene-generator';

// ── Ken Burns keyframe style injection ───────────────────────
const KB_STYLE_ID = 'boss-kb-keyframes';
function injectKBStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(KB_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = KB_STYLE_ID;
  style.textContent = `
    @keyframes kenBurns {
      0%   { transform: scale(1.0) translate(0, 0); }
      50%  { transform: scale(1.08) translate(-1%, 1%); }
      100% { transform: scale(1.15) translate(1%, -1%); }
    }
    @keyframes boss-shimmer {
      0%   { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `;
  document.head.appendChild(style);
}

// ── Text overlay gradient (for image/video-clip scenes) ──────
const DARK_GRAD = 'linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.22) 60%, transparent 100%)';

// ── Scene Renderers ───────────────────────────────────────────

function TitleScene({ scene, style, active }: { scene: VideoScene; style: VideoStyle; active: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-10 text-center"
      style={{
        background: scene.content.background ?? `linear-gradient(135deg, ${style.primaryColor}22, ${style.secondaryColor}22)`,
        opacity: active ? 1 : 0,
        transition: 'opacity 0.6s ease',
      }}>
      <div className="text-[11px] font-bold tracking-widest uppercase mb-4" style={{ color: style.primaryColor, opacity: 0.8 }}>
        BOSS VIDEO
      </div>
      <h1 className="text-4xl md:text-5xl font-extrabold leading-tight tracking-tight max-w-xl"
        style={{
          color: '#ffffff',
          opacity: active ? 1 : 0,
          transform: active ? 'translateY(0)' : 'translateY(20px)',
          transition: 'all 0.7s cubic-bezier(0.23,1,0.32,1) 0.1s',
          textShadow: '0 2px 20px rgba(0,0,0,0.4)',
        }}>
        {scene.content.heading}
      </h1>
      {scene.content.subheading && (
        <p className="text-base mt-4 max-w-md"
          style={{
            color: 'rgba(255,255,255,0.6)',
            opacity: active ? 1 : 0,
            transform: active ? 'translateY(0)' : 'translateY(10px)',
            transition: 'all 0.6s cubic-bezier(0.23,1,0.32,1) 0.25s',
          }}>
          {scene.content.subheading}
        </p>
      )}
    </div>
  );
}

function StatCardScene({ scene, style, active }: { scene: VideoScene; style: VideoStyle; active: boolean }) {
  const [counted, setCounted] = useState(false);
  useEffect(() => { if (active) { const t = setTimeout(() => setCounted(true), 200); return () => clearTimeout(t); } else { setCounted(false); } }, [active]);
  const stats = scene.content.stats ?? [];
  const cols = stats.length <= 2 ? stats.length : 2;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-8"
      style={{ background: scene.content.background ?? '#0d0d1f', opacity: active ? 1 : 0, transition: 'opacity 0.5s ease' }}>
      {scene.content.heading && (
        <div className="text-xs font-bold tracking-widest uppercase mb-6"
          style={{ color: style.primaryColor, opacity: active ? 0.8 : 0, transition: 'opacity 0.4s ease 0.1s' }}>
          {scene.content.heading}
        </div>
      )}
      <div className="grid gap-4 w-full max-w-lg" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {stats.map((s, i) => (
          <div key={i} className="rounded-2xl p-6 text-center"
            style={{
              background: `${style.primaryColor}18`,
              border: `1px solid ${style.primaryColor}35`,
              opacity: active ? 1 : 0,
              transform: active ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.95)',
              transition: `all 0.5s cubic-bezier(0.23,1,0.32,1) ${i * 0.12}s`,
            }}>
            {s.icon && <div className="text-2xl mb-2">{s.icon}</div>}
            <div className="text-3xl md:text-4xl font-extrabold leading-none" style={{ color: style.primaryColor }}>
              {counted ? s.value : '—'}
            </div>
            <div className="text-xs mt-2 font-semibold" style={{ color: 'rgba(255,255,255,0.55)' }}>{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChartScene({ scene, style, active }: { scene: VideoScene; style: VideoStyle; active: boolean }) {
  const pts = scene.content.chartData ?? [];
  const max = Math.max(...pts.map((p) => p.value), 1);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-8"
      style={{ background: scene.content.background ?? '#0d0d1f', opacity: active ? 1 : 0, transition: 'opacity 0.5s ease' }}>
      {scene.content.heading && (
        <div className="text-xs font-bold tracking-widest uppercase mb-6"
          style={{ color: style.primaryColor, opacity: active ? 0.8 : 0, transition: 'opacity 0.4s ease 0.1s' }}>
          {scene.content.heading}
        </div>
      )}
      <div className="flex items-end gap-3 w-full max-w-md" style={{ height: 160 }}>
        {pts.map((p, i) => {
          const barH = Math.round((p.value / max) * 140);
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
              <div className="text-[10px] font-bold" style={{ color: style.primaryColor }}>{p.value}</div>
              <div className="w-full rounded-t-lg"
                style={{
                  background: `linear-gradient(180deg, ${style.primaryColor}, ${style.primaryColor}88)`,
                  height: active ? barH : 0,
                  transition: `height 0.7s cubic-bezier(0.23,1,0.32,1) ${i * 0.1 + 0.1}s`,
                }} />
              <div className="text-[9px] font-medium" style={{ color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap' }}>{p.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TextRevealScene({ scene, style, active }: { scene: VideoScene; style: VideoStyle; active: boolean }) {
  const bullets = scene.content.bulletPoints ?? [];
  return (
    <div className="absolute inset-0 flex flex-col items-start justify-center p-10"
      style={{ background: scene.content.background ?? '#0d0d1f', opacity: active ? 1 : 0, transition: 'opacity 0.5s ease' }}>
      {scene.content.heading && (
        <div className="text-xs font-bold tracking-widest uppercase mb-6" style={{ color: style.primaryColor }}>
          {scene.content.heading}
        </div>
      )}
      <ul className="space-y-4 w-full max-w-lg">
        {bullets.map((b, i) => (
          <li key={i} className="flex items-start gap-3"
            style={{
              opacity: active ? 1 : 0,
              transform: active ? 'translateX(0)' : 'translateX(-20px)',
              transition: `all 0.45s cubic-bezier(0.23,1,0.32,1) ${i * 0.18 + 0.1}s`,
            }}>
            <span className="text-xl leading-snug flex-shrink-0" style={{ color: style.primaryColor }}>›</span>
            <span className="text-base font-medium leading-relaxed" style={{ color: 'rgba(255,255,255,0.88)' }}>{b}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ComparisonScene({ scene, style, active }: { scene: VideoScene; style: VideoStyle; active: boolean }) {
  const [left, right] = (scene.content.stats ?? []).slice(0, 2);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-8"
      style={{ background: scene.content.background ?? '#0d0d1f', opacity: active ? 1 : 0, transition: 'opacity 0.5s ease' }}>
      {scene.content.heading && (
        <div className="text-xs font-bold tracking-widest uppercase mb-6" style={{ color: style.primaryColor }}>
          {scene.content.heading}
        </div>
      )}
      <div className="grid grid-cols-[1fr_auto_1fr] gap-4 w-full max-w-lg items-center">
        <div className="rounded-2xl p-6 text-center"
          style={{
            background: `${style.primaryColor}22`,
            border: `2px solid ${style.primaryColor}55`,
            opacity: active ? 1 : 0,
            transform: active ? 'translateX(0)' : 'translateX(-32px)',
            transition: 'all 0.55s cubic-bezier(0.23,1,0.32,1) 0.1s',
          }}>
          {left?.icon && <div className="text-3xl mb-2">{left.icon}</div>}
          <div className="text-base font-bold mb-1" style={{ color: '#fff' }}>{left?.label}</div>
          <div className="text-sm font-semibold" style={{ color: style.primaryColor }}>{left?.value}</div>
        </div>
        <div className="text-2xl font-black" style={{ color: 'rgba(255,255,255,0.2)' }}>vs</div>
        <div className="rounded-2xl p-6 text-center"
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            opacity: active ? 1 : 0,
            transform: active ? 'translateX(0)' : 'translateX(32px)',
            transition: 'all 0.55s cubic-bezier(0.23,1,0.32,1) 0.2s',
          }}>
          {right?.icon && <div className="text-3xl mb-2">{right.icon}</div>}
          <div className="text-base font-bold mb-1" style={{ color: '#fff' }}>{right?.label}</div>
          <div className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>{right?.value}</div>
        </div>
      </div>
    </div>
  );
}

function QuoteScene({ scene, style, active }: { scene: VideoScene; style: VideoStyle; active: boolean }) {
  const q = scene.content.quote;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center"
      style={{ background: scene.content.background ?? '#0d0d1f', opacity: active ? 1 : 0, transition: 'opacity 0.6s ease' }}>
      <div className="text-6xl leading-none mb-4" style={{ color: style.primaryColor, opacity: 0.35 }}>"</div>
      <blockquote className="text-xl md:text-2xl font-medium leading-relaxed max-w-lg italic"
        style={{
          color: 'rgba(255,255,255,0.9)',
          opacity: active ? 1 : 0,
          transform: active ? 'scale(1)' : 'scale(0.96)',
          transition: 'all 0.6s cubic-bezier(0.23,1,0.32,1) 0.1s',
        }}>
        {q?.text}
      </blockquote>
      <div className="text-xs font-bold tracking-widest uppercase mt-6" style={{ color: style.primaryColor }}>
        — {q?.author}
      </div>
    </div>
  );
}

function CtaScene({ scene, style, active }: { scene: VideoScene; style: VideoStyle; active: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-10 text-center"
      style={{
        background: scene.content.background ?? `linear-gradient(135deg, ${style.primaryColor}, ${style.secondaryColor})`,
        opacity: active ? 1 : 0,
        transition: 'opacity 0.6s ease',
      }}>
      <h2 className="text-3xl md:text-4xl font-extrabold leading-tight max-w-md"
        style={{
          color: '#fff',
          opacity: active ? 1 : 0,
          transform: active ? 'translateY(0)' : 'translateY(16px)',
          transition: 'all 0.55s cubic-bezier(0.23,1,0.32,1) 0.1s',
        }}>
        {scene.content.heading ?? 'Ready to go further?'}
      </h2>
      {scene.content.subheading && (
        <p className="text-sm mt-3 mb-8 max-w-sm leading-relaxed"
          style={{
            color: 'rgba(255,255,255,0.75)',
            opacity: active ? 1 : 0,
            transition: 'opacity 0.5s ease 0.25s',
          }}>
          {scene.content.subheading}
        </p>
      )}
      {scene.content.ctaLabel && (
        <a href={scene.content.ctaUrl ?? '#'} target="_blank" rel="noopener"
          className="inline-block font-bold px-7 py-3 rounded-full text-sm"
          style={{
            background: '#ffffff',
            color: style.primaryColor,
            boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
            opacity: active ? 1 : 0,
            transform: active ? 'scale(1)' : 'scale(0.9)',
            transition: 'all 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.35s',
          }}>
          {scene.content.ctaLabel}
        </a>
      )}
    </div>
  );
}

// ── NEW: Image scene with Ken Burns effect ────────────────────
function ImageScene({ scene, style, active }: { scene: VideoScene; style: VideoStyle; active: boolean }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ opacity: active ? 1 : 0, transition: 'opacity 0.7s ease' }}
    >
      {/* Ken Burns background */}
      {scene.mediaUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={scene.mediaUrl}
          alt={scene.content.heading ?? ''}
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            animation: active ? `kenBurns ${scene.duration}s ease-in-out forwards` : 'none',
            transformOrigin: 'center center',
          }}
        />
      )}
      {!scene.mediaUrl && (
        <div
          className="absolute inset-0"
          style={{
            background: scene.content.background ?? `linear-gradient(135deg, ${style.primaryColor}55, ${style.secondaryColor}55)`,
          }}
        />
      )}
      {/* Dark gradient overlay */}
      <div className="absolute inset-0" style={{ background: DARK_GRAD }} />
      {/* Text overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-12 px-8 text-center">
        {scene.content.heading && (
          <h2
            className="text-3xl md:text-4xl font-extrabold leading-tight max-w-xl mb-3"
            style={{
              color: '#fff',
              textShadow: '0 2px 16px rgba(0,0,0,0.6)',
              opacity: active ? 1 : 0,
              transform: active ? 'translateY(0)' : 'translateY(16px)',
              transition: 'all 0.7s cubic-bezier(0.23,1,0.32,1) 0.15s',
            }}
          >
            {scene.content.heading}
          </h2>
        )}
        {scene.content.subheading && (
          <p
            className="text-sm max-w-md leading-relaxed"
            style={{
              color: 'rgba(255,255,255,0.82)',
              textShadow: '0 1px 8px rgba(0,0,0,0.5)',
              opacity: active ? 1 : 0,
              transition: 'opacity 0.6s ease 0.3s',
            }}
          >
            {scene.content.subheading}
          </p>
        )}
      </div>
      {/* Attribution */}
      {scene.mediaAttribution && (
        <div
          className="absolute bottom-1 right-2 text-[8px]"
          style={{ color: 'rgba(255,255,255,0.45)' }}
        >
          Photo: {scene.mediaAttribution} · {scene.mediaSource}
        </div>
      )}
    </div>
  );
}

// ── NEW: Video-clip scene ─────────────────────────────────────
function VideoClipScene({ scene, style, active }: { scene: VideoScene; style: VideoStyle; active: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!videoRef.current) return;
    if (active) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {/* autoplay blocked */});
    } else {
      videoRef.current.pause();
    }
  }, [active]);

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ opacity: active ? 1 : 0, transition: 'opacity 0.7s ease' }}
    >
      {scene.mediaUrl ? (
        <video
          ref={videoRef}
          src={scene.mediaUrl}
          className="absolute inset-0 w-full h-full object-cover"
          loop
          muted
          playsInline
          preload="metadata"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background: scene.content.background ?? `linear-gradient(135deg, ${style.primaryColor}44, ${style.secondaryColor}44)`,
          }}
        />
      )}
      {/* Dark gradient overlay */}
      <div className="absolute inset-0" style={{ background: DARK_GRAD }} />
      {/* Text overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-12 px-8 text-center">
        {scene.content.heading && (
          <h2
            className="text-3xl md:text-4xl font-extrabold leading-tight max-w-xl mb-3"
            style={{
              color: '#fff',
              textShadow: '0 2px 16px rgba(0,0,0,0.6)',
              opacity: active ? 1 : 0,
              transform: active ? 'translateY(0)' : 'translateY(16px)',
              transition: 'all 0.7s cubic-bezier(0.23,1,0.32,1) 0.15s',
            }}
          >
            {scene.content.heading}
          </h2>
        )}
        {scene.content.subheading && (
          <p
            className="text-sm max-w-md leading-relaxed"
            style={{
              color: 'rgba(255,255,255,0.82)',
              textShadow: '0 1px 8px rgba(0,0,0,0.5)',
              opacity: active ? 1 : 0,
              transition: 'opacity 0.6s ease 0.3s',
            }}
          >
            {scene.content.subheading}
          </p>
        )}
      </div>
      {/* Attribution */}
      {scene.mediaAttribution && (
        <div
          className="absolute bottom-1 right-2 text-[8px]"
          style={{ color: 'rgba(255,255,255,0.45)' }}
        >
          Video: {scene.mediaAttribution} · {scene.mediaSource}
        </div>
      )}
    </div>
  );
}

function SceneRenderer({ scene, style, active }: { scene: VideoScene; style: VideoStyle; active: boolean }) {
  switch (scene.type) {
    case 'title': return <TitleScene scene={scene} style={style} active={active} />;
    case 'stat-card': return <StatCardScene scene={scene} style={style} active={active} />;
    case 'chart': return <ChartScene scene={scene} style={style} active={active} />;
    case 'text-reveal': return <TextRevealScene scene={scene} style={style} active={active} />;
    case 'comparison': return <ComparisonScene scene={scene} style={style} active={active} />;
    case 'quote': return <QuoteScene scene={scene} style={style} active={active} />;
    case 'cta': return <CtaScene scene={scene} style={style} active={active} />;
    case 'image': return <ImageScene scene={scene} style={style} active={active} />;
    case 'video-clip': return <VideoClipScene scene={scene} style={style} active={active} />;
    default: return null;
  }
}

// ── Voice Narration Hook ──────────────────────────────────────

function useNarration(composition: VideoComposition, currentScene: number, playing: boolean, enabled: boolean, rate: number, pitch: number, voiceIndex: number) {
  const lastSpokenScene = useRef<number>(-1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    if (!enabled || !playing) {
      window.speechSynthesis.cancel();
      lastSpokenScene.current = -1;
      return;
    }

    if (lastSpokenScene.current === currentScene) return;
    lastSpokenScene.current = currentScene;

    const scene = composition.scenes[currentScene];
    if (!scene) return;

    // Build text to speak for this scene
    let text = '';
    switch (scene.type) {
      case 'title':
        text = `${scene.content.heading ?? ''}. ${scene.content.subheading ?? ''}`;
        break;
      case 'stat-card':
        text = (scene.content.stats ?? []).map((s) => `${s.label}: ${s.value}`).join('. ');
        break;
      case 'chart':
        text = `Here is the data. ${(scene.content.chartData ?? []).map((p) => `${p.label}: ${p.value}`).join(', ')}.`;
        break;
      case 'text-reveal':
        text = (scene.content.bulletPoints ?? []).join('. ');
        break;
      case 'comparison':
        text = `Comparing ${scene.content.stats?.[0]?.label ?? 'option A'} with ${scene.content.stats?.[1]?.label ?? 'option B'}.`;
        break;
      case 'quote':
        text = `"${scene.content.quote?.text ?? ''}". ${scene.content.quote?.author ?? ''}`;
        break;
      case 'cta':
        text = `${scene.content.heading ?? 'Ready?'}. ${scene.content.subheading ?? ''}`;
        break;
      case 'image':
      case 'video-clip':
        text = `${scene.content.heading ?? ''}. ${scene.content.subheading ?? ''}`;
        break;
    }

    if (!text.trim()) return;

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.trim());
    utter.rate = rate;
    utter.pitch = pitch;
    if (voices.length > 0 && voiceIndex < voices.length) {
      utter.voice = voices[voiceIndex];
    }
    window.speechSynthesis.speak(utter);
  }, [currentScene, enabled, playing, composition, rate, pitch, voices, voiceIndex]);

  // Cancel on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return voices;
}

// ── Player Controls ───────────────────────────────────────────

interface VideoPlayerProps {
  composition: VideoComposition;
  autoPlay?: boolean;
}

export default function VideoPlayer({ composition, autoPlay = false }: VideoPlayerProps) {
  const { scenes, style, totalDuration, title } = composition;
  const [currentScene, setCurrentScene] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [globalElapsed, setGlobalElapsed] = useState(0);
  const [finished, setFinished] = useState(false);

  // Narration state
  const [narrateEnabled, setNarrateEnabled] = useState(false);
  const [showVoicePanel, setShowVoicePanel] = useState(false);
  const [narrateRate, setNarrateRate] = useState(1.0);
  const [narratePitch, setNarratePitch] = useState(1.0);
  const [narrateVoiceIndex, setNarrateVoiceIndex] = useState(0);

  const voices = useNarration(composition, currentScene, playing, narrateEnabled, narrateRate, narratePitch, narrateVoiceIndex);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const globalRef = useRef(0);
  const curRef = useRef(0);
  const playingRef = useRef(autoPlay);

  useEffect(() => { injectKBStyles(); }, []);

  const sceneStartTimes = scenes.reduce<number[]>((acc, s, i) => {
    acc.push(i === 0 ? 0 : acc[i - 1] + scenes[i - 1].duration);
    return acc;
  }, []);

  const tick = useCallback((ts: number) => {
    if (!playingRef.current) return;

    if (lastTsRef.current !== null) {
      const delta = (ts - lastTsRef.current) / 1000;
      elapsedRef.current += delta;
      globalRef.current += delta;
      if (globalRef.current > totalDuration) globalRef.current = totalDuration;
    }
    lastTsRef.current = ts;

    const sceneDur = scenes[curRef.current]?.duration ?? 4;
    if (elapsedRef.current >= sceneDur) {
      if (curRef.current < scenes.length - 1) {
        curRef.current++;
        elapsedRef.current = 0;
        setCurrentScene(curRef.current);
      } else {
        playingRef.current = false;
        setPlaying(false);
        setFinished(true);
        return;
      }
    }

    setGlobalElapsed(Math.min(globalRef.current, totalDuration));
    rafRef.current = requestAnimationFrame(tick);
  }, [scenes, totalDuration]);

  useEffect(() => {
    if (playing) {
      lastTsRef.current = null;
      playingRef.current = true;
      rafRef.current = requestAnimationFrame(tick);
    } else {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      playingRef.current = false;
    }
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [playing, tick]);

  function togglePlay() {
    if (finished) {
      curRef.current = 0;
      elapsedRef.current = 0;
      globalRef.current = 0;
      setCurrentScene(0);
      setGlobalElapsed(0);
      setFinished(false);
      lastTsRef.current = null;
      playingRef.current = true;
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  }

  function seekTo(pct: number) {
    const target = pct * totalDuration;
    let acc = 0;
    let idx = 0;
    for (let i = 0; i < scenes.length; i++) {
      if (acc + scenes[i].duration > target) { idx = i; break; }
      acc += scenes[i].duration;
      idx = i;
    }
    curRef.current = idx;
    elapsedRef.current = Math.max(0, target - acc);
    globalRef.current = target;
    setCurrentScene(idx);
    setGlobalElapsed(target);
    setFinished(false);
  }

  function goToScene(idx: number) {
    curRef.current = idx;
    elapsedRef.current = 0;
    globalRef.current = sceneStartTimes[idx];
    setCurrentScene(idx);
    setGlobalElapsed(sceneStartTimes[idx]);
    setFinished(false);
  }

  function fmtTime(s: number) {
    const m = Math.floor(s / 60), sec = Math.floor(s % 60);
    return `${m}:${String(sec).padStart(2, '0')}`;
  }

  const progress = totalDuration > 0 ? (globalElapsed / totalDuration) * 100 : 0;

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* ── Player shell ── */}
      <div className="relative rounded-2xl overflow-hidden"
        style={{
          aspectRatio: '16/9',
          background: '#0d0d1f',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.05)',
        }}>

        {/* Scenes */}
        {scenes.map((scene, i) => (
          <SceneRenderer key={scene.id} scene={scene} style={style} active={i === currentScene} />
        ))}

        {/* Big play overlay when paused and not started */}
        {!playing && globalElapsed === 0 && !finished && (
          <button onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center z-20"
            style={{ background: 'rgba(0,0,0,0.35)' }}>
            <div className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: style.primaryColor, boxShadow: `0 0 0 8px ${style.primaryColor}44` }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="white">
                <path d="M6 4l12 6-12 6z"/>
              </svg>
            </div>
          </button>
        )}

        {/* Controls bar */}
        <div className="absolute bottom-0 left-0 right-0 z-10"
          style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.75))', padding: '32px 16px 12px' }}>

          {/* Progress bar */}
          <div className="mb-2 px-1">
            <div className="h-1 rounded-full cursor-pointer relative"
              style={{ background: 'rgba(255,255,255,0.15)' }}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                seekTo((e.clientX - rect.left) / rect.width);
              }}>
              <div className="h-full rounded-full" style={{ width: `${progress}%`, background: style.primaryColor, transition: 'width 0.1s linear' }} />
              {sceneStartTimes.slice(1).map((t, i) => (
                <div key={i} className="absolute top-1/2 -translate-y-1/2 w-1 h-1 rounded-full"
                  style={{ left: `${(t / totalDuration) * 100}%`, background: 'rgba(255,255,255,0.4)' }} />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Play/pause button */}
            <button onClick={togglePlay}
              className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-transform hover:scale-110 active:scale-95"
              style={{ background: '#ffffff20' }}>
              {finished ? (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="white">
                  <path d="M6 1a5 5 0 1 0 0 10A5 5 0 0 0 6 1zm0 8.5A3.5 3.5 0 1 1 6 2.5a3.5 3.5 0 0 1 0 7z"/>
                  <path d="M7.5 5.5l-3-2v5l3-2z" fill="white"/>
                </svg>
              ) : playing ? (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="white">
                  <rect x="1" y="1" width="3" height="8" rx="1"/>
                  <rect x="6" y="1" width="3" height="8" rx="1"/>
                </svg>
              ) : (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="white">
                  <path d="M2 1l7 4-7 4z"/>
                </svg>
              )}
            </button>

            {/* Scene dots */}
            <div className="flex gap-1 items-center">
              {scenes.map((_, i) => (
                <button key={i} onClick={() => goToScene(i)}
                  className="rounded-full transition-all"
                  style={{
                    width: i === currentScene ? 16 : 4,
                    height: 4,
                    background: i === currentScene ? style.primaryColor : 'rgba(255,255,255,0.3)',
                    transition: 'all 0.25s ease',
                  }} />
              ))}
            </div>

            <span className="text-[10px] font-semibold ml-1" style={{ color: 'rgba(255,255,255,0.55)' }}>
              {currentScene + 1}/{scenes.length}
            </span>

            <div className="flex-1" />

            <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
              {fmtTime(globalElapsed)} / {fmtTime(totalDuration)}
            </span>

            {/* Narrate toggle button */}
            <button
              onClick={() => {
                setNarrateEnabled((v) => !v);
                setShowVoicePanel(false);
              }}
              title={narrateEnabled ? 'Disable narration' : 'Enable voice narration'}
              className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all hover:scale-110 active:scale-95"
              style={{
                background: narrateEnabled ? style.primaryColor : '#ffffff20',
                boxShadow: narrateEnabled ? `0 0 0 2px ${style.primaryColor}88` : 'none',
              }}
            >
              {/* Speaker icon */}
              <svg width="11" height="11" viewBox="0 0 11 11" fill="white">
                {narrateEnabled ? (
                  <path d="M1 3.5h2L6 1v9L3 7.5H1V3.5zm7 1.5a2 2 0 0 1 0 2M9.5 3a3.5 3.5 0 0 1 0 5" stroke="white" strokeWidth="1" fill="none" strokeLinecap="round"/>
                ) : (
                  <>
                    <path d="M1 3.5h2L6 1v9L3 7.5H1V3.5z" />
                    <path d="M8 3.5l2 4M10 3.5l-2 4" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
                  </>
                )}
              </svg>
            </button>

            {/* Voice settings button */}
            <button
              onClick={() => setShowVoicePanel((v) => !v)}
              title="Voice settings"
              className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all hover:scale-110 active:scale-95"
              style={{ background: showVoicePanel ? '#ffffff30' : '#ffffff15' }}
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="white">
                <circle cx="5" cy="5" r="1.5" />
                <path d="M5 1v1.5M5 7.5V9M1 5h1.5M7.5 5H9M2.1 2.1l1.06 1.06M6.84 6.84l1.06 1.06M7.9 2.1L6.84 3.16M3.16 6.84L2.1 7.9" stroke="white" strokeWidth="0.9" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* ── Voice panel (outside player) ── */}
      {showVoicePanel && (
        <div
          className="mt-2 rounded-xl border p-4"
          style={{
            background: '#fff',
            borderColor: `${style.primaryColor}30`,
            boxShadow: `0 4px 20px ${style.primaryColor}18`,
            animation: 'fadeUp 0.2s ease',
          }}
        >
          <div className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: style.primaryColor }}>
            Voice Narration Settings
          </div>
          <div className="space-y-3">
            {/* Voice selector */}
            {voices.length > 0 && (
              <div>
                <label className="text-[10px] text-gray-500 font-semibold block mb-1">Voice</label>
                <select
                  value={narrateVoiceIndex}
                  onChange={(e) => setNarrateVoiceIndex(Number(e.target.value))}
                  className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-[#6B5CE7] bg-white"
                >
                  {voices.map((v, i) => (
                    <option key={i} value={i}>{v.name} ({v.lang})</option>
                  ))}
                </select>
              </div>
            )}
            {voices.length === 0 && (
              <div className="text-[10px] text-gray-400">
                No voices loaded. Play the video with narration enabled to trigger voice loading.
              </div>
            )}
            {/* Rate slider */}
            <div>
              <label className="text-[10px] text-gray-500 font-semibold block mb-1">
                Speed: <span style={{ color: style.primaryColor }}>{narrateRate.toFixed(1)}x</span>
              </label>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={narrateRate}
                onChange={(e) => setNarrateRate(Number(e.target.value))}
                className="w-full"
                style={{ accentColor: style.primaryColor }}
              />
            </div>
            {/* Pitch slider */}
            <div>
              <label className="text-[10px] text-gray-500 font-semibold block mb-1">
                Pitch: <span style={{ color: style.primaryColor }}>{narratePitch.toFixed(1)}</span>
              </label>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={narratePitch}
                onChange={(e) => setNarratePitch(Number(e.target.value))}
                className="w-full"
                style={{ accentColor: style.primaryColor }}
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <div className="text-[9px] text-gray-400">
                Web Speech API · Works in Chrome, Edge, Safari
              </div>
              <button
                onClick={() => {
                  setNarrateEnabled(true);
                  setShowVoicePanel(false);
                }}
                className="text-[10px] px-3 py-1 rounded-lg font-semibold text-white transition-colors"
                style={{ background: style.primaryColor }}
              >
                Start Narrating
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Scene list ── */}
      <div className="mt-3 grid grid-cols-3 md:grid-cols-6 gap-1.5">
        {scenes.map((scene, i) => (
          <button key={scene.id} onClick={() => goToScene(i)}
            className="text-left rounded-xl p-2.5 transition-all text-xs font-semibold border"
            style={{
              background: i === currentScene ? `${style.primaryColor}18` : '#f5f5f5',
              border: `1px solid ${i === currentScene ? style.primaryColor + '44' : 'transparent'}`,
              color: i === currentScene ? style.primaryColor : '#888',
            }}>
            <div className="text-base mb-0.5">{sceneIcon(scene.type)}</div>
            <div className="leading-tight truncate">{scene.type.replace('-', ' ')}</div>
            <div className="opacity-50 font-normal">{scene.duration}s</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function sceneIcon(type: VideoScene['type']): string {
  switch (type) {
    case 'title': return '🎬';
    case 'stat-card': return '📊';
    case 'chart': return '📈';
    case 'text-reveal': return '✍️';
    case 'comparison': return '⚖️';
    case 'quote': return '💬';
    case 'cta': return '🚀';
    case 'image': return '🖼';
    case 'video-clip': return '🎥';
    default: return '▶';
  }
}
