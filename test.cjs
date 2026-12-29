const { start, place, fit, rotate, shapes, stuck } = require('./rules.js');
const test = require('node:test'),
  assert = require('node:assert/strict');
test('gold row counts twice', () => {
  const s = start();
  const n = place(s, 0, 0, 3);
  assert.equal(n.units, 2);
  assert.equal(n.points, 430);
  assert.ok(n.grid.every((x) => !x));
  assert.equal(s.moves, 0);
});
test('bounds and collisions', () => {
  for (const i of [0, 5, 35]) assert.equal(place(start(), 0, 0, i), null);
});
test('rotation cycle', () => {
  for (const a of shapes)
    assert.deepEqual(rotate(rotate(rotate(rotate(a)))), a);
});
test('cross unloads once per line', () => {
  const s = start();
  s.grid.fill(0);
  for (let i = 1; i < 6; i++) s.grid[i * 6] = 1;
  s.grid.fill(1, 3, 6);
  assert.equal(place(s, 0, 0, 0).units, 3);
});
test('blocked board', () => {
  const s = start();
  s.grid.fill(1);
  assert.ok(stuck(s));
  s.grid[0] = s.grid[6] = 0;
  assert.ok(!stuck(s));
});
