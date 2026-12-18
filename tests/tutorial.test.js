// Beginner tutorial: steps advance only when the player actually does the thing.
// 1) an idle player stays on step 1; 2) a scripted player using the real inputs (keys to run, swing with aim) finishes all steps.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 400, height: 240 } });
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
  const r = await p.evaluate(() => { const P = __padel, S = P.S, out = {};
    P.startDrill('basics'); for (let f = 0; f < 900; f++) P.stepFrame(1 / 60);
    out.idle = { step: P.D().step, done: P.D().done };
    P.startDrill('basics'); P.input.keys.clear(); let frames = 0, swungFor = -1, log = [];
    for (; frames < 60 * 240 && S.phase !== 'done' && P.D(); frames++) { const D = P.D(), me = P.players.Player; if (!D) break;
      if (D.park && D.spot) { const dx = D.spot[0] - me.x, dz = D.spot[1] - me.z; P.input.keys.clear();
        if (dx > .2) P.input.keys.add('d'); else if (dx < -.2) P.input.keys.add('a'); if (dz > .2) P.input.keys.add('s'); else if (dz < -.2) P.input.keys.add('w'); }
      else P.input.keys.clear();
      const t = D.step < 5 ? ['move', 'hit', 'aim', 'lob', 'glass'][D.step] : '';
      if (t && t !== 'move' && S.phase === 'rally' && S.rally.lastHit === 'C' && S.hc && S.hc.ttc < .16 && swungFor !== D.ball && (t !== 'glass' || D.glassHit)) {
        swungFor = D.ball; P.swing(t === 'aim' ? { x: D.side, power: .5, kind: 'flick' } : t === 'lob' ? { x: 0, power: 0, kind: 'lob' } : { x: 0, power: .4, kind: 'auto' }); }
      const before = D.step; P.stepFrame(1 / 60); if (P.D() && P.D().step !== before) log.push(t + '@' + (frames / 60).toFixed(0) + 's/ball' + D.ball); }
    out.bot = { finished: S.phase === 'done' || !P.D() || P.D().step >= 5, seconds: +(frames / 60).toFixed(0), log, balls: P.D() ? P.D().ball : null, screen: document.querySelector('#result:not([hidden]) #resTitle') ? document.getElementById('resTitle').textContent : '' };
    return out; });
  console.log(JSON.stringify(r), errs.length ? 'ERR ' + errs[0] : '');
  const ok = r.idle.step === 0 && r.idle.done === 0 && r.bot.finished && !errs.length;
  console.log(ok ? 'PASS tutorial waits for the player and can be completed with real inputs' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
