#!/usr/bin/env node
// Checks an edit's plan and shows what the video will be, without rendering anything (a second or two).
//   node scripts/th-build.mjs <edit>          e.g. "olive-oil-B0XXXXXXXX"
// Shows every cut and where it really landed, the text as it will be heard, the card times and the B-roll matches.
import fs from 'node:fs';
import path from 'node:path';
import {die, rel} from './lib/tools.mjs';
import {cut, placeCards, readPlan, wordsOut} from './lib/plan.mjs';
import {placeBroll} from './lib/broll.mjs';

export async function build(id) {
  const plan = await readPlan(id), c = cut(plan), cards = placeCards(plan, c), broll = placeBroll(plan, c), dir = path.join(plan.dir, 'build');
  if (broll.bad.length) die(`B-roll that can't be used as planned:\n  ${broll.bad.join('\n  ')}`);
  fs.mkdirSync(dir, {recursive: true});
  const words = wordsOut(plan, c), joins = c.keep.slice(1).map((k) => k.at); let j = 0, reads = '';
  for (const w of words) { while (j < joins.length && w.start >= joins[j] - 0.02) reads += `\n// cut at ${joins[j++].toFixed(2)}\n`; reads += w.text + ' '; }
  const tail = c.total - (words.at(-1)?.end ?? 0), notes = [];
  if (tail < 0.35) notes.push(`The video ends ${Math.max(0, tail).toFixed(2)} s after the last word. Leave about 0.5 s.`);
  if (words.length && words[0].start > 0.6) notes.push(`The first word comes ${words[0].start.toFixed(1)} s in. Start closer to it.`);
  for (const x of cards.cards) { const n = x.text.trim().split(/\s+/).length; if (n > 6 || x.text.length > 34) notes.push(`Card ${x.n} is long (${n} words), so it is drawn smaller. Two to five words read best.`); }
  if (cards.cards.length && !plan.facts?.length) notes.push('"facts" is empty: write where each card was confirmed (the listing or the brand\'s page).');
  const t = {name: plan.name, rate: c.rate, total: c.total, keep: c.keep, joins, opener: plan.opener, cards: cards.cards, words, cuts: c.log, broll: broll.shots.map(({info, ...s}) => s)};
  fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify(t, null, 1));
  const report = [`${plan.name}: ${c.total.toFixed(2)} s from ${plan.clips.reduce((s, x) => s + x.duration, 0).toFixed(2)} s, ${joins.length} cuts, ${cards.cards.length} cards, ${broll.shots.length} B-roll shots, ${c.rate} fps`,
    '\nCUTS', ...c.log.map((l) => l.text), '\nCARDS', ...(cards.log.length ? cards.log : ['none']), ...(broll.log.length ? ['\nB-ROLL', ...broll.log] : []), '\nHOW IT READS', reads.trim(), ...(notes.length ? ['\nNOTES', ...notes] : [])].join('\n');
  fs.writeFileSync(path.join(dir, 'report.txt'), report + '\n');
  return {plan, c, cards: cards.cards, broll: broll.shots, dir, report, timeline: t};
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const id = process.argv[2]; if (!id) die('usage: node scripts/th-build.mjs <edit>');
  const b = await build(id); console.log(b.report); console.log(`\nsaved in ${rel(b.dir)}/report.txt`);
}
