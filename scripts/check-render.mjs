#!/usr/bin/env node
// Checks a finished video: the file, the loudness, every word at every cut (it listens to the finished video again),
// the cards, and the B-roll. Makes one sheet of frames to look at.
//   node scripts/check-render.mjs <edit> [--draft] [--file <video>] [--no-listen]
import fs from 'node:fs';
import path from 'node:path';
import {RENDERS, die, ff, probe, rel} from './lib/tools.mjs';
import {editDir} from './lib/plan.mjs';
import {loudness} from './lib/sound.mjs';
import {hear} from './lib/whisper.mjs';
import {compare} from './lib/compare.mjs';
import {cardWidth} from './lib/draw.mjs';
import {sheet} from './lib/sheet.mjs';

const args = process.argv.slice(2), fi = args.indexOf('--file'), id = args[0]; if (!id || id.startsWith('--')) die('usage: node scripts/check-render.mjs <edit> [--draft]');
const dir = path.join(editDir(id), 'build'), T = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8')), draft = args.includes('--draft');
const file = fi >= 0 ? path.resolve(args[fi + 1]) : draft ? path.join(dir, 'draft.mp4') : path.join(RENDERS, `${T.name}.mp4`); if (!fs.existsSync(file)) die(`not rendered yet: ${rel(file)}`);
const rows = [], add = (s, what, more = '') => rows.push([s, what, more]);

// 1. the file: size, length, frame rate, every frame decodes, no black or stuck picture, loudness
const P = probe(file), big = fs.statSync(file).size / 1e6, [rn, rd] = T.rate.split('/').map(Number);
const jobs = ff(['-i', file, '-filter_complex', '[0:v]scale=480:-2,split[a][b];[a]blackdetect=d=0.05:pix_th=0.08[x];[b]freezedetect=n=-62dB:d=0.7[y];[0:a]ebur128=peak=true[z]', '-map', '[x]', '-map', '[y]', '-map', '[z]', '-f', 'null', '-'], {quiet: false, fail: false}).stderr;
const errs = jobs.split(/\r?\n/).filter((l) => /error|corrupt|invalid|missing picture/i.test(l) && !/^\s*(I|LRA|Peak)/.test(l));
add(P.width === 1920 && P.height === 1080 && Math.abs(P.rate - rn / rd) < 0.01 ? 'ok' : 'NO', `${P.width}x${P.height}, ${P.rate.toFixed(2)} fps, ${P.duration.toFixed(1)} s, ${big.toFixed(0)} MB`);
add(Math.abs(P.duration - T.total) < 0.1 ? 'ok' : 'NO', `length as planned (${T.total.toFixed(2)} s)`);
add(errs.length ? 'NO' : 'ok', 'every frame and sound decodes', errs.slice(0, 2).join(' / '));
const I = +(jobs.match(/I:\s+(-?[\d.]+) LUFS/g)?.at(-1).match(/-?[\d.]+/)[0] ?? NaN), pk = +(jobs.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1] ?? NaN);
add(Math.abs(I + 16) <= 0.7 ? 'ok' : 'NO', `loudness ${I} LUFS (wanted -16)`); add(pk <= -1 ? 'ok' : 'NO', `peak ${pk} dB (under -1)`);
const black = [...jobs.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => `${(+m[1]).toFixed(1)}-${(+m[2]).toFixed(1)}`), stuck = [...jobs.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => (+m[1]).toFixed(1));
add(black.length ? 'NO' : 'ok', 'no black frames', black.join(', ')); add(stuck.length ? '??' : 'ok', 'no stuck picture', stuck.length ? `still picture from ${stuck.slice(0, 6).join(', ')} s (fine if nobody moves there)` : '');

// 2. the cuts: the level where each one sits, then what is really heard around it
const loud = T.cuts.filter((c) => c.loud); add(loud.length ? '??' : 'ok', `${T.joins.length} cuts sit in quiet spots`, loud.map((c) => c.text).join('\n        '));
const join = T.joins.map((j) => ({j, odd: []})), far = [];
if (!args.includes('--no-listen')) {
  const L = await loudness(file), heard = await hear(file, L), d = compare(T.words, heard);
  for (const [list, what] of [[d.missing, 'missing'], [d.extra, 'extra']]) for (const w of list) { const n = join.filter((x) => Math.abs(x.j - (w.start + w.end) / 2) < 1).sort((a, b) => Math.abs(a.j - w.start) - Math.abs(b.j - w.start))[0]; (n ? n.odd : far).push(`${what} "${w.text}"`); }
  add(d.same > 0.9 ? 'ok' : '??', `heard again: ${(100 * d.same).toFixed(0)}% of the planned words`, d.same > 0.9 ? '' : far.slice(0, 12).join(', '));
  const at = (ws, j) => ws.filter((w) => Math.abs((w.start + w.end) / 2 - j) < 1.3).map((w) => w.text).join(' ');
  for (const x of join) add(x.odd.length ? '??' : 'ok', `cut at ${x.j.toFixed(2)} s: ${x.odd.length ? 'listen to it' : 'every word around it is whole'}`, x.odd.length ? `planned: ${at(T.words, x.j)}\n        heard:   ${at(heard, x.j)}` : '');
  const tail = P.duration - (heard.at(-1)?.end ?? 0); add(tail >= 0.25 ? 'ok' : '??', `ends ${tail.toFixed(1)} s after the last word`);
}

// 3. the cards and the B-roll
for (const c of T.cards) { const w = cardWidth(c.text); add(w < 960 ? 'ok' : 'NO', `card ${c.n} "${c.text}" stays in the left half`, w < 960 ? '' : `it reaches ${w} px: shorten it`); }
const mid = (a, b) => (a + b) / 2, frames = [...(T.opener ? [{t: 0.05, label: 'first frame'}, {t: 3, label: 'opener 3.00'}] : [{t: 0.05, label: 'first frame'}]), ...T.cards.map((c) => ({t: mid(c.from, c.to), label: `card ${c.n} at ${mid(c.from, c.to).toFixed(1)}`})),
  ...T.joins.flatMap((j) => [{t: j - 0.04, label: `before cut ${j.toFixed(2)}`}, {t: j + 0.02, label: `after cut ${j.toFixed(2)}`}]), {t: P.duration - 0.15, label: 'last frame'}].map((f) => ({...f, file}));
const s1 = path.join(dir, 'check-frames.jpg'); await sheet(s1, frames, {cols: 5}); add('--', `look at ${rel(s1)}`, 'titles readable, nothing on the face or the product, picture clean at every cut');
if (T.broll.length) {
  for (const [i, b] of T.broll.entries()) add(b.fits ? 'ok' : 'NO', `B-roll ${i + 1} at ${b.from.toFixed(1)} s is on screen while "${b.words}" is said`, b.fits ? '' : `said during the shot: "${b.said}"`);
  const s2 = path.join(dir, 'check-broll.jpg'); await sheet(s2, T.broll.flatMap((b, i) => [['first', b.from + 0.03], ['middle', mid(b.from, b.to)], ['last', b.to - 0.04]].map(([n, t]) => ({file, t, label: `${i + 1} ${n} ${t.toFixed(1)}: ${b.said}`}))), {cols: 3, width: 620});
  add('--', `look at ${rel(s2)}`, T.broll.map((b, i) => `${i + 1}: must show ${b.shows || 'what is said'} the whole time, while they say "${b.said}"`).join('\n        '));
}
console.log(`\n${path.basename(file)}\n`); for (const [s, w, m] of rows) console.log(`  ${s}  ${w}${m ? `\n        ${m}` : ''}`);
const no = rows.filter((r) => r[0] === 'NO').length, ask = rows.filter((r) => r[0] === '??').length;
console.log(no || ask ? `\n${no} to fix, ${ask} to listen to or look at.` : '\nAll checks passed.'); console.log('A person should still watch the whole video once.'); process.exitCode = no ? 1 : 0;
