// A deep lob over a player standing at the net: can they still smash it from the front?
const { chromium } = require('playwright');
const run = async (base) => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); localStorage.setItem('padel3d.assist', '1'); localStorage.setItem('padel3d.auto', '1'); } catch (e) {} });
  await p.goto(base + '/index.html'); await p.waitForFunction(() => window.__padel, null, { timeout: 90000 });
  const r = await p.evaluate(() => { const P = __padel, S = P.S, out = { smashFromFront: 0, overheadAny: 0, reachedNone: 0, trials: 0, contactZ: [] };
    for (let k = 0; k < 12; k++) {
      P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: '', seed: 50 + k }); P.setAuto(true); P.setStepHook(null);
      const me = P.players.Player, mate = P.players.Partner; mate.x = 3.5; mate.z = 9; me.x = -1.5; me.z = 3.2; me.vx = me.vz = 0; me.target = null;
      Object.assign(S.rally, { active: true, lastHit: 'C', hitter: 'CPU Left', bounces: 0, serveState: 2, shots: 3 }); S.phase = 'rally';
      // lob from the far side: lands deep on our side (z 8.6-9.4), peak about 6 m
      const B = P.ball, cpu = P.players['CPU Left']; cpu.x = -1.5; cpu.z = -7.5; Object.assign(B, { x: -1.5, y: 1.0, z: -7.3, vx: 0, vy: 0, vz: 0, out: false, spin: null }); P.forceShot('CPU Left', 'lob'); if (k === 0) out.lobPeak = 0;
      let done = false, swung = false; out.trials++;
      for (let f = 0; f < 360 && !done; f++) { 
        const c = S.hc; if (!swung && c && c.ttc < .12) { swung = true; P.swing({ x: 0, power: 1, kind: 'flick' }); }
        const before = S.lastKind, shots = S.rally.shots; P.stepFrame(1 / 60); if (S.rally.hitter === 'CPU Left') out.lobPeak = Math.max(out.lobPeak || 0, +P.ball.y.toFixed(1));
        if (S.rally.shots > shots && S.rally.hitter === 'Player') { done = true; out.contactZ.push(+me.z.toFixed(1)); if (S.lastKind === 'smash' || S.lastKind === 'kick') out.smashFromFront++; else out.overheadAny++; }
        if (S.phase !== 'rally') break; }
      if (!done) out.reachedNone++; P.input.mz = 0; P.input.steer = false; }
    return out; });
  await b.close(); return r; };
(async () => { console.log('NEW', JSON.stringify(await run('http://localhost:8765'))); })();
