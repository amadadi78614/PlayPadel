// Reproduce the 18 Dec independent audit harness: Math.random replaced by an LCG
// (a=1664525, c=1013904223, uint32), seeds 42-51, 60 Hz frames, fresh career, Club, first to 3,
// player serves first, sound off. Strategies: timed (swing when 0.09 < ttc <= 0.11), mash (every 0.3 s), serve-only.
const { chromium } = require('playwright');
const STRAT = process.argv[2] || 'timed', BASE = process.argv[3] || 'http://127.0.0.1:8765/index.html';
const SEEDS = (process.env.SEEDS || '42,43,44,45,46,47,48,49,50,51').split(',').map(Number);
const BAND = { club: [.12, .38], regional: [.30, .58], pro: [.70, .95] }[process.env.LEVEL || 'club'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const rows = [];
  for (const seed of SEEDS) {
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    const p = await ctx.newPage();
    await p.addInitScript((seed) => { let s = seed >>> 0; Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
      try { localStorage.clear(); localStorage.setItem('padel3d.sound', '0'); localStorage.setItem('padel3d.players', 'classic'); } catch (e) {} }, seed);
    await p.goto(BASE); await p.waitForFunction(() => window.__padel, null, { timeout: 30000 });
    const r = await p.evaluate(([strat, band]) => { const P = __padel, S = P.S; P.settings.start = 'serve'; P.settings.first = 'player';
      P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp(band), label: '' }); P.setAuto(false);
      let t = 0, next = 0, frames = 0;
      while (!['done', 'menu'].includes(S.phase) && frames < 60 * 1500) {
        if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true;
        if (S.phase === 'rally') { const c = S.hc;
          if (strat === 'timed' && c && c.ttc > .09 && c.ttc <= .11) P.swing();
          if (strat === 'mash' && t >= next) { next = t + .3; P.swing(); } }   // strat 'serve': serves only
        P.stepFrame(1 / 60); t += 1 / 60; frames++; }
      const st = S.stats, log = S.pointLog || [];
      const endings = {}; let toYou = 0, toMate = 0, youIdle = 0; for (const x of log) { const e = x.ending.replace(/CPU (Left|Right)/, 'opponent'); endings[e] = (endings[e] || 0) + 1; toYou += x.oppToYou; toMate += x.oppToPartner; if (x.you === 0 && x.oppToYou > 0) youIdle++; }
      return { score: S.gP + '-' + S.gC, won: st.ptsWon, lost: st.ptsLost, yourShots: st.yourShots, partnerShots: st.partnerShots, winners: st.winners, partnerWinners: st.partnerWinners, oppErrors: st.oppErrors, noYou: st.ralliesNoYou, rallies: st.ralliesPlayed, logged: log.length, endings, oppShotsToYou: toYou, oppShotsToPartner: toMate, pointsBallCameToYouButYouNeverHit: youIdle, seedUsed: S.seed }; }, [STRAT, BAND]);
    rows.push({ seed, ...r }); console.log(seed, JSON.stringify(r)); await ctx.close();
  }
  const sum = k => rows.reduce((a, x) => a + (x[k] || 0), 0);
  console.log(`${STRAT}: wins ${rows.filter(x => +x.score[0] > +x.score[2]).length}/${rows.length}, points ${sum('won')}-${sum('lost')} (${(100 * sum('won') / (sum('won') + sum('lost'))).toFixed(1)}%), your shots ${sum('yourShots')}, your winners ${sum('winners')}`);
  await b.close();
})();
