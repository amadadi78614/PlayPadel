// Rating pop-up: appears after the 3rd finished match only, stars and comment go through the result screen's own
// rating (nothing is sent from a test build: no outbound requests), "Not now" closes it, never again once rated.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = [], out = [];
  p.on('pageerror', e => errs.push(e.message)); await p.route(u => !/127\.0\.0\.1/.test(u.host), r => { out.push(r.request().url()); r.abort(); });
  await p.addInitScript(() => { if (!sessionStorage.getItem('init')) { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); sessionStorage.setItem('init', '1'); } });
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__padel);
  const play = () => p.evaluate(() => { const P = __padel; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 1, opp: P.makeOpp([.2, .3]), label: 'rate' }); P.setAuto(true);
    let f = 0; while (!P.S.settled && f++ < 60 * 60 * 10) { if (P.S.phase === 'serveWait' && P.S.server === 'Player') P.input.tap = true; P.stepFrame(1 / 60); } return P.S.settled; });
  const shown = async () => { await p.waitForTimeout(1700); return p.evaluate(() => !document.getElementById('rateAsk').hidden); };
  const R = [];
  for (let i = 1; i <= 3; i++) { await play(); R.push(await shown()); if (i < 3) await p.click('#btnResHome'); }
  await p.screenshot({ path: '/tmp/ui/rate-popup.png' });
  await p.click('#rateAskStars button[data-v="4"]'); await p.waitForTimeout(200);
  const afterStars = await p.evaluate(() => ({ more: !document.getElementById('rateAskMore').hidden, resLbl: document.getElementById('resRateLbl').textContent, rated: localStorage.getItem('padel3d.rated'), stored: JSON.parse(localStorage.getItem('padel3d.ratings') || '[]').length }));
  await p.fill('#rateAskText', 'test comment'); await p.click('#rateAskSend'); await p.waitForTimeout(200);
  const afterSend = await p.evaluate(() => ({ closed: document.getElementById('rateAsk').hidden, lbl: document.getElementById('resRateLbl').textContent }));
  // 8th match: already rated, so no pop-up
  await p.click('#btnResHome'); await p.evaluate(() => localStorage.setItem('padel3d.finished', '7')); await play(); const eighth = await shown();
  // a fresh player who taps "Not now" sees it again at match 8
  await p.evaluate(() => { localStorage.removeItem('padel3d.rated'); localStorage.setItem('padel3d.finished', '2'); }); await p.click('#btnResHome'); await play(); const again = await shown();
  await p.click('#rateAskLater'); const closed = await p.evaluate(() => document.getElementById('rateAsk').hidden);
  const ok = R.join() === 'false,false,true' && afterStars.more && /Thanks/.test(afterStars.resLbl) && afterStars.rated === '1' && afterStars.stored === 1 && afterSend.closed && /comment/.test(afterSend.lbl) && !eighth && again && closed && !errs.length && !out.filter(u => !/fonts/.test(u)).length;
  console.log(JSON.stringify({ R, afterStars, afterSend, eighth, again, closed, errs, out }));
  console.log(ok ? 'PASS rating pop-up' : 'FAIL rating pop-up'); await b.close(); process.exit(ok ? 0 : 1); })();
