#!/usr/bin/env node
// Finds good frames for thumbnails. Makes a sheet of sharp, well-lit frames with their times; Claude looks and picks.
//   node scripts/thumb-frames.mjs <edit>                 the best frames of all its clips
//   node scripts/thumb-frames.mjs <clip> <time>          every frame within 0.4 s of one moment, to pick the best instant
import fs from 'node:fs';
import path from 'node:path';
import {EDITS, INDEX, clipId, clipPath, die, ffAsync, ffRaw, probe, rel, tmpdir} from './lib/tools.mjs';
import {faces} from './lib/faces.mjs';
import {sheet} from './lib/sheet.mjs';

const [what, at] = process.argv.slice(2); if (!what) die('usage: node scripts/thumb-frames.mjs <edit>   or   <clip> <time>');
const W = 480, H = 270;
// sharpness of each small frame: how strong its fine detail is
const sharp = (b, o) => { let s = 0; for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) { const i = o + y * W + x, v = 4 * b[i] - b[i - 1] - b[i + 1] - b[i - W] - b[i + W]; s += v * v; } return Math.sqrt(s / (W * H)); };
async function look(file, from, len, fps) {
  const dir = tmpdir('faces'), b = await ffRaw(['-ss', from.toFixed(3), '-t', len.toFixed(3), '-i', file, '-an', '-vf', `fps=${fps}:round=near,scale=${W}:${H},format=gray`, '-f', 'rawvideo']), n = Math.floor(b.length / (W * H));
  let F = null; if (process.platform === 'darwin') { await ffAsync(['-ss', from.toFixed(3), '-t', len.toFixed(3), '-i', file, '-an', '-vf', `fps=${fps}:round=near,scale=960:-2`, '-q:v', '3', path.join(dir, 'f_%05d.jpg')]); F = faces(dir); }
  return Array.from({length: n}, (_, i) => { const f = F?.[i + 1]; return {file, t: from + i / fps, sharp: sharp(b, i * W * H), face: f, known: !!F}; });
}
const label = (f) => `${f.t.toFixed(2)}${f.face ? `${f.face.smile ? ' smile' : ''}${f.face.blink ? ' BLINK' : ''} q${f.face.quality.toFixed(1)}` : f.known ? ' no face' : ''} sharp ${f.sharp.toFixed(0)}`;
if (at !== undefined) {
  const file = clipPath(what), p = probe(file), from = Math.max(0, +at - 0.4), fr = await look(file, from, 0.8, p.rate > 31 ? p.rate / 2 : p.rate), out = path.join(INDEX, clipId(file), `thumb-${(+at).toFixed(2)}.jpg`);
  await sheet(out, fr.map((f) => ({...f, label: label(f)})), {cols: 5, width: 380}); console.log(`${fr.length} frames around ${at} s -> ${rel(out)}`);
} else {
  const plan = JSON.parse(fs.readFileSync(path.join(EDITS, what, 'plan.json'), 'utf8')), all = [];
  for (const c of plan.clips) { const file = clipPath(c), d = probe(file).duration; all.push(...(await look(file, 0.2, d - 0.4, d > 240 ? 1 : 2)).map((f) => ({...f, clip: c}))); }
  const mid = [...all].sort((a, b) => a.sharp - b.sharp)[all.length >> 1].sharp;
  const score = (f) => Math.min(1.3, f.sharp / mid) + (f.face ? f.face.quality + (f.face.smile ? 0.7 : 0) - (f.face.blink ? 1.2 : 0) + Math.max(0, f.face.brow - 0.5) : f.known ? -0.6 : 0);
  const pick = []; for (const f of all.sort((a, b) => score(b) - score(a))) if (pick.length < 35 && !pick.some((p) => p.clip === f.clip && Math.abs(p.t - f.t) < 1.4)) pick.push(f);
  const out = path.join(EDITS, what, 'build', 'thumb-frames.jpg'); await sheet(out, pick.sort((a, b) => plan.clips.indexOf(a.clip) - plan.clips.indexOf(b.clip) || a.t - b.t).map((f) => ({...f, label: `${plan.clips.length > 1 ? `${plan.clips.indexOf(f.clip)}: ` : ''}${label(f)}`})), {cols: 5, width: 380});
  console.log(`${pick.length} of ${all.length} frames -> ${rel(out)}\nPick three different moments, then look closer at each: node scripts/thumb-frames.mjs "${plan.clips[0]}" <time>`);
}
