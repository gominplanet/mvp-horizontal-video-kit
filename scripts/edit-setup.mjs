#!/usr/bin/env node
// Starts an edit: makes edits/<short-name>/plan.json for a product, with its clips filled in.
//   node scripts/edit-setup.mjs "Product name - ASIN" <clip> [<clip> ...]
import fs from 'node:fs';
import path from 'node:path';
import {EDITS, FOOTAGE, clipPath, die, rel} from './lib/tools.mjs';
import {clipInfo, needWords} from './lib/clips.mjs';
import {unheard} from './lib/whisper.mjs';

const [name, ...clips] = process.argv.slice(2); if (!clips.length) die('usage: node scripts/edit-setup.mjs "Product name - ASIN" <clip> [<clip> ...]');
if (/[\\/:*?"<>|]/.test(name)) die('the name can\'t have \\ / : * ? " < > | in it. Join two ASINs with " - ".');
if (!/\b(?=[A-Z0-9]*\d)[A-Z0-9]{10}\b/.test(name)) console.log('note: there is no ASIN in this name. Amazon file names usually need one: "Product name - B0XXXXXXXX".');
const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), dir = path.join(EDITS, id), f = path.join(dir, 'plan.json'); if (fs.existsSync(f)) die(`${rel(f)} is already there`);
const info = []; for (const c of clips) { const x = await clipInfo(c); needWords(x); x.sound = unheard(x.words, x.L, x.limit); info.push(x); }
fs.mkdirSync(dir, {recursive: true});
const keep = info.map((x, i) => ({clip: i, // not later than the first sound, not earlier than the last one, even if whisper has no word for it
  from: +Math.max(0, Math.min(x.words[0].start, x.sound[0]?.[0] ?? Infinity) - 0.1).toFixed(2), to: +Math.min(x.duration, Math.max(x.words.at(-1).end, x.sound.at(-1)?.[1] ?? 0) + 0.5).toFixed(2)}));
const short = (p) => { const r = path.relative(FOOTAGE, p).replaceAll('\\', '/'); return r.startsWith('..') ? p : r; };
fs.writeFileSync(f, JSON.stringify({name, clips: clips.map((c) => short(clipPath(c))), keep, why: [], cards: [], facts: []}, null, 2) + '\n');
console.log(`started ${rel(f)}. Read the transcript${info.length > 1 ? 's' : ''}:\n${info.map((x) => `  ${rel(x.dir)}/transcript.txt`).join('\n')}\nThen write the cuts and cards, and check them with: node scripts/th-build.mjs ${id}`);
