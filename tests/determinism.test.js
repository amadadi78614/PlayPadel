// Same seed + same (state-driven) inputs must give the same match at any frame rate.
// The human player is driven by the game's own auto-play; serves are tapped when due.
// node tests/determinism.test.js [url]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); } catch (e) {} });
  await p.goto(BASE); await p.waitForFunction(() => window.__padel, null, { timeout: 30000 });
  const run = (seed, pattern, maxPoints) => p.evaluate(([seed, pattern, maxPoints]) => {
    const P = __padel, S = P.S; window.__detOpp = window.__detOpp || P.makeOpp([.45, .45]); const opp = window.__detOpp;   // same opponents for every run
    P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp, label: 'Det', seed }); P.setAuto(true);
    const seq = []; let key = '', frames = 0, i = 0, sim = 0;
    const dts = pattern.split(',').map(Number);
    // scripted input is applied per simulation step (not per frame), as a recorded replay would be
    P.setStepHook(() => { if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true; });
    while (!['done', 'menu', 'over'].includes(S.phase) && seq.length < maxPoints && sim < 2000) {
      const d = dts[i++ % dts.length]; P.stepFrame(d); sim += d; frames++;
      const k = S.pP + ':' + S.pC + ':' + S.gP + ':' + S.gC; if (k !== key) { key = k; seq.push(k); }
    }
    P.setStepHook(null);
    return { seq: seq.join(' '), points: seq.length, ball: [P.ball.x, P.ball.y, P.ball.z].map(v => +v.toFixed(6)).join(','), frames };
  }, [seed, pattern, maxPoints]);
  const fpsList = (process.env.FPS || '5,10,15,20,30,45,60,90,120,144').split(',').map(Number);
  const patterns = fpsList.map(f => [f + ' fps', String(1 / f)]);
  patterns.push(['fluctuating 20-144 fps', [1/60, 1/144, 1/20, 1/30, 1/90, 1/60, 1/45, 1/120].join(',')]);
  patterns.push(['stalls (0.4 s freezes)', [1/60, 1/60, 1/60, .4, 1/60, 1/30].join(',')]);
  let pass = true;
  for (const seed of [12345, 987654]) {
    const ref = await run(seed, String(1 / 60), 24);
    console.log(`seed ${seed}: reference 60 fps, ${ref.points} score changes: ${ref.seq.slice(0, 80)}…`);
    for (const [label, pat] of patterns) {
      const r = await run(seed, pat, 24); const same = r.seq === ref.seq;
      pass = pass && same; console.log(`${same ? 'PASS' : 'FAIL'} seed ${seed} ${label}: ${same ? 'identical scoring sequence' : 'DIFFERS: ' + r.seq.slice(0, 80)}`);
    }
    const other = await run(seed + 1, String(1 / 60), 24); console.log(`${other.seq !== ref.seq ? 'PASS' : 'FAIL'} a different seed gives a different match`); pass = pass && other.seq !== ref.seq;
  }
  console.log(errs.length ? 'FAIL page errors ' + errs.slice(0, 2) : 'PASS no page errors'); pass = pass && !errs.length;
  await b.close(); process.exit(pass ? 0 : 1);
})();
