// Owner 28 Dec: a ball that hits a player before bouncing wins the point for the hitter ("Eish! Body shot"). The point dance was removed the same day.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'ok   ' : 'FAIL ') + m); };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.diffPicked', '1'); localStorage.setItem('padel3d.rated', '1'); });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
  // 1) frequency over simulated matches at two levels
  let allPts = 0, allBody = 0;
  for (const lvl of ['intermediate', 'professional']) {
    await p.evaluate(l => __padel.playNowAt(l), lvl); await p.waitForFunction(() => __padel.inMatch());
    const r = await p.evaluate(() => { const P = __padel; P.setAuto(true); let f = 0, danced = 0, spun = 0, seen = new Set();
      while (!P.S.settled && f++ < 30 * 60 * 25) { if (P.S.phase === 'serveWait' && P.S.server === 'Player') P.input.tap = true; P.stepFrame(1 / 30);
        if (P.S.phase === 'between') for (const q of Object.values(P.players)) if (q.dance && !seen.has(P.S.pP + ':' + P.S.pC + q.team + q.dance)) { seen.add(P.S.pP + ':' + P.S.pC + q.team + q.dance); q.dance === 'spin' ? spun++ : danced++; } }
      const st = P.S.stats; return { pts: st.ptsWon + st.ptsLost, body: st.bodyShots || 0, danced, spun, done: P.S.settled }; });
    console.log(lvl, JSON.stringify(r));
    ok(r.done && r.pts >= 12, lvl + ' match finished (' + r.pts + ' points)');
    allPts += r.pts; allBody += r.body;
    ok(r.danced + r.spun === 0, lvl + ' no point dance (removed 28 Dec): ' + (r.danced + r.spun));
  }
  ok(allBody / allPts <= .1, 'body shots rare across both matches: ' + allBody + ' of ' + allPts);
  // 2) forced body shot: ball flies straight into an opponent before bouncing -> point to the hitter, "Eish!"
  await p.evaluate(() => __padel.playNowAt('beginner')); await p.waitForFunction(() => __padel.inMatch());
  const f = await p.evaluate(() => { const P = __padel, S = P.S; for (let i = 0; i < 400 && S.phase !== 'rally'; i++) { if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true; P.stepFrame(1 / 30); }
    if (S.phase !== 'rally') return { err: 'no rally ' + S.phase };
    const q = P.players['CPU Left'], before = [S.pP, S.pC]; S.rally.lastHit = 'P'; S.rally.hitter = 'Player'; S.rally.bounces = 0; S.rally.serveState = 0; S.rally.hitT = S.simT - 1;
    q.swing = 0; q.react = 5; q.x = 1; q.z = -5; q.vx = q.vz = 0; P.ball.x = 1; P.ball.z = -4.75; P.ball.y = 1.1; P.ball.vx = 0; P.ball.vz = -16; P.ball.vy = 0; P.ball.out = false;
    const tr = []; for (let i = 0; i < 6 && S.phase === 'rally'; i++) { P.stepFrame(1 / 60); tr.push([P.ball.z.toFixed(2), q.z.toFixed(2), q.x.toFixed(2), +(q.swing||0).toFixed(2), Math.hypot(P.ball.vx,P.ball.vy,P.ball.vz).toFixed(1), S.rally.bounces, S.rally.serveState, S.rally.lastHit].join(',')); }
    return { phase: S.phase, winner: S.outcome && S.outcome.winner, reason: S.outcome && S.outcome.reason, flinch: q.flinch > 0, tr }; });
  ok(f.winner === 'P' && f.reason === 'Eish! Body shot' && f.flinch, 'forced body shot gives the point to the hitter: ' + JSON.stringify(f));
  await p.waitForTimeout(100); const callTxt = await p.evaluate(() => { const P = __padel; for (let i = 0; i < 40; i++) P.stepFrame(1 / 30); return document.getElementById('call').textContent; });
  ok(/Eish! Body shot/.test(callTxt), 'call shows Eish: ' + callTxt.slice(0, 60));
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(fails.length ? 'FAIL body shot' : 'PASS body shot'); await b.close(); process.exit(fails.length ? 1 : 0); })();
