# NeuroRead — Adaptive Cognitive & Dyslexia Reading Lens

> Built for **Ryze Hacks 2026** (Accessible Education • AI in Education • Student Wellbeing)

NeuroRead is a privacy-first, real-time adaptive reading companion that detects cognitive fatigue and reading friction on-device (via MediaPipe webcam telemetry + reading rhythm) and dynamically transforms dense text into dyslexia-friendly, focus-guided, plain-English micro-chunks.

## Monorepo Architecture

```
neuroread/
├── apps/
│   ├── web/         # NeuroRead Studio (React 19 + Vite + Tailwind v4)
│   └── extension/   # Chrome Manifest V3 Extension (WXT + Side Panel)
├── packages/
│   └── core/        # Shared Cognitive Engine, Bionic Formatter, Fatigue Scorer
├── .env.example     # Safe template for API keys
├── .gitignore       # Industry-standard git ignore rules
└── pnpm-workspace.yaml
```

## Quick Start

```bash
pnpm install
pnpm test        # Run cognitive engine unit tests
pnpm dev         # Start NeuroRead Web Studio
```
