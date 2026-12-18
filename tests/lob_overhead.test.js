// A player at the net tries to smash every lob: runs (with the stick, no auto-positioning) to where the ball
// comes down through overhead height, and swings on time. Reports what they manage, for deep and short lobs.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 400, height: 240 } });
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
  const r = await p.evaluate(() => { const P = __padel, S = P.S, inp = P.input, out = { deep: { n: 0, smash: 0, overhead: 0, bounced: 0, missed: 0 }, short: { n: 0, smash: 0, overhead: 0, bounced: 0, missed: 0 }, all: { n: 0, smash: 0, overhead: 0, bounced: 0, missed: 0 } };
    for (let k = 0; k < 40; k++) { P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: '', seed: 700 + k }); P.setAuto(false); P.setStepHook(null);
      const me = P.players.Player, mate = P.players.Partner; mate.x = 3; mate.z = 3.5; me.x = -1.6; me.z = 3.2; me.vx = me.vz = 0; me.target = null;
      Object.assign(S.rally, { active: true, lastHit: 'C', hitter: 'CPU Left', bounces: 0, serveState: 2, shots: 3 }); S.phase = 'rally';
      const B = P.ball, cpu = P.players['CPU Left']; cpu.x = -1.5; cpu.z = -7.5; Object.assign(B, { x: -1.5, y: 1.0, z: -7.3, vx: 0, vy: 0, vz: 0, out: false, spin: null }); P.forceShot('CPU Left', 'lob');
      if (S.lastKind !== 'lob') continue; const R = S.lobDeep === undefined ? out.all : S.lobDeep ? out.deep : out.short; R.n++;
      // aim point: where the ball comes down through 2.6 m on our side
      const sim = { ...B }; let tx = me.x, tz = me.z; for (let t = 0; t < 4; t += 1 / 120) { sim.vy -= 9.81 / 120; sim.x += sim.vx / 120; sim.y += sim.vy / 120; sim.z += sim.vz / 120; if (sim.vy < 0 && sim.y < 2.6 && sim.z > 0) { tx = sim.x - .3; tz = sim.z + .25; break; } }
      let swung = false, done = false;
      for (let f = 0; f < 420 && !done; f++) { const dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz); if (d > .1) { inp.mx = dx / d; inp.mz = dz / d; } else inp.mx = inp.mz = 0;
        const c = S.hc; if (!swung && c && c.ttc < .12 && c.ttc > .04) { swung = true; P.swing({ x: 0, power: 1, kind: 'flick' }); }
        const shots = S.rally.shots, bounces = S.rally.bounces; P.stepFrame(1 / 60);
        if (S.rally.shots > shots && S.rally.hitter === 'Player') { done = true; if (bounces > 0) R.bounced++; else if (/smash|kick/.test(S.lastKind)) R.smash++; else R.overhead++; }
        if (S.phase !== 'rally' || (S.rally.hitter !== 'CPU Left' && S.rally.hitter !== 'Player')) break; }
      if (!done) R.missed++; inp.mx = inp.mz = 0; }
    return out; });
  for (const [k, R] of Object.entries(r)) if (R.n) console.log(`${k.padEnd(5)} lobs ${R.n}: smashed ${R.smash}, bandeja/víbora before bounce ${R.overhead}, played after bounce ${R.bounced}, not returned by you ${R.missed}`);
  await b.close(); })();
