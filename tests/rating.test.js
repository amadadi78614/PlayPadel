// Post-game star rating: shows on the result screen, saves on the device, nothing is sent from a test build,
// "Share my ratings" appears after rating and builds a summary.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const sent = []; await p.route(u => !/127\.0\.0\.1/.test(u.host), r => { sent.push(r.request().url()); r.abort(); });
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel);
  await p.evaluate(() => { const P = __padel; P.startDrill('basics'); P.D().step = 5; P.S.phase = 'over'; P.S.wait = .1; for (let i = 0; i < 200 && document.getElementById('result').hidden; i++) P.stepFrame(1 / 30); });
  const shown = await p.evaluate(() => !document.getElementById('result').hidden && !document.getElementById('resStars').hidden);
  await p.tap('#resStars button[data-v="4"]'); await p.waitForTimeout(200);
  const r = await p.evaluate(() => ({ lbl: document.getElementById('resRateLbl').textContent, share: !document.getElementById('resShare').hidden, saved: JSON.parse(localStorage.getItem('padel3d.ratings') || '[]') }));
  await p.tap('#resStars button[data-v="5"]'); await p.waitForTimeout(200);
  const r2 = await p.evaluate(() => JSON.parse(localStorage.getItem('padel3d.ratings') || '[]'));
  const supa = sent.filter(u => /supabase|rpc/.test(u));
  await p.screenshot({ path: '/tmp/rate_phone.png' }); console.log(JSON.stringify({ shown, r, afterChange: r2.map(x => x.stars), supabaseCalls: supa.length, errs }));
  const ok = shown && r.saved.length === 1 && r.saved[0].stars === 4 && r.share && r2.length === 1 && r2[0].stars === 5 && !supa.length && !errs.length;
  console.log(ok ? 'PASS rating saved on device, changeable, nothing sent from a test build' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
