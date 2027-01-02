const { voyages, advance, solve, replay, hint, step } = require('./rules.js');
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
    const path = solve(v);
    assert.ok(path);
    assert.deepEqual(
      [...replay(v, path)],
      v.lanes.map(() => 0),
    );
    const seen = new Set();
    function check(moves) {
      const free = replay(v, moves);
      const key = v.special
        ? moves.join(',')
        : moves.length + '-' + free.join() + '-' + moves.at(-1);
      if (seen.has(key) || moves.length === v.queue.length) return;
      seen.add(key);
      const tip = hint(v, moves);
      const after = moves.slice(0, moves.length - tip.undo).concat(tip.lane);
      assert.ok(solve(v, replay(v, after), after.length, after.at(-1)));
      free.forEach((n, lane) => {
        if (step(v, free, moves.length, moves.at(-1), lane)) check([...moves, lane]);
      });
    }
    check([]);
  }),
);
function paths(v, f = v.lanes, k = 0, last = -1) {
  if (k === v.queue.length) return 1;
  return f.reduce((sum, n, i) => {
    const next = step(v, f, k, last, i);
    return sum + (next ? paths(v, next, k + 1, i) : 0);
  }, 0);
}
test('all final voyages have exactly one winning sequence', () => {
  assert.equal(voyages.length, 78);
  for (const v of [...voyages.slice(42, 48), ...voyages.slice(72)]) assert.equal(paths(v), 1);
});
test('the three restrictions apply even if room remains', () => {
  const v = { lanes: [4, 4], queue: [3, 2], limits: [2, 4], fixed: { 1: 0 }, swap: true };
  assert.equal(step(v, v.lanes, 0, -1, 0), null);
  assert.equal(step(v, v.lanes, 1, -1, 1), null);
  assert.equal(step(v, v.lanes, 1, 0, 0), null);
});
test('weights must stay within limit and finish level', () => {
  const v = {
    special: true,
    lanes: [1, 1, 1, 1],
    queue: [1, 1, 1, 1],
    weights: [3, 3, 2, 2],
    limit: 5,
  };
  assert.equal(replay(v, [0, 1]), null);
  assert.ok(replay(v, [0, 2, 1, 3]));
  assert.equal(replay({ ...v, weights: [3, 3, 2, 1] }, [0, 2, 1, 3]), null);
});
test('hazard only forbids adjacent overlapping rows', () => {
  const v = { special: true, lanes: [3, 3, 3], queue: [1, 1, 1], danger: [0, 2] };
  assert.equal(replay(v, [0, 2, 1]), null);
  assert.ok(replay(v, [0, 1, 1]));
  assert.ok(replay(v, [0, 0, 2]));
});
test('ambulance needs an empty lane, stops unload from bow', () => {
  const v = { special: true, lanes: [4, 4], queue: [1, 2], medical: 1 };
  assert.equal(replay(v, [0, 0]), null);
  assert.ok(replay(v, [0, 1]));
  assert.equal(replay({ ...v, medical: null, stops: [2, 1] }, [1, 1]), null);
  assert.ok(replay({ ...v, medical: null, stops: [1, 2] }, [1, 1]));
});
