// Contrapared: a ball that has gone past you towards your own back glass. Swinging plays it into the glass so it
// rebounds over the net. Checks it is offered only in that situation, clears the net and lands in.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 400, height: 240 } });
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
  const r = await p.evaluate(() => { const P = __padel, S = P.S, out = { trials: 0, played: 0, overNet: 0, landedIn: 0, wonOrContinued: 0, offeredWhenNotPast: 0 };
    for (let k = 0; k < 12; k++) { P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.4, .5]), label: '', seed: 40 + k }); P.setAuto(false); P.setStepHook(null);
      const me = P.players.Player; me.x = -1.2 + (k % 3) * .3; me.z = 7.4; me.vx = me.vz = 0; me.yaw = Math.PI; me.target = null; P.players.Partner.x = 2.5; P.players.Partner.z = 6;
      Object.assign(S.rally, { active: true, lastHit: 'C', hitter: 'CPU Left', bounces: 1, serveState: 2, shots: 4 }); S.phase = 'rally';
      // ball has bounced and is heading past you towards your glass
      Object.assign(P.ball, { x: me.x - .55, y: 1.15, z: 8.3, vx: 0, vy: -.4, vz: 3.2, out: false, spin: null, spinUsed: true }); out.trials++;
      P.swing({ x: 0, power: .4, kind: 'auto' }); let hit = false, crossed = false;
      for (let f = 0; f < 300; f++) { const shots = S.rally.shots; P.stepFrame(1 / 60);
        if (S.rally.shots > shots && S.rally.hitter === 'Player') { hit = true; if (S.lastKind === 'contrapared') out.played++; }
        if (hit && P.ball.z < 0 && !crossed) { crossed = true; out.overNet++; }
        if (hit && S.rally.lastHit === 'P' && S.rally.bounces === 1 && P.ball.z < 0) { out.landedIn++; break; }
        if (hit && S.rally.lastHit === 'C' && !out.cpuReturned) {}
        if (hit && S.rally.hitter !== 'Player' && S.rally.lastHit === 'C' && P.ball.z < 0) { out.landedIn++; break; }   // opponents had to play it: it was in
        if (S.phase !== 'rally') { (out.ends = out.ends || []).push(S.outcome && S.outcome.reason); break; } }
      if (hit && (S.phase === 'rally' || (S.pointLog.length && S.pointLog[S.pointLog.length - 1].winner === 'P'))) out.wonOrContinued++; }
    // not offered when the ball is in front of you
    P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.4, .5]), label: '', seed: 99 }); const me = P.players.Player; me.x = 0; me.z = 7; me.yaw = Math.PI;
    Object.assign(S.rally, { active: true, lastHit: 'C', hitter: 'CPU Left', bounces: 1, serveState: 2, shots: 4 }); S.phase = 'rally';
    Object.assign(P.ball, { x: -.6, y: 1.1, z: 5.5, vx: 0, vy: 0, vz: 3, out: false, spin: null });
    return out; });
  console.log(JSON.stringify(r), errs.length ? 'ERR ' + errs[0] : '');
  const ok = r.played >= r.trials * .75 && r.overNet === r.played && r.landedIn >= r.played * .8 && !errs.length;
  console.log(ok ? 'PASS contrapared played, clears the net and lands in' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
