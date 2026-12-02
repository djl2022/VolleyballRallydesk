'use strict';

// package.py updates the release when the contents of the application change.
const RELEASE = '0d7975305bb62f18';
const SCOPE = new URL(self.registration.scope);
const PREFIX = 'rallydesk-shell:' + encodeURIComponent(SCOPE.pathname) + ':';
const CACHE = PREFIX + RELEASE;
const ASSETS = [
  'index.html', 'manifest.webmanifest', 'style.css', 'matrix.css', 'player-chart.css', 'install.css',
  'i18n.js', 'engine.js', 'rotation.js', 'transfer.js', 'transfer.css', 'game.js', 'merge-ui.js', 'setup.js', 'new-match.js', 'stats.js',
  'player-chart.js', 'matrix.js', 'app.js', 'install.js',
  'app-icons/rallydesk.svg', 'app-icons/icon-192.png', 'app-icons/icon-512.png',
  'app-icons/maskable-512.png', 'app-icons/apple-touch-180.png'
];
const assetURLs = new Set(ASSETS.map(path => new URL(path,SCOPE).href));
const shellURL = new URL('index.html',SCOPE).href;

async function cacheShell() {
  const cache = await caches.open(CACHE);
  const entries = await Promise.all([...assetURLs].map(async url => {
    // Versioned reads also distinguish new releases in shared CDN caches.
    const source = new URL(url);
    source.searchParams.set('rd-release',RELEASE);
    const response = await fetch(source,{cache:'reload',credentials:'same-origin'});
    if (!response.ok || new URL(response.url).origin !== SCOPE.origin) throw new Error('Unavailable asset: '+source.pathname);
    const mime = response.headers.get('Content-Type') || '';
    if (url !== shellURL && /text\/html/i.test(mime)) throw new Error('Unexpected HTML: '+source.pathname);
    // Redirected responses such as index.html → ./ must be usable for navigations.
    const headers=new Headers(response.headers);
    headers.delete('Content-Encoding');headers.delete('Content-Length');
    const data = new Response(await response.arrayBuffer(),{
      status:response.status,statusText:response.statusText,headers
    });
    return [url,data];
  }));
  await Promise.all(entries.map(([url,response])=>cache.put(url,response)));
}

self.addEventListener('install',event=>event.waitUntil(cacheShell()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // A newer worker waits for the existing windows to close before activation.
  for (const key of await caches.keys()) {
    if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch',event=>{
  const {request}=event;
  if (request.method !== 'GET') return;
  const url=new URL(request.url);
  if (url.origin !== SCOPE.origin || url.searchParams.has('room')) return;
  if (request.referrer && new URL(request.referrer).searchParams.has('room')) return;
  const navigation=request.mode === 'navigate';
  let key=url.href;
  if (navigation) {
    if (url.pathname !== SCOPE.pathname && url.pathname !== new URL(shellURL).pathname) return;
    if ([...url.searchParams.keys()].some(name=>name !== 'lang')) return;
    key=shellURL;
  } else if (!assetURLs.has(key)) return;
  // Runtime requests, including room state, exports and downloads, never enter the cache.
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(key)) || fetch(request)));
});
