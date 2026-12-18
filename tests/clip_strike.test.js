const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'real'); } catch (e) {} });
  await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.__padel && window.__padel.REAL && window.__padel.REAL().ready, null, { timeout: 120000 });
  const r = await p.evaluate(() => { const P = __padel; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: 'S', seed: 3 }); P.S.phase = 'between'; P.S.wait = 999;
    const me = P.players.Player, J = me.mesh.J, g = me.mesh.g; g.position.set(0, 0, 0); g.rotation.y = 0;
    let hand = null, racket = null; g.traverse(o => { if (o.isBone && /RightHand$/i.test(o.name)) hand = o; if (/racket/i.test(o.name)) racket = racket || o; });
    const target = racket || hand; const v = new THREE.Vector3(), prev = new THREE.Vector3(), out = {};
    for (const kind of ['fore', 'back', 'smash']) { const a = J.act[kind], dur = a.getClip().duration; Object.values(J.act).forEach(x => { x.stop(); x.setEffectiveWeight(0); });
      a.reset(); a.play(); a.setEffectiveWeight(1); a.paused = true; let best = 0, bestT = 0, low = { t: 0, y: 9 }; const rows = [];
      for (let t = 0; t <= dur; t += 1 / 60) { a.time = t; J.mixer.update(0); g.updateMatrixWorld(true); target.getWorldPosition(v); if (t > 0) { const sp = v.distanceTo(prev) * 60; if (sp > best) { best = sp; bestT = t; } } prev.copy(v); if (Math.round(t * 60) % 6 === 0) rows.push(t.toFixed(2) + ':' + v.x.toFixed(2) + ',' + v.y.toFixed(2) + ',' + v.z.toFixed(2)); }
      out[kind] = { duration: +dur.toFixed(2), fastestAt: +bestT.toFixed(2), peakSpeed: +best.toFixed(1), track: rows.join(' ') }; }
    return { target: target && target.name, out }; });
  console.log(r.target); for (const [k, v] of Object.entries(r.out)) { console.log(k, v.duration, 'fastest at', v.fastestAt, 'speed', v.peakSpeed); console.log('  ' + v.track); }
  await b.close(); })();
