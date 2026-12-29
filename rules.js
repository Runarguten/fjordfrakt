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
function reason(v, free, k, last, i) {
  const n = v.queue[k];
  if (v.fixed?.[k] != null && v.fixed[k] !== i)
    return 'Denne bilen skal til felt ' + 'ABCD'[v.fixed[k]] + '.';
  if (v.swap && last === i) return 'Byt felt. Førre bil køyrde inn her.';
  if (v.limits?.[i] < n) return 'Dette feltet tek berre lengder opp til ' + v.limits[i] + '.';
  if (free[i] < n) return 'Treng ' + n + ' plassar. Her er det ' + free[i] + ' ledige.';
  return '';
}
function step(v, free, k, last, i) {
  return reason(v, free, k, last, i) ? null : advance(free, v.queue[k], i);
}
function solve(v, free = v.lanes, k = 0, last = -1, dead = new Set()) {
  if (k === v.queue.length) return [];
  const key = k + '|' + free.join(',') + '|' + (v.swap ? last : -1);
  if (dead.has(key)) return null;
  for (let i = 0; i < free.length; i++) {
    const next = step(v, free, k, last, i);
    if (!next) continue;
    const path = solve(v, next, k + 1, i, dead);
    if (path) return [i, ...path];
  }
  dead.add(key);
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
if (typeof module !== 'undefined') module.exports = { voyages, advance, solve, replay, hint, step };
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
