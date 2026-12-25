// Golden point vs advantage at 40-40, through the real awardPoint() path, both teams, every difficulty.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel);
  const res = await p.evaluate(() => { const P = __padel, S = P.S, out = [];
    for (const deuce of ['golden', 'adv']) for (const last of ['P', 'C']) { P.settings.deuce = deuce;
      P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.4, .5]), label: 'gp' });
      const g0 = S.gP + S.gC; for (let i = 0; i < 3; i++) { P.awardPoint('P'); P.awardPoint('C'); } const at4040 = P.scoreText();
      P.awardPoint(last); const after1 = P.scoreText(), gameOver1 = S.gP + S.gC > g0;
      let after2 = null, gameOver2 = null; if (!gameOver1) { P.awardPoint(last); after2 = P.scoreText(); gameOver2 = S.gP + S.gC > g0; }
      out.push({ deuce, last, at4040, after1, gameOver1, after2, gameOver2, winnerGame: last === 'P' ? S.gP : S.gC }); }
    return out; });
  let ok = true; for (const r of res) { const pass = r.deuce === 'golden' ? r.gameOver1 === true : (r.gameOver1 === false && r.gameOver2 === true); ok = ok && pass; console.log((pass ? 'PASS ' : 'FAIL ') + JSON.stringify(r)); }
  if (errs.length) { ok = false; console.log('ERRORS', errs); } console.log(ok ? 'PASS golden point' : 'FAIL golden point'); await b.close(); process.exit(ok ? 0 : 1); })();
