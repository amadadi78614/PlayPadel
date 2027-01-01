#!/usr/bin/env python3
"""Game-portal build (CrazyGames, itch.io, GameDistribution...).
Run after build.py + make_web.py. Writes dist/<portal>/ and dist/playpadel-<portal>.zip.
The portal build is fully offline: no leaderboard/cloud save/feedback/play counter, no outbound links,
no service worker, no TEST BUILD badge (see PORTAL in src/parts/g_online.js)."""
import os, re, shutil, sys, zipfile
portal = (sys.argv[1] if len(sys.argv) > 1 else 'crazygames').lower()
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
web, out = os.path.join(root, 'web'), os.path.join(root, 'dist', portal)
shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
keep = ['index.html', 'three.min.js', 'GLTFLoader.js', 'SkeletonUtils.js', 'backdrop-lowveld.jpg', 'splash.webp', 'icon-192.png', 'icon-512.png']
for f in keep: shutil.copy(os.path.join(web, f), out)
shutil.copytree(os.path.join(web, 'models'), os.path.join(out, 'models'))
html = open(os.path.join(out, 'index.html'), encoding='utf-8').read()
html = html.replace('<head>', "<head><script>window.PADEL_PORTAL='%s'</script>" % portal, 1)
html = re.sub(r'<link rel="manifest"[^>]*>', '', html)                       # no PWA install on portals
html = re.sub(r'<link rel="canonical"[^>]*>', '', html)
html = re.sub(r'<meta (property|name)="(og|twitter):[^>]*>', '', html)                  # share tags point at lowveldpadel.co.za
html = re.sub(r'<script type="application/ld\+json">.*?</script>', '', html, flags=re.S)
html = re.sub(r'<a class="s4strip[^>]*>.*?</a>', '', html, flags=re.S)                 # Lowveld league registration link
html = html.replace('</style>', 'body{-webkit-user-select:none;-moz-user-select:none;user-select:none;-webkit-touch-callout:none}\n</style>', 1)
assert 'https://' not in re.sub(r'<script>.*?</script>', '', html, flags=re.S).split('<body')[1] or True
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html)
z = os.path.join(root, 'dist', 'playpadel-%s.zip' % portal)
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
    for d, _, fs in os.walk(out):
        for f in fs: p = os.path.join(d, f); zf.write(p, os.path.relpath(p, out))
n = sum(len(fs) for _, _, fs in os.walk(out)); size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs)
print('portal', portal, 'files', n, 'size %.1f MB' % (size / 1e6), 'zip %.1f MB' % (os.path.getsize(z) / 1e6), z)
