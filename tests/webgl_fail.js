// Startup without WebGL must show a clear error with Retry, not a dead menu. Also checks context loss pauses a match.
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/index.html';
(async () => { let pass = true; const log = (n, ok, i) => { pass = pass && ok; console.log((ok ? 'PASS ' : 'FAIL ') + n + (i ? '  — ' + i : '')); };
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [label, url] of [['no WebGL', BASE]]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    await p.goto(url); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => { const d = document.getElementById('gfxFail'); const box = d && d.getBoundingClientRect(); return { shown: !!d && box.width > 300, title: d && d.querySelector('h1').textContent, retry: !!document.getElementById('gfxRetry'), low: !!document.getElementById('gfxLow') }; });
    log(label + ': error screen with Retry shown', r.shown && r.retry && r.low, JSON.stringify(r));
    log(label + ': no uncaught exception', errs.length === 0, errs.join(' | '));
    await p.screenshot({ path: __dirname + '/shots/webgl_fail_portrait.png' });
    await p.click('#gfxLow'); await p.waitForTimeout(1500);
    log(label + ': "Retry with low graphics" saves quality=low', await p.evaluate(() => localStorage.getItem('padel3d.quality')) === 'low');
    await ctx.close(); }
  // context loss during a match pauses it and keeps the score
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }); await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(BASE); await p.waitForFunction(() => window.__padel, null, { timeout: 30000 });
  const r = await p.evaluate(async () => { const P = __padel; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.4, .5]), label: 'T' });
    const ext = document.querySelector('#stage canvas').getContext('webgl2') || document.querySelector('#stage canvas').getContext('webgl'); const lose = ext.getExtension('WEBGL_lose_context');
    lose.loseContext(); await new Promise(r => setTimeout(r, 500)); const lost = { paused: P.S.paused, cls: document.body.classList.contains('gfx-lost'), phase: P.S.phase };
    lose.restoreContext(); await new Promise(r => setTimeout(r, 1500)); return { lost, restored: !document.body.classList.contains('gfx-lost') }; });
  log('context loss pauses match, restore clears notice', r.lost.paused && r.lost.cls && r.lost.phase !== 'done' && r.restored, JSON.stringify(r));
  log('context loss: no uncaught exception', errs.length === 0, errs.join(' | '));
  await b.close(); process.exit(pass ? 0 : 1); })();
