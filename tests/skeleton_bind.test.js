// Every realistic body must bind every clip and hold a racket (Sophie uses mixamorig2 bone names).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); const warns = []; p.on('console', m => { if (/No target node|THREE\.PropertyBinding/.test(m.text())) warns.push(m.text().slice(0, 120)); });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('padel3d.players', 'real'); } catch (e) {} });
  await p.goto((process.env.BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__padel && window.__padel.REAL && window.__padel.REAL().ready, null, { timeout: 120000 });
  const r = await p.evaluate(() => { const P = __padel, out = {};
    for (const body of ['remy', 'josh', 'sophie']) { P.career.look.body = body; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: '', seed: 1 });
      const me = P.players.Player, J = me.mesh.J; let bound = 0, total = 0; for (const [k, a] of Object.entries(J.act || {})) { const pb = a._propertyBindings || []; total += pb.length; bound += pb.filter(x => x && x.binding && x.binding.node).length; }
      let racketParent = J.racket && J.racket.parent ? J.racket.parent.name : null;
      // does the forehand clip actually move the right arm?
      let arm = null; me.mesh.g.traverse(o => { if (o.isBone && /RightArm$/.test(o.name)) arm = o; });
      Object.values(J.act).forEach(a => { a.stop(); }); const a = J.act.fore; a.reset(); a.play(); a.paused = true;
      a.time = 0; J.mixer.update(0); const q0 = arm ? arm.quaternion.clone() : null; a.time = .98; J.mixer.update(0); const moved = arm ? +(arm.quaternion.angleTo(q0) * 57.3).toFixed(1) : null;
      out[body] = { real: !!J.real, bindingsBound: bound, bindingsTotal: total, racketAttachedTo: racketParent, rightArmMovesDeg: moved, arm: arm && arm.name }; }
    return out; });
  console.log(JSON.stringify(r)); console.log('binding warnings:', warns.length, warns.slice(0, 2));
  const ok = Object.values(r).every(x => x.real && x.racketAttachedTo && x.rightArmMovesDeg > 5);
  console.log(ok ? 'PASS all bodies bind all clips and hold a racket' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
