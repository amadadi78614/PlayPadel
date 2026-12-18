const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 480 } }); await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'real'); } catch (e) {} });
  await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.__padel && window.__padel.REAL && window.__padel.REAL().ready, null, { timeout: 120000 });
  await p.evaluate(() => { const P = __padel; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: 'S', seed: 3 }); P.S.phase = 'between'; P.S.wait = 999; });
  const times = (process.env.TIMES || '0.6,0.8,0.9,1.0,1.1,1.5,1.6,1.7,1.8,1.9,2.0,2.1').split(',').map(Number), kind = process.env.KIND || 'back';
  for (let i = 0; i < times.length; i++) {
    const u = await p.evaluate(([kind, t]) => { const P = __padel, me = P.players.Player, J = me.mesh.J; me.x = 0; me.z = 6; me.mesh.g.position.set(0, 0, 6); me.mesh.g.rotation.y = Math.PI;
      Object.values(J.act).forEach(a => { a.stop(); a.setEffectiveWeight(0); }); const a = J.act[kind]; a.reset(); a.play(); a.setEffectiveWeight(1); a.paused = true; a.time = t; J.mixer.update(0);
      P.camera.position.set(0.3, 1.7, 9.2); P.camera.lookAt(0, 1.0, 6); P.renderer.render(P.scene, P.camera); return P.renderer.domElement.toDataURL('image/png'); }, [kind, times[i]]);
    require('fs').writeFileSync(`/tmp/seg_${i}.png`, Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); require('fs').writeFileSync('/tmp/seg_times.json', JSON.stringify(times)); })();
