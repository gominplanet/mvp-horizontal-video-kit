#!/usr/bin/env node
// Renders an edit: cuts, B-roll, colour, opener, title cards and sound, into renders/<name>.mp4
//   node scripts/th-render.mjs <edit> [--draft] [--out <file.mp4>]
// --draft: the same video, encoded fast, in edits/<edit>/build/draft.mp4. A final render takes about as long as the video plays.
import fs from 'node:fs';
import path from 'node:path';
import {RENDERS, die, ff, graphFile, rel} from './lib/tools.mjs';
import {build} from './th-build.mjs';
import {GRADE, TAGS, toFrame} from './lib/picture.mjs';
import {CARDS, opener, save} from './lib/draw.mjs';

const args = process.argv.slice(2), draft = args.includes('--draft'), oi = args.indexOf('--out');
const id = args.find((a, i) => !a.startsWith('--') && i !== oi + 1 || (oi < 0 && !a.startsWith('--')));
if (!id) die('usage: node scripts/th-render.mjs <edit> [--draft] [--out <file.mp4>]');
const t0 = Date.now(), {plan, c, cards, broll, dir, report} = await build(id);
const out = oi >= 0 ? path.resolve(args[oi + 1]) : draft ? path.join(dir, 'draft.mp4') : path.join(RENDERS, `${plan.name}.mp4`);
fs.mkdirSync(path.dirname(out), {recursive: true});
if ([...plan.clips.map((x) => x.path), ...broll.map((b) => b.file)].some((f) => f.toLowerCase() === out.toLowerCase())) die(`refused: ${out} would overwrite your footage`);

// ---- picture and sound of the kept pieces ----
const used = plan.clips.map((_, i) => c.keep.filter((k) => k.clip === i).length), N = c.keep.length, f6 = (x) => x.toFixed(6);
const inputs = plan.clips.flatMap((x) => ['-i', x.path]), V = [], A = []; let n = plan.clips.length;
plan.clips.forEach((x, i) => {
  if (!used[i]) return; const seq = (p) => Array.from({length: used[i]}, (_, k) => `[${p}${i}_${k}]`).join('');
  V.push(`[${i}:v:0]${toFrame(x, c.rate, {dir, tag: `c${i}`})},split=${used[i]}${seq('v')}`);
  A.push(`[${i}:a:0]aresample=48000:async=1:first_pts=0,aformat=sample_fmts=fltp:channel_layouts=stereo,asplit=${used[i]}${seq('a')}`);
});
// every layer counts in whole frames of the finished video: with any other clock a layer can land one frame early or late
const [rn, rd] = c.rate.split('/'), count = (at) => `settb=${rd}/${rn},setpts=N+${Math.round(at / c.f)}`;
const nth = plan.clips.map(() => 0);
c.keep.forEach((k, j) => {
  const q = nth[k.clip]++, len = k.to - k.from, fade = 0.015;   // hard cuts; 15 ms sound fades so there is no click
  V.push(`[v${k.clip}_${q}]trim=start=${f6(Math.max(0, k.from - c.f / 4))}:end=${f6(k.to - c.f / 4)},setpts=PTS-STARTPTS[V${j}]`);
  A.push(`[a${k.clip}_${q}]atrim=start=${f6(k.from)}:end=${f6(k.to)},asetpts=PTS-STARTPTS,afade=t=in:d=${fade},afade=t=out:st=${f6(len - fade)}:d=${fade}[A${j}]`);
});
V.push(`${c.keep.map((_, j) => `[V${j}]`).join('')}concat=n=${N}:v=1:a=0,${count(0)}[cut]`);
A.push(`${c.keep.map((_, j) => `[A${j}]`).join('')}concat=n=${N}:v=0:a=1,highpass=f=80,acompressor=threshold=-24dB:ratio=2.5:attack=10:release=180:makeup=1[voice]`);

// ---- B-roll: full screen over the cut, under the grade and the cards; the presenter keeps talking ----
let last = 'cut'; const extra = [];
broll.forEach((b, j) => {
  const frames = Math.round((b.to - b.from) / c.f);
  inputs.push('-ss', b.in.toFixed(3), '-t', (b.to - b.from + 0.5).toFixed(3), '-i', b.file);
  V.push(`[${n}:v:0]${toFrame(b.info, c.rate, {fit: b.fit, dir, tag: `b${j}`})},trim=end_frame=${frames},${count(b.from)}[B${j}]`);
  V.push(`[${last}][B${j}]overlay=0:0:eof_action=pass:format=yuv420p10[o${j}]`); last = `o${j}`;
  if (b.sound > 0 && b.info.hasAudio) extra.push(`[${n}:a:0]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=end=${f6(b.to - b.from)},asetpts=PTS-STARTPTS,volume=${b.sound},afade=t=in:d=0.1,afade=t=out:st=${f6(b.to - b.from - 0.15)}:d=0.15,adelay=${Math.round(b.from * 1000)}:all=1[S${j}]`);
  n++;
});
V.push(`[${last}]${GRADE},format=yuv420p[g]`); last = 'g';

// ---- opener and cards: fade in over 0.35 s while sliding 36 px from the left, fade out over 0.35 s ----
const layers = [];
if (plan.opener) { const o = opener(plan.opener); for (const [k, at] of [['icon', 0.15], ['bar', 0.35], ['head', 0.55]]) if (o[k]) { save(o[k], path.join(dir, `opener-${k}.png`)); layers.push([`opener-${k}.png`, at, Math.min(5.9, c.total - 0.2)]); } }
for (const x of cards) { const f = `card-${x.n}.png`; save(CARDS[plan.cardStyle ?? 'D'](x.text, x.n), path.join(dir, f)); layers.push([f, x.from, x.to]); }
layers.forEach(([png, s, e], j) => {
  const len = (e - s).toFixed(3);
  inputs.push('-loop', '1', '-framerate', c.rate, '-t', len, '-i', png);
  V.push(`[${n}:v]format=rgba,crop=1000:240:0:840,fade=t=in:st=0:d=0.35:alpha=1,fade=t=out:st=${(e - s - 0.35).toFixed(3)}:d=0.35:alpha=1,${count(s)}[L${j}]`);
  V.push(`[${last}][L${j}]overlay=x='-36*pow(1-clip((t-${s.toFixed(3)})/0.5,0,1),3)':y=840:eof_action=pass:format=yuv420[t${j}]`); last = `t${j}`; n++;
});

// ---- loudness: measured first, then set to -16 LUFS with peaks under -1.5 dB ----
const LN = 'loudnorm=I=-16:TP=-1.5:LRA=11', m = ff([...plan.clips.flatMap((x) => ['-vn', '-i', x.path]), '-filter_complex', `${A.join(';')};[voice]${LN}:print_format=json[x]`, '-map', '[x]', '-f', 'null', '-'], {quiet: false, cwd: dir});
const J = JSON.parse(m.stderr.slice(m.stderr.lastIndexOf('{'), m.stderr.lastIndexOf('}') + 1));
if (!Number.isFinite(+J.input_i)) die('there is no sound in the kept pieces');
const set = `${LN}:measured_I=${J.input_i}:measured_TP=${J.input_tp}:measured_LRA=${J.input_lra}:measured_thresh=${J.input_thresh}:offset=${J.target_offset}:linear=true,aresample=48000`;
const mix = extra.length ? `[voice]${set}[v0];${extra.join(';')};[v0]${extra.map((x) => x.match(/\[S\d+\]$/)[0]).join('')}amix=inputs=${extra.length + 1}:duration=first:normalize=0,alimiter=limit=0.84:level=0[sound]` : `[voice]${set}[sound]`;

const enc = draft ? ['-preset', 'ultrafast', '-crf', '26'] : ['-preset', 'faster', '-crf', '18', '-profile:v', 'high', '-level:v', '4.2'], part = out.replace(/\.mp4$/i, '') + '.part.mp4';
const graph = path.join(dir, 'graph.txt'); fs.writeFileSync(graph, [...V, ...A, mix].join(';\n'));
ff(['-y', ...inputs, ...graphFile('graph.txt'), '-map', `[${last}]`, '-map', '[sound]', '-c:v', 'libx264', ...enc, '-pix_fmt', 'yuv420p', ...TAGS, '-r', c.rate, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-map_metadata', '-1', '-movflags', '+faststart', part], {cwd: dir});
fs.renameSync(part, out);
console.log(report.split('\nHOW IT READS')[0].trimEnd());
console.log(`\nwrote ${rel(out)} in ${((Date.now() - t0) / 1000).toFixed(0)} s. Next: node scripts/check-render.mjs ${id}${draft ? ' --draft' : ''}`);
