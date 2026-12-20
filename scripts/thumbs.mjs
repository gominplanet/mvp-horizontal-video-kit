#!/usr/bin/env node
// Draws the thumbnails of an edit from edits/<edit>/thumbs.json into renders/Thumbnails/<name> - 1.jpg, - 2.jpg, - 3.jpg
//   node scripts/thumbs.mjs <edit> [1 2 3]
import fs from 'node:fs';
import path from 'node:path';
import {Worker} from 'node:worker_threads';
import {loadImage} from '@napi-rs/canvas';
import {RENDERS, die, ff, rel, clipId, clipPath, pool, tmpdir} from './lib/tools.mjs';
import {editDir} from './lib/plan.mjs';
import {draw} from './lib/thumb.mjs';
import {faces} from './lib/faces.mjs';
import {sheet} from './lib/sheet.mjs';

const [id, ...only] = process.argv.slice(2); if (!id) die('usage: node scripts/thumbs.mjs <edit> [1 2 3]');
const dir = editDir(id), plan = JSON.parse(fs.readFileSync(path.join(dir, 'plan.json'), 'utf8')), f = path.join(dir, 'thumbs.json'); if (!fs.existsSync(f)) die(`${rel(f)} doesn't exist yet. The thumbnails skill says what goes in it.`);
let T; try { T = JSON.parse(fs.readFileSync(f, 'utf8')).thumbs; } catch (e) { die(`${rel(f)} can't be read: ${e.message}`); }
const build = path.join(dir, 'build'), outDir = path.join(RENDERS, 'Thumbnails'), tmp = tmpdir('thumbs'), P = {}; fs.mkdirSync(outDir, {recursive: true});
const key = (o) => JSON.stringify([clipId(clipPath(o.clip ?? plan.clips[0])), o.at, o.finish ?? {}]);
const want = T.map((t, i) => [t, i + 1]).filter(([, n]) => !only.length || only.includes(String(n)));
// every photo is finished on its own processor core, three at a time
const jobs = new Map(); for (const [t] of want) for (const o of [t, ...(t.items ?? []).filter((x) => x.kind === 'circle')]) jobs.set(key(o), o);
const file = (k) => path.join(build, `photo-${k.replace(/[^A-Za-z0-9.]+/g, '-')}.png`); fs.mkdirSync(build, {recursive: true});
await pool([...jobs].filter(([k]) => !fs.existsSync(file(k))), 3, ([k, o]) => new Promise((ok, no) => {
  const w = new Worker(new URL('./lib/photo-worker.mjs', import.meta.url), {workerData: {clip: clipPath(o.clip ?? plan.clips[0]), at: o.at, finish: o.finish, out: file(k)}});
  w.on('message', (m) => console.log(m)); w.on('error', no); w.on('exit', (c) => (c ? no(new Error(`the photo at ${o.at} s failed`)) : ok()));
}));
for (const k of jobs.keys()) P[k] = await loadImage(file(k));
const made = [];
for (const [t, n] of want) {
  const {canvas, boxes} = draw(t, (o) => P[key(o)] ?? P[key({...o, clip: o.clip ?? t.clip})]), png = path.join(tmp, `${n}.png`), out = path.join(outDir, `${plan.name} - ${n}.jpg`), warn = [];
  fs.writeFileSync(png, canvas.toBuffer('image/png'));
  for (const q of [2, 3, 4, 6]) { ff(['-y', '-i', png, '-vf', 'scale=1920:1080:flags=lanczos+accurate_rnd+full_chroma_int:out_color_matrix=bt601:out_range=pc,format=yuvj444p', '-q:v', String(q), '-frames:v', '1', '-update', '1', out]); if (fs.statSync(out).size < 2e6) break; }
  // a title or badge must stay inside the picture and off the face; the face is looked for in the photo, without the titles
  const fd = path.join(tmp, `face${n}`), z = t.zoom ?? 1; fs.mkdirSync(fd); const bare = draw({...t, items: []}, (o) => P[key(o)]); fs.writeFileSync(path.join(fd, 'p.png'), bare.canvas.toBuffer('image/png')); ff(['-y', '-i', path.join(fd, 'p.png'), '-vf', 'scale=1920:-2', '-q:v', '2', '-frames:v', '1', '-update', '1', path.join(fd, 'f_00001.jpg')]);
  const F = faces(fd)?.[1], face = F && [(F.x - F.h * 0.28) * 1920, (F.y - F.h * 0.5) * 1080, (F.x + F.h * 0.28) * 1920, (F.y + F.h * 0.5) * 1080];
  for (const {kind, box: b} of boxes) { if (!b) { warn.push(`the ${kind} is outside the picture`); continue; }
    if (b[0] < 8 || b[1] < 8 || b[2] > 1912 || b[3] > 1072) warn.push(`the ${kind} touches the edge`);
    if (face && b[0] < face[2] && b[2] > face[0] && b[1] < face[3] && b[3] > face[1]) warn.push(`the ${kind} is on the face`);
    if (b[2] > 1690 && b[3] > 1000) warn.push(`the ${kind} is where YouTube puts the video length (bottom right)`); }
  if (z > 1.25) warn.push('zoom is over 1.25: the picture gets soft');
  made.push(out); console.log(`${rel(out)}  ${(fs.statSync(out).size / 1e3).toFixed(0)} KB${F ? `, face found (smile ${F.smile ? 'yes' : 'no'}, eyes ${F.blink ? 'CLOSED' : 'open'})` : ''}${warn.map((w) => `\n   ?? ${w}`).join('')}`);
}
const s = path.join(build, 'thumbs-check.jpg'); await sheet(s, [...made.map((p, i) => ({img: p, label: `thumbnail ${want[i][1]}`}))], {cols: made.length, width: 620});
const sm = path.join(build, 'thumbs-small.jpg'); await sheet(sm, made.map((p, i) => ({img: p, label: String(want[i][1])})), {cols: made.length, width: 168});
console.log(`look at ${rel(s)}, and at ${rel(sm)} for phone size`);
