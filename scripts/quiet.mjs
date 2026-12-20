#!/usr/bin/env node
// Lists the real pauses in a piece of a clip, with the words around them, for picking a cut by hand ("12.34!" in the plan).
//   node scripts/quiet.mjs <clip> <from> <to> [limit in dB]
import {die} from './lib/tools.mjs';
import {clipInfo, needWords} from './lib/clips.mjs';
import {pauses} from './lib/sound.mjs';

const [name, a, b, lim] = process.argv.slice(2); if (!b) die('usage: node scripts/quiet.mjs <clip> <from> <to> [limit]');
const c = await clipInfo(name), W = needWords(c), limit = lim ? +lim : c.limit + 2, P = pauses(c.L, limit, 0.03, +a, +b);
console.log(`${c.file} ${a}-${b} s, quieter than ${limit.toFixed(0)} dB:`);
for (const [x, y] of P) {
  const m = (x + y) / 2, w1 = W.findLast((w) => (w.start + w.end) / 2 < m), w2 = W.find((w) => (w.start + w.end) / 2 >= m);
  console.log(`  ${x.toFixed(2)}-${y.toFixed(2)}  ${String(Math.round((y - x) * 1000)).padStart(4)} ms  ${Math.min(...c.L.slice(Math.round(x * 100), Math.round(y * 100))).toFixed(0)} dB   ...${w1?.text ?? '(start)'} | ${w2?.text ?? '(end)'}...`);
}
if (!P.length) console.log(`  none. The words run together here: leave the stumble in, or try a higher limit (${(limit + 6).toFixed(0)}).`);
