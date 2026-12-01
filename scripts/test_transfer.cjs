'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
require('../dist/engine.js');
require('../dist/transfer.js');

// An RD1 record created with gzip outside RallyDesk, before scoringVersion existed.
const originalCode = 'RD1.H4sIAAAAAAAACqtWKkstKs7Mz1OyMtRRKklNzC1WsoqO1VEqTi0Bs2oBgwpAFiIAAAA';

function match() {
  const state = VB.demo();
  const [a, b] = state.teams;
  a.name = '海风 🏐';
  b.players[0].code = '小川';
  b.players[0].pos = 'L';
  VB.addSet(state, a.id, b.id);
  state.game = {
    version: 1,
    teamIds: [a.id, b.id],
    setIds: state.sets.map(set => set.id),
    crossTeamLinks: [{a: a.players[0].id, b: b.players[0].id}]
  };
  return state;
}

test('reads an original RD1 code and migrates legacy scoring', async () => {
  assert.deepEqual(await RDTransfer.decode(originalCode), VB.createState());
});

test('RD1 and raw JSON preserve both sets, rosters, rallies and cross-team links', async () => {
  const state = match();
  const code = await RDTransfer.encode(state);
  assert.match(code, /^RD1\.[A-Za-z0-9_-]+$/);
  assert.deepEqual(await RDTransfer.decode(code), state);
  assert.deepEqual(await RDTransfer.decode(JSON.stringify(state, null, 2)), state);
});

test('rejects truncated codes and broken or unrelated JSON', async () => {
  await assert.rejects(RDTransfer.decode(originalCode.slice(0, -8)));
  await assert.rejects(RDTransfer.decode('{"teams":['));
  await assert.rejects(RDTransfer.decode('{"unrelated":true}'));
});

test('multipart messages can be reordered and repeated, but must be complete and intact', async () => {
  const state = match();
  for (let i = 0; i < 50; i++) VB.addSet(state, ...state.game.teamIds);
  const parts = RDTransfer.split(await RDTransfer.encode(state));
  assert.ok(parts.length > 1);
  const outOfOrder = [...parts].reverse().concat(parts[0]);
  assert.deepEqual(await RDTransfer.decode(outOfOrder.join('\n')), state);
  await assert.rejects(RDTransfer.decode(parts.slice(1).join('\n')));
  const damaged = parts[0].slice(0, -1) + (parts[0].endsWith('A') ? 'B' : 'A');
  await assert.rejects(RDTransfer.decode([damaged, ...parts.slice(1)].join('\n')));
});

test('browsers without compression streams can still exchange raw JSON', async t => {
  const {CompressionStream, DecompressionStream} = globalThis;
  t.after(() => Object.assign(globalThis, {CompressionStream, DecompressionStream}));
  Object.assign(globalThis, {CompressionStream: undefined, DecompressionStream: undefined});
  const state = match();
  const raw = await RDTransfer.encode(state);
  assert.deepEqual(JSON.parse(raw), state);
  assert.deepEqual(await RDTransfer.decode(raw), state);
  await assert.rejects(RDTransfer.decode(originalCode));
});
