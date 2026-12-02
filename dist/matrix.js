/* The same cells are laid out as a wide score sheet or as wrapped player cards. */
(() => {
  const t = (zh, en) => window.RDI18n.text(zh, en);
  const short = {
    serve: ['总数','Total'], ace: ['ACE','Ace'], serveErr: ['失误','Error'],
    receive: ['总数','Total'], receiveErr: ['失误','Error'], receiveHalf: ['不到位','Poor'],
    receiveGood: ['到位','Good'], receivePerfect: ['完美到位','Perfect'],
    attack: ['总数','Total'], kill: ['得分','Kill'], attackErr: ['失误/被拦死','Error / blocked'],
    dig: ['起球','Dig'], block: ['得分','Point'], blockTouch: ['拦回/撑起','Touch'], foul: ['触网等犯规','Fault']
  };

  const hints = {
    serve: ['每分双方合计最多一次发球。普通发球须在确认本分前给对方记一次一传。','One serve per rally across both teams. For a regular serve, record the opponent’s reception before confirming the point.'],
    receive: ['每分双方合计最多一次一传。','One reception per rally across both teams.'],
    attack: ['回合继续时点总数；终结进攻直接点得分或失误。','For an attack that stays in play, add one attempt. For a rally-ending attack, select Kill or Error / blocked.'],
    ace: ['自动计入本次发球。','Includes this serve in the total.'],
    serveErr: ['自动计入本次发球。','Includes this serve in the total.'],
    receiveErr: ['计入一传失误和一传总数。接过网后球还在打，请继续记录；发球直接得分时给发球队员记 ACE。','Counts a reception error and one reception. Keep scoring a live overpass. Record an ace for a serve that wins the rally directly.'],
    kill: ['同时增加一次进攻。','Also adds one attack attempt.'],
    attackErr: ['同时增加一次进攻。','Also adds one attack attempt.']
  };
  function hint(key) {
    return hints[key] ? t(...hints[key]) : (key.startsWith('receive')
      ? t('自动计入本次一传，四档择一。','Includes this reception in the total. Choose one of the four pass ratings.') : '');
  }
  const zones = ['I','II','III','IV','V','VI'];
  window.renderRallySheet = function ({state, set, point, index = set.points.findIndex(p => p.id === point.id), categories, correcting, esc, icon}) {
    const court = set.rotation ? Rotation.court(state,set,index) : null;
    const currentRally = !set.closed && !point.confirmed && index === set.points.length - 1;
    const cols = categories.flatMap(([group, , metrics]) =>
      metrics.map(([key, title], i) => ({group, key, title, first: i === 0}))
    );
    const columnGroups = categories.map(([group, symbol, metrics]) =>
      '<th scope="colgroup" colspan="' + metrics.length + '">' + icon(symbol) + group + '</th>'
    ).join('');
    const columnNames = cols.map(({key, first, group, title}) =>
      '<th scope="col" class="' + (first ? 'boundary' : '') + '" title="' +
      esc(group + ' · ' + title + ' ' + hint(key)) + '">' +
      (key === 'attackErr' ? t('失误/<wbr><span class="keep-word">被拦死</span>','Error /<wbr> blocked') : t(...short[key])) + '</th>'
    ).join('');

    function row(team, player, zone, liberoId) {
      const server = court?.serverId === player.id;
      const cells = cols.map(({key, group, first, title}) => {
        const recorded = point.counts[player.id]?.[key] || 0;
        const n = key === 'serve' && server ? Math.max(1, recorded) : recorded;
        const autoServe = court && key === 'serve';
        const otherServer = court && !server && (key === 'ace' || key === 'serveErr');
        const servingSidePass = court && court.servingTeamId === team.id && key.startsWith('receive');
        const locked = autoServe || otherServer || servingSidePass;
        const label = group + ' · ' + t(...short[key]);
        const classes = ['matrix-count', n ? 'has-count' : '', correcting ? 'minus' : '', locked ? 'rotation-locked' : ''].join(' ');
        const action = autoServe ? t('按轮次自动计入发球','Serve counted automatically from the rotation') :
          otherServer ? t('此项由本分发球队员记录','Only the current server can record this result') :
          servingSidePass ? t('本分由对方接发球','The other team receives this serve') :
          correcting ? t('点选减一，最低为零','Click to subtract one, down to zero') :
          t('左键加一，右键减一，最低为零','Click to add one. Right-click to subtract one, down to zero');
        const description = [team.name, player.code, label, n, action].join(' ');
        return '<td class="' + (first ? 'boundary' : '') + '">' +
          '<span class="card-metric">' + esc(label) + '</span>' +
          '<button ' + (locked ? 'disabled ' : '') + 'class="' + classes + '" data-player="' + esc(player.id) + '" data-key="' + key +
          '" aria-label="' + esc(description) + '" title="' + esc(team.name + ' · ' + player.code + ' · ' + title + ' · ' + action + t('。','. ') + hint(key)) + '">' +
          n + (locked ? '' : '<span aria-hidden="true">' + (correcting ? '−' : '+') + '</span>') + '</button></td>';
      }).join('');
      let substitution = '';
      let rotationLabel = '';
      if (court) {
        const available = currentRally && Rotation.eligible(state,set,index,player.id,court).length > 0;
        const action = available ? t('换下 ', 'Substitute for ') + player.code :
          t('本分当前没有可用的换人。换人须在录入动作前完成。','No substitution available. Make substitutions before recording a rally action.');
        substitution = '<td class="sub-cell boundary"><button type="button" class="sub-player" data-sub-out="' +
          esc(player.id) + '" title="' + esc(action) + '" aria-label="' + esc(action) + '"' +
          (available ? '' : ' disabled') + '>' + t('换人','Sub') + '</button></td>';
        rotationLabel = '<span class="rotation-slot' + (server ? ' serving' : '') + '">' +
          zones[zone] + (server ? ' · ' + t('发球','Serve') : '') + '</span>';
      }
      const role = player.id === liberoId
        ? '<span class="role" title="' + t('本局自由人','Set libero') + '">L</span>'
        : '<span class="role">' + esc(player.pos) + '</span>';
      return '<tr class="athlete-row"><th scope="row"><span class="athlete-id">' +
        esc(player.code) + '</span>' + role + rotationLabel +
        '</th>' + cells + substitution + '</tr>';
    }
    const groups = set.rosters.map((team, i) => {
      const side = court?.sides[i];
      const rows = side ? side.positions.map((_, rowIndex) => {
        const zone = (side.firstRowZone + rowIndex) % side.positions.length;
        const player = team.players.find(p => p.id === side.positions[zone]);
        return row(team, player, zone, side.libero);
      }) : team.players.map(player => row(team, player));
      const size = side ? t('场上 ' + rows.length + ' 人',rows.length + ' on court') :
        rows.length + t(' 人',rows.length === 1 ? ' player' : ' players');
      return '<tbody class="' + (i ? 'team-b' : 'team-a') + '"><tr class="team-band"><th colspan="' + (cols.length + (court ? 2 : 1)) +
      '" scope="rowgroup"><span class="team-stripe"></span>' + esc(team.name) +
      '<small>TEAM ' + (i ? 'B' : 'A') + '</small><span class="roster-size">' + size +
      '</span></th></tr>' + rows.join('') + '</tbody>';
    }).join('');
    return '<table class="rally-sheet" aria-label="' + t('本分双方球员的全部技术计数','Rally statistics for every player on both teams') + '">' +
      '<colgroup><col class="athlete-col"><col span="' + cols.length + '">' + (court ? '<col class="sub-col">' : '') + '</colgroup>' +
      '<thead><tr class="group-names"><th rowspan="2" scope="col">' + t('球员 / 位置','Player / position') + '</th>' + columnGroups +
      (court ? '<th rowspan="2" scope="col">' + t('换人','Sub') + '</th>' : '') +
      '</tr><tr class="metric-names">' + columnNames + '</tr></thead>' + groups + '</table>';
  };
})();
