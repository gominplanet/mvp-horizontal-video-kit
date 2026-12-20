#!/usr/bin/env node
// Writes down what is said in each clip, with word times you can cut by. Runs on this computer; nothing is uploaded.
//   node scripts/th-transcribe.mjs <clip> [<clip> ...]      one or more clips in footage/ (or --all)
//   node scripts/th-transcribe.mjs <clip> --words <file>    use a transcript from ElevenLabs (its words.json) instead
//   --names "Olivie, hydroxytyrosol"   brand names and odd words, to help the spelling      --again   redo it
// Result: footage/.index/<clip>/transcript.txt (read this) and words.json.
import fs from 'node:fs';
import path from 'node:path';
import {FOOTAGE, VIDEO, die, rel, settings} from './lib/tools.mjs';
import {clipInfo, transcriptText} from './lib/clips.mjs';
import {hear, retime, unheard} from './lib/whisper.mjs';

const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; }, flag = (n) => { const i = args.indexOf(n); return i >= 0 && !!args.splice(i, 1); };
const names = opt('--names') ?? '', from = opt('--words'), again = flag('--again'), start = +(opt('--from') ?? 0);
const clips = flag('--all') ? fs.readdirSync(FOOTAGE).filter((f) => VIDEO.test(f)) : args;
if (!clips.length) die('usage: node scripts/th-transcribe.mjs <clip> [...]   (or --all)');
if (from && clips.length !== 1) die('--words is for one clip at a time');
for (const name of clips) {
  const c = await clipInfo(name), t0 = Date.now();
  if (!c.hasAudio) { console.log(`${c.file}: no sound, skipped`); continue; }
  if (c.words && !again && !from) { console.log(`${c.file}: already done -> ${rel(c.dir)}/transcript.txt`); continue; }
  let words, source = 'whisper.cpp large-v3-turbo, on this computer';
  if (from) {                                             // ElevenLabs: {words: [{text, start, end, type}]}; its times run about 0.1 s late
    const W = JSON.parse(fs.readFileSync(from, 'utf8')).words.filter((w) => w.type === undefined || w.type === 'word').filter((w) => w.start >= start - 0.5 && w.start < start + c.duration + 0.5);
    words = retime(W.map((w) => ({text: w.text, a: Math.max(0, w.start - start - 0.02), b: Math.max(0, w.end - start - 0.14), part: 0})).map((w) => ({...w, b: Math.max(w.a, w.b)})), [[0, c.duration]], c.L, c.limit); source = 'ElevenLabs';
  } else words = await hear(c.path, c.L, {language: settings.language, names});
  const missed = unheard(words, c.L, c.limit);
  fs.writeFileSync(path.join(c.dir, 'words.json'), JSON.stringify({source, words, missed}));
  fs.writeFileSync(path.join(c.dir, 'transcript.txt'), transcriptText(c, words, missed));
  console.log(`${c.file}: ${words.length} words, ${missed.length} sounds without a word, ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${rel(c.dir)}/transcript.txt`);
}
