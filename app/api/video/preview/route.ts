// ─────────────────────────────────────────────────────────────
// BOSS Video · Preview API
// POST /api/video/preview
// Body: { composition: VideoComposition }
// Returns: { html: string } — a self-contained animated HTML player
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import type { VideoComposition, VideoScene } from '@/lib/video/scene-generator';

function sceneToHTML(scene: VideoScene, index: number, style: VideoComposition['style']): string {
  const bg = scene.content.background ?? (style.theme === 'dark' ? '#0d0d1f' : '#ffffff');
  const textColor = style.theme === 'dark' ? '#ffffff' : '#1a1a1a';
  const accentColor = style.primaryColor;

  const baseStyle = `
    position:absolute;inset:0;display:flex;flex-direction:column;
    align-items:center;justify-content:center;padding:40px;
    background:${bg};color:${textColor};font-family:'DM Sans',system-ui,sans-serif;
    opacity:0;transition:opacity 0.5s ease;box-sizing:border-box;
  `;

  let inner = '';

  switch (scene.type) {
    case 'title':
      inner = `
        <div style="text-align:center;max-width:600px">
          <div style="font-size:13px;font-weight:700;letter-spacing:0.12em;color:${accentColor};text-transform:uppercase;margin-bottom:16px;opacity:0.8">
            BOSS VIDEO
          </div>
          <h1 style="font-size:clamp(24px,5vw,48px);font-weight:800;line-height:1.15;margin:0 0 16px;letter-spacing:-0.02em">
            ${escHtml(scene.content.heading ?? '')}
          </h1>
          ${scene.content.subheading ? `<p style="font-size:16px;opacity:0.6;margin:0">${escHtml(scene.content.subheading)}</p>` : ''}
        </div>`;
      break;

    case 'stat-card':
      const stats = scene.content.stats ?? [];
      inner = `
        <div style="width:100%;max-width:640px">
          ${scene.content.heading ? `<h2 style="font-size:14px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${accentColor};margin:0 0 24px;text-align:center">${escHtml(scene.content.heading)}</h2>` : ''}
          <div style="display:grid;grid-template-columns:repeat(${Math.min(stats.length, 2)},1fr);gap:16px">
            ${stats.map((s) => `
              <div style="background:${accentColor}15;border:1px solid ${accentColor}30;border-radius:16px;padding:24px;text-align:center">
                ${s.icon ? `<div style="font-size:24px;margin-bottom:8px">${s.icon}</div>` : ''}
                <div class="count-up" data-value="${escHtml(s.value)}" style="font-size:clamp(28px,5vw,40px);font-weight:800;color:${accentColor};line-height:1">
                  ${escHtml(s.value)}
                </div>
                <div style="font-size:12px;opacity:0.6;margin-top:8px;font-weight:500">${escHtml(s.label)}</div>
              </div>`).join('')}
          </div>
        </div>`;
      break;

    case 'chart':
      const pts = scene.content.chartData ?? [];
      const max = Math.max(...pts.map((p) => p.value), 1);
      inner = `
        <div style="width:100%;max-width:600px">
          ${scene.content.heading ? `<h2 style="font-size:14px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${accentColor};margin:0 0 24px;text-align:center">${escHtml(scene.content.heading)}</h2>` : ''}
          <div style="display:flex;align-items:flex-end;gap:12px;height:160px;padding:0 8px">
            ${pts.map((p) => `
              <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px">
                <div style="font-size:10px;font-weight:700;color:${accentColor}">${p.value}</div>
                <div class="bar-grow" style="width:100%;border-radius:6px 6px 0 0;background:linear-gradient(180deg,${accentColor},${accentColor}88);
                  --bar-h:${Math.round((p.value / max) * 140)}px;height:0;transition:height 0.8s cubic-bezier(0.23,1,0.32,1)">
                </div>
                <div style="font-size:10px;opacity:0.6;white-space:nowrap">${escHtml(p.label)}</div>
              </div>`).join('')}
          </div>
        </div>`;
      break;

    case 'text-reveal':
      const bullets = scene.content.bulletPoints ?? [];
      inner = `
        <div style="width:100%;max-width:560px">
          ${scene.content.heading ? `<h2 style="font-size:14px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${accentColor};margin:0 0 24px">${escHtml(scene.content.heading)}</h2>` : ''}
          <ul style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:12px">
            ${bullets.map((b, i) => `
              <li class="reveal-item" style="display:flex;align-items:flex-start;gap:12px;opacity:0;transform:translateX(-16px);transition:opacity 0.4s ease ${i * 0.2}s,transform 0.4s ease ${i * 0.2}s">
                <span style="color:${accentColor};font-size:18px;line-height:1.4;flex-shrink:0">›</span>
                <span style="font-size:16px;line-height:1.5;font-weight:500">${escHtml(b)}</span>
              </li>`).join('')}
          </ul>
        </div>`;
      break;

    case 'comparison':
      const [left, right] = (scene.content.stats ?? []).slice(0, 2);
      inner = `
        <div style="width:100%;max-width:640px">
          ${scene.content.heading ? `<h2 style="font-size:14px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${accentColor};margin:0 0 24px;text-align:center">${escHtml(scene.content.heading)}</h2>` : ''}
          <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:16px;align-items:center">
            <div style="background:${accentColor}20;border:2px solid ${accentColor}40;border-radius:16px;padding:28px;text-align:center">
              ${left?.icon ? `<div style="font-size:28px;margin-bottom:8px">${left.icon}</div>` : ''}
              <div style="font-size:18px;font-weight:700;margin-bottom:8px">${escHtml(left?.label ?? 'Option A')}</div>
              <div style="font-size:14px;color:${accentColor};font-weight:600">${escHtml(left?.value ?? '')}</div>
            </div>
            <div style="font-size:24px;font-weight:800;opacity:0.3">vs</div>
            <div style="background:#ffffff10;border:1px solid #ffffff20;border-radius:16px;padding:28px;text-align:center">
              ${right?.icon ? `<div style="font-size:28px;margin-bottom:8px">${right.icon}</div>` : ''}
              <div style="font-size:18px;font-weight:700;margin-bottom:8px">${escHtml(right?.label ?? 'Option B')}</div>
              <div style="font-size:14px;opacity:0.6;font-weight:600">${escHtml(right?.value ?? '')}</div>
            </div>
          </div>
        </div>`;
      break;

    case 'quote':
      const q = scene.content.quote;
      inner = `
        <div style="width:100%;max-width:560px;text-align:center">
          <div style="font-size:56px;color:${accentColor};line-height:0.6;margin-bottom:16px;opacity:0.4">"</div>
          <blockquote style="font-size:clamp(16px,3vw,24px);font-weight:500;line-height:1.5;margin:0 0 24px;font-style:italic">
            ${escHtml(q?.text ?? '')}
          </blockquote>
          <div style="font-size:13px;font-weight:700;color:${accentColor};text-transform:uppercase;letter-spacing:0.1em">
            — ${escHtml(q?.author ?? '')}
          </div>
        </div>`;
      break;

    case 'cta':
      inner = `
        <div style="text-align:center;max-width:500px">
          <h2 style="font-size:clamp(22px,4vw,38px);font-weight:800;margin:0 0 12px;line-height:1.2">
            ${escHtml(scene.content.heading ?? 'Ready to go further?')}
          </h2>
          ${scene.content.subheading ? `<p style="font-size:14px;opacity:0.75;margin:0 0 28px;line-height:1.6">${escHtml(scene.content.subheading)}</p>` : ''}
          ${scene.content.ctaLabel ? `
            <a href="${escHtml(scene.content.ctaUrl ?? '#')}" target="_blank"
               style="display:inline-block;background:#ffffff;color:${accentColor};font-weight:700;
                      padding:12px 28px;border-radius:100px;font-size:14px;text-decoration:none;
                      box-shadow:0 4px 20px rgba(0,0,0,0.15)">
              ${escHtml(scene.content.ctaLabel)}
            </a>` : ''}
        </div>`;
      break;
  }

  return `<div class="scene" id="scene-${index}" data-duration="${scene.duration}" style="${baseStyle}">${inner}</div>`;
}

function escHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPlayerHTML(composition: VideoComposition): string {
  const { scenes, style, title, totalDuration } = composition;
  const scenesHTML = scenes.map((s, i) => sceneToHTML(s, i, style)).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escHtml(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#000;display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:'DM Sans',system-ui,sans-serif}
#player{position:relative;width:100%;max-width:720px;aspect-ratio:16/9;background:#0d0d1f;border-radius:16px;overflow:hidden;box-shadow:0 32px 64px rgba(0,0,0,0.5)}
.scene{will-change:opacity}
.scene.active{opacity:1!important}
.scene.active .reveal-item{opacity:1!important;transform:translateX(0)!important}
.scene.active .bar-grow{height:var(--bar-h)!important}
#controls{position:absolute;bottom:0;left:0;right:0;padding:12px 16px;background:linear-gradient(transparent,rgba(0,0,0,0.8));display:flex;align-items:center;gap:10px;z-index:10}
#play-btn{width:32px;height:32px;border:none;border-radius:50%;background:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:12px;transition:transform 0.1s}
#play-btn:hover{transform:scale(1.1)}
#progress-wrap{flex:1;height:4px;background:rgba(255,255,255,0.2);border-radius:2px;cursor:pointer;position:relative}
#progress-bar{height:100%;border-radius:2px;background:${style.primaryColor};width:0%;transition:width 0.1s linear}
#scene-counter{font-size:11px;color:rgba(255,255,255,0.6);font-weight:600;white-space:nowrap}
#time-display{font-size:11px;color:rgba(255,255,255,0.5);font-weight:500;white-space:nowrap}
.scene-dots{display:flex;gap:4px;align-items:center}
.dot{width:4px;height:4px;border-radius:50%;background:rgba(255,255,255,0.3);transition:all 0.2s}
.dot.active{width:16px;border-radius:2px;background:${style.primaryColor}}
@keyframes pulseBtn{0%,100%{box-shadow:0 0 0 0 ${style.primaryColor}66}50%{box-shadow:0 0 0 6px ${style.primaryColor}00}}
#player.cta-active #play-btn{animation:pulseBtn 2s infinite}
</style>
</head>
<body>
<div id="player">
  ${scenesHTML}
  <div id="controls">
    <button id="play-btn" aria-label="Play/Pause">▶</button>
    <div id="progress-wrap" id="pw">
      <div id="progress-bar"></div>
    </div>
    <div class="scene-dots" id="dots">
      ${scenes.map((_, i) => `<div class="dot${i === 0 ? ' active' : ''}" id="dot-${i}"></div>`).join('')}
    </div>
    <span id="scene-counter">1/${scenes.length}</span>
    <span id="time-display">0:00</span>
  </div>
</div>
<script>
const SCENES = ${JSON.stringify(scenes.map((s, i) => ({ id: i, duration: s.duration, type: s.type })))};
const TOTAL = ${totalDuration};
let cur = 0, elapsed = 0, playing = false, raf = null, lastTs = null;

const allSceneEls = document.querySelectorAll('.scene');
const playBtn = document.getElementById('play-btn');
const progressBar = document.getElementById('progress-bar');
const progressWrap = document.getElementById('progress-wrap');
const counter = document.getElementById('scene-counter');
const timeDisplay = document.getElementById('time-display');
const player = document.getElementById('player');

function showScene(idx) {
  allSceneEls.forEach((el, i) => {
    el.classList.toggle('active', i === idx);
  });
  document.querySelectorAll('.dot').forEach((d, i) => d.classList.toggle('active', i === idx));
  counter.textContent = (idx + 1) + '/' + SCENES.length;
  if (SCENES[idx]?.type === 'cta') player.classList.add('cta-active');
  else player.classList.remove('cta-active');
}

function fmt(s) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return m + ':' + String(sec).padStart(2, '0');
}

function tick(ts) {
  if (!playing) return;
  if (lastTs !== null) elapsed += (ts - lastTs) / 1000;
  lastTs = ts;

  // Advance scenes
  let sceneDur = SCENES[cur]?.duration ?? 4;
  let sceneElapsed = elapsed;
  let sceneStart = 0;
  let globalElapsed = 0;
  for (let i = 0; i < cur; i++) globalElapsed += SCENES[i]?.duration ?? 4;
  const totalElapsed = globalElapsed + elapsed;

  if (elapsed >= sceneDur) {
    if (cur < SCENES.length - 1) {
      cur++;
      elapsed = 0;
      showScene(cur);
    } else {
      playing = false;
      playBtn.textContent = '↺';
      elapsed = 0;
      return;
    }
  }

  const globalTotal = totalElapsed > TOTAL ? TOTAL : totalElapsed;
  progressBar.style.width = (globalTotal / TOTAL * 100).toFixed(1) + '%';
  timeDisplay.textContent = fmt(globalTotal);

  raf = requestAnimationFrame(tick);
}

function togglePlay() {
  if (playBtn.textContent === '↺') {
    cur = 0; elapsed = 0; lastTs = null;
    showScene(0);
    playing = true;
    playBtn.textContent = '⏸';
    raf = requestAnimationFrame(tick);
    return;
  }
  playing = !playing;
  playBtn.textContent = playing ? '⏸' : '▶';
  if (playing) {
    lastTs = null;
    raf = requestAnimationFrame(tick);
  } else {
    cancelAnimationFrame(raf);
  }
}

playBtn.addEventListener('click', togglePlay);

progressWrap.addEventListener('click', (e) => {
  const rect = progressWrap.getBoundingClientRect();
  const pct = (e.clientX - rect.left) / rect.width;
  const target = pct * TOTAL;
  let accum = 0, sceneIdx = 0;
  for (let i = 0; i < SCENES.length; i++) {
    if (accum + SCENES[i].duration > target) { sceneIdx = i; break; }
    accum += SCENES[i].duration;
  }
  cur = sceneIdx;
  elapsed = target - accum;
  if (elapsed < 0) elapsed = 0;
  showScene(cur);
  progressBar.style.width = (pct * 100).toFixed(1) + '%';
  timeDisplay.textContent = fmt(target);
  lastTs = null;
});

// Init
showScene(0);
</script>
</body>
</html>`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { composition } = body as { composition?: VideoComposition };

    if (!composition || !Array.isArray(composition.scenes)) {
      return NextResponse.json({ error: 'composition is required' }, { status: 400 });
    }

    const html = buildPlayerHTML(composition);

    return NextResponse.json({ html, totalDuration: composition.totalDuration });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'Preview generation failed', detail: message }, { status: 500 });
  }
}
