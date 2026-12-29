const { voyages, advance, solve, replay, hint } = require('./rules.js');
const test = require('node:test'),
  assert = require('node:assert/strict');
test('tutorial starts with just one legal choice', () => {
  assert.equal(advance([4, 2], 3, 1), null);
  assert.deepEqual(advance([4, 2], 3, 0), [1, 2]);
});
test('undo advice returns the shortest rewind', () => {
  assert.deepEqual(hint(voyages[1], [0, 1, 1]), { undo: 1, lane: 0 });
});
test('reject out of bounds and overfull', () => {
  assert.equal(replay(voyages[0], [2]), null);
  assert.equal(replay(voyages[0], [0, 0]), null);
});
voyages.forEach((v, i) =>
  test('voyage ' + (i + 1) + ' has an exact solution', () => {
    const path = solve(v.lanes, v.queue);
    assert.ok(path);
    assert.deepEqual(
      replay(v, path),
      v.lanes.map(() => 0),
    );
    const seen = new Set();
    function check(moves) {
      const free = replay(v, moves);
      const key = moves.length + '-' + free.join();
      if (seen.has(key) || moves.length === v.queue.length) return;
      seen.add(key);
      const tip = hint(v, moves);
      const after = moves.slice(0, moves.length - tip.undo).concat(tip.lane);
      assert.ok(solve(replay(v, after), v.queue.slice(after.length)));
      free.forEach((n, lane) => {
        if (n >= v.queue[moves.length]) check([...moves, lane]);
      });
    }
    check([]);
  }),
);
