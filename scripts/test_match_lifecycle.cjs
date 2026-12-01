'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../dist/engine.js');
require('../dist/game.js');

test('reopening an earlier set restores scoring without changing the match or duplicating the last point', () => {
  const state = VB.demo();
  const first = state.sets[0];
  const second = VB.addSet(state, ...first.teamIds);
  first.number = 1;
  state.game = {
    version: 1, teamIds: first.teamIds, setIds: [first.id, second.id],
    crossTeamLinks: [{a: first.rosters[0].players[0].id, b: first.rosters[1].players[0].id}]
  };
  VB.finish(state, first);
  const closed = structuredClone(first);
  const other = structuredClone(second);
  const match = structuredClone(state.game);
  const score = VB.score(state, first);
  const totals = VB.totals(state, first);
  assert.deepEqual(VolleyGame.summary(state).wins, [1, 0]);

  const i = VB.reopen(state, first);
  assert.equal(i, closed.points.length);
  assert.deepEqual(first.points.slice(0, i), closed.points);
  assert.deepEqual(VB.score(state, first), score);
  assert.deepEqual(VB.totals(state, first), totals);
  assert.deepEqual(VolleyGame.summary(state).wins, [0, 0]);
  assert.equal(VB.reopen(state, first), i);
  assert.equal(first.points.length, i + 1);
  assert.equal(first.points[i].confirmed, false);
  assert.deepEqual(first.points[i].counts, {});

  VB.bump(first, first.points[i].id, first.rosters[1].players[0].id, 'ace');
  VB.advance(state, first, i);
  VB.finish(state, first);
  assert.equal(first.number, 1);
  assert.deepEqual(VB.score(state, first), [score[0], score[1] + 1]);
  assert.equal(first.points.length, closed.points.length + 1);
  assert.deepEqual(state.game, match);
  assert.deepEqual(second, other);
  assert.deepEqual(VB.parse(JSON.stringify(state)), state);
});

test('legacy finished sets preserve a blank or in-progress final rally on reopening', () => {
  for (const hasDraft of [false, true]) {
    const source = VB.demo();
    const set = source.sets[0];
    set.finished = true;
    if (hasDraft) {
      delete set.closed;
      VB.bump(set, set.points.at(-1).id, set.rosters[0].players[0].id, 'dig');
    }
    const saved = VB.parse(JSON.stringify(source));
    const restored = saved.sets[0];
    assert.equal(restored.closed, true);
    const tailIndex = set.points.length - 1;
    assert.equal(VB.reopen(saved, restored), tailIndex);
    assert.equal(restored.closed, false);
    assert.equal('finished' in restored, false);
    assert.deepEqual(restored.points, set.points);
    assert.deepEqual(VB.parse(JSON.stringify(saved)), saved);
  }
});
