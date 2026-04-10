# BOSS Video

AI video production studio built into BOSS.ceo. Generates animated data-visualization videos, explainers, pitch decks, and more — entirely in the browser at zero cost, with upgrade paths to full MP4 rendering.

---

## What BOSS Video Does

- **Prompt → Video Preview**: Type any prompt describing your video. The scene generator analyzes it (heuristically or via AI) and produces a structured `VideoComposition`.
- **CSS Animation Player**: A browser-native player renders each scene with smooth transitions — stat counters, growing bar charts, typewriter reveals, comparison cards, and CTAs.
- **Narration Script**: Every composition includes a ready-to-read narration script compatible with Piper TTS or any voice API.
- **Remotion Export**: The composition JSON maps directly to a Remotion project for server-side MP4 rendering.
- **Zero cost path**: No API keys needed. The heuristic generator works entirely offline (deployed serverlessly on Vercel).

---

## How to Use

### 1. Prompt Examples

**Data Explainer:**
> "Make a 60-second explainer about how our SaaS reduces churn by 40%. Include a before/after comparison and key metrics."

**Startup Pitch:**
> "Create a 40-second animated pitch deck. Revenue: $1.2M ARR. Growth: 3x YoY. 400 enterprise customers."

**Education:**
> "Explain how Git rebase works vs merge. Use a comparison card for junior developers."

**Product Launch:**
> "Launch teaser for AquaPulse smart water bottle. 45 seconds, modern, upbeat."

### 2. Scene Types

| Type | Description | Animation |
|------|-------------|-----------|
| `title` | Big headline with gradient background | Fade in + slide up |
| `stat-card` | 2-4 stat boxes with count-up effect | Count up from 0 |
| `chart` | Bar chart with growing bars | Bar grow |
| `text-reveal` | Bullet points appearing sequentially | Slide in from left |
| `comparison` | Side-by-side A vs B cards | Slide in from sides |
| `quote` | Quote block with attribution | Scale in |
| `cta` | Call-to-action with gradient background + button | Scale in with spring |

### 3. Player Controls

- **Play/Pause**: Click the play button or the big overlay
- **Seek**: Click anywhere on the progress bar
- **Jump to scene**: Click any scene dot (bottom of player) or the scene grid below
- **Restart**: After the video ends, the button becomes a restart icon

---

## Architecture

### Zero-Cost Stack

```
Prompt
  └── /api/video/generate       (Next.js API route, Vercel serverless)
        ├── Heuristic generator  (lib/video/scene-generator.ts)
        │     └── Regex + NLP heuristics, no API key required
        └── AI generator (optional, requires logged-in user)
              └── boss-proxy → Anthropic Claude Sonnet
                    └── Returns VideoComposition JSON

VideoComposition JSON
  └── VideoPlayer component      (components/video/VideoPlayer.tsx)
        └── CSS animations only — no canvas, no WebGL, no ffmpeg
              ├── Per-scene React components
              ├── requestAnimationFrame ticker
              └── Smooth cross-fades between scenes

/api/video/preview               (generates standalone HTML player)
  └── Self-contained HTML string with inline CSS + JS
        └── Embeddable in any page, no dependencies
```

### Full Rendering Stack (Cintrico Video Studio)

```
VideoComposition JSON
  └── OpenMontage Remotion Composer  (boss-video-openmontage/)
        ├── Remotion composition builder
        ├── Piper TTS  (free, local, runs on Fly.io)
        ├── FFmpeg compositor (Cloud Run)
        ├── Stock media (Pexels/Pixabay APIs)
        └── AI image/video (FLUX, Kling, Runway, Veo 3)
```

---

## API Reference

### `POST /api/video/generate`

Generate a VideoComposition from a prompt.

**Request:**
```json
{
  "prompt": "string (required)",
  "pipeline": "animated-explainer | cinematic | animation | ...",
  "duration": 60
}
```

**Response:**
```json
{
  "composition": { ... VideoComposition ... },
  "status": "ready",
  "duration": 30,
  "pipeline": "animated-explainer",
  "generatedWith": "heuristic | ai"
}
```

**Auth:** Optional. `Authorization: Bearer <token>` enables AI-backed generation via boss-proxy.

---

### `POST /api/video/preview`

Generate a self-contained HTML player from a composition.

**Request:**
```json
{
  "composition": { ... VideoComposition ... }
}
```

**Response:**
```json
{
  "html": "<!DOCTYPE html>...",
  "totalDuration": 30
}
```

The HTML is a standalone animated player with no external dependencies. Embed in an `<iframe>` or serve directly.

---

## TypeScript Types

```typescript
interface VideoComposition {
  title: string;
  scenes: VideoScene[];
  totalDuration: number;       // seconds
  narrationScript: string;
  style: VideoStyle;
}

interface VideoScene {
  id: string;
  type: 'title' | 'stat-card' | 'chart' | 'text-reveal' | 'comparison' | 'quote' | 'cta';
  duration: number;            // seconds
  content: {
    heading?: string;
    subheading?: string;
    stats?: { label: string; value: string; icon?: string }[];
    chartData?: { label: string; value: number }[];
    quote?: { text: string; author: string };
    bulletPoints?: string[];
    background?: string;       // CSS gradient or hex
    ctaLabel?: string;
    ctaUrl?: string;
  };
  animation: 'fadeIn' | 'slideUp' | 'typewriter' | 'countUp' | 'barGrow' | 'scaleIn';
}

interface VideoStyle {
  primaryColor: string;        // hex
  secondaryColor: string;      // hex
  fontFamily: string;
  theme: 'dark' | 'light' | 'gradient';
}
```

---

## Upgrade Path to Cintrico Video Studio

| Feature | BOSS.ceo (Free) | Cintrico Video Studio |
|---------|-----------------|----------------------|
| CSS animation preview | Yes | Yes |
| MP4 export | No | Yes |
| AI voice narration | No | Piper (free) + ElevenLabs |
| AI-generated images | No | FLUX, DALL-E, Imagen |
| AI video clips | No | Kling, Runway, Veo 3 |
| Custom branding | No | Yes |
| Team collaboration | No | Yes |
| All 11 pipelines | Preview only | Full render |

Visit [cintrico.com](https://cintrico.com) to upgrade.

---

## OpenMontage Attribution

BOSS Video is built on [OpenMontage](https://github.com/cintrico/boss-video-openmontage), licensed under AGPL v3.

OpenMontage provides:
- The Remotion composer for programmatic video composition
- Pipeline definitions for 11 video production workflows
- Integration layer for 13 video generation providers
- Piper TTS integration for zero-cost narration
- FFmpeg compositor for server-side rendering

In accordance with AGPL v3, the OpenMontage source code is available at the repository linked above.

---

*BOSS Video by Cintrico · Powered by OpenMontage (AGPL v3)*
