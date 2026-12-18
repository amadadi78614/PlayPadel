// CPU cost of one frame at 60 fps (simulation + animation + draw + render submit), measured frame by frame
// in a tight loop so a slow software GPU does not hide the CPU spikes. GC pauses show up as outliers.
// usage: PLAYERS=real|classic DEVICE=desktop|mobile node tests/perf_cpu.js   (mobile = 4x CPU throttle emulation)
const { chromium } = require('playwright');
const PLAYERS = process.env.PLAYERS || 'real', DEVICE = process.env.DEVICE || 'desktop', SEC = +(process.env.SEC || 60);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
  const mobile = DEVICE === 'mobile';
  const ctx = await b.newContext(mobile ? { viewport: { width: 480, height: 222 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 480, height: 270 } });
  await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(pl => { try { localStorage.clear(); localStorage.setItem('padel3d.players', pl); localStorage.setItem('padel3d.quality', 'medium'); } catch (e) {} }, PLAYERS);
  const cdp = await ctx.newCDPSession(p);
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel, null, { timeout: 90000 });
  if (PLAYERS === 'real') await p.waitForFunction(() => __padel.REAL().ready || __padel.REAL().failed, null, { timeout: 90000 });
  if (mobile) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('HeapProfiler.enable');
  const start = () => p.evaluate(() => { const P = __padel, S = P.S;
    P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: 'perf', seed: 7 }); P.setAuto(true);
    let t = 0, nx = 0; P.setStepHook(() => { t += 1 / 120; if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true;
      const c = S.hc; if (S.phase === 'rally' && c && c.ttc <= .14 && c.ttc > .06 && t >= nx) { nx = t + .6; P.swing({ x: 0, power: .6, kind: 'auto' }); } });
    for (let i = 0; i < 120; i++) { P.stepFrame(1 / 60); P.draw(1 / 60); P.renderer.render(P.scene, P.camera); }
    return !!P.players.Player.mesh.J.real; });
  const real = await start();
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  const r = await p.evaluate(async (SEC) => { const P = __padel, S = P.S, n = SEC * 60, f = new Float64Array(n), sim = new Float64Array(n), anim = new Float64Array(n), sub = new Float64Array(n);
    const gl = P.renderer.getContext(); let progs0 = P.renderer.info.programs.length;
    for (let i = 0; i < n; i++) { const a = performance.now(); P.stepFrame(1 / 60); const b = performance.now(); P.draw(1 / 60); const c = performance.now(); P.renderer.render(P.scene, P.camera); const d = performance.now();
      sim[i] = b - a; anim[i] = c - b; sub[i] = d - c; f[i] = d - a;
      if (i % 30 === 29) { gl.finish(); await new Promise(r => setTimeout(r, 0)); } }   // drain the GPU queue off the clock, let timers run
    const q = (x, p) => { const s = Float64Array.from(x).sort(); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };
    const st = x => ({ p50: q(x, .5), p95: q(x, .95), p99: q(x, .99), max: q(x, 1) });
    let tri = 0, calls = 0; const by = {}; P.scene.traverse(o => { if (!o.isMesh || !o.visible) return; let v = o; while (v.parent && v.parent !== P.scene) v = v.parent; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
      const k = v.name || v.type + (v.userData.kind ? ':' + v.userData.kind : ''); by[k] = (by[k] || 0) + t; tri += t; calls++; });
    return { frames: n, frameCPU: st(f), sim: st(sim), anim: st(anim), submit: st(sub), over8ms: [...f].filter(x => x > 8).length, over16ms: [...f].filter(x => x > 16.7).length,
      newPrograms: P.renderer.info.programs.length - progs0, drawCalls: P.renderer.info.render.calls, trianglesRendered: P.renderer.info.render.triangles, meshTris: Math.round(tri), meshes: calls,
      heavy: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + Math.round(v / 1000) + 'k'), points: S.pointLog.length, phase: S.phase }; }, SEC);
  const prof = (await cdp.send('HeapProfiler.stopSampling')).profile; const by = new Map(); let total = 0;
  (function walk(n) { const s = n.selfSize || 0; total += s; const f = n.callFrame, k = (f.functionName || '(anon)') + ':' + (f.lineNumber + 1) + ' ' + (f.url || '').split('/').pop().replace(/\?.*/, ''); if (s) by.set(k, (by.get(k) || 0) + s); (n.children || []).forEach(walk); })(prof.head);
  const out = { players: PLAYERS, realLoaded: real, device: DEVICE + (mobile ? ' (emulated: 844x390 touch, CPU 4x slower; not a physical phone)' : ' (small canvas: GPU fill not measured)'), gameSeconds: SEC, ...r,
    allocKBperGameSec: Math.round(total / SEC / 1024), topAllocators: [...by].sort((a, c) => c[1] - a[1]).slice(0, 12).map(([k, v]) => k + ' ' + Math.round(v / SEC / 1024) + 'KB/s'), errors: errs.slice(0, 3) };
  console.log(JSON.stringify(out, null, 1)); if (process.env.OUT) require('fs').writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
  await b.close();
})();
