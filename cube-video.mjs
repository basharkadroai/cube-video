#!/usr/bin/env node
/*
  cube-video — install and run Cube Video, the AI motion-graphics video engine, on your own machine.

    npx cube-video init [folder]          download the engine into a folder (default ./cube-video) and get it ready
    node cube-video.mjs activate <key>    activate your license key (monthly or lifetime) on this machine
    node cube-video.mjs status            show the license
    node cube-video.mjs deactivate        free this machine's seat (to move the key to another machine)
    node cube-video.mjs open <video>      open Cube Video on a video (from inside the folder; `desk` still works)
    node cube-video.mjs render <video>    render a video to out/<video>.mp4 (from inside the folder)
    node cube-video.mjs update            get the newest Cube Video (your videos, voices and renders stay as they are)
    node cube-video.mjs update --check    only say whether a newer version is out

  Everything runs locally; your AI agent (Claude Code, Codex…) drives it by reading AGENTS.md in the folder.
  Without a license key it is a full trial: renders carry a watermark.
*/
import { spawnSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readdirSync, rmSync, readFileSync, writeFileSync, statSync, mkdtempSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { copyFileSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { tmpdir } from 'node:os';

/* the installer's own version — build.mjs checks it against cli/package.json and writes it into the engine's engine.json */
const VERSION = '1.9.4';
/* self-contained engine bundled inside the npm package (no remote tarball download during init) */
const BUNDLED_ENGINE = join(dirname(fileURLToPath(import.meta.url)), 'engine');
/* overridable for tests only (a local .tar.gz / .json path or another URL) */
const DOWNLOAD = process.env.CUBE_VIDEO_DOWNLOAD || 'https://vibecubeai.xyz/api/cube-video/download';
const LATEST = process.env.CUBE_VIDEO_LATEST || 'https://vibecubeai.xyz/api/cube-video/version';
const BUY = 'https://vibecubeai.xyz/cube-video';
const [cmd, ...args] = process.argv.slice(2);
const WIN = process.platform === 'win32';
/* no shell: a shell splits a path at its spaces ("C:\Users\HP\OneDrive\Desktop\vibe cube test" reached tar as
   "...\Desktop\vibe"). Only npm, a .cmd on Windows that Node starts through a shell, goes through one — its
   arguments are fixed words and the folder goes in as cwd, never on the command line */
const run = (bin, a, cwd) => spawnSync(bin, a, { cwd, stdio: 'inherit' }).status === 0;
const npm = (a, cwd) => spawnSync('npm', a, { cwd, stdio: 'inherit', shell: WIN }).status === 0;
/* Windows' own tar (bsdtar, in Windows 10+): a Git Bash tar earlier on the PATH reads "C:\..." as a remote host */
const TAR = WIN && process.env.SystemRoot && existsSync(join(process.env.SystemRoot, 'System32', 'tar.exe')) ? join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
const say = (s) => console.log(s);
const fail = (s) => { console.error(`\x1b[31m✗\x1b[0m ${s}`); process.exit(1); };
/* the folder a video command runs in: here, or the cube-video folder below */
const home = () => [process.cwd(), join(process.cwd(), 'cube-video')].find((d) => existsSync(join(d, 'video', '_remotion', 'make.mjs')));
/* the license lives in the installed folder (its license.mjs), never in this command */
const lic = async () => { const h = home(); if (!h || !existsSync(join(h, 'license.mjs'))) fail('run this inside your Cube Video folder (the one init made)'); return import(pathToFileURL(join(h, 'license.mjs')).href); };

/* the newest engine, unpacked into dir (from inside it, so no folder path is ever an argument to tar) */
async function unpackLatest(dir) {
  const tgz = join(tmpdir(), `cube-video-${Date.now()}.tar.gz`);
  let expectedSha = null;
  if (existsSync(DOWNLOAD)) copyFileSync(DOWNLOAD, tgz);
  else {
    const meta = await latest().catch(() => null);
    if (meta && typeof meta.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(meta.sha256)) {
      expectedSha = meta.sha256.toLowerCase();
    }
    const r = await fetch(DOWNLOAD, { redirect: 'follow' });
    if (!r.ok) fail(`download failed (${r.status}) — try again in a minute`);
    await pipeline(Readable.fromWeb(r.body), createWriteStream(tgz));
  }
  const actualSha = sha(tgz);
  if (expectedSha && actualSha !== expectedSha) {
    rmSync(tgz, { force: true });
    fail(`download integrity check failed (expected SHA-256 ${expectedSha.slice(0, 12)}…, got ${actualSha.slice(0, 12)}…) — aborting without extracting`);
  }
  if (expectedSha) say(`\x1b[32m✓\x1b[0m verified archive SHA-256 (${actualSha.slice(0, 12)}…)`);
  const ok = run(TAR, ['-xzf', tgz], dir);
  rmSync(tgz, { force: true });
  if (!ok) fail('could not unpack the download (tar is built into Windows 10+, macOS and Linux)');
}
/* what the site says is the newest version: { version, built, notes } */
async function latest() {
  if (existsSync(LATEST)) return JSON.parse(readFileSync(LATEST, 'utf8'));
  const r = await fetch(LATEST, { redirect: 'follow', signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`the update check failed (${r.status}) — try again in a minute`);
  return r.json();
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
async function update() {
  const h = home();
  if (!h) fail('run this inside your Cube Video folder (the one init made)');
  const have = installed(h);
  const l = await latest();
  const json = args.includes('--json');
  if (args.includes('--check')) {
    const r = { installed: have, latest: l.version, update: newer(l.version, have), notes: l.notes ?? [] };
    if (json) return console.log(JSON.stringify(r));
    return say(r.update ? `Cube Video ${l.version} is out (you have ${existsSync(join(h, 'engine.json')) ? have : '1.0'}). Run: node cube-video.mjs update` : `Cube Video ${have} is the newest version.`);
  }
  if (!newer(l.version, have) && !args.includes('--force') && !args.includes('--apply-from')) return say(`\x1b[32m✓\x1b[0m Cube Video ${have} is the newest version.`);
  if (!args.includes('--apply-from')) say(`updating Cube Video ${existsSync(join(h, 'engine.json')) ? have : '1.0'} → ${l.version}…`);
  const tmp = mkdtempSync(join(tmpdir(), 'cube-video-update-'));
  try {
    const from = args.includes('--apply-from') ? args[args.indexOf('--apply-from') + 1] : null;
    if (from) cpSync(from, tmp, { recursive: true });
    else await unpackLatest(tmp);
    const next = readJson(join(tmp, 'engine.json'));
    if (!next?.files) fail('the download has no engine.json — try again in a minute');
    /* the update is applied by the new version's own command (it knows what the new version needs), not this one */
    const theirs = join(tmp, 'cube-video.mjs');
    if (!from && existsSync(theirs) && /--apply-from/.test(readFileSync(theirs, 'utf8')) && sha(theirs) !== sha(fileURLToPath(import.meta.url))) {
      const r = spawnSync(process.execPath, [theirs, 'update', '--apply-from', tmp, ...args.filter((a) => a === '--force')], { cwd: h, stdio: 'inherit' });
      process.exitCode = r.status ?? 1;
      return;
    }
    const before = readJson(join(h, 'engine.json'))?.files ?? null;
    /* was this file, as it is now, shipped by Cube Video (so the user never changed it)? A folder from before 1.1 has
       no engine.json: the hashes of those releases' files (engine.json "known") answer instead */
    const shipped = (rel, now) => (before ? before[rel] === now : (next.known?.[rel] ?? []).includes(now));
    const backup = join(h, '.cube-video-backup', have);
    const kept = [], added = [], replaced = [], removed = [];
    const keep = (rel) => { const to = join(backup, rel); mkdirSync(dirname(to), { recursive: true }); copyFileSync(join(h, rel), to); kept.push(rel); };
    const pkgBefore = existsSync(join(h, 'video/_remotion/package.json')) ? sha(join(h, 'video/_remotion/package.json')) : '';
    for (const [rel, hash] of Object.entries(next.files)) {
      const here = join(h, rel), src = join(tmp, rel);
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
    copyFileSync(join(tmp, 'engine.json'), join(h, 'engine.json'));
    const pkgAfter = sha(join(h, 'video/_remotion/package.json'));
    if (pkgAfter !== pkgBefore || !existsSync(join(h, 'video/_remotion/node_modules'))) {
      say('installing the engine\'s new packages…');
      if (!npm(['install', '--no-audit', '--no-fund'], join(h, 'video', '_remotion'))) fail('npm install failed — see the messages above, then run: node cube-video.mjs update --force');
    }
    say(`\n\x1b[32m✓\x1b[0m Cube Video is now ${next.version} (${added.length} new files, ${replaced.length} updated${removed.length ? `, ${removed.length} removed` : ''}).`);
    if (next.notes?.length) say(`\n  What's new:\n${next.notes.map((n) => `  • ${n}`).join('\n')}`);
    if (kept.length) say(`\n  These engine files had been changed in this folder; your copies are in .cube-video-backup/${have}/:\n${kept.map((f) => `    ${f}`).join('\n')}\n  Your own videos were not touched. Ask your agent to bring back any change you still want.`);
    say('\n  If Cube Video is open, it restarts on its own; otherwise start it again: node cube-video.mjs open <video>');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

async function init() {
  const dir = resolve(args[0] || 'cube-video');
  if (existsSync(dir) && readdirSync(dir).length) fail(`${dir} is not empty — pick another folder: npx cube-video init <folder>`);
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 20) fail(`Node ${process.versions.node} is too old — install Node 20 or newer (nodejs.org) and run this again.`);
  mkdirSync(dir, { recursive: true });
  if (existsSync(join(BUNDLED_ENGINE, 'engine.json'))) {
    say('setting up Cube Video…');
    cpSync(BUNDLED_ENGINE, dir, { recursive: true });
  } else {
    say('downloading Cube Video…');
    await unpackLatest(dir);
  }
  say('installing dependencies (a few minutes the first time)…');
  if (!npm(['install', '--no-audit', '--no-fund'], join(dir, 'video', '_remotion'))) fail('npm install failed — see the messages above');
  /* the command itself, into the folder: from now on `node cube-video.mjs <command>` there */
  const me = dirname(fileURLToPath(import.meta.url));
  copyFileSync(join(me, 'cube-video.mjs'), join(dir, 'cube-video.mjs'));
  /* setup checks the machine and exits 1 when something is still missing — say so, don't claim it's done */
  const ready = existsSync(join(dir, 'setup.mjs')) ? run(process.execPath, ['setup.mjs'], dir) : true;
  if (!ready) {
    say(`
\x1b[33m!\x1b[0m Cube Video is installed in ${dir}, but this computer isn't ready yet.
  Run the commands listed above (or open the folder with your AI agent and say "run setup and install what's missing"),
  then check again:  cd "${dir}" && node setup.mjs
`);
    return;
  }
  say(`
\x1b[32m✓\x1b[0m Cube Video is ready in ${dir}

  Next:
  1. Open that folder with your AI agent (Claude Code, Codex…) and say:
     "Read AGENTS.md and make a video from my voiceover" — give it your voiceover file.
  2. Review it in Cube Video (the agent opens it), pin notes, ask for the render.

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
      if (!args[0]) fail(`which video? node cube-video.mjs ${cmd} <name>`);
      const eng = join(h, 'video', '_remotion');
      return cmd !== 'render' ? run(process.execPath, ['desk.mjs', '--open', args[0]], eng) : run(process.execPath, ['make.mjs', args[0], '--render'], eng);
    }
    default:
      say(`cube-video — the AI motion-graphics video engine, on your machine

  npx cube-video init [folder]          download and set it up (a free trial)
  then, inside the folder:
  node cube-video.mjs activate <key>    activate your license
  node cube-video.mjs status            show the license
  node cube-video.mjs deactivate        free this machine's seat
  node cube-video.mjs open <video>      open Cube Video
  node cube-video.mjs render <video>    render to out/<video>.mp4
  node cube-video.mjs update            get the newest version (your videos stay as they are)

  Licenses: ${BUY}`);
  }
}
main().catch((e) => fail(e?.message || String(e)));
