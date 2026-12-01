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
  window.renderRallySheet = function ({set, point, categories, correcting, esc, icon}) {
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

    function row(team, player) {
      const cells = cols.map(({key, group, first, title}) => {
        const n = point.counts[player.id]?.[key] || 0;
        const label = group + ' · ' + t(...short[key]);
        const classes = ['matrix-count', n ? 'has-count' : '', correcting ? 'minus' : ''].join(' ');
        const action = correcting ? t('点选减一，最低为零','Click to subtract one, down to zero') :
          t('左键加一，右键减一，最低为零','Click to add one. Right-click to subtract one, down to zero');
        const description = [team.name, player.code, label, n, action].join(' ');
        return '<td class="' + (first ? 'boundary' : '') + '">' +
          '<span class="card-metric">' + esc(label) + '</span>' +
          '<button class="' + classes + '" data-player="' + esc(player.id) + '" data-key="' + key +
          '" aria-label="' + esc(description) + '" title="' + esc(team.name + ' · ' + player.code + ' · ' + title + ' · ' + action + t('。','. ') + hint(key)) + '">' +
          n + '<span aria-hidden="true">' + (correcting ? '−' : '+') + '</span></button></td>';
      }).join('');
      return '<tr class="athlete-row"><th scope="row"><span class="athlete-id">' +
        esc(player.code) + '</span><span class="role">' + esc(player.pos) + '</span></th>' + cells + '</tr>';
    }
    const groups = set.rosters.map((team, i) =>
      '<tbody class="' + (i ? 'team-b' : 'team-a') + '"><tr class="team-band"><th colspan="' + (cols.length + 1) +
      '" scope="rowgroup"><span class="team-stripe"></span>' + esc(team.name) +
      '<small>TEAM ' + (i ? 'B' : 'A') + '</small><span class="roster-size">' + team.players.length +
      t(' 人',team.players.length === 1 ? ' player' : ' players') + '</span></th></tr>' + team.players.map(player => row(team, player)).join('') + '</tbody>'
    ).join('');
    return '<table class="rally-sheet" aria-label="' + t('本分双方球员的全部技术计数','Rally statistics for every player on both teams') + '">' +
      '<colgroup><col class="athlete-col"><col span="' + cols.length + '"></colgroup>' +
      '<thead><tr class="group-names"><th rowspan="2" scope="col">' + t('球员 / 位置','Player / position') + '</th>' + columnGroups +
      '</tr><tr class="metric-names">' + columnNames + '</tr></thead>' + groups + '</table>';
  };
})();
