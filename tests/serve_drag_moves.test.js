// Owner: "you have to press on the player to move him". On your own serve, a drag that starts anywhere (including the
// opponents' half, where the serve target is) must walk your player and must never serve; a tap on the box serves.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let ok = true; const out = [];
  for (const [w, h, tag] of [[844, 390, 'landscape'], [390, 844, 'portrait']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); localStorage.setItem('padel3d.auto_reset_v10', '1'); localStorage.setItem('padel3d.auto', '0');   /* joystick mode: drag walks, tap the box serves */ });
    await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel); const cdp = await ctx.newCDPSession(p);
    const restart = () => p.evaluate(async () => { const P = __padel; P.settings.first = 'you'; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.5, .6]), label: '', seed: 11 }); await new Promise(r => setTimeout(r, 1500)); });
    const screenOf = (x, z) => p.evaluate(([x, z]) => { const v = new THREE.Vector3(x, 0, z).project(__padel.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, [x, z]);
    for (const [wx, wz] of [[-2.5, -4], [0, -8], [2.5, 4], [-3, 7]]) { await restart(); const sp = await screenOf(wx, wz), a = await p.evaluate(() => [__padel.players.Player.x, __padel.players.Player.z]);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sp[0], y: sp[1] }] });
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sp[0] - 8 * i, y: sp[1] }] }); await p.waitForTimeout(40); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(400);
      const r = await p.evaluate(() => [__padel.players.Player.x, __padel.players.Player.z, __padel.S.phase, !!__padel.S.toss]); const moved = Math.hypot(r[0] - a[0], r[1] - a[1]);
      const pass = moved > .3 && r[2] === 'serveWait' && !r[3]; ok = ok && pass; out.push({ tag, drag: [wx, wz], moved: +moved.toFixed(2), served: r[2] !== 'serveWait' || r[3], pass }); }
    await restart(); const box = await p.evaluate(() => [__padel.S.serveAim.x, __padel.S.serveAim.z]); const sp = await screenOf(box[0], box[1]);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sp[0], y: sp[1] }] }); await p.waitForTimeout(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    let served = false; for (let i = 0; i < 30 && !served; i++) { await p.waitForTimeout(100); served = await p.evaluate(() => __padel.S.phase !== 'serveWait' || !!__padel.S.toss); }
    ok = ok && served; out.push({ tag, tapOnBoxServes: served }); await ctx.close(); }
  for (const r of out) console.log(JSON.stringify(r)); console.log(ok ? 'PASS on your serve a drag anywhere walks you, a tap on the box serves' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
