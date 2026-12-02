(() => {
  'use strict';

  const t = (zh, en) => window.RDI18n.text(zh, en);

  const css = document.createElement('style');
  css.textContent = `
    .vb-merge {color:var(--ink,#192c27);width:min(760px,94vw);max-height:92dvh;overflow:auto;margin:auto;padding:0;border:1px solid #cbd6cd;border-radius:12px;background:#fff;box-shadow:0 15px 70px #112d2440;}
    .vb-merge::backdrop {background:#10271f6b;}
    .vb-merge header,.vb-merge footer,.vb-merge .vm-files {padding:16px clamp(14px,3vw,24px);}
    .vb-merge header {display:flex;gap:12px;align-items:center;border-bottom:1px solid #dae3da;}
    .vb-merge h2 {margin:0;font-size:21px;}
    .vb-merge .vm-close {margin-left:auto;font-size:24px;line-height:1;padding:3px 7px;}
    .vb-merge .vm-files {background:#f5f8f4;display:flex;flex-wrap:wrap;gap:8px 15px;align-items:center;border-bottom:1px solid #dae3da;}
    .vb-merge p {margin:0;font-size:14px;line-height:1.6;color:#516257;}
    .vb-merge .vm-list {padding:0 clamp(14px,3vw,24px);}
    .vb-merge .vm-group {padding:13px 0 6px;}
    .vb-merge .vm-file {margin:0 0 5px;font-size:14px;color:#516257;overflow-wrap:anywhere;}
    .vb-merge .vm-row {display:grid;grid-template-columns:20px minmax(0,1fr) auto minmax(96px,auto);align-items:center;gap:10px;padding:9px 0;border-top:1px solid #e5ebe4;}
    .vb-merge .vm-row input[type=checkbox] {width:18px;height:18px;accent-color:#126751;}
    .vb-merge .vm-match {display:block;min-width:0;overflow-wrap:anywhere;font-size:15px;line-height:1.4;cursor:pointer;}
    .vb-merge .vm-match small {display:block;color:#607167;font-size:13px;margin-top:2px;}
    .vb-merge .vm-score {font:650 17px/1.3 var(--mono,monospace);white-space:nowrap;color:#234d3e;}
    .vb-merge .vm-number {display:flex;align-items:center;gap:6px;font-size:13px;color:#536359;}
    .vb-merge .vm-number input {max-width:4.2em;padding:5px 3px 5px 7px;border-radius:5px;border:1px solid #c8d6c9;background:#fff;font:600 15px/1.3 var(--mono,monospace);}
    .vb-merge .vm-number input:disabled {background:#f2f4f1;color:#728075;}
    .vb-merge .vm-issue {font-size:14px;color:#804720;background:#fff5e7;padding:8px 10px;border-radius:5px;}
    .vb-merge .vm-issue:empty {display:none;}
    .vb-merge footer {border-top:1px solid #dae3da;display:grid;gap:11px;}
    .vb-merge .vm-tools,.vb-merge .vm-actions {display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
    .vb-merge .vm-tools {justify-content:space-between;}
    .vb-merge .vm-confirm {border:1px solid #e9d4b3;background:#fff8ec;border-radius:7px;padding:12px;}
    .vb-merge .vm-confirm p {margin-bottom:8px;}
    .vb-merge .vm-alias-body {padding:16px clamp(14px,3vw,24px);}
    .vb-merge .vm-alias-card {border-top:1px solid #dbe3da;padding:12px 0;}
    .vb-merge .vm-alias-card:first-child {border-top:0;}
    .vb-merge .vm-alias-card label,.vb-merge .vm-alias-card small {display:block;overflow-wrap:anywhere;}
    .vb-merge .vm-alias-card label {font-size:16px;font-weight:650;}
    .vb-merge .vm-alias-card small {font-size:13px;color:#53665b;margin:4px 0 8px;line-height:1.5;}
    .vb-merge .vm-alias-card select {width:100%;border:1px solid #c8d6c9;border-radius:6px;background:white;padding:8px;min-height:38px;font:inherit;}
    .vb-merge .vm-output {display:grid;gap:9px;background:#f4f7f3;padding:12px;border-radius:6px;}
    .vb-merge .vm-output:empty {display:none;}
    .vb-merge .vm-output label {display:grid;gap:4px;font-size:14px;overflow-wrap:anywhere;}
    .vb-merge .vm-output input {width:100%;padding:7px 9px;background:#fff;border:1px solid #c8d6c9;border-radius:5px;font:inherit;}
    .vb-merge .vm-alias-foot {display:flex;justify-content:space-between;align-items:center;}
    .vb-merge .vm-cross-option {display:flex;align-items:flex-start;gap:8px;font-size:14px;line-height:1.45;cursor:pointer;}
    .vb-merge .vm-cross-option input {width:16px;height:16px;flex:none;margin:2px 0 0;accent-color:#126751;}
    .vb-merge .vm-cross-option small {display:block;color:#53665b;font-size:13px;}
    .vb-merge .vm-link-list {display:grid;gap:9px;margin:12px 0;}
    .vb-merge .vm-link-row {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;align-items:end;gap:8px;padding:10px;border:1px solid #dbe3da;border-radius:7px;}
    .vb-merge .vm-link-row label {display:grid;gap:5px;min-width:0;font-size:14px;overflow-wrap:anywhere;}
    .vb-merge .vm-link-row select {width:100%;min-width:0;min-height:35px;font:inherit;padding:4px;border:1px solid #c8d6c9;border-radius:5px;background:white;}
    .vb-merge [hidden] {display:none!important;}
    @media(max-width:480px) {
      .vb-merge .vm-row {grid-template-columns:20px minmax(0,1fr) auto;gap:5px 8px;}
      .vb-merge .vm-number {grid-column:2/4;}
      .vb-merge .vm-actions .btn {flex:1;}
      .vb-merge .vm-link-row {grid-template-columns:minmax(0,1fr) auto;}
      .vb-merge .vm-link-row label {grid-column:1;}
      .vb-merge .vm-link-row button {grid-column:2;grid-row:1/3;align-self:center;}
    }
  `;
  document.head.append(css);
  const html = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

  const positionLabel = player => player.positions?.join(' / ') || player.pos || '';

  function matchDialog({entries, sourceRows, choices, plan, action, reviewCross, onIdentityChange, complete}) {
    const modal = document.createElement('dialog');
    modal.className = 'vb-merge vm-alias';
    modal.setAttribute('aria-labelledby','vm-alias-title');
    modal.innerHTML = `<header><h2 id="vm-alias-title"></h2><button class="vm-close" aria-label="${t('返回选局', 'Back to set selection')}">×</button></header>
      <div class="vm-alias-body"><p class="vm-alias-hint"></p><div class="vm-alias-list"></div><div class="vm-output"></div><p class="vm-issue" role="alert"></p></div>
      <footer class="vm-alias-foot"><button class="btn" data-step="back"></button><button class="btn primary" data-step="next"></button></footer>`;
    document.body.append(modal);
    const get = selector => modal.querySelector(selector);
    const back = get('[data-step="back"]');
    const next = get('[data-step="next"]');
    const alert = get('.vm-issue');
    const sourceByNumber = new Map(sourceRows.map(row => [Number(row.number),row]));
    let stage = plan.teamIssues.length ? 'teams' : 'players';
    const issues = () => stage === 'teams' ? plan.teamIssues : plan.playerIssues;
    let outputs = [];
    const outputNames = () => stage === 'teams' ? choices.teamNames : choices.playerCodes;

    function sources(numbers) {
      return (numbers || []).map(number => {
        const row = sourceByNumber.get(Number(number));
        return row ? t(row.sourceName + '（源第 ' + row.sourceNumber + ' 局，合并第 ' + number + ' 局）',
          row.sourceName + ' (source set ' + row.sourceNumber + ', match set ' + number + ')')
          : t('第 ' + number + ' 局', 'Set ' + number);
      }).join(t('、', ', '));
    }

    function blocked() {
      const canReviewPlayers = stage === 'teams' && plan.playerIssues.length > 0;
      return issues().some(issue => !issue.selected) || (!canReviewPlayers && Boolean(plan.errors?.length));
    }

    function draw() {
      const teamStep = stage === 'teams';
      get('h2').textContent = teamStep ? t('对照队名', 'Match team names') : t('对照球员代号', 'Match player codes');
      get('.vm-alias-hint').textContent = teamStep ? t('请将来源队名对应到本场球队。', 'Choose which team each name in the source files refers to.') : t('请为每个代号选择同队球员，或将其保留为独立球员。', 'Match each player code to a teammate on the roster, or keep it as a separate player.');
      const targets = new Map();
      get('.vm-alias-list').innerHTML = issues().map((issue,i) => {
        const options = issue.options.map(opt => {
          const source = sources(opt.value === 'new' ? issue.setNumbers : opt.setNumbers);
          const detail = teamStep ? opt.label : opt.value === 'new'
            ? [opt.label,issue.teamName,issue.label,positionLabel(issue)].filter(Boolean).join(' · ')
            : [issue.teamName,opt.code || opt.label,positionLabel(opt)].filter(Boolean).join(' · ');
          const suggestion = issue.suggested === opt.value ? t('同一标识，待确认', 'Same ID · confirm match') : '';
          const label = [detail,source,suggestion].filter(Boolean).join(' · ');
          if (issue.selected === opt.value) {
            const isNew = opt.value === 'new';
            const key = isNew ? issue.newTarget : opt.value;
            if (key) targets.set(key,{key,label:isNew ? issue.label : opt.label,defaultValue:isNew ? issue.label : (teamStep ? opt.teamName : opt.code)});
          }
          return '<option value="' + html(opt.value) + '" ' + (issue.selected === opt.value ? 'selected' : '') + '>' + html(label) + '</option>';
        }).join('');
        const name = [issue.teamName,issue.label,positionLabel(issue)].filter(Boolean).join(' · ');
        const origin = issue.occurrences.map(record => {
          const who = [record.teamName,record.code,record.pos].filter(Boolean).join(' · ');
          return sources([record.number]) + ' · ' + who;
        }).join(t('、', ', '));
        return `<div class="vm-alias-card"><label for="vm-alias-${i}">${html(name)}</label>
          <small>${html(origin)}</small><select id="vm-alias-${i}" data-alias="${i}">
          <option value="">${teamStep ? t('请选择球队', 'Choose team') : t('请选择对应球员', 'Choose player')}</option>${options}</select></div>`;
      }).join('');
      outputs = Array.from(targets.values());
      const fieldLabel = teamStep ? t('合并后的队名（选填）', 'Team name in merged match (optional)')
        : t('合并后的代号（选填）', 'Player code in merged match (optional)');
      const existingLabel = teamStep ? t('沿用所选记录中的队名', 'Keep the selected team name')
        : t('沿用所选记录中的代号', 'Keep the selected player code');
      get('.vm-output').innerHTML = outputs.map((target,i) =>
        '<label>' + html(target.label) + ' · ' + fieldLabel +
        '<input data-output="' + i + '" placeholder="' + html(target.defaultValue || existingLabel) +
        '" value="' + html(outputNames()[target.key] || '') + '"></label>'
      ).join('');
      const hasTeamBack = !teamStep && plan.teamIssues.length;
      back.textContent = hasTeamBack ? t('返回队名对照', 'Back to team names') : t('返回选局', 'Back to set selection');
      next.disabled = blocked();
      if (plan.errors?.length) alert.textContent = plan.errors.join(' ');
      if (teamStep && (next.disabled || plan.playerIssues.length)) next.textContent = t('确认队名并继续', 'Confirm teams and continue');
      else if (reviewCross || plan.crossTeamNeedsReview) next.textContent = t('继续核对跨队球员', 'Review cross-team players');
      else next.textContent = action === 'download' ? t('确认并下载', 'Confirm and download') : t('确认并继续打开', 'Continue to open match');
    }
    modal.addEventListener('input', event => {
      const input = event.target;
      if (!input.hasAttribute('data-output')) return;
      const key = outputs[Number(input.dataset.output)].key;
      if (input.value.trim()) outputNames()[key] = input.value.trim();
      else delete outputNames()[key];
      try {
        plan = VolleyGame.reconcile(entries,choices);
        alert.textContent = (plan.errors || []).join(' ');
        next.disabled = blocked();
      } catch (error) {
        next.disabled = true;
        alert.textContent = error.message || t('请检查合并后的名称。', 'Check the names in the merged match.');
      }
    });
    modal.addEventListener('change', event => {
      const input = event.target;
      if (!input.hasAttribute('data-alias')) return;
      const index = Number(input.dataset.alias);
      const issue = issues()[index];
      const previous = choices[stage][issue.key];
      if (input.value) choices[stage][issue.key] = input.value;
      else delete choices[stage][issue.key];
      try {
        plan = VolleyGame.reconcile(entries,choices);
        alert.textContent = '';
        if (input.value !== previous) onIdentityChange();
      } catch (error) {
        if (previous) choices[stage][issue.key] = previous;
        else delete choices[stage][issue.key];
        alert.textContent = error.message || t('请核对所选的对应关系。', 'Check the selected matches.');
      }
      draw();
      get('[data-alias="' + index + '"]')?.focus();
    });
    modal.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button === back && stage === 'players' && plan.teamIssues.length) {
        stage = 'teams'; alert.textContent = ''; draw(); return;
      }
      if (button !== next) {modal.close();return;}
      if (stage === 'teams' && plan.playerIssues.length) {
        stage = 'players'; alert.textContent = ''; draw(); get('[data-alias="0"]')?.focus();return;
      }
      try {
        complete();
        modal.close();
      } catch (error) {
        alert.textContent = error.message || t('请核对所选的对应关系。', 'Check the selected matches.');
      }
    });
    modal.addEventListener('close', () => modal.remove(), {once:true});
    draw();
    modal.showModal();
  }

  function crossTeamDialog({rosters, links, onSave, submitLabel, message = ''}) {
    if (document.querySelector('dialog.vm-cross[open]')) return;
    const modal = document.createElement('dialog');
    modal.className = 'vb-merge vm-cross';
    modal.setAttribute('aria-labelledby','vm-cross-title');
    modal.innerHTML = `<header><h2 id="vm-cross-title">${t('跨队球员对照', 'Cross-team player links')}</h2><button class="vm-close" aria-label="${t('关闭', 'Close')}">×</button></header>
      <div class="vm-alias-body"><p>${t('同一人代表过两队时，从每队各选一个代号。个人合计会汇总两队的表现，逐分记录仍归当时的球队。', 'If a player represented both teams, choose their code from each roster. Their combined stats include both teams, and each rally stays with the team they played for.')}</p>
      <p class="vm-issue vm-cross-message" hidden></p><div class="vm-link-list"></div>
      <button class="btn" data-link="add">${t('＋ 添加一组球员', '+ Link a player')}</button>
      <p class="vm-issue" role="alert"></p></div>
      <footer class="vm-alias-foot"><button class="btn" data-link="cancel">${t('取消', 'Cancel')}</button>
      <button class="btn primary" data-link="save"></button></footer>`;
    document.body.append(modal);
    const get = selector => modal.querySelector(selector);
    const list = get('.vm-link-list');
    const add = get('[data-link="add"]');
    const save = get('[data-link="save"]');
    const error = get('[role="alert"]');
    save.textContent = submitLabel;
    if (message) {
      get('.vm-cross-message').textContent = message;
      get('.vm-cross-message').hidden = false;
    }
    const pairs = links.map(({a,b}) => ({a,b}));
    let saving = false;

    function draw() {
      const used = ['a','b'].map(key => new Set(pairs.map(pair=>pair[key]).filter(Boolean)));
      list.innerHTML = pairs.map((pair, index) => {
        const selects = rosters.map((team, side) => {
          const key = side === 0 ? 'a' : 'b';
          const options = team.players.map(player => {
            const selected = player.id === pair[key];
            const disabled = !selected && used[side].has(player.id);
            return `<option value="${html(player.id)}" ${selected ? 'selected' : ''} ${disabled ? 'disabled' : ''}>${html(player.code)} · ${html(positionLabel(player))}</option>`;
          }).join('');
          return `<label>${html(team.name)}<select data-side="${key}">
            <option value="">${t('选择球员', 'Choose player')}</option>${options}</select></label>`;
        }).join('');
        return `<div class="vm-link-row" data-pair="${index}">${selects}<button class="btn" data-link="remove"
          aria-label="${t('移除第 ' + (index+1) + ' 组配对', 'Remove pair ' + (index+1))}">${t('移除', 'Remove')}</button></div>`;
      }).join('');
      add.disabled = pairs.length >= Math.min(rosters[0].players.length, rosters[1].players.length);
      save.disabled = pairs.some(pair=>!pair.a || !pair.b) || used.some(ids=>ids.size !== pairs.length);
    }

    modal.addEventListener('change', event => {
      const select = event.target.closest('select[data-side]');
      if (!select || saving) return;
      const index = Number(select.closest('[data-pair]').dataset.pair);
      const key = select.dataset.side;
      pairs[index][key] = select.value;
      error.textContent = '';
      draw();
      get('[data-pair="' + index + '"] [data-side="' + key + '"]').focus();
    });
    modal.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || saving) return;
      const action = button.dataset.link;
      if (!action || action === 'cancel') {modal.close();return;}
      if (action === 'add') {
        pairs.push({a:'',b:''});
        draw();
        list.lastElementChild.querySelector('select').focus();
      } else if (action === 'remove') {
        pairs.splice(Number(button.closest('[data-pair]').dataset.pair),1);
        error.textContent = '';
        draw();
        add.focus();
      } else if (action === 'save') {
        saving = true;
        save.disabled = true;
        error.textContent = '';
        try {
          await onSave(pairs.map(({a,b})=>({a,b})));
          modal.close();
        } catch (err) {
          saving = false;
          error.textContent = err.message || t('未能保存球员对照，请重试。', 'Could not save player links. Try again.');
          draw();
        }
      }
    });
    modal.addEventListener('cancel',event=>{if (saving) event.preventDefault();});
    modal.addEventListener('close',()=>modal.remove(),{once:true});
    draw();
    modal.showModal();
  }

  function editCrossTeamLinks(summary, links, onSave) {
    crossTeamDialog({rosters:summary.linkRosters, links:links || [], onSave, submitLabel:t('保存对照', 'Save links')});
  }

  function open({currentState, onOpen, room = false} = {}) {
    if (document.querySelector('dialog.vb-merge[open]')) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'vb-merge';
    dialog.setAttribute('aria-labelledby', 'vm-title');
    dialog.innerHTML = `<header><h2 id="vm-title">${t('合并为一场比赛', 'Merge sets into a match')}</h2><button class="vm-close" aria-label="${t('关闭', 'Close')}">×</button></header>
      <div class="vm-files"><button class="btn" data-vm="paste">${t('粘贴比赛码', 'Paste match code')}</button>
        <button class="btn" data-vm="choose">${t('添加 TXT / JSON 备份', 'Add TXT / JSON backups')}</button>
        <button class="btn" data-vm="current">${t('加入当前记录', 'Add current match')}</button><input hidden type="file" multiple><p>${t('每次可粘贴一位记录员的比赛码，也可以添加备份文件。勾选要汇总的局，按实际顺序编号。进行中或平分的局也可加入。', 'Paste one scorekeeper’s match code at a time or add backup files. Select the sets and assign their match order. You can include sets in progress and tied sets.')}</p></div>
      <div class="vm-list"></div>
      <footer><div class="vm-tools"><p class="vm-status" role="status"></p><button class="btn" data-vm="number" hidden>${t('按列表顺序编号', 'Number in listed order')}</button></div>
        <label class="vm-cross-option"><input type="checkbox" data-vm="cross"><span>${t('核对跨队同一球员（双面间谍）', 'Review players who represented both teams')}
        <small>${t('下载或打开前，可将两队代号配为同一人。同号球员默认各自统计。', 'Before downloading or opening, link a player’s codes across teams. Matching codes on opposing rosters stay separate by default.')}</small></span></label>
        <p class="vm-issue" role="alert"></p><div class="vm-actions">
          <button class="btn primary" data-vm="download-txt">${t('下载合并 TXT', 'Download merged TXT')}</button><button class="btn" data-vm="download">${t('下载合并 JSON', 'Download merged JSON')}</button><button class="btn" data-vm="open">${t('打开合并结果', 'Open merged match')}</button>
        </div><div class="vm-confirm" hidden><p>${t('打开后将用合并比赛替换当前记录。需要保留当前比赛时，请先导出备份。', 'Opening the merged match will replace the current match. Export a backup first if you want to keep it.')}</p>
          <div class="vm-actions"><button class="btn" data-vm="cancel">${t('返回', 'Back')}</button><button class="btn primary" data-vm="confirm">${t('确认替换并打开', 'Replace and open match')}</button></div>
        </div></footer>`;
    document.body.append(dialog);
    const get = selector => dialog.querySelector(selector);
    const btn = name => get('[data-vm="' + name + '"]');
    const fileInput = get('input[type=file]');
    const alert = get('footer .vm-issue');
    get('.vm-confirm p').textContent = room ? t('确认后将用合并结果替换整个局域网房间的比赛。其他记录员也会看到新比赛。需要保留当前记录时，请先导出备份。', 'Opening the merged match will replace the shared room for all scorekeepers. Export a backup first if you want to keep the current match.') : t('确认后将用合并结果替换此浏览器的当前比赛。需要保留当前记录时，请先导出备份。', 'Opening the merged match will replace this browser’s current match. Export a backup first if you want to keep it.');
    const status = get('.vm-status');
    let currentAdded = false;
    let pasteCount = 0;
    const groups = [];
    const rows = [];
    let busy = false;
    let pending = null;
    let choiceKey = '';
    const emptyChoices = () => ({teams:{}, players:{}, teamNames:{}, playerCodes:{}});
    let choices = emptyChoices();
    let crossLinks;
    const selected = () => rows.filter(row => row.selected);

    function nextNumber() {
      const used = new Set(selected().map(row => Number(row.number)));
      let n = 1;
      while (used.has(n)) n++;
      return n;
    }

    function resetConfirmation() {
      pending = null;
      get('.vm-confirm').hidden = true;
      get('.vm-actions').hidden = false;
      alert.textContent = '';
    }

    function controls() {
      const picked = selected();
      const positions = picked.map(row => Number(row.number));
      let problem = '';
      if (positions.some(n => !Number.isSafeInteger(n) || n < 1)) problem = t('目标局号须为正整数。', 'Enter a positive whole number for each set.');
      else if (new Set(positions).size !== positions.length) problem = t('目标局号有重复，请为每一局指定不同的编号。', 'Two selected sets have the same number. Give each set a different number.');
      else if (positions.some(n => n > picked.length)) problem = t('目标局号须从第 1 局连续排列至第 ' + picked.length + ' 局。', 'Number the selected sets consecutively from 1 to ' + picked.length + '.');
      status.textContent = busy ? t('正在处理…', 'Processing…') : problem || (groups.length ? t('已选 ' + picked.length + ' 局', picked.length + (picked.length === 1 ? ' set selected' : ' sets selected')) : t('请添加要合并的比赛备份。', 'Add a backup to select sets.'));
      for (const action of ['download-txt','download','open']) btn(action).disabled = busy || !picked.length || !!problem;
      btn('open').hidden = typeof onOpen !== 'function';
      btn('choose').disabled = busy;
      btn('paste').disabled = busy;
      btn('current').hidden = !currentState;
      btn('current').disabled = busy || currentAdded;
      btn('number').hidden = !picked.length;
      btn('number').disabled = busy;
      btn('cross').disabled = busy;
    }

    function renderRows() {
      get('.vm-list').innerHTML = groups.map(group =>
        '<section class="vm-group"><h3 class="vm-file">' + html(group.name) + '</h3>' +
        (group.error ? '<p class="vm-issue">' + html(group.error) + '</p>' : group.rows.map(row => {
          const info = row.info;
          const numId = 'vm-r-' + row.index;
          const stateLabel = (row.closed ? t('已结束', 'Finished') : t('进行中，可按当前进度合并', 'In progress · can be merged as recorded'))
            + (info.score[0] === info.score[1] ? t(' · 平分', ' · Tied') : '');
          const label = t('源第 ' + row.sourceNumber + ' 局', 'Source set ' + row.sourceNumber) + ' · ' + stateLabel + (row.example ? t(' · 示例', ' · Example') : '') + (row.repeat ? t(' · 同一局的另一份备份', ' · Another copy of this set') : '');
          return `<div class="vm-row"><input id="${numId}" type="checkbox" data-row="${row.index}" ${row.selected ? 'checked' : ''} ${info.valid ? '' : 'disabled'}>
            <label class="vm-match" for="${numId}"><strong>${info.teamNames.map(html).join(' · ')}</strong>
            <small>${html(label)}${info.valid ? '' : ' · ' + html(info.reason)}</small></label>
            <span class="vm-score">${info.score.map(html).join(' : ')}</span><label class="vm-number">${t('目标局号', 'Match set no.')}
            <input type="number" min="1" step="1" inputmode="numeric" data-number="${row.index}" value="${html(row.number)}" ${row.selected ? '' : 'disabled'}></label></div>`;
        }).join('')) + '</section>').join('');
      controls();
    }

    function addSource(name, state) {
      const group = {name,rows:[],error:state.sets.length ? '' : t('此备份没有局记录。', 'This backup contains no sets.')};
      for (const [i,set] of state.sets.entries()) {
        const info = VolleyGame.inspect(state,set.id);
        const sameSet = rows.filter(row => row.setId === set.id && row.info.valid);
        const repeat = sameSet.length > 0;
        const auto = info.valid && set.closed && !set.demo && !sameSet.some(row => row.selected);
        const row = {state,setId:set.id,sourceName:name,sourceNumber:i+1,info,closed:set.closed,example:!!set.demo,repeat,index:rows.length,selected:auto,number:auto ? nextNumber() : ''};
        group.rows.push(row);
        rows.push(row);
      }
      groups.push(group);
    }

    fileInput.addEventListener('change', async () => {
      if (busy || !fileInput.files.length) return;
      const files = Array.from(fileInput.files);
      fileInput.value = '';
      busy = true;
      resetConfirmation();
      controls();
      for (const file of files) {
        try {
          addSource(file.name, await RDTransfer.readBackupFile(file));
        } catch (error) {
          groups.push({name:file.name,rows:[],error:error.message || t('读取文件失败。', 'Unable to read this file.')});
        }
      }
      busy = false;
      if (dialog.open) renderRows();
    });

    dialog.addEventListener('input', event => {
      if (busy) return;
      const input = event.target;
      if (input.hasAttribute('data-number')) {
        resetConfirmation();
        rows[Number(input.dataset.number)].number = input.value;
      } else if (input.hasAttribute('data-row')) {
        resetConfirmation();
        const row = rows[Number(input.dataset.row)];
        row.number = input.checked ? nextNumber() : '';
        row.selected = input.checked;
        const numberInput = get('[data-number="' + row.index + '"]');
        numberInput.value = row.number;
        numberInput.disabled = !input.checked;
      } else if (input === btn('cross')) resetConfirmation();
      else return;
      controls();
    });

    function download(state, format) {
      const names = state.sets[0].rosters.map(team => team.name).join('_');
      const filename = names.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').slice(0,75) + '_' + t(state.sets.length + '局_比赛', state.sets.length + (state.sets.length === 1 ? '-set' : '-sets') + '_match') + '.' + format;
      const url = URL.createObjectURL(RDTransfer.backupBlob(state,format));
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      dialog.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url),30000);
      status.textContent = t('已生成 ' + state.sets.length + ' 局的比赛文件。', 'Downloaded a match file with ' + state.sets.length + (state.sets.length === 1 ? ' set.' : ' sets.'));
    }

    dialog.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || busy) return;
      if (button.classList.contains('vm-close')) {dialog.close();return;}
      const isTxtDownload = button.dataset.vm === 'download-txt';
      const action = isTxtDownload ? 'download' : button.dataset.vm;
      if (action === 'choose') {fileInput.click();return;}
      if (action === 'paste') {
        RDTransfer.openPaste({
          submitLabel:t('添加到待合并列表', 'Add to set list'),
          onImport(state) {
            resetConfirmation();
            pasteCount++;
            addSource(t('粘贴的记录 ' + pasteCount, 'Pasted match ' + pasteCount), state);
            renderRows();
          }
        });
        return;
      }
      if (action === 'current' && currentState && !currentAdded) {
        resetConfirmation();
        addSource(t('当前记录', 'Current match'),VB.parse(JSON.stringify(currentState)));
        currentAdded = true;
        renderRows();
        return;
      }
      if (action === 'cancel') {resetConfirmation();controls();return;}
      if (action === 'number') {
        resetConfirmation();
        selected().forEach((row,i) => {row.number = i+1;});
        renderRows();
        return;
      }
      try {
        if (action === 'confirm' && pending) {
          busy = true;
          controls();
          await onOpen(pending);
          dialog.close();
        } else if (action === 'download' || action === 'open') {
          resetConfirmation();
          const sourceRows = selected();
          const key = sourceRows.map(row => row.index + ':' + row.number).join(',');
          if (key !== choiceKey) {choices = emptyChoices(); crossLinks = undefined; choiceKey = key;}
          const entries = sourceRows.map(({state,setId,number}) => ({state,setId,number:Number(number)}));
          const plan = VolleyGame.reconcile(entries, choices);
          const complete = links => {
            const finalChoices = links === undefined ? choices : {...choices, crossTeamLinks:links};
            const result = VolleyGame.merge(entries, finalChoices);
            if (result.game?.warnings?.length) alert.textContent = result.game.warnings.join(' ');
            if (action === 'download') download(result,isTxtDownload ? 'txt' : 'json');
            else {
              pending = result;
              get('.vm-actions').hidden = true;
              get('.vm-confirm').hidden = false;
              btn('cancel').focus();
            }
            crossLinks = links;
          };
          const reviewCross = btn('cross').checked;
          const finishMatching = () => {
            const resolved = VolleyGame.reconcile(entries, choices);
            if (reviewCross || (crossLinks === undefined && resolved.crossTeamNeedsReview)) {
              crossTeamDialog({rosters:resolved.crossTeamRosters, links:crossLinks ?? resolved.crossTeamLinks,
                message:resolved.crossTeamNeedsReview ? resolved.crossTeamMessage : '', onSave:complete,
                submitLabel:action === 'download' ? t('确认并下载', 'Confirm and download') : t('确认并继续打开', 'Continue to open match')});
            } else complete(crossLinks);
          };
          if (plan.teamIssues.length || plan.playerIssues.length) {
            matchDialog({entries,sourceRows,choices,plan,action,reviewCross,
              onIdentityChange:()=>{crossLinks = undefined;},complete:finishMatching});
          } else finishMatching();
        }
      } catch (error) {
        busy = false;
        resetConfirmation();
        controls();
        alert.textContent = error.message || t('合并未完成，请核对所选各局。', 'Unable to merge the match. Check the selected sets.');
      }
    });
    dialog.addEventListener('cancel', event => {if (busy) event.preventDefault();});
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    controls();
    dialog.showModal();
  }

  window.VBMergeUI = Object.freeze({open,editCrossTeamLinks});
})();
