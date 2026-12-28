// Owner 28 Dec: graphics step down between points when a device can't keep up (Graphics: Auto), and back up when it copes.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'ok   ' : 'FAIL ') + m); };
  const p = await (await b.newContext({ viewport: { width: 900, height: 420 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  await p.addInitScript(() => { if (!sessionStorage.i) { localStorage.clear(); localStorage.setItem('padel3d.diffPicked', '1'); localStorage.setItem('padel3d.rated', '1'); sessionStorage.i = 1; } window.requestAnimationFrame = () => 0; });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel && window.__lite); await p.waitForTimeout(3500);
  await p.evaluate(() => __padel.playNowAt('intermediate')); await p.waitForFunction(() => __padel.inMatch());
  const run = (dt, secs) => p.evaluate(([dt, secs]) => { const P = __padel, L = window.__lite; P.setAuto(true); const out = [];
    for (let t = 0; t < secs; t += dt) { if (P.S.phase === 'serveWait' && P.S.server === 'Player') P.input.tap = true; P.stepFrame(Math.min(dt, 1 / 30)); L.tick(dt); if (P.S.settled) break; }
    return { level: L.level, pending: L.pending, ratio: P.renderer.getPixelRatio(), last: L.last, stored: localStorage.getItem('padel3d.lite') }; }, [dt, secs]);
  const r0 = await p.evaluate(() => ({ level: __lite.level, ratio: __padel.renderer.getPixelRatio() }));
  ok(r0.level === 0, 'starts at full detail: ' + JSON.stringify(r0));
  const slow = await run(1 / 12, 60);
  ok(slow.level >= 2, 'slow device steps down: ' + JSON.stringify(slow));
  ok(slow.ratio < r0.ratio * .8, 'resolution lowered ' + r0.ratio + ' -> ' + slow.ratio);
  ok(slow.stored === String(slow.level), 'level remembered on the device');
  const frozen = await p.evaluate(() => { let glow = 0, seats = 0; __padel.scene.traverse(o => { if (o.name === 'arena-flood-glow' && o.visible) glow++; if (/arena-seat-/.test(o.name) && o.visible) seats++; }); return { glow, seats }; });
  ok(frozen.glow === 0, 'floodlight glow off at level ' + slow.level + ': ' + JSON.stringify(frozen));
  const fast = await run(1 / 60, 140);
  ok(fast.level < slow.level, 'fast device steps back up: ' + slow.level + ' -> ' + fast.level + ' ' + JSON.stringify(fast.last));
  // manual quality: no adjusting
  const man = await p.evaluate(() => { document.querySelector('.seg[data-key="quality"] button[data-v="high"]').click(); return { ratio: __padel.renderer.getPixelRatio(), lvl: __lite.level }; });
  const manRun = await run(1 / 12, 30);
  ok(manRun.ratio >= man.ratio && manRun.pending === null, 'Graphics: High is left alone: ' + JSON.stringify(manRun));
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAIL lite graphics' : 'PASS lite graphics'); await b.close(); process.exit(fails.length ? 1 : 0); })();
