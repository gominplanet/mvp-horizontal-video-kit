// Draws the disclosure opener and the title cards as see-through pictures. All positions are for a 1920x1080 frame:
// everything sits in the lower left, 90 px from the left and 80 px from the bottom, so it never covers the presenter.
import fs from 'node:fs';
import path from 'node:path';
import {createCanvas, GlobalFonts} from '@napi-rs/canvas';
import {FONTS} from './tools.mjs';

GlobalFonts.registerFromPath(path.join(FONTS, 'OpenSans.ttf'), 'KitSans');
GlobalFonts.registerFromPath(path.join(FONTS, 'Archivo.ttf'), 'KitTitle');
export const YEL = '#FFD814', ORG = '#FF9900', X0 = 90;

const HEAD = {w: 800, s: 64, x: 100}, LINE = {w: 400, s: 32, x: 98}, CARD = {w: 700, s: 36, x: 96}, NUM = {w: 800, s: 24, x: 100};
const set = (c, f, s = f.s) => { c.font = `${f.w} ${s}px KitSans`; c.fontVariationSettings = `'wdth' ${f.x}`; };
const scratch = createCanvas(8, 8).getContext('2d');
// ink width, left bearing and height of capitals, so text can be placed by what is really drawn
const ink = (f, t, s) => { set(scratch, f, s); const m = scratch.measureText(t); return {w: m.actualBoundingBoxRight + m.actualBoundingBoxLeft, l: m.actualBoundingBoxLeft}; };
const capH = (f, s) => { set(scratch, f, s); return scratch.measureText('H').actualBoundingBoxAscent; };
// text with its ink starting at x and the top of its capitals at y
function text(c, f, t, x, y, col, s) { set(c, f, s); c.fillStyle = col; c.fillText(t, x + ink(f, t, s).l, y + capH(f, s)); }
function box(c, x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }

// one layer: draw it, then put a soft shadow of it underneath (blur is a sigma, as in the original)
function layer(fn, {blur, alpha, dy}) {
  const a = createCanvas(1920, 1080); fn(a.getContext('2d'));
  const b = createCanvas(1920, 1080), c = b.getContext('2d');
  c.save(); c.shadowColor = `rgba(0,0,0,${alpha})`; c.shadowBlur = blur * 2; c.shadowOffsetX = 4000; c.shadowOffsetY = dy; c.drawImage(a, -4000, 0); c.restore();
  c.drawImage(a, 0, 0);
  return b;
}
const squares = (c, cy) => { box(c, X0, cy - 18, 26, 26, 2, YEL); c.globalAlpha = 0.92; box(c, X0 + 11, cy - 7, 26, 26, 2, ORG); c.globalAlpha = 1; };
// text that would be wider than `max` is drawn smaller instead of running into the presenter
const fit = (f, t, max) => Math.min(f.s, f.s * max / Math.max(1, ink(f, t).w));

export function opener({headline = '', line = ''}) {
  const by = 946, bh = 54, bx = 142, out = {};
  if (line) {
    const s = fit(LINE, line, 760), w = ink(LINE, line, s).w;
    out.icon = layer((c) => squares(c, by + bh / 2), {blur: 5, alpha: 0.35, dy: 2});
    out.bar = layer((c) => { box(c, bx, by, 16 + w + 18, bh, 4, 'rgba(30,30,30,0.58)'); text(c, LINE, line, bx + 16, by + (bh - capH(LINE, s)) / 2, '#fff', s); }, {blur: 6, alpha: 0.30, dy: 2});
  }
  if (headline) { const s = fit(HEAD, headline, 800), top = line ? 872 : 954; out.head = layer((c) => text(c, HEAD, headline, X0, top, '#fff', s), {blur: 7, alpha: 0.55, dy: 3}); }
  return out;
}

// the card styles: D (numbered card) is the kit's look; A, B and C are there to choose from
export const CARDS = {
  D(t, n) {
    const y = 926, h = 74, s = fit(CARD, t, 640), w = ink(CARD, t, s).w;
    return layer((c) => {
      box(c, X0, y, 79 + w + 26, h, 14, 'rgba(16,16,16,0.62)'); box(c, 103, y + 13, 48, 48, 10, ORG);
      text(c, NUM, n, 103 + (48 - ink(NUM, n).w) / 2, y + 13 + (48 - capH(NUM)) / 2, '#111');
      text(c, CARD, t, 169, y + (h - capH(CARD, s)) / 2, '#fff', s);
    }, {blur: 10, alpha: 0.35, dy: 4});
  },
  A(t) {
    const y = 944, h = 58, s = fit(CARD, t, 640), w = ink(CARD, t, s).w;
    return layer((c) => { box(c, 142, y, 38 + w, h, 4, 'rgba(30,30,30,0.60)'); text(c, CARD, t, 160, y + (h - capH(CARD, s)) / 2, '#fff', s); squares(c, y + h / 2); }, {blur: 6, alpha: 0.35, dy: 2});
  },
  B(t) {
    const y = 936, h = 64, s = Math.min(34, fit(CARD, t, 640)), w = ink(CARD, t, s).w;
    return layer((c) => { box(c, X0, y, 80 + w, h, 32, 'rgba(255,255,255,0.95)'); box(c, X0 + 24, y + h / 2 - 7, 14, 14, 7, ORG); text(c, CARD, t, X0 + 50, y + (h - capH(CARD, s)) / 2, '#161616', s); }, {blur: 10, alpha: 0.35, dy: 4});
  },
  C(t) {
    const s = Math.min(44, fit({...HEAD, s: 44}, t, 680));
    return layer((c) => { box(c, X0, 910, 6, 86, 3, ORG); text(c, CARD, 'KEY FEATURE', 112, 914, YEL, 22); text(c, HEAD, t, 112, 950, '#fff', s); }, {blur: 9, alpha: 0.75, dy: 2});
  },
};
export const save = (canvas, file) => fs.writeFileSync(file, canvas.toBuffer('image/png'));
// the right edge of what is drawn, in px (cards must stay out of the right half)
export const cardWidth = (t, style = 'D') => { const c = CARDS[style](t, '00'), d = c.getContext('2d').getImageData(0, 963, 1920, 1).data; let r = 0; for (let x = 0; x < 1920; x++) if (d[x * 4 + 3] > 120) r = x; return r; };
