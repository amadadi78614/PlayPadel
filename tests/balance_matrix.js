// Difficulty test, corrected method (V9 Phase 1 directive):
// the old agents.test.js gave its "timing" agent the game's own movement assist AND a perfect clock
// (it pressed exactly when the true time-to-contact was 0.06-0.14 s). That mixes two skills and makes
// timing look risk-free. Here the two are separate, independent factors:
//   MOVE    auto   = the game's auto-positioning (a player setting)
//           human  = scripted human mover: reacts after a delay, runs with the stick to where it thinks
//                    the ball will be, with position error; no auto-positioning
//   ASSIST  on/off = settings.assist (extra reach, step-in pull, return-of-serve help)
//   TIMING  sigma  = human timing error: the press lands at the true contact time +- Normal(0, sigma);
//                    the decision is made once per incoming ball, after a reaction delay
// Each cell reports wins, points, how often you were in reach at contact (movement skill) and the
// quality of your presses (timing skill), so the effect of each can be seen on its own.
// usage: node tests/balance_matrix.js [matchesPerCell=10] [levels=club,regional,pro] [moves=auto,human] [assist=1,0] [sigmas=.03,.07,.12]
const { chromium } = require('playwright');
const N = +(process.argv[2] || 10), LEVELS = (process.argv[3] || 'club,regional,pro').split(','), MOVES = (process.argv[4] || 'auto,human').split(','),
  ASSISTS = (process.argv[5] || '1,0').split(','), SIGMAS = (process.argv[6] || '.03,.07,.12').split(',').map(Number);
const BANDS = { club: [.12, .38], regional: [.30, .58], pro: [.70, .95] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 640, height: 300 } }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); localStorage.setItem('padel3d.quality', 'low'); } catch (e) {} });
  await p.goto(process.env.BASE || 'http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel, null, { timeout: 30000 });
  const rows = [];
  for (const lvl of LEVELS) for (const move of MOVES) for (const assist of ASSISTS) for (const sigma of SIGMAS) {
    const r = await p.evaluate(async ([band, N, move, assist, sigma]) => {
      const P = __padel, S = P.S, inp = P.input, A = { matches: 0, won: 0, ptsWon: 0, ptsLost: 0, chances: 0, reached: 0, presses: 0, q: { perfect: 0, good: 0, early: 0, late: 0 }, yourShots: 0, errors: 0, stalled: 0 };
      let rs = 12345 + Math.round(sigma * 1000) + (move === 'human' ? 7 : 0) + +assist * 3; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
      const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
      P.settings.assist = assist;
      for (let m = 0; m < N; m++) {
        const opp = P.makeOpp(band); opp.ratings = [band[0] + (band[1] - band[0]) * ((m * .37) % 1), band[0] + (band[1] - band[0]) * ((m * .61 + .3) % 1)];   // spread evenly over the band, same in every cell
        P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp, label: '', seed: 2000 + m }); P.setAuto(move === 'auto');
        let shotKey = '', pressAt = -1, seenAt = -1, aimX = 0, aimZ = 0, errT = 0, lastDist = null, lastTtc = null, counted = false;
        const me = P.players.Player, reach = () => P.me().reach + (assist === '1' ? .1 : 0);
        P.setStepHook(() => {
          if (S.phase === 'serveWait' && S.server === 'Player') inp.tap = true;
          const settle = () => { if (pressAt >= 0 && !counted && lastDist != null) { counted = true; if (lastDist <= reach()) A.reached++; } };   // last live estimate before the ball was hit or passed
          if (S.phase !== 'rally') { settle(); inp.mx = inp.mz = 0; return; }
          const c = S.hc, key = S.rally.shots + ':' + S.rally.lastHit;
          if (key !== shotKey) { settle(); shotKey = key; seenAt = S.simT; pressAt = -1; counted = false; lastTtc = null; aimX = gauss() * .35; aimZ = gauss() * .35; }
          // timing: the press lands when the ball is LEAD (0.1 s) from contact plus a per-ball error e ~ Normal(0, sigma),
          // judged on the live estimate (as a person tracks the ball), after a 0.2 s reaction to the new shot
          if (c && S.rally.lastHit === 'C' && pressAt < 0 && S.simT - seenAt > .2) { pressAt = 0; errT = gauss() * sigma; A.chances++; lastDist = null; }
          if (c && S.rally.lastHit === 'C') { lastDist = c.dist; lastTtc = c.ttc; }
          if (pressAt === 0 && c && c.ttc <= .1 + errT) { pressAt = 1e9; P.swing({ x: 0, power: .45, kind: 'auto' }); A.presses++; if (A.q[inp.quality] != null) A.q[inp.quality]++; }
          // movement result: was the ball within your reach at the predicted contact moment (last live estimate before it arrived)
          // movement: a human with the stick, 0.25 s reaction, aiming beside the predicted contact with position error
          if (move === 'human') { let tx, tz;
            if (c && S.rally.lastHit === 'C' && S.simT - seenAt > .25) { tx = c.x - .35 + aimX; tz = c.z + .25 + aimZ; }
            else { tx = me.home ? me.home[0] : 2.5; tz = S.rally.lastHit === 'P' ? 5.5 : 8.2; }
            const dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz); if (d < .15) { inp.mx = inp.mz = 0; } else { const k = Math.min(1, d / .6); inp.mx = dx / d * k; inp.mz = dz / d * k; } }
        });
        const pts0 = 0; let sim = 0; const s0 = { yourShots: 0 };
        while (!['done', 'menu'].includes(S.phase) && sim < 3000) { P.stepFrame(1 / 30); sim += 1 / 30; }
        P.setStepHook(null); inp.mx = inp.mz = 0;
        if (!['done', 'menu'].includes(S.phase)) { A.stalled++; S.phase = 'done'; continue; }
        A.matches++; if (S.gP > S.gC) A.won++; A.ptsWon += S.stats.ptsWon || 0; A.ptsLost += S.stats.ptsLost || 0; A.yourShots += S.stats.yourShots || 0; A.errors += S.stats.errors || 0;
        await new Promise(r => setTimeout(r, 0));
      }
      P.settings.assist = '1'; return A;
    }, [BANDS[lvl], N, move, assist, sigma]);
    const pc = (a, b) => Math.round(100 * a / Math.max(1, b));
    const row = { level: lvl, move, assist, sigmaMs: Math.round(sigma * 1000), matches: r.matches, winPct: pc(r.won, r.matches), ptPct: pc(r.ptsWon, r.ptsWon + r.ptsLost),
      reachedPct: pc(r.reached, r.chances), cleanPressPct: pc(r.q.perfect + r.q.good, r.presses), perfectPct: pc(r.q.perfect, r.presses), earlyPct: pc(r.q.early, r.presses), latePct: pc(r.q.late, r.presses),
      yourShotsPerMatch: +(r.yourShots / Math.max(1, r.matches)).toFixed(1), yourErrorsPerMatch: +(r.errors / Math.max(1, r.matches)).toFixed(1), stalled: r.stalled };
    rows.push(row);
    console.log(`${lvl.padEnd(8)} move=${move.padEnd(5)} assist=${assist} timing±${String(row.sigmaMs).padStart(3)}ms | won ${String(row.winPct).padStart(3)}%  points ${String(row.ptPct).padStart(3)}% | balls near you that were in reach ${String(row.reachedPct).padStart(3)}% | presses clean ${String(row.cleanPressPct).padStart(3)}% (perfect ${row.perfectPct}%, early ${row.earlyPct}%, late ${row.latePct}%) | your shots ${row.yourShotsPerMatch}, errors ${row.yourErrorsPerMatch}${row.stalled ? ' STALLED ' + row.stalled : ''}`);
  }
  require('fs').writeFileSync(process.env.OUT || __dirname + '/balance_matrix.json', JSON.stringify({ N, rows, errors: errs.slice(0, 3) }, null, 1));
  if (errs.length) console.log('page errors:', errs.slice(0, 2));
  await b.close();
})();
