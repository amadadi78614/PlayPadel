// Owner 27 Dec: challenge results are logged as won/lost with the challenge id; 3 whitewash wins suggest the next level; 3 failed tries show a tip.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'ok   ' : 'FAIL ') + m); };
  for (const loc of ['en-ZA', 'es-ES']) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: loc })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    await p.addInitScript(() => { if (!sessionStorage.i) { localStorage.clear(); localStorage.setItem('padel3d.diffPicked', '1'); localStorage.setItem('padel3d.rated', '1'); sessionStorage.i = 1; } });
    await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
    const inMatch = () => p.waitForFunction(() => __padel.inMatch() && __padel.S.ctx && !__padel.S.settled, null, { timeout: 20000 });
    const chal = async (id, winPts, losePts) => { await p.evaluate(i => __padel.startChallenge(i), id); await inMatch();
      return p.evaluate(([w, l]) => { const P = __padel; for (let i = 0; i < w; i++) P.challengeAfterPoint({ winner: 'P', reason: 't' }, { hitter: 'Player', lastHit: 'P', shots: 3 }, 'P', 'Player', [P.S.gP, P.S.gC]);
        for (let i = 0; i < l; i++) P.challengeAfterPoint({ winner: 'C', reason: 't' }, { hitter: 'C1', lastHit: 'C', shots: 2 }, 'C', 'C1', [P.S.gP, P.S.gC]);
        P.finishMatch(false); return [(window.__playLog || []).slice(-1)[0], (window.__playLog || []).filter(e => e[0] === 'start').slice(-1)[0], document.getElementById('resSub').textContent]; }, [winPts, losePts]); };
    const a = await chal('first', 3, 0), f = await chal('first', 0, 3);
    ok(a[0] && a[0][0] === 'won' && a[0][2] === 'ch:first 3-0 3star', loc + ' completed challenge logged won: ' + a[0]);
    ok(f[0] && f[0][0] === 'lost' && f[0][2] === 'ch:first 0-3 0star', loc + ' failed challenge logged lost: ' + f[0]);
    ok(a[1] && a[1][2] === 'ch:first', loc + ' challenge start logs id: ' + a[1]);
    const l1 = await chal('lob', 0, 12), l2 = await chal('lob', 0, 12); await p.waitForTimeout(100); const t2 = await p.evaluate(() => document.getElementById('resSub').textContent);
    await chal('lob', 0, 12); await p.waitForTimeout(200); const t3 = await p.evaluate(() => document.getElementById('resSub').textContent);
    ok(!/Tip:|Consejo:/.test(t2), loc + ' no tip after 2 fails');
    ok(loc === 'en-ZA' ? /Tip: When both opponents are at the net/.test(t3) : /Consejo: Cuando los dos rivales/.test(t3), loc + ' tip after 3 fails: …' + t3.slice(-80));
    const quick = async () => { await p.evaluate(() => __padel.playNowAt('beginner')); await inMatch(); await p.evaluate(() => { const P = __padel; P.S.gP = 3; P.S.gC = 0; P.S.matchWinner = 'P'; P.finishMatch(false); }); await p.waitForTimeout(150);
      return p.evaluate(() => [document.getElementById('btnResNext').textContent, document.getElementById('resSub').textContent]); };
    await quick(); const w2 = await quick(), w3 = await quick();
    ok(!/^Try |^Prueba /.test(w2[0]), loc + ' no nudge after 2 wins: ' + w2[0]);
    ok(loc === 'en-ZA' ? w3[0] === 'Try Intermediate' && /Ready for Intermediate\?/.test(w3[1]) : /^Prueba /.test(w3[0]) && /¿Listo para/.test(w3[1]), loc + ' nudge after 3 whitewash wins: ' + w3[0] + ' | …' + w3[1].slice(-50));
    await p.click('#btnResNext'); await inMatch(); const lvl = await p.evaluate(() => localStorage.getItem('padel3d.diff'));
    ok(lvl === 'intermediate', loc + ' button starts Intermediate: ' + lvl);
    ok(!errs.length, loc + ' no page errors ' + errs.join(' | '));
  }
  console.log(fails.length ? 'FAIL feedback loop' : 'PASS feedback loop'); await b.close(); process.exit(fails.length ? 1 : 0); })();
