// Scenario matrix: every way of playing, played to the end, checked for errors, stuck states and impossible scores.
// Quick match x 4 difficulty levels x golden/advantage x serve/receive; Play now; championship (all 4 tournaments,
// every round); all challenges (30); all training drills. Human-like player (the game runs him to the ball, timing noise,
// some missed swings). Emulated Chromium, simulation stepped in the page; not a phone test.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
  // in-page driver: plays until the match settles (or a limit), returns a report
  const DEF_DRIVE = () => { window.__drive = (limitMin = 25) => { const P = __padel, S = P.S, I = P.input; let plan = null, f = 0, lastPh = S.phase, phT = 0, maxPh = 0, maxPhName = '', pts = 0, illegal = [];
      let seed = 12345; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      while (f < 60 * 60 * limitMin && S.mode === 'match' && !S.settled) {
        if ((S.phase === 'serveWait' || S.phase === 'humanServe') && S.server === 'Player') I.tap = true;
        if (S.phase === 'rally' && S.hc && !(I.swingT > 0)) { if (!plan || plan.n !== (S.rally.shots || 0)) { let u = 0; for (let k = 0; k < 6; k++) u += rnd(); plan = { n: S.rally.shots || 0, at: .12 + (u - 3) / 1.6 * .08, skip: rnd() < .06 }; }
          if (!plan.skip && S.hc.ttc <= plan.at + .12 && S.hc.ttc > 0) { I.quality = 'good'; I.swingT = S.hc.ttc + .15; I.aim = { kind: 'pro', shot: ['drive', 'drive', 'lob', 'drop', 'smash', 'drive'][Math.floor(rnd() * 6)], x: rnd() < .4 ? (rnd() < .5 ? -1 : 1) : 0, power: .55 }; plan.skip = true; } }
        P.stepFrame(1 / 60); f++;
        if (S.phase !== lastPh) { if (lastPh === 'rally') pts++; lastPh = S.phase; phT = 0; } else { phT++; if (phT > maxPh) { maxPh = phT; maxPhName = S.phase; } }
        const sc = P.scoreText ? P.scoreText() : ''; if (S.settings && 0) illegal.push(sc); }
      return { settled: !!S.settled, mode: S.mode, winner: S.matchWinner || null, games: S.gP + '-' + S.gC, target: S.games, mins: +(f / 3600).toFixed(1), points: pts, longestPhaseS: +(maxPh / 60).toFixed(1), longestPhase: maxPhName }; }; };
  await p.evaluate(DEF_DRIVE);
  const R = { quick: [], playnow: null, champ: [], chal: [], drills: [], errors: [] };
  const okScore = (r, deuce) => { if (!r.settled) return false; const [a, c] = r.games.split('-').map(Number); const t = r.target; const w = Math.max(a, c), l = Math.min(a, c);
    return (w === t && l <= t - 2) || (w === t + 1 && l >= t - 1) || (w === t + 1 && l === t); };
  // 1) quick matches
  for (const diff of ['beginner', 'intermediate', 'professional', 'worldclass']) for (const deuce of ['golden', 'adv']) for (const start of ['serve', 'receive']) {
    const r = await p.evaluate(([diff, deuce, start]) => { const P = __padel; P.settings.diff = diff; P.settings.deuce = deuce; P.settings.start = start;
      P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.35, .55]), label: 'QA' }); P.setAuto(true); return __drive(); }, [diff, deuce, start]);
    r.diff = diff; r.deuce = deuce; r.start = start; r.ok = okScore(r, deuce) && r.longestPhaseS < 90;   // a phase lasting 90 s of game time = stuck (long rallies are allowed)
    R.quick.push(r);
    await p.evaluate(() => { const b = document.getElementById('btnResHome'); if (b && !document.getElementById('result').hidden) b.click(); }); }
  // 2) Play now from the home screen
  R.playnow = await p.evaluate(() => { const P = __padel; P.settings.diff = 'intermediate'; document.getElementById('goPlayNow').click(); document.querySelector('#levelList .levelBtn[data-v="' + (__padel.settings.diff || 'intermediate') + '"]').click(); P.setAuto(true); const r = __drive(); r.src = P.S.ctx && P.S.ctx.src; r.label = P.S.ctx && P.S.ctx.label; return r; });
  R.playnow.ok = R.playnow.settled && R.playnow.src === 'playnow';
  await p.evaluate(() => document.getElementById('btnResHome').click());
  // 3) championship: every tournament, every round (tournaments unlocked for the test)
  for (const tier of ['club', 'regional', 'national', 'world']) {
    const t = await p.evaluate(async (tier) => { const P = __padel, C = P.career; C.level = Math.max(C.level || 1, 12); C.titles = Object.assign({ club: 1, regional: 1, national: 1 }, C.titles || {});
      P.settings.diff = 'intermediate'; P.enterTier(tier); const out = []; let guard = 0;
      while (guard++ < 6) { const T = C.tour; if (!T || T.out || T.done || T.champion) break; const btn = document.getElementById('btnPlayNext'); if (!btn || document.getElementById('bracket').hidden) break;
        const before = P.S.ctx; btn.click(); await new Promise(r => setTimeout(r, 50)); if (true) { if (!document.getElementById('toss').hidden) document.getElementById('btnStart').click(); }
        if (P.S.settled || P.S.ctx === before) { out.push('did not start'); break; } P.setAuto(true); const r = __drive(); out.push(r.games + (r.settled ? '' : '?'));
        const nx = document.getElementById('btnResNext'); if (nx && !document.getElementById('result').hidden) nx.click(); await new Promise(r => setTimeout(r, 50)); }
      const T = C.tour || {}; return { tier, rounds: out, place: C.tour ? null : (C.lastTour || {}).place, finished: !C.tour, screen: [...document.querySelectorAll('.screen:not([hidden]), .overlay:not([hidden])')].map(e => e.id).join(',') }; }, tier);
    t.ok = t.rounds.length >= 1 && t.rounds.every(x => !x.endsWith('?') && x !== 'did not start') && t.finished && !!t.place; R.champ.push(t);
    await p.evaluate(() => { const h = document.querySelector('[data-go="home"]:not([hidden])'); if (h) h.click(); }); }
  // 4) every challenge (locks removed for the test)
  const ids = await p.evaluate(() => { document.getElementById('goChallenges').click(); return [...document.querySelectorAll('button[data-chal]')].map(b => b.dataset.chal); });
  for (const id of ids) {
    const r = await p.evaluate(async (id) => { const P = __padel; document.getElementById('goChallenges') && document.getElementById('goChallenges').click(); await new Promise(r => setTimeout(r, 30));
      const b = document.querySelector('button[data-chal="' + id + '"]'); if (!b) return { id, err: 'no button' }; b.disabled = false; b.click(); await new Promise(r => setTimeout(r, 30));
      if (P.S.mode !== 'match') return { id, err: 'did not start' }; P.setAuto(true); const r = __drive(15); r.id = id; r.resultShown = !document.getElementById('result').hidden;
      r.resultTitle = (document.getElementById('resTitle') || {}).textContent || ''; const h = document.getElementById('btnResHome'); if (h && r.resultShown) h.click(); return r; }, id);
    r.ok = !r.err && r.resultShown; R.chal.push(r); }
  // 5) training drills: start each, run 60 s of play
  const drills = [...fs.readFileSync(__dirname + '/../src/parts/e_drills.js', 'utf8').split('const DRILL =')[0].matchAll(/\bid: '([a-z0-9_-]+)'/g)].map(m => m[1]);
  for (const id of drills) { const r = await p.evaluate((id) => { const P = __padel; try { P.startDrill(id); } catch (e) { return { id, err: e.message }; }
      let f = 0, hits = 0, last = P.S.rally ? P.S.rally.shots : 0; while (f < 60 * 60) { const S = P.S, I = P.input; if (S.phase === 'rally' && S.hc && S.hc.ttc < .14 && !(I.swingT > 0)) { I.quality = 'good'; I.swingT = S.hc.ttc + .15; I.aim = { kind: 'pro', shot: 'drive', x: 0, power: .55 }; }
        if (S.phase === 'serveWait' && S.server === 'Player') I.tap = true; P.stepFrame(1 / 60); f++; }
      return { id, mode: P.S.mode, phase: P.S.phase, shots: P.S.rally ? P.S.rally.shots : null }; }, id);
    r.ok = !r.err && r.mode === 'drill'; R.drills.push(r); await p.evaluate(() => { const q = document.getElementById('btnQuit'); if (q) q.click(); const h = document.getElementById('btnResHome'); if (h && !document.getElementById('result').hidden) h.click(); }); }
  // 6) real players (the default look): rigs load first, then a quick match and a championship match play to the end
  await p.evaluate(() => localStorage.setItem('padel3d.players', 'real')); await p.reload(); await p.waitForFunction(() => window.__padel); await p.evaluate(DEF_DRIVE);
  R.real = await p.evaluate(async () => { const P = __padel, out = {}; P.settings.diff = 'intermediate';
    P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.35, .55]), label: 'QA real' });
    for (let i = 0; i < 300 && (P.S.settled || !P.S.ctx || P.S.ctx.label !== 'QA real'); i++) await new Promise(r => setTimeout(r, 100));
    out.quickStarted = !!(P.S.ctx && P.S.ctx.label === 'QA real'); if (out.quickStarted) { P.setAuto(true); out.quick = __drive(); }
    const h = document.getElementById('btnResHome'); if (h && !document.getElementById('result').hidden) h.click();
    P.career.level = 12; P.enterTier('club'); await new Promise(r => setTimeout(r, 50)); const before = P.S.ctx; document.getElementById('btnPlayNext').click(); await new Promise(r => setTimeout(r, 50));
    if (!document.getElementById('toss').hidden) document.getElementById('btnStart').click();
    for (let i = 0; i < 300 && (P.S.ctx === before || P.S.settled); i++) await new Promise(r => setTimeout(r, 100));
    out.champStarted = P.S.ctx !== before && !P.S.settled; if (out.champStarted) { P.setAuto(true); out.champ = __drive(); }
    out.realRig = !!(P.players && P.players.Player && (P.players.Player.J || P.players.Player.rig)); return out; });
  R.real.ok = R.real.quickStarted && R.real.quick && R.real.quick.settled && R.real.champStarted && R.real.champ && R.real.champ.settled;
  R.errors = [...new Set(errs)];
  fs.writeFileSync('/tmp/scen/report.json', JSON.stringify(R, null, 1));
  const bad = [...(R.real.ok ? [] : [{ real: R.real }]), ...R.quick.filter(r => !r.ok), ...(R.playnow.ok ? [] : [R.playnow]), ...R.champ.filter(r => !r.ok), ...R.chal.filter(r => !r.ok), ...R.drills.filter(r => !r.ok)];
  console.log('quick', R.quick.filter(r => r.ok).length + '/' + R.quick.length, '| playnow', R.playnow.ok, '| champ', R.champ.filter(r => r.ok).length + '/' + R.champ.length, '| challenges', R.chal.filter(r => r.ok).length + '/' + R.chal.length, '| drills', R.drills.filter(r => r.ok).length + '/' + R.drills.length, '| real players', R.real.ok, '| page errors', R.errors.length);
  if (bad.length) console.log('PROBLEMS', JSON.stringify(bad).slice(0, 3000)); if (R.errors.length) console.log('ERRORS', R.errors.slice(0, 5));
  console.log(!bad.length && !R.errors.length ? 'PASS scenario matrix' : 'FAIL'); await b.close(); process.exit(!bad.length && !R.errors.length ? 0 : 1); })();
