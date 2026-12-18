// Backhand candidates: where the racket head travels relative to the body (right-handed player facing +z).
// A backhand starts on the non-racket side (left, lat < 0) and swings across to the racket side; a forehand the reverse.
const { chromium } = require('playwright');
const names = process.argv.slice(2);
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 400, height: 240 } });
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.quality', 'medium'); });
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel && __padel.REAL().ready, null, { timeout: 120000 });
  const r = await p.evaluate(async names => { const P = __padel; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: 'S', seed: 3 }); P.S.phase = 'between'; P.S.wait = 999;
    const me = P.players.Player, J = me.mesh.J, g = me.mesh.g; g.position.set(0, 0, 0); g.rotation.y = 0; g.updateMatrixWorld(true);
    const racket = J.racket, tip = new THREE.Object3D(); tip.position.set(0, .45, 0); racket.add(tip);   // racket head centre
    const L = new THREE.GLTFLoader(), out = {};
    for (const n of names) { const gl = await new Promise((res, rej) => L.load('models/cand/' + n + '.glb', res, undefined, rej)); const clip = gl.animations[0]; clip.tracks = clip.tracks.filter(t => !/\.(position|scale)$/.test(t.name));
      P.S.paused = true; me.x = me.z = 0; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.x = 1;
      Object.values(J.act).forEach(x => { x.stop(); x.setEffectiveWeight(0); }); const a = J.mixer.clipAction(clip); a.reset(); a.play(); a.setEffectiveWeight(1); a.paused = true;
      const v = new THREE.Vector3(), pv = new THREE.Vector3(), rows = []; let best = 0, bestT = 0, bestPos = null, minLat = 9, maxLat = -9, bound = 0;
      for (let t = 0; t <= clip.duration; t += 1 / 60) { a.time = t; J.mixer.update(0); g.updateMatrixWorld(true); tip.getWorldPosition(v); const lat = -v.x, fwd = v.z, y = v.y;
        if (t > 0) { const sp = v.distanceTo(pv) * 60; if (sp > best) { best = sp; bestT = t; bestPos = [lat, fwd, y]; } } pv.copy(v); minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
        if (Math.round(t * 60) % 9 === 0) rows.push(t.toFixed(2) + ':' + lat.toFixed(2) + '/' + fwd.toFixed(2) + '/' + y.toFixed(2)); }
      // direction of travel at peak speed (lateral component): + = towards racket side
      a.time = Math.max(0, bestT - 1 / 30); J.mixer.update(0); g.updateMatrixWorld(true); tip.getWorldPosition(pv); a.time = bestT; J.mixer.update(0); g.updateMatrixWorld(true); tip.getWorldPosition(v);
      out[n] = { dur: +clip.duration.toFixed(2), peakAt: +bestT.toFixed(2), peakSpeed: +best.toFixed(1), atPeak: bestPos.map(x => +x.toFixed(2)), lateralDirAtPeak: +((-v.x) - (-pv.x)).toFixed(2), latRange: [+minLat.toFixed(2), +maxLat.toFixed(2)], track: rows.join('  ') };
      a.stop(); J.mixer.uncacheAction(clip); }
    return out; }, names);
  for (const [k, v] of Object.entries(r)) { console.log(`${k}: ${v.dur}s peak ${v.peakSpeed} m/s at ${v.peakAt}s, head at lat/fwd/h ${v.atPeak}, moving ${v.lateralDirAtPeak > 0 ? 'towards racket side (backhand-like)' : 'towards free side (forehand-like)'} (${v.lateralDirAtPeak}), lateral range ${v.latRange}`); console.log('   ' + v.track); }
  await b.close(); })();
