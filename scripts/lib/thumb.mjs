// Draws a thumbnail: one whole real frame, a slanted white and yellow title with a thick black outline, and small badges.
// Everything is measured on a 1920x1080 picture and drawn at twice that size.
import {createCanvas} from '@napi-rs/canvas';
import './draw.mjs';

const K = 2, INK = '#0a0a12', COL = {yellow: '#ffe21a', white: '#ffffff', red: '#e0231c', black: INK}, WDTH = 72;
const scratch = createCanvas(8, 8).getContext('2d');
const font = (c, s) => { c.font = `900 ${s}px KitTitle`; c.fontVariationSettings = `'wdth' ${WDTH}`; c.wordSpacing = `${(s * 0.07).toFixed(2)}px`; };
const width = (t) => { font(scratch, 100); return scratch.measureText(t).width; };
const CAP = (() => { font(scratch, 100); return scratch.measureText('H').actualBoundingBoxAscent / 100; })();
const rgb = (h) => { h = (COL[h] ?? h).replace('#', ''); if (h.length === 3) h = [...h].map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')})`; };
const rad = (d) => d * Math.PI / 180;

// draws fn on its own layer and puts it on the picture with a soft shadow
function layer(c, {blur, alpha, dy}, fn) {
  const a = createCanvas(1920 * K, 1080 * K), x = a.getContext('2d'); x.scale(K, K); fn(x);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.shadowColor = `rgba(0,0,0,${alpha})`; c.shadowBlur = blur * 2 * K; c.shadowOffsetY = dy * K; c.drawImage(a, 0, 0); c.restore();
  return a;
}
const skew = (c, d) => c.transform(1, 0, Math.tan(rad(d)), 1, 0, 0);
// each line is as wide as asked (w); `max` limits the height of its capitals
const lay = (lines, w0) => lines.map((l) => { const w = l.w ?? w0; let fs = 100 * w / width(l.t); if (l.max && fs * CAP > l.max) fs = l.max / CAP; return {...l, fs, cap: CAP * fs, ww: width(l.t) * fs / 100}; });

function title(c, o) {
  const L = lay(o.lines, o.w), gap = o.gap ?? 26, sw = o.outline ?? 30; let y = 0;
  for (const l of L) { l.y = y + l.cap; l.x = (l.dx ?? 0) + (o.align === 'center' ? (o.w - l.ww) / 2 : o.align === 'right' ? o.w - l.ww : 0); y += l.cap + gap; }
  return layer(c, {blur: 14, alpha: 0.55, dy: 10}, (x) => {
    x.translate(o.x, o.y); x.rotate(rad(o.turn ?? -4)); x.lineJoin = 'round';
    const each = (fn) => { for (const l of L) { x.save(); x.translate(l.x, l.y); skew(x, o.slant ?? -9); font(x, l.fs); fn(l); x.restore(); } };
    each((l) => { x.fillStyle = x.strokeStyle = INK; x.lineWidth = sw; for (let i = 9; i > 0; i -= 3) { x.save(); x.translate(i * 0.8, i); x.strokeText(l.t, 0, 0); x.fillText(l.t, 0, 0); x.restore(); } });
    each((l) => { const col = COL[l.c] ?? l.c ?? COL.white, g = x.createLinearGradient(0, -0.95 * l.fs, 0, 0.21 * l.fs); g.addColorStop(0.25, mix(col, '#ffffff', 0.12)); g.addColorStop(0.95, mix(col, '#000000', col === COL.white ? 0.10 : 0.14)); x.fillStyle = g; x.fillText(l.t, 0, 0); });
  });
}
function words(x, o, w0) {
  const L = lay(o.lines, w0), gap = 12; let y = -(L.reduce((s, l) => s + l.cap, 0) + gap * (L.length - 1)) / 2;
  for (const l of L) { y += l.cap; x.save(); x.translate(0, y); skew(x, -8); font(x, l.fs); x.fillStyle = l.c ? COL[l.c] ?? l.c : '#111'; x.fillText(l.t, -l.ww / 2, 0); x.restore(); y += gap; }
}
function burst(c, o) {
  const rx = o.r, ry = o.ry ?? o.r * 0.65, n = 18;
  return layer(c, {blur: 10, alpha: 0.5, dy: 8}, (x) => {
    x.translate(o.x, o.y); x.rotate(rad(o.turn ?? -8)); x.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n, q = i % 2 ? 0.8 : 1; x.lineTo(Math.cos(a) * rx * q, Math.sin(a) * ry * q); } x.closePath(); x.fillStyle = COL[o.c] ?? o.c ?? '#ffe600'; x.fill(); words(x, o, rx * 1.35);
  });
}
function seal(c, o) {
  const R = o.r, n = 26, A = ['#fff3b0', '#e8b53a', '#b87a12'];
  return layer(c, {blur: 12, alpha: 0.55, dy: 10}, (x) => {
    x.translate(o.x, o.y); x.rotate(rad(o.turn ?? -8)); const g = x.createLinearGradient(-R, -R, R, R); A.forEach((a, i) => g.addColorStop(i / 2, a)); x.beginPath(); x.moveTo(R, 0);
    for (let i = 0; i < n; i++) { const b = 2 * Math.PI * (i + 1) / n, m = 2 * Math.PI * (i + 0.5) / n; x.quadraticCurveTo(Math.cos(m) * R * 1.13, Math.sin(m) * R * 1.13, Math.cos(b) * R, Math.sin(b) * R); } x.closePath(); x.fillStyle = g; x.fill(); x.strokeStyle = '#5d3a05'; x.lineWidth = 4; x.stroke();
    x.beginPath(); x.arc(0, 0, R * 0.86, 0, 7); x.strokeStyle = '#7a4d08'; x.lineWidth = 5; x.stroke(); words(x, o, R * 1.5);
  });
}
function label(c, o) {
  const L = lay(o.lines, o.w - 60), h = o.h ?? L.reduce((s, l) => s + l.cap, 0) + 12 * (L.length - 1) + 44;
  return layer(c, {blur: 10, alpha: 0.45, dy: 8}, (x) => { x.translate(o.x, o.y); x.rotate(rad(o.turn ?? -3)); x.beginPath(); x.roundRect(-o.w / 2, -h / 2, o.w, h, 18); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#111'; x.lineWidth = 7; x.stroke(); words(x, o, o.w - 60); });
}
// a round close-up from another real frame of the same review: cx, cy, cr = the circle in that frame
function circle(c, o, photos) {
  const b = 11, q = 7, r = o.r, k = r / o.cr;
  return layer(c, {blur: 16, alpha: 0.55, dy: 12}, (x) => {
    x.translate(o.x, o.y); for (const [R, col] of [[r + b + q, COL.yellow], [r + b, '#fff']]) { x.beginPath(); x.arc(0, 0, R, 0, 7); x.fillStyle = col; x.fill(); }
    x.beginPath(); x.arc(0, 0, r, 0, 7); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(photos(o), -o.cx * k, -o.cy * k, 1920 * k, 1080 * k);
  });
}
function grain(c, a) {
  const g = createCanvas(2880, 1620), x = g.getContext('2d'), im = x.createImageData(2880, 1620), d = im.data; let s = 7; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 8) / 16777216; };
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = 128 + ((rnd() + rnd() + rnd()) / 3 - 0.5) * 255; d[i + 3] = 255; } x.putImageData(im, 0, 0);
  c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'overlay'; c.drawImage(g, 0, 0, 1920, 1080); c.restore();
}
// where the ink of a layer is, on the 1920x1080 picture (half the opacity or more)
function bounds(a) {
  const s = createCanvas(480, 270), x = s.getContext('2d'); x.drawImage(a, 0, 0, 480, 270); const d = x.getImageData(0, 0, 480, 270).data; let l = 480, t = 270, r = -1, b = -1;
  for (let i = 0; i < 480 * 270; i++) if (d[i * 4 + 3] > 127) { const X = i % 480, Y = i / 480 | 0; l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); b = Math.max(b, Y); }
  return r < 0 ? null : [l * 4, t * 4, (r + 1) * 4, (b + 1) * 4];
}
const DRAW = {title, burst, seal, label, circle};
export function draw(th, photos) {
  const cv = createCanvas(1920 * K, 1080 * K), c = cv.getContext('2d'), z = th.zoom ?? 1, boxes = []; c.scale(K, K); c.imageSmoothingQuality = 'high';
  c.drawImage(photos(th), -(th.ox ?? 0) * z, -(th.oy ?? 0) * z, 1920 * z, 1080 * z); grain(c, 0.16);
  for (const o of th.items ?? []) { if (!DRAW[o.kind]) throw new Error(`unknown item "${o.kind}" (use title, burst, seal, label or circle)`); boxes.push({kind: o.kind, box: bounds(DRAW[o.kind](c, o, photos))}); }
  return {canvas: cv, boxes};
}
