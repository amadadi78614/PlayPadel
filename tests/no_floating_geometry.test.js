// Regression: every static court part must touch the ground, a wall line or another part - nothing floating over the
// playing area (the top rails were once built with height and x swapped, leaving black bars in mid-air over the court).
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel); await p.waitForTimeout(1500);
  const bad = await p.evaluate(() => { const out = [], pos = new THREE.Vector3(); const chk = (x, y, z, tag) => { if (Math.abs(x) < 4.7 && Math.abs(z) < 9.7 && y > 1.2 && y < 6) out.push(tag + ' @' + [x, y, z].map(v => v.toFixed(1))); if (y < -.5) out.push(tag + ' underground @' + [x, y, z].map(v => v.toFixed(1))); };
    __padel.gfx.scene.traverse(o => { if (!o.isMesh || !o.visible || o.isSkinnedMesh || o.isInstancedMesh || o.material.transparent || o.parent !== __padel.gfx.scene) return;
      const P = o.geometry.attributes.position; if (!P || o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'SphereGeometry' || o.geometry.type === 'CircleGeometry' || o.geometry.type === 'RingGeometry') return;
      if (o.name === 'static-merged') { for (let i = 0; i < P.count; i += 3) chk(P.getX(i), P.getY(i), P.getZ(i), 'merged-vertex'); }
      else if (o.geometry.type === 'BoxGeometry' && !o.castShadow) { o.getWorldPosition(pos); chk(pos.x, pos.y, pos.z, 'box'); } });
    return [...new Set(out)].slice(0, 10); });
  await b.close(); const ok = !bad.length && !errs.length; console.log(JSON.stringify({ bad, errs })); console.log(ok ? 'PASS no floating or buried court geometry inside the playing area' : 'FAIL'); process.exit(ok ? 0 : 1); })();
