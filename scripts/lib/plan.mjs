// Reads an edit's plan.json, checks it, and works out where everything lands after the cuts.
import fs from 'node:fs';
import path from 'node:path';
import {EDITS, die, rel, settings} from './tools.mjs';
import {clipInfo, needWords} from './clips.mjs';
import {snapCuts} from './snap.mjs';

export const editDir = (id) => { const d = [path.join(EDITS, id), path.resolve(id)].find((p) => fs.existsSync(path.join(p, 'plan.json'))); return d ?? die(`no plan.json in edits/${id}. Start one with: node scripts/edit-setup.mjs "Product name - ASIN" <clip>`); };
const num = (v) => parseFloat(v);

export async function readPlan(id) {
  const dir = editDir(id), f = path.join(dir, 'plan.json'); let p;
  try { p = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { die(`${rel(f)} can't be read: ${e.message}`); }
  const bad = [], say = (m) => bad.push(m);
  if (!p.name || /[\\/:*?"<>|]/.test(p.name)) say(`"name" must be the product name and ASIN, without any of \\ / : * ? " < > | (join two ASINs with " - ")`);
  if (!p.clips?.length) say('"clips" is empty'); if (!p.keep?.length) say('"keep" is empty');
  if (bad.length) die(`${rel(f)}:\n  ${bad.join('\n  ')}`);
  const clips = []; for (const c of p.clips) { const x = await clipInfo(c); if (!x.hasVideo || !x.hasAudio) die(`${x.file} has no ${x.hasVideo ? 'sound' : 'picture'}`); clips.push(x); }
  p.keep.forEach((k, i) => {
    const c = clips[k.clip ?? 0], a = num(k.from), b = num(k.to), prev = p.keep[i - 1];
    if (!c) return say(`keep ${i + 1}: there is no clip ${k.clip}`);
    if (!(b > a)) say(`keep ${i + 1}: "to" (${k.to}) must be later than "from" (${k.from})`);
    if (b > c.duration + 0.05) say(`keep ${i + 1}: ${k.to} is past the end of ${c.file} (${c.duration.toFixed(2)} s)`);
    if (prev && (prev.clip ?? 0) === (k.clip ?? 0) && a < num(prev.to)) say(`keep ${i + 1} starts before keep ${i} ends`);
  });
  const what = (x, i, n) => { if (!clips[x.clip ?? 0]) say(`${n} ${i + 1}: there is no clip ${x.clip}`); if (!(num(x.at) >= 0)) say(`${n} ${i + 1}: "at" is missing`); };
  (p.cards ?? []).forEach((x, i) => { what(x, i, 'card'); if (!x.text) say(`card ${i + 1} has no text`); });
  (p.broll ?? []).forEach((x, i) => { what(x, i, 'broll'); if (!x.file) say(`broll ${i + 1} has no file`); if (!(x.for > 0)) say(`broll ${i + 1}: "for" (seconds on screen) is missing`); if (!x.words) say(`broll ${i + 1}: write the words it matches in "words"`); });
  if (bad.length) die(`${rel(f)}:\n  ${bad.join('\n  ')}`);
  return {...p, id: path.basename(dir), dir, clips, opener: p.opener === undefined ? settings.opener : p.opener};
}

// frame grid of the finished video: the frame rate of the clip that fills most of it
export function grid(plan) {
  const t = plan.clips.map(() => 0); for (const k of plan.keep) t[k.clip ?? 0] += num(k.to) - num(k.from);
  const [n, d] = plan.clips[t.indexOf(Math.max(...t))].fps;
  return {rate: `${n}/${d}`, f: d / n, snap: (x) => Math.round(x * n / d) * d / n};
}

// snap every cut into a real pause, clip by clip, then to whole frames
export function cut(plan) {
  const g = grid(plan), keep = [], log = []; let run = [];
  const flush = (ending = false) => {
    if (!run.length) return; const c = plan.clips[run[0].clip ?? 0];
    const r = snapCuts(run, c.L, needWords(c), {limit: c.limit, ending}); log.push({kind: 'clip', text: `# ${c.file}`}, ...r.log);
    keep.push(...r.keep.map((k) => ({clip: run[0].clip ?? 0, from: g.snap(k.from), to: Math.min(g.snap(k.to), Math.floor(c.duration / g.f) * g.f)}))); run = [];
  };
  for (const k of plan.keep) { if (run.length && (run[0].clip ?? 0) !== (k.clip ?? 0)) flush(); run.push(k); } flush(true);
  let t = 0; for (const k of keep) { k.at = t; t += k.to - k.from; }
  return {keep, log, total: t, ...g};
}
// a moment in a camera file -> the same moment in the finished video (if it was cut out: the next kept moment)
export function toOut(c, clip, t) {
  const k = c.keep.find((x) => x.clip === clip && t >= x.from && t < x.to); if (k) return {t: k.at + t - k.from, kept: true};
  const n = c.keep.find((x) => x.clip === clip && x.from > t); return {t: n ? n.at : c.total, kept: false};
}

// card times: never before the opener has gone, 0.5 s apart, off 0.4 s before the end; one with under 2 s of room is skipped
export function placeCards(plan, c) {
  const out = [], log = []; let free = plan.opener ? 5.9 : 0.5;
  for (const x of plan.cards ?? []) {
    const p = toOut(c, x.clip ?? 0, num(x.at)), s = Math.max(p.t, free + 0.5), e = Math.min(s + (x.for ?? 4), c.total - 0.4);
    if (e - s < 2) { log.push(`SKIP   "${x.text}": no room (under 2 s)`); continue; }
    const n = String(out.length + 1).padStart(2, '0'), late = s - p.t;
    out.push({n, text: x.text, from: s, to: e}); free = e;
    log.push(`${n}  ${s.toFixed(2)}-${e.toFixed(2)}  ${x.text}${p.kept ? '' : '   <-- its moment was cut out: check it'}${late > 1.5 ? `   <-- ${late.toFixed(1)} s after its words: check it` : ''}`);
  }
  return {cards: out, log};
}
// the words that are left after the cuts, with their times in the finished video
export function wordsOut(plan, c) {
  return c.keep.flatMap((k) => plan.clips[k.clip].words.filter((w) => (w.start + w.end) / 2 >= k.from && (w.start + w.end) / 2 < k.to).map((w) => ({text: w.text, start: k.at + w.start - k.from, end: k.at + w.end - k.from})));
}
