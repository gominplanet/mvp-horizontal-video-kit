// On a Mac, the built-in face finder of macOS gives each face's place and whether it smiles with open eyes. Nothing is
// uploaded. On Windows there is no such thing built in: Claude looks at the contact sheet instead.
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {KIT, MAC} from './tools.mjs';

// dir holds f_00001.jpg, f_00002.jpg, ...; returns {1: {x, y, h, smile, blink, quality}, ...} (x, y = centre, h = height, 0..1)
export function faces(dir) {
  if (!MAC) return null;
  const r = spawnSync('osascript', ['-l', 'JavaScript', path.join(KIT, 'scripts', 'mac', 'faces.js'), dir, '1'], {encoding: 'utf8', maxBuffer: 1 << 26}); if (r.status !== 0) return null;
  return Object.fromEntries(r.stdout.trim().split('\n').filter(Boolean).map((l) => { const v = l.split('\t').map(Number); return [Math.round(v[0]) + 1, {h: v[1], x: v[2], y: v[3], smile: v[4] === 1, blink: v[5] === 1, mouth: v[8], curve: v[9], brow: v[10], turn: v[11], quality: v[12]}]; }));
}
