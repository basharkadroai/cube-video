# Cube Video (`cube-video`)

Official CLI installer and launcher for **[Cube Video](https://vibecubeai.xyz/cube-video)** by **[VibeCube AI](https://vibecubeai.xyz)** — an all-in-one **100% local AI video studio** combining AI-directed video creation, a live interactive timeline editor, voice-synced captioning, local voice synthesis, and GPU-accelerated AI podcast/stream clipping.

Describe your video or drop a script, voiceover, stream, podcast, or screen recording — your local AI coding agent (**Claude Code**, **Codex**, **Cursor**, **Gemini CLI**, **GitHub Copilot**, **Windsurf**, **Cline**, or **opencode**) builds custom `16:9` long-form videos and `9:16` Shorts up to **4K** from scratch. Click any frame to pin a revision note and watch your agent fix it live, or edit directly on the timeline (framing, scale/pan/rotate, aspect ratio, audio mix, cuts) — completely on your own machine.

## Quick Start

Run in your **Terminal** or **Command Prompt** (or inside a local coding agent — not in cloud web chat apps):

```bash
npx cube-video init
```

Then open the `cube-video` folder in your local coding agent and ask for a video.

### Commands (inside your `cube-video` folder)

```bash
node cube-video.mjs open <video>      # Open the local Cube Video editor
node cube-video.mjs render <video>    # Render to out/<video>.mp4
node cube-video.mjs update            # Update engine files (keeps your videos untouched)
node cube-video.mjs update --check    # Check if a newer version is available
node cube-video.mjs activate <key>    # Activate a Monthly or Lifetime license key
node cube-video.mjs status            # Show current license status
node cube-video.mjs deactivate        # Release this machine's seat (2 seats per key)
```

## What Cube Video Does

- **AI-Directed Creation (12+ Styles)**: Explainers, tutorials, faceless channels, product & news breakdowns, AI-avatar split-screen Shorts, talking-head presenter layouts, screen-recording videos, 3D stickman cartoon stories, drawn presenter Shorts, and more — custom visuals every time, never recycled templates.
- **Live Pin-a-Note + Manual Timeline Editor**: Pin visual feedback straight on the frame for live agent fixes, or control aspect ratio (`16:9` ↔ `9:16`), scale, pan, rotate, audio mix, and cuts manually.
- **Strict Word-Synced Captions**: Local Whisper + Meta MMS forced alignment for accurate word-by-word captions with zero drift.
- **Local Voice & AI Clipping**: Optional local Chatterbox voice cloning/generation and local GPU-accelerated AI stream/podcast clipping.

## Requirements

- **OS**: Windows, macOS, or Linux
- **Node.js**: `20+`
- **FFmpeg** & **Python 3** (the installer runs `setup.mjs` and prints the exact command for anything missing)
- A local AI coding agent (Claude Code, Codex, Cursor, Gemini CLI, etc.)

## Security & Transparency

- **Zero lifecycle scripts**: This package has **no** `preinstall`, `install`, or `postinstall` scripts in `package.json`.
- **Plain, un-obfuscated source**: `cube-video.mjs` is ~250 lines of readable Node.js ESM using built-in Node modules only.
- **Inspectable before running**: Read the full CLI source right here on GitHub ([`cube-video.mjs`](https://github.com/basharkadroai/cube-video/blob/main/cube-video.mjs)), on npm ([`basharkadroai`](https://www.npmjs.com/~basharkadroai)), or directly at [https://vibecubeai.xyz/dl/cube-video.mjs](https://vibecubeai.xyz/dl/cube-video.mjs).
- **SHA-256 archive verification**: Before extracting a single file, `cube-video.mjs` verifies the downloaded archive's SHA-256 hash against the published checksum at `https://vibecubeai.xyz/api/cube-video/version` and aborts immediately on any mismatch.
- **What `init` does**: Creates `./cube-video`, downloads the official engine archive from `https://vibecubeai.xyz/api/cube-video/download`, verifies its SHA-256 checksum, extracts it with system `tar`, and runs `npm install` inside `cube-video/video/_remotion`.
- **100% local execution**: Never reads browser profiles, cookies, saved passwords, or unrelated directories. Your scripts, voiceovers, footage, and renders stay on your machine.
- **Licensing**: This CLI launcher is MIT-licensed ([`LICENSE`](./LICENSE)); the Cube Video studio engine downloaded at runtime is commercial software by VibeCube AI (free trial included).

## Trial & Licensing

- **Free Trial**: Full studio, creator, editor, voices, and rendering (720p with trial watermark).
- **Monthly ($39.99/mo)** or **Lifetime ($399.99 one-time)**: Up to 4K, no watermark, 2 machines per key, 7-day no-questions refund policy.

Official website: [https://vibecubeai.xyz/cube-video](https://vibecubeai.xyz/cube-video)
Platform: [VibeCube AI](https://vibecubeai.xyz) — founded by **Bashar Kadro** ([X](https://x.com/basharkadroai) · [LinkedIn](https://www.linkedin.com/in/basharkadroai/) · [YouTube](https://www.youtube.com/@basharkadroai))
Support: `support@vibecubeai.xyz`
