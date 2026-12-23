// Phone movement (emulated touch): a normal thumb drag that starts ANYWHERE on the screen must move your player,
// both before your serve and during a rally while the ball is going away from you. Owner: "the player is not moving
// and in some cases you have to press on the player to move him".
const { chromium } = require('playwright');
const GRID = [[.15, .4], [.5, .4], [.85, .4], [.15, .6], [.5, .6], [.85, .6], [.15, .85], [.5, .85], [.85, .85]];
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const out = []; let ok = true;
  for (const [w, h, tag] of [[844, 390, 'landscape'], [390, 844, 'portrait']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); localStorage.setItem('padel3d.auto_reset_v10', '1'); localStorage.setItem('padel3d.auto', '0'); /* joystick mode: the swipe-play shot bar is not shown */ });
    await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
    const cdp = await ctx.newCDPSession(p);
    const drag = async (fx, fy, dx, dy) => { const x0 = w * fx, y0 = h * fy; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + dx * i / 6, y: y0 + dy * i / 6 }] }); await p.waitForTimeout(20); }   // ~120 ms thumb drag
      for (let i = 0; i < 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + dx + (i % 2), y: y0 + dy }] }); await p.waitForTimeout(60); }   // then hold ~0.5 s
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    const start = () => p.evaluate(async () => { const P = __padel; P.settings.first = 'you'; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.5, .6]), label: '', seed: 11 }); await new Promise(r => setTimeout(r, 1200)); });
    const pos = () => p.evaluate(() => [__padel.players.Player.x, __padel.players.Player.z, __padel.S.phase, !!__padel.S.toss]);
    for (const [fx, fy] of GRID) {
      if (await p.evaluate(([x, y]) => !!(document.elementFromPoint(x, y) || {}).closest?.('#shotBar .sb'), [fx * w, fy * h])) { out.push({ tag, at: [fx, fy], skipped: 'shot button (a press there plays a shot)' }); continue; }
      // before your serve
      await start(); const a = await pos(); await drag(fx, fy, -50, 0); const b2 = await pos();
      const pre = +Math.hypot(b2[0] - a[0], b2[1] - a[1]).toFixed(2);
      // in the rally, ball going away: serve with a tap in the middle, then drag
      await start(); await p.evaluate(() => { __padel.input.tap = true; });
      let ph = ''; for (let i = 0; i < 40 && ph !== 'rally'; i++) { await p.waitForTimeout(60); ph = (await pos())[2]; }
      const awayOk = await p.evaluate(() => __padel.S.rally && __padel.S.rally.lastHit === 'P');
      // during the rally: sample, while the finger is held, whether the game is being told to run (input.mx) or swung instead
      const probe = p.evaluate(async () => { let mv = 0, sw = 0, n = 0, ph = true; for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 50)); const I = __padel.input, S = __padel.S;
          if (S.phase !== 'rally') ph = false; if (Math.hypot(I.mx || 0, I.mz || 0) > .3) mv++; if ((I.swingT || 0) > 0 || __padel.players.Player.swing > 0) sw++; n++; } return { mv, sw, n, ph }; });
      await drag(fx, fy, -50, 0); const pr = await probe;
      const rally = ph === 'rally' && awayOk && pr.ph ? { run: pr.mv, swung: pr.sw } : null;
      out.push({ tag, at: [fx, fy], pre, rally, phase: ph });
      if (pre < .25 || (rally !== null && (rally.run < 3 || rally.swung > 0))) ok = false; }
    await ctx.close(); }
  for (const r of out) console.log(JSON.stringify(r));
  console.log(ok ? 'PASS a drag anywhere moves you, before your serve and in the rally' : 'FAIL some drags did not move the player'); await b.close(); process.exit(ok ? 0 : 1); })();
