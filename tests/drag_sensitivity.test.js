// Owner: movement felt sluggish and uneven. Manual phone drags of the same length must give the same run command on
// the left and right of the screen, in both orientations; 12+ px always runs, 34 px is full speed, a drag never swings.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const rows = []; let ok = true;
  for (const [w, h, tag] of [[844, 390, 'landscape'], [390, 844, 'portrait']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.auto_reset_v10', '1'); localStorage.setItem('padel3d.auto', '0');   /* joystick + tap controls (swipe play is the default since e2528e1) */ localStorage.setItem('padel3d.players', 'classic'); });
    await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel); const cdp = await ctx.newCDPSession(p);
    for (const side of ['left', 'right']) for (const px of [8, 12, 20, 34]) {
      let r = null;
      for (let attempt = 0; attempt < 4 && !r; attempt++) {
        await p.evaluate(async () => { const P = __padel; P.settings.first = 'you'; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.5, .6]), label: '', seed: 11 }); await new Promise(r => setTimeout(r, 900)); P.input.tap = true; });
        let ph = ''; for (let i = 0; i < 40 && ph !== 'rally'; i++) { await p.waitForTimeout(50); ph = await p.evaluate(() => __padel.S.phase); }
        const x0 = side === 'left' ? w * .2 : w * .8, y0 = h * .62;
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
        for (let i = 1; i <= 4; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + px * i / 4, y: y0 }] }); await p.waitForTimeout(20); }
        await p.waitForTimeout(120);
        const s = await p.evaluate(() => ({ mx: __padel.input.mx || 0, steer: !!__padel.input.steer, swing: (__padel.input.swingT || 0) > 0, ph: __padel.S.phase }));
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        if (s.ph === 'rally') r = s; }
      if (!r) { rows.push({ tag, side, px, skipped: 'rally ended' }); continue; }
      rows.push({ tag, side, px, mx: +r.mx.toFixed(2), steer: r.steer, swing: r.swing });
      if (r.swing) ok = false;                                     // a manual drag never swings
      if (px >= 12 && !(r.mx > .05) ) ok = false;                  // 12 px and more always runs
      if (px >= 12 && r.swing) ok = false;                         // a manual drag never swings
      if (px === 34 && r.mx < .95) ok = false; }                   // full speed at 34 px on both sides
    for (const px of [12, 20, 34]) { const L = rows.find(r => r.tag === tag && r.side === 'left' && r.px === px), R = rows.find(r => r.tag === tag && r.side === 'right' && r.px === px);
      if (L && R && L.mx != null && R.mx != null && Math.abs(L.mx - R.mx) > .12) ok = false; }   // same response left and right
    await ctx.close(); }
  for (const r of rows) console.log(JSON.stringify(r)); console.log(ok ? 'PASS same drag, same run on both sides; 12 px starts a run, 34 px is full speed' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
