// Renders the match scene at a chosen moment for before/after visual comparison.
// usage: OUT=file.png W=1280 H=720 PLAYERS=real T=6 node tests/shot_scene.js
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const W = +(process.env.W || 1280), H = +(process.env.H || 720), mob = process.env.MOBILE === '1';
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: mob ? 2 : 1, isMobile: mob, hasTouch: mob });
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  await p.addInitScript(pl => { localStorage.clear(); localStorage.setItem('padel3d.players', pl); localStorage.setItem('padel3d.quality', process.env.Q || 'high'); }, process.env.PLAYERS || 'real');
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel && (__padel.REAL().ready || __padel.REAL().failed), null, { timeout: 90000 });
  await p.evaluate(T => { const P = __padel, S = P.S; let rs = 4242; Math.random = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
    P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.5, .5]), label: '', seed: 5 }); P.setAuto(true);
    P.setStepHook(() => { if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true; });
    for (let t = 0; t < T; t += 1 / 60) { P.stepFrame(1 / 60); P.draw && P.draw(1 / 60); } P.S.paused = true; }, +(process.env.T || 6));
  await p.waitForTimeout(800); await p.screenshot({ path: process.env.OUT || 'shot.png' }); await b.close(); })();
