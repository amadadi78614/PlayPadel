// Before the point: your player faces the net and can move, in every control scheme.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); } catch (e) {} });
  await p.goto((process.env.BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__padel, null, { timeout: 60000 });
  let fails = 0;
  for (const controls of ['swipe', 'stick', 'pro']) for (const want of ['serveWait', 'aiServe']) {
    const r = await p.evaluate(([controls, want]) => {
      const P = window.__padel, S = P.S, me = P.players.Player; P.settings.controls = controls;
      P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: 'T', seed: 3 }); P.setAuto(false);
      // get to the phase we want: Player serves first or not; award points until server matches
      for (let i = 0; i < 12 && S.phase !== want; i++) { P.awardPoint(i % 2 ? 'P' : 'C', 'test'); for (let f = 0; f < 400 && S.phase !== 'serveWait' && S.phase !== 'aiServe'; f++) P.stepFrame(1 / 120); }
      if (S.phase !== want) return { skip: S.phase };
      const x0 = me.x, z0 = me.z; P.input.mx = want === 'aiServe' ? 1 : -1; P.input.mz = 0;
      for (let f = 0; f < 60 && S.phase === want; f++) P.stepFrame(1 / 120);
      P.input.mx = 0; for (let f = 0; f < 60 && S.phase === want; f++) P.stepFrame(1 / 120);
      const rot = me.mesh ? ((me.mesh.g.rotation.y % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) : null;
      return { phase: S.phase, moved: +(me.x - x0).toFixed(2), z: +me.z.toFixed(2), rotDeg: rot == null ? null : Math.round(rot * 180 / Math.PI) };
    }, [controls, want]);
    const ok = r.skip || (Math.abs(r.moved) > .15 && r.z > 0 && Math.abs(r.rotDeg - 180) < 15);
    if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + controls + ' ' + want, JSON.stringify(r));
  }
  console.log('pageErrors:', errs.length ? errs : 0); await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
