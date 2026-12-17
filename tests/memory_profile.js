// Memory/resource profile across repeated matches. node tests/memory_profile.js <scenario> <matches> [players]
// scenario: setup (start/finish/home, render 20 frames each) | played (auto-play through stepFrame, rendered every 10th step) | menu | look
const { chromium } = require('playwright');
const [,, SCEN = 'setup', N = '100', PL = 'classic'] = process.argv;
const MARKS = [0, 1, 2, 3, 4, 5, 10, 20, 30, 50, 75, 100, 150, 200].filter(x => x <= +N);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p); let crashed = null; p.on('crash', () => crashed = 'page crashed');
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript((pl) => { try { localStorage.clear(); localStorage.setItem('padel3d.players', pl); localStorage.setItem('padel3d.quality', 'high'); } catch (e) {} }, PL);
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel, null, { timeout: 30000 });
  if (PL === 'real') await p.waitForFunction(() => __padel.REAL().ready, null, { timeout: 60000 }).catch(() => errs.push('real players never loaded'));
  const sample = async (i) => {
    await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage');
    const pm = await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] })); const m = Object.fromEntries((pm.metrics || []).map(x => [x.name, x.value]));
    const r = await p.evaluate(() => { const P = __padel, R = P.renderer, inf = R.info; let objs = 0, mixers = 0; P.scene.traverse(() => objs++);
      for (const k in P.players) if (P.players[k].mesh && P.players[k].mesh.J.mixer) mixers++;
      return { geo: inf.memory.geometries, tex: inf.memory.textures, prog: (inf.programs || []).length, objs, mixers, dom: document.getElementsByTagName('*').length, real: P.REAL().ready }; });
    return { match: i, heapMB: +(h.usedSize / 1048576).toFixed(1), listeners: m.JSEventListeners, nodes: m.Nodes, ...r };
  };
  await cdp.send('Performance.enable');
  const rows = [await sample(0)];
  for (let i = 1; i <= +N && !crashed; i++) {
    await p.evaluate(async (scen) => {
      const P = __padel, S = P.S, rnd = (n) => { for (let k = 0; k < n; k++) P.renderer.render(P.scene, P.camera); };
      if (scen === 'menu') { P.goHome(); rnd(5); return; }
      if (scen === 'look') { P.career.look.shirt = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'); P.rebuildPreview(); P.goHome(); rnd(5); return; }   // the app calls initPreview() once at startup; only the model is rebuilt
      P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.4, .5]), label: 'Mem' }); P.setAuto(true); rnd(10);
      // yield to the browser every 120 steps, as real frames do (a long blocking loop stops
      // the browser from delivering events such as webglcontextlost)
      if (scen === 'played') { let t = 0, n = 0; while (!['done', 'menu'].includes(S.phase) && t < 900) { if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true; P.stepFrame(1 / 60); t += 1 / 60; n++; if (n % 30 === 0) P.renderer.render(P.scene, P.camera); if (n % 120 === 0) await new Promise(r => setTimeout(r, 0)); } }
      else { let g = 0; while (!S.matchWinner && g++ < 400) P.awardPoint(g % 3 ? 'P' : 'C'); S.phase = 'done'; P.finishMatch(); }
      rnd(5); P.goHome(); rnd(5);
    }, SCEN).catch(e => { crashed = crashed || e.message.slice(0, 120); });
    if (MARKS.includes(i)) { const s = await sample(i).catch(e => ({ match: i, error: e.message.slice(0, 80) })); rows.push(s); console.log(JSON.stringify(s)); }
  }
  console.log(JSON.stringify({ scen: SCEN, players: PL, crashed, errs: errs.slice(0, 3) }));
  require('fs').writeFileSync(__dirname + `/mem_${SCEN}_${PL}.json`, JSON.stringify({ rows, crashed, errs }, null, 1));
  await b.close();
})();
