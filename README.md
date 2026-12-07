# Cube Video (`cube-video`)

Official CLI installer and launcher for **[Cube Video](https://vibecubeai.xyz/cube-video)** by **[VibeCube AI](https://vibecubeai.xyz)** — a 100% local AI motion-graphics video creator and live timeline editor built on Remotion.

Your local AI coding agent (**Claude Code**, **Codex**, **Cursor**, **Gemini CLI**, **GitHub Copilot**, **Windsurf**, **Cline**, or **opencode**) writes complete `16:9` long-form videos and `9:16` Shorts from a script, voiceover, or recording. Review frames live, pin revision notes directly on the video, or edit manually on the timeline — completely on your own computer.

## Quick Start

Run in your **Terminal** or **Command Prompt** (or inside a local coding agent — not in cloud chat web apps):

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

## Requirements

- **OS**: Windows, macOS, or Linux
- **Node.js**: `20+`
- **FFmpeg** & **Python 3** (the installer runs `setup.mjs` and prints the exact command for anything missing)
- A local AI coding agent (Claude Code, Codex, Cursor, Gemini CLI, etc.)

## Security & Transparency

- **Zero lifecycle scripts**: This package has **no** `preinstall`, `install`, or `postinstall` scripts in `package.json`.
- **Plain, un-obfuscated source**: `cube-video.mjs` is ~250 lines of readable Node.js ESM using built-in Node modules only.
- **Inspectable before running**: Read the full CLI source right here on GitHub ([`cube-video.mjs`](https://github.com/basharkadroai/cube-video/blob/main/cube-video.mjs)), on npm, or directly at [https://vibecubeai.xyz/dl/cube-video.mjs](https://vibecubeai.xyz/dl/cube-video.mjs).
- **What `init` does**: Creates `./cube-video`, downloads the official engine archive from `https://vibecubeai.xyz/api/cube-video/download`, extracts it with system `tar`, and runs `npm install` inside `cube-video/video/_remotion`.
- **100% local execution**: Never reads browser profiles, cookies, saved passwords, or unrelated directories. Your scripts, voiceovers, and renders stay on your machine.

## Trial & Licensing

- **Free Trial**: Full creator, editor, voices, and rendering (720p with trial watermark).
- **Monthly ($39.99/mo)** or **Lifetime ($399.99 one-time)**: Up to 4K, no watermark, 2 machines per key, 7-day refund policy.

Official website: [https://vibecubeai.xyz/cube-video](https://vibecubeai.xyz/cube-video)
Platform: [VibeCube AI](https://vibecubeai.xyz) — founded by [Bashar Kadro](https://x.com/basharkadroai)
Support: `support@vibecubeai.xyz`
