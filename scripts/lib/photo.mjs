// The photo finish for thumbnails: takes one real frame and makes it bright, clean and sharp, like a good photo.
// Only smooth light and colour moves over the whole picture, and one light sharpening. It never touches a face on its own:
// no skin smoothing, no cut-outs, no new background.
import fs from 'node:fs';
import path from 'node:path';
import {createCanvas} from '@napi-rs/canvas';
import {ffRaw, probe, tmpdir} from './tools.mjs';
import {hdrTable} from './picture.mjs';

// video brightness (gamma 2.4) to picture brightness (sRGB): keeps the shadows rich
const GAMMA = Float32Array.from({length: 65536}, (_, i) => { const l = (i / 65535) ** 2.4; return l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055; });
const W = 3840, H = 2160, N = W * H, GAM = 2.2, c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const FINISH = {ev: null, warm: 0.01, sat: 1.02, vib: 0.08, con: 0.03, toe: 0.01, knee: 0.7, sharp: 0.2, cool: 0.22};

function blur(s, w, h, sig) {                             // gaussian, edges repeated
  const r = Math.ceil(sig * 3), k = new Float32Array(2 * r + 1); let t = 0; for (let i = -r; i <= r; i++) t += k[i + r] = Math.exp(-i * i / (2 * sig * sig)); for (let i = 0; i < k.length; i++) k[i] /= t;
  const a = new Float32Array(s.length), b = new Float32Array(s.length), pad = new Float32Array(w + 2 * r);
  for (let y = 0; y < h; y++) { const o = y * w; pad.fill(s[o], 0, r); pad.set(s.subarray(o, o + w), r); pad.fill(s[o + w - 1], w + r); for (let x = 0; x < w; x++) { let v = 0; for (let i = 0; i <= 2 * r; i++) v += pad[x + i] * k[i]; a[o + x] = v; } }
  for (let y = 0; y < h; y++) { const o = y * w; for (let i = -r; i <= r; i++) { const p = Math.max(0, Math.min(h - 1, y + i)) * w, q = k[i + r]; for (let x = 0; x < w; x++) b[o + x] += a[p + x] * q; } }
  return b;
}

// one frame of a clip as 16-bit RGB at 3840x2160 (a 4K clip keeps all its detail)
async function grab(file, t) {
  const c = probe(file), dir = tmpdir('photo');
  const hdr = c.hdr ? `scale=in_color_matrix=bt2020:out_range=pc,format=gbrp16le,lut3d='${path.join(dir, hdrTable(c.hdr, dir)).replaceAll('\\', '/').replace(/:/g, '\\:')}':interp=tetrahedral,` : '';
  const m = !c.hdr && (!c.matrix || c.matrix === 'unknown') ? `:in_color_matrix=${c.height >= 720 ? 'bt709' : 'bt601'}` : '';
  const b = await ffRaw(['-ss', Math.max(0, t).toFixed(4), '-i', file, '-map', '0:v:0', '-frames:v', '1', '-an', '-vf', `${hdr}scale=${W}:${H}:force_original_aspect_ratio=increase:flags=bicubic+accurate_rnd+full_chroma_int${m}:out_range=pc,crop=${W}:${H},format=rgb48le`, '-f', 'rawvideo']);
  if (b.length !== N * 6) throw new Error(`no frame at ${t} s in ${path.basename(file)}`);
  return new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}

export async function photo(file, t, opts = {}) {
  const raw = await grab(file, t), o = {...FINISH, ...opts}, R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N); let mean = 0;
  for (let i = 0; i < N; i++) { R[i] = GAMMA[raw[i * 3]]; G[i] = GAMMA[raw[i * 3 + 1]]; B[i] = GAMMA[raw[i * 3 + 2]]; if (i % 16 === 0) mean += 0.2126 * R[i] + 0.7152 * G[i] + 0.0722 * B[i]; }
  mean /= N / 16;
  const ev = o.ev ?? Math.max(0.05, Math.min(0.85, 0.37 + (0.39 - mean) * 1.6));      // a dark frame gets more light, a bright one less
  // a curve that is straight up to the knee, then rolls gently into white, as film does
  const {knee, con, toe, warm, sat, vib, cool} = o, lift = 2 ** (ev / GAM), p1 = 1 / (1 - Math.exp(-(lift - knee) / (1 - knee)));
  const T = new Float32Array(4097); for (let i = 0; i <= 4096; i++) { let x = i / 2048; if (x > knee) x = knee + (1 - knee) * (1 - Math.exp(-(x - knee) / (1 - knee))) * p1; x += con * (x - 0.45) * 4 * x * (1 - x); T[i] = x + toe * (1 - x) ** 3; }
  const curve = (v) => { const q = Math.min(4095.99, Math.max(0, v) * 2048), k = q | 0; return T[k] + (T[k + 1] - T[k]) * (q - k); };
  // coloured light tubes film as flat cyan; give them back their bright core
  let tubes = 0; const w2 = W / 4, h2 = H / 4, tube = new Float32Array(w2 * h2);
  const isTube = (i) => c01((B[i] - 0.85) / 0.1) * c01((B[i] - R[i] - 0.5) / 0.2) * c01((G[i] - 0.55) / 0.2);
  for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const v = isTube((y * 4 + 2) * W + x * 4 + 2); tube[y * w2 + x] = v; if (v > 0.5) tubes++; }
  const core = tubes > 60 ? blur(tube, w2, h2, 2.25) : null;
  for (let i = 0; i < N; i++) {
    let r = R[i] * lift * (1 + warm), g = G[i] * lift, b = B[i] * lift * (1 - warm); const w0 = core ? 0.5 * core[((i / W | 0) >> 2) * w2 + ((i % W) >> 2)] ** 3 * isTube(i) : 0;
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b, q = curve(l) / Math.max(1e-4, l);
    r = curve(r) * 0.6 + r * q * 0.4; g = curve(g) * 0.6 + g * q * 0.4; b = curve(b) * 0.6 + b * q * 0.4;
    const m = 0.2126 * r + 0.7152 * g + 0.0722 * b, mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx > 1e-4 ? (mx - mn) / mx : 0;
    const blue = c01((b - Math.max(r, g * 0.9)) / Math.max(0.04, mx) * 2.2), vs = (sat + vib * (1 - s)) * (1 - cool * blue);
    r = m + (r - m) * vs; g = m + (g - m) * vs; b = m + (b - m) * vs;
    if (w0) { r += (1 - r) * w0; g += (1 - g) * w0 * 0.9; b += (1 - b) * w0; }
    const hi = Math.max(r, g, b); if (hi > 1) { const y = Math.min(1, 0.2126 * r + 0.7152 * g + 0.0722 * b), k = (1 - y) / Math.max(1e-4, hi - y); r = y + (r - y) * k; g = y + (g - y) * k; b = y + (b - y) * k; }
    R[i] = Math.max(0, r); G[i] = Math.max(0, g); B[i] = Math.max(0, b);
  }
  // one light, fine sharpening of the brightness only, limited so it makes no halos
  const L = new Float32Array(N); for (let i = 0; i < N; i++) L[i] = 0.2126 * R[i] + 0.7152 * G[i] + 0.0722 * B[i];
  const S = blur(L, W, H, 1.5), cv = createCanvas(W, H), x = cv.getContext('2d'), im = x.createImageData(W, H), d = im.data; let seed = 12345;
  for (let i = 0; i < N; i++) {
    const e = 0.045 * Math.tanh(o.sharp * (L[i] - S[i]) / 0.045), q = (L[i] + e + 0.01) / (L[i] + 0.01); seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const n = ((seed >>> 16) / 65535 - 0.5) * 0.9 + 0.5;
    d[i * 4] = Math.min(255, R[i] * q * 255 + n); d[i * 4 + 1] = Math.min(255, G[i] * q * 255 + n); d[i * 4 + 2] = Math.min(255, B[i] * q * 255 + n); d[i * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return {canvas: cv, ev: +ev.toFixed(2), mean: +mean.toFixed(2)};
}
export const savePhoto = (p, f) => { fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, p.canvas.toBuffer('image/png')); };
