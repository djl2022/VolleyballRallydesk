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

  const playerMetrics = [
    ['netPoints','净得分','Net points'],
    ['kill','进攻得分','Kills'], ['attack','进攻总数','Attack attempts'],
    ['success','进攻成功率','Attack success','attack'], ['efficiency','进攻效率','Attack efficiency','attack'],
    ['receive','一传总数','Total receptions'], ['positiveReceptionRate','一传到位率','Positive reception %','receive'], ['receiveEfficiency','一传效率','Reception efficiency','receive'],
    ['block','拦网得分','Block points'], ['dig','防守起球','Digs'], ['ace','发球得分','Aces'], ['serveErr','发球失误','Service errors']
  ];
  window.RallyPlayerMetrics = () => playerMetrics.map(([key,zh,en,denominator]) => ({key,label:t(zh,en),denominator}));
  const shortPlayerLabels = {
    netPoints:['净分','Net'], kill:['攻得','Kills'], attack:['总攻','Att.'],
    success:['成功率','Kill %'], efficiency:['效率','Eff.'], receive:['一传','Rec.'],
    positiveReceptionRate:['到位率','Pos. %'], receiveEfficiency:['传效','Rec eff.'],
    block:['拦分','Blk.'], dig:['起球','Digs'], ace:['ACE','Aces'], serveErr:['发失','SE']
  };
  const tinyPlayerLabels = {netPoints:['净分','Net'],kill:['攻得','K'],attack:['总攻','TA'],receive:['一传','Rec'],block:['拦分','BP'],dig:['起球','D'],ace:['发得','SA'],serveErr:['发失','SE']};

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
    .vb-stats .vs-body {display:grid;grid-template-columns:minmax(0,25fr) minmax(0,75fr);gap:clamp(14px,1.5vw,22px);align-items:start;border-top:1px solid var(--line,#dbe3db);margin-top:14px;padding-top:16px;}
    .vb-stats .vs-players {border-left:1px solid var(--line,#dbe3db);padding-left:clamp(12px,1.4vw,20px);}
    @container (max-width:950px) {
      .vb-stats .vs-body {grid-template-columns:minmax(0,1fr);gap:15px;}
      .vb-stats .vs-players {border-left:0;padding-left:0;border-top:1px solid var(--line,#dbe3db);padding-top:12px;}
    }
    @container (min-width:550px) and (max-width:950px) {
      .vb-stats .vs-overview {display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:24px;}
      .vb-stats .vs-overview .vs-table-section {border:0;padding:0;margin:0;}
    }
    .vb-stats .vs-players h3 {flex:none;}
    .vb-stats .vs-players .vs-team {margin-top:10px;}
    .vb-stats .vs-player-scroll {margin-top:4px;container:players / inline-size;}
    .vb-stats .vs-player-table {margin:0;}
    .vb-stats .vs-player-table.vs-metrics col:first-child {width:13%;}
    .vb-stats .vs-player-table th,.vb-stats .vs-player-table td {text-align:right;vertical-align:middle;}
    .vb-stats .vs-player-table thead th {background:#f4f7f3;padding:6px 4px;color:#536158;font-size:14px;line-height:1.35;}
    .vb-stats .vs-player-table thead th:first-child,.vb-stats .vs-player-table tbody th {text-align:left;}
    .vb-stats .vs-player-table tbody th,.vb-stats .vs-player-table td {border-top:1px solid #e9ede7;}
    .vb-stats .vs-player-table tbody th {font-weight:600;padding:5px 4px;overflow-wrap:anywhere;line-height:1.4;}
    .vb-stats .vs-player-table td {font:600 15px/1.4 var(--mono,monospace);letter-spacing:-.04em;padding:5px 4px;overflow-wrap:anywhere;}
    .vb-stats .vs-player-table td small {font-size:12px;}
    .vb-stats .vs-leader-key {display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#614910;line-height:1.4;}
    .vb-stats .vs-players-head {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;}
    .vb-stats .vs-net-formula {margin:6px 0 2px;color:#526359;font-size:13px;line-height:1.5;}
    .vb-stats .vs-leader-dot {display:inline-block;background:#a26908;transform:rotate(45deg);height:6px;width:6px;flex:none;}
    .vb-stats .vs-leading {display:inline-block;position:relative;max-width:100%;color:#634700;background:#fff2c8;box-shadow:inset 0 -2px #c59323;border-radius:3px;padding:1px 4px 2px 12px;font-weight:750;}
    .vb-stats .vs-leading .vs-leader-dot {position:absolute;top:50%;left:3px;transform:translateY(-50%) rotate(45deg);width:5px;height:5px;}
    @container players (max-width:645px) {
      .vb-stats .vs-player-table.vs-metrics,.vb-stats .vs-player-table.vs-metrics tbody {display:block;}
      .vb-stats .vs-player-table.vs-metrics colgroup {display:none;}
      .vb-stats .vs-player-table.vs-metrics thead {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);}
      .vb-stats .vs-player-table.vs-metrics tbody tr {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line);padding:6px 0;gap:3px 9px;}
      .vb-stats .vs-player-table.vs-metrics tbody th {grid-column:1/-2;align-content:center;background:#f4f7f3;}
      .vb-stats .vs-player-table.vs-metrics td[data-metric=netPoints] {grid-column:-2/-1;background:#f4f7f3;}
      .vb-stats .vs-player-table.vs-metrics tbody th,.vb-stats .vs-player-table.vs-metrics tbody td {text-align:left;border:0;padding:3px 5px;}
      .vb-stats .vs-player-table.vs-metrics td::before {content:attr(data-label);display:block;margin-bottom:2px;font:500 13px/1.35 system-ui,sans-serif;color:var(--sub);letter-spacing:normal;}
    }
    @container players (max-width:405px) {
      .vb-stats .vs-player-table.vs-metrics tbody tr {grid-template-columns:repeat(2,minmax(0,1fr));}
    }
    .vb-stats .vs-dual {margin-top:20px;padding-top:16px;border-top:1px solid var(--line,#dbe3db);}
    .vb-stats .vs-dual-head {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 12px;}
    .vb-stats .vs-dual-empty {margin:8px 0 0;color:#607167;font-size:14px;}
    .vb-stats .vs-dual-card {border:1px solid var(--line,#dbe3db);border-radius:8px;margin-top:12px;overflow:hidden;}
    .vb-stats .vs-members {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));}
    .vb-stats .vs-member {min-width:0;padding:10px 12px;background:#eff6ef;}
    .vb-stats .vs-member+.vs-member {background:#fcf3eb;}
    .vb-stats .vs-member .vs-team {display:flex;overflow-wrap:anywhere;}
    .vb-stats .vs-member .vs-team span {white-space:normal;}
    .vb-stats .vs-member-id {display:flex;align-items:baseline;flex-wrap:wrap;gap:5px 8px;margin-top:4px;}
    .vb-stats .vs-member-id strong {overflow-wrap:anywhere;}
    .vb-stats .vs-member-id small {font-size:13px;color:#536359;}
    .vb-stats .vs-dual-rates {display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:0;padding:12px;}
    @container (min-width:471px) and (max-width:850px) {
      .vb-stats .vs-dual-rates {grid-template-columns:repeat(2,minmax(0,1fr));}
    }
    .vb-stats .vs-dual-rates dt {font-size:14px;color:#44574b;}
    .vb-stats .vs-dual-rates dd {margin:3px 0 0;font:650 19px/1.3 var(--mono,monospace);}
    .vb-stats .vs-dual-rates dd small {font-size:13px;}
    .vb-stats .vs-dual-rates dd.vs-dual-caption {margin:0;font:inherit;}
    .vb-stats .vs-dual-basis {display:block;font-size:13px;color:#536359;overflow-wrap:anywhere;}
    .vb-stats .vs-dual-details {border-top:1px solid var(--line,#dbe3db);padding:0 12px;}
    .vb-stats .vs-dual-details summary {cursor:pointer;color:var(--a);font-size:14px;padding:9px 0;}
    .vb-stats .vs-dual-table {margin:0 0 8px;}
    .vb-stats .vs-dual-table col:first-child {width:37%;}
    .vb-stats .vs-dual-table th,.vb-stats .vs-dual-table td {text-align:right;overflow-wrap:anywhere;padding:4px;vertical-align:middle;}
    .vb-stats .vs-dual-table th:first-child {text-align:left;}
    .vb-stats .vs-dual-table thead th {background:#f4f7f3;font-weight:650;}
    @container (max-width:470px) {
      .vb-stats .vs-members {grid-template-columns:minmax(0,1fr);}
      .vb-stats .vs-dual-rates {grid-template-columns:minmax(0,1fr);}
      .vb-stats .vs-dual-rates > div {display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;column-gap:8px;}
      .vb-stats .vs-dual-rates dd {margin:0;}
      .vb-stats .vs-dual-caption {grid-column:1/-1;}
    }
    .vs-match-report .vs-match-grid {display:grid;grid-template-columns:minmax(210px,23fr) minmax(0,77fr);gap:clamp(13px,1.45vw,24px);align-items:start;}
    .vs-match-report .vs-match-summary,.vs-match-report .vs-match-players {min-width:0;}
    .vs-match-report .vs-match-players {border-left:1px solid var(--line,#dbe3db);padding-left:clamp(12px,1.3vw,20px);container:matchplayers / inline-size;}
    .vs-match-report .vs-match-team {min-width:0;}
    .vs-match-report .vs-match-team + .vs-match-team {margin-top:9px;}
    .vs-match-report .vs-match-heading {display:flex;align-items:center;flex-wrap:wrap;gap:3px 10px;min-height:24px;margin-bottom:4px;}
    .vs-match-report .vs-match-players .vs-leader-key {margin-left:auto;}
    .vs-match-report .vs-help {margin-left:0;}
    .vs-match-report .vs-help div {left:0;right:auto;width:min(280px,70cqw);}
    .vs-match-report .vs-match-summary-table {margin:3px 0;}
    .vs-match-report .vs-match-summary-table col.vs-count {width:24%;}
    .vs-match-report .vs-match-summary-table thead th {padding:5px 2px;font-weight:650;background:#f2f5f0;border-bottom:1px solid var(--line,#dbe3db);overflow-wrap:anywhere;}
    .vs-match-report .vs-match-summary-table th,.vs-match-report .vs-match-summary-table td {font-size:13px;line-height:1.25;padding:3px 2px;}
    .vs-match-report .vs-match-summary-table thead th:first-child,.vs-match-report .vs-match-summary-table thead th:last-child {border-top:2px solid currentColor;}
    .vs-match-report .vs-match-summary-table thead th:first-child {text-align:left;}
    .vs-match-report .vs-match-summary-table thead th:last-child {text-align:right;}
    .vs-match-report .vs-match-summary-table .vs-match-rates td {font-size:15px;padding-block:4px;}
    .vs-match-report .vs-match-rates small {font-size:11px;}
    .vs-match-report .vs-match-summary-table tbody:nth-of-type(even) {background:#f8faf6;}
    .vs-match-report .vs-match-formula {flex:none;font-size:13px;color:#4d6155;}
    .vs-match-report .vs-match-formula summary {cursor:pointer;text-decoration:underline;text-underline-offset:3px;}
    .vs-match-report .vs-match-formula[open] {flex-basis:100%;}
    .vs-match-report .vs-match-players .vs-team {display:flex;max-width:100%;margin:5px 0 2px;}
    .vs-match-report .vs-match-players .vs-team span {white-space:normal;overflow-wrap:anywhere;}
    .vs-match-report .vs-match-players .vs-player-scroll {margin:0;}
    .vs-match-report .vs-dual {margin-top:14px;padding-top:10px;}
    @container (min-width:990px) {
      .vs-match-report .vs-dual {margin-top:9px;padding-top:7px;}
      .vs-match-report .vs-dual-card {display:grid;grid-template-columns:minmax(180px,1fr) minmax(0,2.3fr) minmax(90px,.36fr);margin-top:5px;}
      .vs-match-report .vs-member {padding:6px 8px;}
      .vs-match-report .vs-member-id {margin-top:1px;gap:2px 5px;}
      .vs-match-report .vs-dual-rates {align-items:start;gap:8px;padding:6px 8px;}
      .vs-match-report .vs-dual-rates dt,.vs-match-report .vs-dual-basis,.vs-match-report .vs-member-id small {font-size:12px;line-height:1.35;}
      .vs-match-report .vs-dual-rates dd {margin:0;font-size:17px;}
      .vs-match-report .vs-dual-details {align-content:center;border-top:0;border-left:1px solid var(--line,#dbe3db);padding-inline:8px;}
      .vs-match-report .vs-dual-details summary {font-size:13px;line-height:1.35;}
      .vs-match-report .vs-dual-card:has(> .vs-dual-details[open]) {grid-template-columns:minmax(180px,1fr) minmax(0,2.3fr);}
      .vs-match-report .vs-dual-details[open] {grid-column:1/-1;border-left:0;border-top:1px solid var(--line,#dbe3db);}
    }
    @container (min-width:990px) and (max-width:1280px) {
      .vs-match-report .vs-dual-basis .vs-unit {display:none;}
    }
    @container (min-width:651px) and (max-width:990px) {
      .vs-match-report .vs-match-summary-table col.vs-count {width:27%;}
      .vs-match-report .vs-match-summary-table .vs-match-rates td {font-size:14px;}
    }
    @container (max-width:650px) {
      .vs-match-report .vs-match-grid {grid-template-columns:minmax(0,1fr);gap:14px;}
      .vs-match-report .vs-match-players {border-left:0;padding-left:0;border-top:1px solid var(--line,#dbe3db);padding-top:10px;}
      .vs-match-report .vs-help div {left:auto;right:0;width:min(280px,90cqw);}
      .vs-match-report .vs-match-summary .vs-help {margin-left:auto;}
    }
    @container matchplayers (min-width:878px) {
      .vs-match-report .vs-long-rosters {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px clamp(8px,calc(100cqw - 870px),12px);align-items:start;}
      .vs-match-report .vs-long-rosters > .vs-match-team {display:grid;grid-template-rows:subgrid;grid-row:span 2;margin-top:0;}
    }
    @container players (min-width:435px) {
      .vs-match-report .vs-player-table.vs-metrics {display:table;}
      .vs-match-report .vs-player-table.vs-metrics colgroup {display:table-column-group;}
      .vs-match-report .vs-player-table.vs-metrics col:first-child {width:12%;}
      .vs-match-report .vs-player-table.vs-metrics thead {position:static;width:auto;height:auto;overflow:visible;clip-path:none;display:table-header-group;}
      .vs-match-report .vs-player-table.vs-metrics tbody {display:table-row-group;}
      .vs-match-report .vs-player-table.vs-metrics tbody tr {display:table-row;border:0;}
      .vs-match-report .vs-player-table.vs-metrics tbody th,.vs-match-report .vs-player-table.vs-metrics tbody td {background:transparent;border-top:1px solid #e4eae3;padding:1px 3px;line-height:1.3;}
      .vs-match-report .vs-player-table.vs-metrics tbody td {text-align:right;font-size:14px;}
      .vs-match-report .vs-player-table.vs-metrics tbody td::before {display:none;}
      .vs-match-report .vs-player-table.vs-metrics thead th {font-size:13px;line-height:1.2;padding:4px 3px;vertical-align:bottom;}
      .vs-match-report .vs-player-table.vs-metrics .vs-leading {padding-top:0;padding-bottom:1px;}
    }
    @container players (min-width:435px) and (max-width:775px) {
      .vs-match-report .vs-chart-head[data-short-label]::after {content:attr(data-short-label);}
      .vs-match-report .vs-full-label {display:none;}
      .vs-match-report .vs-player-table.vs-metrics col:first-child {width:14%;}
      .vs-match-report .vs-player-table.vs-metrics col.vs-col-rate {width:11.5%;}
      .vs-match-report .vs-player-table.vs-metrics td,.vs-match-report .vs-player-table.vs-metrics thead th {padding-inline:2px;}
      .vs-match-report .vs-player-table.vs-metrics thead th[data-short-label] {white-space:nowrap;hyphens:none;overflow-wrap:normal;padding-inline:1px;font-size:12px;}
      .vs-match-report .vs-player-table.vs-metrics tbody td {font-size:13px;}
      .vs-match-report .vs-player-table.vs-metrics .vs-leading {padding-left:9px;padding-right:2px;}
      .vs-match-report .vs-leading .vs-leader-dot {left:2px;width:4px;height:4px;}
    }
    .vb-stats .vs-player-position {display:inline-block;margin-inline-start:3px;color:#52685b;font:600 10px/1.2 system-ui,sans-serif;letter-spacing:0;}
    .vb-stats .vs-chart-head,.vb-stats .vs-chart-open {appearance:none;border:0;border-radius:2px;background:transparent;color:inherit;font:inherit;line-height:inherit;text-align:inherit;cursor:pointer;}
    .vb-stats .vs-chart-head {width:100%;padding:0;text-decoration:underline dotted #829487;text-underline-offset:3px;}
    .vb-stats .vs-chart-head:hover,.vb-stats .vs-chart-open:hover {background:#e2eee2;color:#174d39;}
    .vb-stats .vs-chart-head:focus-visible,.vb-stats .vs-chart-open:focus-visible {outline:2px solid #986609;outline-offset:1px;}
    .vb-stats .vs-chart-open {display:inline-flex;align-items:center;gap:3px;color:#215a43;font-weight:650;font-size:13px;padding:2px 4px;white-space:nowrap;}
    .vb-stats .vs-chart-open svg {width:14px;height:14px;}
    @container players (max-width:645px) {
      .vb-stats .vs-chart-head {visibility:hidden;}
    }
    @container players (min-width:435px) {
      .vs-match-report .vs-chart-head {visibility:visible;}
    }
    @container players (min-width:435px) and (max-width:555px) {
      .vs-match-report .vs-player-table.vs-metrics col:first-child {width:12.5%;}
      .vs-match-report .vs-player-table.vs-metrics col.vs-col-rate {width:11.8%;}
      .vs-match-report .vs-chart-head[data-tiny-label]::after {content:attr(data-tiny-label);}
      .vs-match-report .vs-player-table.vs-metrics thead th[data-short-label] {font-size:11px;padding-inline:0;}
      .vs-match-report .vs-player-table.vs-metrics tbody td {font:600 12px/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.045em;padding-inline:1px;}
      .vs-match-report .vs-player-table.vs-metrics tbody td small {font-size:10px;}
      .vs-match-report .vs-player-table.vs-metrics .vs-leading {padding-left:6px;padding-right:1px;}
      .vs-match-report .vs-player-table.vs-metrics .vs-leading .vs-leader-dot {width:3px;height:3px;left:1px;}
    }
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

  function hasRankingData(row, key, denominator) {
    if (key === 'netPoints') return row.pointCredits > 0 || row.pointDebits > 0;
    return denominator ? row[denominator] > 0 : row[key] > 0;
  }

  function netPointsFormula() {
    return t('净得分 = 进攻得分 + 拦网得分 + ACE − 本人直接失分（发球失误、进攻失误或被拦死、犯规、接发直接失分）。按本分归属，每人每分最多加或扣 1 分。一传失误后回合继续不扣分。',
      'Net points = kills + block points + aces − direct losses (service errors, attack errors including attacks blocked for a point, faults, and direct reception losses). Each player can earn or lose at most one point per rally. A reception error that stays in play carries no deduction.');
  }

  function receptionFormula() {
    return t('一传效率 =（到位次数 ＋ 完美到位次数 − 一传失误次数）÷ 一传总数 × 100%。无一传时显示「—」。',
      'Reception efficiency = (good + perfect passes − reception errors) ÷ total receptions × 100%. A dash means no receptions.');
  }

  function positions(player) {
    return (player.positions?.length ? player.positions : [player.pos]).filter(Boolean).map(escapeText).join(' / ');
  }

  function chartEntry() {
    return '<button type="button" class="vs-chart-open" data-player-chart="netPoints" aria-haspopup="dialog">' + chartIcon + t('球员对比','Player comparison') + '</button>';
  }

  function playerLeaders(teams, players) {
    const maxima = {};
    for (const team of teams) for (const player of team.players) {
      const row = players[player.id];
      for (const [key,,,denominator] of playerMetrics) {
        const value = row[key];
        if (!Number.isFinite(value) || !hasRankingData(row,key,denominator)) continue;
        if (!(key in maxima) || value > maxima[key]) maxima[key] = value;
      }
    }
    return maxima;
  }

  function playerTable(team, players, maxima, side, scope, formula, compactHeaders = false) {
    const name = escapeText(team.name);
    const rows = team.players.map(player => {
      const row = players[player.id];
      const cells = playerMetrics.map(([key,zh,en,denominator]) => {
        const label = t(zh,en), value = row[key], isHighest = key in maxima && value === maxima[key] && hasRankingData(row,key,denominator);
        const display = denominator ? formatPercent(value) : String(value);
        let title = '';
        if (key === 'positiveReceptionRate') title = t(`到位 ${row.receiveGood} 次，完美到位 ${row.receivePerfect} 次，共接 ${row.receive} 次`,`${row.receiveGood} good passes, ${row.receivePerfect} perfect passes, ${row.receive} total receptions`);
        if (key === 'receiveEfficiency') title = t(`（到位 ${row.receiveGood} ＋ 完美到位 ${row.receivePerfect} − 失误 ${row.receiveErr}）÷ 总一传 ${row.receive}`,`(${row.receiveGood} good + ${row.receivePerfect} perfect − ${row.receiveErr} errors) ÷ ${row.receive} receptions`);
        if (key === 'netPoints') title = t(`得分 ${row.pointCredits} − 直接失分 ${row.pointDebits} = 净得分 ${value}`,`${row.pointCredits} points won − ${row.pointDebits} direct losses = ${value} net points`);
        const accessible = isHighest ? ' aria-label="' + escapeText(label + ' ' + display.replace(/<\/?small>/g,'') + t('，双方最高（含并列）',', highest across both teams (ties included)')) + '"' : '';
        const content = isHighest ? '<span class="vs-leading"><i class="vs-leader-dot" aria-hidden="true"></i>' + display + '</span>' : display;
        return `<td data-metric="${key}" data-label="${label}"${title ? ' title="' + escapeText(title) + '"' : ''}${accessible}>${content}</td>`;
      }).join('');
      const roles = compactHeaders ? '<small class="vs-player-position">' + positions(player) + '</small>' : '';
      return `<tr><th scope="row">${escapeText(player.code)}${roles}</th>${cells}</tr>`;
    }).join('');
    const help = {netPoints:formula, positiveReceptionRate:t('（到位＋完美到位）÷ 一传总数','(Good + perfect passes) ÷ total receptions × 100%'),receiveEfficiency:receptionFormula()};
    const headers = playerMetrics.map(([key,zh,en]) => {
      const label = t(zh,en);
      const title = help[key] || label;
      const content = compactHeaders ? '<span class="vs-full-label">' + label + '</span>' : label;
      const shortLabel = compactHeaders ? ' aria-label="' + label + '" data-short-label="' + t(...shortPlayerLabels[key]) + '"' : '';
      const tiny = compactHeaders && tinyPlayerLabels[key] ? ' data-tiny-label="' + t(...tinyPlayerLabels[key]) + '"' : '';
      return '<th scope="col"' + shortLabel + ' title="' + escapeText(title) + '"><button type="button" class="vs-chart-head" data-player-chart="' + key + '" aria-haspopup="dialog" aria-label="' + t('查看球员对比：','Compare players by ') + label + '"' + (compactHeaders ? ' data-short-label="' + t(...shortPlayerLabels[key]) + '"' : '') + tiny + '>' + content + '</button></th>';
    }).join('');
    const columns = compactHeaders ? playerMetrics.map(([,,,denominator]) => denominator ? '<col class="vs-col-rate">' : '<col>').join('') : '<col span="' + playerMetrics.length + '">';
    return `<div class="vs-team vs-team-${side ? 'b' : 'a'}" title="${name}"><span>${name}</span></div>
      <div class="vs-player-scroll">
        <table class="vs-player-table vs-metrics" aria-label="${t(name+scope[0]+'球员技术统计',name+' · '+scope[1]+' player statistics')}"><colgroup><col>${columns}</colgroup>
          <thead><tr><th scope="col">${t('球员','Player')}</th>${headers}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  function crossTeamStats(people) {
    const heading = `<div class="vs-dual-head"><h3>${t('双面间谍','Players on both teams')}</h3>
      <button type="button" class="btn" data-edit-cross-team>${t('设置跨队球员','Edit player links')}</button></div>`;
    if (!people?.length) {
      return `<section class="vs-dual">${heading}<p class="vs-dual-empty">${t('本场没有已确认的跨队球员。','No players have been linked across teams in this match.')}</p></section>`;
    }
    const cards = people.map(({members,stats}) => {
      const identity = members.map((m,i) => {
        const numbers = m.setNumbers.join(t('、',', '));
        const sets = t('名单：第 ' + numbers + ' 局','Rostered in ' + (m.setNumbers.length === 1 ? 'set ' : 'sets ') + numbers);
        return `<div class="vs-member"><div class="vs-team vs-team-${i ? 'b' : 'a'}"><span>${escapeText(m.teamName)}</span></div>
          <div class="vs-member-id"><strong>${escapeText(m.code)}</strong><span class="role">${positions(m)}</span><small>${escapeText(sets)}</small></div></div>`;
      }).join('');
      const rates = [
        [t('合计净得分','Combined net points'),stats.netPoints,stats.pointCredits + ' − ' + stats.pointDebits,t('得分 − 失分','points won − points lost')],
        [t('合计进攻成功率','Combined attack success'),formatPercent(stats.success),stats.kill + ' / ' + stats.attack,t('得分 / 总攻','kills / attempts')],
        [t('合计进攻效率','Combined attack efficiency'),formatPercent(stats.efficiency),(stats.kill - stats.attackErr) + ' / ' + stats.attack,t('进攻净得分 / 总攻','net kills / attempts')],
        [t('合计一传到位率','Combined positive reception'),formatPercent(stats.positiveReceptionRate),(stats.receiveGood + stats.receivePerfect) + ' / ' + stats.receive,t('到位及完美 / 总一传','good and perfect / receptions')],
        [t('合计一传效率','Combined reception efficiency'),formatPercent(stats.receiveEfficiency),(stats.receiveGood + stats.receivePerfect - stats.receiveErr) + ' / ' + stats.receive,t('到位及完美减失误 / 总一传','good + perfect − errors / receptions')]
      ].map(([label,display,basis,unit]) => `<div><dt>${label}</dt><dd>${display}</dd><dd class="vs-dual-caption"><span class="vs-dual-basis" title="${unit}" aria-label="${basis} · ${unit}">${basis}<span class="vs-unit"> · ${unit}</span></span></dd></div>`).join('');
      const rows = metricGroups.map(group => '<tbody>' + group.map(([key,zh,en]) =>
        `<tr><th scope="row">${t(zh,en)}</th>${members.map(m => '<td>' + m.stats[key] + '</td>').join('')}<td><strong>${stats[key]}</strong></td></tr>`
      ).join('') + '</tbody>').join('');
      const cols = members.map(m => '<th scope="col">' + escapeText(m.teamName) + ' · ' + escapeText(m.code) + '</th>').join('');
      const title = members.map(m => escapeText(m.teamName) + ' · ' + escapeText(m.code)).join(' / ');
      return `<article class="vs-dual-card" aria-label="${title}"><div class="vs-members">${identity}</div>
        <dl class="vs-dual-rates">${rates}</dl><details class="vs-dual-details"><summary>${t('查看 15 项技术统计','View all 15 statistics')}</summary>
        <table class="vs-dual-table" aria-label="${title} · ${t('两队个人统计合计','Combined player statistics')}"><colgroup><col><col span="3"></colgroup>
          <thead><tr><th scope="col">${t('技术项','Skill')}</th>${cols}<th scope="col">${t('合计','Combined')}</th></tr></thead>${rows}</table></details></article>`;
    }).join('');
    return `<section class="vs-dual">${heading}${cards}</section>`;
  }

  function attackFormulaHelp(showHelp = false) {
    return `<details class="vs-help" ${showHelp ? 'open' : ''}>
          <summary aria-label="${t('查看进攻指标公式','Show attack formulas')}" title="${t('查看计算公式','Show formulas')}"><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="10" cy="10" r="7.4"/><path d="M10 9v5m0-8v1.5"/></svg></summary>
          <div>
            <p>${t('成功率 = 进攻得分 ÷ 进攻总数 × 100%', 'Attack success = kills ÷ attempts × 100%')}</p>
            <p>${t('效率 =（进攻得分 − 进攻失误 − 被拦死次数）÷ 进攻总数 × 100%', 'Efficiency = (kills − attack errors − attacks blocked for a point) ÷ attempts × 100%')}</p>
            <p>${t('扣球出界、下网或被拦死直接丢分，在「失误 / 被拦死」合记一次。拦回后还能继续打，进攻方只记进攻总数，拦网方记「拦回 / 撑起」。','For an attack hit out, into the net or blocked for a point, enter one Error / blocked. If the rally continues after a block, record an attack attempt and a block touch.')}</p>
            <p>${t('进攻总数为零时显示「—」。','A dash means the player or team has no attack attempts.')}</p>
            <a href="https://www.fivb.com/wp-content/uploads/2025/04/FIVB-Technical-and-Data-Report-07.05.2025.pdf#page=5" target="_blank" rel="noopener noreferrer">${t('FIVB 技术报告 · 第 5 页','FIVB technical report, page 5')}</a><br>
            <a href="https://en.volleyballworld.com/volleyball/competitions/volleyball-nations-league/finals-statistics/women/best-attackers/" target="_blank" rel="noopener noreferrer">${t('VNL 2026 女排总决赛进攻统计','2026 Women’s VNL Finals attack statistics')}</a>
          </div>
        </details>`;
  }

  function leaderKey() {
    return '<span class="vs-leader-key"><i aria-hidden="true" class="vs-leader-dot"></i>' + t('双方最高（含并列）','Highest across both teams (ties included)') + '</span>';
  }

  function renderTotals(teams, totals, scope, pointMarkup) {
    const [a, b] = teams.map(team => totals.teams[team.id]);
    const maxima = playerLeaders(teams,totals.players);
    const formula = netPointsFormula();
    const showHelp = document.querySelector('.vb-stats .vs-help')?.open;
    return `<div class="vb-stats">
      <header class="panel-heading"><span class="heading-icon">${chartIcon}</span><h2>${t(scope[0]+'技术统计',scope[1]+' statistics')}</h2>
        ${pointMarkup}
      </header>
      <div class="vs-body"><div class="vs-overview">
      <section>
        <div class="vs-section-title"><h3>${t('进攻表现','Attack performance')}</h3>${attackFormulaHelp(showHelp)}</div>
        ${teamLegend(teams)}
        ${rateRow(t('成功率','Attack success'), a.success, b.success, false)}
        ${rateRow(t('效率','Efficiency'), a.efficiency, b.efficiency, true)}
      </section>
      ${statTable(a, b, teams, scope)}</div>
      <section class="vs-players"><div class="vs-players-head"><h3>${t('球员技术统计','Player statistics')}</h3>
        ${chartEntry()}${leaderKey()}</div>
        <p class="vs-net-formula">${formula}</p><p class="vs-net-formula">${receptionFormula()}</p>
        ${teams.map((team, i) => playerTable(team, totals.players, maxima, i, scope, formula)).join('')}
      </section></div>
    </div>`;
  }

  function matchTeamSummary(summary) {
    const [a,b] = summary.rosters;
    const statsA = summary.teams[a.id], statsB = summary.teams[b.id];
    const rates = [['success','进攻成功率','Attack success'],['efficiency','进攻效率','Attack efficiency']];
    const rows = (metrics,asPercent) => metrics.map(([key,zh,en]) => {
      const value = row => asPercent ? formatPercent(row[key]) : row[key];
      return `<tr data-metric="${key}"><td class="vs-a">${value(statsA)}</td><th scope="row">${t(zh,en)}</th><td class="vs-b">${value(statsB)}</td></tr>`;
    }).join('');
    return `<section class="vs-match-summary"><div class="vs-match-heading"><h3>${t('球队汇总','Team summary')}</h3>${attackFormulaHelp()}</div>
      <table class="vs-match-summary-table" aria-label="${t('整场两队各项技术总计','Match team totals')}"><colgroup><col class="vs-count"><col><col class="vs-count"></colgroup>
        <thead><tr><th scope="col" class="vs-a">${escapeText(a.name)}</th><th scope="col">${t('技术项','Skill')}</th><th scope="col" class="vs-b">${escapeText(b.name)}</th></tr></thead>
        <tbody class="vs-match-rates">${rows(rates,true)}</tbody>${metricGroups.map(group => '<tbody>' + rows(group,false) + '</tbody>').join('')}
      </table></section>`;
  }

  function renderGameStats(summary) {
    const teams = summary.rosters, players = summary.players;
    const maxima = playerLeaders(teams,players), formula = netPointsFormula();
    const [sizeA,sizeB] = teams.map(team => team.players.length);
    const longRosters = Math.max(sizeA,sizeB) >= 12 || sizeA + sizeB > 18;
    return `<section class="vb-stats vs-match-report" aria-label="${t('整场技术统计','Match statistics')}">
      <div class="vs-match-grid">${matchTeamSummary(summary)}
        <section class="vs-match-players"><div class="vs-match-heading"><h3>${t('球员技术统计','Player statistics')}</h3>
          ${chartEntry()}${leaderKey()}<details class="vs-match-formula"><summary>${t('统计公式','Formulas')}</summary><p class="vs-net-formula">${formula}</p><p class="vs-net-formula">${receptionFormula()}</p></details></div>
          <div class="vs-match-teamlist${longRosters ? ' vs-long-rosters' : ''}">${teams.map((team,i) =>
            '<div class="vs-match-team">' + playerTable(team,players,maxima,i,['整场','Match'],formula,true) + '</div>').join('')}</div>
        </section>
      </div>${crossTeamStats(summary.crossTeamPlayers)}
    </section>`;
  }
  window.renderStats = (state, set, point) =>
    renderTotals(VB.playedRosters(set), VB.totals(state,set), ['本局','Set'], renderPoint(set, VB.infer(state,set,point)));
  window.renderGameStats = renderGameStats;
})();
