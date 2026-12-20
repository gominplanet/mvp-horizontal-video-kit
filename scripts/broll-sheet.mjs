#!/usr/bin/env node
// Shows what is in the creator's B-roll files: one sheet of frames per file, with times, for Claude to look at.
//   node scripts/broll-sheet.mjs [<file> ...]        (no names = everything in footage/broll/)
// Claude then writes what each part shows in footage/broll/shots.md. Only files the creator put there are ever used.
import fs from 'node:fs';
import path from 'node:path';
import {FOOTAGE, INDEX, VIDEO, clipId, clipPath, probe, rel} from './lib/tools.mjs';
import {sheet} from './lib/sheet.mjs';

const dir = path.join(FOOTAGE, 'broll'), walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : VIDEO.test(e.name) && !e.name.startsWith('.') ? [path.join(d, e.name)] : [])) : []);
const files = process.argv.length > 2 ? process.argv.slice(2).map(clipPath) : walk(dir);
if (!files.length) { console.log(`There is no B-roll in ${rel(dir)}/. The kit only uses B-roll the creator filmed: ask them for files, or make the review without it.`); process.exit(0); }
for (const f of files) {
  const p = probe(f), step = p.duration <= 12 ? 0.5 : p.duration <= 40 ? 1 : p.duration / 40, n = Math.max(1, Math.floor((p.duration - 0.1) / step) + 1), out = path.join(INDEX, clipId(f), 'sheet.jpg');
  await sheet(out, Array.from({length: n}, (_, i) => ({file: f, t: i * step, label: (i * step).toFixed(1)})), {cols: 6, width: 310});
  console.log(`${rel(f)}: ${p.duration.toFixed(1)} s, ${p.width}x${p.height}, ${p.rate.toFixed(2)} fps${p.hdr ? ', HDR' : ''}${p.width < p.height ? ', tall (shown whole over a soft copy of itself)' : ''}${p.hasAudio ? ', has sound' : ''} -> ${rel(out)}`);
}
