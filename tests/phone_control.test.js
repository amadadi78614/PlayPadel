// Phone controls (emulated touch, landscape and portrait): with default settings you move your own player
// (nothing moves you), a drag on the left moves you, and a tap serves. Camera: the follow camera behind you.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const res = []; let ok = true;
  for (const [w, h, tag] of [[844, 390, 'landscape'], [390, 844, 'portrait']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.auto_reset_v10', '1'); localStorage.setItem('padel3d.auto', '0');   /* joystick + tap controls (swipe play is the default since e2528e1) */ localStorage.setItem('padel3d.players', 'classic'); });
    await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
    const st = await p.evaluate(async () => { const P = __padel, S = P.S; P.settings.first = 'you'; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.5, .6]), label: '', seed: 11 });
      await new Promise(r => setTimeout(r, 1500)); return { auto: !!S.lvl.auto, server: S.server, phase: S.phase, cam: P.settings.cam, fov: P.camera.fov, camZ: +P.camera.position.z.toFixed(1), camY: +P.camera.position.y.toFixed(1) }; });
    // idle 2 s in serveWait: you should not be walked anywhere
    const a0 = await p.evaluate(() => [__padel.players.Player.x, __padel.players.Player.z]); await p.waitForTimeout(2000);
    const a1 = await p.evaluate(() => [__padel.players.Player.x, __padel.players.Player.z]); const idleMove = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
    // drag on the left: you move
    const cdp = await ctx.newCDPSession(p), x0 = w * .18, y0 = h * .72;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 25; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + Math.min(i * 3, 40), y: y0 }] }); await p.waitForTimeout(40); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const a2 = await p.evaluate(() => [__padel.players.Player.x, __padel.players.Player.z]); const dragMove = Math.hypot(a2[0] - a1[0], a2[1] - a1[1]);
    await p.screenshot({ path: '/tmp/phonectl_' + tag + '.png' });
    // tap to serve: a serve happens within 4 s
    await p.waitForTimeout(400); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: w * .7, y: h * .5 }] }); await p.waitForTimeout(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    let served = false; for (let i = 0; i < 40 && !served; i++) { await p.waitForTimeout(100); served = await p.evaluate(() => __padel.S.phase === 'rally' || !!__padel.S.toss); }
    const r = { tag, ...st, idleMove: +idleMove.toFixed(2), dragMove: +dragMove.toFixed(2), served, errs: errs.length };
    const pass = !st.auto && st.cam === 'behind' && idleMove < .05 && dragMove > .3 && served && !errs.length; ok = ok && pass; res.push({ ...r, pass }); await ctx.close(); }
  console.log(JSON.stringify(res)); console.log(ok ? 'PASS phone: you move your own player, drag moves you, tap serves, follow camera' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
