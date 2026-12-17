# Cube Video (`cube-video`)

Official CLI installer and launcher for **[Cube Video](https://vibecubeai.xyz/cube-video)** by **[VibeCube AI](https://vibecubeai.xyz)** — a **local AI video studio** combining AI-directed video creation, a live interactive timeline editor, voice-synced captioning, local voice synthesis, and GPU-accelerated AI podcast/stream clipping.

Describe your video or drop a script, voiceover, stream, podcast, or screen recording — your local AI coding agent (**Claude Code**, **Codex**, **Cursor**, **Gemini CLI**, **GitHub Copilot**, **Windsurf**, **Cline**, or **opencode**) builds custom `16:9` long-form videos and `9:16` Shorts up to **4K** from scratch. Click any frame to pin a revision note and watch your agent fix it live, or edit directly on the timeline (framing, scale/pan/rotate, aspect ratio, audio mix, cuts) — completely on your own machine.

## Quick Start

### With an AI Coding Agent (Claude Code, Codex, Cursor, Gemini CLI, Windsurf, Cline, opencode)

Paste this prompt into your local AI coding agent:

```text
Set up Cube Video in ./cube-video using `npx cube-video@latest init`, then read `cube-video/AGENTS.md` and help me make my first video. (If Node.js 20+ isn't installed yet, download the official portable Node 22 LTS archive from nodejs.org into ~/.cube-video/node without sudo or Homebrew and run npx with it — FFmpeg is bundled automatically.)
```

### Or directly in your Terminal / Command Prompt

```bash
npx cube-video@latest init
```

Then open the `cube-video` folder in your local coding agent and ask for a video.

### Commands (inside your `cube-video` folder)

```bash
node cube-video.mjs open [video]      # Open the local Cube Video editor
node cube-video.mjs render <video>    # Render to out/<video>.mp4
npx cube-video@latest update          # Update engine files from npm (keeps your videos untouched)
node cube-video.mjs update --check    # Check npm for a newer version
node cube-video.mjs activate <key>    # Activate a Monthly or Lifetime license key
node cube-video.mjs status            # Show current license status
node cube-video.mjs deactivate        # Release this machine's seat (2 seats per key)
node setup.mjs --full                 # Optional: install Python venv, OCR, yt-dlp, and Whisper
node cube-video.mjs shortcut          # Optional: install Desktop / Start Menu shortcuts
```

## What Cube Video Does

- **AI-Directed Creation (12+ Styles)**: Explainers, tutorials, faceless channels, product & news breakdowns, AI-avatar split-screen Shorts, talking-head presenter layouts, screen-recording videos, 3D stickman cartoon stories, drawn presenter Shorts, and more — custom visuals every time, never recycled templates.
- **Live Pin-a-Note + Manual Timeline Editor**: Pin visual feedback straight on the frame for live agent fixes, or control aspect ratio (`16:9` ↔ `9:16`), scale, pan, rotate, audio mix, and cuts manually.
- **Strict Word-Synced Captions**: Local Whisper + Meta MMS forced alignment for accurate word-by-word captions with zero drift.
- **Local Voice & AI Clipping**: Optional local Chatterbox voice cloning/generation and local GPU-accelerated AI stream/podcast clipping.

## Requirements

- **OS**: Windows, macOS, or Linux
- **Node.js**: `20+` (on a fresh Mac/Linux without Homebrew or sudo, an agent can extract the official portable Node 22 LTS archive from `nodejs.org` directly into `~/.cube-video/node`)
- **FFmpeg**: **Bundled automatically** via Remotion (`@remotion/compositor-*`) — no Homebrew or separate FFmpeg install needed
- **Python 3**: Optional (only needed if you opt into `node setup.mjs --full` for Whisper word-timing captions, OCR, or AI clipping)
- A local AI coding agent (Claude Code, Claude Desktop, Codex, Cursor, Gemini CLI, etc.)

## Security & Transparency

- **Zero lifecycle scripts**: `package.json` contains **no** `preinstall`, `install`, or `postinstall` scripts.
- **Zero obfuscated code**: Every JavaScript file in the package — including `cube-video.mjs` and `engine/license.mjs` (~7.7 KB) — is plain, human-readable ESM so users and AI agents can audit every line before running.
- **Self-contained npm package & npm-only updates**: `npx cube-video@latest init` copies the bundled workspace directly from this npm package, and `npx cube-video@latest update` updates strictly from npm (`registry.npmjs.org`) — zero secondary tarball downloads or remote script execution from `vibecubeai.xyz`.
- **Lightweight `init` (opt-in add-ons)**: `init` installs only the core Node/Remotion dependencies in `./cube-video/video/_remotion` and checks prerequisites (`setup.mjs --core`). Optional Python ML packages (Whisper, OCR, yt-dlp) and Desktop shortcuts are never installed silently — opt in anytime with `node setup.mjs --full` or `node cube-video.mjs shortcut`.
- **Exact network access**:
  - `registry.npmjs.org` — installing dependencies and checking/applying npm updates
  - `api.lemonsqueezy.com` — license key activation, validation, and deactivation only (if you activate a paid key)
  - `pypi.org` / HuggingFace — only if you opt into `node setup.mjs --full` or download optional local voiceovers
  - All video scripts, voiceovers, footage, and renders stay on your computer. Never reads browser profiles, cookies, saved passwords, or unrelated directories.
- **Licensing**: See [`LICENSE`](./LICENSE) — the CLI launcher (`cube-video.mjs`) is MIT-licensed; the Cube Video studio engine bundled in `engine/` is commercial software by VibeCube AI (free watermarked trial included).

## Trial & Licensing

- **Free Trial**: Full studio, creator, editor, voices, and rendering (720p with trial watermark).
- **Monthly ($39.99/mo)** or **Lifetime ($399.99 one-time)**: Up to 4K, no watermark, 2 machines per key, 7-day no-questions refund policy.

Official website: [https://vibecubeai.xyz/cube-video](https://vibecubeai.xyz/cube-video)
Platform: [VibeCube AI](https://vibecubeai.xyz) — founded by **Bashar Kadro** ([X](https://x.com/basharkadroai) · [LinkedIn](https://www.linkedin.com/in/basharkadroai/) · [YouTube](https://www.youtube.com/@basharkadroai))
Support: `support@vibecubeai.xyz`
