# MetroFoundry

**3-Agent Isometric Voxel Startup War-Room Sandbox — India Tier-1 Metro Edition**

Submit a raw startup, product, or business idea as the CEO and watch three distinct AI executives research the live public web, debate trade-offs in ₹ (INR), vote on readiness, and synthesize a **6-slide executive pitch deck** — all inside an interactive Three.js Minecraft-style isometric war room.

---

## Features

- **3 Independent AI Agents (India Tier-1 Metro Grounded)**
  - **VEX (CMO — Trend & Brand Strategist):** Consumer psychology, viral hooks, creator seeding, WhatsApp/Reels retention loops.
  - **ARJUN (Operations & Strategy Partner — BCG Style):** MECE operating model, fulfillment bottlenecks, compliance (GST/FSSAI), and realistic ₹ unit economics.
  - **ROHAN (Head of Sales & Lead Gen):** Pragmatic Week-1 revenue channels (Blinkit/Zepto/ONDC, gated societies, corporate tech parks, D2C + WhatsApp Business), pricing anchors, and conversion funnels.
- **Interactive Isometric Voxel War Room (`three`)**
  - Locked `OrthographicCamera` isometric diorama with checkered stone/slate slab, glowing **India 8-Metro Map Board**, server rack, strategy table, CEO Command Chair, and articulated voxel characters with procedural pixel-art textures.
  - Live character animations (idle, researching with spinning globe, speaking/debating with spotlight ring, approval checkmarks, revision alerts, and red-light Kill Switch slump) plus 60fps 3D-projected comic speech bubbles.
  - Optional **Web Audio API** retro synth voice blips (muted/unmuted toggle — zero external audio files).
  - Click any voxel agent to filter their messages and research entries; scroll to zoom, hover for subtle parallax, or click **Reset**.
- **Sandboxed Public Web Research**
  - Read-only `web_search` (DuckDuckGo public HTML + `cheerio`) and `scrape_public_page` (`axios` + `cheerio` with `https://r.jina.ai/<url>` clean-markdown fallback, 8-second timeout, ~4,000-character cap).
  - Automatically detects `401`/`403`, captchas, and login/paywall domains, immediately aborting the URL and flagging `Skipped login wall` in the Research Log.
- **Bring Your Own OpenAI-Compatible API Key**
  - **Zero hardcoded API keys or endpoints.** On first launch (or anytime via **API Config**), enter your **API Base URL**, **API Key** (optional for local Ollama), and **Model Name**.
  - Works with OpenAI, OpenRouter, Groq, Gemini OpenAI-compatible endpoints, local Ollama, and any custom `/chat/completions` provider.
  - Built-in **Fetch Models** (`/api/list-models`) and **Test Connection** (`/api/test-connection`) buttons.
  - Credentials live exclusively in browser `localStorage` and are forwarded per-request through the local Express proxy.
- **CEO Kill Switch & Mid-Run Directives**
  - Real `AbortController` cancellation wired across the orchestrator loop, active LLM requests, and active web scrapes — clicking **KILL SWITCH** halts immediately and preserves partial logs.
  - Inject a **CEO Directive** mid-debate to steer the next round without restarting.
- **Demo Mode & 6-Slide Executive Pitch Deck**
  - Preview the voxel office and full simulated workflow immediately with **Demo Mode** (no API key required).
  - Completed runs unlock an interactive **6-slide deck viewer** with fullscreen presentation mode (arrow keys + `Esc`), **Export PDF** (print-optimized 16:9 CSS), **Copy Markdown**, **Download `.md`**, and **Download `.json`**.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, TypeScript, Tailwind CSS |
| 3D Voxel Engine | Three.js (`OrthographicCamera`, procedural pixel-art canvas textures) |
| Audio | Web Audio API (synthesized retro voice blips & SFX) |
| Backend Proxy | Node.js, Express, TypeScript (`tsx` in dev), SSE streaming |
| Public Scraping | `axios`, `cheerio`, DuckDuckGo HTML search, `r.jina.ai` fallback |

---

## Project Structure

```text
├── server/
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts          # Express API routes & SSE stream endpoint (:4000)
│       ├── llm.ts            # OpenAI-compatible client, /models fetcher, URL normalizer
│       ├── scraper.ts        # Sandboxed public web search & page scraper
│       ├── personas.ts       # Anti-fluff system prompts for VEX, ARJUN, ROHAN
│       ├── orchestrator.ts   # 4-phase state machine & AbortController lifecycle
│       ├── demoData.ts       # Simulated India-metro Demo Mode timeline & deck
│       └── types.ts          # Backend TypeScript types
├── src/
│   ├── audio/
│   │   └── synthVoices.ts    # Web Audio API synth chatter blips & SFX
│   ├── components/
│   │   ├── VoxelWarRoom.tsx  # Three.js isometric diorama & 3D->2D speech bubbles
│   │   ├── TopHud.tsx        # Phase stepper, status pills, Kill Switch, SFX, API Config
│   │   ├── RightConsole.tsx  # CEO idea input, metro selector, Debate/Research/Deck tabs
│   │   ├── ApiConfigModal.tsx# BYO API onboarding modal (Fetch Models + Test Connection)
│   │   └── PitchDeckViewer.tsx# Interactive 6-slide viewer + 16:9 print/PDF/MD/JSON export
│   ├── utils/
│   │   ├── storage.ts        # localStorage helpers for API config
│   │   └── exportDeck.ts     # Markdown & JSON download formatters
│   ├── App.tsx               # App state, SSE client, Kill Switch wiring
│   ├── index.css             # Tailwind + voxel styling + 16:9 @media print CSS
│   └── types.ts              # Frontend TypeScript types
├── vite.config.ts            # Proxies /api -> http://localhost:4000
└── package.json              # Scripts to run/build both API and Web
```

---

## Quick Start

### Prerequisites
- **Node.js** 18+ (tested on Node 24)
- **npm** 9+

### Install & Run

```bash
git clone https://github.com/Dev-325/metrofoundry.git
cd metrofoundry
npm install
npm run dev
```

Open **http://localhost:5173/** in your browser (the Express API proxy runs on **http://localhost:4000/**).

### Configure Your AI Engine
1. On first launch, the **Connect Your AI Engine** modal opens automatically.
2. Enter your **API Base URL** (e.g., `https://api.openai.com/v1`, `https://openrouter.ai/api/v1`, `https://api.groq.com/openai/v1`, `https://generativelanguage.googleapis.com/v1beta/openai`, or `http://localhost:11434/v1` for local Ollama).
3. Paste your **API Key** (optional for local Ollama).
4. Click **Fetch Models** (or type the exact model ID supported by your provider).
5. Click **Test Connection**, then **Save & Connect**.

### Build for Production

```bash
npm run typecheck
npm run build
```

This compiles `server/dist/` and `dist/`.

---

## Security & Privacy Notes

- No API keys, tokens, or default provider endpoints are stored in the repository.
- Browser credentials are kept in `localStorage` only and passed per-request to your local Express proxy.
- Public web scraping is strictly read-only `GET`, rejects loopback/private/non-HTTP(S) URLs, enforces an 8-second timeout, and refuses login/paywall portals.
