// PlayPadel service worker: works offline after the first visit, updates itself on new releases
const CACHE = 'padel3d-6a917dc718';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'three.min.js', 'GLTFLoader.js', 'SkeletonUtils.js', 'backdrop-lowveld.jpg', 'splash.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('padel3d-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.hostname.endsWith('supabase.co')) return;                 // rankings + feedback always go to the network
  if (req.mode === 'navigate') {                                                           // the game page: fresh when online, cached when offline
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('index.html', c)); return r; }).catch(() => caches.match('index.html')));
    return; }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {                // everything else (three.js, fonts, icons): cache first
    if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })));
});
