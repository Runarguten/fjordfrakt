const { step, solve } = require('./rules');
let seed = 174;
function rand(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((n * seed) / 4294967296);
}
function count(v, free = v.lanes, k = 0, last = -1) {
  if (k === v.queue.length) return [1, 1];
  let a = 0,
    b = 0;
  free.forEach((_, i) => {
    const f = step(v, free, k, last, i);
    if (f) {
      const [x, y] = count(v, f, k + 1, i);
      a += x;
      b += y;
    }
  });
  return [a, b || 1];
}
for (let stage = 0; stage < 4; stage++) {
  const pool = [];
  for (let j = 0; j < 3200; j++) {
    const lanes = Array.from({ length: stage === 0 ? 3 : 4 }, () => 4 + rand(4));
    const queue = [];
    let sum = lanes.reduce((x, y) => x + y);
    while (sum) {
      let x = Math.min(sum, 1 + rand(4));
      queue.push(x);
      sum -= x;
    }
    if (queue.length > 9 || queue.length < 6) continue;
    const v = { lanes, queue };
    if (stage !== 2) {
      v.fixed = { [queue.length - 1 - rand(2)]: rand(lanes.length) };
      if (stage === 3) v.fixed[queue.length - 3 - rand(2)] = rand(4);
    }
    if (stage === 1 || stage === 3) {
      v.limits = [4, 4, 4, 4];
      v.limits[rand(4)] = 2;
      if (!queue.includes(3) && !queue.includes(4)) continue;
    }
    if (stage >= 2) v.swap = true;
    if (!solve(v)) continue;
    const [a, b] = count(v);
    if (a > (stage === 3 ? 1 : 15)) continue;
    pool.push({ a, b, v });
  }
  pool.sort((x, y) => x.b / x.a - y.b / y.a);
  for (let i = 0; i < 6; i++) {
    const it =
      pool[
        Math.floor(
          (pool.length - 1) *
            (stage === 3 ? [0.06, 0.22, 0.47, 0.72, 0.9, 1] : [0.45, 0.63, 0.77, 0.87, 0.95, 1])[i],
        )
      ];
    console.error(stage, it.a, it.b);
    console.log(JSON.stringify(it.v) + ',');
  }
}
