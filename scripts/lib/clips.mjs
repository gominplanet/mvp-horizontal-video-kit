// What the kit knows about each clip: size, loudness every 10 ms, word times. Kept in footage/.index/<clip>/.
import fs from 'node:fs';
import path from 'node:path';
import {INDEX, clipId, clipPath, die, probe, rel} from './tools.mjs';
import {loadLoudness, loudness, pauses, quietLimit, saveLoudness} from './sound.mjs';

const stamp = (f) => { const s = fs.statSync(f); return `${s.size}-${Math.round(s.mtimeMs)}`; };
export async function clipInfo(name) {
  const file = clipPath(name), id = clipId(file), dir = path.join(INDEX, id), f = path.join(dir, 'clip.json');
  let c = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
  const lf = path.join(dir, 'loudness.tsv'), wf = path.join(dir, 'words.json');
  if (!c || c.stamp !== stamp(file)) {                  // new, or a different file under the same name: start again
    if (c) fs.rmSync(dir, {recursive: true, force: true});
    fs.mkdirSync(dir, {recursive: true});
    c = {file: rel(file), stamp: stamp(file), ...probe(file)};
    const L = c.hasAudio ? await loudness(file) : [];
    c.limit = c.hasAudio ? +quietLimit(L).toFixed(1) : -42;
    saveLoudness(lf, L); fs.writeFileSync(f, JSON.stringify(c, null, 1));
  }
  return {...c, path: file, id, dir, L: c.hasAudio ? loadLoudness(lf) : [], words: fs.existsSync(wf) ? JSON.parse(fs.readFileSync(wf, 'utf8')).words : null};
}
export const needWords = (c) => c.words ?? die(`${c.file} isn't transcribed yet: node scripts/th-transcribe.mjs "${c.file.replace(/^footage\//, '')}"`);

// the transcript as Claude reads it: one line per phrase, with the real pauses between them
export function transcriptText(c, words, missed = []) {
  const P = pauses(c.L, c.limit, 0.12), f2 = (x) => x.toFixed(2), lines = []; let cur = null;
  // a word that lasts too long for its letters often hides a stumble whisper left out ("oatmeal" = "uh, uh, oatmeal")
  const long = (w) => (w.end - w.start > 0.3 + 0.07 * w.text.replace(/[^\p{L}\p{N}]/gu, '').length ? `${w.text}~${(w.end - w.start).toFixed(1)}s` : w.text);
  const gap = (a, b) => P.filter(([x, y]) => y > a - 0.03 && x < b + 0.03).reduce((m, p) => (!m || p[1] - p[0] > m[1] - m[0] ? p : m), null);
  words.forEach((w, i) => {
    const p = i ? gap(words[i - 1].end, w.start) : null;
    if (!cur || (p && p[1] - p[0] >= 0.35) || (/[.?!](~[\d.]+s)?$/.test(cur.t) && (p || cur.n > 8)) || cur.n > 40) { if (cur) lines.push(cur); cur = {s: w.start, e: w.end, t: long(w), n: 1, p}; }
    else { cur.e = w.end; cur.n++; cur.t += ' ' + long(w); }
  });
  if (cur) lines.push(cur);
  const all = [...lines.map((l) => ({at: l.s, t: `${l.p ? `        pause ${f2(l.p[0])}-${f2(l.p[1])} (${(l.p[1] - l.p[0]).toFixed(1)} s)\n` : ''}${f2(l.s)}-${f2(l.e)} | ${l.t}`})),
    ...missed.map(([a, b]) => ({at: a, t: `${f2(a)}-${f2(b)} | ?? sound here that isn't in the transcript (an "um", a repeat, a laugh or a noise)`}))].sort((x, y) => x.at - y.at);
  return `# ${c.file}  ${f2(c.duration)} s, ${words.length} words, quieter than ${c.limit} dB counts as a pause. word~0.9s = too long for its letters: a stumble may hide in it\n${all.map((l) => l.t).join('\n')}\n`;
}
