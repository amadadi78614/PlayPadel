// Section 9/10: does better play win more, and how much does the human actually play?
// Accelerated (no rendering), real simulation via stepFrame + per-step scripted input.
// node tests/agents.test.js [matchesPerCell] [levels] [agents]
const { chromium } = require('playwright');
const N = +(process.argv[2] || 10);
const LEVELS = (process.argv[3] || 'club,regional,pro').split(',');
const AGENTS = (process.argv[4] || 'passive,spam,random,basic,timing,tactical').split(',');
const BANDS = { club: [.12, .38], regional: [.30, .58], pro: [.70, .95] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript((OWN) => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); localStorage.setItem('padel3d.quality', 'low'); localStorage.setItem('padel3d.partnerOwn', OWN); } catch (e) {} }, process.env.PARTNER_OWN || '1');
  await p.goto(process.env.BASE || 'http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel, null, { timeout: 30000 });
  const out = [];
  for (const lvl of LEVELS) for (const agent of AGENTS) {
    const r = await p.evaluate(async ([agent, band, N]) => {
      const P = __padel, S = P.S, inp = P.input, agg = { matches: 0, won: 0, stalled: 0, ptsWon: 0, ptsLost: 0, yourShots: 0, partnerShots: 0, winners: 0, partnerWinners: 0, errors: 0, ralliesPlayed: 0, ralliesNoYou: 0, leftForYou: 0, rallyShots: 0, invalid: 0 };
      let rngA = 99991; const ar = () => (rngA = (rngA * 16807) % 2147483647) / 2147483647;    // agent's own random stream
      for (let m = 0; m < N; m++) {
        const opp = P.makeOpp(band);
        P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp, label: '', seed: 1000 + m });
        P.setAuto(['basic', 'timing', 'tactical'].includes(agent));      // these use the game's own positioning assist (a player setting)
        let t = 0, next = 0, moveT = 0;
        P.setStepHook(() => {
          t += 1 / 120;
          if (S.phase === 'serveWait' && S.server === 'Player') inp.tap = true;
          if (S.phase !== 'rally') return;
          const c = S.hc;
          if (agent === 'spam') { if (t >= next) { next = t + .3; P.swing({ x: 0, power: .3, kind: 'auto' }); } }
          else if (agent === 'random') { if (t >= moveT) { moveT = t + .5; inp.mx = ar() * 2 - 1; inp.mz = ar() * 2 - 1; } if (t >= next) { next = t + .2 + ar() * .8; P.swing({ x: ar() * 2 - 1, power: ar(), kind: ['auto', 'lob', 'drive'][Math.floor(ar() * 3)] }); } }
          else if (agent === 'basic') { if (c && c.ttc < .5 && t >= next) { next = t + .6; P.swing({ x: 0, power: .3, kind: 'auto' }); } }
          else if (agent === 'timing' || agent === 'tactical') {
            if (c && c.ttc <= .14 && c.ttc > .06 && t >= next) { next = t + .6;
              let aim = { x: 0, power: .4, kind: 'auto' };
              if (agent === 'tactical') { const opps = [P.players['CPU Left'], P.players['CPU Right']], atNet = opps.every(o => Math.abs(o.z) < 5);
                const gapX = opps.reduce((a, o) => a + o.x, 0) / 2 > 0 ? -.8 : .8;
                aim = atNet ? { x: gapX * .6, power: .5, kind: 'lob' } : { x: gapX, power: .6, kind: 'auto' }; }
              P.swing(aim); } }
        });
        let sim = 0, lastK = -1, since = 0, maxSince = 0;
        while (!['done', 'menu'].includes(S.phase) && sim < 3000) { P.stepFrame(1 / 30); sim += 1 / 30;
          const k = S.pP + S.pC + 10 * (S.gP + S.gC); if (k !== lastK) { lastK = k; since = 0; } else { since += 1 / 30; maxSince = Math.max(maxSince, since); } }
        agg.maxNoPointSec = Math.max(agg.maxNoPointSec || 0, Math.round(maxSince)); agg.maxMatchSec = Math.max(agg.maxMatchSec || 0, Math.round(sim));
        if (!['done', 'menu'].includes(S.phase)) (agg.stallInfo = agg.stallInfo || []).push({ m, phase: S.phase, score: S.pP + '-' + S.pC + ' ' + S.gP + '-' + S.gC, sim: Math.round(sim), noPointFor: Math.round(since), ball: [P.ball.x, P.ball.y, P.ball.z].map(v => +v.toFixed(2)), rally: S.rally.shots, toss: !!S.toss });
        P.setStepHook(null);
        if (!['done', 'menu'].includes(S.phase)) { agg.stalled++; S.phase = 'done'; continue; }
        agg.matches++; if (S.gP > S.gC) agg.won++; if (!P.isValidMatchScore(S.gP, S.gC, 3)) agg.invalid++;
        for (const k of ['ptsWon', 'ptsLost', 'yourShots', 'partnerShots', 'winners', 'partnerWinners', 'errors', 'ralliesPlayed', 'ralliesNoYou', 'leftForYou', 'rallyShots']) agg[k] += S.stats[k] || 0;
        await new Promise(r => setTimeout(r, 0));
      }
      return agg;
    }, [agent, BANDS[lvl], N]);
    const row = { level: lvl, agent, ...r, winPct: Math.round(100 * r.won / Math.max(1, r.matches)), ptPct: Math.round(100 * r.ptsWon / Math.max(1, r.ptsWon + r.ptsLost)),
      youShare: Math.round(100 * r.yourShots / Math.max(1, r.yourShots + r.partnerShots)), noYouRallies: Math.round(100 * r.ralliesNoYou / Math.max(1, r.ralliesPlayed)), avgRally: +(r.rallyShots / Math.max(1, r.ralliesPlayed)).toFixed(1) };
    out.push(row); console.log(`${lvl.padEnd(9)} ${agent.padEnd(9)} won ${row.won}/${row.matches} (${row.winPct}%)  points ${row.ptPct}%  your share of team shots ${row.youShare}%  rallies without you ${row.noYouRallies}%  avg rally ${row.avgRally}  your winners ${r.winners} / errors ${r.errors}  partner winners ${r.partnerWinners}  stalled ${r.stalled} invalid ${r.invalid} longest-no-point ${r.maxNoPointSec}s longest-match ${r.maxMatchSec}s${r.stallInfo ? ' STALL ' + JSON.stringify(r.stallInfo) : ''}`);
  }
  require('fs').writeFileSync(__dirname + '/agents_results.json', JSON.stringify(out, null, 1));
  if (errs.length) console.log('page errors:', errs.slice(0, 2));
  await b.close();
})();
