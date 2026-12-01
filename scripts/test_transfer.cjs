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
  assert.deepEqual(await RDTransfer.readBackupFile(new Blob(outOfOrder.map(part => part + '\r\n'))), state);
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

test('TXT and JSON preserve entire matches and individual set snapshots as UTF-8', async () => {
  const state = match();
  const set = state.sets[1];
  const single = {version: 1, scoringVersion: state.scoringVersion, teams: set.rosters, sets: [set]};
  for (const source of [state, single]) {
    const json = JSON.stringify(source, null, 2);
    for (const [format, type, content] of [
      ['txt', 'text/plain;charset=utf-8', json + '\n'],
      ['json', 'application/json', json]
    ]) {
      const file = RDTransfer.backupBlob(source, format);
      assert.equal(file.type, type);
      assert.deepEqual(Buffer.from(await file.arrayBuffer()), Buffer.from(content, 'utf8'));
      assert.deepEqual(await RDTransfer.readBackupFile(file), source);
    }
  }
});

test('the file reader accepts a UTF-8 BOM and ignores Android provider MIME types', async () => {
  const legacyJson = '{"version":1,"teams":[],"sets":[]}';
  for (const text of [legacyJson, originalCode]) {
    const file = new Blob(['\uFEFF ', text, '\r\n'], {type: 'application/octet-stream'});
    assert.deepEqual(await RDTransfer.readBackupFile(file), VB.createState());
  }
});

test('raw backup files can exceed the clipboard size limit', async () => {
  const json = JSON.stringify(VB.createState());
  const largeFile = new Blob([' '.repeat(8 * 1024 * 1024), json]);
  assert.deepEqual(await RDTransfer.readBackupFile(largeFile), VB.createState());
});

test('incorrect files and invalid UTF-8 are rejected before they can change a roster', async () => {
  const invalidUtf8 = new Blob(['{"version":1,"teams":[],"sets":[],"note":"', Uint8Array.of(0xff), '"}']);
  for (const file of [new Blob([]), new Blob(['Box score']), new Blob(['{}']), invalidUtf8, new Blob([originalCode.slice(0, -6)])]) {
    await assert.rejects(RDTransfer.readBackupFile(file));
  }
  const media = new Blob(['RIFF', new Uint8Array(9 * 1024 * 1024)]);
  let buffered = false;
  media.arrayBuffer = () => { buffered = true; throw new Error('unexpected read'); };
  await assert.rejects(RDTransfer.readBackupFile(media));
  assert.equal(buffered, false);
});
