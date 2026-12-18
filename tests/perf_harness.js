// Phase 1 performance harness: plays a real rendered match (the game's own requestAnimationFrame loop,
// draw + animation + render) with a scripted timing player, and reports frame spikes, where the CPU
// time goes, how much garbage is created per second and by which functions.
// SwiftShader renders on the CPU, so absolute GPU-bound frame times here are NOT representative of a real
// device; the CPU-side numbers (simulation, animation, allocations, GC, shader builds) are.
// "mobile" is Chrome device emulation (touch, 844x390 at DPR 3, CPU slowed 4x) - NOT a physical phone test.
// usage: PLAYERS=real|classic DEVICE=desktop|mobile SECONDS=60 node tests/perf_harness.js
const { chromium } = require('playwright');
const PLAYERS = process.env.PLAYERS || 'real', DEVICE = process.env.DEVICE || 'desktop', SECONDS = +(process.env.SECONDS || 60);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
  const mobile = DEVICE === 'mobile';
  const ctx = await b.newContext(mobile ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' } : { viewport: { width: 1366, height: 768 } });
  await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(pl => { try { localStorage.clear(); localStorage.setItem('padel3d.players', pl); localStorage.setItem('padel3d.quality', 'auto'); } catch (e) {} }, PLAYERS === 'real' ? 'real' : 'classic');
  const cdp = await ctx.newCDPSession(p);
  if (mobile) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html?prof'); await p.waitForFunction(() => window.__padel && window.__prof, null, { timeout: 90000 });
  if (PLAYERS === 'real') await p.waitForFunction(() => typeof REAL === 'undefined' || !window.__padel.realStatus || window.__padel.realStatus().ready, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(3000);
  const info = await p.evaluate(() => { const P = __padel, S = P.S;
    P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: 'perf', seed: 7 }); P.setAuto(true);
    let t = 0, nx = 0; P.setStepHook(() => { t += 1 / 120; if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true;
      const c = S.hc; if (S.phase === 'rally' && c && c.ttc <= .14 && c.ttc > .06 && t >= nx) { nx = t + .6; P.swing({ x: 0, power: .6, kind: 'auto' }); } });
    return { real: !!(P.players.Player.mesh && P.players.Player.mesh.real), renderer: P.renderer.getContext().getParameter(P.renderer.getContext().VERSION) }; });
  await p.waitForTimeout(4000);                          // settle: first frames of the match
  await p.evaluate(() => __prof.reset());
  await cdp.send('HeapProfiler.enable');
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  const h0 = await p.evaluate(() => performance.memory.usedJSHeapSize);
  await p.waitForTimeout(SECONDS * 1000);
  const prof = (await cdp.send('HeapProfiler.stopSampling')).profile;
  const r = await p.evaluate(() => { const R = __prof.report(); R.slow = __prof.slow.slice(-12); R.phase = __padel.S.phase; R.points = __padel.S.pointLog.length; R.programs = __padel.renderer.info.programs.length; R.calls = __padel.renderer.info.render.calls; R.tris = __padel.renderer.info.render.triangles; return R; });
  // allocations by function (self size), summed over the sampled profile
  const by = new Map(); let total = 0;
  (function walk(n) { const self = n.selfSize || 0; total += self; const f = n.callFrame, k = (f.functionName || '(anon)') + ' :' + (f.lineNumber + 1) + ' ' + (f.url || '').split('/').pop();
    if (self) by.set(k, (by.get(k) || 0) + self); (n.children || []).forEach(walk); })(prof.head);
  const top = [...by].sort((a, c) => c[1] - a[1]).slice(0, 15).map(([k, v]) => [k, Math.round(v / SECONDS / 1024) + ' KB/s']);
  const out = { players: PLAYERS, device: DEVICE, seconds: SECONDS, ...info, allocKBperSec: Math.round(total / SECONDS / 1024), heapDeltaMB: +(((await p.evaluate(() => performance.memory.usedJSHeapSize)) - h0) / 1e6).toFixed(1), report: r, topAllocators: top, errors: errs.slice(0, 3) };
  console.log(JSON.stringify(out, null, 1));
  if (process.env.OUT) require('fs').writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
  await b.close();
})();
