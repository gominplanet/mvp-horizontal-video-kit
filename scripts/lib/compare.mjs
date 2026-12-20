// Compares what should be heard with what is heard, word by word.
const NUM = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve'.split(' ').map((w, i) => [w, String(i)]));
const SAME = {wanna: 'want to', gonna: 'going to', gotta: 'got to', kinda: 'kind of', 'it\'s': 'it is', 'that\'s': 'that is', 'i\'m': 'i am', 'you\'re': 'you are', okay: 'ok', alright: 'all right'};
export const toks = (words) => words.flatMap((w) => { const t = w.text.toLowerCase().replace(/[’]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim(); return t.split(/\s+/).flatMap((x) => (SAME[x] ?? NUM[x] ?? x.replace(/'/g, '')).split(' ')).filter(Boolean).map((x) => ({t: x, start: w.start, end: w.end, text: w.text})); });
// longest common run of words; returns what is missing and what is extra, with times
export function compare(want, got) {
  const A = toks(want), B = toks(got), n = A.length, m = B.length, D = Array.from({length: n + 1}, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = A[i].t === B[j].t ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  const missing = [], extra = [], pairs = []; let i = 0, j = 0;
  while (i < n || j < m) { if (i < n && j < m && A[i].t === B[j].t) { pairs.push([A[i], B[j]]); i++; j++; } else if (j >= m || (i < n && D[i + 1][j] >= D[i][j + 1])) missing.push(A[i++]); else extra.push(B[j++]); }
  return {missing, extra, pairs, same: n ? pairs.length / n : 1};
}
