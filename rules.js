// Coordinates are relative to the first occupied cell on the top edge.
const shapes = [
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [
    [0, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
    [0, 2],
  ],
];
function rotate(shape) {
  const points = shape
    .map(([x, y]) => [-y, x])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return points.map(([x, y]) => [x - points[0][0], y - points[0][1]]);
}
function start(seed = 1) {
  return {
    seed,
    grid: [1, 1, 1, ...Array(33).fill(0)],
    hand: [0, 1, 2],
    moves: 0,
    units: 0,
    points: 0,
  };
}
function fit(grid, shape, cell) {
  const slots = [];
  for (const [dx, dy] of shape) {
    const x = (cell % 6) + dx,
      y = Math.floor(cell / 6) + dy;
    if (x < 0 || x >= 6 || y < 0 || y >= 6 || grid[y * 6 + x]) return null;
    slots.push(y * 6 + x);
  }
  return slots;
}
const express = (s) => Math.floor(s.moves / 3) % 6;
function place(s, slot, turns, cell) {
  let shape = shapes[s.hand[slot]];
  for (let i = 0; i < turns; i++) shape = rotate(shape);
  const cells = fit(s.grid, shape, cell);
  if (!cells) return null;
  const grid = s.grid.slice();
  for (const i of cells) grid[i] = slot + 1;
  const remove = new Set();
  let units = 0;
  for (let i = 0; i < 6; i++)
    for (const vertical of [false, true]) {
      const line = Array.from({ length: 6 }, (_, j) =>
        vertical ? j * 6 + i : i * 6 + j,
      );
      if (line.every((k) => grid[k])) {
        units += !vertical && i === express(s) ? 2 : 1;
        line.forEach((k) => remove.add(k));
      }
    }
  remove.forEach((i) => (grid[i] = 0));
  const seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  const hand = s.hand.slice();
  hand[slot] = Math.floor(
    (seed / 2 ** 32) * Math.min(9, 5 + Math.floor((s.moves + 1) / 6)),
  );
  return {
    grid,
    hand,
    seed,
    moves: s.moves + 1,
    units: s.units + units,
    points: s.points + 10 * cells.length + 100 * units * units,
  };
}
function stuck(s) {
  return s.hand.every((id) => {
    let shape = shapes[id];
    for (let i = 0; i < 4; i++) {
      if (s.grid.some((_, k) => fit(s.grid, shape, k))) return false;
      shape = rotate(shape);
    }
    return true;
  });
}
if (typeof module !== 'undefined')
  module.exports = { start, fit, place, shapes, rotate, stuck, express };
