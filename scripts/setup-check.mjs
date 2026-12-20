#!/usr/bin/env node
// Checks the kit is ready (Mac or Windows): tools, speech model, fonts, package, and a 12-second test video from start to finish.
//   node scripts/setup-check.mjs [--no-render]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {AGAIN, FFMPEG, FFPROBE, FONTS, KIT, MODEL, ROOT, WHISPER, WIN, ffVersion, onPath, settings} from './lib/tools.mjs';

const rows = [], ok = (name, good, fix) => { rows.push([good ? 'ok ' : 'NO ', name, good ? '' : fix]); return good; };
const run = (cmd, args, o = {}) => spawnSync(cmd, args, {encoding: 'utf8', timeout: 300000, maxBuffer: 1 << 26, ...o});
const [a, b] = process.versions.node.split('.').map(Number), {version} = JSON.parse(fs.readFileSync(path.join(KIT, 'package.json'), 'utf8'));

ok('Node.js 20.11 or newer', a > 20 || (a === 20 && b >= 11), AGAIN);
if (ok('ffmpeg', !!FFMPEG && !!FFPROBE && run(FFMPEG, ['-version']).status === 0, WIN ? AGAIN : 'brew install ffmpeg')) {
  const f = run(FFMPEG, ['-hide_banner', '-filters']).stdout, e = run(FFMPEG, ['-hide_banner', '-encoders']).stdout;
  const no = ['loudnorm', 'ebur128', 'lut3d', 'colorbalance', 'unsharp', 'gblur', 'overlay', 'concat', 'freezedetect'].filter((x) => !new RegExp(`\\s${x}\\s`).test(f)).concat(['libx264', ' aac '].filter((x) => !e.includes(x)));
  ok(`ffmpeg can do everything the kit needs (version ${ffVersion().toFixed(2)})`, !no.length && ffVersion() >= 5, `missing: ${no.join(', ') || 'a newer version'}. ${WIN ? 'winget install Gyan.FFmpeg' : 'brew install ffmpeg'}`);
}
ok('whisper-cli (speech to text, on this computer)', !!WHISPER, WIN ? AGAIN : 'brew install whisper-cpp');
ok('speech model', fs.existsSync(MODEL) && fs.statSync(MODEL).size > 1e9, `${AGAIN} (it downloads models/ggml-large-v3-turbo.bin)`);
ok('fonts', ['OpenSans.ttf', 'Archivo.ttf'].every((x) => fs.existsSync(path.join(FONTS, x))), 'download the kit again: fonts/ is incomplete');
let draws = false; try { const {opener} = await import('./lib/draw.mjs'); draws = !!opener({headline: 'A', line: 'b'}).head; } catch { /* reported below */ }
ok('title drawing', draws, 'npm install');
if (WIN) ok('Git Bash (Claude Code uses it)', !!onPath('bash') || fs.existsSync(path.join(process.env.PROGRAMFILES ?? '', 'Git', 'bin', 'bash.exe')), AGAIN);
ok('CLAUDE.md filled in', !/<your name/.test(fs.readFileSync(path.join(KIT, 'CLAUDE.md'), 'utf8')), 'open CLAUDE.md and fill in "About me" (or ask Claude to)');

if (!process.argv.includes('--no-render') && rows.slice(0, -1).every((r) => r[0] === 'ok ')) {
  // a made-up clip through the real steps, in a temporary folder with a space in its name
  const top = fs.mkdtempSync(path.join(os.tmpdir(), 'hvk test ')), P = path.join(top, 'my project'), env = {...process.env, KIT_PROJECT: P}, s = (x, ...more) => run(process.execPath, [path.join(KIT, 'scripts', x), ...more], {env, cwd: KIT});
  fs.mkdirSync(path.join(P, 'footage', '.index', 'test'), {recursive: true});
  // three "words" (tones) with real pauses between them, on a colour that changes
  run(FFMPEG, ['-nostdin', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'gradients=s=1280x720:r=30:d=14:speed=0.02', '-f', 'lavfi', '-i', "aevalsrc='0.3*sin(2*PI*220*t)*(between(t,1,4)+between(t,6,8)+between(t,9,13))':d=14:s=48000", '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', path.join(P, 'footage', 'test.mp4')]);
  fs.mkdirSync(path.join(P, 'edits', 'test'), {recursive: true});
  fs.writeFileSync(path.join(P, 'edits', 'test', 'plan.json'), JSON.stringify({name: 'Setup test', clips: ['test.mp4'], keep: [{from: 0.9, to: 4.1}, {from: 5.9, to: 8.1}, {from: 8.8, to: 13.5}], cards: [{text: 'Title cards work', at: 9.2, for: 3}]}));
  const index = `import('${new URL('./lib/clips.mjs', import.meta.url).href}').then(async m => { const c = await m.clipInfo('test.mp4'); (await import('node:fs')).writeFileSync((await import('node:path')).join(c.dir, 'words.json'), JSON.stringify({words: [{text: 'one', start: 1, end: 4}, {text: 'two', start: 6, end: 8}, {text: 'three', start: 9, end: 13}]})); })`;
  let r = run(process.execPath, ['--input-type=module', '-e', index], {env, cwd: KIT}); if (r.status === 0) r = s('th-render.mjs', 'test', '--draft'); if (r.status === 0) r = s('check-render.mjs', 'test', '--draft', '--no-listen');
  ok('test video: cuts, titles, colour, sound and checks', r.status === 0 && /0 to fix|All checks passed/.test(r.stdout), (r.stderr || r.stdout || r.error?.message || '').trim().split(/\r?\n/).slice(-8).join('\n      '));
  fs.rmSync(top, {recursive: true, force: true});
}
console.log(`\nMVP Horizontal Video Kit ${version} · setup check\n`);
for (const [x, n, f] of rows) console.log(`  ${x} ${n}${f ? `\n      fix: ${f}` : ''}`);
console.log(`\n  project folder: ${ROOT}${ROOT === KIT ? ' (the kit\'s own folder)' : ''}\n  opener: ${settings.opener ? [settings.opener.headline, settings.opener.line].filter(Boolean).join(' / ') : 'off'}\n  transcripts: ${settings.transcriber}`);
const bad = rows.filter((r) => r[0] === 'NO ').length;
console.log(bad ? `\n${bad} to fix. Ask Claude: "run /setup-check and help me fix it".` : '\nAll set. In Claude Code, try /new-batch.');
const up = run(process.execPath, [path.join(KIT, 'scripts', 'update-kit.mjs'), '--quiet'], {timeout: 10000}).stdout?.trim(); if (up) console.log(`\n${up}`);
process.exit(bad ? 1 : 0);
