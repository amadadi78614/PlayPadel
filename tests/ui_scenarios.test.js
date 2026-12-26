// UI scenarios on three emulated screens (phone portrait, phone landscape, laptop): home fits one screen, Play now,
// shot buttons, pause + quit, result screen rating + comment (nothing sent from a test build), difficulty in Settings
// syncs to Play now, championship withdraw (two taps). Chromium emulation with screenshots, not a physical phone.
const { chromium } = require('playwright'); const fs = require('fs');
const VIEWS = [['phone-portrait', 390, 844, true], ['phone-landscape', 844, 390, true], ['laptop', 1366, 768, false]];
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const all = []; let ok = true;
  for (const [name, w, h, mobile] of VIEWS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    const errs = [], outbound = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => { outbound.push(r.request().url().slice(0, 80)); r.abort(); });
    await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
    await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel); await p.waitForTimeout(600);
    const R = { name };
    R.homeFits = await p.evaluate(() => { const s = document.getElementById('home'); return s ? s.scrollHeight <= innerHeight + 2 : null; });
    await p.screenshot({ path: `/tmp/ui/${name}-home.png` });
    // difficulty set in Settings shows on Play now and on the Quick-match control
    await p.click('#goSettings'); await p.click('#optDiff2 button[data-v="worldclass"]'); await p.click('#screenSettings [data-go="home"], [data-go="home"]:visible').catch(() => p.evaluate(() => __padel.goHome && __padel.goHome()));
    R.diffSync = await p.evaluate(() => ({ sub: document.getElementById('playNowSub').textContent, quickSeg: (document.querySelector('#optDiff button[aria-pressed="true"]') || {}).dataset?.v, setting: __padel.settings.diff }));
    await p.evaluate(() => { __padel.settings.diff = 'intermediate'; });
    // Play now: a match starts, shot buttons are visible and on screen
    await p.evaluate(() => { const b = document.querySelector('[data-go="home"]:not([hidden])'); }); await p.evaluate(() => document.getElementById('goPlayNow').click()); await p.waitForTimeout(200); R.levelPick = await p.evaluate(() => !document.getElementById('levelPick').hidden && document.querySelectorAll('#levelList .levelBtn').length === 4); await p.screenshot({ path: `/tmp/ui/${name}-levelpick.png` }); await p.click('#levelList .levelBtn[data-v="intermediate"]');
    await p.waitForTimeout(900);
    R.playNow = await p.evaluate(() => { const bar = document.getElementById('shotBar'), btns = bar ? [...bar.querySelectorAll('.sb')] : [];
      const vis = btns.filter(x => { const r = x.getBoundingClientRect(); return r.width > 20 && r.height > 20 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(x).visibility !== 'hidden'; });
      return { mode: __padel.S.mode, src: __padel.S.ctx && __padel.S.ctx.src, games: __padel.S.games, shotButtons: btns.length, onScreen: vis.length, labels: btns.map(x => x.textContent.trim()) }; });
    await p.screenshot({ path: `/tmp/ui/${name}-match.png` });
    // pause, then quit: back to the menus, no result shown as a win
    await p.click('#btnPause'); await p.waitForTimeout(200); R.pauseShown = await p.evaluate(() => !document.getElementById('pause').hidden);
    await p.click('#btnQuit'); await p.waitForTimeout(400); R.afterQuit = await p.evaluate(() => [...document.querySelectorAll('.screen:not([hidden]), .overlay:not([hidden])')].map(e => e.id).join(','));
    if (R.afterQuit.includes('result')) await p.evaluate(() => document.getElementById('btnResHome').click());
    // a played-out quick match: result screen, rating, comment
    await p.evaluate(() => { const P = __padel; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 1, opp: P.makeOpp([.3, .4]), label: 'UI test' }); P.setAuto(true);
      let f = 0; while (!P.S.settled && f++ < 60 * 60 * 12) { if ((P.S.phase === 'serveWait' || P.S.phase === 'humanServe') && P.S.server === 'Player') P.input.tap = true; P.stepFrame(1 / 60); } });
    await p.waitForTimeout(500);
    R.result = await p.evaluate(() => ({ shown: !document.getElementById('result').hidden, title: document.getElementById('resTitle').textContent }));
    await p.screenshot({ path: `/tmp/ui/${name}-result.png` });
    if (R.result.shown) { await p.click('#resStars button[data-v="4"]'); await p.waitForTimeout(200);
      R.commentBox = await p.evaluate(() => !document.getElementById('resComment').hidden);
      await p.fill('#resCommentText', 'UI test comment (local test build, not sent)'); await p.click('#resCommentSend'); await p.waitForTimeout(200);
      R.afterComment = await p.evaluate(() => document.getElementById('resRateLbl').textContent);
      await p.screenshot({ path: `/tmp/ui/${name}-rated.png` }); await p.click('#btnResHome'); }
    // championship: enter, then withdraw with two taps
    await p.evaluate(() => { __padel.career.level = 12; __padel.enterTier('club'); }); await p.waitForTimeout(300);
    await p.screenshot({ path: `/tmp/ui/${name}-bracket.png` });
    await p.click('#btnRetire'); R.retireArmed = await p.evaluate(() => document.getElementById('btnRetire').textContent);
    await p.click('#btnRetire'); await p.waitForTimeout(200); R.retired = await p.evaluate(() => __padel.career.tour === null && !document.getElementById('champs').hidden);
    R.errors = errs; R.outbound = outbound.filter(u => !/fonts\.(googleapis|gstatic)/.test(u));
    const pass = R.levelPick && R.homeFits !== false && R.diffSync.setting === 'worldclass' && /Choose your level/.test(R.diffSync.sub) /* since 26 Dec Play now opens a level picker, so its label no longer names one level */ && R.diffSync.quickSeg === 'worldclass' && R.playNow.mode === 'match' && R.playNow.src === 'playnow' && R.playNow.onScreen === R.playNow.shotButtons && R.playNow.shotButtons >= 4
      && R.pauseShown && R.result.shown && R.commentBox && /Thanks/.test(R.afterComment) && /Tap again/.test(R.retireArmed) && R.retired && !errs.length && !R.outbound.length;
    R.pass = pass; ok = ok && pass; all.push(R); console.log((pass ? 'PASS ' : 'FAIL ') + JSON.stringify(R)); await ctx.close(); }
  fs.writeFileSync('/tmp/ui/report.json', JSON.stringify(all, null, 1)); console.log(ok ? 'PASS ui scenarios' : 'FAIL ui scenarios'); await b.close(); process.exit(ok ? 0 : 1); })();
