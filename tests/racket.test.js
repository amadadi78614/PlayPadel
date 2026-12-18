// Phone racket, game side. The relay (Supabase broadcast) is measured separately in a real browser.
// Simulates a player who swings when the timing ring closes, with each swing reaching the game
// DELAY seconds later (+/- jitter). Control run: same delay but no ring shift.
const { chromium } = require('playwright');
const DELAY = +(process.env.DELAY || .2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); } catch (e) {} });
  await p.goto((process.env.BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__padel, null, { timeout: 60000 });
  const run = (shift, seed) => p.evaluate(([shift, seed, DELAY]) => {
    const P = window.__padel, S = P.S, R = P.RACKET;
    R.phone = true; R.lag = shift ? DELAY : 0;
    P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: 'Racket', seed }); P.setAuto(true);
    let t = 0, next = 0, j = 1; const q = []; const rnd = () => (j = (j * 16807) % 2147483647) / 2147483647;
    P.setStepHook(() => { t += 1 / 120;
      if (S.phase === 'serveWait' && S.server === 'Player' && t >= next) { next = t + 1; q.push({ at: t + DELAY, p: { x: 0, power: .6, kind: 'normal' } }); }
      const c = S.hc;
      if (S.phase === 'rally' && c && t >= next && Math.abs(c.ttc - .1 - R.lag) < .02) { next = t + .5;
        q.push({ at: t + DELAY + (rnd() - .5) * .06, p: { x: rnd() * 1.6 - .8, power: .4 + rnd() * .5, kind: rnd() < .12 ? 'lob' : 'normal' } }); }
      while (q.length && q[0].at <= t) P.racketSwing(q.shift().p); });
    for (let i = 0; i < 120 * 240 && !S.over && S.phase !== 'over'; i++) P.stepFrame(1 / 120);
    P.setStepHook(null);
    const L = S.pointLog || [], sum = k => L.reduce((a, x) => a + (x[k] || 0), 0);
    return { points: L.length, swings: sum('swings'), youHit: sum('you'), partner: sum('partner'), won: L.filter(x => x.winner === 'P').length };
  }, [shift, seed, DELAY]);
  const shifted = await run(true, 11), control = await run(false, 11);
  console.log('ring shifted :', JSON.stringify(shifted)); console.log('no shift     :', JSON.stringify(control)); console.log('pageErrors:', errs.length ? errs : 0);
  const ok = !errs.length && shifted.points > 0 && shifted.youHit > control.youHit && shifted.youHit / Math.max(1, shifted.swings) > .5;
  console.log(ok ? 'PASS racket game side' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1);
})();
