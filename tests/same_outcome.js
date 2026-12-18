// Prints the point-by-point outcome of fixed-seed simulated matches: used to prove a performance change did not alter gameplay.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 400, height: 240 } });
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel);
  const r = await p.evaluate(() => { const P = __padel, S = P.S, out = [];
    for (const seed of [11, 22, 33]) { let rs = seed * 7919; Math.random = () => (rs = (rs * 16807) % 2147483647) / 2147483647;   // same opponents in both builds
      P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: (o => { o.ratings = [.5, .5]; o.styles = ['allround', 'attacker']; o.looks.forEach(l => l.hand = 'R'); return o; })(P.makeOpp([.5, .5])), label: '', seed }); P.setAuto(true);
      let t = 0, nx = 0; P.setStepHook(() => { t += 1 / 120; if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true; });   // auto-play only: swing() reads the real clock
      let sim = 0; while (!['done', 'menu'].includes(S.phase) && sim < 3000) { P.stepFrame(1 / 60); sim += 1 / 60; } P.setStepHook(null);
      out.push(seed + ': ' + S.gP + '-' + S.gC + ' pts ' + S.pointLog.length + ' ' + S.pointLog.map(x => x.won ? 'W' : 'L').join('') + ' ball ' + [P.ball.x, P.ball.z].map(v => v.toFixed(4)).join(',')); }
    return out; });
  console.log(r.join('\n')); await b.close(); })();
