// 10 championship runs across all four tiers. Our matches are decided point by point through
// the real awardPoint()/finishMatch() path (winning or losing on a fixed pattern); the other
// matches use the shared engine. Checks every bracket score, settlement and prize money.
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); } catch (e) {} });   // classic players: startMatch runs at once (real rigs load first)
  await p.goto(BASE); await p.waitForFunction(() => window.__padel, null, { timeout: 30000 });
  const runs = [['club', 'win'], ['club', 'lose1'], ['regional', 'win'], ['regional', 'lose2'], ['national', 'win'], ['national', 'lose1'], ['world', 'win'], ['world', 'lose3'], ['club', 'retire2'], ['world', 'win']];
  const res = await p.evaluate(async (runs) => {
    const P = __padel, S = P.S, out = [];
    for (const [tier, plan] of runs) {
      const c = P.career; c.level = 20;
      const coins0 = c.coins, titles0 = (c.titles[tier] || 0), rec0 = { ...c.record };
      P.enterTier(tier); const T = c.tour, size = T.rounds[0].length * 2; let ourMatches = 0, issues = [];
      const loseAt = /lose(\d)/.test(plan) ? +plan.match(/lose(\d)/)[1] : /retire(\d)/.test(plan) ? +plan.match(/retire(\d)/)[1] : 99, retire = plan.startsWith('retire');
      while (c.tour && ourMatches < 5) {
        ourMatches++;
        P.startMatch({ mode: 'career', partner: c.partner, games: 3, opp: P.makeOpp([.4, .5]), label: tier });
        const weWin = ourMatches < loseAt;
        if (retire && ourMatches === loseAt) { P.awardPoint('P'); S.phase = 'done'; P.finishMatch(true); }
        else { let g = 0; while (!S.matchWinner && g++ < 400) P.awardPoint(weWin ? (g % 5 === 0 ? 'C' : 'P') : (g % 5 === 0 ? 'P' : 'C')); S.phase = 'done'; P.finishMatch(); }
        const tourNow = c.tour || null; const r = (tourNow || T).rounds;
        for (const rd of r) for (const m of rd) if (m.w !== null) { const [a, bb] = m.score.split('–').map(Number); if (!P.isValidMatchScore(a, bb, 3)) issues.push('bad score ' + m.score); if ((m.w === m.a) !== (a > bb)) issues.push('winner/score mismatch ' + m.score); }
        P.finishMatch(); P.finishMatch(true);                                   // duplicate settlement attempts must do nothing
      }
      const rounds = { 4: 2, 8: 3 }[size];
      out.push({ tier, plan, size, ourMatches, titleAdded: (c.titles[tier] || 0) - titles0, coins: c.coins - coins0, w: c.record.w - rec0.w, l: c.record.l - rec0.l, tourCleared: c.tour === null, last: c.lastTour, issues, expectRounds: rounds });
    }
    return out;
  }, runs);
  let pass = true;
  for (const r of res) {
    const won = r.plan === 'win', exp = won ? r.expectRounds : +r.plan.slice(-1);
    const ok = r.issues.length === 0 && r.tourCleared && r.ourMatches === exp && r.titleAdded === (won ? 1 : 0) && (won ? r.last.place === 'Champion' : r.last.place !== 'Champion') && (!r.plan.startsWith('retire') || r.coins === (r.plan === 'retire2' ? 15 : 0)) && r.w + r.l === r.ourMatches;
    pass = pass && ok; console.log((ok ? 'PASS ' : 'FAIL ') + `${r.tier} ${r.plan}: ${r.ourMatches} matches, place ${r.last && r.last.place}, +${r.coins} coins, titles +${r.titleAdded}` + (r.issues.length ? ' ISSUES ' + r.issues.slice(0, 3) : ''));
  }
  console.log(errs.length ? 'FAIL page errors: ' + errs.slice(0, 2) : 'PASS no page errors'); pass = pass && !errs.length;
  await b.close(); process.exit(pass ? 0 : 1);
})();
