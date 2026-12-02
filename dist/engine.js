/* The recording model is shared by the hosted page and the offline edition. */
(() => {
  'use strict';

  const t = (zh, en) => globalThis.RDI18n?.text(zh, en) ?? zh;

  const stats = Object.freeze([
    'serve', 'ace', 'serveErr', 'receive', 'receiveErr', 'receiveHalf',
    'receiveGood', 'receivePerfect', 'attack', 'kill', 'attackErr', 'dig', 'block', 'blockTouch', 'foul'
  ]);
  const positions = Object.freeze(['S', 'OH', 'OPP', 'MB', 'L', 'DS']);
  const storageKey = 'volley-desk.record.v1';
  const additiveStats = Object.freeze([...stats, 'pointCredits', 'pointDebits']);
  const emptyCounts = () => Object.fromEntries(additiveStats.map(key => [key, 0]));
  const copy = value => JSON.parse(JSON.stringify(value));
  const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const cleanText = value => typeof value === 'string' ? value.trim() : '';
  const lower = value => value.toLocaleLowerCase();

  function check(condition, message) {
    if (!condition) throw new Error(message);
  }

  function id(prefix) {
    const words = new Uint32Array(4);
    globalThis.crypto.getRandomValues(words);
    return prefix + '_' + Array.from(words, word => word.toString(36)).join('-');
  }

  function isId(value) {
    return typeof value === 'string' && /^[A-Za-z0-9_-]+$/.test(value) && !(value in Object.prototype);
  }

  function createState() {
    return {version: 1, scoringVersion: 2, teams: [], sets: []};
  }

  function makePoint() {
    return {id: id('point'), counts: {}, winner: null, confirmed: false};
  }

  function cleanTeam(state, oldTeam, name, roster) {
    name = cleanText(name);
    check(name, t('请填写队名。', 'Enter a team name.'));
    check(!state.teams.some(team => team !== oldTeam && lower(team.name) === lower(name)), t('已有同名队伍，请换一个队名。', 'A team already uses that name. Choose a different name.'));
    check(Array.isArray(roster) && roster.length, t('请至少添加一名队员。', 'Add at least one player.'));
    const codes = new Set();
    const ids = new Set();
    const players = roster.map((input, index) => {
      const code = cleanText(input?.code);
      const pos = cleanText(input?.pos).toUpperCase();
      check(code, t('请填写第 ' + (index + 1) + ' 名队员的代号。', 'Enter a code for player ' + (index + 1) + '.'));
      check(!codes.has(lower(code)), t('队员代号「' + code + '」重复。', 'Player code “' + code + '” is already in use.'));
      check(positions.includes(pos), t('请选择「' + code + '」的位置。', 'Select a position for ' + code + '.'));
      codes.add(lower(code));
      const retained = oldTeam?.players.find(player => player.id === input.id);
      const playerId = retained ? retained.id : id('p');
      check(!ids.has(playerId), t('同一名队员出现多次。', 'The same player appears more than once.'));
      ids.add(playerId);
      return {id: playerId, code, pos};
    });
    return {id: oldTeam?.id ?? id('team'), name, players};
  }

  function addTeam(state, name, players) {
    const team = cleanTeam(state, null, name, players);
    state.teams.push(team);
    return team;
  }

  function updateTeam(state, teamId, name, players) {
    const index = state.teams.findIndex(team => team.id === teamId);
    check(index >= 0, t('找不到这支队伍。', 'Team not found.'));
    const team = cleanTeam(state, state.teams[index], name, players);
    state.teams[index] = team;
    return team;
  }

  function addSet(state, teamAId, teamBId) {
    check(teamAId !== teamBId, t('请选择两支不同的队伍。', 'Select two different teams.'));
    const teamIds = [teamAId, teamBId];
    const rosters = teamIds.map(teamId => {
      const team = state.teams.find(item => item.id === teamId);
      check(team, t('找不到所选的队伍。', 'Selected team not found.'));
      return copy(team);
    });
    const set = {id: id('set'), teamIds, rosters, points: [makePoint()], closed: false};
    state.sets.push(set);
    const game = state.game;
    if (game?.version === 1 && Array.isArray(game.setIds) && game.setIds.length &&
        Array.isArray(game.teamIds) && game.teamIds.length === 2 && teamIds.every(teamId => game.teamIds.includes(teamId))) {
      set.number = game.setIds.length + 1;
      game.setIds.push(set.id);
    }
    return set;
  }

  const statGroups = [
    ['serve', 'ace', 'serveErr'],
    ['receive', 'receiveErr', 'receiveHalf', 'receiveGood', 'receivePerfect'],
    ['attack', 'kill', 'attackErr']
  ];
  const singleGroups = statGroups.slice(0, 2);
  const singleFields = singleGroups.flat();
  const groupLabels = {serve: ['发球', 'serve'], receive: ['一传', 'reception'], attack: ['进攻', 'attack attempt']};
  const fieldsFor = stat => statGroups.find(group => group.includes(stat)) ?? [stat];
  const isSingle = group => group[0] === 'serve' || group[0] === 'receive';
  const resultSum = (row, fields) => fields.slice(1).reduce((n, key) => n + (row[key] ?? 0), 0);
  const readGroup = (row, fields) => Object.fromEntries(fields.map(key => [key, row?.[key] ?? 0]));

  function scopedIssues(set, counts, focus) {
    const sides = set.rosters.map(team => {
      const side = {serve: 0, ace: 0, serveErr: 0, receive: 0};
      for (const player of team.players) {
        const row = counts[player.id];
        if (!row) continue;
        // Legacy data can have a result without its attempt. This still
        // occupies the team's one serve/reception for the rally.
        for (const fields of singleGroups) {
          const total = fields[0];
          side[total] += Math.max(row[total] ?? 0, resultSum(row, fields));
        }
        side.ace += row.ace ?? 0;
        side.serveErr += row.serveErr ?? 0;
      }
      return side;
    });
    const issues = [];
    const serves = sides[0].serve + sides[1].serve;
    const receptions = sides[0].receive + sides[1].receive;
    if (focus !== 'receive' && serves > 1)
      issues.push(t('这一分双方合计只能发球一次。请先减去原有发球记录，再更换队员或结果。', 'Only one serve is allowed per rally across both teams. Remove the existing serve before changing the server or result.'));
    if (focus !== 'serve' && receptions > 1)
      issues.push(t('这一分双方合计只能记一次一传。请先减去原有一传记录，再更换队员或结果。', 'Only one reception is allowed per rally across both teams. Remove the existing reception before changing the receiver or result.'));
    if (sides.some(side => side.serve && side.receive))
      issues.push(t('同一分的发球队和一传队必须是对手，请核对两队记录。', 'The serving and receiving teams must be opponents. Check both teams’ entries.'));
    if (receptions && sides.some(side => side.serveErr))
      issues.push(t('发球失误直接结束这一分，不能同时记录一传。', 'A service error ends the rally. Remove the reception or correct the serve.'));
    // During entry, the two recorders may log the serve and reception in either order.
    if (focus === undefined && serves === 1 && receptions === 0) {
      const server = sides.findIndex(side => side.serve === 1);
      if (!sides[server].ace && !sides[server].serveErr)
        issues.push(t('普通发球后缺少一传，请给「' + set.rosters[1 - server].name + '」的接发队员记一次一传。', 'Record a reception for the player on ' + set.rosters[1 - server].name + ' who received this serve.'));
    }
    return issues;
  }

  function editTarget(set, pointId, playerId, stat) {
    const point = set.points.find(item => item.id === pointId);
    check(point, t('找不到这一分。', 'Rally not found.'));
    check(stats.includes(stat), t('统计项目无效。', 'Unknown statistic.'));
    check(set.rosters.some(team => team.players.some(player => player.id === playerId)), t('这名队员没有参加本局。', 'This player is not on a roster for this set.'));
    return {point, fields: fieldsFor(stat)};
  }

  function changeGroup(before, fields, stat, delta) {
    const total = fields[0], next = {...before};
    next[stat] += delta;
    check(next[stat] >= 0, t('这一项已经是 0。', 'This count is already zero.'));
    if (stat !== total && delta !== 0) {
      if (delta < 0) next[total] = Math.max(0, before[total] + delta);
      else next[total] = isSingle(fields) ? Math.max(1, before[total]) : before[total] + delta;
    } else if (delta < 0) {
      check(next[total] >= resultSum(next, fields), t('总数不能低于已记录的结果，请先修正结果。', 'The total must cover all recorded outcomes. Correct the outcomes first.'));
    }
    check(Object.values(next).every(Number.isSafeInteger), t('计数超出可保存范围。', 'This count is too large to save.'));
    return next;
  }

  function withGroup(counts, playerId, values) {
    const updated = {...counts}, row = {...counts[playerId]};
    for (const [key, value] of Object.entries(values)) {
      if (value) row[key] = value;
      else delete row[key];
    }
    if (Object.keys(row).length) updated[playerId] = row;
    else delete updated[playerId];
    return updated;
  }

  function peerContext(counts, playerId, fields) {
    const context = [];
    for (const id of Object.keys(counts).sort()) {
      const values = singleFields.map(key => id === playerId && fields.includes(key) ? 0 : counts[id][key] ?? 0);
      if (values.some(Boolean)) context.push([id, ...values]);
    }
    return context;
  }

  function change(set, pointId, playerId, stat, delta, clamp) {
    const {point, fields} = editTarget(set, pointId, playerId, stat);
    const before = readGroup(point.counts[playerId], fields);
    if (clamp) delta = Math.max(-before[stat], delta);
    const after = changeGroup(before, fields, stat, delta);
    const counts = withGroup(point.counts, playerId, after);
    const receipt = {playerId, key: stat, before, after};
    if (isSingle(fields)) {
      if (delta > 0) {
        const issues = scopedIssues(set, counts, fields[0]);
        check(!issues.length, issues[0]);
      }
      if (scopedIssues(set, point.counts, fields[0]).length)
        receipt.legacyPeers = peerContext(point.counts, playerId, fields);
    }
    point.counts = counts;
    return receipt;
  }

  function adjust(set, pointId, playerId, stat, delta = 1) {
    check(delta === 1 || delta === -1, t('点选每次只能加一或减一。', 'Each click can add or subtract one.'));
    return change(set, pointId, playerId, stat, delta, false);
  }

  function bump(set, pointId, playerId, stat, delta = 1) {
    check(Number.isSafeInteger(delta), t('计数只能按整数调整。', 'Adjust counts using whole numbers.'));
    return change(set, pointId, playerId, stat, delta, true).after[stat];
  }

  function undo(set, pointId, receipt) {
    check(isRecord(receipt), t('找不到可撤销的点选记录。', 'No recorded click is available to undo.'));
    const {playerId, key, before, after} = receipt;
    const {point, fields} = editTarget(set, pointId, playerId, key);
    const validGroup = group => isRecord(group) && Object.keys(group).length === fields.length &&
      fields.every(field => Number.isSafeInteger(group[field]) && group[field] >= 0);
    check(validGroup(before) && validGroup(after), t('撤销记录无效。', 'Invalid undo record.'));
    const delta = after[key] - before[key];
    check(Math.abs(delta) === 1, t('撤销记录的计数变化无效。', 'The undo record contains an invalid change in count.'));
    const expected = changeGroup(before, fields, key, delta);
    check(fields.every(field => expected[field] === after[field]), t('撤销记录的关联计数无效。', 'The linked counts in the undo record are inconsistent.'));
    const current = readGroup(point.counts[playerId], fields);
    check(fields.every(field => current[field] === after[field]), t('这组计数已被更新，请核对最新数据后修正。', 'These counts have changed. Review the latest entries before correcting them.'));
    const counts = withGroup(point.counts, playerId, before);
    if (isSingle(fields) && scopedIssues(set, counts, fields[0]).length) {
      const peers = peerContext(point.counts, playerId, fields);
      check(Array.isArray(receipt.legacyPeers) && JSON.stringify(peers) === JSON.stringify(receipt.legacyPeers),
        t('其他发球或一传记录与撤销操作冲突，请核对最新记录。', 'Another serve or reception conflicts with this undo. Review the latest entries.'));
    }
    point.counts = counts;
  }

  const directWin = row => Boolean(row.ace || row.kill || row.block);
  const directLoss = row => Boolean(row.serveErr || row.attackErr || row.foul);

  function receptionErrorWinner(set, point) {
    const sides = set.rosters.map(team => team.players.some(p => point.counts[p.id]?.receiveErr));
    return sides[0] === sides[1] ? null : set.teamIds[sides[0] ? 1 : 0];
  }

  function infer(state, set, point) {
    if (set.teamIds.includes(point.winner)) return {winner: point.winner, status: 'manual'};
    const candidates = new Set();
    set.rosters.forEach((team, side) => {
      for (const player of team.players) {
        const row = point.counts[player.id];
        if (!row) continue;
        if (directWin(row)) candidates.add(team.id);
        if (directLoss(row)) candidates.add(set.teamIds[1 - side]);
      }
    });
    if (candidates.size === 1) return {winner: candidates.values().next().value, status: 'auto'};
    if (candidates.size) return {winner: null, status: 'conflict'};
    if (point.confirmed && (point.settledReceptionWinner || state.scoringVersion !== 2)) {
      const recorded = receptionErrorWinner(set, point);
      const settled = point.settledReceptionWinner ?? recorded;
      if (recorded && recorded === settled) return {winner: settled, status: 'settled'};
    }
    return {winner: null, status: 'unknown'};
  }

  function validatePoint(state, set, point) {
    const issues = [];
    for (const team of set.rosters) {
      for (const player of team.players) {
        const row = point.counts[player.id];
        if (!row) continue;
        const playerLabel = team.name + ' · ' + player.code;
        for (const fields of statGroups) {
          const total = fields[0], used = resultSum(row, fields);
          if (used > (row[total] ?? 0)) {
            const [zh, en] = groupLabels[total];
            issues.push(t(playerLabel + '：' + zh + '总数至少需要 ' + used + ' 次。',
              playerLabel + ' needs at least ' + used + ' ' + en + (used === 1 ? '.' : 's.')));
          }
        }
      }
    }
    issues.push(...scopedIssues(set, point.counts));
    const result = infer(state, set, point);
    if (result.status === 'unknown') {
      const receptionError = Object.values(point.counts).some(row => row.receiveErr);
      issues.push(receptionError
        ? t('一传失误本身不判分。请继续记录回合。若发球直接得分，请记 ACE，也可按裁判结果指定得分方。',
          'A reception error alone does not award the point. Continue recording the rally, record an ace if the serve scored directly, or select the point winner for a referee’s decision.')
        : t('请记录得分或失误，也可以手动选择得分队。', 'Record a scoring action or error, or choose the point winner manually.'));
    }
    if (result.status === 'conflict') issues.push(t('两队都有得分信号，请核对记录或手动选择得分队。', 'Both teams have scoring actions. Review the entries or choose the point winner manually.'));
    return issues;
  }

  function checkedPoint(state, set, index) {
    const point = set.points[index];
    check(point, t('找不到这一分。', 'Rally not found.'));
    const issues = validatePoint(state, set, point);
    check(issues.length === 0, issues.join('\n'));
    return point;
  }

  function advance(state, set, index) {
    if (set.rotation) Rotation.sync(state, set);
    const point = checkedPoint(state, set, index);
    point.confirmed = true;
    if (index + 1 < set.points.length) return index + 1;
    if (set.closed || set.finished) return index;
    set.points.push(makePoint());
    return index + 1;
  }

  function finish(state, set) {
    // Validate the entire set before modifying it, including earlier edited rallies.
    if (set.rotation) Rotation.sync(state, set);
    const last = set.points.at(-1);
    const hasCounts = Object.values(last.counts).some(row => Object.values(row).some(Boolean));
    const emptyTail = !last.confirmed && !hasCounts && !last.winner;
    const played = emptyTail ? set.points.slice(0, -1) : set.points;
    check(played.length, t('请先完成本局的第一分。', 'Finish the first rally before ending this set.'));
    played.forEach((point, index) => {
      const issues = validatePoint(state, set, point);
      check(!issues.length, t('第 ' + (index + 1) + ' 分：', 'Rally ' + (index + 1) + ' — ') + issues.join('\n'));
    });
    if (emptyTail) set.points.pop();
    played.forEach(point => { point.confirmed = true; });
    set.closed = true;
    return set.points.length - 1;
  }

  function reopen(state, set) {
    check(set && state.sets.includes(set), t('找不到这一局。', 'Set not found.'));
    if (set.rotation) Rotation.sync(state, set);
    if ((set.closed || set.finished) && set.points.at(-1).confirmed) {
      set.points.push(makePoint());
    }
    set.closed = false;
    delete set.finished;
    return set.points.length - 1;
  }

  function score(state, set, endIndex = set.points.length - 1) {
    const result = [0, 0];
    for (let i = 0; i <= endIndex && i < set.points.length; i++) {
      const winner = infer(state, set, set.points[i]).winner;
      const side = set.teamIds.indexOf(winner);
      if (side >= 0) result[side]++;
    }
    return result;
  }

  function calculateRates(row) {
    row.netPoints = row.pointCredits - row.pointDebits;
    row.success = row.attack ? row.kill / row.attack : null;
    row.efficiency = row.attack ? (row.kill - row.attackErr) / row.attack : null;
    row.positiveReceptionRate = row.receive ? (row.receiveGood + row.receivePerfect) / row.receive : null;
    row.receiveEfficiency = row.receive ? (row.receiveGood + row.receivePerfect - row.receiveErr) / row.receive : null;
  }

  function directReceptionLoss(set, point, entries, membership) {
    const receivers = entries.filter(([, row]) => row.receiveErr);
    if (receivers.length !== 1) return null;
    const receiver = receivers[0][0];
    const opponent = set.teamIds.find(teamId => teamId !== membership[receiver]);
    if (point.winner && point.winner !== opponent) return null;
    let server = null, ace = false;
    for (const [playerId, row] of entries) {
      // A later attack, dig or block means the reception did not end play.
      // Other terminal errors and conflicting pass grades also preclude attribution.
      if (row.attack || row.kill || row.attackErr || row.dig || row.block || row.blockTouch ||
          row.foul || row.serveErr || row.receiveHalf || row.receiveGood || row.receivePerfect ||
          (row.receive && playerId !== receiver)) return null;
      if (row.serve || row.ace) {
        if (membership[playerId] !== opponent || (server && server !== playerId)) return null;
        server = playerId;
        if (row.ace) ace = true;
      }
    }
    return ace || point.winner === opponent ? receiver : null;
  }

  function recordedParticipants(set, endIndex = set.points.length - 1) {
    const ids = new Set();
    for (let i = 0; i <= endIndex && i < set.points.length; i++) {
      for (const [id, row] of Object.entries(set.points[i].counts)) {
        if (Object.values(row).some(value => value > 0)) ids.add(id);
      }
    }
    return ids;
  }

  function playedRosters(set, endIndex = set.points.length - 1) {
    const played = set.rotation ? Rotation.participants(set, endIndex) : recordedParticipants(set, endIndex);
    return set.rosters.map((team, side) => {
      const libero = set.rotation?.sides[side].libero;
      return {...team, players: team.players.filter(player => played.has(player.id))
        .map(player => player.id === libero ? {...player, pos: 'L'} : player)};
    });
  }

  function totals(state, set, endIndex = set.points.length - 1) {
    const players = {};
    const teams = {};
    const membership = {};
    for (const team of playedRosters(set, endIndex)) {
      teams[team.id] = emptyCounts();
      for (const player of team.players) {
        players[player.id] = emptyCounts();
        membership[player.id] = team.id;
      }
    }
    for (let i = 0; i <= endIndex && i < set.points.length; i++) {
      const point = set.points[i];
      const entries = Object.entries(point.counts);
      const {winner} = infer(state, set, point);
      const receptionLoss = winner ? directReceptionLoss(set, point, entries, membership) : null;
      for (const [playerId, row] of entries) {
        // Backups may retain an empty row after a statistic is corrected to zero.
        if (!Object.hasOwn(players, playerId)) continue;
        for (const [stat, value] of Object.entries(row)) {
          players[playerId][stat] += value;
          teams[membership[playerId]][stat] += value;
        }
        const credit = Number(winner === membership[playerId] && directWin(row));
        const debit = Number(Boolean(winner) && winner !== membership[playerId] && (directLoss(row) || playerId === receptionLoss));
        players[playerId].pointCredits += credit;
        players[playerId].pointDebits += debit;
        teams[membership[playerId]].pointCredits += credit;
        teams[membership[playerId]].pointDebits += debit;
      }
    }
    for (const row of [...Object.values(players), ...Object.values(teams)]) calculateRates(row);
    return {players, teams};
  }

  function validateRoster(team) {
    check(isRecord(team) && isId(team.id) && cleanText(team.name), t('备份中的队伍资料无效。', 'The backup contains invalid team details.'));
    check(Array.isArray(team.players) && team.players.length, t('队伍缺少名单。', 'A team roster is missing.'));
    const ids = new Set();
    const codes = new Set();
    for (const p of team.players) {
      check(isRecord(p) && isId(p.id) && !ids.has(p.id) && cleanText(p.code) && positions.includes(p.pos), t('备份中的队员资料无效。', 'The backup contains invalid player details.'));
      const code = lower(p.code.trim());
      check(!codes.has(code), t('备份中有重复的队员代号。', 'The backup contains duplicate player codes.'));
      ids.add(p.id);
      codes.add(code);
    }
  }

  function validateCrossTeamLinks(links, playerIds) {
    check(Array.isArray(links), t('跨队球员对照格式无效。', 'Invalid cross-team player links.'));
    const usedA = new Set(), usedB = new Set();
    for (const pair of links) {
      check(isRecord(pair) && isId(pair.a) && isId(pair.b) && pair.a !== pair.b &&
        playerIds[0].has(pair.a) && playerIds[1].has(pair.b),
      t('每组跨队对照须从双方名单各选一人。', 'Each cross-team link needs one player from each team.'));
      check(!usedA.has(pair.a) && !usedB.has(pair.b),
        t('同一球员只能出现在一组跨队对照中。', 'A player can only belong to one cross-team link.'));
      usedA.add(pair.a);
      usedB.add(pair.b);
    }
  }

  function validateState(state) {
    check(isRecord(state) && state.version === 1 && Array.isArray(state.teams) && Array.isArray(state.sets), t('无法识别此比赛备份或版本。', 'Unrecognized match backup or backup version.'));
    check(state.scoringVersion === undefined || state.scoringVersion === 1 || state.scoringVersion === 2,
      t('无法识别此备份的判分规则版本。', 'Unsupported scoring rules version in this backup.'));
    const teamIds = new Set();
    const teamNames = new Set();
    const rosterPlayerIds = new Set();
    for (const team of state.teams) {
      validateRoster(team);
      const name = lower(team.name.trim());
      check(!teamIds.has(team.id) && !teamNames.has(name), t('备份中有重复的队伍。', 'The backup contains duplicate teams.'));
      teamIds.add(team.id);
      teamNames.add(name);
      for (const player of team.players) {
        check(!rosterPlayerIds.has(player.id), t('两队队员标识重复。', 'Player IDs overlap between teams.'));
        rosterPlayerIds.add(player.id);
      }
    }
    const setIds = new Set();
    for (const set of state.sets) {
      check(isRecord(set) && isId(set.id) && !setIds.has(set.id) && typeof set.closed === 'boolean', t('局信息无效。', 'Invalid set details.'));
      setIds.add(set.id);
      check(Array.isArray(set.teamIds) && set.teamIds.length === 2 && set.teamIds[0] !== set.teamIds[1] && set.teamIds.every(teamId => teamIds.has(teamId)), t('对阵双方信息无效。', 'The matchup contains invalid team details.'));
      check(Array.isArray(set.rosters) && set.rosters.length === 2, t('本局缺少出场名单。', 'The set is missing its rosters.'));
      const players = new Set();
      set.rosters.forEach((team, side) => {
        validateRoster(team);
        check(team.id === set.teamIds[side], t('出场名单与队伍不匹配。', 'A set roster does not match its team.'));
        for (const p of team.players) {
          check(!players.has(p.id), t('两队队员标识重复。', 'Player IDs overlap between teams.'));
          players.add(p.id);
        }
      });
      check(Array.isArray(set.points) && set.points.length, t('本局缺少逐分记录。', 'The set is missing its rally records.'));
      const pointIds = new Set();
      for (const point of set.points) {
        check(isRecord(point) && isId(point.id) && !pointIds.has(point.id) && typeof point.confirmed === 'boolean', t('逐分记录无效。', 'Invalid rally record.'));
        pointIds.add(point.id);
        check(point.winner === null || set.teamIds.includes(point.winner), t('得分队信息无效。', 'Invalid point winner.'));
        check(point.settledReceptionWinner == null || (point.confirmed && set.teamIds.includes(point.settledReceptionWinner)),
          t('历史一传判分记录无效。', 'Invalid historical reception award.'));
        check(isRecord(point.counts), t('缺少逐分计数。', 'Rally counts are missing.'));
        for (const [playerId, row] of Object.entries(point.counts)) {
          check(players.has(playerId) && isRecord(row), t('逐分记录中的队员无效。', 'A rally record contains an unknown player.'));
          for (const [key, value] of Object.entries(row)) {
            check(stats.includes(key) && Number.isSafeInteger(value) && value >= 0, t('统计项或计数无效。', 'A statistic or count is invalid.'));
          }
        }
      }
      if (set.rotation !== undefined || set.points.some(point => point.substitutions !== undefined)) {
        check(globalThis.Rotation, t('当前程序无法读取轮次记录，请使用新版 RallyDesk。', 'Open rotation records in an updated version of RallyDesk.'));
        Rotation.validate(state, set);
      }
    }
    const marker = state.game;
    if (marker?.crossTeamLinks !== undefined) {
      const validMatch = marker.version === 1 && Array.isArray(marker.teamIds) && marker.teamIds.length === 2 &&
        new Set(marker.teamIds).size === 2 && marker.teamIds.every(id => teamIds.has(id)) &&
        Array.isArray(marker.setIds) && marker.setIds.length && new Set(marker.setIds).size === marker.setIds.length &&
        marker.setIds.every(id => setIds.has(id));
      const invalidMatch = t('跨队对照所引用的比赛或局无效。', 'The cross-team links refer to an invalid match or set.');
      check(validMatch, invalidMatch);
      const selected = new Set(marker.setIds), members = [new Set(), new Set()];
      for (const set of state.sets) {
        if (!selected.has(set.id)) continue;
        for (const roster of set.rosters) {
          const side = marker.teamIds.indexOf(roster.id);
          check(side >= 0, invalidMatch);
          for (const p of roster.players) members[side].add(p.id);
        }
      }
      validateCrossTeamLinks(marker.crossTeamLinks, members);
    }
    return state;
  }

  function upgradeScoring(state) {
    if (state.scoringVersion === 2) return state;
    for (const set of state.sets) {
      for (const point of set.points) {
        if (!point.confirmed || point.winner || point.settledReceptionWinner != null) continue;
        const result = infer(state, set, point);
        if (result.status === 'settled') point.settledReceptionWinner = result.winner;
      }
    }
    state.scoringVersion = 2;
    return state;
  }

  function parse(json) {
    let state;
    try { state = JSON.parse(json); } catch { throw new Error(t('文件内容不是有效的 JSON。', 'This file does not contain valid JSON.')); }
    if (Array.isArray(state?.sets)) {
      for (const set of state.sets) {
        if (typeof set?.finished === 'boolean' && (set.closed === undefined || typeof set.closed === 'boolean')) {
          set.closed = set.finished || Boolean(set.closed);
          delete set.finished;
        }
      }
    }
    return upgradeScoring(validateState(state));
  }

  function load() {
    const json = globalThis.localStorage.getItem(storageKey);
    return json === null ? null : parse(json);
  }

  function save(state) {
    globalThis.localStorage.setItem(storageKey, JSON.stringify(state));
  }

  function demo() {
    const state = createState();
    const makeRoster = codes => codes.map((code, index) => ({
      code, pos: ['S', 'OH', 'MB', 'OPP', 'OH', 'MB', 'L'][index]
    }));
    const a = addTeam(state, t('海风排球队', 'Sea Breeze'), makeRoster(t('小川 阿澈 北辰 小满 阿泽 云帆 小禾', 'Kai Finn Luca Alex Jay River Sam').split(' ')));
    const b = addTeam(state, t('赤焰排球队', 'Embers'), makeRoster(t('小宇 阿阳 岩岩 南星 林森 小岳 阿闪', 'Leo Max Ash Nova Eli Robin Quinn').split(' ')));
    const set = addSet(state, a.id, b.id);
    set.demo = true;
    const trace = [
      [[a,0,{serve:1}], [b,6,{receive:1,receiveGood:1}], [b,1,{attack:1}], [a,6,{dig:1}], [a,1,{attack:1,kill:1}]],
      [[a,0,{serve:1}], [b,4,{receive:1,receiveHalf:1}], [b,3,{attack:1,kill:1}]],
      [[b,3,{serve:1,ace:1}], [a,6,{receive:1,receiveErr:1}]],
      [[b,3,{serve:1,serveErr:1}]],
      [[a,1,{serve:1}], [b,6,{receive:1,receiveGood:1}], [b,4,{attack:1,attackErr:1}], [a,2,{block:1}]],
      [[a,1,{serve:1}], [b,1,{receive:1,receiveGood:1,attack:1,kill:1}]],
      [[b,4,{serve:1}], [a,6,{receive:1,receiveGood:1}], [a,3,{attack:1,kill:1}]],
      [[a,2,{serve:1,ace:1}], [b,6,{receive:1,receiveErr:1}]]
    ];
    trace.forEach((events, index) => {
      const point = set.points[index];
      for (const [team, playerIndex, row] of events) point.counts[team.players[playerIndex].id] = row;
      advance(state, set, index);
    });
    return state;
  }

  globalThis.VB = Object.freeze({
    stats, additiveStats, positions, createState, addTeam, updateTeam, addSet, bump, adjust, undo, infer, upgradeScoring,
    validatePoint, validateState, validateCrossTeamLinks, advance, finish, reopen, score, totals, playedRosters, recordedParticipants, calculateRates, demo, parse, save, load
  });
})();
