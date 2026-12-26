// Home screen "Play now": one tap starts a 3-game quick match; the result screen shows the rating with an optional
// comment box after a star is tapped. Emulated phone in Chromium (not a phone test). Test build: nothing is sent online.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
  const box = await p.locator('#goPlayNow').boundingBox(); const aboveFold = box && box.y + box.height < 844;
  await p.locator('#goPlayNow').tap(); await p.waitForTimeout(300);
  // since 26 Dec Play now asks for the level first (owner); a new player sees Beginner suggested
  const pick = await p.evaluate(() => ({ shown: !document.getElementById('levelPick').hidden, n: document.querySelectorAll('#levelList .levelBtn').length, sel: (document.querySelector('#levelList .levelBtn.sel') || {}).dataset?.v, tag: !!document.querySelector('#levelList .tag') }));
  await p.locator('#levelList .levelBtn.sel').tap(); await p.waitForTimeout(1500);
  const m = await p.evaluate(() => ({ mode: __padel.S.mode, games: __padel.S.games, quick: __padel.S.ctx && __padel.S.ctx.mode, src: __padel.S.ctx && __padel.S.ctx.src }));
  // finish quickly: auto-play
  await p.evaluate(() => { __padel.setAuto(true); });
  let shown = false; for (let i = 0; i < 1200 && !shown; i++) { await p.evaluate(() => { const P = __padel; if (P.S.phase === 'serveWait' && P.S.server === 'Player') P.input.tap = true; for (let k = 0; k < 30; k++) P.stepFrame(1 / 60); }); shown = await p.evaluate(() => !document.getElementById('result').hidden); }
  let comment = null; if (shown) { await p.locator('#resStars button[data-v="4"]').tap(); comment = await p.evaluate(() => !document.getElementById('resComment').hidden); }
  const rec = shown ? await p.evaluate(() => ({ sub: document.getElementById('resSub').textContent, by: JSON.stringify(__padel.career.recordBy || {}) })) : {};
  const recOk = /Your record at Beginner: \d+ won, \d+ lost/.test(rec.sub || '') && /beginner/.test(rec.by || '');
  const pass = recOk && pick.shown && pick.n === 4 && pick.sel === 'beginner' && pick.tag && aboveFold && m.mode === 'match' && m.games === 3 && m.quick === 'quick' && m.src === 'playnow' && shown && comment === true && !errs.length;
  console.log(JSON.stringify({ rec, recOk }), JSON.stringify({ aboveFold, m, resultShown: shown, commentBoxAfterRating: comment, errs })); console.log(pass ? 'PASS play now + rating comment' : 'FAIL');
  await b.close(); process.exit(pass ? 0 : 1); })();
