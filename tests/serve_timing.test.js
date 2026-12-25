// Taps use Playwright's touchscreen (real touch pipeline). The held-finger case uses raw CDP touch
// events. (A raw CDP touch fired within ms of setting serveStart can carry an earlier timestamp
// than the page clock: a synthetic-event artefact, not reachable by a human tap.)
// Section 12: a tap any time after the serve prompt appears must start the serve; a touch that
// began during the previous point must not. Real touch events (CDP), real frame loop.
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.auto_reset_v10', '1'); localStorage.setItem('padel3d.auto', '0');   /* joystick + tap controls (swipe play is the default since e2528e1) */ localStorage.setItem('padel3d.players', 'classic'); localStorage.setItem('padel3d.start', 'serve'); localStorage.setItem('padel3d.quality', 'low'); } catch (e) {} });
  await p.goto(BASE); await p.waitForFunction(() => window.__padel, null, { timeout: 30000 });
  const cdp = await ctx.newCDPSession(p); let pass = true;
  const touch = async (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 600, y: 200 }] });
  const setup = () => p.evaluate(() => { const P = __padel, S = P.S; P.settings.start = 'serve'; P.settings.first = 'player';
    P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.4, .5]), label: '' }); P.setAuto(false);
    return { phase: S.phase, server: S.server, controls: P.settings.controls }; });
  const info = await setup(); console.log('setup', JSON.stringify(info));
  for (const delay of (process.env.DELAYS || '0,50,100,200,300,399,400,401,500,750').split(',').map(Number)) {
    await setup(); await p.evaluate(() => { __padel.S.serveStart = performance.now(); });
    await p.waitForTimeout(delay); await p.touchscreen.tap(600, 200); await p.waitForTimeout(150);
    const r = await p.evaluate(() => ({ phase: __padel.S.phase, toss: !!__padel.S.toss }));
    const ok = r.toss || r.phase !== 'serveWait'; pass = pass && ok; console.log(`${ok ? 'PASS' : 'FAIL'} tap ${delay} ms after the serve prompt: ${ok ? 'serve started' : 'ignored'} (${JSON.stringify(r)})`);
  }
  // a finger already down before the prompt (left over from the previous point) must not serve
  await setup(); await touch('touchStart'); await p.waitForTimeout(300); await p.evaluate(() => { __padel.S.serveStart = performance.now() + 1; }); await p.waitForTimeout(60); await touch('touchEnd'); await p.waitForTimeout(150);
  let r = await p.evaluate(() => ({ phase: __padel.S.phase, toss: !!__padel.S.toss }));
  let ok = !r.toss && r.phase === 'serveWait'; pass = pass && ok; console.log(`${ok ? 'PASS' : 'FAIL'} touch begun before the prompt is ignored (${JSON.stringify(r)})`);
  // double tap and rapid taps start exactly one serve
  await setup(); await p.evaluate(() => { __padel.S.serveStart = performance.now(); }); const seen = []; const t0r = Date.now();
  for (let i = 0; i < 4; i++) { await p.touchscreen.tap(600, 200); seen.push(await p.evaluate(() => (__padel.S.toss ? 'toss@' + __padel.S.toss.t.toFixed(2) : 'none'))); }
  console.log('   rapid taps, toss state after each tap:', seen.join(' '), '(' + (Date.now() - t0r) + ' ms real time)');
  // read at once: in Simple controls an unhit toss bounces twice and resets ('Tap to bounce again'), by design
  r = await p.evaluate(() => ({ phase: __padel.S.phase, toss: !!__padel.S.toss, faults: __padel.S.faults }));
  ok = seen[0].startsWith('toss') && r.faults === 0 && r.phase === 'serveWait';   // first tap bounces the ball; extra taps never fault or double-serve pass = pass && ok; console.log(`${ok ? 'PASS' : 'FAIL'} four rapid taps start one serve, no fault (${JSON.stringify(r)})`);
  console.log(errs.length ? 'FAIL page errors ' + errs[0] : 'PASS no page errors'); pass = pass && !errs.length;
  await b.close(); process.exit(pass ? 0 : 1);
})();
