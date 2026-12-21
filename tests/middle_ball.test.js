// Balls down the middle between the two opponents: does exactly one of them take it, and how often is it returned?
// Partner (AI) hits drives aimed through the middle from the back of our court; the opponents start in formation.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 400, height: 240 } });
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
  const r = await p.evaluate(() => { const P = __padel, S = P.S, out = { balls: 0, returned: 0, nobodyMoved: 0, bothSwung: 0, byForehandInMiddle: 0, lostThroughMiddle: 0 };
    for (let k = 0; k < 30; k++) { P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: (o => { o.ratings = [.6, .6]; o.looks.forEach(l => l.hand = 'R'); return o; })(P.makeOpp([.6, .6])), label: '', seed: 500 + k }); P.setAuto(true); P.setStepHook(null);
      const cl = P.players['CPU Left'], cr = P.players['CPU Right']; cl.x = -2.4; cl.z = -3 - (k % 3) * 2; cr.x = 2.4; cr.z = cl.z; cl.react = cr.react = 0;
      Object.assign(S.rally, { active: true, lastHit: 'C', hitter: 'CPU Left', bounces: 1, serveState: 2, shots: 4 }); S.phase = 'rally';
      const mate = P.players.Partner; mate.x = (k % 5 - 2) * .4; mate.z = 8; Object.assign(P.ball, { x: mate.x, y: 1.0, z: 7.8, vx: 0, vy: 0, vz: 0, out: false, spin: null });
      P.forceShot('Partner', 'drive');
      // re-aim the drive through the middle (x = 0 at the opponents' line), keeping its pace
      const B = P.ball, t = Math.abs((cl.z - B.z) / B.vz); B.vx = (0 - B.x) / t; out.balls++;
      let swingers = new Set(), hit = null; const minR = { 'CPU Left': 9, 'CPU Right': 9 };
      for (let f = 0; f < 240; f++) { P.stepFrame(1 / 60); for (const n of ['CPU Left', 'CPU Right']) { if (P.players[n].swing > 0) swingers.add(n); minR[n] = Math.min(minR[n], P.contactFit(P.players[n], B.x, B.y, B.z).res); }
        if (S.rally.lastHit === 'C') { hit = S.rally.hitter; break; } if (S.phase !== 'rally') break; }
      if (!hit && (out.dbg = out.dbg || []).length < 6) { out.dbg.push({ owner: P.planOwner().k, minRes: Object.fromEntries(['CPU Left', 'CPU Right'].map(n => [n, +minR[n].toFixed(2)])), z: cl.z, end: S.outcome && S.outcome.reason }); }
      if (hit) { out.returned++; if (hit === 'CPU Right') out.byForehandInMiddle++; } else out.lostThroughMiddle++;
      if (swingers.size > 1) out.bothSwung++; }
    return out; });
  console.log(JSON.stringify(r), errs[0] || ''); await b.close(); })();
