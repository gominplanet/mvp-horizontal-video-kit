// B-roll shots: where each one goes on the finished cut, and the rules every shot must pass.
import {clipPath, probe, rel} from './tools.mjs';
import {toOut, wordsOut} from './plan.mjs';
import {toks} from './compare.mjs';

export const OPENER_END = 6;
// how much of the planned words is really said between two moments (0 to 1)
const match = (want, words, a, b) => { const W = toks([{text: want}]).map((x) => x.t), S = new Set(toks(words.filter((w) => w.end > a + 0.05 && w.start < b - 0.05)).map((x) => x.t)); return W.length ? W.filter((x) => S.has(x)).length / W.length : 0; };
export function placeBroll(plan, c) {
  const shots = [], bad = [], log = [], cuts = c.keep.slice(1).map((k) => k.at), words = wordsOut(plan, c);
  (plan.broll ?? []).forEach((b, i) => {
    const n = `broll ${i + 1} (${b.file})`, file = clipPath(b.file), info = probe(file), p = toOut(c, b.clip ?? 0, parseFloat(b.at));
    if (!info.hasVideo) return bad.push(`${n}: no picture in this file`);
    if (!p.kept) return bad.push(`${n}: the moment it belongs to (${b.at} s) was cut out of the review`);
    let s = c.snap(p.t), e = c.snap(p.t + b.for);
    // a cut close by: start or end the shot on it, so the shot hides the jump
    // but never away from its words: the match with what is said comes first
    const near = (t) => cuts.filter((x) => Math.abs(x - t) <= 0.5).sort((x, y) => Math.abs(x - t) - Math.abs(y - t))[0];
    const hit = (x, y) => match(b.words, words, x, y);
    const ns = near(s); if (ns !== undefined && hit(ns, e) >= hit(s, e)) s = c.snap(ns);
    const ne = near(e); if (ne !== undefined && ne > s + 1 && hit(s, ne) >= hit(s, e)) e = c.snap(ne);
    const len = e - s, from = b.in ?? 0;
    if (from + len > info.duration - 0.02) return bad.push(`${n}: needs ${from.toFixed(1)}-${(from + len).toFixed(1)} s, but the file ends at ${info.duration.toFixed(1)} s. Start it earlier or make it shorter`);
    if (plan.opener && s < OPENER_END && !b.overOpener) return bad.push(`${n}: it would cover the opener (the first ${OPENER_END} s). Move it, or add "overOpener": true if the creator wants that`);
    if (e > c.total - 1) return bad.push(`${n}: it runs into the last second. The face carries the ending`);
    const o = shots.find((x) => x.to > s + 1e-6 && x.from < e - 1e-6); if (o) return bad.push(`${n}: overlaps broll ${o.i + 1}`);
    const twice = shots.find((x) => x.file === file && x.in < from + len && x.in + (x.to - x.from) > from); if (twice) return bad.push(`${n}: the same footage is already used in broll ${twice.i + 1}. Each shot is used once`);
    const fits = hit(s, e) >= 0.6, said = words.filter((w) => w.end > s + 0.05 && w.start < e - 0.05).map((w) => w.text).join(' ');
    shots.push({i, file, info, in: from, from: s, to: e, sound: b.sound ?? 0, fit: b.fit, shows: b.shows ?? '', words: b.words, said, fits});
    log.push(`${String(shots.length).padStart(2, '0')}  ${s.toFixed(2)}-${e.toFixed(2)}  ${rel(file)} from ${from.toFixed(1)} s  shows: ${b.shows ?? '(write what it shows)'}\n      matches: "${b.words}"\n      said during the shot: "${said}"${fits ? '' : '\n      <-- the words it matches are NOT said during this shot: move it'}`);
  });
  return {shots, bad, log};
}
