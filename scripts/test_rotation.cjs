'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../dist/engine.js');
require('../dist/rotation.js');
globalThis.window = {RDI18n: {text: (_zh, en) => en}};
require('../dist/matrix.js');

function fixture() {
  const state = VB.createState();
  const teams = ['North', 'South'].map(name => VB.addTeam(state, name,
    ['S', 'OH', 'MB', 'OPP', 'OH', 'MB', 'L', 'DS'].map((pos, i) => ({code: name + (i + 1), pos}))));
  const set = VB.addSet(state, ...teams.map(team => team.id));
  const [a, b] = set.rosters.map(team => team.players.map(p => p.id));
  const config = {firstServe: teams[0].id, sides: [a, b].map(ids => ({positions: ids.slice(0, 6), libero: ids[6]}))};
  Rotation.configure(set, config);
  const hit = (player, key, delta) => Rotation.adjust(state, set, set.points.length - 1, player, key, delta);
  const line = () => Rotation.court(state, set, set.points.length - 1);
  const advance = () => VB.advance(state, set, set.points.length - 1);
  const sub = (outId, inId) => Rotation.substitute(state, set, set.points.length - 1, outId, inId);
  return {state, set, a, b, config, hit, line, advance, sub};
}

test('set has six unique starters per side, with an optional separate libero and a chosen first server', () => {
  const {set, a, b, config, line} = fixture();
  assert.equal(line().serverId, a[0]);
  assert.throws(() => Rotation.configure(set, {...config, firstServe: 'missing'}));
  assert.throws(() => Rotation.configure(set, {...config, sides: [{positions: [a[0], ...a.slice(0, 5)]}, config.sides[1]]}));
  assert.throws(() => Rotation.configure(set, {...config, sides: [{positions: b.slice(0, 6)}, config.sides[1]]}));
  assert.throws(() => Rotation.configure(set, {...config, sides: [{positions: a.slice(0, 6), libero: a[2]}, config.sides[1]]}));
  Rotation.configure(set, {firstServe: set.teamIds[1], sides: [a, b].map(ids => ({positions: ids.slice(0, 6)}))});
  assert.equal(line().serverId, b[0]);
  assert.equal(line().sides[1].libero, null);
});

test('ordinary attempts, side-out P2→P1, service retention, closing and reopening', () => {
  const {state, set, a, b, hit, line, advance} = fixture();
  const attempts = () => set.teamIds.map(id => VB.totals(state, set).teams[id].serve);
  assert.deepEqual(attempts(), [0, 0]);
  assert.throws(() => hit(a[0], 'serve'));
  assert.throws(() => hit(b[0], 'ace'));
  assert.throws(() => hit(a[6], 'dig'));
  assert.throws(() => hit(a[2], 'receiveGood'));
  assert.deepEqual(set.points[0].counts, {});
  hit(b[3], 'receiveGood');
  hit(a[4], 'kill');
  assert.deepEqual(attempts(), [1, 0]);
  advance();
  assert.equal(line().serverId, a[0]);
  hit(a[0], 'serveErr');
  advance();
  assert.equal(line().serverId, b[1]);
  assert.deepEqual(attempts(), [2, 0]);
  hit(b[1], 'ace');
  advance();
  assert.equal(line().serverId, b[1]);
  hit(b[1], 'serveErr');
  advance();
  assert.equal(line().serverId, a[1]);
  const before = attempts();
  VB.finish(state, set);
  assert.equal(set.points.length, 4);
  assert.deepEqual(attempts(), before);
  VB.reopen(state, set);
  assert.equal(line().serverId, a[1]);
  assert.deepEqual(attempts(), before);
  assert.deepEqual(VB.parse(JSON.stringify(state)), state);
});

test('ACE or service-error decrement and undo cannot double-count or leave a phantom serve', () => {
  for (const key of ['ace', 'serveErr']) {
    const {state, set, a, hit} = fixture();
    const up = hit(a[0], key);
    assert.deepEqual(set.points[0].counts[a[0]], {serve: 1, [key]: 1});
    assert.throws(() => hit(a[0], key));
    assert.throws(() => hit(a[0], key === 'ace' ? 'serveErr' : 'ace'));
    const down = hit(a[0], key, -1);
    assert.deepEqual(set.points[0].counts, {});
    Rotation.undo(state, set, 0, down);
    assert.deepEqual(set.points[0].counts[a[0]], {serve: 1, [key]: 1});
    Rotation.undo(state, set, 0, up);
    assert.deepEqual(set.points[0].counts, {});
    assert.throws(() => hit(a[0], key, -1));
    assert.deepEqual(set.points[0].counts, {});
  }
});

test('substitution inherits the service slot; bench is absent until actual entry; imports replay the lineup', () => {
  const {state, set, a, b, hit, line, sub, advance} = fixture();
  assert.equal(Rotation.participants(set).size, 12);
  hit(a[0], 'ace');
  assert.throws(() => sub(a[0], a[7]));
  advance();
  sub(a[0], a[7]);
  assert.equal(line().serverId, a[7]);
  assert.equal(Rotation.participants(set, 0).has(a[7]), false);
  assert.equal(Rotation.participants(set).has(a[7]), true);
  assert.equal(Rotation.participants(set).has(b[7]), false);
  assert.throws(() => hit(a[0], 'ace'));
  hit(a[7], 'ace');
  assert.equal(VB.totals(state, set).players[a[0]].serve, 1);
  assert.equal(VB.totals(state, set).players[a[7]].serve, 1);
  const restored = VB.parse(JSON.stringify(state));
  assert.deepEqual(Rotation.court(restored, restored.sets[0], 1), line());
  const invalid = structuredClone(set);
  invalid.points[1].counts[a[0]] = {dig: 1};
  assert.throws(() => Rotation.validate(state, invalid));
  invalid.points[1].substitutions[0].in = b[7];
  assert.throws(() => Rotation.validate(state, invalid));
});

test('libero covers a back-row player, whose automatic return precedes a front-row rally', () => {
  const {state, set, a, b, hit, sub, line, advance} = fixture();
  assert.throws(() => sub(a[0], a[6])); // server
  assert.throws(() => sub(b[1], b[6])); // front row
  sub(b[4], b[6]);
  assert.deepEqual(Rotation.eligible(state, set, 0, b[6]), [b[4]]);
  assert.throws(() => sub(b[3], b[4]));
  sub(b[6], b[4]);
  assert.equal(Rotation.participants(set).has(b[6]), false);
  sub(b[4], b[6]);
  hit(b[6], 'receiveGood');
  hit(b[2], 'kill');
  advance();
  assert.equal(line().serverId, b[1]);
  assert.equal(line().sides[1].positions[3], b[4]);
  assert.ok(!line().sides[1].positions.includes(b[6]));
  assert.ok(Rotation.participants(set).has(b[6]));
});

test('historic edits preserve explicit and ordinary serve attribution and roll back a conflicting click', () => {
  const {state, set, a, b, hit, advance} = fixture();
  hit(b[3], 'receive');
  hit(a[2], 'kill');
  advance();
  hit(b[1], 'receive');
  hit(a[3], 'kill');
  const original = structuredClone(set.points);
  // A new B-side terminal action would leave the first rally's winner unresolved.
  assert.throws(() => Rotation.adjust(state, set, 0, b[0], 'kill'));
  assert.deepEqual(set.points, original);
  set.points[0].winner = set.teamIds[1];
  const persistedCounts = structuredClone(set.points[1].counts);
  assert.throws(() => Rotation.sync(state, set));
  assert.deepEqual(set.points[1].counts, persistedCounts);
});

test('manual legacy sets retain manual counts and participant evidence', () => {
  const {state, set, a, hit} = fixture();
  delete set.rotation;
  assert.equal(Rotation.court(state, set, 0), null);
  assert.deepEqual([...Rotation.participants(set)], []);
  const receipt = hit(a[7], 'ace');
  assert.deepEqual([...Rotation.participants(set)], [a[7]]);
  assert.deepEqual(Rotation.eligible(state, set, 0, a[7]), []);
  Rotation.undo(state, set, 0, receipt);
  assert.deepEqual(set.points[0].counts, {});
});

function sheetRows(state, set, index = set.points.length - 1) {
  const html = window.renderRallySheet({
    state, set, point: set.points[index], categories: [['Serve', 'serve', [['ace', 'Ace']]]],
    correcting: false, esc: String, icon: () => ''
  });
  return Array.from(html.matchAll(/<tr class="athlete-row">([\s\S]*?)<\/tr>/g), ([, row]) => {
    const button = row.match(/<button [^>]*data-key="ace"[^>]*>/)[0];
    const id = button.match(/data-player="([^"]+)"/)[1];
    const code = row.match(/class="athlete-id">([^<]+)</)[1];
    const slot = row.match(/class="rotation-slot( serving)?">([IV]+)(?: · Serve)?</);
    assert.equal(code, set.rosters.flatMap(team => team.players).find(player => player.id === id).code);
    if (slot) {
      assert.equal(!button.includes('disabled'), Boolean(slot[1]));
      assert.equal(row.match(/data-sub-out="([^"]+)"/)[1], id);
    }
    return {id, zone: slot?.[2], server: Boolean(slot?.[1])};
  });
}

test('rally sheet keeps selected lineup rows fixed as service changes, including substitutions and libero returns', () => {
  const {state, set, a, b, hit, advance, sub} = fixture();
  const north = [a[3], a[1], a[5], a[4], a[0], a[2]];
  const south = [b[4], b[2], b[0], b[3], b[5], b[1]];
  Rotation.configure(set, {firstServe: set.teamIds[0], sides: [
    {positions: north, libero: a[6]}, {positions: south, libero: b[6]}
  ]});
  function checkSheet(northRows, southRows, server, index) {
    const rows = sheetRows(state, set, index);
    assert.deepEqual(rows.map(row => row.id), [...northRows, ...southRows]);
    assert.deepEqual(rows.filter(row => row.server).map(row => [row.id, row.zone]), [[server, 'I']]);
    return rows;
  }
  checkSheet(north, south, north[0]);
  sub(south[4], b[6]);
  const withLibero = [...south];
  withLibero[4] = b[6];
  checkSheet(north, withLibero, north[0]);
  hit(north[0], 'serveErr');
  advance();
  const afterSideOut = checkSheet(north, south, south[1]);
  assert.equal(afterSideOut[6].zone, 'VI');
  sub(south[1], b[7]);
  const withSub = [...south];
  withSub[1] = b[7];
  checkSheet(north, withSub, b[7]);
  hit(b[7], 'ace');
  advance();
  checkSheet(north, withSub, b[7]);
  hit(b[7], 'serveErr');
  advance();
  checkSheet(north, withSub, north[1]);
  for (let next = 2; next <= 6; next++) {
    hit(north[next - 1], 'serveErr');
    advance();
    checkSheet(north, withSub, withSub[next % 6]);
    hit(withSub[next % 6], 'serveErr');
    advance();
    checkSheet(north, withSub, north[next % 6]);
  }
  checkSheet(north, withLibero, north[0], 0);
  checkSheet(north, withSub, b[7], 1);
});

test('manual sets keep their full roster order and have no automatic server marker', () => {
  const {state, set, a, b} = fixture();
  delete set.rotation;
  const rows = sheetRows(state, set);
  assert.deepEqual(rows.map(row => row.id), [...a, ...b]);
  assert.ok(rows.every(row => !row.server && row.zone === undefined));
});
