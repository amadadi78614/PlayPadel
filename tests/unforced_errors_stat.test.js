// S.stats.errors: shot() used to assign the value to itself (a no-op). Each point lost on your own shot is counted once by
// afterRally; an unforced error from shot() is now marked on that shot and also counted in S.stats.unforced, but only
// if the point is actually lost (opponents can still volley a ball that was going out). node tests/unforced_errors_stat.test.js [url]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); } catch (e) {}
    let t = 12345; Math.random = () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; });
  await p.goto(BASE); await p.waitForFunction(() => window.__padel, null, { timeout: 30000 });
  // 1. Unit: a point lost on your unforced error increments errors and unforced by exactly one; a forced loss only errors.
  const unit = await p.evaluate(() => {
    const P = __padel, S = P.S; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: 'U', seed: 1 });
    const lose = unforced => { const e0 = S.stats.errors || 0, u0 = S.stats.unforced || 0;
      Object.assign(S.rally, { active: false, hitter: 'Player', lastHit: 'P', shots: 3, unforced });
      S.outcome = { winner: 'C', reason: 'Into the net', fault: false }; S.phase = 'after'; S.wait = 0;
      for (let i = 0; i < 5 && S.phase === 'after'; i++) P.stepFrame(1 / 60);
      return [(S.stats.errors || 0) - e0, (S.stats.unforced || 0) - u0]; };
    return { unforcedLoss: lose(true), forcedLoss: lose(false) }; });
  // 2. Seeded match: you swing a power drive at every ball; nothing is counted twice and no error is counted on a point you won.
  const match = await p.evaluate(() => {
    const P = __padel, S = P.S; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 6, opp: P.makeOpp([.45, .45]), label: 'T', seed: 7 }); P.setAuto(true);
    let lost = 0, marked = 0, markedWon = 0, prev = S.phase, sim = 0;
    P.setStepHook(() => { if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true;
      if (S.phase === 'rally' && S.rally.lastHit === 'C') { P.input.swingT = .45; P.input.aim = { x: 0, power: 1, kind: 'power' }; P.input.quality = 'good'; } });
    while (!['done', 'menu', 'over'].includes(S.phase) && sim < 1500) { P.stepFrame(1 / 60); sim += 1 / 60;
      if (S.phase === 'after' && prev !== 'after') { const o = S.outcome, r = S.rally; const mine = r.hitter === 'Player' && r.lastHit === 'P';
        if (o.winner === 'C' && mine) lost++; if (mine && r.unforced) { marked++; if (o.winner === 'P') markedWon++; } }
      prev = S.phase; }
    P.setStepHook(null); return { errors: S.stats.errors, unforced: S.stats.unforced || 0, lostOnYourShot: lost, unforcedMarks: marked, markedButWon: markedWon }; });
  console.log(JSON.stringify({ unit, match }));
  const ok = unit.unforcedLoss.join() === '1,1' && unit.forcedLoss.join() === '1,0'
    && match.unforced <= match.errors && match.errors >= match.lostOnYourShot && match.errors <= match.lostOnYourShot + 2;   // +2: double faults count but are seen here as faults
  console.log(ok ? 'PASS errors +1 per point lost on your shot; unforced counted only when the point is lost' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1);
})();
