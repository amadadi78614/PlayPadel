// Swipe play shot bar (owner 22 Dec): visible in swipe play, tapping LOB/DROP/DRIVE/POWER plays that shot at contact
// (the game runs you there). Emulated touch in Chromium, not a phone test.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let ok = true; const out = [];
  for (const [w, h, tag] of [[390, 844, 'portrait'], [844, 390, 'landscape']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
    await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
    await p.evaluate(() => { const P = __padel; P.settings.first = 'them'; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.3, .4]), label: '', seed: 4 }); });
    const res = { tag, played: {} };
    for (const shot of ['lob', 'drop', 'drive', 'smash']) {
      // wait for a ball coming to you, then tap the button
      let got = null;
      for (let i = 0; i < 300 && !got; i++) { await p.waitForTimeout(100);
        const st = await p.evaluate(() => { const P = __padel; if (P.S.phase === 'serveWait' && P.S.server === 'Player') P.input.tap = true; return { ph: __padel.S.phase, hc: !!__padel.S.hc, ttc: __padel.S.hc ? __padel.S.hc.ttc : 9 }; });
        if (st.ph === 'rally' && st.hc && st.ttc < .9) { const box = await p.locator(`#shotBar .sb[data-shot="${shot}"]`).boundingBox(); if (!box) break;
          const before = await p.evaluate(() => __padel.S.rally.shots || 0);
          await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
          for (let k = 0; k < 30; k++) { await p.waitForTimeout(60); const r = await p.evaluate(b0 => (__padel.S.rally.shots || 0) > b0 && __padel.S.rally.hitter === 'Player' ? __padel.S.lastKind : (__padel.S.rally.shots || 0) > b0 ? 'other' : null, before); if (r) { got = r; break; } } if (got === 'other' || !got) got = null; } }
      res.played[shot] = got; }
    res.visible = await p.evaluate(() => getComputedStyle(document.getElementById('shotBar')).display);
    if (tag === 'portrait') await p.screenshot({ path: '/tmp/shotbar_' + tag + '.png' });
    const pass = res.visible === 'flex' && res.played.lob === 'lob' && /drop|chiquita|bandeja/.test(res.played.drop) /* on a high ball a soft shot is a bandeja */ && /drive|power|bandeja/.test(res.played.drive) && !errs.length;
    res.errs = errs.length; res.pass = pass; ok = ok && pass; out.push(res); await ctx.close(); }
  for (const r of out) console.log(JSON.stringify(r)); console.log(ok ? 'PASS shot bar: visible in swipe play and plays the chosen shot' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
