(() => {
  'use strict';
  const key = 'rallydesk.language';
  const url = new URL(location.href);
  const normalize = value => value === 'en' ? 'en' : value === 'zh' || value === 'zh-CN' ? 'zh' : null;
  let preference;
  try { preference = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
  let language = normalize(url.searchParams.get('lang')) || normalize(document.documentElement.dataset.defaultLang) || normalize(preference) || 'zh';
  const text = (zh, en) => language === 'en' ? en : zh;
  globalThis.RDI18n = Object.freeze({text, get language() { return language; }});

  const labels = [...document.querySelectorAll('[data-en]')].map(node => [node, node.textContent, node.dataset.en]);
  const descriptions = [...document.querySelectorAll('[data-en-label]')].map(node => [node, node.getAttribute('aria-label'), node.dataset.enLabel]);
  const toggle = document.getElementById('language-toggle');
  function render() {
    document.documentElement.lang = text('zh-CN', 'en');
    document.title = text('RallyDesk · 排球技术台', 'RallyDesk · Volleyball Stats');
    for (const [node, zh, en] of labels) node.textContent = text(zh, en);
    for (const [node, zh, en] of descriptions) node.setAttribute('aria-label', text(zh, en));
    toggle.textContent = text('English', '中文');
    toggle.lang = text('en', 'zh-CN');
    toggle.title = text('Switch to English', '切换到中文');
  }
  toggle.addEventListener('click', () => {
    language = text('en', 'zh');
    try { localStorage.setItem(key, language); } catch { /* Keep the in-memory choice. */ }
    url.searchParams.set('lang', language);
    try { history.replaceState(history.state, '', url); } catch { /* Local files may restrict history. */ }
    render();
    window.dispatchEvent(new Event('rallydesk-language'));
  });
  render();
})();
