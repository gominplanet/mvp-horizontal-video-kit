// Finishes one photo on its own core, for thumbs.mjs.
import {parentPort, workerData as d} from 'node:worker_threads';
import {photo, savePhoto} from './photo.mjs';
const r = await photo(d.clip, d.at, d.finish); savePhoto(r, d.out); parentPort.postMessage(`photo at ${d.at} s: brightness ${r.mean}, light +${r.ev}`);
