// Test clips: a moving picture with the spoken test review, and a B-roll shot. node .github/make-clips.mjs voice.wav <footage folder>
import path from 'node:path';
import {ff, probe} from '../scripts/lib/tools.mjs';
const [voice, dir] = process.argv.slice(2), d = (probe(voice).duration + 1).toFixed(2);
ff(['-y', '-f', 'lavfi', '-i', `gradients=s=1920x1080:r=30000/1001:d=${d}:speed=0.03:c0=0x6b4a32:c1=0xc99a6b:seed=4`, '-i', voice, '-af', 'adelay=500:all=1,apad', '-t', d, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', path.join(dir, 'my review.mp4')]);
ff(['-y', '-f', 'lavfi', '-i', 'testsrc2=s=1280x720:r=25:d=6', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', path.join(dir, 'broll', 'SPOON.mp4')]);
