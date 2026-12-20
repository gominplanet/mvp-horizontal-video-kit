#!/usr/bin/env node
// A sheet of small frames with their times, to look through a clip.
//   node scripts/contact-sheet.mjs <clip-or-video> [from-to] [--every 2] [--cols 6] [--out sheet.jpg]
// Example, close look at one second: node scripts/contact-sheet.mjs clip.mp4 12-13 --every 0.1
import path from 'node:path';
import {INDEX, clipId, clipPath, die, probe, rel} from './lib/tools.mjs';
import {sheet} from './lib/sheet.mjs';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : d; };
const cols = +opt('--cols', 6), every = opt('--every', null), outArg = opt('--out', null); if (!args[0]) die('usage: node scripts/contact-sheet.mjs <clip> [from-to] [--every 2]');
const file = clipPath(args[0]), d = probe(file).duration, [a, b] = (args[1] ?? `0-${d}`).split('-').map(Number), step = +(every ?? Math.max(0.1, +((b - a) / 40).toFixed(1)));
const out = outArg ?? path.join(INDEX, clipId(file), `sheet-${a.toFixed(1)}-${b.toFixed(1)}.jpg`), n = Math.floor((Math.min(b, d - 0.05) - a) / step + 1e-6) + 1;
if (n > 240) die(`that is ${n} frames: use a bigger --every or a shorter piece`);
const r = await sheet(out, Array.from({length: n}, (_, i) => ({file, t: a + i * step, label: (a + i * step).toFixed(2)})), {cols, width: Math.floor(1900 / cols) - 6});
console.log(`${n} frames, every ${step} s -> ${rel(path.resolve(r.file))}`);
