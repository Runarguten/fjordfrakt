// Independent reference model. Enumerate every legal prefix and compare the
// shortest recovery with the shipped hint, without calling the game solver here.
const { voyages, hint, replay } = require('./rules.js');
const assert = require('node:assert/strict');
let states = 0,
  recoveries = 0;
function allowed(v, p, i) {
  const k = p.length,
    n = v.queue[k];
  if (v.fixed?.[k] != null && v.fixed[k] !== i) return false;
  if (v.swap && p.at(-1) === i) return false;
  if (n > (v.limits?.[i] ?? Infinity)) return false;
  const cars = p.concat(i);
  const rows = v.lanes.map((cap) => Array(Math.max(...v.lanes) - cap).fill(false));
  let balance = 0;
  for (let j = 0; j < cars.length; j++) {
    const col = cars[j],
      lane = rows[col];
    if (v.medical === j && lane.length) return false;
    if (v.stops && lane.length && v.stops[lane.at(-1)] > v.stops[j]) return false;
    for (let space = 0; space < v.queue[j]; space++) {
      if (lane.length >= Math.max(...v.lanes)) return false;
      if (
        v.danger?.includes(j) &&
        [rows[col - 1], rows[col + 1]].some((other) => v.danger.includes(other?.[lane.length]))
      )
        return false;
      lane.push(j);
    }
    if (v.weights) balance += v.weights[j] * (col < 2 ? 1 : -1);
  }
  return !v.weights || Math.abs(balance) <= (k === v.queue.length - 1 ? 0 : v.limit);
}
for (const [index, v] of voyages.entries()) {
  const win = new Map();
  function walk(p) {
    const id = p.join('');
    if (p.length === v.queue.length) {
      win.set(id, true);
      return 1;
    }
    let total = 0;
    for (let i = 0; i < v.lanes.length; i++) {
      const ok = allowed(v, p, i);
      assert.equal(!!replay(v, p.concat(i)), ok, 'Tur ' + (index + 1) + ' ved ' + id + i);
      if (ok) total += walk(p.concat(i));
    }
    win.set(id, total > 0);
    return total;
  }
  const count = walk([]);
  assert.ok(count > 0);
  if (index === 72) assert.equal(count, 1);
  for (const id of win.keys()) {
    if (id.length === v.queue.length) continue;
    const tip = hint(v, Array.from(id, Number));
    let prefix = id;
    while (!win.get(prefix)) prefix = prefix.slice(0, -1);
    assert.equal(tip.undo, id.length - prefix.length);
    assert.ok(win.get(prefix + tip.lane));
    states++;
    if (tip.undo) recoveries++;
  }
}
console.log({ levels: voyages.length, states, recoveries });
