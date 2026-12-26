// Spanish: a phone set to Spanish (es-AR) gets the game in Spanish; English phones stay English; the Settings switch works.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let ok = true;
  for (const [loc, want] of [['es-AR', 'es'], ['es-ES', 'es'], ['en-ZA', 'en']]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: loc }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    await p.addInitScript(() => { if (!sessionStorage.i) { localStorage.clear(); sessionStorage.i = 1; } });
    await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ play: document.querySelector('#goPlayNow b').textContent, champs: document.querySelector('#goChamps b').textContent, lang: document.documentElement.lang }));
    const pass = want === 'es' ? r.play.includes('Jugar ya') && r.champs === 'Torneos' : r.play.includes('Play now') && r.champs === 'Championships';
    let sw = true; if (want === 'en') { await p.click('#goSettings'); await p.click('#optLang button[data-v="es"]'); await p.waitForFunction(() => window.__padel); await p.waitForTimeout(300);
      sw = await p.evaluate(() => document.querySelector('#goPlayNow b').textContent.includes('Jugar ya')); }
    const good = pass && sw && !errs.length; ok = ok && good; console.log((good ? 'PASS ' : 'FAIL ') + loc, JSON.stringify(r), 'switch', sw, errs); await ctx.close(); }
  console.log(ok ? 'PASS spanish' : 'FAIL spanish'); await b.close(); process.exit(ok ? 0 : 1); })();
