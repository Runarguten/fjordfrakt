// Each digit in the queue represents a vehicle length.
// Shorter lanes already have vehicles aboard when the level starts.
const routes = [
  ['Anda', 'Lote'],
  ['Stårheim', 'Isane'],
  ['Måløy', 'Oldeide'],
  ['Husevågøy', 'Måløy'],
];
const voyages = [
  ['42', '321'],
  ['44', '2123'],
  ['54', '2232'],
  ['53', '1223'],
  ['55', '2323'],
  ['65', '22232'],
  ['432', '32112'],
  ['444', '122313'],
  ['543', '22413'],
  ['544', '22423'],
  ['554', '322223'],
  ['555', '213423'],
  ['654', '232323'],
  ['655', '222334'],
  ['665', '233324'],
  ['666', '3224232'],
  ['766', '2334223'],
  ['776', '2243333'],
  ['5555', '23234132'],
  ['6554', '22323431'],
  ['6655', '22334323'],
  ['6665', '32233433'],
  ['6666', '22343433'],
  ['7666', '322434322'],
].map(([lanes, line], i) => ({
  lanes: Array.from(lanes, Number),
  queue: Array.from(line, Number),
  route: routes[Math.floor(i / 6)],
}));

function advance(lanes, size, index) {
  if (!Number.isInteger(index) || !lanes[index] || size > lanes[index] || !size) return null;
  return lanes.map((n, i) => (i === index ? n - size : n));
}
// The front ramp is at the top. Each interval occupies [from,to) along the lane.
function weights(free) {
  const sides = [0, 0];
  for (const car of free.parked ?? []) sides[car.lane < 2 ? 0 : 1] += car.weight;
  return sides;
}
function manifest(v, free, k, lane) {
  const from = v.lanes[lane] - free[lane];
  return {
    lane,
    from,
    to: from + v.queue[k],
    weight: v.weights?.[k] ?? 0,
    stop: v.stops?.[k] ?? 1,
    danger: v.danger?.includes(k) ?? false,
  };
}
function cargoRule(v, free, k, lane) {
  const car = manifest(v, free, k, lane);
  if (v.medical === k && car.from !== 0) return 'Ambulansen må stå fremst i eit tomt felt.';
  for (const other of free.parked ?? []) {
    if (other.lane === lane && other.stop > car.stop)
      return 'Bilen framfor skal av seinare. Vel eit anna felt.';
    if (
      car.danger &&
      other.danger &&
      Math.abs(lane - other.lane) === 1 &&
      car.from < other.to &&
      other.from < car.to
    )
      return 'Farleg gods kan ikkje stå side om side.';
  }
  if (v.weights) {
    const [left, right] = weights(free);
    const diff = Math.abs(left - right + (lane < 2 ? 1 : -1) * car.weight);
    if (k === v.queue.length - 1 && diff) return 'Ferja må ha lik vekt på begge sider før avgang.';
    if (diff > v.limit) return 'For stor skilnad. Maks ' + v.limit + ' t under lasting.';
  }
  return '';
}

function reason(v, free, k, last, i) {
  const n = v.queue[k];
  if (v.fixed?.[k] != null && v.fixed[k] !== i)
    return 'Denne bilen skal til felt ' + 'ABCD'[v.fixed[k]] + '.';
  if (v.swap && last === i) return 'Byt felt. Førre bil køyrde inn her.';
  if (v.limits?.[i] < n) return 'Dette feltet tek berre lengder opp til ' + v.limits[i] + '.';
  if (free[i] < n) return 'Treng ' + n + ' plassar. Her er det ' + free[i] + ' ledige.';
  return v.special && n ? cargoRule(v, free, k, i) : '';
}
function step(v, free, k, last, i) {
  if (reason(v, free, k, last, i)) return null;
  const next = advance(free, v.queue[k], i);
  if (next && v.special) next.parked = [...(free.parked ?? []), manifest(v, free, k, i)];
  return next;
}
function solve(v, free = v.lanes, k = 0, last = -1, dead = new Set()) {
  if (k === v.queue.length) return [];
  const key = k + '|' + free.join(',') + '|' + (v.swap ? last : -1);
  if (!v.special && dead.has(key)) return null;
  for (let i = 0; i < free.length; i++) {
    const next = step(v, free, k, last, i);
    if (!next) continue;
    const path = solve(v, next, k + 1, i, dead);
    if (path) return [i, ...path];
  }
  if (!v.special) dead.add(key);
  return null;
}
function replay(v, moves) {
  let free = v.lanes;
  for (const [k, i] of moves.entries()) {
    free = step(v, free, k, moves[k - 1], i);
    if (!free) return null;
  }
  return free;
}
function hint(v, moves) {
  for (let n = moves.length; n >= 0; n--) {
    const path = solve(v, replay(v, moves.slice(0, n)), n, moves[n - 1]);
    if (path) return { undo: moves.length - n, lane: path[0] };
  }
}
if (typeof module !== 'undefined')
  module.exports = { voyages, advance, solve, replay, hint, step, weights };
const challenges = [
  { lanes: [4, 7, 5], queue: [4, 2, 3, 2, 3, 2], fixed: { 5: 1 } },
  { lanes: [6, 4, 6], queue: [1, 4, 3, 4, 1, 3], fixed: { 4: 0 } },
  { lanes: [7, 4, 5], queue: [1, 4, 1, 4, 1, 3, 2], fixed: { 6: 1 } },
  { lanes: [6, 6, 5], queue: [3, 3, 2, 3, 2, 4], fixed: { 4: 0 } },
  { lanes: [5, 7, 4], queue: [3, 2, 1, 3, 3, 4], fixed: { 4: 2 } },
  { lanes: [6, 5, 6], queue: [1, 3, 4, 1, 1, 3, 4], fixed: { 6: 0 } },
  { lanes: [6, 4, 5, 4], queue: [4, 2, 1, 2, 4, 2, 4], fixed: { 6: 1 }, limits: [4, 4, 2, 4] },
  { lanes: [4, 4, 4, 4], queue: [2, 1, 1, 1, 4, 4, 3], fixed: { 6: 1 }, limits: [4, 4, 2, 4] },
  {
    lanes: [4, 4, 7, 6],
    queue: [3, 3, 2, 2, 1, 2, 2, 4, 2],
    fixed: { 7: 1 },
    limits: [4, 4, 2, 4],
  },
  {
    lanes: [6, 5, 4, 5],
    queue: [1, 2, 1, 2, 3, 4, 3, 3, 1],
    fixed: { 7: 1 },
    limits: [4, 4, 4, 2],
  },
  {
    lanes: [6, 7, 6, 4],
    queue: [1, 2, 2, 3, 4, 1, 3, 4, 3],
    fixed: { 7: 2 },
    limits: [4, 4, 4, 2],
  },
  {
    lanes: [6, 6, 4, 4],
    queue: [2, 1, 1, 3, 4, 1, 1, 4, 3],
    fixed: { 7: 2 },
    limits: [2, 4, 4, 4],
  },
  { lanes: [5, 6, 4, 4], queue: [3, 1, 4, 4, 1, 4, 2], swap: true },
  { lanes: [4, 6, 6, 7], queue: [4, 2, 3, 3, 1, 4, 4, 2], swap: true },
  { lanes: [4, 4, 7, 4], queue: [4, 1, 1, 2, 4, 3, 4], swap: true },
  { lanes: [5, 7, 4, 4], queue: [4, 4, 1, 3, 2, 3, 3], swap: true },
  { lanes: [4, 6, 4, 6], queue: [1, 1, 1, 4, 3, 4, 3, 3], swap: true },
  { lanes: [6, 5, 4, 6], queue: [3, 4, 1, 1, 4, 1, 4, 3], swap: true },
  {
    lanes: [5, 4, 5, 5],
    queue: [1, 3, 4, 3, 2, 2, 2, 2],
    fixed: { 5: 3, 6: 0 },
    limits: [4, 4, 4, 2],
    swap: true,
  },
  {
    lanes: [5, 4, 4, 4],
    queue: [2, 3, 3, 1, 4, 2, 2],
    fixed: { 4: 3, 5: 0 },
    limits: [4, 4, 2, 4],
    swap: true,
  },
  {
    lanes: [4, 6, 7, 4],
    queue: [3, 2, 4, 1, 3, 4, 1, 1, 2],
    fixed: { 5: 3, 7: 1 },
    limits: [2, 4, 4, 4],
    swap: true,
  },
  {
    lanes: [4, 4, 5, 6],
    queue: [1, 2, 3, 4, 2, 1, 3, 2, 1],
    fixed: { 5: 3, 8: 0 },
    limits: [2, 4, 4, 4],
    swap: true,
  },
  {
    lanes: [4, 4, 6, 6],
    queue: [2, 3, 4, 2, 1, 2, 2, 3, 1],
    fixed: { 6: 0, 8: 0 },
    limits: [4, 4, 4, 2],
    swap: true,
  },
  {
    lanes: [4, 5, 6, 6],
    queue: [3, 2, 2, 1, 4, 1, 4, 1, 3],
    fixed: { 6: 3, 8: 2 },
    limits: [4, 2, 4, 4],
    swap: true,
  },
];
challenges.forEach((v, i) => voyages.push({ ...v, route: routes[Math.floor(i / 6)] }));
const specialVoyages = [
  {
    special: true,
    lanes: [4, 4, 4, 4],
    queue: [3, 3, 3, 1, 4, 1, 1],
    weights: [5, 1, 5, 4, 5, 3, 3],
    limit: 5,
  },
  {
    special: true,
    lanes: [4, 4, 4, 4],
    queue: [4, 4, 1, 2, 2, 3],
    weights: [2, 4, 2, 5, 2, 3],
    limit: 5,
  },
  {
    special: true,
    lanes: [4, 4, 4, 4],
    queue: [2, 1, 2, 3, 1, 2, 4, 1],
    weights: [3, 5, 5, 2, 2, 1, 3, 1],
    limit: 5,
  },
  {
    special: true,
    lanes: [4, 4, 4, 4],
    queue: [2, 2, 1, 1, 3, 3, 2, 2],
    weights: [5, 1, 2, 1, 2, 1, 5, 3],
    limit: 5,
  },
  {
    special: true,
    lanes: [4, 4, 4, 4],
    queue: [4, 4, 1, 1, 1, 1, 4],
    weights: [2, 1, 1, 1, 2, 2, 5],
    limit: 5,
  },
  {
    special: true,
    lanes: [4, 4, 4, 4],
    queue: [1, 3, 2, 2, 1, 1, 2, 4],
    weights: [4, 3, 4, 5, 2, 3, 1, 2],
    limit: 5,
  },
  { special: true, lanes: [4, 4, 4, 4], queue: [4, 4, 1, 4, 1, 2], danger: [2, 4, 5] },
  { special: true, lanes: [4, 4, 4, 4], queue: [2, 1, 3, 4, 1, 2, 2, 1], danger: [1, 2, 6] },
  { special: true, lanes: [4, 4, 4, 4], queue: [1, 4, 1, 4, 1, 2, 3], danger: [4, 5, 6] },
  { special: true, lanes: [4, 4, 4, 4], queue: [2, 1, 2, 1, 3, 4, 2, 1], danger: [3, 4, 5] },
  { special: true, lanes: [4, 4, 4, 4], queue: [1, 3, 3, 1, 2, 4, 2], danger: [0, 2, 6] },
  { special: true, lanes: [4, 4, 4, 4], queue: [4, 1, 1, 1, 2, 1, 4, 2], danger: [4, 6, 7] },
  { special: true, lanes: [4, 4, 4, 4], queue: [4, 3, 4, 2, 2, 1], stops: [1, 2, 2, 1, 1, 2] },
  { special: true, lanes: [4, 4, 4, 4], queue: [3, 4, 1, 2, 4, 2], stops: [1, 1, 2, 1, 2, 1] },
  {
    special: true,
    lanes: [4, 4, 4, 4],
    queue: [2, 2, 2, 4, 2, 3, 1],
    stops: [1, 1, 2, 1, 1, 2, 2],
  },
  {
    special: true,
    lanes: [4, 4, 4, 4],
    queue: [4, 2, 1, 2, 3, 1, 3],
    stops: [2, 1, 1, 2, 1, 1, 1],
  },
  {
    special: true,
    lanes: [4, 4, 4, 4],
    queue: [1, 2, 1, 4, 2, 4, 2],
    stops: [1, 1, 2, 2, 2, 1, 1],
  },
  {
    special: true,
    lanes: [4, 4, 4, 4],
    queue: [2, 1, 2, 1, 3, 3, 1, 3],
    stops: [2, 2, 2, 1, 2, 1, 2, 1],
  },
  { special: true, lanes: [4, 4, 4, 4], queue: [1, 1, 3, 4, 2, 2, 2, 1], medical: 4 },
  { special: true, lanes: [4, 4, 4, 4], queue: [4, 3, 4, 1, 2, 2], medical: 4 },
  { special: true, lanes: [4, 4, 4, 4], queue: [3, 3, 1, 1, 1, 2, 3, 2], medical: 5 },
  { special: true, lanes: [4, 4, 4, 4], queue: [1, 3, 1, 3, 2, 4, 2], medical: 4 },
  { special: true, lanes: [4, 4, 4, 4], queue: [2, 2, 3, 1, 4, 2, 2], medical: 5 },
  { special: true, lanes: [4, 4, 4, 4], queue: [1, 2, 2, 3, 2, 1, 3, 2], medical: 4 },
  {
    special: true,
    lanes: [5, 5, 5, 5],
    queue: [2, 1, 4, 4, 1, 2, 3, 3],
    weights: [3, 4, 3, 2, 4, 5, 4, 3],
    limit: 5,
    danger: [1, 2, 3, 4],
    stops: [1, 2, 1, 2, 2, 1, 2, 2],
    medical: 5,
    fixed: { 7: 3 },
  },
  {
    special: true,
    lanes: [5, 5, 5, 5],
    queue: [1, 2, 3, 2, 2, 3, 3, 4],
    weights: [2, 4, 4, 5, 5, 2, 2, 2],
    limit: 5,
    danger: [1, 2, 6],
    stops: [1, 1, 2, 1, 2, 1, 1, 2],
    medical: 3,
    fixed: { 7: 3 },
  },
  {
    special: true,
    lanes: [5, 5, 5, 5],
    queue: [1, 4, 4, 1, 2, 4, 3, 1],
    weights: [1, 2, 4, 4, 1, 3, 2, 3],
    limit: 5,
    danger: [0, 5, 6],
    stops: [1, 2, 2, 1, 1, 2, 1, 2],
    medical: 4,
    fixed: { 7: 0 },
  },
  {
    special: true,
    lanes: [5, 5, 5, 5],
    queue: [1, 2, 4, 2, 3, 2, 3, 3],
    weights: [2, 3, 2, 3, 1, 2, 2, 1],
    limit: 5,
    danger: [0, 3, 7],
    stops: [1, 2, 2, 1, 1, 1, 2, 2],
    medical: 5,
    fixed: { 7: 3 },
  },
  {
    special: true,
    lanes: [5, 5, 5, 5],
    queue: [2, 4, 1, 2, 1, 4, 3, 3],
    weights: [2, 1, 1, 1, 4, 2, 5, 2],
    limit: 5,
    danger: [2, 4, 6],
    stops: [2, 1, 1, 1, 1, 1, 2, 2],
    medical: 3,
    fixed: { 7: 0 },
  },
  {
    special: true,
    lanes: [5, 5, 5, 5],
    queue: [3, 3, 1, 2, 2, 3, 4, 2],
    weights: [1, 3, 2, 1, 3, 2, 3, 1],
    limit: 5,
    danger: [1, 5, 7],
    stops: [1, 2, 2, 1, 2, 2, 2, 1],
    medical: 3,
    fixed: { 7: 0 },
  },
];
specialVoyages.forEach((v, i) =>
  voyages.push({ ...v, route: v.stops ? ['Måløy', 'Husevågøy', 'Oldeide'] : routes[i % 4] }),
);
