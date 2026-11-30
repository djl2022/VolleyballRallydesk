(() => {
  'use strict';

  const t = (zh, en) => globalThis.RDI18n?.text(zh, en) ?? zh;

  const normalize = value => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  const blankStats = () => Object.fromEntries(VB.stats.map(key => [key, 0]));
  function requireValue(value, message) {
    if (!value) throw new Error(message);
  }

  function inspect(state, setId) {
    const set = state.sets.find(item => item.id === setId);
    const result = {valid: false, reason: '', score: [0, 0], teamNames: [], played: 0};
    if (!set) return {...result, reason: t('找不到所选的局。', 'Selected set not found.')};
    result.teamNames = set.rosters.map(team => team.name);
    const tail = set.points.at(-1);
    const emptyTail = !tail.confirmed && !tail.winner &&
      !Object.values(tail.counts).some(row => Object.values(row).some(Boolean));
    const played = set.points.length - (emptyTail ? 1 : 0);
    result.played = played;
    result.score = VB.score(state, set, played - 1);
    if (!played) return {...result, reason: t('本局没有已记录的分。', 'No rallies have been recorded in this set.')};
    for (let index = 0; index < played; index++) {
      const issues = VB.validatePoint(state, set, set.points[index]);
      if (issues.length) return {...result, reason: t('第 ' + (index + 1) + ' 分：', 'Rally ' + (index + 1) + ' — ') + issues.join(' ')};
    }
    if (result.score[0] === result.score[1]) return {...result, reason: t('本局比分持平，尚未决出胜队。', 'The set score is tied. A set winner is required.')};
    return {...result, valid: true};
  }


  function orderedEntries(entries) {
    requireValue(Array.isArray(entries) && entries.length, t('请至少选择一局。', 'Select at least one set.'));
    const result = [...entries].sort((a, b) => a.number - b.number);
    const setIds = new Set();
    return result.map(({state, setId, number}, index) => {
      requireValue(Number.isSafeInteger(number) && number === index + 1, t('局号须从 1 开始连续排列，每局使用一个局号。', 'Assign consecutive set numbers starting at 1. Each number can be used once.'));
      requireValue(!setIds.has(setId), t('同一局记录被选中多次，请去掉重复项。', 'The same set was selected more than once. Remove the duplicate selection.'));
      setIds.add(setId);
      const info = inspect(state, setId);
      requireValue(info.valid, t('第 ' + number + ' 局：', 'Set ' + number + ' — ') + info.reason);
      return {number, set: state.sets.find(set => set.id === setId), played: info.played};
    });
  }

  function setNumbers(records) {
    return [...new Set(records.map(record => record.number))].sort((a, b) => a - b);
  }

  function targetKey(record, kind, scope) {
    return kind + ':' + scope + ':' + record.setId + ':' + record.id;
  }

  function targetOption(target, player) {
    const {original} = target;
    const option = {value: target.value, label: original.label, setNumbers: setNumbers(target.members)};
    if (player) return {...option, code: original.label, pos: original.pos};
    return {...option, teamName: original.label};
  }

  function attach(target, group) {
    for (const record of group) {
      target.members.push(record);
      target.setIds.add(record.setId);
      target.ids.add(record.id);
    }
  }

  // A visible label identifies one participant on each device. Different
  // spellings require a decision, even when a shared internal ID suggests one.
  function matchLabels(records, kind, scope, teamName, choices) {
    const player = kind === 'players';
    const groups = new Map();
    const targets = [], issues = [];
    const initialLabels = new Set(records.filter(row => row.number === 1).map(row => normalize(row.label)));
    const firstLabelById = new Map();
    for (const record of records) {
      const label = normalize(record.label);
      if (!firstLabelById.has(record.id)) firstLabelById.set(record.id, label);
      const previous = firstLabelById.get(record.id);
      // A changed label may happen to be a *different* first-set player's
      // existing code. Keep that case open for confirmation too.
      const key = JSON.stringify(initialLabels.has(label) && label !== previous ? [label, previous] : [label]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(record);
    }
    const createTarget = group => {
      const original = group[0];
      const target = {value: targetKey(original, kind, scope), original, members: [], setIds: new Set(), ids: new Set()};
      attach(target, group);
      targets.push(target);
      return target;
    };
    const unmatched = [];
    for (const group of groups.values()) {
      const original = group[0];
      requireValue(new Set(group.map(row => row.setId)).size === group.length,
        t((player ? '同一局的队员代号' : '同一局的两支队名') + '「' + original.label + '」经标准化后重复，请核对来源。',
          (player ? 'The player code “' : 'The team name “') + original.label + '” appears twice in one set after normalization. Check the source roster.'));
      if (original.number === 1) createTarget(group);
      else unmatched.push(group);
    }
    for (const group of unmatched) {
      const original = group[0];
      const key = targetKey(original, kind, scope);
      // Once an actor appears in a set, another actor in that same roster
      // cannot be an alias for them. Check all occurrences of a repeated alias.
      const eligible = targets.filter(target => group.every(row => !target.setIds.has(row.setId)));
      const options = eligible.map(target => targetOption(target, player));
      if (player) options.push({value: 'new', label: t('作为新队员保留', 'Keep as a new player'), code: original.label,
        pos: original.pos, setNumbers: setNumbers(group)});
      const saved = choices?.[kind]?.[key];
      const selected = options.some(option => option.value === saved) ? saved : '';
      const sharedIds = eligible.filter(target => group.some(row => target.ids.has(row.id)));
      const occurrences = group.map(row => ({number: row.number, teamName: player ? row.sourceTeamName : row.label,
        code: player ? row.label : '', pos: row.pos || ''}));
      issues.push({key, label: original.label, teamName, pos: original.pos || '', setNumbers: setNumbers(group), occurrences,
        options, selected, suggested: sharedIds.length === 1 ? sharedIds[0].value : '', newTarget: player ? key : ''});
      if (selected === 'new') createTarget(group);
      else if (selected) attach(eligible.find(target => target.value === selected), group);
    }
    return {targets, issues, ready: issues.every(issue => issue.selected)};
  }

  function outputLabel(target, overrides) {
    const custom = overrides?.[target.value];
    return (typeof custom === 'string' ? custom.trim() : '') || target.original.label.trim();
  }

  function plan(sources, choices) {
    const teamRows = sources.flatMap(({number, set}) => set.rosters.map(team => ({
      number, setId: set.id, id: team.id, label: team.name, team
    })));
    const teamPlan = matchLabels(teamRows, 'teams', '', '', choices);
    const result = {teamIssues: teamPlan.issues, playerIssues: [], ready: false, errors: []};
    const assignments = new Map(sources.map(({set}) => [set.id, new Map()]));
    const libraries = [];
    if (!teamPlan.ready) {
      if (teamPlan.issues.some(issue => !issue.options.length)) {
        result.errors.push(t('目前的队伍对应关系无法覆盖两侧名单，请核对前面的队伍选择。', 'The team matches leave a roster unassigned. Review your earlier team selections.'));
      }
      return {result, assignments, libraries};
    }

    const usedIds = new Set(), teamNames = new Set();
    teamPlan.targets.forEach((target, side) => {
      const team = {id: target.original.id, name: outputLabel(target, choices?.teamNames), players: []};
      libraries.push(team);
      const teamKey = normalize(team.name);
      if (teamNames.has(teamKey)) result.errors.push(t('两支队伍的统一队名须各不相同。', 'Choose a different final name for each team.'));
      teamNames.add(teamKey);
      const rows = [];
      // Aliases join a target after the original group. Restore chronological
      // order so a newcomer's first appearance determines their default code.
      for (const member of [...target.members].sort((a, b) => a.number - b.number)) {
        const playerMap = new Map();
        assignments.get(member.setId).set(member.id, {team, playerMap, side});
        for (const p of member.team.players) {
          rows.push({number: member.number, setId: member.setId, id: p.id, label: p.code, pos: p.pos,
            sourceTeamName: member.team.name, playerMap});
        }
      }
      const playerPlan = matchLabels(rows, 'players', target.value, team.name, choices);
      result.playerIssues.push(...playerPlan.issues);
      const codes = new Set();
      playerPlan.targets.forEach((participant, index) => {
        const originalId = participant.original.id;
        let id = originalId, suffix = 0;
        while (usedIds.has(id)) id = 'game_p_' + side + '_' + index + '_' + (++suffix);
        usedIds.add(id);
        const code = outputLabel(participant, choices?.playerCodes);
        const norm = normalize(code);
        if (codes.has(norm)) result.errors.push(t('「' + team.name + '」的统一队员代号「' + code + '」重复。',
          'The final player code “' + code + '” is already in use on ' + team.name + '.'));
        codes.add(norm);
        const last = participant.members.reduce((a, b) => a.number > b.number ? a : b);
        const canonical = {id, code, pos: last.pos};
        team.players.push(canonical);
        for (const member of participant.members) member.playerMap.set(member.id, canonical);
      });
    });
    result.ready = result.playerIssues.every(issue => issue.selected) && !result.errors.length;
    return {result, assignments, libraries};
  }

  function reconcile(entries, choices = {}) {
    return plan(orderedEntries(entries), choices).result;
  }

  function remap(source, teams) {
    const {set, number, played} = source;
    const rosters = new Array(2);
    const playerIds = new Map();
    for (const roster of set.rosters) {
      const {team, playerMap, side} = teams.get(roster.id);
      rosters[side] = {
        id: team.id, name: team.name,
        players: roster.players.map(player => {
          const canonical = playerMap.get(player.id);
          playerIds.set(player.id, canonical.id);
          return {...player, id: canonical.id, code: canonical.code};
        })
      };
    }
    const points = set.points.slice(0, played).map(point => {
      const counts = {};
      for (const [id, row] of Object.entries(point.counts)) counts[playerIds.get(id)] = {...row};
      return {...point, counts, winner: point.winner ? teams.get(point.winner).team.id : null, confirmed: true};
    });
    return {...set, number, rosters, teamIds: rosters.map(team => team.id), points, closed: true};
  }

  function signature(state, set) {
    return JSON.stringify(set.points.map(point => {
      const rows = Object.keys(point.counts).sort().map(id => [
        id, ...VB.stats.map(key => point.counts[id][key] ?? 0)
      ]).filter(row => row.slice(1).some(Boolean));
      return [VB.infer(state, set, point).winner, rows];
    }));
  }

  function merge(entries, choices = {}) {
    const sources = orderedEntries(entries);
    const {result, libraries, assignments} = plan(sources, choices);
    requireValue(!result.errors.length, result.errors.join('\n'));
    requireValue(result.ready, t('请先核对不同备份中的队名和队员代号，再合并比赛。', 'Match the team names and player codes across the backups before merging the match.'));
    const state = VB.createState();
    state.teams = libraries;
    state.sets = sources.map(source => remap(source, assignments.get(source.set.id)));
    const seen = new Map();
    const warnings = [];
    for (const set of state.sets) {
      const key = signature(state, set);
      if (seen.has(key)) {
        warnings.push(t('第 ' + seen.get(key) + ' 局与第 ' + set.number + ' 局的逐分记录相同，请核对来源。',
          'Sets ' + seen.get(key) + ' and ' + set.number + ' have identical rally records. Check their source files.'));
      } else seen.set(key, set.number);
    }
    state.game = {version: 1, setIds: state.sets.map(set => set.id), teamIds: libraries.map(team => team.id), warnings};
    // Parse also ensures that future changes to the native backup schema are
    // applied when we emit an independently writable, serializable game.
    return VB.parse(JSON.stringify(state));
  }

  function addStats(target, source) {
    for (const key of VB.stats) target[key] += source[key] ?? 0;
  }

  function summary(state) {
    const marker = state?.game;
    if (marker?.version !== 1 || !Array.isArray(marker.teamIds) || marker.teamIds.length !== 2 ||
        !Array.isArray(marker.setIds) || !marker.setIds.length ||
        new Set(marker.teamIds).size !== 2 || new Set(marker.setIds).size !== marker.setIds.length) return null;
    const teamIds = [...marker.teamIds];
    const memberTeams = teamIds.map(id => state.teams.find(t => t.id === id));
    const games = marker.setIds.map(id => state.sets.find(s => s.id === id));
    if (memberTeams.some(t => !t) || games.some(s => !s || !teamIds.every(id => s.teamIds.includes(id)))) return null;
    const wins = [0, 0], players = {}, teams = {};
    const rosterMaps = memberTeams.map(() => new Map());
    for (const id of teamIds) teams[id] = blankStats();
    const sets = games.map((set, index) => {
      const totals = VB.totals(state, set);
      const localScore = VB.score(state, set);
      const score = teamIds.map(id => localScore[set.teamIds.indexOf(id)]);
      const winningSide = score[0] > score[1] ? 0 : 1;
      const winner = set.closed && score[0] !== score[1] ? teamIds[winningSide] : null;
      if (winner) wins[winningSide]++;
      teamIds.forEach((id, side) => {
        addStats(teams[id], totals.teams[id]);
        const roster = set.rosters.find(t => t.id === id);
        for (const p of roster.players) {
          rosterMaps[side].set(p.id, {...p});
          players[p.id] ??= blankStats();
          addStats(players[p.id], totals.players[p.id]);
        }
      });
      return {id: set.id, number: index + 1, score, winner};
    });
    for (const row of [...Object.values(players), ...Object.values(teams)]) VB.calculateRates(row);
    const rosters = memberTeams.map((team, side) => ({id: team.id, name: team.name, players: [...rosterMaps[side].values()]}));
    return {teamIds, sets, wins, teams, players, rosters};
  }

  globalThis.VolleyGame = Object.freeze({inspect, reconcile, merge, summary});
})();
