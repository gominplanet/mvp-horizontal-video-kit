// Moves every planned cut into the real pause next to it, so no word is clipped.
//
// Keeps up to 0.12 s of the pause after the last word and 0.10 s before the next one. If there is no real pause, the
// quietest point nearby is used; if that is still loud (the words run together) and the stumble is short, the cut is
// dropped and the stumble stays. A point picked by hand ("12.34!") is used exactly as written.
const ix = (t) => Math.round(t * 100);

export function snapCuts(keep, L, words, {limit = -42, lag = 0, ending = false} = {}) {
  const loud = Math.max(-30, limit + 12);                 // in a noisy room the pauses themselves are louder
  const mx = (i, r) => { let m = -200; for (let k = i - r; k <= i + r; k++) if (k >= 0 && k < L.length && L[k] > m) m = L[k]; return m; };
  const before = (t) => words.findLast((w) => w.start < t), after = (t) => words.find((w) => w.start >= t);
  // quietest point near b. dir 1: the LATEST one within 3 dB (keeps a word's soft "s"); -1: the EARLIEST (never shaves the next word)
  const quietest = (lo, hi, b, dir) => {
    lo = Math.max(lo - 0.04, b - 0.3); hi = Math.min(hi, b + 0.3); if (hi < lo) { lo = b - 0.05; hi = b + 0.05; }
    let v = 999; for (let i = ix(lo); i <= ix(hi); i++) v = Math.min(v, mx(i, 1));
    if (dir > 0) { for (let i = ix(hi); i >= ix(lo); i--) if (mx(i, 1) <= v + 3) return i / 100; } else for (let i = ix(lo); i <= ix(hi); i++) if (mx(i, 1) <= v + 3) return i / 100;
    return b;
  };
  let how = '';
  const lastKept = (b) => {                               // last kept moment before a cut
    const w1 = before(b - 0.02), w2 = after(b - 0.02);
    const lo = w1 ? w1.end - lag - 0.06 : b - 0.3; const hi = Math.max(lo + 0.08, w2 ? w2.start + 0.06 : b + 0.3), dip = Math.max(lo + 0.08, w2 ? w2.start : b + 0.1);
    let s = -1, e = -1; for (let i = ix(lo); i <= ix(hi); i++) { if (mx(i, 2) <= limit) { if (s < 0) s = i; e = i; } else if (s >= 0) break; }
    if (s >= 0) { how = 'pause'; return (s + Math.min(12, (e - s) / 2)) / 100; }
    how = 'dip'; return quietest(lo, dip, b, 1);
  };
  const firstKept = (b) => {                              // first kept moment after a cut
    const w1 = before(b - 0.02), w2 = after(b - 0.02);
    let lo = w1 ? w1.end - lag - 0.04 : b - 0.3; const hi = w2 ? w2.start + 0.08 : b + 0.1; if (hi < lo + 0.08) lo = hi - 0.08;
    let s = -1, e = -1; for (let i = ix(hi); i >= ix(lo); i--) { if (mx(i, 2) <= limit) { if (e < 0) e = i; s = i; } else if (e >= 0) break; }
    if (e >= 0) { how = 'pause'; return (e - Math.min(10, (e - s) / 2)) / 100; }
    how = 'dip'; return quietest(lo, Math.max(lo + 0.08, w2 ? w2.start + 0.02 : hi), b, -1);
  };
  const pt = (v) => ({t: parseFloat(v), hand: /!\s*$/.test(String(v))});
  const P = keep.map((k) => ({from: pt(k.from), to: pt(k.to)})), end = L.length / 100;
  const out = [], log = [], f2 = (x) => x.toFixed(2);
  let start = P[0].from.hand ? P[0].from.t : Math.max(0, firstKept(P[0].from.t));
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1].to, b = P[i].from, hand = a.hand || b.hand;
    let ee = a.t, q1 = 'hand', ss = b.t, q2 = 'hand';
    if (!a.hand) { ee = lastKept(a.t); q1 = how; } if (!b.hand) { ss = firstKept(b.t); q2 = how; }
    const l1 = mx(ix(ee), 1), l2 = mx(ix(ss), 1), noisy = l1 > loud || l2 > loud, what = `${f2(a.t)}-${f2(b.t)}`;
    if (ss <= ee + 0.05) { log.push({kind: 'merged', text: `MERGED ${what}: the pause is too short to cut`}); continue; }
    if (!hand && noisy && ss - ee < 2.5) { log.push({kind: 'kept', text: `KEPT   ${what}: the words run together, so the stumble stays (${l1.toFixed(0)}/${l2.toFixed(0)} dB)`}); continue; }
    out.push({from: start, to: ee});
    log.push({kind: 'cut', loud: noisy, text: `cut    ${what} -> ${f2(ee)}-${f2(ss)}  ${q1}/${q2}  ${l1.toFixed(0)}/${l2.toFixed(0)} dB${noisy ? (hand ? '  (picked by hand, loud)' : '  <-- LOUD, check') : ''}`});
    start = ss;
  }
  const last = P.at(-1).to; let to = last.hand ? last.t : lastKept(last.t);
  // the end of the video keeps up to half a second of silence, if the plan asks for it and nothing is said there
  if (ending && !last.hand) while (to < Math.min(end, last.t, (words.findLast((w) => w.start < last.t)?.end ?? 0) + 0.5) && mx(ix(to) + 2, 1) <= limit + 4) to += 0.01;
  out.push({from: start, to: Math.min(end, to)});
  return {keep: out, log};
}
