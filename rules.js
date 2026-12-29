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
function solve(lanes, queue, dead = new Set()) {
  if (!queue.length) return [];
  const key = queue.length + '|' + [...lanes].sort().join(',');
  if (dead.has(key)) return null;
  for (let i = 0; i < lanes.length; i++) {
    const next = advance(lanes, queue[0], i);
    if (!next) continue;
    const path = solve(next, queue.slice(1), dead);
    if (path) return [i, ...path];
  }
  dead.add(key);
  return null;
}
function replay(level, moves) {
  let free = level.lanes;
  for (const [i, lane] of moves.entries()) {
    free = advance(free, level.queue[i], lane);
    if (!free) return null;
  }
  return free;
}
// Rewind only as far as necessary to recover a solvable position.
function hint(level, moves) {
  for (let n = moves.length; n >= 0; n--) {
    const path = solve(replay(level, moves.slice(0, n)), level.queue.slice(n));
    if (path) return { undo: moves.length - n, lane: path[0] };
  }
}
if (typeof module !== 'undefined') module.exports = { voyages, advance, solve, replay, hint };
