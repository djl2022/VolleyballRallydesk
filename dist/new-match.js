(() => {
  'use strict';

  const {openTeams, openSet, modal, button} = window.VolleySetup;
  const t = (zh, en) => window.RDI18n.text(zh, en);
  const primary = 'vs-button vs-primary';

  function open({state, room, downloadBackup, onStart}) {
    const view = modal(t('新建比赛', 'New match'), true);
    const hasRecord = state.teams.length > 0 || state.sets.length > 0;
    view.body.textContent = t(
      '选择新比赛使用的球队名单。选好对阵双方后，即可从第 1 局 0:0 开始记分。',
      'Choose the rosters for the new match, then select the two teams for Set 1. Scoring starts at 0–0.'
    );

    function prepare(reuse) {
      view.close();
      const draft = VB.createState();
      if (reuse) draft.teams = JSON.parse(JSON.stringify(state.teams));
      function chooseTeams() {
        openSet(draft, event => {
          if (event.type !== 'set') return;
          const set = draft.sets[0];
          set.number = 1;
          draft.game = {version:1, teamIds:[...set.teamIds], setIds:[set.id]};
          confirm(draft);
        }, [], true);
      }
      if (reuse && draft.teams.length >= 2) chooseTeams();
      else openTeams(draft, chooseTeams);
    }

    function confirm(draft) {
      const final = modal(t('确认新比赛', 'Confirm new match'), true);
      const matchup = document.createElement('strong');
      matchup.textContent = draft.sets[0].rosters.map(team => team.name).join(' vs ');
      final.body.append(matchup);
      if (hasRecord) {
        const note = document.createElement('p');
        note.className = 'vs-note';
        const scope = room
          ? t('这会替换联机房间内所有人正在使用的比赛。', 'This replaces the match for everyone in the shared room.')
          : t('这会替换此浏览器工作台中的比赛。', 'This replaces the current match in this browser.');
        note.textContent = scope + t(
          '当前记录有 ' + state.teams.length + ' 支队伍、' + state.sets.length + ' 局。要保留这份记录，请先下载备份。',
          ' The current record contains ' + state.teams.length + ' teams and ' + state.sets.length + ' sets. Download a backup to keep it.'
        );
        final.body.append(note);
        final.footer.append(button(t('备份当前比赛 · TXT', 'Back up current match · TXT'), () => downloadBackup(state), 'vs-button vs-quiet vs-left'));
      }
      let saving = false;
      const dialog = final.body.closest('dialog');
      dialog.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
      final.footer.append(button(t('取消', 'Cancel'), final.close), button(t('开始新比赛', 'Start new match'), async () => {
        if (saving) return;
        saving = true;
        const buttons = dialog.querySelectorAll('button');
        for (const b of buttons) b.disabled = true;
        try {
          await onStart(draft);
          final.close();
        } catch (error) {
          saving = false;
          for (const b of buttons) b.disabled = false;
          final.showError(error.message || t('新比赛未能开始，请重试。', 'Could not start the new match. Try again.'));
        }
      }, primary));
    }

    const preferNewRosters = state.sets.length > 0 && state.sets.every(set => set.demo);
    view.footer.append(button(t('取消', 'Cancel'), view.close));
    if (state.teams.length) {
      view.footer.append(button(t('沿用球队名单', 'Use existing rosters'), () => prepare(true), preferNewRosters ? 'vs-button' : primary));
    }
    view.footer.append(button(t('填写新名单', 'Enter new rosters'), () => prepare(false), preferNewRosters || !state.teams.length ? primary : 'vs-button'));
  }

  window.VolleyNewMatch = {open};
})();
