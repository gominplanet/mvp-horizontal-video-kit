#!/usr/bin/env node
// Draws the opener and the four title card styles on one picture, to choose from.
//   node scripts/looks.mjs [<clip> <time>] ["Card text"]
import fs from 'node:fs';
import path from 'node:path';
import {createCanvas, loadImage} from '@napi-rs/canvas';
import {EDITS, clipPath, ff, rel, settings, tmpdir} from './lib/tools.mjs';
import {CARDS, opener} from './lib/draw.mjs';

const a = process.argv.slice(2), clip = a.length > 1 ? a.splice(0, 2) : null, text = a[0] ?? 'Dishwasher safe parts', f = path.join(tmpdir('looks'), 'f.png');
let bg = null; if (clip) { ff(['-y', '-ss', clip[1], '-i', clipPath(clip[0]), '-frames:v', '1', '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080', '-update', '1', f]); bg = await loadImage(f); }
const c = createCanvas(1920, 1650), x = c.getContext('2d'), rows = [['Opener', Object.values(opener(settings.opener || {headline: 'PRODUCT PROVIDED', line: 'in exchange for review - #ad'}))], ...'DABC'.split('').map((k) => [`Style ${k}${k === 'D' ? ' (the kit\'s look)' : ''}`, [CARDS[k](text, '01')]])];
rows.forEach(([name, pics], i) => { const y = i * 330; if (bg) x.drawImage(bg, 0, 750, 1920, 330, 0, y, 1920, 324); else { const g = x.createLinearGradient(0, y, 1920, y); g.addColorStop(0, '#8d8378'); g.addColorStop(1, '#4b5a66'); x.fillStyle = g; x.fillRect(0, y, 1920, 324); }
  for (const p of pics) x.drawImage(p, 0, 750, 1920, 324, 0, y, 1920, 324); x.font = '700 34px KitSans'; x.fillStyle = '#fff'; x.shadowColor = '#000'; x.shadowBlur = 8; x.fillText(name, 1380, y + 180); x.shadowBlur = 0; });
fs.mkdirSync(EDITS, {recursive: true}); const out = path.join(EDITS, 'looks.jpg'); fs.writeFileSync(out, c.toBuffer('image/jpeg', 90)); console.log(`${rel(out)}`);
