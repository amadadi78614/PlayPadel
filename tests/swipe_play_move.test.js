// Swipe play: the game runs you, but a left-thumb drag moves you yourself (owner 23 Dec: "I can't move").
// Emulated touch in Chromium, not a phone test.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let ok = true;
  for (const [w, h, tag] of [[844, 390, 'landscape'], [390, 844, 'portrait']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
    await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel); const cdp = await ctx.newCDPSession(p);
    await p.evaluate(() => { const P = __padel; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.3, .4]), label: '', seed: 4 }); });
    for (let i = 0; i < 100; i++) { await p.waitForTimeout(100); if (await p.evaluate(() => { const P = __padel; if (P.S.phase === 'serveWait' && P.S.server === 'Player') P.input.tap = true; return P.S.phase === 'rally'; })) break; }
    const x0 = w * .2, y0 = h * .55; const a = await p.evaluate(() => [__padel.players.Player.x, __padel.players.Player.z]);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + 7 * i, y: y0 }] }); await p.waitForTimeout(60); }
    await p.waitForTimeout(500); const st = await p.evaluate(() => ({ steer: __padel.input.steer, mx: __padel.input.mx, x: __padel.players.Player.x, z: __padel.players.Player.z, auto: __padel.S.lvl.auto }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const pass = st.auto && st.steer && st.mx > .3 && !errs.length; ok = ok && pass; console.log(JSON.stringify({ tag, from: a, st, pass })); await ctx.close(); }
  console.log(ok ? 'PASS swipe play: left thumb moves you' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
