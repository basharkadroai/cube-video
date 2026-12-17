#!/usr/bin/env node
/*
  cube-video — install and run Cube Video, the local AI video studio, on your own machine.

    npx cube-video@latest init [folder]   scaffold Cube Video into a folder (default ./cube-video)
    npx cube-video@latest update          update an existing Cube Video folder from npm (keeps your videos)
    node cube-video.mjs activate <key>    activate your license key (monthly or lifetime) on this machine
    node cube-video.mjs status            show the license status
    node cube-video.mjs deactivate        free this machine's seat (to move the key to another machine)
    node cube-video.mjs open [video]      open the local Cube Video editor
    node cube-video.mjs render <video>    render a video to out/<video>.mp4
    node cube-video.mjs update            update engine files from npm (your videos and renders stay untouched)
    node cube-video.mjs update --check    check npm for a newer version

  Network access:
    - npm registry (registry.npmjs.org): install/update packages and check latest version
    - Lemon Squeezy (api.lemonsqueezy.com): license key activation/validation only
  All scripts, footage, voiceovers, and renders stay on your machine.
*/
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/* the installer's own version — build.mjs checks it against cli/package.json and writes it into the engine's engine.json */
const VERSION = '1.10.1';
const PKG_NAME = 'cube-video';
/* self-contained engine bundled inside the npm package (never downloads a secondary remote tarball) */
const HERE_CLI = dirname(fileURLToPath(import.meta.url));
const BUNDLED_ENGINE = join(HERE_CLI, 'engine');
/* public npm registry metadata endpoint (overridable for local tests only) */
const REGISTRY_LATEST = process.env.CUBE_VIDEO_REGISTRY || `https://registry.npmjs.org/${PKG_NAME}/latest`;
const BUY = 'https://vibecubeai.xyz/cube-video';
const [cmd, ...args] = process.argv.slice(2);
const WIN = process.platform === 'win32';
/* no shell except for npm/npx .cmd shims on Windows, where arguments are fixed tokens and folder goes in as cwd */
const run = (bin, a, cwd) => spawnSync(bin, a, { cwd, stdio: 'inherit' }).status === 0;
const npm = (a, cwd) => spawnSync('npm', a, { cwd, stdio: 'inherit', shell: WIN }).status === 0;
const npx = (a, cwd) => spawnSync('npx', a, { cwd, stdio: 'inherit', shell: WIN }).status === 0;
const say = (s) => console.log(s);
const fail = (s) => { console.error(`\x1b[31m✗\x1b[0m ${s}`); process.exit(1); };
/* the folder a video command runs in: here, or the cube-video folder below */
const home = () => [process.cwd(), join(process.cwd(), 'cube-video')].find((d) => existsSync(join(d, 'video', '_remotion', 'make.mjs')));
/* the license lives in the installed folder (plain readable license.mjs), never in this launcher */
const lic = async () => { const h = home(); if (!h || !existsSync(join(h, 'license.mjs'))) fail('run this inside your Cube Video folder (the one init made)'); return import(pathToFileURL(join(h, 'license.mjs')).href); };

/* latest published version on npm: { version, notes } */
async function latest() {
  if (existsSync(REGISTRY_LATEST)) return JSON.parse(readFileSync(REGISTRY_LATEST, 'utf8'));
  const r = await fetch(REGISTRY_LATEST, { headers: { Accept: 'application/json' }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`npm version check failed (${r.status}) — try again in a minute`);
  const data = await r.json();
  return { version: data.version, notes: Array.isArray(data.notes) ? data.notes : [] };
}
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
const readJson = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
/* the installed version: engine.json (1.1.0 on); an older folder has none */
const installed = (h) => readJson(join(h, 'engine.json'))?.version ?? '1.0.0';

/*
  update — the newest engine into this folder, keeping everything that is the user's.
  What ships is listed in the package's engine.json (every file and its hash). For each shipped file:
  - not here yet → added;
  - here and unchanged since the last install (its hash is the old engine.json's) → replaced;
  - here and changed by the user or their agent → replaced too (an old engine file next to new ones breaks the
    engine), but their copy is kept first in .cube-video-backup/<old version>/, and the list is printed;
  - src/objects.tsx and src/films.tsx are merged: the new file, with the user's own registrations put back in.
  A file the old engine shipped and the new one doesn't is removed only if the user never changed it. Their videos,
  voiceovers, voices, fonts, notes and renders are never shipped files, so they are never touched.
*/
/* the registries: the user registers their videos' kinds in objects.tsx and their films in films.tsx, one import and
   one entry line each; an update keeps those lines */
const REGISTRIES = { 'video/_remotion/src/objects.tsx': 'KINDS', 'video/_remotion/src/films.tsx': 'FILM' };
const regex = (suf) => ({ imp: new RegExp(`^import \\{ (\\w+_${suf}) \\} from '\\./[\\w.-]+';$`), entry: new RegExp(`^\\s*(?:\\.\\.\\.)?(\\w+_${suf}),$`), name: new RegExp(`(\\w+_${suf})`, 'g') });
function mergeRegistry(mine, theirs, suf) {
  const R = regex(suf);
  const has = new Set([...theirs.matchAll(R.name)].map((m) => m[1]));
  const lines = mine.split('\n');
  const imports = lines.filter((l) => R.imp.test(l) && !has.has(l.match(R.imp)[1]));
  const entries = lines.filter((l) => R.entry.test(l) && !has.has(l.match(R.entry)[1]));
  if (!imports.length && !entries.length) return theirs;
  const out = theirs.split('\n');
  /* after the last import of the new file (its registrations', or its own imports when it has none yet) */
  const lastImport = out.reduce((n, l, i) => (R.imp.test(l) ? i : n), out.reduce((n, l, i) => (/^import /.test(l) ? i : n), -1));
  if (imports.length) out.splice(lastImport + 1, 0, ...imports);
  /* after its last entry, or at the top of its list when it has none */
  let at = out.reduce((n, l, i) => (R.entry.test(l) ? i : n), -1);
  if (at < 0) at = out.findIndex((l) => /^export const \w+(: [\w<>[\], ]+)? = [[{]\s*$/.test(l));
  if (entries.length && at >= 0) out.splice(at + 1, 0, ...entries);
  return out.join('\n');
}
/* the file as it would be without the user's registrations (to tell whether they changed anything else in it) */
const bareRegistry = (mine, theirs, suf) => { const R = regex(suf); return mine.split('\n').filter((l) => { const m = l.match(R.imp) ?? l.match(R.entry); return !(m && !theirs.includes(m[1])); }).join('\n'); };
function applyUpdate(h, have, srcDir, cliSourcePath) {
  const next = readJson(join(srcDir, 'engine.json'));
  if (!next?.files) fail('update source has no engine.json — run: npx cube-video@latest update');
  const before = readJson(join(h, 'engine.json'))?.files ?? null;
  /* was this file, as it is now, shipped by Cube Video (so the user never changed it)? A folder from before 1.1 has
     no engine.json: the hashes of those releases' files (engine.json "known") answer instead */
  const shipped = (rel, now) => (before ? before[rel] === now : (next.known?.[rel] ?? []).includes(now));
  const backup = join(h, '.cube-video-backup', have);
  const kept = [], added = [], replaced = [], removed = [];
  const keep = (rel) => { const to = join(backup, rel); mkdirSync(dirname(to), { recursive: true }); copyFileSync(join(h, rel), to); kept.push(rel); };
  const pkgBefore = existsSync(join(h, 'video/_remotion/package.json')) ? sha(join(h, 'video/_remotion/package.json')) : '';
  for (const [rel, hash] of Object.entries(next.files)) {
    const src = rel === 'cube-video.mjs' && cliSourcePath && existsSync(cliSourcePath) ? cliSourcePath : join(srcDir, rel);
    if (!existsSync(src)) continue;
    const here = join(h, rel);
    if (!existsSync(here)) { mkdirSync(dirname(here), { recursive: true }); copyFileSync(src, here); added.push(rel); continue; }
    const now = sha(here);
    if (now === hash) continue;
    if (REGISTRIES[rel]) {
      const mine = readFileSync(here, 'utf8'), theirs = readFileSync(src, 'utf8');
      /* registrations are the user's and come along; anything else they changed in it is backed up */
      if (!shipped(rel, createHash('sha256').update(bareRegistry(mine, theirs, REGISTRIES[rel])).digest('hex'))) keep(rel);
      writeFileSync(here, mergeRegistry(mine, theirs, REGISTRIES[rel])); replaced.push(rel); continue;
    }
    if (!shipped(rel, now)) keep(rel);
    copyFileSync(src, here); replaced.push(rel);
  }
  for (const rel of Object.keys(before ?? next.known ?? {})) {
    if (next.files[rel] || !existsSync(join(h, rel))) continue;
    if (shipped(rel, sha(join(h, rel)))) { rmSync(join(h, rel), { force: true }); removed.push(rel); }
  }
  copyFileSync(join(srcDir, 'engine.json'), join(h, 'engine.json'));
  const pkgAfter = sha(join(h, 'video/_remotion/package.json'));
  if (pkgAfter !== pkgBefore || !existsSync(join(h, 'video/_remotion/node_modules'))) {
    say('installing the engine\'s new packages…');
    if (!npm(['install', '--no-audit', '--no-fund'], join(h, 'video', '_remotion'))) fail('npm install failed — see the messages above, then run: npx cube-video@latest update --force');
  }
  say(`\n\x1b[32m✓\x1b[0m Cube Video is now ${next.version} (${added.length} new files, ${replaced.length} updated${removed.length ? `, ${removed.length} removed` : ''}).`);
  if (next.notes?.length) say(`\n  What's new:\n${next.notes.map((n) => `  • ${n}`).join('\n')}`);
  if (kept.length) say(`\n  These engine files had been changed in this folder; your copies are in .cube-video-backup/${have}/:\n${kept.map((f) => `    ${f}`).join('\n')}\n  Your own videos were not touched. Ask your agent to bring back any change you still want.`);
  say('\n  If Cube Video is open, it restarts on its own; otherwise start it again: node cube-video.mjs open <video>');
}

async function update() {
  const h = home();
  if (!h) fail('run this inside your Cube Video folder (the one init made)');
  const have = installed(h);
  const json = args.includes('--json');
  const force = args.includes('--force');
  const fromIdx = args.indexOf('--from-dir');
  if (fromIdx >= 0) {
    const srcDir = resolve(args[fromIdx + 1] || '');
    if (!existsSync(join(srcDir, 'engine.json'))) fail(`no engine.json found in ${srcDir}`);
    const nextVer = readJson(join(srcDir, 'engine.json'))?.version;
    if (!force && !newer(nextVer, have)) return say(`\x1b[32m✓\x1b[0m Cube Video ${have} is already up to date.`);
    say(`updating Cube Video ${existsSync(join(h, 'engine.json')) ? have : '1.0'} → ${nextVer}…`);
    return applyUpdate(h, have, srcDir, join(srcDir, 'cube-video.mjs'));
  }
  if (args.includes('--check')) {
    const l = await latest();
    const r = { installed: have, latest: l.version, update: newer(l.version, have), notes: l.notes ?? [] };
    if (json) return console.log(JSON.stringify(r));
    return say(r.update ? `Cube Video ${l.version} is out (you have ${existsSync(join(h, 'engine.json')) ? have : '1.0'}). Run: npx ${PKG_NAME}@latest update` : `Cube Video ${have} is the newest version.`);
  }
  /* When running directly from the npm package (e.g. `npx cube-video@latest update`), apply the bundled engine in place. */
  const hasBundled = existsSync(join(BUNDLED_ENGINE, 'engine.json'));
  if (hasBundled) {
    const bundledVer = readJson(join(BUNDLED_ENGINE, 'engine.json'))?.version ?? VERSION;
    if (force || newer(bundledVer, have)) {
      say(`updating Cube Video ${existsSync(join(h, 'engine.json')) ? have : '1.0'} → ${bundledVer}…`);
      return applyUpdate(h, have, BUNDLED_ENGINE, fileURLToPath(import.meta.url));
    }
    if (args.includes('--from-pkg')) return say(`\x1b[32m✓\x1b[0m Cube Video ${have} is the newest version.`);
  }
  /* Otherwise check npm and delegate to the published npm package (never downloads a secondary remote tarball). */
  const l = await latest();
  if (!force && !newer(l.version, have)) return say(`\x1b[32m✓\x1b[0m Cube Video ${have} is the newest version.`);
  say(`updating Cube Video ${existsSync(join(h, 'engine.json')) ? have : '1.0'} → ${l.version} via npm…`);
  const ok = npx(['--yes', `${PKG_NAME}@${l.version}`, 'update', '--from-pkg', ...(force ? ['--force'] : [])], h);
  if (!ok) fail(`update failed — try running directly: npx ${PKG_NAME}@latest update`);
}

async function init() {
  const dir = resolve(args[0] || 'cube-video');
  if (existsSync(dir) && readdirSync(dir).length) fail(`${dir} is not empty — pick another folder: npx cube-video init <folder>`);
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 20) fail(`Node ${process.versions.node} is too old — install Node 20 or newer (nodejs.org) and run this again.`);
  if (!existsSync(join(BUNDLED_ENGINE, 'engine.json'))) fail('bundled engine not found — run via npm: npx cube-video init');
  mkdirSync(dir, { recursive: true });
  say('setting up Cube Video…');
  cpSync(BUNDLED_ENGINE, dir, { recursive: true });
  say('installing dependencies (a few minutes the first time)…');
  if (!npm(['install', '--no-audit', '--no-fund'], join(dir, 'video', '_remotion'))) fail('npm install failed — see the messages above');
  /* the command itself, into the folder: from now on `node cube-video.mjs <command>` there */
  copyFileSync(join(HERE_CLI, 'cube-video.mjs'), join(dir, 'cube-video.mjs'));
  /* setup --core verifies prerequisites, render browser, and esbuild without running surprise pip/PyTorch/shortcut installs */
  const ready = existsSync(join(dir, 'setup.mjs')) ? run(process.execPath, ['setup.mjs', '--core'], dir) : true;
  if (!ready) {
    say(`
\x1b[33m!\x1b[0m Cube Video is installed in ${dir}, but this computer is missing a prerequisite above.
  Install what is listed above, then check again:  cd "${dir}" && node setup.mjs --core
`);
    return;
  }
  say(`
\x1b[32m✓\x1b[0m Cube Video is ready in ${dir}

  Next:
  1. Open Cube Video:  cd "${dir}" && node cube-video.mjs open
  2. To create a new video with AI, open that folder with your AI agent (Claude Code, Codex…) and say:
     "Read AGENTS.md and make a video from my voiceover" — give it your voiceover file.
  3. Optional add-ons:
     • Captions / Whisper / OCR / Clipping:  cd "${dir}" && node setup.mjs --full
     • Desktop & Start Menu shortcuts:       cd "${dir}" && node cube-video.mjs shortcut

  It's a full trial: renders carry a watermark until you activate a license (${BUY}):
     cd "${dir}" && node cube-video.mjs activate <your-key>
`);
}

async function status() {
  const { hasKey, licensed } = await lic();
  if (!hasKey()) return say(`no license key — trial mode (renders carry a watermark). Buy one at ${BUY}, then: node cube-video.mjs activate <key>`);
  const l = await licensed();
  say(l.ok ? `\x1b[32m✓\x1b[0m licensed (${l.plan}${l.offline ? ', offline grace' : ''})` : `\x1b[31m✗\x1b[0m ${l.reason} — ${BUY}`);
}

async function main() {
  switch (cmd) {
    case 'init': return init();
    case 'activate': {
      if (!args[0]) fail('give your key: node cube-video.mjs activate <key>');
      const r = await (await lic()).activate(args[0]);
      return r.ok ? say(`\x1b[32m✓\x1b[0m activated (${r.plan}) — renders no longer carry the watermark`) : fail(r.reason);
    }
    case 'status': return status();
    case 'update': return update();
    case '--version': case 'version': return say(home() ? `Cube Video ${installed(home())} (installer ${VERSION})` : `installer ${VERSION}`);
    case 'deactivate': await (await lic()).deactivate(); return say('this machine is deactivated — the key can be activated elsewhere');
    case 'open': case 'desk': case 'render': {
      const h = home();
      if (!h) fail('run this inside your Cube Video folder (the one init made)');
      const eng = join(h, 'video', '_remotion');
      if (cmd === 'render') {
        if (!args[0]) fail('which video? node cube-video.mjs render <name>');
        return run(process.execPath, ['make.mjs', args[0], '--render'], eng);
      }
      if (!args[0]) {
        const startDesk = join(h, 'tray', 'start-desk.mjs');
        return existsSync(startDesk) ? run(process.execPath, [startDesk, '--open'], h) : run(process.execPath, ['desk.mjs'], eng);
      }
      return run(process.execPath, ['desk.mjs', '--open', args[0]], eng);
    }
    case 'shortcut': case 'shortcuts': {
      const h = home();
      if (!h) fail('run this inside your Cube Video folder (the one init made)');
      const inst = join(h, 'tray', 'install-shortcuts.mjs');
      if (!existsSync(inst)) fail('shortcuts installer not found — run `node cube-video.mjs update` first');
      return run(process.execPath, [inst, ...args], h);
    }
    case 'tray': {
      const h = home();
      if (!h) fail('run this inside your Cube Video folder (the one init made)');
      if (WIN) {
        const trayPs1 = join(h, 'tray', 'cube-video-tray.ps1');
        if (!existsSync(trayPs1)) fail('tray launcher not found — run `npx cube-video@latest update` first');
        spawn('powershell.exe', ['-STA', '-NoProfile', '-WindowStyle', 'Hidden', '-File', trayPs1], { detached: true, windowsHide: true, stdio: 'ignore' }).unref();
        return say('\x1b[32m✓\x1b[0m Cube Video tray icon started');
      }
      const startDesk = join(h, 'tray', 'start-desk.mjs');
      return existsSync(startDesk) ? run(process.execPath, [startDesk, '--open'], h) : run(process.execPath, ['desk.mjs'], join(h, 'video', '_remotion'));
    }
    default:
      say(`cube-video — the AI motion-graphics video engine, on your machine

  npx cube-video@latest init [folder]   scaffold Cube Video locally (free trial included)
  then, inside the folder:
  node cube-video.mjs open [video]      open Cube Video (no AI agent needed)
  node cube-video.mjs tray              start the system tray icon (Windows)
  node cube-video.mjs shortcut          install Desktop & Start Menu shortcuts
  node cube-video.mjs activate <key>    activate your license
  node cube-video.mjs status            show the license
  node cube-video.mjs deactivate        free this machine's seat
  node cube-video.mjs render <video>    render to out/<video>.mp4
  node cube-video.mjs update            update engine files from npm (your videos stay untouched)

  Licenses: ${BUY}`);
  }
}
main().catch((e) => fail(e?.message || String(e)));
