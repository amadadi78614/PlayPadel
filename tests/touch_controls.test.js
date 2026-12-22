// Phone controls in mobile emulation (touch events through Chrome's input pipeline; NOT a physical phone):
// footwork help on by default, a drag on the left moves you, a quick tap on the left or right hits,
// the parked joystick is hidden, the controls legend shows.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); localStorage.setItem('padel3d.quality', 'low'); });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
  const cdp = await ctx.newCDPSession(p);
  const touch = async (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const res = {}; await p.evaluate(() => { window.__ev = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(t, e => window.__ev.push(t + ':' + e.pointerId + ':' + Math.round(e.clientX) + ':' + (e.target.id || e.target.tagName) + ':' + Math.round(e.timeStamp) + '/' + Math.round(performance.now())), true); });
  res.defaults = await p.evaluate(() => ({ controls: __padel.settings.controls, footworkHelp: __padel.settings.auto }));
  await p.evaluate(() => { const P = __padel; P.settings.auto = '0'; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.4, .5]), label: '', seed: 5 }); });
  await p.waitForTimeout(400);
  res.joystickHiddenUntilTouched = await p.evaluate(() => getComputedStyle(document.getElementById('joy')).opacity === '0');
  res.legendShown = await p.evaluate(() => getComputedStyle(document.getElementById('legend')).display !== 'none');
  // put a rally in progress and freeze the ball far away so nothing else moves you
  await p.evaluate(() => { const P = __padel, S = P.S; S.phase = 'rally'; Object.assign(S.rally, { active: true, lastHit: 'P', hitter: 'Player', bounces: 0, serveState: 2, shots: 2 }); P.setAuto(false); const me = P.players.Player; me.x = 0; me.z = 7.5; me.target = null;
    window.__x0 = me.x; Object.assign(P.ball, { x: 0, y: 4, z: -8, vx: 0, vy: 0, vz: 0 }); });
  await touch('touchStart', [[150, 250]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[150 + i * 8, 250]]); await p.waitForTimeout(40); }
  await p.waitForTimeout(400); res.dragLeftMovedRight = await p.evaluate(() => +(__padel.players.Player.x - window.__x0).toFixed(2)); await touch('touchEnd', []);
  // quick taps start a swing (left side and right side)
  for (const [name, x] of [['tapLeftSwings', 150], ['tapRightSwings', 700]]) {
    await p.evaluate(() => { const P = __padel, S = P.S; S.phase = 'rally'; Object.assign(S.rally, { active: true, lastHit: 'P', hitter: 'Player', bounces: 0, serveState: 2, shots: 2, swings: 0 }); Object.assign(P.ball, { x: 0, y: 6, z: -8, vx: 0, vy: 3, vz: 0 }); P.input.swingT = 0; P.players.Player.swing = 0; });
    await Promise.all([touch('touchStart', [[x, 220]]), touch('touchEnd', [])]); await p.waitForTimeout(50);
    res[name] = await p.evaluate(() => __padel.S.rally.swings > 0); }
  res.ev = await p.evaluate(() => window.__ev.slice(-8).join(' ') + ' joyId=' + __padel.input.joyId + ' swingT=' + __padel.input.swingT + ' GS=' + JSON.stringify(__padel.GS()) + ' phase=' + __padel.S.phase); console.log(JSON.stringify(res), errs.length ? 'ERR ' + errs[0] : '');
  const ok = res.defaults.controls === 'stick' && res.defaults.footworkHelp === '1' /* owner 22 Dec: swipe play (game runs you) is the default; joystick mode tested below with it off */ && res.joystickHiddenUntilTouched && res.legendShown && res.dragLeftMovedRight > .3 && res.tapLeftSwings && res.tapRightSwings && !errs.length;
  console.log(ok ? 'PASS phone controls (emulated touch)' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
