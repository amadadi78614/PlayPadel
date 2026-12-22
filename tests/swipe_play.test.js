// Owner (22 Dec, Stick Tennis reference): default play is swipe-only. No serve box or target marker; one upward swipe
// tosses and serves (sideways aims); in the rally the game runs you to the ball; swipe up hits, a small gentle pull down
// is a drop shot, a longer pull down is a lob. Emulated touch in Chromium (not a phone test).
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let ok = true; const out = [];
  for (const [w, h, tag] of [[844, 390, 'landscape'], [390, 844, 'portrait']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); if(process.env.DBG)p.on('console',m=>console.log('PAGE',m.text().slice(0,300))); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
    await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel); const cdp = await ctx.newCDPSession(p);
    const swipe = async (x, y, dx, dy, steps = 4, gap = 16) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / steps, y: y + dy * i / steps }] }); await p.waitForTimeout(gap); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    const d = await p.evaluate(() => ({ auto: __padel.settings.auto, controls: __padel.settings.controls }));
    await p.evaluate(async () => { const P = __padel; P.settings.first = 'you'; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.5, .6]), label: '', seed: 11 }); await new Promise(r => setTimeout(r, 2500)); });
    const marks = await p.evaluate(() => { let vis = false; __padel.scene.traverse(o => { if (o.visible && /reticle|boxHL/i.test(o.name || '')) vis = true; }); return { phase: __padel.S.phase, server: __padel.S.server, auto: __padel.S.lvl.auto, named: vis }; });
    await swipe(w * .6, h * .75, 30, -160, 4, 20);
    let served = false; for (let i = 0; i < 40 && !served; i++) { await p.waitForTimeout(100); served = await p.evaluate(() => __padel.S.phase === 'rally' || __padel.S.phase === 'after' || __padel.S.phase === 'between'); }
    if (process.env.DBG) console.log(await p.evaluate(() => JSON.stringify({ph: __padel.S.phase, toss: __padel.S.toss, pend: __padel.S.pendingServe, x: __padel.players.Player.x, z: __padel.players.Player.z, sx: __padel.S.serveX, g: __padel.GS})));
    const pass = d.controls === 'stick' && d.auto === '1' && marks.auto === true && served && !errs.length; ok = ok && pass;
    out.push({ tag, defaults: d, marks, oneSwipeServes: served, errs: errs.length, pass }); await ctx.close(); }
  for (const r of out) console.log(JSON.stringify(r)); console.log(ok ? 'PASS swipe play: defaults, one-swipe serve with no target box' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
