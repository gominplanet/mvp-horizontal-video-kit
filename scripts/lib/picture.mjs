// Turns any clip into the kit's picture: 1920x1080, the video's frame rate, normal (SDR, bt709) colour.
import fs from 'node:fs';
import path from 'node:path';

// The kit's one light grade: 6% more contrast, 14% more colour, slightly brighter and warmer, light sharpening.
export const GRADE = 'eq=contrast=1.06:saturation=1.14:gamma=1.02,colorbalance=rs=0.02:bs=-0.03:rm=0.02:bm=-0.02:rh=0.01:bh=-0.01,unsharp=5:5:0.35:5:5:0';

// HDR phone clips (HLG or PQ) look washed out in a normal video. This writes a colour table that turns them into normal
// colour, so it works with every ffmpeg build. Bright parts roll off gently into white instead of clipping.
export function hdrTable(kind, dir) {
  const f = path.join(dir, `${kind}.cube`); if (fs.existsSync(f)) return path.basename(f);
  const N = 33, out = [`LUT_3D_SIZE ${N}`];
  const hlg = (v) => (v <= 0.5 ? v * v / 3 : (Math.exp((v - 0.55991073) / 0.17883277) + 0.28466892) / 12);
  const pq = (v) => { const p = v ** (1 / 78.84375); return 10000 * (Math.max(0, p - 0.8359375) / (18.8515625 - 18.6875 * p)) ** (1 / 0.1593017578125); };
  const curve = (x) => (x <= 0.6 ? x : 0.6 + 0.4 * (1 - Math.exp(-(x - 0.6) / 0.4)));
  const enc = (x) => Math.min(1, Math.max(0, x)) ** (1 / 2.4);
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    let c = [r, g, b].map((v) => v / (N - 1));
    if (kind === 'hlg') { const s = c.map(hlg), y = 0.2627 * s[0] + 0.678 * s[1] + 0.0593 * s[2]; c = s.map((v) => v * 1000 * Math.max(1e-6, y) ** 0.2 / 203); } else c = c.map((v) => pq(v) / 203);
    const m = [1.6605 * c[0] - 0.5876 * c[1] - 0.0728 * c[2], -0.1246 * c[0] + 1.1329 * c[1] - 0.0083 * c[2], -0.0182 * c[0] - 0.1006 * c[1] + 1.1187 * c[2]].map((v) => Math.max(0, v));
    const top = Math.max(...m, 1e-6), k = curve(top) / top;
    out.push(m.map((v) => enc(v * k).toFixed(5)).join(' '));
  }
  fs.writeFileSync(f, out.join('\n') + '\n');
  return path.basename(f);
}

// filter text for one clip. `fit`: crop (fill the frame) or blur (whole picture over a soft copy of itself, for tall clips)
export function toFrame(clip, rate, {fit, dir, tag}) {
  const shape = clip.width / clip.height, how = fit ?? (shape >= 1.45 && shape <= 2.15 ? 'crop' : 'blur');
  const hdr = clip.hdr ? `scale=in_color_matrix=bt2020:out_range=pc,format=gbrp16le,lut3d=${hdrTable(clip.hdr, dir)}:interp=tetrahedral,` : '';
  const q = 'flags=lanczos+accurate_rnd:out_color_matrix=bt709:out_range=tv', first = `fps=${rate}:start_time=0,${hdr}`, last = 'setsar=1,format=yuv420p10le';
  if (clip.width === 1920 && clip.height === 1080 && !hdr) return `${first}scale=1920:1080:${q},${last}`;
  if (how === 'crop') return `${first}scale=1920:1080:force_original_aspect_ratio=increase:force_divisible_by=2:${q},crop=1920:1080,${last}`;
  return `${first}split[${tag}b][${tag}f];[${tag}b]scale=480:270:force_original_aspect_ratio=increase:${q},crop=480:270,gblur=sigma=14,eq=brightness=-0.12,scale=1920:1080:${q},setsar=1,format=yuv420p10le[${tag}c];`
    + `[${tag}f]scale=1920:1080:force_original_aspect_ratio=decrease:force_divisible_by=2:${q},setsar=1,format=yuv420p10le[${tag}g];[${tag}c][${tag}g]overlay=(W-w)/2:(H-h)/2:format=yuv420p10,${last}`;
}
export const TAGS = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
