// Speech to text on this computer with whisper.cpp (free, nothing is uploaded), with word times corrected against the sound.
//
// Whisper's own word times can be a second off, which would cut words in half. So:
//   1. the sound is split into stretches of 5 to 14 s, always in the middle of a real pause (measured, not guessed);
//   2. whisper hears each stretch on its own and gives an alignment time for every piece of a word;
//   3. each word that follows a pause starts where the sound starts again, and each word before a pause ends where it stops.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {AGAIN, MODEL, WHISPER, die, ffAsync, pool, tmpdir} from './tools.mjs';
import {pauses, quietLimit} from './sound.mjs';

// Whisper tidies up speech: without this hint it leaves out "um" and repeated words, which are what an edit looks for.
const HINT = "Um, so, uh, I, I mean, you know... It's, it's got a, uh, a really n- nice, like, feel to it.";
const NOISE = /^[[(♪*].*[\])♪*]$/;                       // [MUSIC], (laughs)
const INVENTED = /^(thank you\.?|thanks for watching[.!]?|you\.?|bye\.?|\.+)$/i;   // what whisper writes over silence

export function stretches(L, limit) {
  const total = L.length / 100, P = pauses(L, limit, 0.16), edges = [0]; let t = 0;
  while (total - t > 14) {
    const c = P.filter(([a, b]) => (a + b) / 2 >= t + 5 && (a + b) / 2 <= t + 14);
    t = c.length ? c.reduce((m, p) => (p[1] - p[0] > m[1] - m[0] ? p : m)).reduce((a, b) => a + b) / 2 : quietest(L, t + 8, t + 14);
    edges.push(t);
  }
  return [...edges, total].slice(1).map((b, i) => [edges[i], b]);
}
const quietest = (L, a, b) => { let k = Math.round(a * 100); for (let i = k; i < Math.min(L.length, b * 100); i++) if (L[i] < L[k]) k = i; return k / 100; };

// words of a sound file: [{text, start, end}], times in seconds of the file
export async function hear(file, L, {language = 'en', names = '', hint = true} = {}) {
  if (!WHISPER) die(`whisper isn't installed: ${AGAIN}.`);
  if (!fs.existsSync(MODEL)) die(`the speech model is missing: ${AGAIN}.`);
  const limit = quietLimit(L), tmp = tmpdir('hear'), all = path.join(tmp, 'all.wav');
  const parts = stretches(L, limit).filter(([a, b]) => L.slice(Math.round(a * 100), Math.round(b * 100)).some((v) => v > limit + 6));
  if (!parts.length) return [];
  await ffAsync(['-y', '-i', file, '-vn', '-map', '0:a:0', '-af', 'aresample=48000:async=1:first_pts=0', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', all]);
  const o = {prompt: [hint && language === 'en' ? HINT : '', names].filter(Boolean).join(' '), language, all, tmp}, words = retime(await listen(parts, 'p', o), parts, L, limit);
  return again(words, L, limit, o);
}

// whisper sometimes stops before the end of a stretch ("thank you for watching" is a favourite), so every sound that got no
// word is heard a second time, on its own
export async function again(words, L, limit, o) {
  const gaps = unheard(words, L, limit).filter(([a, b]) => b - a >= 0.25).map(([a, b]) => { const p = words.findLast((w) => w.start < a), n = words.find((w) => w.start > a); return [Math.max(p?.end ?? 0, a - 0.3), Math.min(n?.start ?? L.length / 100, b + 0.3)]; }).filter(([a, b]) => b - a >= 0.25);
  if (!gaps.length) return words;
  const ends = gaps.findIndex(([a]) => !words.some((w) => w.start > a)), trust = ends < 0 ? gaps.length : ends;                // after the last word, "thank you" is really said
  const more = retime((await listen(gaps, 'g', o, trust)).filter((w) => w.a < gaps[w.part][1]), gaps, L, limit);
  return [...words, ...more].sort((x, y) => x.start - y.start);
}

// whisper's words for some stretches of the sound, each heard on its own: [{text, a, b, part}]
async function listen(parts, tag, {prompt, language, all, tmp}, trust = parts.length) {
  const wav = (i) => path.join(tmp, `${tag}${String(i).padStart(4, '0')}.wav`);
  await pool(parts, 6, ([a, b], i) => ffAsync(['-y', '-ss', a.toFixed(3), '-t', (b - a).toFixed(3), '-i', all, '-af', 'apad=pad_dur=0.3', '-c:a', 'pcm_s16le', wav(i)]));
  // one whisper run for all stretches: the model is loaded once
  const noFlash = /-nfa\b/.test(((h) => h.stdout + h.stderr)(spawnSync(WHISPER, ['--help'], {encoding: 'utf8'}))) ? ['-nfa'] : [];   // word times need it; older versions don't have it
  const base = ['-m', MODEL, '-l', language, '-np', '-ojf', '-dtw', 'large.v3.turbo', ...noFlash, '-mc', '0', ...(prompt ? ['--prompt', prompt] : [])];
  const run = (ids, extra = []) => spawnSync(WHISPER, [...base, ...extra, ...ids.flatMap((i) => ['-f', wav(i), '-of', wav(i).slice(0, -4)])], {encoding: 'utf8', maxBuffer: 1 << 28});
  const todo = () => parts.map((_, i) => i).filter((i) => !fs.existsSync(wav(i).slice(0, -4) + '.json'));
  let r; for (const extra of [[], [], ['-ng']]) { const ids = todo(); if (!ids.length) break; r = run(ids, extra); }   // it sometimes fails on a busy graphics chip
  if (todo().length) die(`whisper failed: ${(r.error?.message ?? r.stderr ?? '').trim().split(/\r?\n/).slice(-3).join(' / ')}`);
  const raw = [];
  parts.forEach(([a, b], i) => {
    const segs = JSON.parse(fs.readFileSync(wav(i).slice(0, -4) + '.json', 'utf8')).transcription ?? [], words = [];
    for (const s of segs) for (const x of s.tokens ?? []) {
      const t = x.text; if (/^\[_/.test(t) || !t.trim()) continue;
      const at = Math.min(b, a + (x.t_dtw >= 0 ? x.t_dtw / 100 : x.offsets.from / 1000));
      if (/^\s/.test(t) || !words.length) words.push({text: t.trim(), a: at, b: at, part: i}); else { const w = words.at(-1); w.text += t; if (/[\p{L}\p{N}]/u.test(t)) w.b = at; }
    }
    const text = words.map((w) => w.text).join(' ');
    if ((i >= trust || !INVENTED.test(text)) && !NOISE.test(text)) raw.push(...words.filter((w) => /[\p{L}\p{N}]/u.test(w.text) && !NOISE.test(w.text)));
  });
  return raw;
}

// put word edges on the sound: a = whisper's time for the first piece of the word, b = for its last piece
export function retime(raw, parts, L, limit) {
  const out = raw.map((w) => ({...w})), total = L.length / 100;
  out.forEach((w, i) => {
    const [from] = parts[w.part], first = i === 0 || out[i - 1].part !== w.part;
    const before = first ? from : out[i - 1].b;
    // the last real pause between the word before and this one; a short gap counts only right after the word before
    let p = pauses(L, limit, 0.12, before, w.a + 0.02).at(-1);
    if (!p) p = pauses(L, limit, 0.05, before, w.a + 0.02).find(([a]) => a - before <= 0.2);
    w.start = p ? p[1] : first ? Math.max(from, w.a - 0.12) : Math.min(before + 0.08, Math.max(before + 0.02, w.a - 0.04));
  });
  out.forEach((w, i) => {
    const next = out[i + 1], end = Math.min(next ? next.start : total, w.b + 1.2), stop = pauses(L, limit, 0.05, w.b, end + 0.02)[0];
    w.end = Math.max(w.start + 0.05, Math.min(end, stop ? stop[0] : next && next.start - w.b < 0.5 ? next.start : w.b + 0.35));
  });
  // a word with only silence under it was made up, or whisper lost its place; unheard() then shows the sound without a word
  const heard = (w) => { for (let i = Math.max(0, Math.round((w.start - 0.05) * 100)); i < Math.min(L.length, (w.end + 0.05) * 100); i++) if (L[i] > limit + 2) return true; return false; };
  return out.filter(heard).map((w) => ({text: w.text, start: +w.start.toFixed(2), end: +w.end.toFixed(2)}));
}

// sound that is as loud as the voice but has no word on it: something whisper left out (a stammer, an "um", a laugh, a noise)
export function unheard(words, L, limit) {
  const on = new Uint8Array(L.length); for (const w of words) on.fill(1, Math.max(0, Math.round((w.start - 0.05) * 100)), Math.round((w.end + 0.08) * 100));
  const out = []; let s = -1;
  for (let i = 0; i <= L.length; i++) {
    const q = i < L.length && !on[i] && L[i] > limit + 8;
    if (q) { if (s < 0) s = i; else if (out.open && i - out.open > 12) { out.push([s, out.open]); s = i; } out.open = i; }
    else if (s >= 0 && (i === L.length || i - out.open > 12)) { out.push([s, out.open]); s = -1; }
  }
  return out.filter(([a, b]) => b - a >= 18).map(([a, b]) => [a / 100, b / 100]);
}
