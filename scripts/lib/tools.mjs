// Where everything is, on a Mac or on Windows: the project folder, the settings, ffmpeg, whisper.cpp and its model.
// Every script gets its paths from here. There is one setting for the project folder: "projectFolder" in settings.json
// (empty = the kit's own folder; or a full path, for example a folder on an external drive).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';

export const KIT = path.resolve(import.meta.dirname, '..', '..');
export const WIN = process.platform === 'win32';
export const MAC = process.platform === 'darwin';
export const EXE = WIN ? '.exe' : '';
export const AGAIN = WIN ? 'double-click setup.cmd again' : 'run bash setup.sh again';

export const die = (msg) => { console.error(msg); process.exit(1); };

const DEFAULTS = {projectFolder: '', opener: {headline: 'PRODUCT PROVIDED', line: 'in exchange for review - #ad'}, transcriber: 'whisper', language: 'en'};
const readSettings = () => {
  const f = path.join(KIT, 'settings.json');
  if (!fs.existsSync(f)) return DEFAULTS;
  try { return {...DEFAULTS, ...JSON.parse(fs.readFileSync(f, 'utf8'))}; } catch (e) { return die(`settings.json can't be read (${e.message}). Ask Claude to fix it.`); }
};
export const settings = readSettings();

// KIT_PROJECT is for tests: it wins over settings.json
const folder = process.env.KIT_PROJECT || settings.projectFolder;
export const ROOT = folder ? path.resolve(KIT, folder.replace(/^~(?=$|[\\/])/, os.homedir())) : KIT;
if (!fs.existsSync(ROOT)) die(`The project folder in settings.json doesn't exist: ${ROOT}\nIf it's on an external drive, plug the drive in.`);
export const FOOTAGE = path.join(ROOT, 'footage');
export const EDITS = path.join(ROOT, 'edits');
export const RENDERS = path.join(ROOT, 'renders');
export const INDEX = path.join(FOOTAGE, '.index');       // what the kit learned about each clip
export const FONTS = path.join(KIT, 'fonts');
export const rel = (p) => path.relative(ROOT, p).replaceAll('\\', '/');

export const onPath = (name) => {
  const r = WIN ? spawnSync('where', [name], {encoding: 'utf8'}) : spawnSync('sh', ['-c', `command -v ${name}`], {encoding: 'utf8'});
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
};
const find = (name) => [path.join(KIT, 'tools', 'bin'), path.join(KIT, 'tools', 'whisper'), '/opt/homebrew/bin', '/usr/local/bin',
  path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WinGet', 'Links')].map((d) => path.join(d, name + EXE)).find((p) => fs.existsSync(p)) ?? onPath(name);
export const FFMPEG = find('ffmpeg');
export const FFPROBE = find('ffprobe');
export const WHISPER = find('whisper-cli');
export const MODEL = path.join(KIT, 'models', 'ggml-large-v3-turbo.bin');

const temps = [];
process.on('exit', () => { for (const d of temps) fs.rmSync(d, {recursive: true, force: true}); });
export const tmpdir = (name) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), `hvk-${name}-`)); temps.push(d); return d; };

// ffmpeg, finished: returns its messages, stops the script with the last lines of them if it fails.
// Standard input is always closed: an ffmpeg that can read the keyboard swallows lines meant for something else.
export function ff(args, {quiet = true, fail = true, cwd} = {}) {
  if (!FFMPEG) die(`ffmpeg isn't installed: ${AGAIN}.`);
  const r = spawnSync(FFMPEG, ['-nostdin', '-hide_banner', '-nostats', ...(quiet ? ['-loglevel', 'error'] : []), ...args], {encoding: 'utf8', maxBuffer: 1 << 28, cwd, stdio: ['ignore', 'pipe', 'pipe']});
  if (r.status !== 0 && fail) die(`ffmpeg failed:\n${(r.error?.message ?? r.stderr).trim().split(/\r?\n/).slice(-6).join('\n')}`);
  return r;
}
// the same, without waiting (several at once); rejects with ffmpeg's last lines
export const ffAsync = (args) => new Promise((res, rej) => {
  const p = spawn(FFMPEG, ['-nostdin', '-hide_banner', '-nostats', '-loglevel', 'error', ...args], {stdio: ['ignore', 'ignore', 'pipe']});
  let e = ''; p.stderr.on('data', (d) => { e += d; });
  p.on('close', (c) => (c === 0 ? res() : rej(new Error(e.trim().split(/\r?\n/).slice(-4).join('\n')))));
});
// raw output of ffmpeg (pixels or samples), as one Buffer
export const ffRaw = (args) => new Promise((res, rej) => {
  if (!FFMPEG) die(`ffmpeg isn't installed: ${AGAIN}.`);
  const p = spawn(FFMPEG, ['-nostdin', '-hide_banner', '-nostats', '-loglevel', 'error', ...args, '-'], {stdio: ['ignore', 'pipe', 'pipe']});
  const out = []; let e = '';
  p.stdout.on('data', (d) => out.push(d)); p.stderr.on('data', (d) => { e += d; });
  p.on('close', (c) => (c === 0 ? res(Buffer.concat(out)) : rej(new Error(e.trim().split(/\r?\n/).slice(-4).join('\n')))));
});

// the option that reads a filter graph from a file was renamed in ffmpeg 7.1
export const ffVersion = () => { const m = spawnSync(FFMPEG, ['-version'], {encoding: 'utf8'}).stdout?.match(/version n?(\d+)\.(\d+)/); return m ? +m[1] + m[2] / 100 : 99; };
export const graphFile = (f) => (ffVersion() >= 7.01 ? ['-/filter_complex', f] : ['-filter_complex_script', f]);

// run jobs a few at a time
export async function pool(items, n, fn) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({length: Math.min(n, items.length)}, async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); } }));
  return out;
}

export const VIDEO = /\.(mov|mp4|m4v|mkv|webm|avi|mts|m2ts)$/i;
// the clip a person means: a path, a name in footage/, or the name without its ending
export function clipPath(name) {
  const tries = [name, path.join(FOOTAGE, name), path.join(ROOT, name)];
  for (const t of tries) if (fs.existsSync(t) && fs.statSync(t).isFile()) return path.resolve(t);
  const dir = path.join(FOOTAGE, path.dirname(name)), base = path.basename(name).toLowerCase();
  const hit = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => VIDEO.test(f) && (f.toLowerCase() === base || f.toLowerCase().replace(/\.[^.]+$/, '') === base)) : [];
  if (hit.length === 1) return path.join(dir, hit[0]);
  return die(hit.length ? `"${name}" could be ${hit.join(' or ')}: write the whole name.` : `clip not found: ${name} (looked in ${rel(FOOTAGE) || 'footage'}/)`);
}
// short name of a clip's folder in footage/.index
export const clipId = (file) => {
  const r = path.relative(FOOTAGE, file);
  return (r.startsWith('..') || path.isAbsolute(r) ? path.basename(file) : r).replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9._-]+/g, '-');
};

const RATES = [[24000, 1001], [24, 1], [25, 1], [30000, 1001], [30, 1], [50, 1], [60000, 1001], [60, 1]];
// what a video file is: upright size, frame rate (as the nearest standard one), HDR or not, sound or not
export function probe(file) {
  if (!FFPROBE) die(`ffprobe isn't installed: ${AGAIN}.`);
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,avg_frame_rate,r_frame_rate,color_transfer,color_primaries,color_space,color_range,pix_fmt,bits_per_raw_sample,channels,start_time,duration:stream_side_data=rotation:stream_disposition=attached_pic:format=duration', '-of', 'json', file], {encoding: 'utf8'});
  if (r.status !== 0) die(`can't read ${path.basename(file)}: ${r.stderr.trim().split(/\r?\n/).at(-1)}`);
  const j = JSON.parse(r.stdout), v = j.streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic), a = j.streams.find((s) => s.codec_type === 'audio');
  const q = (s) => { const [n, d] = String(s ?? '0/1').split('/').map(Number); return d ? n / d : 0; };
  const avg = q(v?.avg_frame_rate), base = q(v?.r_frame_rate);
  let raw = base <= 62 && avg >= 0.8 * base ? base : avg || base || 30;   // phones drop a frame now and then: the base rate is the real one
  while (raw > 62) raw /= 2;                             // slow-motion files (120, 240) play at 60 at most
  const fps = RATES.reduce((b, x) => (Math.abs(x[0] / x[1] - raw) < Math.abs(b[0] / b[1] - raw) ? x : b));
  const rot = Math.abs(+(v?.side_data_list?.find((x) => x.rotation !== undefined)?.rotation ?? 0)) % 180 === 90;
  return {
    duration: +j.format.duration, hasVideo: !!v, hasAudio: !!a, codec: v?.codec_name,
    width: rot ? v?.height : v?.width, height: rot ? v?.width : v?.height, rotated: rot,
    fps, rate: fps[0] / fps[1], rawRate: q(v?.avg_frame_rate), pix: v?.pix_fmt,
    hdr: {'arib-std-b67': 'hlg', smpte2084: 'pq'}[v?.color_transfer] ?? null, range: v?.color_range, matrix: v?.color_space,
  };
}
