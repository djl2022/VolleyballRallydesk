(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const pad = n => String(n).padStart(2,"0");
  const {text: tr} = RDI18n;
  function categories() {
    return [
      [tr("发球", "Serve"), "serve", [["serve", tr("发球总数", "Attempts")], ["ace", "ACE"], ["serveErr", tr("发球失误", "Service errors")]]],
      [tr("一传", "Reception"), "receive", [["receive", tr("一传总数", "Attempts")], ["receiveErr", tr("失误", "Errors")], ["receiveHalf", tr("不到位", "Poor passes")], ["receiveGood", tr("到位", "Good passes")], ["receivePerfect", tr("完美到位", "Perfect passes")]]],
      [tr("进攻", "Attack"), "attack", [["attack", tr("进攻总数", "Attempts")], ["kill", tr("进攻得分", "Kills")], ["attackErr", tr("失误 / 被拦死", "Errors / blocked")]]],
      [tr("防守", "Defense"), "defend", [["dig", tr("防守起球数", "Digs")]]],
      [tr("拦网", "Block"), "block", [["block", tr("拦网得分", "Stuff blocks")], ["blockTouch", tr("拦回 / 撑起", "Block touches")]]],
      [tr("犯规", "Faults"), "flag", [["foul", tr("触网等犯规", "Net / other faults")]]]
    ];
  }
  const setLabel = n => tr('第 ' + n + ' 局', 'Set ' + n);
  const pointLabel = n => tr('第 ' + n + ' 分', 'Point ' + n);
  const paths = {
    ball:'<circle cx="12" cy="12" r="9.5"/><path d="M12 12c-1-4-4-6-7-6m7 6c4-1 7-1 9 2m-9-2c-2 4-2 7-1 9M9 3c4 2 7 5 7 8m4-5c1 2 1 4 1 6M3 9c3 0 6 1 8 5m-7 3c1-2 3-3 5-4m4 7c0-3 2-6 5-7"/>',
    archive:'<path d="M3 5h18v4H3zM5 9v11h14V9M10 13h4"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="m4 12 5 5L20 6"/>',cloud:'<path d="M6 17a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8"/><path d="m8 14 3 3 5-5"/>',
    history:'<path d="M5 4v16M10 5h9M10 12h6M10 19h9"/><circle cx="5" cy="12" r="2" fill="currentColor"/>',
    entry:'<path d="M6 5h12v16H4V5h2m3-2h6v4H9zM8 12h6M8 16h4"/>',
    serve:'<circle cx="15" cy="6" r="3"/><path d="m4 13 5 2 5-4m-3 9 3-5 5-3"/>',
    receive:'<path d="m3 10 7 7h4l7-7M5 7l6 6h2l6-6"/>',
    attack:'<path d="m13 2-8 12h6l-1 8 10-14h-7z"/>',
    defend:'<path d="m12 3 8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    block:'<path d="M4 21V9m4 11V4m4 15V3m4 15V5m4 16V10M2 16h20"/>',
    undo:'<path d="M8 5 3 10l5 5M4 10h10a6 6 0 0 1 0 12" transform="translate(0 -2)"/>',
    upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/>',download:'<path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    flag:'<path d="M5 21V3m0 1c6-4 9 4 15 0v10c-6 3-10-4-15 0"/>'
  };
  const icon = (k) => '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[k]||"")+'</svg>';
  const params = new URLSearchParams(location.search);
  const lanHost = document.documentElement.hasAttribute('data-lan-host');
  const room = lanHost ? params.get('room') : null;
  if (!lanHost && params.has('room')) {
    // A shared room is served by the host computer. A static copy must never
    // forward its room key or silently start a separate local match.
    document.querySelectorAll('.topbar nav,.head-actions,[data-do="newset"],[data-do="newmatch"],.workspace').forEach(el=>el.remove());
    $('#brand-icon').innerHTML=icon('ball');
    const board=$('#scoreboard');
    function showLocalLink() {
      const localUrl = new URL(location.href);
      localUrl.searchParams.delete('room');
      board.setAttribute('aria-label',tr('局域网记分房间','LAN scoring room'));
      board.innerHTML='<p>'+tr('此页面提供单机记分。要多人同步记分，请连接主持人的局域网，并打开主持人分享的完整房间地址。',
        'This page supports scoring on one device. To score together, join the host’s local network and open the complete room link shared by the host.')+'</p>'+
        '<a class="btn" rel="noreferrer" href="'+esc(localUrl.href)+'">'+tr('打开单机版','Open single-device scoring')+'</a>';
    }
    window.addEventListener('rallydesk-language',showLocalLink);
    showLocalLink();
    return;
  }
  let state, setId, pointId, undos=[], timer, rev=0, pending=0, chain=Promise.resolve(), busyDialog=false, networkDown=false, persistenceError="";
  const activeSet = () => state.sets.find(s=>s.id===setId);
  const activePoint = () => activeSet()?.points.find(p=>p.id===pointId);
  const pointIndex = () => activeSet().points.findIndex(p=>p.id===pointId);
  const closed = s => Boolean(s.closed || s.finished);
  function selectSet(id){
    const set=state.sets.find(s=>s.id===id)||state.sets.at(-1);
    setId=set?.id; pointId=set?.points.at(-1)?.id; undos=[];correcting=false;
  }
  function toast(message){$("#toast").textContent=message;$("#toast").classList.add("on");clearTimeout(timer);timer=setTimeout(()=>$("#toast").classList.remove("on"),4000)}
  function saved(){
    $("#saved").innerHTML=icon(networkDown?"flag":"cloud")+esc(room?(networkDown?tr("连接中断", "Disconnected"):pending?tr("正在同步", "Syncing"):tr("多人同步中", "Live sync")):(persistenceError?tr("未能保存", "Save failed"):tr("已自动保存", "Autosaved")));
  }
  function persist(){try{VB.save(state);persistenceError=""}catch(e){persistenceError=e.message;toast(tr("浏览器存储不可用，请在数据管理中导出备份。", "Browser storage is unavailable. Export a backup from Match data."))}}
  function crest(away){
    return '<svg class="crest" viewBox="0 0 60 66" aria-hidden="true"><path d="M6 8 30 3l24 5v23c0 16-12 25-24 32C18 56 6 47 6 31Z" fill="'+(away?'#a85b35':'#28765f')+'" stroke="'+(away?'#efc59a':'#bbd9ad')+'" stroke-width="2"/><path d="m11 12 19-4 19 4v18c0 12-8 21-19 28-11-7-19-16-19-28Z" fill="none" stroke="#fff" opacity=".27"/>'+(away?'<g fill="#ffe3b0"><path d="m15 39 8-16 4 7L36 14l1 12 5-4-2 12-9 12 2-12-9 10 1-9z"/></g>':'<g fill="none" stroke="#d5ecc7" stroke-width="3.5"><path d="M14 28c10 3 18-12 32-7M14 35c13 3 18-12 32-7M18 41c11 2 15-8 25-7"/></g>')+'</svg>';
  }
  function board(s){
    const num=state.sets.indexOf(s)+1, score=VB.score(state,s);
    const team=(i)=>'<div class="board-team '+(i?'away':'')+'"><div class="team-word"><strong>'+esc(s.rosters[i].name)+'</strong><small>TEAM '+(i?'B':'A')+'</small></div>'+crest(i)+'</div>';
    $("#scoreboard").innerHTML='<svg class="court-art" preserveAspectRatio="none" viewBox="0 0 1400 140" aria-hidden="true"><defs><pattern id="ticks" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 1h1" stroke="#94ba9e" opacity=".28"/></pattern><linearGradient id="boardcolor"><stop stop-color="#144d3b"/><stop offset=".5" stop-color="#12392e"/><stop offset="1" stop-color="#1b4735"/></linearGradient></defs><rect width="1400" height="140" fill="url(#boardcolor)"/><rect width="1400" height="140" fill="url(#ticks)"/><g fill="none" stroke="#9abda2" opacity=".19" stroke-width="1.6" transform="translate(10,-56) skewX(-26)"><rect x="-100" y="4" width="340" height="230"/><path d="M-100 118h340m-230-114v230m73-230v230m65-230v230"/></g><g fill="none" stroke="#9abda2" opacity=".19" stroke-width="1.6" transform="translate(1175,-33) skewX(-26)"><rect width="340" height="230"/><path d="M0 115h340M110 0v230M170 0v230M232 0v230"/></g></svg><div class="board-meta"><span class="board-set">SET '+pad(num)+'</span><span class="board-status">'+(closed(s)?tr("已结束", "Finished"):tr("本局进行中", "Set in progress"))+'</span></div><div class="board-line">'+team(0)+'<div class="score-numbers"><b>'+score[0]+'</b><span>:</span><b>'+score[1]+'</b></div>'+team(1)+'</div>';
    $("#sample").innerHTML=s.demo?'<span class="sample-label">'+tr("示例局", "Demo set")+'</span>':'';
  }
  function timeline(s){
    const rows=[];let a=0,b=0;
    for(const p of s.points){
      const {winner}=VB.infer(state,s,p);
      if(winner===s.teamIds[0])a++;if(winner===s.teamIds[1])b++;
      rows.push({a,b,winner,p});
    }
    const total=rows.length, max=Math.max(3,a,b), dx=174/Math.max(1,total);
    const line=key=>'M7 62 '+rows.map((r,i)=>'H'+(7+(i+1)*dx).toFixed(2)+'V'+(62-r[key]/max*52).toFixed(2)).join(' ');
    $("#history").innerHTML='<div class="panel-heading"><span class="heading-icon">'+icon("history")+'</span><h2>'+tr("逐分导航", "Point history")+'</h2></div><select id="set-picker" aria-label="'+tr("选择局", "Select set")+'">'+state.sets.map((t,i)=>'<option value="'+esc(t.id)+'" '+(t.id===s.id?'selected':'')+'>'+setLabel(i+1)+' · '+esc(t.rosters.map(r=>r.name).join(" / "))+'</option>').join("")+'</select><div class="trend-head">'+tr("比分走势", "Score progression")+'</div><svg class="trend" viewBox="0 0 190 70" preserveAspectRatio="none" role="img" aria-label="'+tr("两队逐分比分阶梯图", "Team scores by point")+'"><path d="M5 10h180M5 36h180M5 62h180" stroke="#dbe3d9" stroke-dasharray="3 4"/><path d="'+line('a')+'" fill="none" stroke="#1f795b" stroke-width="2.5"/><path d="'+line('b')+'" fill="none" stroke="#cf8c52" stroke-width="2" stroke-dasharray="4 1.5"/></svg><div class="list-head">'+tr("逐分记录", "Rallies")+'<span>'+tr("最新在上", "Newest first")+'</span></div><div class="point-list">'+rows.map(({p,a,b,winner},i)=>'<button data-point="'+esc(p.id)+'" class="hist-item '+(p.id===pointId?'sel':'')+'" '+(p.id===pointId?'aria-current="step"':'')+'><span class="hist-no">'+pad(i+1)+'</span><span class="hist-label">'+(winner?'<i class="'+(winner===s.teamIds[1]?'away':'')+'"></i>'+esc(s.rosters[s.teamIds.indexOf(winner)].name):tr("待判分", "Unscored"))+'</span><span class="hist-score">'+a+' : '+b+'</span></button>').reverse().join("")+'</div>';
  }
  function entry(s,p){
    const idx=pointIndex(), inf=VB.infer(state,s,p);
    let status=correcting?tr("点选减 1；减去结果会同步扣减总数。", "Click to subtract one. Removing an outcome also removes its attempt."):tr("点结果自动计入总数。每分限一次发球、一次一传。", "Outcomes include the attempt. Each rally allows one serve and one reception.");
    if(inf.winner) status=(inf.status==="manual"?tr("手动判分 · ", "Awarded point · "):tr("本分得分 · ", "Point to · "))+s.rosters[s.teamIds.indexOf(inf.winner)].name;
    if(inf.status==="settled") status=tr("历史已确认得分 · ", "Previously confirmed point · ")+s.rosters[s.teamIds.indexOf(inf.winner)].name;
    if(inf.status==="conflict") status=tr("得分记录冲突，请核对本分", "Conflicting point outcomes. Check this rally.");
    const nextLabel=closed(s)&&idx===s.points.length-1?tr("保存本分", "Save point"):p.confirmed?tr("保存并继续", "Save & continue"):tr("确认下一分", "Next point");
    $("#entry").innerHTML=
      '<div class="sheet-toolbar"><div class="panel-heading"><span class="heading-icon">'+icon("entry")+
      '</span><h2>'+tr("逐球录入", "Rally entry")+'</h2><span class="point-num">'+pointLabel(pad(idx+1))+'</span></div>'+
      '<div class="sheet-actions"><button class="undo" data-do="undo" '+(!undos.length?'disabled':'')+'>'+icon("undo")+tr("撤销一次", "Undo")+'</button>'+
      '<button class="simple fix '+(correcting?'on':'')+'" data-do="correct" aria-pressed="'+correcting+'">'+(correcting?tr("退出减一", "Exit −1 mode"):tr("修正 −1", "Correct −1"))+'</button>'+
      '<button class="btn primary" data-do="next">'+nextLabel+' <kbd>Enter ↵</kbd></button></div></div>'+
      '<div class="sheet-status"><span>'+esc(status)+'</span><button class="simple" data-do="winner">'+tr("指定得分方", "Award point")+'</button></div>'+
      window.renderRallySheet({state,set:s,point:p,index:idx,categories:categories(),correcting,esc,icon});
  }
  function render(){
    $("#game-report").hidden = state?.game?.version !== 1;
    const s=activeSet();if(!s){$("#sample").innerHTML='';$("#scoreboard").innerHTML='<div class="board-meta">'+tr("尚未开局", "No active set")+'</div>';$("#history").innerHTML='';$("#entry").innerHTML='<div class="entry-head"><h2>'+tr("开始比赛", "Start a match")+'</h2></div><div class="entry-foot"><button class="btn" data-do="teams">'+tr("球队管理", "Teams")+'</button> <button class="btn primary" data-do="newset">'+tr("新建局", "New set")+'</button></div>';$("#stats").innerHTML='';saved();return}
    if(!activePoint())pointId=s.points.at(-1)?.id;
    const scroll=$(".point-list")?.scrollTop||0, p=activePoint();
    board(s);timeline(s);$(".point-list").scrollTop=scroll;entry(s,p);$("#stats").innerHTML=window.renderStats(state,s,p);saved();
  }
  function dialog(title,contents){
    const previous=$(".rd-dialog");if(previous)previous.close();
    const d=document.createElement("dialog");d.className="rd-dialog";d.innerHTML='<div class="dialog-head"><h2>'+esc(title)+'</h2><button aria-label="'+tr("关闭", "Close")+'">×</button></div>'+contents;
    $("#overlay").append(d);d.querySelector(".dialog-head button").onclick=()=>d.close();
    d.addEventListener("close",()=>d.remove(),{once:true});d.showModal();return d;
  }
  const clone=v=>JSON.parse(JSON.stringify(v));
  function download(blob,name){const url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
  function downloadCsv(rows,filename){
    const cell=v=>{
      let str=String(v);
      if(typeof v !== "number" && /^[=+@\t\r-]/.test(str)&&!/^-[\d.]+%$/.test(str))str="'"+str;
      return '"'+str.replaceAll('"','""')+'"';
    };
    const contents=rows.map(row=>row.map(cell).join(',')).join('\r\n');
    download(new Blob(['\uFEFF'+contents],{type:'text/csv;charset=utf-8'}),filename);
  }
  function csvPercent(value){return value==null?'':(100*value).toFixed(2)+'%'}
  function rateHeaders(){
    return [tr('进攻成功率','Kill %'),tr('进攻效率','Attack efficiency'),
      tr('一传到位率','Positive reception %'),tr('一传效率','Reception efficiency')];
  }
  function rateCells(stats){
    return [stats.success,stats.efficiency,stats.positiveReceptionRate,stats.receiveEfficiency].map(csvPercent);
  }
  function csv(){
    const cols=categories().flatMap(([cat,,metrics])=>metrics.map(([key,label])=>[key,cat+'·'+label]));
    const rows=[[tr("局", "Set"),tr("队伍", "Team"),tr("球员", "Player"),tr("位置", "Position"),tr("净得分","Net points"),...cols.map(c=>c[1]),...rateHeaders()]];
    state.sets.forEach((s,i)=>{const totals=VB.totals(state,s);VB.playedRosters(s).forEach(t=>t.players.forEach(p=>{
      const r=totals.players[p.id];
      rows.push([i+1,t.name,p.code,p.pos,r.netPoints,...cols.map(([k])=>r[k]),...rateCells(r)]);
    }))});
    downloadCsv(rows,tr("RallyDesk-逐局球员统计.csv", "RallyDesk-player-stats-by-set.csv"));
  }
  function filenamePart(name){return name.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').slice(0,45)}
  function setBackup(set){
    return {version:1,scoringVersion:state.scoringVersion,teams:set.rosters,sets:[set]};
  }
  function exportSet(format){
    const set=activeSet();
    if(!set)return;
    const name=set.rosters.map(t=>filenamePart(t.name)).join('_');
    const number=state.sets.indexOf(set)+1;
    download(RDTransfer.backupBlob(setBackup(set),format),
      'RallyDesk-'+name+tr('-本地第'+number+'局-', '-set-'+number+'-')+set.id.slice(-6)+'.'+format);
  }
  function exportStatsCsv(report, wholeMatch) {
    const [a,b]=report.rosters;
    const rows=[[tr("局号", "Set"),a.name,b.name,tr("状态","Status")]];
    if (wholeMatch) rows.push([tr("胜局数", "Sets won"),...report.wins,'']);
    for (const set of report.sets) {
      rows.push([set.number,...set.score,set.closed ? tr('已结束','Finished') : tr('进行中','In progress')]);
    }
    rows.push([]);
    const cols=categories().flatMap(([group,,metrics])=>metrics.map(([key,label])=>[key,group+'·'+label]));
    rows.push([tr("统计范围", "Scope"),tr("局号","Set"),tr("队伍", "Team"),tr("球员", "Player"),tr("位置", "Position"),tr("净得分","Net points"),...cols.map(c=>c[1]),...rateHeaders()]);
    function addRow(scope,setNo,team,code,pos,stats){
      rows.push([scope,setNo,team,code,pos,stats.netPoints,...cols.map(([key])=>stats[key]),...rateCells(stats)]);
    }
    function rosterRows(data,setNo,teamScope,playerScope) {
      for(const team of data.rosters) {
        addRow(teamScope,setNo,team.name,'','',data.teams[team.id]);
        for(const player of team.players)
          addRow(playerScope,setNo,team.name,player.code,player.positions?.join(' / ') || player.pos,data.players[player.id]);
      }
    }
    for(const set of report.sets)
      rosterRows(set,set.number,tr('分局球队','Set team totals'),tr('分局球员','Set player totals'));
    if(wholeMatch) {
      rosterRows(report,'',tr('整场球队','Match team totals'),tr('整场球员','Match player totals'));
      for(const {members,positions,stats} of report.crossTeamPlayers) {
        const names=key=>members.map(m=>m[key]).join(' / ');
        addRow(tr('双面间谍','Players on both teams'),'',names('teamName'),names('code'),positions.join(' / '),stats);
      }
    }
    const suffix=wholeMatch ? tr('整场统计','match-stats') : setLabel(report.sets[0].number);
    downloadCsv(rows,'RallyDesk-'+filenamePart(a.name)+'_'+filenamePart(b.name)+'-'+suffix+'.csv');
  }
  function exportSetCsv() {
    const set=activeSet();
    if(!set)return;
    const localNo=state.sets.indexOf(set)+1;
    const matchNo=(state.game?.setIds?.indexOf(set.id) ?? -1)+1;
    const data={...VB.totals(state,set),rosters:VB.playedRosters(set),number:matchNo || localNo,
      score:VB.score(state,set),closed:closed(set)};
    exportStatsCsv({rosters:data.rosters,sets:[data]},false);
  }
  function showGameReport(){
    const summary=VolleyGame.summary(state);
    if(!summary){toast(tr("此记录缺少可用的整场局序，请从数据管理重新汇总。", "The set order is missing. Merge the sets again from Match data."));return}
    const [a,b]=summary.rosters;
    const teams='<div class="game-match"><strong>'+esc(a.name)+'</strong><div><small>'+tr("局分", "Sets won")+'</small><b>'+
      summary.wins.join(' : ')+'</b></div><strong>'+esc(b.name)+'</strong></div>';
    const scores=summary.sets.map(s=>'<button class="game-set" data-jump="'+esc(s.id)+'" title="'+tr("查看本局逐分记录", "View this set’s rallies")+'"><small>'+setLabel(s.number)+(s.closed?'':' · '+tr('进行中','In progress'))+'</small><strong>'+s.score.join(' : ')+'</strong></button>').join('');
    const scoreStrip='<div class="game-report-tools">'+teams+
      '<div class="game-scorelist" role="group" aria-label="'+tr('各局比分','Set scores')+'">'+scores+'</div>'+
      '<button class="btn" data-game-csv>'+icon('download')+tr("导出整场统计 · CSV", "Export match stats · CSV")+'</button></div>';
    const d=dialog(tr("整场统计", "Match report"),scoreStrip+window.renderGameStats(summary));
    d.classList.add('game-report-dialog');
    d.querySelector('.dialog-head h2').id='game-report-title';
    d.setAttribute('aria-labelledby','game-report-title');
    d.addEventListener('click',e=>{
      const trigger=e.target.closest('[data-player-chart]');
      if(trigger) window.VBPlayerChart.open(summary,trigger.dataset.playerChart,trigger,'match');
    });
    d.querySelector('[data-game-csv]').onclick=()=>exportStatsCsv(summary,true);
    d.querySelector('[data-edit-cross-team]').onclick=()=>{
      const base=rev;
      const original=state.game;
      VBMergeUI.editCrossTeamLinks(summary,original.crossTeamLinks || [],async links=>{
        if (rev!==base || state.game!==original)
          throw new Error(tr('比赛记录已更新，请重新打开整场统计。','The match changed. Reopen the match report.'));
        const next=clone(state);
        next.game.crossTeamLinks=links;
        await replace(VB.parse(JSON.stringify(next)),base);
        renderDesk();
        showGameReport();
      });
    };
    for(const button of d.querySelectorAll('[data-jump]')){
      button.onclick=()=>{d.close();selectSet(button.dataset.jump);renderDesk()};
    }
  }
  function openMerge(){
    if(pending){toast(tr("正在保存，请稍候。", "Saving. Please wait."));return}
    let base=rev;
    window.VBMergeUI.open({currentState:state,room:!!room,onOpen:async merged=>{
      if(room){
        try{await replace(merged,base)}catch(error){base=rev;renderDesk();throw error}
      }else{
        if(base!==rev){base=rev;throw new Error(tr("另一标签页刚更新了记录，请重新确认后打开。", "Another tab updated the match. Review the changes and confirm again."))}
        VB.save(merged);state=merged;persistenceError='';
      }
      const ongoing=merged.sets.filter(set=>!closed(set)).at(-1);
      selectSet((ongoing || merged.sets[0]).id);renderDesk();
      setTimeout(showGameReport,0);
    }});
  }
  let correcting=false;
  function renderDesk(){
    render();
    if(!activeSet()) return;
    const finished=closed(activeSet());
    const button=document.createElement('button');
    button.className='end-set';
    button.dataset.do=finished?'reopen':'finish';
    button.innerHTML=finished?icon('entry')+tr('继续本局','Resume set'):icon('flag')+tr('结束本局','Finish set');
    $('#history').append(button);
  }
  function adopt(snapshot,follow=true){
    if(!snapshot.state||snapshot.rev<rev)return;
    const old=activeSet(),atTail=old?.points.at(-1)?.id===pointId;
    state=snapshot.state;rev=snapshot.rev;
    if(!activeSet())selectSet(state.sets.at(-1)?.id);
    else if((follow&&atTail)||!activePoint()){
      const tail=activeSet().points.at(-1)?.id;if(tail!==pointId){pointId=tail;undos=[];correcting=false}
    }
  }
  async function request(op){
    const response=await fetch('api/state?room='+encodeURIComponent(room)+'&lang='+RDI18n.language,{
      method:op?'POST':'GET',cache:'no-store',headers:op?{'Content-Type':'application/json'}:undefined,
      body:op?JSON.stringify(op):undefined,signal:AbortSignal.timeout(10000)
    });
    const snap=await response.json();networkDown=false;
    if(!response.ok){
      if(snap.state)adopt(snap);
      const error=new Error(snap.error||tr("无法连接到此记分房间。", "Unable to connect to this scoring room."));
      error.status=response.status;
      throw error;
    }
    return snap;
  }
  function enqueue(task){
    pending++;saved();chain=chain.then(task).catch(e=>{if(e instanceof TypeError||e.name==='TimeoutError')networkDown=true;toast(e.message||tr("操作失败，请检查联机状态。", "The action failed. Check the connection."))}).finally(()=>{pending--;renderDesk()});
    return chain;
  }
  async function replace(next,base){
    if(room){const snap=await request({op:'replace',rev:base,state:next});adopt(snap,false)}
    else{state=next;persist()}
  }
  async function editRotationPoint(op, change) {
    // A concurrent LAN edit may touch another player in the same rally. Replay
    // the click against the returned snapshot only while its court is unchanged.
    for (let attempt=0; ; attempt++) {
      const next=clone(state), set=next.sets.find(item=>item.id===op.setId);
      const index=set?.points.findIndex(point=>point.id===op.pointId) ?? -1;
      if (!set?.rotation || index<0 || set.points[index].confirmed!==op.confirmed ||
          Rotation.court(next,set,index).serverId!==op.serverId)
        throw new Error(tr('这分的轮次或状态已改变，请核对后再记。','The rotation or rally status changed. Check the rally before editing.'));
      const result=change(next,set,index);
      try {
        await saveMatchChange(next,rev);
        return result;
      } catch (error) {
        if (!room || error.status!==409 || attempt>=2) throw error;
      }
    }
  }
  function adjust(pl,key,delta){
    const s=activeSet(),p=activePoint();if(!s||!p)return;
    if(!pending&&delta<0&&!(p.counts[pl]?.[key]>0)){toast(tr("这一项已经是 0。", "This count is already zero."));return}
    const op={op:'bump',setId:s.id,pointId:p.id,playerId:pl,key,delta,confirmed:p.confirmed};
    if(s.rotation)op.serverId=Rotation.court(state,s,pointIndex()).serverId;
    enqueue(async()=>{
      let edit;
      if(s.rotation){
        const receipt=await editRotationPoint(op,(next,set,index)=>Rotation.adjust(next,set,index,pl,key,delta));
        edit={receipt,rotation:op};
      }else if(room){
        const snapshot=await request(op);
        adopt(snapshot,false);
        edit={undoToken:snapshot.undoToken};
      }
      else{
        const target=state.sets.find(set=>set.id===s.id);
        if(!target)throw new Error(tr("这一局已变更。", "This set has changed."));
        edit={receipt:VB.adjust(target,p.id,pl,key,delta)};
        persist();
      }
      if(setId===s.id&&pointId===p.id)undos.push(edit);
    });
  }
  function undoLast(){
    const edit=undos.at(-1),s=activeSet(),p=activePoint();
    if(!edit||!s||!p||pending)return;
    enqueue(async()=>{
      if(edit.rotation){
        await editRotationPoint(edit.rotation,(next,set,index)=>Rotation.undo(next,set,index,edit.receipt));
      }else if(room){
        const snapshot=await request({op:'undo',setId:s.id,pointId:p.id,confirmed:p.confirmed,undoToken:edit.undoToken});
        adopt(snapshot,false);
      }else{
        VB.undo(s,p.id,edit.receipt);
        persist();
      }
      if(setId===s.id&&pointId===p.id&&undos.at(-1)===edit)undos.pop();
    });
  }
  function advance(){
    const s=activeSet(),p=activePoint();if(!s||!p)return;
    enqueue(async()=>{
      if(setId!==s.id||pointId!==p.id)return;
      const next=clone(state), draft=next.sets.find(v=>v.id===s.id), i=draft.points.findIndex(v=>v.id===p.id);
      const nextIndex=VB.advance(next,draft,i);await replace(next,rev);
      pointId=draft.points[nextIndex].id;undos=[];correcting=false;
      if(closed(draft)&&i===nextIndex)toast(tr("本分已保存。", "Point saved."));
    });
  }
  function manage(type){
    if(pending)return toast(tr("正在保存，请稍候。", "Saving. Please wait."));
    const draft=clone(state);
    let dialogRevision=rev;
    function saveDraft(event){
      // Creating a set can include saving new rosters first.
      const updated=clone(draft);
      enqueue(async()=>{
        await replace(updated,dialogRevision);dialogRevision=rev;
        if(event?.setId)selectSet(event.setId);
        else if(!activeSet())selectSet(state.sets.at(-1)?.id);
        toast(event?.type==='set'?tr("新局已就绪。", "Set ready."):tr("球队名单已保存。", "Roster saved."));
      });
    }
    if(type==='teams')window.VolleySetup.openTeams(draft,saveDraft);
    else window.VolleySetup.openSet(draft,saveDraft,activeSet()?.teamIds);
  }
  async function saveMatchChange(next,base){
    if(room){await replace(next,base);return}
    if(base!==rev)throw new Error(tr('另一标签页更新了比赛，请重新打开后再操作。','Another tab changed the match. Reopen this action to continue.'));
    try {VB.save(next)}
    catch {throw new Error(tr('无法保存更改，请检查浏览器存储空间。','The change could not be saved. Check your browser storage.'))}
    state=next;persistenceError='';
  }
  function newMatch(){
    if(pending)return toast(tr('正在保存，请稍候。','Saving. Please wait.'));
    const base=rev, original=clone(state);
    VolleyNewMatch.open({state:original,room:!!room,
      downloadBackup:()=>download(RDTransfer.backupBlob(original,'txt'),tr('RallyDesk-上一场比赛.txt','RallyDesk-previous-match.txt')),
      onStart:async next=>{
        pending++;saved();
        try{
          await saveMatchChange(next,base);
          selectSet(next.sets[0].id);
          toast(tr('新比赛已开始。','New match started.'));
        }finally{pending--;renderDesk()}
      }
    });
  }
  function substitute(playerId){
    const set=activeSet(), point=activePoint(), base=rev;
    if(!set?.rotation||!point||pending)return;
    VolleySetup.openSubstitution({state,set,point,playerId,onSave:async incomingId=>{
      pending++;saved();
      try {
        const next=clone(state), draft=next.sets.find(item=>item.id===set.id);
        const index=draft?.points.findIndex(item=>item.id===point.id) ?? -1;
        if(index<0)throw new Error(tr('这一分已变更，请重新选择。','This point changed. Select it again.'));
        Rotation.substitute(next,draft,index,playerId,incomingId);
        await saveMatchChange(next,base);
        undos=[];
      } finally {pending--;renderDesk()}
    }});
  }
  function assign(){
    const s=activeSet(),p=activePoint(), base=rev;
    const d=dialog(tr("指定本分得分方", "Award the point"),'<p>'+tr("一传失误后球仍可继续。发球直接得分请记 ACE；若一传直接丢分且只记了接发者的失误，可在这里把分判给发球队。", "A reception error can stay in play. Record an ace when a serve directly wins the rally. If only the terminal reception error was recorded, award the point to the serving team here.")+'</p><div class="dialog-options">'+s.rosters.map(t=>'<button class="btn" data-pick="'+esc(t.id)+'">'+esc(t.name)+'</button>').join('')+'<button class="btn" data-pick="">'+tr("恢复自动判分", "Use automatic scoring")+'</button></div>');
    d.addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(!b)return;d.close();enqueue(async()=>{
      const next=clone(state),set=next.sets.find(t=>t.id===s.id),point=set?.points.find(t=>t.id===p.id);
      if(!point)throw new Error(tr("这一分已变更，请重新选择。", "This point has changed. Select it again."));
      point.winner=b.dataset.pick||null;delete point.settledReceptionWinner;
      if(set.rotation)Rotation.sync(next,set);
      await saveMatchChange(next,base);
    })});
  }
  function confirmAction(title,description,label,action){
    const d=dialog(title,'<p>'+esc(description)+'</p><div class="dialog-options"><button class="btn primary">'+esc(label)+'</button></div>');
    d.querySelector('.primary').onclick=()=>{d.close();action()};
  }
  function confirmImport(imported){
    const base=rev;
    const teamNames=imported.teams.map(team=>team.name).join(' / ');
    const scope=room
      ? tr('确认后将替换整个联机房间的记录。','Continuing will replace the match for everyone in this room.')
      : tr('确认后将替换此设备的当前记录。','Continuing will replace the current match on this device.');
    const preview=tr('共 '+imported.teams.length+' 支队伍、'+imported.sets.length+' 局。','Teams: '+imported.teams.length+'. Sets: '+imported.sets.length+'.');
    confirmAction(tr('导入比赛备份','Import match backup'),[teamNames,preview,scope].filter(Boolean).join(' '),
      tr('导入并替换','Import and replace'),()=>enqueue(async()=>{
        if(room) await replace(imported,base);
        else {
          if(base!==rev){
            confirmImport(imported);
            toast(tr('另一标签页更新了比赛，请再次核对后确认。','Another tab updated the match. Review it before confirming again.'));
            return;
          }
          try { VB.save(imported); }
          catch { throw new Error(tr('无法保存导入的数据，请检查浏览器存储空间。当前记录已保留。',
            'The backup could not be saved. Check your browser storage. Your current match is intact.')); }
          state=imported;persistenceError='';
        }
        selectSet(state.sets.at(-1)?.id);
        toast(tr('已导入比赛备份。','Match backup imported.'));
      }));
  }
  function dataMenu(){
    if(pending)return toast(tr('正在保存，请稍候。','Saving. Please wait.'));
    const standalone=document.documentElement.hasAttribute("data-standalone")||location.protocol==="file:"||!!room;
    const text=room
      ? tr("本场由局域网主机保存。比赛备份包含此房间的全部局。", "The host saves this match. A backup includes every set in this room.")
      : tr("比赛备份包含本机的全部局，也可以单独导出正在查看的一局。", "A backup includes all sets on this device. You can also export the current set on its own.");
    const set=activeSet();
    const transferOptions='<button class="btn primary" data-data="import">'+icon('upload')+tr('导入 TXT / JSON 备份','Import TXT / JSON backup')+'</button>'+
      '<div class="data-share-options"><button class="btn" data-data="txt-match">'+icon('download')+tr('导出整场 · TXT','Export match · TXT')+'</button>'+
      (set?'<button class="btn" data-data="txt-set">'+icon('download')+tr('导出本局 · TXT','Export this set · TXT')+'</button>':'')+'</div>'+
      '<button class="btn" data-data="paste">'+icon('upload')+tr('粘贴比赛码','Paste match code')+'</button>'+
      '<div class="data-share-options"><button class="btn" data-data="share-match">'+tr('分享整场比赛码','Share match code')+'</button>'+
      (set?'<button class="btn" data-data="share-set">'+tr('分享本局比赛码','Share this set’s code')+'</button>':'')+'</div>';
    const options=[
      '<button class="btn" data-data="merge">'+icon('archive')+tr("按局汇总整场比赛", "Merge sets into a match")+'</button>',
      '<button class="btn" data-data="backup">'+icon('download')+tr("导出比赛备份 · JSON", "Export match backup · JSON")+'</button>',
      activeSet() && '<button class="btn" data-data="export-set">'+icon('download')+tr("导出本局 · JSON", "Export this set · JSON")+'</button>',
      activeSet() && '<button class="btn" data-data="set-csv">'+icon('download')+tr("导出本局技术统计 · CSV", "Export this set’s stats · CSV")+'</button>',
      '<button class="btn" data-data="csv">'+icon('download')+tr("导出球员统计 · CSV", "Export player stats · CSV")+'</button>',
      !standalone && window.RDInstall && '<button class="btn" type="button" data-data="install">'+icon('download')+esc(window.RDInstall.label())+'</button>',
      !standalone && '<a class="btn" href="downloads/'+tr('RallyDesk.html', 'RallyDesk-EN.html')+'" download>'+tr("下载离线单文件", "Download offline edition")+'</a>',
      !standalone && '<a class="btn" href="downloads/RallyDesk-LAN.zip" download>'+tr("下载局域网多人版", "Download LAN edition")+'</a>',
      '<button class="btn" data-data="fresh">'+tr('新建比赛','New match')+'</button>'
    ].filter(Boolean).join('');
    const d=dialog(tr("数据管理", "Match data"),'<p>'+text+'</p><div class="dialog-options">'+transferOptions+options+
      '</div><input type="file" hidden>');
    const fileError=document.createElement('p');
    fileError.setAttribute('role','alert');
    fileError.hidden=true;
    d.querySelector('[data-data="import"]').after(fileError);
    const file=d.querySelector('input');
    d.addEventListener('click',e=>{const action=e.target.closest('[data-data]')?.dataset.data;if(!action)return;
      if(action==='import'){fileError.hidden=true;file.click();return}
      d.close();
      if(action==='paste')RDTransfer.openPaste({onImport:confirmImport,submitLabel:tr('预览比赛','Preview match')});
      if(action==='share-match')RDTransfer.openShare(state,{title:tr('分享整场比赛码','Share match code')});
      if(action==='share-set'&&set)RDTransfer.openShare(setBackup(set),{title:tr('分享本局比赛码','Share this set’s code')});
      if(action==='install')window.RDInstall.open();
      if(action==='export-set'||action==='txt-set')exportSet(action==='txt-set'?'txt':'json');
      if(action==='txt-match'){
        const count=state.sets.length;
        download(RDTransfer.backupBlob(state,'txt'),tr('RallyDesk-整场-'+count+'局.txt','RallyDesk-match-'+count+(count===1?'-set.txt':'-sets.txt')));
      }
      if(action==='set-csv')exportSetCsv();
      if(action==='merge')openMerge();
      if(action==='fresh')newMatch();
      if(action==='backup')download(RDTransfer.backupBlob(state,'json'),tr("RallyDesk-比赛备份.json", "RallyDesk-match-backup.json"));
      if(action==='csv')csv();
    });
    file.onchange=async()=>{
      const chosen=file.files[0];
      if(!chosen)return;
      file.value='';
      const importButton=d.querySelector('[data-data="import"]');
      importButton.disabled=true;
      try{
        const imported=await RDTransfer.readBackupFile(chosen);
        if(d.open){d.close();confirmImport(imported)}
      }catch(e){fileError.textContent=e.message;fileError.hidden=false}
      finally{importButton.disabled=false}
    };
  }
  function finish(){
    const id=setId,base=rev;confirmAction(tr("结束本局", "Finish set"),tr("确认本局比分并收起最后一个空白分。之后仍可从逐分导航回看和修正。", "Confirm the set score and remove the trailing empty point. You can still review and edit rallies in Point history."),tr("确认结束", "Finish set"),()=>enqueue(async()=>{
      const next=clone(state),s=next.sets.find(t=>t.id===id);VB.finish(next,s);await replace(next,base);selectSet(id);toast(tr("本局已结束。", "Set finished."));
    }));
  }
  function reopenSet(){
    if(pending||!activeSet()||!closed(activeSet()))return;
    const id=setId,base=rev;
    enqueue(async()=>{
      const next=clone(state),set=next.sets.find(s=>s.id===id);
      VB.reopen(next,set);
      await saveMatchChange(next,base);
      selectSet(id);
      toast(tr('已继续本局。','Set resumed.'));
    });
  }
  document.addEventListener('contextmenu',e=>{
    const cell=e.target.closest('#entry button.matrix-count');
    if(!state||!cell||e.button!==2)return;
    e.preventDefault();
    adjust(cell.dataset.player,cell.dataset.key,-1);
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!state||!b||b.closest('dialog'))return;
    if(b.hasAttribute('data-player-chart')) {
      const set=activeSet();
      if(!set)return;
      const match=state.game?.crossTeamLinks?.length && state.game.setIds.includes(set.id) ? VolleyGame.summary(state) : null;
      const matchIndex=state.game?.setIds?.indexOf(set.id) ?? -1;
      const report=match?.sets.find(row=>row.id===set.id) || {...VB.totals(state,set),rosters:VB.playedRosters(set),
        number:(matchIndex>=0 ? matchIndex : state.sets.indexOf(set))+1,score:VB.score(state,set)};
      if(match) report.crossTeamPlayers=window.VBPlayerChart.linksForSet(match,set.id);
      window.VBPlayerChart.open(report,b.dataset.playerChart,b,'set');
      return;
    }
    if(b.dataset.point){pointId=b.dataset.point;undos=[];correcting=false;renderDesk();return}
    if(b.dataset.subOut){substitute(b.dataset.subOut);return}
    if(b.dataset.player){adjust(b.dataset.player,b.dataset.key,correcting?-1:1);return}
    switch(b.dataset.do){
      case 'undo':undoLast();break;
      case 'correct':correcting=!correcting;renderDesk();break;
      case 'desk':window.scrollTo({top:0,behavior:'smooth'});break;
      case 'teams':case 'newset':manage(b.dataset.do);break;
      case 'newmatch':newMatch();break;
      case 'winner':assign();break;
      case 'data':dataMenu();break;
      case 'game-report':showGameReport();break;
      case 'finish':finish();break;
      case 'reopen':reopenSet();break;
      case 'next':advance();break;
    }
  });
  document.addEventListener('change',e=>{if(e.target.id==='set-picker'){selectSet(e.target.value);correcting=false;renderDesk()}});
  document.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.repeat&&!e.isComposing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!document.querySelector('dialog[open]')&&!['INPUT','TEXTAREA','SELECT','SUMMARY','A'].includes(e.target.tagName)){
      if(e.target.closest('button:not(.matrix-count):not([data-do="next"])'))return;
      e.preventDefault();advance();
    }
  });
  window.addEventListener('storage',e=>{if(!room&&e.key==='volley-desk.record.v1'&&e.newValue){
    try{adopt({state:VB.parse(e.newValue),rev:rev+1});undos=[];renderDesk()}catch{toast(tr("另一标签页的存档无法读取。", "Could not read the match saved in another tab."))}
  }});
  async function boot(){
    $("#brand-icon").innerHTML=icon("ball");document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
    if(room){
      try{
        let snap=await request();if(!snap.state){try{snap=await request({op:'replace',rev:snap.rev,state:VB.demo()})}catch{snap=await request()}}
        if(!snap.state)throw new Error(tr("主机还没有比赛资料。", "The host has no match data yet."));state=VB.parse(JSON.stringify(snap.state));rev=snap.rev;
      }catch(e){networkDown=true;roomUnavailable();toast(e.message);return}
    }else{
      try{state=VB.load()}catch(e){persistenceError=e.message;toast(tr("无法读取本地存档，可在数据管理中导入备份。", "Could not read the local match. You can import a backup from Match data."))}
      if(!state){state=VB.demo();if(!persistenceError)persist()}
    }
    selectSet(state.sets.at(-1)?.id);renderDesk();
    if(room){setInterval(async()=>{
      if(pending||busyDialog||document.querySelector('dialog[open]'))return;
      busyDialog=true;
      try{const snap=await request();if(!pending&&!document.querySelector('dialog[open]')&&snap.rev>rev){adopt(snap);renderDesk()}}
      catch{networkDown=true}finally{busyDialog=false;saved()}
    },900)}
  }
  function roomUnavailable() {
    saved();
    $("#scoreboard").textContent=tr("联机房间暂时无法打开，请检查主机和房间链接后刷新。", "Cannot open this room. Check the host and room link, then refresh.");
  }
  window.addEventListener('rallydesk-language', () => {
    $("#toast").classList.remove("on");
    if (state) renderDesk();
    else if (room && networkDown) roomUnavailable();
    else saved();
  });
  boot();
})();
