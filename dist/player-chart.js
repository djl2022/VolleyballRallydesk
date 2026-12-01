(() => {
  'use strict';
  const t = (zh,en) => window.RDI18n.text(zh,en);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

  function linksForSet(match, setId) {
    const set = match?.sets.find(item => item.id === setId);
    if (!set) return [];
    return match.crossTeamPlayers.flatMap(person => {
      const part = person.sets.find(item => item.id === setId);
      if (!part) return [];
      const members = person.members.flatMap(member => {
        const team = set.rosters.find(team => team.id === member.teamId);
        const player = team?.players.find(player => player.id === member.id);
        return player ? [{...member,code:player.code,positions:[player.pos],pos:player.pos}] : [];
      });
      return members.length === 2 ? [{members,positions:part.positions,stats:part.stats}] : [];
    });
  }

  function playerRows(report) {
    const teams = report.rosters, linked = new Map();
    for (const person of report.crossTeamPlayers || []) {
      for (const member of person.members) linked.set(member.id,person);
    }
    const emitted = new Set(), rows = [];
    for (const [index,team] of teams.entries()) for (const player of team.players) {
      const person = linked.get(player.id);
      if (person && emitted.has(person)) continue;
      if (person) emitted.add(person);
      const members = person ? person.members : [{...player,teamName:team.name}];
      const codes = [...new Set(members.map(member => member.code))];
      const detail = members.map(member => {
        const positions = member.positions?.length ? member.positions : [member.pos];
        return member.teamName + (person && codes.length > 1 ? ' · ' + member.code : '') + ' · ' + positions.filter(Boolean).join(' / ');
      }).join(t('；','; '));
      rows.push({side:person?'both':index?'b':'a',name:codes.join(' / '),detail,stats:person ? person.stats : report.players[player.id]});
    }
    return rows;
  }

  function valueOf(row,metric) {
    if (metric.denominator && !(row.stats[metric.denominator] > 0)) return null;
    const value = row.stats[metric.key];
    return Number.isFinite(value) ? value : null;
  }

  function sortRows(rows,metric,ascending) {
    return rows.map(row => ({...row,value:valueOf(row,metric)})).sort((a,b) => {
      if (a.value === null) return b.value === null ? 0 : 1;
      if (b.value === null) return -1;
      return ascending ? a.value-b.value : b.value-a.value;
    });
  }

  function formatValue(value,percent) {
    if (value === null) return '—';
    return percent ? Number((value*100).toFixed(2)) + '%' : String(value);
  }

  function metricHelp(key) {
    const formulas = {
      receiveEfficiency:['（到位 ＋ 完美到位 − 一传失误）÷ 一传总数','(Good + perfect passes − reception errors) ÷ total receptions'],
      positiveReceptionRate:['（到位 ＋ 完美到位）÷ 一传总数','(Good + perfect passes) ÷ total receptions'],
      success:['进攻得分 ÷ 进攻总数','Kills ÷ attack attempts'],
      efficiency:['（进攻得分 − 失误及被拦死）÷ 进攻总数','(Kills − attack errors including blocks for a point) ÷ attack attempts']
    };
    return formulas[key] ? t(...formulas[key]) + ' × 100%' : '';
  }

  function placeAxisLabels(dialog) {
    const axis=dialog.querySelector('.vpc-axis'), zero=axis.querySelector('b');
    if (axis.hidden || !zero.textContent) {axis.classList.remove('vpc-axis-split');return;}
    const low=axis.querySelector('span').getBoundingClientRect(), high=axis.querySelector('i').getBoundingClientRect(), middle=zero.getBoundingClientRect();
    axis.classList.toggle('vpc-axis-split',middle.left < low.right+4 || middle.right > high.left-4);
  }

  function draw(dialog,rows,metric,ascending) {
    const sorted = sortRows(rows,metric,ascending);
    let min=0,max=0;
    for (const row of sorted) if (row.value !== null) {min=Math.min(min,row.value);max=Math.max(max,row.value);}
    const range = max-min || 1, zero = -min / range * 100;
    const help = metricHelp(metric.key);
    const noAttempts = metric.denominator === 'receive' ? t('无一传','No receptions') : t('无进攻','No attacks');
    const previous = dialog.querySelector('.vpc-rows');
    previous.style.setProperty('--zero',zero+'%');
    let lastValue,rank=0;
    previous.innerHTML = sorted.map((row,index) => {
      const value = row.value;
      if (value !== lastValue) rank=index+1;
      lastValue=value;
      const start = value < 0 ? (value-min)/range*100 : zero;
      const width = Math.abs(value || 0)/range*100;
      const bar = value === null ? '' : value === 0 ? '<i class="vpc-zero"></i>' : '<i class="vpc-bar" style="left:'+start+'%;width:'+width+'%"></i>';
      const noData = value === null ? ' title="'+noAttempts+'"' : '';
      return '<li class="vpc-row" data-side="'+row.side+'" data-value="'+(value ?? '')+'"><span class="vpc-rank">'+(value===null?'—':rank)+'</span>'+
        '<div class="vpc-id"><b>'+esc(row.name)+'</b><small>'+esc(row.detail)+'</small></div>'+
        '<div class="vpc-track" aria-hidden="true">'+bar+'</div><strong class="vpc-value"'+noData+'>'+formatValue(value,metric.denominator)+'</strong></li>';
    }).join('');
    const direction = ascending?t('从低到高','Low to high'):t('从高到低','High to low');
    dialog.querySelector('.vpc-readout').textContent = metric.label + ' · ' + direction + ' · ' + t(sorted.length+' 人',sorted.length+' players');
    dialog.querySelector('.vpc-formula').textContent = [help,metric.denominator ? '— '+noAttempts : ''].filter(Boolean).join(' · ');
    const axis=dialog.querySelector('.vpc-axis');
    axis.hidden = !sorted.some(row=>row.value!==null);
    axis.querySelector('span').textContent = formatValue(min,metric.denominator);
    axis.querySelector('b').textContent = min < 0 && max > 0 ? '0' : '';
    axis.querySelector('b').style.left = zero+'%';
    axis.querySelector('i').textContent = max===min ? '' : formatValue(max,metric.denominator);
    placeAxisLabels(dialog);
    dialog.querySelector('.vpc-scroll').scrollTop=0;
  }

  function open(report,key,trigger,scope='match') {
    const metrics=window.RallyPlayerMetrics(), rows=playerRows(report);
    const dialog=document.createElement('dialog');
    dialog.className='vpc-dialog';
    dialog.setAttribute('aria-label',t('球员对比','Player comparison'));
    const labels = report.rosters.map((team,i)=>[i?'b':'a',team.name]);
    if(rows.some(row=>row.side==='both'))labels.push(['both',t('跨队合计','Both teams combined')]);
    const legend=labels.map(([side,name])=>'<span data-side="'+side+'"><i aria-hidden="true"></i>'+esc(name)+'</span>').join('');
    const scores=scope==='match'?report.wins:report.score;
    const scopeLabel=scope==='match'?t('整场','Match'):report.number?t('第 '+report.number+' 局','Set '+report.number):t('本局','Set');
    const versus=report.rosters.map(team=>team.name).join(scores ? ' '+scores[0]+'∶'+scores[1]+' ' : ' / ');
    dialog.innerHTML='<header class="vpc-head"><div><small>'+esc(scopeLabel+' · '+versus)+'</small><h2>'+t('球员对比','Player comparison')+'</h2></div>'+
      '<button type="button" data-chart-back><span aria-hidden="true">←</span> '+t('返回统计','Back to stats')+'</button></header>'+
      '<div class="vpc-controls"><label>'+t('统计项','Statistic')+'<select data-chart-metric>'+metrics.map(metric=>'<option value="'+metric.key+'">'+esc(metric.label)+'</option>').join('')+'</select></label>'+
      '<label>'+t('排序','Order')+'<select data-chart-sort><option value="desc">'+t('从高到低','High to low')+'</option><option value="asc">'+t('从低到高','Low to high')+'</option></select></label></div>'+
      '<div class="vpc-legend" aria-label="'+t('球队图例','Team legend')+'">'+legend+'</div>'+
      '<div class="vpc-caption"><b class="vpc-readout" aria-live="polite"></b><small class="vpc-formula"></small></div>'+
      '<div class="vpc-scroll" tabindex="0" aria-label="'+t('球员排序','Player rankings')+'"><div class="vpc-axis" aria-hidden="true"><div><span></span><b></b><i></i></div></div><ol class="vpc-rows"></ol></div>';
    const metricSelect=dialog.querySelector('[data-chart-metric]'), sortSelect=dialog.querySelector('[data-chart-sort]');
    metricSelect.value=metrics.some(metric=>metric.key===key)?key:metrics[0].key;
    const refresh=()=>draw(dialog,rows,metrics.find(metric=>metric.key===metricSelect.value),sortSelect.value==='asc');
    metricSelect.addEventListener('change',refresh);sortSelect.addEventListener('change',refresh);
    dialog.querySelector('[data-chart-back]').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('keydown',event=>{
      if (event.key !== 'Escape') return;
      event.preventDefault();event.stopPropagation();
      if (!event.repeat) dialog.close();
    });
    const observer=new ResizeObserver(()=>placeAxisLabels(dialog));
    dialog.addEventListener('close',()=>{
      observer.disconnect();dialog.remove();
      const fallback=scope==='match'?'.vs-match-report .vs-chart-open':'#stats .vs-chart-open';
      (trigger?.isConnected ? trigger : document.querySelector(fallback))?.focus({preventScroll:true});
    },{once:true});
    document.body.append(dialog);dialog.showModal();refresh();observer.observe(dialog.querySelector('.vpc-scroll'));metricSelect.focus();
  }
  window.VBPlayerChart={open,linksForSet};
})();
