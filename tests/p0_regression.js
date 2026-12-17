// PlayPadel P0 regression tests. Run: node tests/p0_regression.js [baseUrl]
// Drives the real per-frame path (stepFrame) in Chromium with software WebGL.
// Test-only: uses window.__padel; never touches production data (online features are
// blocked by routing all non-local requests to an error).
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/index.html';
const results = []; const ok = (name, pass, info) => { results.push({ name, pass, info }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info ? '  — ' + info : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 } });
  await ctx.route(u => !/127\.0\.0\.1|localhost/.test(u.host), r => r.abort());   // no production calls
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForFunction(() => window.__padel, null, { timeout: 30000 });
  const quick = () => page.evaluate(() => { const P = __padel; P.startMatch({ mode: 'quick', partner: 'lerato', games: 3, opp: P.makeOpp([.4, .5]), label: 'Test' }); P.setAuto(true); });
  // make sure a valid partner id is used
  await page.evaluate(() => { const P = __padel; window.__pid = P.career.partner; });
  const start = (mode) => page.evaluate((mode) => { const P = __padel; P.startMatch({ mode, partner: P.career.partner, games: 3, opp: P.makeOpp([.4, .5]), label: 'Test' }); P.setAuto(true); }, mode);

  // 1. timers clear in real time at every frame rate, for every effect
  for (const fps of [30, 60, 90, 120, 144]) {
    for (const [label, hs, sm] of [['normal', 0, 0], ['perfect', 0, .22], ['human smash', .07, 0], ['AI smash', .04, 0], ['super', .12, .7]]) {
      await start('quick');
      const r = await page.evaluate(([fps, hs, sm]) => { const P = __padel, S = P.S; S.hitstop = hs; S.slowmo = sm; let t = 0; const d = 1 / fps;
        while ((S.hitstop > 0 || S.slowmo > 0) && t < 5) { P.stepFrame(d); t += d; }
        return { t, hs: S.hitstop, sm: S.slowmo, scale: P.timeScale() }; }, [fps, hs, sm]);
      const expect = Math.max(hs, sm);
      ok(`timers clear @${fps}fps: ${label}`, r.hs === 0 && r.sm === 0 && r.scale === 1 && r.t <= expect + 2 / fps + 1e-9, `cleared after ${r.t.toFixed(3)}s (effect ${expect}s)`);
    }
  }
  // 2. repeated / rapid effects never compound or go negative/NaN
  await start('quick');
  let r = await page.evaluate(() => { const P = __padel, S = P.S; let bad = 0;
    for (let i = 0; i < 200; i++) { S.hitstop = Math.max(S.hitstop, .07); S.slowmo = Math.max(S.slowmo, .7); P.stepFrame(1 / 60); if (!(S.hitstop >= 0) || !(S.slowmo >= 0)) bad++; }
    let t = 0; while ((S.hitstop > 0 || S.slowmo > 0) && t < 5) { P.stepFrame(1 / 60); t += 1 / 60; } S.hitstop = NaN; S.slowmo = undefined; P.stepFrame(1 / 60);
    return { bad, t, nan: [S.hitstop, S.slowmo] }; });
  ok('rapid repeated smashes never compound', r.bad === 0 && r.t <= .72, `settled ${r.t.toFixed(2)}s after last effect`);
  ok('NaN/undefined timers recover to 0', r.nan[0] === 0 && r.nan[1] === 0);
  // 3. pause during slow-motion freezes timers; resume continues
  await start('quick');
  r = await page.evaluate(() => { const P = __padel, S = P.S; S.slowmo = .5; P.togglePause(); for (let i = 0; i < 120; i++) P.stepFrame(1 / 60); const paused = S.slowmo; P.togglePause(); for (let i = 0; i < 60; i++) P.stepFrame(1 / 60); return { paused, after: S.slowmo }; });
  ok('pause during slow-motion holds timer, resume finishes it', r.paused === .5 && r.after === 0, JSON.stringify(r));
  // 4. restart during hitstop resets transient timing
  r = await page.evaluate(() => { const P = __padel, S = P.S; S.hitstop = 9; S.slowmo = 9; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.4, .5]), label: 'T' }); return [S.hitstop, S.slowmo]; });
  ok('new match resets hitstop and slow-motion', r[0] === 0 && r[1] === 0);
  // 5. background: a huge frame gap is clamped by frame(); stepFrame with bad dt is ignored
  r = await page.evaluate(() => { const P = __padel, S = P.S; const t0 = S.simT; P.stepFrame(NaN); P.stepFrame(-1); P.stepFrame(Infinity); return S.simT === t0; });
  ok('invalid frame times are ignored', r);

  // 6. full auto-played matches through the real frame loop complete, at several frame rates, with smashes
  for (const [fps, mode] of [[30, 'quick'], [60, 'quick'], [144, 'quick'], [60, 'quick'], [60, 'quick']]) {
    await start(mode);
    r = await page.evaluate((fps) => { const P = __padel, S = P.S; let smashes = 0, sim = 0, maxStuck = 0, lastPts = -1, since = 0, bad = 0; const d = 1 / fps;
      while (!['done', 'menu'].includes(S.phase) && sim < 1800) { const hs = S.hitstop; if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true; P.stepFrame(d); sim += d; if (S.hitstop > hs) smashes++;
        const pts = S.pP + S.pC + 10 * (S.gP + S.gC); if (pts !== lastPts) { lastPts = pts; since = 0; } else { since += d; maxStuck = Math.max(maxStuck, since); }
        if (![P.ball.x, P.ball.y, P.ball.z].every(Number.isFinite)) bad++; }
      return { phase: S.phase, sim: Math.round(sim), score: S.gP + '-' + S.gC, smashes, maxStuck: Math.round(maxStuck), bad, valid: P.isValidMatchScore(S.gP, S.gC, 3) }; }, fps);
    ok(`auto match completes @${fps}fps`, ['done', 'menu'].includes(r.phase) && r.valid && r.bad === 0 && r.maxStuck < 60, JSON.stringify(r));
  }

  // 7. AI-vs-AI scores always follow the match rules
  r = await page.evaluate(() => { const P = __padel, seen = {}; let bad = 0; for (let i = 0; i < 20000; i++) { const [a, c] = P.simScore(3); seen[a + '-' + c] = 1; if (!P.isValidMatchScore(a, c, 3)) bad++; } return { bad, seen: Object.keys(seen).sort() }; });
  ok('simulated AI results always valid (3-0, 3-1, 4-2, 4-3)', r.bad === 0 && r.seen.join() === '3-0,3-1,4-2,4-3', r.seen.join(' '));
  r = await page.evaluate(() => { const P = __padel; const bad = []; for (const [a, c] of [[3,0],[3,1],[4,2],[4,3],[3,2],[2,3],[5,3],[3,3],[4,1]]) if (P.isValidMatchScore(a, c, 3) !== [[3,0],[3,1],[4,2],[4,3]].some(v => v[0] === a && v[1] === c)) bad.push(a + '-' + c); return bad; });
  ok('score validator: 3-2 and 3-3 are incomplete', r.length === 0, r.join());

  // 8. feedback from the pause menu never retires a championship match
  r = await page.evaluate(() => { const P = __padel; P.enterTier('club'); return !!P.career.tour; });
  if (r) {
    r = await page.evaluate(async () => { const P = __padel, S = P.S, c = P.career; const T = c.tour; const ours = T.rounds[T.round].find(m => m.a === 0 || m.b === 0);
      P.startMatch({ mode: 'career', partner: c.partner, games: 3, opp: P.makeOpp([.3, .4]), label: 'Club' }); P.setAuto(true);
      P.frames(8, 60); const before = { phase: S.phase, pP: S.pP, pC: S.pC, gP: S.gP, gC: S.gC, rec: c.record.l };
      P.togglePause(); document.getElementById('pauseFeedback').hidden = false; document.getElementById('pauseFeedback').click();
      const fbShown = !document.getElementById('feedback').hidden, still = { phase: S.phase, paused: S.paused, tour: !!c.tour, settled: S.settled };
      document.getElementById('fbText').value = 'p pp'; document.getElementById('fbBack').click();
      const back = { pauseShown: !document.getElementById('pause').hidden, fbHidden: document.getElementById('feedback').hidden };
      P.togglePause(); P.frames(2, 60);
      return { before, fbShown, still, back, after: { phase: S.phase, paused: S.paused, loss: c.record.l, ourW: ours.w } }; });
    const pass = r.fbShown && r.still.phase === r.before.phase && r.still.paused && r.still.tour && !r.still.settled && r.back.pauseShown && r.back.fbHidden && !r.after.paused && r.after.phase !== 'done' && r.after.loss === r.before.rec && r.after.ourW === null;
    ok('pause → feedback → back keeps championship match intact', pass, JSON.stringify(r));
    // 9. quit asks first; retire settles once, no prize, no completion XP
    r = await page.evaluate(() => { const P = __padel, S = P.S, c = P.career; const coins0 = c.coins, xp0 = c.xp, l0 = c.record.l;
      P.togglePause(); document.getElementById('btnQuit').click(); const asked = !document.getElementById('retireAsk').hidden, notDone = S.phase !== 'done';
      document.getElementById('retireKeep').click(); const back = !document.getElementById('pause').hidden && S.phase !== 'done';
      document.getElementById('btnQuit').click(); const pts = S.stats.ptsWon, win = S.stats.winners; document.getElementById('retireGo').click();
      const coins1 = c.coins, l1 = c.record.l; P.finishMatch(true); P.finishMatch(false);
      return { asked, notDone, back, coinsGained: coins1 - coins0, lossAdded: l1 - l0, dup: c.record.l - l1, coinsAfterDup: c.coins - coins1, tour: c.tour, pts, win, res: document.getElementById('resSub').textContent }; });
    ok('quitting a championship match asks first', r.asked && r.notDone && r.back);
    ok('retirement: no prize money, one loss, settled once', r.coinsGained === 0 && r.lossAdded === 1 && r.dup === 0 && r.coinsAfterDup === 0 && r.tour === null, JSON.stringify(r));
  } else ok('enter championship for feedback test', false, 'enterTier(club) did not start a tour');

  ok('no uncaught page errors', errs.filter(e => !/net::|Failed to load|ERR_/.test(e)).length === 0, errs.slice(0, 3).join(' | '));
  require('fs').writeFileSync(__dirname + '/p0_results.json', JSON.stringify(results, null, 1));
  console.log(`\n${results.filter(x => x.pass).length}/${results.length} passed`);
  await b.close(); process.exit(results.every(x => x.pass) ? 0 : 1);
})();
