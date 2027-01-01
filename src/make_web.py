# Builds the installable website version (PWA) into ../padelpro/web from padel-doubles-3d.html
import hashlib, json, os, re, shutil
HERE=os.path.dirname(os.path.abspath(__file__))
SRC=os.path.join(HERE,'padel-doubles-3d.html'); OUT=os.path.join(HERE,'..','web')
b=open(SRC).read()
ver=hashlib.sha1(b.encode()).hexdigest()[:10]
head=('<!doctype html>\n<html lang="en"><head><meta charset="utf-8">'
 '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">'
 '<meta name="theme-color" content="#0a1120"><meta name="mobile-web-app-capable" content="yes">'
 '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'
 '<meta name="apple-mobile-web-app-title" content="PlayPadel">'
 '<title>PlayPadel – Free 3D Padel Game Online | Lowveld Padel</title>'
 '<meta name="description" content="Play a free 3D padel game online. Master glass rebounds, smashes and volleys, choose your doubles partner and compete in championships. No download required.">'
 '<link rel="canonical" href="https://www.lowveldpadel.co.za/play/">'
 '<meta property="og:type" content="website"><meta property="og:site_name" content="Lowveld Padel"><meta property="og:url" content="https://www.lowveldpadel.co.za/play/">'
 '<meta property="og:title" content="PlayPadel – Free 3D Padel Game Online">'
 '<meta property="og:description" content="Master the glass, choose your doubles partner and win championships. Free in your browser, no download required.">'
 '<meta property="og:image" content="https://www.lowveldpadel.co.za/play/share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
 '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="PlayPadel – Free 3D Padel Game Online"><meta name="twitter:image" content="https://www.lowveldpadel.co.za/play/share.png">'
 '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "VideoGame", "name": "PlayPadel",
   "url": "https://www.lowveldpadel.co.za/play/", "description": "Free 3D padel doubles game in the browser: glass rebounds, bandeja, víbora and smashes, an AI doubles partner, championships, challenges and training.",
   "genre": ["Sports", "Padel"], "gamePlatform": ["Web browser", "Android"], "applicationCategory": "Game", "operatingSystem": "Any modern browser with WebGL; Android",
   "playMode": "SinglePlayer", "inLanguage": "en", "isAccessibleForFree": True, "image": "https://www.lowveldpadel.co.za/play/icon-512.png",
   "offers": {"@type": "Offer", "price": "0", "priceCurrency": "ZAR"},
   "publisher": {"@type": "Organization", "name": "Lowveld Padel", "url": "https://www.lowveldpadel.co.za/"}}, ensure_ascii=False) + '</script>'
 '<link rel="manifest" href="manifest.json"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">'
 '<style>[hidden]{display:none!important}body{margin:0}</style></head><body>\n'
 '<noscript><h1>PlayPadel – free 3D padel game</h1><p>PlayPadel is a free 3D padel doubles game from Lowveld Padel. It needs JavaScript and WebGL graphics. Turn on JavaScript, or visit <a href="https://www.lowveldpadel.co.za/">Lowveld Padel</a>.</p></noscript>\n')
b=b.replace('<title>PlayPadel</title>', '', 1)
open(os.path.join(OUT,'index.html'),'w').write(head+b+'</body></html>\n')
manifest={"id":"padel-doubles-3d","name":"PlayPadel","short_name":"PlayPadel","description":"Free 3D padel doubles game: swipe to hit, glass rebounds, championships and an online leaderboard.",
 "start_url":"./","scope":"./","display":"fullscreen","display_override":["fullscreen","standalone"],"orientation":"any",
 "background_color":"#0a1120","theme_color":"#0a1120","categories":["games","sports"],
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},
          {"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}
json.dump(manifest,open(os.path.join(OUT,'manifest.json'),'w'),indent=1)
sw='''// PlayPadel service worker: works offline after the first visit, updates itself on new releases
const CACHE = 'padel3d-%s';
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
''' % ver
open(os.path.join(OUT,'sw.js'),'w').write(sw)
json.dump({"headers":[{"source":"/(.*)","headers":[{"key":"X-Content-Type-Options","value":"nosniff"}]},
  {"source":"/sw.js","headers":[{"key":"Cache-Control","value":"no-cache"}]},
  {"source":"/manifest.json","headers":[{"key":"Content-Type","value":"application/manifest+json"}]}]},open(os.path.join(OUT,'vercel.json'),'w'),indent=1)
import shutil
PLAY='/home/claude/nomz_lpcapture/public/play'
if os.path.isdir(PLAY):
    for n in ['index.html','sw.js','manifest.json','icon-192.png','icon-512.png','share.png','three.min.js','backdrop-lowveld.jpg','splash.webp']: shutil.copy(os.path.join(OUT,n), os.path.join(PLAY,n))
# Keep the packaged Android WebView shell in sync with the web build.
APP=os.path.join(HERE,'..','app','www')
if os.path.isdir(APP):
    for n in ['index.html','sw.js']: shutil.copyfile(os.path.join(OUT,n),os.path.join(APP,n))
print('web built', ver)
