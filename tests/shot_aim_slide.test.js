// Shot buttons aim when you slide: press DRIVE and slide right = the shot is aimed right, slide left = aimed left,
// plain tap = the game picks the open side. Pointer events on the real button, simulation stepped by hand.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel);
  const res = await p.evaluate(async () => { const P = __padel, S = P.S; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 6, opp: P.makeOpp([.2, .3]), label: '', seed: 5 }); P.setAuto(true);
    const btn = document.querySelector('#shotBar .sb[data-shot="drive"]'), r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const ev = (t, cx, id) => btn.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: cx, clientY: y, pointerId: id, pointerType: 'touch', isPrimary: true }));
    const out = []; const plan = [60, -60, 60, -60, 60, -60]; let id = 10;
    for (let f = 0; f < 60 * 60 * 6 && out.length < plan.length; f++) {
      if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true;
      if (S.phase === 'rally' && S.hc && S.hc.ttc < .5 && S.hc.ttc > .2 && !(P.input.swingT > 0) && !P._pending) { const dx = plan[out.length]; id++; ev('pointerdown', x, id); ev('pointermove', x + dx / 2, id); ev('pointermove', x + dx, id); P._pending = { dx, n: S.rally.shots || 0, id }; }
      P.stepFrame(1 / 60);
      const pd = P._pending; if (pd && (S.rally.shots || 0) > pd.n) { ev('pointerup', x + pd.dx, pd.id); if (S.rally.hitter === 'Player') out.push({ slide: pd.dx > 0 ? 'right' : 'left', aimed: S.humanAims[S.humanAims.length - 1], kind: S.lastKind }); P._pending = null; }
      if (pd && S.phase !== 'rally') { ev('pointerup', x + pd.dx, pd.id); P._pending = null; } }
    return out; });
  const ok = res.length >= 4 && res.filter(r => r.aimed === (r.slide === 'right' ? 1 : -1)).length >= res.length - 1 && !errs.length;
  console.log(JSON.stringify({ res, errs })); console.log(ok ? 'PASS slide to aim' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
