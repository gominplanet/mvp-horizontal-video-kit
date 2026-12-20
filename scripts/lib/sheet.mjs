// Contact sheets: many small frames in one picture, each with its time, for Claude to look at.
import fs from 'node:fs';
import path from 'node:path';
import {createCanvas, loadImage} from '@napi-rs/canvas';
import './draw.mjs';
import {ffAsync, pool, tmpdir} from './tools.mjs';

// frames: [{file, t, label}] (or {img: path, label}); writes one JPG
export async function sheet(out, frames, {cols = 5, width = 384, quality = 85} = {}) {
  const tmp = tmpdir('sheet'), pics = await pool(frames, 6, async (f, i) => {
    let p = f.img; if (!p) { p = path.join(tmp, `${i}.jpg`); try { await ffAsync(['-y', '-ss', Math.max(0, f.t).toFixed(3), '-i', f.file, '-frames:v', '1', '-an', '-vf', `scale=${width}:-2`, '-q:v', '3', p]); } catch { return null; } }
    return fs.existsSync(p) ? loadImage(p) : null;
  });
  const hs = pics.map((p) => (p ? Math.round(width * p.height / p.width) : 0)), bar = 26, rows = Math.ceil(frames.length / cols);
  const rh = Array.from({length: rows}, (_, r) => Math.max(40, ...hs.slice(r * cols, r * cols + cols)) + bar + 6), c = createCanvas(cols * (width + 6), rh.reduce((a, b) => a + b, 0)), x = c.getContext('2d');
  x.fillStyle = '#181818'; x.fillRect(0, 0, c.width, c.height); let y = 0;
  rh.forEach((h, r) => { for (let k = 0; k < cols && r * cols + k < frames.length; k++) { const i = r * cols + k, px = k * (width + 6) + 3; if (pics[i]) x.drawImage(pics[i], px, y + bar, width, hs[i]); x.font = '600 15px KitSans'; x.fillStyle = pics[i] ? '#fff' : '#ff6b6b'; let t = frames[i].label ?? ''; while (t.length > 4 && x.measureText(t).width > width - 4) t = t.slice(0, -2) + '…'; x.fillText(pics[i] ? t : `${t} NO FRAME`, px + 2, y + 18); } y += h; });
  fs.mkdirSync(path.dirname(path.resolve(out)), {recursive: true}); fs.writeFileSync(out, c.toBuffer('image/jpeg', quality));
  return {file: out, missing: pics.filter((p) => !p).length};
}
