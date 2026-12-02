(() => {
  'use strict';

  const t = (zh, en) => window.RDI18n.text(zh, en);
  const roleNames = {
    S: ['二传', 'Setter'], OH: ['主攻', 'Outside hitter'], OPP: ['接应', 'Opposite'],
    MB: ['副攻', 'Middle blocker'], L: ['自由人', 'Libero'], DS: ['防守专员', 'Defensive specialist']
  };
  const styles = `
    .vs-dialog { color:#192c27; border:1px solid #d6dfd6; border-radius:14px; padding:0; width:min(760px,calc(100vw - 24px)); max-height:min(88dvh,850px); background:white; box-shadow:0 20px 90px #17362b38; overflow:auto; }
    .vs-dialog::backdrop { background:#0d292359; }
    .vs-dialog.vs-small { width:min(490px,calc(100vw - 24px)); }
    .vs-shell { display:flex; flex-direction:column; max-height:min(87dvh,845px); }
    .vs-top,.vs-bottom,.vs-small-row { display:flex; align-items:center; gap:12px; }
    .vs-top { padding:18px 21px; justify-content:space-between; border-bottom:1px solid #dce3db; }
    .vs-top h2 { margin:0; font-size:21px; line-height:1.4; letter-spacing:-.04em; }
    .vs-close,.vs-remove { display:grid; place-items:center; background:transparent; color:#69786e; border:1px solid transparent; border-radius:7px; width:34px; min-height:34px; font:normal 23px/1 Arial,sans-serif; cursor:pointer; }
    .vs-close:hover,.vs-remove:hover { color:#933f2b; background:#f8eee8; }
    .vs-body { min-height:0; overflow:auto; overscroll-behavior:contain; padding:20px 21px; }
    .vs-bottom { border-top:1px solid #dce3db; padding:13px 21px; flex-wrap:wrap; justify-content:flex-end; }
    .vs-button { border:1px solid #cfdad1; background:white; border-radius:7px; padding:8px 13px; color:#30453a; font-family:inherit; font-size:14px; line-height:1.5; font-weight:600; cursor:pointer; }
    .vs-button:hover,.vs-nav-item:hover { background:#eff4ef; }
    .vs-button.vs-primary { color:#fff; background:#126751; border-color:#126751; }
    .vs-button.vs-primary:hover { background:#0d5341; }
    .vs-button.vs-quiet { border:0; color:#14664f; background:transparent; padding:6px 2px; }
    .vs-button.vs-quiet:hover { text-decoration:underline; }
    .vs-button.vs-left { margin-right:auto; }
    .vs-columns { padding:0; display:grid; grid-template-columns:minmax(130px, 27%) minmax(0,1fr); }
    .vs-nav { background:#f5f7f3; border-right:1px solid #dce3db; padding:15px 10px; min-width:0; }
    .vs-nav-item { display:flex; align-items:center; justify-content:space-between; gap:6px; text-align:left; border:1px solid transparent; border-radius:6px; padding:10px 11px; width:100%; color:#394d41; background:transparent; font-size:14px; cursor:pointer; }
    .vs-nav-item span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .vs-nav-item small { font:600 12px/1.4 Consolas,monospace; color:#607668; }
    .vs-nav-item[aria-current=true] { background:#e0eee2; color:#0d5944; font-weight:700; }
    .vs-nav .vs-button { margin:9px 0 0 2px; }
    .vs-edit { padding:18px 20px; min-width:0; }
    .vs-field { display:grid; gap:6px; font-size:14px; font-weight:650; color:#334b3c; }
    .vs-input,.vs-select,.vs-paste { box-sizing:border-box; width:100%; min-width:0; padding:8px 10px; border:1px solid #cbd6cc; border-radius:6px; background-color:white; color:#22372a; font:inherit; font-size:15px; line-height:1.4; font-weight:400; }
    .vs-select { appearance:none; padding-right:26px; background-image:linear-gradient(45deg, transparent 50%, #718577 50%),linear-gradient(135deg,#718577 50%,transparent 50%); background-size:5px 5px; background-repeat:no-repeat; background-position:calc(100% - 14px) 50%,calc(100% - 9px) 50%; }
    .vs-players-title { display:flex; align-items:center; justify-content:space-between; margin-top:17px; gap:10px; }
    .vs-players-title h3 { margin:0; font-size:16px; }
    .vs-p-row { display:grid; grid-template-columns:minmax(0,1.2fr) minmax(114px,1fr) 32px; gap:7px; align-items:center; margin-top:7px; }
    .vs-p-label { font-size:13px; color:#66796b; }
    .vs-edit > .vs-quiet { margin-top:7px; }
    .vs-edit > .vs-quiet + .vs-button { margin-left:12px; padding:5px 9px; }
    .vs-note { font-size:13px; line-height:1.6; color:#617368; margin:5px 0 0; }
    .vs-bulk { padding:12px; margin-top:8px; border:1px solid #d5e2d7; background:#f5f8f3; border-radius:8px; }
    .vs-paste { resize:vertical; min-height:82px; }
    .vs-bulk .vs-button { margin-top:8px; }
    .vs-alert { color:#953e21; background:#fff3e9; padding:8px 12px; margin:0; font-size:14px; line-height:1.5; }
    .vs-field + .vs-field { margin-top:16px; }
    .vs-select-label { display:flex; gap:7px; align-items:center; }
    .vs-swatch { width:10px; height:10px; border-radius:3px; background:#337c60; }
    .vs-swatch.vs-away { background:#c67f4d; }
    .vs-matchup,.vs-lineups { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
    .vs-matchup .vs-field,.vs-lineups .vs-field { margin:0; }
    .vs-rotation-mode { display:flex; align-items:center; gap:7px; margin:16px 0 6px; font-size:14px; font-weight:650; }
    .vs-rotation-mode input { accent-color:#126751; }
    .vs-lineups { margin:14px 0; }
    .vs-lineup { min-width:0; margin:0; padding:10px; border:1px solid #d1dfd2; border-radius:8px; }
    .vs-lineup legend { padding:0 5px; overflow-wrap:anywhere; color:#175d47; font-weight:650; }
    .vs-lineup:last-child legend { color:#95502a; }
    .vs-lineup .vs-field { grid-template-columns:2.4em minmax(0,1fr); align-items:center; gap:5px; margin:4px 0; }
    .vs-lineup .vs-select { padding-top:5px; padding-bottom:5px; }
    .vs-lineup .vs-libero { padding-top:8px; margin-top:8px; border-top:1px solid #dce3db; }
    .vs-sub-summary { margin:0 0 14px; color:#365341; overflow-wrap:anywhere; }
    @media(max-width:440px){ .vs-lineups { grid-template-columns:1fr; } }
    @media(max-width:550px){
      .vs-columns { display:block; }
      .vs-nav { display:flex; overflow-x:auto; align-items:center; gap:3px; border:0; border-bottom:1px solid #dce3db; padding:8px 12px; }
      .vs-nav-item { width:auto; flex:none; max-width:160px; padding:7px 8px; }
      .vs-nav .vs-button { flex:none; margin:0 4px; }
      .vs-edit,.vs-body:not(.vs-columns) { padding:15px; }
      .vs-top { padding:14px 15px; }
      .vs-bottom { padding:10px 15px; gap:8px; }
      .vs-p-row { gap:5px; grid-template-columns:minmax(0,1fr) minmax(101px,1fr) 28px; }
    }
  `;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(text, handler, className = 'vs-button') {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  }

  function modal(title, small) {
    if (!document.getElementById('vs-modal-styles')) {
      const css = el('style', '', styles);
      css.id = 'vs-modal-styles';
      document.head.append(css);
    }
    const dlg = el('dialog', small ? 'vs-dialog vs-small' : 'vs-dialog');
    dlg.setAttribute('aria-label', title);
    const shell = el('div', 'vs-shell');
    const header = el('div', 'vs-top');
    const close = () => { dlg.close(); dlg.remove(); };
    const x = button('×', close, 'vs-close');
    x.setAttribute('aria-label',t('关闭', 'Close'));
    header.append(el('h2', '', title), x);
    const body = el('div', 'vs-body');
    const alert = el('p', 'vs-alert');
    alert.setAttribute('role','alert');
    alert.hidden = true;
    const footer = el('div', 'vs-bottom');
    shell.append(header, body, alert, footer);
    dlg.append(shell);
    document.body.append(dlg);
    dlg.addEventListener('close', () => dlg.remove());
    dlg.addEventListener('keydown', event => event.stopPropagation());
    dlg.addEventListener('input', () => { alert.hidden = true; });
    dlg.showModal();
    return { body, footer, close, showError(message) { alert.textContent = message; alert.hidden = !message; } };
  }

  function emptyTeam() {
    return { name:'', players:[{code:'', pos:'S'}] };
  }

  function pastedPlayers(team) {
    const lines = (team.bulkText || '').split(/\r\n?|\n/).map(line=>line.trim()).filter(Boolean);
    const additions = [];
    const used = new Set(team.players.map(p => p.code.trim().toLowerCase()));
    for (const [i, line] of lines.entries()) {
      const match = /^(.+?)[\s,，;；]+([a-z]+)$/i.exec(line);
      const code = match?.[1].trim();
      const pos = match?.[2].toUpperCase();
      if (!code || !VB.positions.includes(pos)) throw new Error(t(
        '第 ' + (i+1) + ' 行格式有误。位置可填 ' + VB.positions.join('、') + '。',
        'Invalid entry on line ' + (i+1) + '. Use one of these positions: ' + VB.positions.join(', ') + '.'
      ));
      if (used.has(code.toLowerCase())) throw new Error(t('名单中已有代号“' + code + '”。', 'Player code “' + code + '” is already on this roster.'));
      used.add(code.toLowerCase());
      additions.push({code,pos});
    }
    return additions;
  }

  function openTeams(state, onSave, returnToSet) {
    const view = modal(t('球队管理', 'Team management'), false);
    view.body.classList.add('vs-columns');
    const nav = el('div', 'vs-nav');
    nav.setAttribute('role','group');
    nav.setAttribute('aria-label',t('球队列表', 'Team list'));
    const edit = el('div', 'vs-edit');
    view.body.append(nav, edit);
    const drafts = state.teams.map(team => ({
      id: team.id, name: team.name, players: team.players.map(p => ({...p}))
    }));
    if (!drafts.length) drafts.push(emptyTeam());
    let active = 0;

    function paintNav() {
      nav.replaceChildren();
      drafts.forEach((team, i) => {
        const tab = button('', () => { active = i; render(); }, 'vs-nav-item');
        tab.setAttribute('aria-current', String(i === active));
        tab.append(el('span','',team.name || t('未命名球队', 'Unnamed team')), el('small','',team.players.filter(p=>p.code.trim()).length));
        nav.append(tab);
      });
      nav.append(button(t('＋ 添加球队', '+ Add team'), () => {
        drafts.push(emptyTeam()); active = drafts.length-1; render(); edit.querySelector('input').focus();
      }, 'vs-button vs-quiet'));
    }

    function render() {
      view.showError('');
      paintNav();
      edit.replaceChildren();
      const team = drafts[active];
      const field = el('label', 'vs-field', t('球队名称', 'Team name'));
      const name = el('input', 'vs-input');
      name.value = team.name;
      name.placeholder = t('输入球队名称', 'Enter a team name');
      name.addEventListener('input', () => { team.name = name.value; paintNav(); });
      field.append(name);
      edit.append(field);

      const top = el('div','vs-players-title');
      const bulkPanel = el('div','vs-bulk');
      bulkPanel.hidden = !team.bulkOpen;
      const bulkToggle = button(t('批量粘贴', 'Paste roster'), () => {
        bulkPanel.hidden = !bulkPanel.hidden;
        team.bulkOpen = !bulkPanel.hidden;
        bulkToggle.setAttribute('aria-expanded',String(!bulkPanel.hidden));
        if (!bulkPanel.hidden) bulkInput.focus();
      }, 'vs-button vs-quiet');
      bulkToggle.setAttribute('aria-expanded',String(!bulkPanel.hidden));
      top.append(el('h3','',t('球员名单', 'Roster')), bulkToggle);
      const bulkField = el('label', 'vs-field', t('每行一名球员，代号和位置用空格、逗号或制表符分隔', 'Enter one player per line. Separate the player code and position with a space, comma or tab.'));
      const bulkInput = el('textarea','vs-paste');
      bulkInput.placeholder = '07 S\n11 OH\n15 MB';
      bulkInput.spellcheck = false;
      bulkInput.value = team.bulkText || '';
      bulkInput.addEventListener('input', () => { team.bulkText = bulkInput.value; });
      bulkField.append(bulkInput);
      bulkPanel.append(bulkField, button(t('加入名单', 'Add to roster'), () => {
        try {
          const additions = pastedPlayers(team);
          if (!additions.length) return view.showError(t('请先粘贴球员代号和位置。', 'Paste player codes and positions first.'));
          team.players = team.players.filter(p=>p.id || p.code.trim()).concat(additions);
          team.bulkText = ''; team.bulkOpen = false;
          render();
        } catch (error) {
          view.showError(error.message);
        }
      }));
      edit.append(top, bulkPanel);
      const columns = el('div','vs-p-row vs-p-label');
      columns.append(el('span','',t('球员代号', 'Player code')),el('span','',t('位置', 'Position')));
      edit.append(columns);
      team.players.forEach((player, i) => {
        const row = el('div', 'vs-p-row');
        const code = el('input','vs-input');
        code.setAttribute('aria-label',t('第 ' + (i+1) + ' 名球员代号', 'Player ' + (i+1) + ' code'));
        code.placeholder = t('如 07 或阿泽', 'e.g. 07 or Alex'); code.value = player.code;
        code.addEventListener('input', () => { player.code = code.value; paintNav(); });
        const pos = el('select', 'vs-select');
        pos.setAttribute('aria-label',t('第 ' + (i+1) + ' 名球员位置', 'Player ' + (i+1) + ' position'));
        VB.positions.forEach(value => pos.add(new Option(value + ' · ' + t(...roleNames[value]),value)));
        pos.value = player.pos;
        pos.addEventListener('change', () => { player.pos = pos.value; });
        const remove = button('×', () => { team.players.splice(i,1); render(); }, 'vs-remove');
        remove.setAttribute('aria-label',t('移除第 ' + (i+1) + ' 名球员', 'Remove player ' + (i+1)));
        row.append(code, pos, remove); edit.append(row);
      });
      edit.append(button(t('＋ 添加球员', '+ Add player'), () => {
        team.players.push({code:'',pos:'OH'}); render(); edit.querySelectorAll('.vs-p-row input')[team.players.length-1].focus();
      }, 'vs-button vs-quiet'));
      if (!team.id && drafts.length > 1) {
        edit.append(button(t('移除此新球队', 'Remove this team'), () => {
          drafts.splice(active,1); active = Math.min(active, drafts.length-1); render();
        }, 'vs-button'));
      }
      if (state.sets.length) edit.append(el('p','vs-note',t('名单修改从新建的局生效。', 'Roster changes apply to new sets.')));
    }

    function save() {
      // Rebuild against a draft so invalid or partially edited rosters never reach the live state.
      const transaction = {...state, teams:[]};
      for (const [i, team] of drafts.entries()) {
        try {
          const players = team.players.filter(p => p.id || p.code.trim()).concat(pastedPlayers(team));
          if (team.id) {
            const original = state.teams.find(t=>t.id===team.id);
            transaction.teams.push({...original,players:original.players.map(p=>({...p}))});
            VB.updateTeam(transaction,team.id,team.name,players);
          } else {
            VB.addTeam(transaction,team.name,players);
          }
        } catch (error) {
          active = i; render(); view.showError(error.message); return;
        }
      }
      state.teams = transaction.teams;
      view.close();
      onSave({type:'teams'});
      if (returnToSet) returnToSet();
    }
    view.footer.append(button(t('取消', 'Cancel'),view.close), button(t('保存名单', 'Save rosters'),save,'vs-button vs-primary'));
    render();
  }

  const zones = ['I','II','III','IV','V','VI'];
  const playerName = p => p.code + ' · ' + p.pos;

  function startingSide(team, saved) {
    const ids = new Set(team.players.map(p => p.id));
    const previousLibero = ids.has(saved?.libero) ? saved.libero : null;
    const positions = zones.map((_, i) => ids.has(saved?.positions?.[i]) ? saved.positions[i] : null);
    const regulars = team.players.filter(p => p.pos !== 'L');
    const candidates = [...regulars, ...team.players.filter(p => p.pos === 'L')]
      .map(p => p.id).filter(id => id !== previousLibero && !positions.includes(id));
    for (let i = 0; i < positions.length; i++) {
      if (!positions[i]) positions[i] = candidates.shift() || previousLibero;
    }
    const libero = saved ? previousLibero :
      team.players.find(p => p.pos === 'L' && !positions.includes(p.id))?.id;
    return {positions, libero:positions.includes(libero) ? null : libero || null};
  }

  function lineupCard(team, side) {
    const card = el('fieldset','vs-lineup');
    card.append(el('legend','',team.name));
    const selects = [];
    function field(label, description, name, isLibero) {
      const wrap = el('label','vs-field' + (isLibero ? ' vs-libero' : ''),label);
      const select = el('select','vs-select');
      select.name = name;
      select.setAttribute('aria-label',team.name + ' · ' + description);
      wrap.append(select);
      card.append(wrap);
      return select;
    }
    zones.forEach((zone, i) => {
      const select = field(zone, t(zone + ' 号位', 'Position ' + zone), 'zone-' + (i + 1));
      select.addEventListener('change', () => {
        const oldIndex = side.positions.indexOf(select.value);
        if (oldIndex >= 0) side.positions[oldIndex] = side.positions[i];
        side.positions[i] = select.value;
        refresh();
      });
      selects.push(select);
    });
    const libero = field('L',t('自由人','Libero'),'libero',true);
    libero.addEventListener('change', () => { side.libero = libero.value || null; refresh(); });
    function refresh() {
      selects.forEach((select, i) => {
        select.replaceChildren();
        team.players.filter(p => p.id !== side.libero).forEach(p => select.add(new Option(playerName(p), p.id)));
        select.value = side.positions[i];
      });
      libero.replaceChildren(new Option(t('无自由人','No libero'),''));
      team.players.filter(p => !side.positions.includes(p.id)).forEach(p => libero.add(new Option(playerName(p),p.id)));
      libero.value = side.libero || '';
    }
    refresh();
    return card;
  }

  function openSet(state,onSave, previous=[], firstInNewMatch=false, saved={}) {
    const view = modal(firstInNewMatch ? t('新比赛 · 第 1 局', 'New match · Set 1') : t('新建局', 'New set'));
    const choices = [];
    const drafts = saved.drafts || new Map();
    let firstServe = saved.firstServe || '';
    let useRotation = saved.useRotation ?? true;
    const ready = state.teams.length >= 2;
    function openRoster() {
      const current = choices.map(s=>s.value);
      view.close();
      openTeams(state,onSave,()=>openSet(state,onSave,current,firstInNewMatch,{drafts,firstServe,useRotation}));
    }
    if (ready) {
      const matchup = el('div','vs-matchup');
      const lineup = el('div');
      view.body.append(matchup,lineup);
      for (let i=0; i<2; i++) {
        const field = el('label','vs-field');
        const title = el('span','vs-select-label',i ? t('B 方球队', 'Team B') : t('A 方球队', 'Team A'));
        title.prepend(el('span',i ? 'vs-swatch vs-away' : 'vs-swatch'));
        const select = el('select','vs-select');
        for (const team of state.teams) select.add(new Option(team.name, team.id));
        select.value = state.teams.some(t=>t.id===previous[i]) ? previous[i] : state.teams[i].id;
        const note = el('span','vs-note');
        const update = () => {
          const count = state.teams.find(team=>team.id===select.value).players.length;
          note.textContent = t('本局名单 · ' + count + ' 名球员', count + (count === 1 ? ' player' : ' players') + ' on this roster');
        };
        update();
        select.addEventListener('change', () => { update(); drawLineup(); });
        field.append(title,select,note); matchup.append(field); choices.push(select);
      }
      const teams = () => choices.map(choice => state.teams.find(team => team.id === choice.value));
      const canRotate = pair => pair[0].id !== pair[1].id && pair.every(team => team.players.length >= 6);
      function drawLineup() {
        lineup.replaceChildren();
        const pair = teams();
        if (pair[0].id === pair[1].id) {
          lineup.append(el('p','vs-note',t('请选择两支不同的队伍。','Select two different teams.')));
          return;
        }
        if (!canRotate(pair)) {
          lineup.append(el('p','vs-note',t('有球队不足六人，本局使用手动发球记录。双方名单各有六人后即可设置轮次。','This set uses manual serve entry because a team has fewer than six players. Add players to set a six-player rotation.')));
          return;
        }
        const label = el('label','vs-rotation-mode');
        const check = el('input');
        check.type = 'checkbox'; check.checked = useRotation;
        check.addEventListener('change', () => { useRotation = check.checked; drawLineup(); lineup.querySelector('input')?.focus(); });
        label.append(check, t('启用六人轮转和自动发球','Use six-player rotations and automatic serves'));
        lineup.append(label);
        if (!useRotation) return;
        lineup.append(el('p','vs-note',t('按 I–VI 号位选择首发。选中另一号位的队员会交换两人的位置。自由人可在开球前用「换人」上场。','Select the starters in positions I–VI. Choosing another starter swaps their positions. Use Substitute before a serve to bring on the libero.')));
        const cards = el('div','vs-lineups');
        for (const team of pair) {
          const priorSet = [...state.sets].reverse().find(set => set.rotation && set.teamIds.includes(team.id));
          const last = priorSet?.rotation.sides[priorSet.teamIds.indexOf(team.id)];
          const side = startingSide(team, drafts.get(team.id) || last);
          drafts.set(team.id, side);
          cards.append(lineupCard(team, side));
        }
        const serve = el('select','vs-select');
        serve.name = 'first-serve';
        pair.forEach(team => serve.add(new Option(team.name, team.id)));
        if (!pair.some(team => team.id === firstServe)) firstServe = pair[0].id;
        serve.value = firstServe;
        serve.addEventListener('change', () => { firstServe = serve.value; });
        const field = el('label','vs-field',t('先发球队 · I 号位发球','First serving team · position I serves'));
        field.append(serve);
        lineup.append(cards,field);
      }
      drawLineup();
      view.footer.append(button(t('管理球队', 'Manage teams'),openRoster,'vs-button vs-quiet vs-left'),button(t('取消', 'Cancel'),view.close),button(firstInNewMatch ? t('下一步', 'Next') : t('开始本局', 'Start set'),()=>{
        let set;
        try {
          const draft = {...state,sets:[...state.sets]};
          if (state.game) draft.game = {...state.game,setIds:[...state.game.setIds]};
          const pair = teams();
          set = VB.addSet(draft, pair[0].id, pair[1].id);
          if (useRotation && canRotate(pair)) {
            Rotation.configure(set,{firstServe,sides:pair.map(team => drafts.get(team.id))});
          }
          state.sets = draft.sets;
          if (draft.game) state.game = draft.game;
        }
        catch (error) { view.showError(error.message); return; }
        view.close(); onSave({type:'set',setId:set.id});
      },'vs-button vs-primary'));
    } else {
      view.body.append(el('p','',t('开始一局需要两支球队。请先添加球队和球员名单。', 'Add two teams and their rosters to start a set.')));
      view.footer.append(button(t('取消', 'Cancel'),view.close),button(t('设置球队', 'Set up teams'),openRoster,'vs-button vs-primary'));
    }
  }

  function openSubstitution({state,set,point,playerId,onSave}) {
    const index = set.points.findIndex(p => p.id === point.id);
    const team = set.rosters.find(team => team.players.some(p => p.id === playerId));
    if (!team || index < 0 || !set.rotation) return;
    const options = Rotation.eligible(state,set,index,playerId);
    const outgoing = team.players.find(p => p.id === playerId);
    const view = modal(t('换人','Substitute'),true);
    view.body.append(el('p','vs-sub-summary',t('第 ' + (index + 1) + ' 分 · ', 'Rally ' + (index + 1) + ' · ') +
      team.name + ' · ' + t('换下 ','Out: ') + playerName(outgoing)));
    const cancel = button(t('取消','Cancel'),view.close);
    view.footer.append(cancel);
    if (!options.length) {
      view.body.append(el('p','vs-note',t('当前没有可换入的队员。请在新一分开始、录入技术动作前换人。','No player is available for this substitution. Make changes at the start of a rally, before entering statistics.')));
      return;
    }
    const side = set.rotation.sides[set.rosters.indexOf(team)];
    const field = el('label','vs-field',t('换上队员','Player coming on'));
    const select = el('select','vs-select');
    for (const p of team.players.filter(p => options.includes(p.id))) {
      const label = p.id === side.libero ? p.code + ' · ' + t('本局自由人','Set libero') : playerName(p);
      select.add(new Option(label,p.id));
    }
    field.append(select); view.body.append(field);
    let saving = false;
    const dialog = view.body.closest('dialog');
    dialog.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
    const confirm = button(t('确认换人','Confirm substitution'),async () => {
      if (saving) return;
      saving = true;
      const controls = dialog.querySelectorAll('button,select');
      controls.forEach(control => { control.disabled = true; });
      try { await onSave(select.value); view.close(); }
      catch (error) {
        saving = false;
        controls.forEach(control => { control.disabled = false; });
        view.showError(error.message || t('换人未能保存，请重试。','Could not save this substitution. Try again.'));
      }
    },'vs-button vs-primary');
    view.footer.append(confirm);
    select.focus();
  }

  window.VolleySetup = {openTeams,openSet,openSubstitution,modal,button};
})();
