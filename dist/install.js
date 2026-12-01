(() => {
  'use strict';
  if (!window.isSecureContext || !['http:','https:'].includes(location.protocol) ||
      document.documentElement.hasAttribute('data-standalone') ||
      new URL(location.href).searchParams.has('room') || !('serviceWorker' in navigator)) return;

  const base = new URL('.',document.currentScript.src);
  const t = (zh,en) => window.RDI18n.text(zh,en);
  const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(navigator.userAgent);
  const embedded = /MicroMessenger|FBAN|FBAV|Instagram/i.test(navigator.userAgent);
  const macSafari = /Macintosh.*Safari/i.test(navigator.userAgent) && !/Chrome|Chromium|Edg\//i.test(navigator.userAgent);
  const installedDisplay = matchMedia('(display-mode: standalone)');
  let promptEvent, registration, currentDialog, offline='loading', installed=false;

  const launchedAsApp=()=>installedDisplay.matches || navigator.standalone===true;
  const label=()=>installed || launchedAsApp() ? t('安装与离线状态','Installation & offline status') : t('安装 RallyDesk','Install RallyDesk');

  function instructions() {
    if (installed || launchedAsApp()) return t('可从设备的应用图标打开 RallyDesk。','Open RallyDesk from its app icon on your device.');
    if (appleMobile) return t('在 Safari 中点「分享」→「添加到主屏幕」。若显示「作为网页 App 打开」，请开启它，再点「添加」。',
      'In Safari, tap Share → Add to Home Screen. If “Open as Web App” appears, turn it on, then tap Add.');
    if (android) return t('使用 Chrome，打开 ⋮ 菜单，选择「添加到主屏幕」或「安装应用」。','In Chrome, open the ⋮ menu and choose Add to Home screen or Install app.');
    if (macSafari) return t('在 Safari 的「文件」菜单中选择「添加到程序坞」。','In Safari, choose File → Add to Dock.');
    return t('使用 Chrome 或 Edge，点击地址栏的安装图标，也可在浏览器菜单中选择安装此网站为应用。',
      'In Chrome or Edge, use the install icon in the address bar or choose to install this site as an app from the browser menu.');
  }

  function renderDialog() {
    const d=currentDialog;
    if (!d) return;
    d.querySelector('h2').textContent=label();
    d.querySelector('[data-install-steps]').textContent=promptEvent && !launchedAsApp() && !installed
      ? t('点击下方按钮，在浏览器的安装窗口中确认。','Select Install below, then confirm in your browser.') : instructions();
    const embedHint=d.querySelector('[data-install-browser]');
    embedHint.hidden=!embedded;
    embedHint.textContent=t('先从当前应用的菜单选择「在浏览器中打开」。','First choose Open in browser from the menu of your current app.');
    const status=d.querySelector('[data-offline-status]');
    status.dataset.offlineStatus=offline;
    status.textContent=offline==='ready' ? t('离线就绪','Ready for offline use') :
      offline==='error' ? t('离线文件尚未准备好','Offline files are not ready yet') : t('正在准备离线文件…','Preparing offline files…');
    d.querySelector('[data-install-note]').textContent=appleMobile ? t('添加后，请先联网从主屏幕打开一次，等到「离线就绪」再断网。要带入现有比赛，可在「数据管理」导出 JSON 备份并在安装版导入。',
      'After adding it, open RallyDesk once from the Home Screen while online and wait for “Ready for offline use”. To bring over an existing match, export a JSON backup from Match data and import it in the app.') :
      t('联网打开并等到「离线就绪」后，即可断网记分。换设备时，可在「数据管理」导出并导入 JSON 备份。',
      'Open online and wait for “Ready for offline use” before scoring offline. To move a match to another device, export and import its JSON backup in Match data.');
    const installButton=d.querySelector('[data-confirm-install]');
    installButton.hidden=!promptEvent || installed || launchedAsApp();
    installButton.textContent=t('安装','Install');
    const retry=d.querySelector('[data-retry-offline]');
    retry.hidden=offline!=='error';retry.textContent=t('重试准备离线文件','Retry offline setup');
  }

  async function prepare() {
    offline='loading';renderDialog();
    try {
      registration=await navigator.serviceWorker.register(new URL('sw.js',base),{scope:base.href,updateViaCache:'none'});
      function watch() {
        const worker=registration.installing || registration.waiting || registration.active;
        function check() {
          if (registration.active?.state==='activated' || worker?.state==='activated') offline='ready';
          else if (worker?.state==='redundant') offline='error';
          renderDialog();
        }
        worker?.addEventListener('statechange',check);check();
      }
      registration.addEventListener('updatefound',watch);
      watch();
      if (!registration.installing && !registration.waiting && !registration.active) {
        await registration.update();
        if (!registration.installing && !registration.active) {offline='error';renderDialog();}
      }
    } catch {offline='error';renderDialog();}
  }

  function open() {
    if (currentDialog?.open) return;
    const d=document.createElement('dialog');
    currentDialog=d;
    d.className='rd-dialog rd-install';d.setAttribute('aria-labelledby','rd-install-title');
    d.innerHTML='<div class="dialog-head"><h2 id="rd-install-title"></h2><button type="button" data-install-close>×</button></div>'+
      '<p data-install-browser></p><p data-install-steps></p><p role="status"><strong data-offline-status></strong></p>'+
      '<p data-install-note></p><div class="dialog-options"><button type="button" class="btn primary" data-confirm-install hidden></button>'+
      '<button type="button" class="btn" data-retry-offline hidden></button></div>';
    const close=d.querySelector('[data-install-close]');
    close.setAttribute('aria-label',t('关闭','Close'));close.onclick=()=>d.close();
    d.querySelector('[data-confirm-install]').onclick=async()=>{
      const event=promptEvent;
      if (!event) return;
      promptEvent=null;
      try {await event.prompt();if ((await event.userChoice).outcome==='accepted') installed=true;}
      catch { /* Browser menu instructions remain available. */ }
      renderDialog();
    };
    d.querySelector('[data-retry-offline]').onclick=prepare;
    d.addEventListener('close',()=>{d.remove();currentDialog=null;document.querySelector('[data-do="data"]')?.focus({preventScroll:true});},{once:true});
    document.body.append(d);renderDialog();d.showModal();
  }
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event;renderDialog();});
  window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;renderDialog();});
  window.addEventListener('rallydesk-language',renderDialog);
  window.RDInstall={label,open};
  prepare();
})();
