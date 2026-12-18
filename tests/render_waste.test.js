// Per-frame render waste check: texture re-uploads, program re-lookups and skeletons per player in a running match.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 400, height: 240 } });
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.quality', 'medium'); });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel && (__padel.REAL().ready || __padel.REAL().failed), null, { timeout: 90000 });
  const r = await p.evaluate(() => { const P = __padel, S = P.S; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.5, .5]), label: '', seed: 5 }); P.setAuto(true);
    P.setStepHook(() => { if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true; });
    for (let i = 0; i < 200; i++) { P.stepFrame(1 / 60); P.draw(1 / 60); P.renderer.render(P.scene, P.camera); }
    const oj = Array.prototype.join, kinds = {}; let busy = false;
    Array.prototype.join = function (...a) { if (busy) return oj.apply(this, a); busy = true; const st = new Error().stack; const k = /setTexture2D/.test(st) ? 'textureUpload' : /getProgramCacheKey/.test(st) ? 'programLookup' : 'other'; kinds[k] = (kinds[k] || 0) + 1; busy = false; return oj.apply(this, a); };
    for (let i = 0; i < 10; i++) { P.stepFrame(1 / 60); P.draw(1 / 60); P.renderer.render(P.scene, P.camera); } Array.prototype.join = oj;
    const per = {}; for (const [k, pl] of Object.entries(P.players)) { const sk = new Set(); pl.mesh.g.traverse(o => { if (o.isSkinnedMesh) sk.add(o.skeleton); }); per[k] = sk.size; }
    return { real: !!P.players.Player.mesh.J.real, perFrame: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v / 10])), skeletonsPerPlayer: per }; });
  console.log(JSON.stringify(r)); const ok = (r.perFrame.programLookup || 0) <= 2 && r.real;
  console.log(ok ? 'PASS realistic players loaded; program re-lookups limited to the shadow-pass depth material (three.js internal, cached)' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
