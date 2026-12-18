<p align="center">
  <img src="./docs/thumbnail.jpg" alt="NeuroRead — Adaptive Cognitive & Dyslexia Reading Lens" width="840" />
</p>

# NeuroRead — Adaptive Cognitive & Dyslexia Reading Lens

> Built for **Ryze Hacks 2026** (Accessible Education • AI in Education • Student Wellbeing & Productivity)

**NeuroRead** is a privacy-first, real-time adaptive reading companion (Web Studio + Chrome Extension) that detects cognitive strain and visual fatigue **100% on-device** using MediaPipe webcam telemetry and reading behavior—then dynamically transforms dense text into dyslexia-friendly, focus-guided, plain-English micro-chunks.

---

## Application Flow & System Architecture

```mermaid
flowchart LR
  subgraph Input["📄 Student Study Inputs (100% Local)"]
    A1["📑 Client-Side PDF / Text\n(pdfjs-dist)"]
    A2["🌐 Live Webpage DOM\n(Wikipedia / arXiv / Blogs)"]
    A3["📷 On-Device Webcam\n(MediaPipe FaceLandmarker)"]
  end

  subgraph Core["🧠 @neuroread/core (Shared TypeScript Engine)"]
    C1["🔤 Bionic & Syllable\nTokenizer"]
    C2["📊 Readability & Offline\nJargon Decoder (<5ms)"]
    C3["⚡ Cognitive Battery\n& Fatigue Scorer"]
    C4["👁️ Visual-Stress\nEmpathy Simulator"]
  end

  subgraph Surfaces["✨ Adaptive Output Surfaces"]
    S1["💻 NeuroRead Web Studio\n(React 19 + Vite 8 + Tailwind v4)"]
    S2["🧩 Chrome MV3 Side Panel\n(WXT + TreeWalker Lens)"]
    S3["🤖 Gemini 3.5 Flash-Lite\n(/api/simplify + Offline Fallback)"]
    S4["🔊 Synchronized Karaoke TTS\n(Word-by-Word Highlight)"]
  end

  A1 --> C1 & C2
  A2 --> S2
  S2 --> C1 & C2
  A3 -->|"EAR · Blinks · Head Drift\n(Zero Video Uploaded)"| C3

  C1 & C2 & C4 --> S1
  C3 -->|"Auto-Adapt Spacing,\nFocus Ruler & 20s Reset"| S1
  C3 -->|"Auto-Adapt Active Tab"| S2
  S1 <--> S3
  S2 <--> S3
  S1 --> S4
  S2 --> S4
```

---

## Why NeuroRead?

Traditional accessibility tools are static—an exhausted student still has to manually tweak fonts page after page. NeuroRead pairs **on-device Computer Vision** with **evidence-based typography** and **hybrid Gemini Flash-Lite AI**:

- **On-Device Cognitive Fatigue Radar (Zero Video Leaves Device):** Uses `@mediapipe/tasks-vision` (`FaceLandmarker` in WebAssembly/WebGL) to track Eye Aspect Ratio (EAR), blink rate, sustained squinting, head posture drift, gaze off-screen time, and scroll re-read loops—computing a live **Cognitive Battery (0–100%)**.
- **Automatic Adaptive Reading UI:** When strain or overload is detected, NeuroRead widens line/letter spacing, activates Bionic fixation anchors, enables the **Line Focus Ruler**, and triggers a **20-20-20 Eye Reset** break timer.
- **Dyslexia & Visual Stress Empathy Simulator:** Lets educators, peers, and judges experience visual crowding, letter transposition, and `b/d/p/q` mirroring—and fix it in 1 click via **Fix with NeuroRead**.
- **Hybrid AI Cognitive Simplifier + Synchronized TTS:** Rewrites dense passages into **Plain English (Grade 6–7)**, **3 Bullet Takeaways**, or an **Analogy** via Gemini Flash-Lite (`@google/genai`) with per-tab caching and an instant deterministic offline fallback, paired with **word-by-word highlighted Read Aloud**.
- **100% Client-Side PDF & Local Jargon Decoder:** Extract text from `.pdf`/`.txt` files locally via `pdfjs-dist` and decode academic jargon offline in `<5ms`.
- **Chrome Manifest V3 Extension (`WXT`):** Download directly from the Web Studio header (**Extension** button -> `.zip`) and load onto **any webpage** (Wikipedia, arXiv, blogs) with non-destructive page restoration.

---

## Monorepo Structure

```
neuroread/
├── apps/
│   ├── web/            # NeuroRead Studio (React 19 + Vite 8 + Tailwind CSS v4 + Vercel /api/simplify)
│   └── extension/      # Chrome Manifest V3 Extension (WXT + Side Panel + Content Script)
├── packages/
│   └── core/           # Shared Cognitive Engine (Bionic, Readability, Fatigue, Simulator, Presets)
├── docs/
│   └── thumbnail.jpg   # Showcase 3:2 cover banner
├── .env.example        # Template for GEMINI_API_KEY
├── LICENSE             # MIT License
└── pnpm-workspace.yaml
```

---

## Quick Start (Local Development)

```bash
# 1. Install dependencies
pnpm install

# 2. Optional: enable Gemini AI simplification (falls back offline if omitted)
cp .env.example .env
# Add your free key from https://aistudio.google.com/apikey to .env

# 3. Run unit tests (Vitest) & typechecks
pnpm test
pnpm typecheck

# 4. Start NeuroRead Web Studio (http://localhost:5173)
pnpm dev

# 5. Build Chrome Extension (.output/chrome-mv3)
pnpm build
```

### Load Chrome Extension Locally (Free, No Chrome Web Store Fee Required)
1. Click the **Extension** button in NeuroRead Studio (or build `apps/extension/.output/chrome-mv3` locally).
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the unzipped extension folder (or `apps/extension/.output/chrome-mv3`).
4. Open any article (e.g. Wikipedia) and click the **NeuroRead** icon to open the Side Panel.

---

## Tech Stack

- **Core Engine:** TypeScript 7, Vitest 5
- **Web Studio:** React 19, Vite 8, Tailwind CSS v4, Lucide Icons, `pdfjs-dist`
- **On-Device Computer Vision:** `@mediapipe/tasks-vision` (`FaceLandmarker` WASM/WebGL)
- **AI Simplifier:** `@google/genai` (`gemini-3.5-flash-lite` with `ThinkingLevel.MINIMAL`) + Vercel Serverless Function + Local Glossary Fallback
- **Chrome Extension:** WXT (`0.21+`), Chrome Manifest V3 Side Panel & Content Scripts
- **Audio:** Web Speech Synthesis API with synchronized `onboundary` word tracking

---

## License

MIT — see [LICENSE](LICENSE).
