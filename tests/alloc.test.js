// Allocation rate during a match: memory thrown away per second causes garbage-collection pauses (stutters).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage(); await p.addInitScript(pl => { try { localStorage.clear(); localStorage.setItem('padel3d.players', pl); } catch (e) {} }, process.env.PLAYERS || 'classic');
  await p.goto((process.env.BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__padel, null, { timeout: 90000 });
  const r = await p.evaluate(async () => {
    const P = __padel, S = P.S; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: 'A', seed: 3 }); P.setAuto(true);
    let t = 0, nx = 0; P.setStepHook(() => { t += 1 / 120; if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true; const c = S.hc; if (S.phase === 'rally' && c && c.ttc <= .14 && c.ttc > .06 && t >= nx) { nx = t + .6; P.swing({ x: 0, power: .6, kind: 'auto' }); } });
    // drive frames directly (deterministic, independent of GPU speed): 60 game-seconds at 60 fps
    const frame = () => { P.stepFrame(1 / 60); P.renderer.render(P.scene, P.camera); };
    for (let i = 0; i < 120; i++) frame(); gc(); const m0 = performance.memory.usedJSHeapSize; let peak = m0, drops = 0, prev = m0, allocated = 0;
    for (let i = 0; i < 1200; i++) { frame(); const m = performance.memory.usedJSHeapSize; if (m < prev) { drops++; } else allocated += m - prev; prev = m; }
    P.setStepHook(null);
    return { gameSeconds: 20, allocatedMB: +(allocated / 1e6).toFixed(1), perSecondKB: Math.round(allocated / 20 / 1e3), gcEvents: drops, points: S.pointLog.length };
  });
  console.log(JSON.stringify(r)); await b.close();
})();
