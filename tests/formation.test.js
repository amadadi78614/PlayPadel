// Doubles formations and crossover. For each preferred side (left/right), each formation (normal/Australian),
// both serving teams and both service sides, on a desktop and an emulated phone:
//  - server, receiver and diagonal box are right; faults give a second serve from the same place; scoring holds
//  - Australian: server serves from near the T, net partner keeps his preferred side
//  - after the serve the pair reaches its sides without teleporting (per-frame step) and without overlapping
//  - when the return is played into the side the crossover is leaving, the team still plays it
const { chromium, devices } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const all = {}; let fail = [];
  for (const dev of ['desktop', 'phone']) {
    const ctx = await b.newContext(dev === 'phone' ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 800, height: 450 } });
    const p = await ctx.newPage(); await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
    for (const side of ['left', 'right']) for (const form of ['normal', 'australian']) for (const exposed of [false, true]) {
      if (process.env.ONLY && !`${dev} ${side} ${form}${exposed ? ' exposed' : ''}`.includes(process.env.ONLY)) continue;
      const r = await p.evaluate(([side, form, exposed]) => { const P = __padel, S = P.S, pl = P.players, o = { serves: 0, rcvWrong: 0, boxWrong: 0, ausServerNotT: 0, ausMateOffPref: 0, crossNeeded: 0, crossDone: 0, crossCancelled: 0,
          minGap: 9, maxStep: 0, faults: 0, secondWrong: 0, scoreBad: 0, exposedBalls: 0, exposedPlayed: 0, exposedBothSwung: 0, points: 0 };
        P.settings.side = side; P.settings.auto = '1'; P.FORM.P = null; P.FORM.C = form; P.settings.formation = form === 'australian' ? 'australian' : 'standard';   // our team: the real user setting through FORM.pick
        P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.5, .55]), label: '', seed: side.length * 7 + form.length + (exposed ? 100 : 0) }); P.setAuto(true);
        let prev = null, serveInfo = null, sw = -1, lastFaults = 0, lastSrv = null, lastSX = null, injected = false, hitters = null;
        for (let f = 0; f < 60 * 420 && S.phase !== 'done' && o.serves < 40; f++) {
          if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true;
          if (S.phase === 'rally' && S.hc && S.hc.ttc < .16 && sw !== S.rally.shots) { sw = S.rally.shots; P.swing({ x: 0, power: .4, kind: 'auto' }); }
          const ph0 = S.phase, shots0 = S.rally.shots, pos = Object.fromEntries(Object.entries(pl).map(([k, q]) => [k, [q.x, q.z]]));
          P.stepFrame(1 / 60);
          for (const [k, q] of Object.entries(pl)) { const d = Math.hypot(q.x - pos[k][0], q.z - pos[k][1]); if (d > o.maxStep) { o.maxStep = +d.toFixed(3); o.maxStepAt = k + ':' + ph0; } }
          if (ph0 !== 'rally' && S.phase === 'rally' && S.rally.serveState === 1) {            // the serve was just struck
            o.serves++; const srv = pl[S.server], mateK = Object.keys(pl).find(k => k !== S.server && pl[k].team === srv.team), mate = pl[mateK], sx = S.serveX;
            const rcv = P.receiverName(); if (Math.sign(pl[rcv].home[0]) !== -sx || pl[rcv].team === srv.team) o.rcvWrong++;
            if (S.faults > 0 && (S.server !== lastSrv || sx !== lastSX)) o.secondWrong++;
            if (S.form.kind === 'australian') { if (Math.abs(srv.x) > 1.2) o.ausServerNotT++; if (Math.sign(mate.x) !== Math.sign(mate.home[0])) o.ausMateOffPref++; }
            serveInfo = { t: S.simT, srv: S.server, mate: mateK, team: srv.team, need: S.form.active, crossPt: S.form.cross, sx }; if (S.form.active) o.crossNeeded++;
            lastSrv = S.server; lastSX = sx; injected = false; hitters = new Set(); }
          if (S.phase === 'rally' && S.rally.shots > shots0 && hitters) hitters.add(S.rally.hitter);
          if (serveInfo && S.simT - serveInfo.t < 3.2) { const a = pl[serveInfo.srv], m = pl[serveInfo.mate]; o.minGap = Math.min(o.minGap, +Math.hypot(a.x - m.x, a.z - m.z).toFixed(3)); }
          if (serveInfo && serveInfo.need && S.form && !S.form.active) { if (S.form.cancelled) o.crossCancelled++; else o.crossDone++; serveInfo.need = false; }
          // the return goes deep into the side the server is leaving
          if (exposed && serveInfo && serveInfo.crossPt && !injected && S.phase === 'rally' && S.rally.shots === 1 && S.rally.lastHit !== serveInfo.team) {
            injected = true; o.exposedBalls++; const s = serveInfo.team === 'P' ? 1 : -1, tx = serveInfo.sx * 3, tz = s * 6.6, T = 1.05, b = P.ball;
            b.vx = (tx - b.x) / T; b.vz = (tz - b.z) / T; b.vy = (.04 - b.y + .5 * 9.81 * T * T) / T; b.spin = null; serveInfo.exp = { shots: S.rally.shots, at: [serveInfo.srv, serveInfo.mate].map(k => k + '@' + pl[k].x.toFixed(1) + ',' + pl[k].z.toFixed(1) + ' slot' + pl[k].slot), sx: serveInfo.sx, form: S.form.kind, active: S.form.active }; }
          if (serveInfo && serveInfo.exp && !serveInfo.exp.done && (S.rally.shots > serveInfo.exp.shots || S.phase !== 'rally')) { serveInfo.exp.done = true;
            { if (S.rally.shots > serveInfo.exp.shots && P.players[S.rally.hitter].team === serveInfo.team) o.exposedPlayed++; else (o.missed = o.missed || []).push({ ...serveInfo.exp, why: S.outcome && S.outcome.reason, owner: P.planOwner().k }); } }
          if (ph0 === 'rally' && S.phase !== 'rally') { o.points++; if (S.faults > lastFaults) o.faults++; lastFaults = S.faults; }
          prev = S.phase; }
        // scoring sanity: points log matches the board
        const won = S.pointLog.filter(x => x.winner === 'P').length, lost = S.pointLog.length - won; if (won !== S.stats.ptsWon || lost !== S.stats.ptsLost) o.scoreBad++;
        o.log = S.pointLog.length; return o; }, [side, form, exposed]);
      const key = `${dev} ${side} ${form}${exposed ? ' exposed' : ''}`; all[key] = r;
      const bad = r.rcvWrong || r.secondWrong || r.ausServerNotT || r.ausMateOffPref || r.scoreBad || r.maxStep > .2 || r.minGap < .6 || (r.crossNeeded && r.crossDone + r.crossCancelled < r.crossNeeded * .9) || (exposed && r.exposedBalls < 3);
      if (bad) fail.push(key); if (exposed) { all.expB = (all.expB || 0) + r.exposedBalls; all.expP = (all.expP || 0) + r.exposedPlayed; }
      console.log(key.padEnd(30), JSON.stringify(r)); }
    // you steer yourself (footwork help off): your partner takes whichever side you are not on
    const man = await p.evaluate(() => { const P = __padel, S = P.S, me = P.players.Player, mate = P.players.Partner, res = [];
      for (const stay of [true, false]) { P.settings.auto = '0'; P.FORM.P = null; P.settings.formation = 'standard';
        P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.5, .55]), label: '', seed: 5 }); P.setAuto(false);
        let guard = 0; while (!(S.phase === 'serveWait' && S.server === 'Player') && guard++ < 60 * 200) { if (S.phase === 'serveWait' && S.server !== 'Player') P.input.tap = true; P.stepFrame(1 / 60); if (S.phase === 'rally') { S.rally.active = false; S.phase = 'between'; S.wait = .1; S.pP++; } }
        P.input.tap = true; for (let f = 0; f < 120 && S.phase !== 'rally'; f++) P.stepFrame(1 / 60);
        const sx = S.serveX; if (!stay) P.input.keys.add(sx > 0 ? 'a' : 'd');
        for (let f = 0; f < 120 && S.phase === 'rally'; f++) P.stepFrame(1 / 60); P.input.keys.clear();
        res.push({ stay, sx, me: +me.x.toFixed(2), mate: +mate.x.toFixed(2), mateTarget: mate.target && +mate.target[0].toFixed(2), ok: Math.sign(me.x) !== Math.sign(mate.target ? mate.target[0] : mate.x) }); }
      P.settings.auto = '1'; return res; });
    console.log(dev + ' manual footwork', JSON.stringify(man)); if (!man.every(x => x.ok)) fail.push(dev + ' manual partner side');
    if (errs.length) { fail.push(dev + ' page errors: ' + errs[0]); } await ctx.close(); }
  if (all.expB) { console.log('exposed-side returns played by the serving team:', all.expP + '/' + all.expB); if (all.expP < all.expB * .75) fail.push('exposed side ' + all.expP + '/' + all.expB); }
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'PASS formations, crossover, serve rules on both sides, desktop and phone'); await b.close(); process.exit(fail.length ? 1 : 0); })();
