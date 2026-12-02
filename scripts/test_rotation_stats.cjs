'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../dist/engine.js');
require('../dist/rotation.js');
require('../dist/game.js');
require('../dist/transfer.js');

function independentSet(reversed = false) {
  const state = VB.createState();
  const teams = ['Home', 'Away'].map(name => VB.addTeam(state, name,
    ['S', 'OH', 'MB', 'OPP', 'OH', 'MB', 'L', 'OH', 'S'].map((pos, i) => ({code: name + (i + 1), pos}))));
  if (reversed) teams.reverse();
  const set = VB.addSet(state, teams[0].id, teams[1].id);
  return {state, set};
}

function configure(set) {
  Rotation.configure(set, {firstServe: set.teamIds[0], sides: set.rosters.map(team => ({
    positions: team.players.slice(0, 6).map(p => p.id), libero: team.players[6].id
  }))});
}

function recordAce(state, set, i, server) {
  Rotation.adjust(state, set, i, server, 'ace');
  VB.advance(state, set, i);
}

test('manual-set reports include only players with a recorded action and preserve the backup roster', () => {
  const {state, set} = independentSet();
  const [home, away] = set.rosters;
  recordAce(state, set, 0, home.players[0].id);
  set.points[0].counts[home.players[6].id] = {dig: 0};
  set.points[1].counts[away.players[8].id] = {dig: 1};
  assert.deepEqual(VB.playedRosters(set, 0).map(team => team.players.map(p => p.id)), [[home.players[0].id], []]);
  assert.deepEqual(Object.keys(VB.totals(state, set).players), [home.players[0].id, away.players[8].id]);
  assert.equal(VB.parse(JSON.stringify(state)).sets[0].rosters[0].players.length, 9);
});

test('matching two devices with opposite team order remaps lineups, libero, substitutions and appearance statistics', async () => {
  const first = independentSet(), second = independentSet(true);
  configure(first.set);
  configure(second.set);
  const [home, away] = first.set.rosters;
  recordAce(first.state, first.set, 0, home.players[0].id);
  away.players[6].pos = 'OH';
  Rotation.substitute(first.state, first.set, 1, away.players[5].id, away.players[6].id);
  recordAce(first.state, first.set, 1, home.players[0].id);
  VB.finish(first.state, first.set);
  assert.equal(Object.hasOwn(VB.totals(first.state, first.set, 0).players, away.players[6].id), false);
  assert.equal(VB.totals(first.state, first.set).players[away.players[6].id].serve, 0);

  const [otherAway, otherHome] = second.set.rosters;
  otherHome.players[1].pos = 'OPP';
  recordAce(second.state, second.set, 0, otherAway.players[0].id);
  Rotation.substitute(second.state, second.set, 1, otherAway.players[0].id, otherAway.players[7].id);
  recordAce(second.state, second.set, 1, otherAway.players[7].id);
  VB.finish(second.state, second.set);

  const entries = [first, second].map(({state, set}, index) => ({state, setId: set.id, number: index + 1}));
  const links = [{a: home.players[0].id, b: away.players[6].id}, {a: home.players[8].id, b: away.players[8].id}];
  const merged = VolleyGame.merge(entries, {crossTeamLinks: links});
  const [, remapped] = merged.sets;
  assert.deepEqual(remapped.teamIds, [home.id, away.id]);
  assert.equal(remapped.rotation.firstServe, away.id);
  assert.deepEqual(remapped.rotation.sides[1].positions, away.players.slice(0, 6).map(p => p.id));
  assert.equal(remapped.rotation.sides[0].libero, home.players[6].id);
  assert.deepEqual(remapped.points[1].substitutions, [{side: 1, out: away.players[0].id, in: away.players[7].id}]);
  assert.equal(remapped.points[1].counts[away.players[7].id].ace, 1);
  assert.equal(remapped.rosters[0].players.length, 9);
  assert.deepEqual(merged.game.crossTeamLinks, links);
  const report = VolleyGame.summary(merged);
  assert.deepEqual(report.rosters.map(team => team.players.length), [6, 8]);
  assert.deepEqual(report.sets.map(set => set.rosters.map(t => t.players.length)), [[6, 7], [6, 7]]);
  assert.deepEqual(report.rosters[0].players[1].positions, ['OH', 'OPP']);
  assert.deepEqual(report.rosters[1].players.find(p => p.id === away.players[6].id).positions, ['L']);
  assert.equal(report.players[home.players[1].id].dig, 0);
  assert.equal(report.teams[away.id].serve, 2);
  assert.equal(report.players[away.players[7].id].serve, 1);
  assert.equal(report.crossTeamPlayers.length, 1);
  assert.deepEqual(report.crossTeamPlayers[0].members.map(member => member.setNumbers), [[1, 2], [1]]);
  assert.equal(report.linkRosters[0].players.length, 9);
  for (const format of ['json', 'txt']) {
    const restored = await RDTransfer.readBackupFile(RDTransfer.backupBlob(merged, format));
    assert.deepEqual(restored, merged);
    assert.deepEqual(VolleyGame.summary(restored), report);
  }
});
