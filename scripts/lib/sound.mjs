// The sound of a clip as numbers: how loud it is every 10 ms, and where the real pauses are.
// Cuts are made from this, never from a transcript's word times.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {FFMPEG, die} from './tools.mjs';

// level in dB of every 10 ms of the file (48 kHz mono, RMS); -120 = digital silence
export const loudness = (file, {af = ''} = {}) => new Promise((res) => {
  const p = spawn(FFMPEG, ['-nostdin', '-hide_banner', '-nostats', '-loglevel', 'error', '-i', file, '-vn', '-map', '0:a:0', '-af', ['aresample=48000:async=1:first_pts=0', af].filter(Boolean).join(','), '-ac', '1', '-ar', '48000', '-f', 's16le', '-'], {stdio: ['ignore', 'pipe', 'pipe']});
  const N = 480, out = []; let sum = 0, n = 0, odd = null, err = '';
  p.stderr.on('data', (d) => { err += d; });
  p.stdout.on('data', (d) => {
    let b = odd ? Buffer.concat([odd, d]) : d; odd = null;
    if (b.length % 2) { odd = b.subarray(b.length - 1); b = b.subarray(0, b.length - 1); }
    for (let i = 0; i < b.length; i += 2) { const x = b.readInt16LE(i) / 32768; sum += x * x; if (++n === N) { out.push(sum > 0 ? Math.max(-120, 10 * Math.log10(sum / N)) : -120); sum = 0; n = 0; } }
  });
  p.on('close', (c) => (c === 0 ? res(out) : die(`couldn't read the sound of ${file}: ${err.trim().split(/\r?\n/).at(-1)}`)));
});
export const saveLoudness = (f, L) => fs.writeFileSync(f, L.map((v, i) => `${(i / 100).toFixed(2)}\t${v.toFixed(1)}`).join('\n') + '\n');
export const loadLoudness = (f) => fs.readFileSync(f, 'utf8').trim().split(/\r?\n/).map((l) => +l.split(/\s+/)[1]);

// The room's own level and the voice's level, from the quiet and the loud ends of the clip
export function levels(L) {
  const s = L.filter((v) => v > -119).sort((a, b) => a - b), at = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? -120;
  return {floor: at(0.06), voice: at(0.85)};
}
// Below this, a moment counts as a pause. -42 dB suits a quiet room with a clip-on mic (the kit's first 29 videos).
// A noisier room never gets that quiet, so the limit rises with it, but stays well under the voice.
export function quietLimit(L) {
  const {floor, voice} = levels(L);
  return Math.max(-42, Math.min(floor + 7, voice - 16));
}
// stretches quieter than the limit, at least `least` seconds long: [[from, to], ...]
export function pauses(L, limit, least = 0.1, from = 0, to = L.length / 100) {
  const out = []; let s = -1; const a = Math.max(0, Math.round(from * 100)), b = Math.min(L.length, Math.round(to * 100));
  for (let i = a; i <= b; i++) {
    const q = i < b && L[i] <= limit;
    if (q && s < 0) s = i;
    if (!q && s >= 0) { if ((i - s) / 100 >= least - 1e-6) out.push([s / 100, i / 100]); s = -1; }
  }
  return out;
}
