(() => {
  'use strict';
  const t = (zh, en) => window.RDI18n.text(zh, en);

  const metricGroups = [
    [['serve', '发球总数','Total serves'], ['ace', 'ACE','Aces'], ['serveErr', '发球失误','Service errors']],
    [['receive', '一传总数','Total receptions'], ['receiveErr', '一传失误','Reception errors'], ['receiveHalf', '一传不到位','Poor passes'], ['receiveGood', '一传到位','Good passes'], ['receivePerfect', '一传完美到位','Perfect passes']],
    [['attack', '进攻总数','Attack attempts'], ['kill', '进攻得分','Kills'], ['attackErr', '失误 / 被拦死','Attack errors / blocked']],
    [['dig', '防守起球数','Digs']],
    [['block', '拦网得分','Block points'], ['blockTouch', '拦回 / 撑起','Block touches in play']],
    [['foul', '触网等犯规','Net and other faults']]
  ];

  const chartIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v15h16M8 15v-4m5 4V7m5 8v-6"/></svg>';
  const style = document.createElement('style');
  style.textContent = `
    .vb-stats { --a:var(--green,#126751); --b:#a4502d; --a-fill:#42856b; --b-fill:#da9965; padding:18px clamp(12px,1.6vw,24px);container-type:inline-size; }
    .vb-stats header,.vb-stats .vs-section-title,.vb-stats .vs-legend {display:flex; align-items:center; gap:8px;}
    .vb-stats header .heading-icon svg {width:19px; height:19px;}
    .vb-stats .vs-point {display:flex; align-items:center; justify-content:space-between; gap:10px; margin-left:auto; padding:6px 10px; border:1px solid #dce4dc; border-radius:6px; background:#f5f7f3; font-size:14px;max-width:60%;}
    .vb-stats .vs-point > span {flex:none;color:#5b6b61;}
    .vb-stats .vs-point strong {overflow-wrap:anywhere;text-align:right;font-size:14px;}
    .vb-stats .vs-point small {display:block;font-size:12px;font-weight:400;}
    .vb-stats .vs-point.vs-won-a {background:#edf4ee; color:var(--a);border-color:#d0e1d3;}
    .vb-stats .vs-point.vs-won-b {background:#fbf1e9; color:var(--b);border-color:#efdbc9;}
    .vb-stats .vs-point.vs-conflict {background:#fff7e7; border-color:#e7ce9d; color:#754e0b;}
    .vb-stats .vs-team {display:inline-flex;align-items:center;gap:5px;min-width:0;font-size:14px;font-weight:650;}
    .vb-stats .vs-team span {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
    .vb-stats .vs-team::before {content:'';width:7px;height:7px;flex:none;border-radius:50%;background:var(--a-fill);}
    .vb-stats .vs-team-b::before {background:var(--b-fill);}
    .vb-stats .vs-legend {justify-content:space-between;gap:12px;margin:11px 0 6px;}
    .vb-stats h3 {font-size:15px;font-weight:700;letter-spacing:.01em;margin:0;}
    .vb-stats .vs-help summary {cursor:pointer;list-style:none;}
    .vb-stats summary::-webkit-details-marker {display:none;}
    .vb-stats .vs-help {position:relative;margin-left:auto;}
    .vb-stats .vs-help summary {line-height:1;color:#718175;padding:4px;display:flex;}
    .vb-stats .vs-help summary svg {width:16px;height:16px;}
    .vb-stats .vs-help div {position:absolute;z-index:3;right:0;top:26px;width:min(290px,100cqw);border:1px solid #d6ded6;box-shadow:0 4px 14px #143c321c;background:white;color:#35473b;border-radius:6px;padding:9px 11px;font-size:14px;line-height:1.65;}
    .vb-stats .vs-help p {margin:0 0 7px;}
    .vb-stats .vs-help a {color:var(--a);text-underline-offset:3px;}
    .vb-stats .vs-a {color:var(--a);}
    .vb-stats .vs-b {color:var(--b);}
    .vb-stats .vs-rate {margin:8px 0 12px;}
    .vb-stats .vs-values {display:grid;grid-template-columns:1fr auto 1fr;align-items:baseline;gap:3px;}
    .vb-stats .vs-values strong {font:650 21px/1.2 var(--mono,monospace);font-variant-numeric:tabular-nums;letter-spacing:-.04em;}
    .vb-stats .vs-values strong:last-child {text-align:right;}
    .vb-stats .vs-values small {font:500 13px var(--mono,monospace);margin-left:1px;}
    .vb-stats .vs-values span {font-size:14px;color:#536158;}
    .vb-stats .vs-tracks {display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:5px;}
    .vb-stats .vs-track {position:relative;overflow:hidden;height:4px;border-radius:3px;background:#edf0e9;}
    .vb-stats .vs-track i {position:absolute;top:0;bottom:0;border-radius:3px;}
    .vb-stats .vs-track.vs-signed::after {content:'';position:absolute;top:0;bottom:0;left:50%;border-left:1px solid #74847999;}
    .vb-stats .vs-table-section {border-top:1px solid var(--line,#dbe3db);margin-top:15px;padding-top:12px;}
    .vb-stats table {width:100%;border-collapse:collapse;table-layout:fixed;margin:5px 0 2px;text-align:center;}
    .vb-stats col.vs-count {width:20%;}
    .vb-stats th {font-size:14px;font-weight:400;color:#46564b;}
    .vb-stats td {font:600 16px/1.4 var(--mono,monospace);font-variant-numeric:tabular-nums;text-align:left;padding:4px 0;}
    .vb-stats td:last-child {text-align:right;}
    .vb-stats tbody+tbody {border-top:1px solid #e9ede7;}
    .vb-stats .vs-child th {color:#637267;}
    .vb-stats .vs-body {display:grid;grid-template-columns:minmax(0,4fr) minmax(0,6fr);gap:clamp(18px,3vw,36px);align-items:start;border-top:1px solid var(--line,#dbe3db);margin-top:14px;padding-top:16px;}
    .vb-stats .vs-players {border-left:1px solid var(--line,#dbe3db);padding-left:clamp(18px,2.4vw,28px);}
    @container (max-width:680px) {
      .vb-stats .vs-body {grid-template-columns:minmax(0,1fr);gap:15px;}
      .vb-stats .vs-players {border-left:0;padding-left:0;border-top:1px solid var(--line,#dbe3db);padding-top:12px;}
    }
    .vb-stats .vs-players h3 {flex:none;}
    .vb-stats .vs-players .vs-team {margin-top:10px;}
    .vb-stats .vs-player-scroll {margin-top:4px;}
    .vb-stats .vs-player-table {margin:0;}
    .vb-stats .vs-player-table col:first-child {width:22%;}
    .vb-stats .vs-player-table th,.vb-stats .vs-player-table td {text-align:right;vertical-align:middle;}
    .vb-stats .vs-player-table thead th {background:#f4f7f3;padding:6px 4px;color:#536158;font-size:14px;line-height:1.35;}
    .vb-stats .vs-player-table thead th:first-child,.vb-stats .vs-player-table tbody th {text-align:left;}
    .vb-stats .vs-player-table tbody th,.vb-stats .vs-player-table td {border-top:1px solid #e9ede7;}
    .vb-stats .vs-player-table tbody th {font-weight:600;padding:5px 4px;overflow-wrap:anywhere;line-height:1.4;}
    .vb-stats .vs-player-table td {font:600 15px/1.4 var(--mono,monospace);letter-spacing:-.04em;padding:5px 4px;overflow-wrap:anywhere;}
    .vb-stats .vs-player-table td small {font-size:12px;}
  `;
  document.head.append(style);

  function escapeText(value) {
    return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  }

  function formatPercent(value) {
    if (!Number.isFinite(value)) return '—';
    return Number((value * 100).toFixed(2)) + '<small>%</small>';
  }

  // Efficiency includes negative values. Its rail runs from -100% to +100% with a centre tick.
  function track(value, side, signed) {
    const v = Number.isFinite(value) ? value : 0;
    const start = signed ? 50 + Math.min(v, 0) * 50 : 0;
    const width = Math.min(Math.abs(v), 1) * (signed ? 50 : 100);
    return `<div class="vs-track ${signed ? 'vs-signed' : ''}"><i style="left:${start}%;width:${width}%;background:var(--${side}-fill)"></i></div>`;
  }

  function rateRow(label, a, b, signed) {
    return `<div class="vs-rate">
      <div class="vs-values"><strong class="vs-a">${formatPercent(a)}</strong><span>${label}</span><strong class="vs-b">${formatPercent(b)}</strong></div>
      <div class="vs-tracks" aria-hidden="true">${track(a, 'a', signed)}${track(b, 'b', signed)}</div>
    </div>`;
  }

  function renderPoint(set, inferred) {
    const index = set.rosters.findIndex(team => team.id === inferred.winner);
    const heading = t('本分归属','Point winner');
    if (index === -1) {
      const conflict = inferred.status === 'conflict';
      return `<div class="vs-point ${conflict ? 'vs-conflict' : ''}"><span>${heading}</span><strong>${conflict ? t('判分冲突','Conflicting results') : t('待判定','Pending')}</strong></div>`;
    }
    return `<div class="vs-point vs-won-${index ? 'b' : 'a'}"><span>${heading}</span><strong>${escapeText(set.rosters[index].name)}</strong></div>`;
  }

  function teamLegend(teams) {
    return '<div class="vs-legend">' + teams.map((team, i) =>
      `<div class="vs-team vs-team-${i ? 'b' : 'a'}" title="${escapeText(team.name)}"><span>${escapeText(team.name)}</span></div>`
    ).join('') + '</div>';
  }

  function statTable(a, b, teams, scope) {
    const rows = metricGroups.map(group => '<tbody>' + group.map(([key, zh, en], i) => {
      const label = t(zh, en);
      return `<tr class="${i ? 'vs-child' : ''}"><td class="vs-a" aria-label="${escapeText(teams[0].name)} ${label} ${a[key]}">${a[key]}</td><th scope="row">${label}</th><td class="vs-b" aria-label="${escapeText(teams[1].name)} ${label} ${b[key]}">${b[key]}</td></tr>`;
    }).join('') + '</tbody>').join('');
    return `<section class="vs-table-section">
      <h3>${t('技术合计','Team totals')}</h3>
      ${teamLegend(teams)}
      <table aria-label="${t(scope[0]+'两队各项技术总计',scope[1]+' team totals')}"><colgroup><col class="vs-count"><col><col class="vs-count"></colgroup>${rows}</table>
    </section>`;
  }

  function playerTable(team, players, side, scope) {
    const name = escapeText(team.name);
    const labels = [t('球员','Player'), t('得分 / 总攻','Kills / attempts'), t('进攻成功率','Attack success'), t('进攻效率','Attack efficiency'), t('一传到位率','Positive reception %')];
    const rows = team.players.map(player => {
      const row = players[player.id];
      return `<tr>
        <th scope="row">${escapeText(player.code)}</th><td data-label="${labels[1]}">${row.kill} / ${row.attack}</td>
        <td data-label="${labels[2]}">${formatPercent(row.success)}</td><td data-label="${labels[3]}">${formatPercent(row.efficiency)}</td>
        <td data-label="${labels[4]}" title="${t(`到位 ${row.receiveGood} 次，完美到位 ${row.receivePerfect} 次，共接 ${row.receive} 次`,`${row.receiveGood} good passes, ${row.receivePerfect} perfect passes, ${row.receive} total receptions`)}">${formatPercent(row.positiveReceptionRate)}</td>
      </tr>`;
    }).join('');
    return `<div class="vs-team vs-team-${side ? 'b' : 'a'}" title="${name}"><span>${name}</span></div>
      <div class="vs-player-scroll">
        <table class="vs-player-table" aria-label="${t(name+scope[0]+'球员进攻与一传表现',name+' · '+scope[1]+' player attack and reception statistics')}"><colgroup><col><col span="4"></colgroup>
          <thead><tr>${labels.map((label,i) => '<th scope="col"' + (i === 4 ? ' title="' + t('（到位＋完美到位）÷ 一传总数','(Good + perfect passes) ÷ total receptions × 100%') + '"' : '') + '>' + label + '</th>').join('')}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  function renderTotals(teams, totals, scope, pointMarkup = '') {
    const [a, b] = teams.map(team => totals.teams[team.id]);
    const showHelp = document.querySelector('.vb-stats .vs-help')?.open;
    return `<div class="vb-stats">
      <header class="panel-heading"><span class="heading-icon">${chartIcon}</span><h2>${t(scope[0]+'技术统计',scope[1]+' statistics')}</h2>
        ${pointMarkup}
      </header>
      <div class="vs-body"><div>
      <section>
        <div class="vs-section-title"><h3>${t('进攻表现','Attack performance')}</h3><details class="vs-help" ${showHelp ? 'open' : ''}>
          <summary aria-label="${t('查看进攻指标公式','Show attack formulas')}" title="${t('查看计算公式','Show formulas')}"><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="10" cy="10" r="7.4"/><path d="M10 9v5m0-8v1.5"/></svg></summary>
          <div>
            <p>${t('成功率 = 进攻得分 ÷ 进攻总数 × 100%', 'Attack success = kills ÷ attempts × 100%')}</p>
            <p>${t('效率 =（进攻得分 − 进攻失误 − 被拦死次数）÷ 进攻总数 × 100%', 'Efficiency = (kills − attack errors − attacks blocked for a point) ÷ attempts × 100%')}</p>
            <p>${t('扣球出界、下网或被拦死直接丢分，在「失误 / 被拦死」合记一次。拦回后还能继续打，进攻方只记进攻总数，拦网方记「拦回 / 撑起」。','For an attack hit out, into the net or blocked for a point, enter one Error / blocked. If the rally continues after a block, record an attack attempt and a block touch.')}</p>
            <p>${t('进攻总数为零时显示「—」。','A dash means the player or team has no attack attempts.')}</p>
            <a href="https://www.fivb.com/wp-content/uploads/2025/04/FIVB-Technical-and-Data-Report-07.05.2025.pdf#page=5" target="_blank" rel="noopener noreferrer">${t('FIVB 技术报告 · 第 5 页','FIVB technical report, page 5')}</a><br>
            <a href="https://en.volleyballworld.com/volleyball/competitions/volleyball-nations-league/finals-statistics/women/best-attackers/" target="_blank" rel="noopener noreferrer">${t('VNL 2026 女排总决赛进攻统计','2026 Women’s VNL Finals attack statistics')}</a>
          </div>
        </details></div>
        ${teamLegend(teams)}
        ${rateRow(t('成功率','Attack success'), a.success, b.success, false)}
        ${rateRow(t('效率','Efficiency'), a.efficiency, b.efficiency, true)}
      </section>
      ${statTable(a, b, teams, scope)}</div>
      <section class="vs-players"><h3>${t('球员进攻与一传','Player attack and reception')}</h3>
        ${teams.map((team, i) => playerTable(team, totals.players, i, scope)).join('')}
      </section></div>
    </div>`;
  }
  window.renderStats = (state, set, point) =>
    renderTotals(set.rosters, VB.totals(state,set), ['本局','Set'], renderPoint(set, VB.infer(state,set,point)));
  window.renderGameStats = summary => renderTotals(summary.rosters, summary, ['整场','Match']);
})();
