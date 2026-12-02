/* Six-player lineups and service order, replayed from each set's rally history. */
(() => {
  'use strict';

  const t = (zh, en) => globalThis.RDI18n?.text(zh, en) ?? zh;
  function check(condition, zh, en) {
    if (!condition) throw new Error(t(zh, en));
  }
  const hasAction = point => point.confirmed || Boolean(point.winner) ||
    Object.values(point.counts).some(row => Object.entries(row).some(([key, n]) => key !== 'serve' && n > 0));

  function initialCourt(set, config) {
    check(config && set.teamIds.includes(config.firstServe) && config.sides?.length === 2 && Array.isArray(config.sides),
      '请选择首发球队，并设置双方轮次。', 'Choose the first serving team and both starting rotations.');
    const sides = config.sides.map((side, i) => {
      const roster = new Set(set.rosters[i].players.map(p => p.id));
      check(Array.isArray(side?.positions) && side.positions.length === 6 && new Set(side.positions).size === 6 &&
        side.positions.every(id => roster.has(id)),
      '每队须选择六名不同的首发队员。', 'Select six different starters from each team.');
      check(side.libero == null || (roster.has(side.libero) && !side.positions.includes(side.libero)),
        '自由人应从本队首发六人以外选择。', 'Choose the designated libero from outside the starting six.');
      return {positions: [...side.positions], firstRowZone: 0, libero: side.libero ?? null, covered: null};
    });
    return {sides, servingTeamId: config.firstServe, serverId: sides[set.teamIds.indexOf(config.firstServe)].positions[0]};
  }

  function configure(set, config) {
    check(!set.closed && !set.finished && set.points.length === 1 && !hasAction(set.points[0]) &&
      !set.points[0].substitutions?.length && !Object.keys(set.points[0].counts).length,
    '请在本局开始前设置首发轮次。', 'Set the starting rotation before recording this set.');
    const {sides} = initialCourt(set, config);
    set.rotation = {firstServe: config.firstServe, sides: sides.map(({positions, libero}) => ({positions, libero}))};
  }

  function choices(set, line, side, outId) {
    const {positions, libero, covered} = line.sides[side];
    const slot = positions.indexOf(outId);
    if (slot < 0) return [];
    if (outId === libero) return [covered];
    const backRow = slot === 0 || slot >= 4;
    return set.rosters[side].players.map(p => p.id).filter(id => !positions.includes(id) && id !== covered &&
      (id !== libero || (backRow && outId !== line.serverId)));
  }

  function applySub(set, line, event) {
    check(event && (event.side === 0 || event.side === 1) && choices(set, line, event.side, event.out).includes(event.in),
      '换人记录与当时的场上阵容不符。', 'The substitution conflicts with the lineup at this rally.');
    const side = line.sides[event.side];
    if (event.in === side.libero) side.covered = event.out;
    if (event.out === side.libero) side.covered = null;
    side.positions[side.positions.indexOf(event.out)] = event.in;
    if (line.serverId === event.out) line.serverId = event.in;
  }

  function nextServer(state, set, line, point) {
    const winner = VB.infer(state, set, point).winner;
    check(winner, '请先确定较早回合的得分队，再继续轮转。', 'Resolve the winner of the earlier rally before continuing the rotation.');
    if (line.servingTeamId === winner) return;
    const side = line.sides[set.teamIds.indexOf(winner)];
    // P2 moves to P1 and P1 moves to P6 when the receivers gain the serve.
    side.positions.push(side.positions.shift());
    // Keep the score sheet's first starting slot anchored to the same row.
    side.firstRowZone = (side.firstRowZone + side.positions.length - 1) % side.positions.length;
    const liberoSlot = side.positions.indexOf(side.libero);
    if (liberoSlot >= 0 && liberoSlot <= 3) {
      side.positions[liberoSlot] = side.covered;
      side.covered = null;
    }
    line.servingTeamId = winner;
    line.serverId = side.positions[0];
  }

  function replay(state, set, endIndex, visit) {
    const line = initialCourt(set, set.rotation);
    for (let i = 0; i <= endIndex; i++) {
      const point = set.points[i];
      check(point, '找不到这一分。', 'Rally not found.');
      try {
        if (point.substitutions !== undefined) {
          check(Array.isArray(point.substitutions), '换人记录格式无效。', 'Invalid substitution list.');
          for (const event of point.substitutions) applySub(set, line, event);
        }
        visit?.(point, line);
        if (i < endIndex) nextServer(state, set, line, point);
      } catch (error) {
        throw new Error(t('第 ' + (i + 1) + ' 分：', 'Rally ' + (i + 1) + ' — ') + error.message);
      }
    }
    return line;
  }

  function court(state, set, index) {
    if (!set.rotation) return null;
    check(Number.isInteger(index) && index >= 0 && index < set.points.length, '找不到这一分。', 'Rally not found.');
    return replay(state, set, index);
  }

  function eligible(state, set, index, outId, currentLine) {
    if (!set.rotation || set.closed || set.finished || index !== set.points.length - 1 || hasAction(set.points[index])) return [];
    const line = currentLine ?? court(state, set, index);
    const side = line.sides.findIndex(s => s.positions.includes(outId));
    return side < 0 ? [] : choices(set, line, side, outId);
  }

  function substitute(state, set, index, outId, inId) {
    check(eligible(state, set, index, outId).includes(inId),
      '请在新一分录入前选择可上场的同队替补。', 'Choose an eligible teammate before the first action of the new rally.');
    const side = set.rosters.findIndex(team => team.players.some(p => p.id === outId));
    const point = set.points[index];
    point.substitutions = [...(point.substitutions ?? []), {side, out: outId, in: inId}];
  }

  function participants(set, endIndex = set.points.length - 1) {
    if (!set.rotation) return VB.recordedParticipants(set, endIndex);
    const ids = new Set(set.rotation.sides.flatMap(side => side.positions));
    replay({scoringVersion: 2}, set, Math.min(endIndex, set.points.length - 1), (_, line) => {
      for (const side of line.sides) for (const id of side.positions) ids.add(id);
    });
    return ids;
  }

  // The empty tail previews P1's serve in the matrix. Store the actual attempt
  // only when there is rally data, so exports and totals never count the next ball.
  function withServe(counts, serverId, value) {
    if ((counts[serverId]?.serve ?? 0) === value) return counts;
    const updated = {...counts}, row = {...counts[serverId]};
    if (value) row.serve = value;
    else delete row.serve;
    if (Object.keys(row).length) updated[serverId] = row;
    else delete updated[serverId];
    return updated;
  }

  function inspect(state, set, normalize) {
    if (set.rotation == null) {
      check(!set.points.some(p => p.substitutions !== undefined), '换人记录缺少本局首发轮次。', 'Substitutions require a starting rotation.');
      return;
    }
    const updates = [];
    replay(state, set, set.points.length - 1, (point, line) => {
      const servingSide = set.teamIds.indexOf(line.servingTeamId);
      for (const [id, row] of Object.entries(point.counts)) {
        if (!Object.values(row).some(Boolean)) continue;
        const side = line.sides.findIndex(s => s.positions.includes(id));
        check(side >= 0, '这次改动与已记录队员的上场时间冲突。', 'A recorded action belongs to a player off court at this rally.');
        check(!(row.serve || row.ace || row.serveErr) || (id === line.serverId && (row.serve ?? 0) <= 1),
          '这次改动与已记录的发球人冲突，请核对逐分记录。', 'This change conflicts with the recorded server. Review the rally history.');
        check(side !== servingSide || !(row.receive || row.receiveErr || row.receiveHalf || row.receiveGood || row.receivePerfect),
          '一传必须记在接发球队。', 'Only the receiving team can record a reception.');
      }
      const n = hasAction(point) ? 1 : 0;
      const counts = withServe(point.counts, line.serverId, n);
      if (normalize && counts !== point.counts) updates.push([point, counts]);
      else check(counts === point.counts, '自动发球总数与回合记录不符。', 'The automatic service attempt does not match the rally record.');
    });
    for (const [point, counts] of updates) point.counts = counts;
  }

  function sync(state, set) { inspect(state, set, true); }
  function validate(state, set) { inspect(state, set, false); }

  function edit(state, set, index, playerId, key, mutate, undoAfter) {
    const point = set.points[index];
    const line = court(state, set, index);
    if (!line) return mutate();
    check(line.sides.some(side => side.positions.includes(playerId)), '只能记录场上队员的数据。', 'Only players on court can record actions.');
    const serviceResult = key === 'ace' || key === 'serveErr';
    check(key !== 'serve', '本局发球总数自动计算。', 'Serve attempts are automatic for this set.');
    check(!serviceResult || playerId === line.serverId, '请在本分发球人处记录发球结果。', 'Record this serve outcome on the current server.');
    const original = point.counts;
    try {
      // VB.undo compares the receipt to the raw group immediately after the click.
      // Undoing a decrement can require the transient 0 before we restored P1's attempt.
      point.counts = withServe(original, line.serverId, serviceResult && undoAfter ? undoAfter.serve : 1);
      const result = mutate();
      sync(state, set);
      return result;
    } catch (error) {
      point.counts = original;
      throw error;
    }
  }

  function adjust(state, set, index, playerId, key, delta = 1) {
    return edit(state, set, index, playerId, key, () => VB.adjust(set, set.points[index].id, playerId, key, delta));
  }
  function undo(state, set, index, receipt) {
    return edit(state, set, index, receipt.playerId, receipt.key,
      () => VB.undo(set, set.points[index].id, receipt), receipt.after);
  }

  globalThis.Rotation = Object.freeze({configure, court, eligible, substitute, participants, validate, sync, adjust, undo});
})();
