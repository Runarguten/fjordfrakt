// Reproduce the published batch with node generate-special.cjs
const { solve, step } = require('./rules.js');
let seed = 652;
function rand(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((n * seed) / 4294967296);
}
function count(v, f = v.lanes, k = 0, last = -1) {
  if (k === v.queue.length) return [1, 1];
  let wins = 0,
    total = 0;
  f.forEach((_, i) => {
    const next = step(v, f, k, last, i);
    if (next) {
      const [a, b] = count(v, next, k + 1, i);
      wins += a;
      total += b;
    }
  });
  return [wins, total || 1];
}
for (let chapter = 0; chapter < 5; chapter++) {
  const pool = [];
  for (let j = 0; j < 200000 && pool.length < 55; j++) {
    const n = chapter === 4 ? 5 : 4;
    let sum = n * 4;
    const queue = [];
    while (sum) {
      const x = Math.min(sum, 1 + rand(4));
      queue.push(x);
      sum -= x;
    }
    if (queue.length < 6 || queue.length > 8) continue;
    const v = { special: true, lanes: [n, n, n, n], queue };
    if (chapter === 0 || chapter === 4) {
      v.weights = queue.map(() => 1 + rand(5));
      if (v.weights.reduce((a, b) => a + b) % 2) continue;
      v.limit = 5;
    }
    if (chapter === 1 || chapter === 4) {
      v.danger = queue.flatMap((x, i) => (rand(2) ? [i] : []));
      if (v.danger.length < 3 || v.danger.length > 4) continue;
    }
    if (chapter === 2 || chapter === 4) {
      v.stops = queue.map(() => 1 + rand(2));
      if (v.stops.indexOf(2) >= v.stops.lastIndexOf(1) || !v.stops.includes(2)) continue;
    }
    if (chapter >= 3) {
      v.medical = queue.findIndex((x, i) => i >= 3 && x === 2 && !v.danger?.includes(i));
      if (v.medical < 0) continue;
      if (v.stops) v.stops[v.medical] = 1;
    }
    if (chapter === 4) v.fixed = { [queue.length - 1]: rand(4) };
    if (!solve(v)) continue;
    const [a, b] = count(v);
    if (chapter === 4 && a > 1) continue;
    pool.push({ v, a, b });
  }
  pool.sort((a, b) => a.b / a.a - b.b / b.a);
  console.error(chapter, pool.length);
  for (let i = 0; i < 6; i++) {
    const p = pool[Math.floor((pool.length - 1) * [0.04, 0.32, 0.54, 0.72, 0.9, 1][i])];
    console.error(p.a, p.b);
    console.log(JSON.stringify(p.v) + ',');
  }
}
