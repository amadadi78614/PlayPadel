// Play a friend (invite link): two tabs in one browser talk over a BroadcastChannel (test builds never use the
// production realtime service). Checks: join by ?room link, same score on both phones, the guest's swipes move and hit
// for his player, a full match ends on both with the same result, connection loss pauses and resumes, room full, cancel.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:' + (process.env.PORT || 8770) + '/index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, locale: 'en-ZA' });
  await ctx.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  await ctx.addInitScript(() => { if (!sessionStorage.i) { sessionStorage.i = 1; if (!localStorage.getItem('padel3d.net_test')) { localStorage.clear(); localStorage.setItem('padel3d.net_test', '1'); localStorage.setItem('padel3d.players', 'classic'); localStorage.setItem('padel3d.sound', '0'); localStorage.setItem('padel3d.voice', '0'); localStorage.setItem('padel3d.rated', '1'); } } });
  const errs = []; const results = {};
  const page = async (url) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url); await p.waitForFunction(() => window.__padel); return p; };
  const ok = (k, v, info) => { results[k] = !!v; console.log((v ? 'PASS ' : 'FAIL ') + k + (info ? ' ' + info : '')); };

  // 1. host invites, guest joins from the link
  const H = await page(BASE + '?netgames=1');
  await H.click('#goFriend'); await H.click('#friendInvite');
  const link = await H.inputValue('#friendLink'); ok('invite link', /\?room=[A-Z0-9]{6}$/.test(link), link);
  const G = await page(link.replace(/^https?:\/\/[^/]+\/[^?]*/, BASE.replace('?netgames=1', '')));
  await Promise.all([H.waitForFunction(() => __padel.inMatch(), null, { timeout: 30000 }), G.waitForFunction(() => __padel.inMatch() && __padel.NET.started, null, { timeout: 30000 })]);
  ok('guest joined and both in the match', true);
  ok('host sees friend name', await H.evaluate(() => /Online · vs /.test(__padel.S.ctx.label)));
  // host plays itself (auto); the guest swipes when his timing ring says now, and serves when it is his serve
  await H.evaluate(() => { __padel.setAuto(true); setInterval(() => { const P = __padel; if (P.S.phase === 'serveWait' && P.S.server === 'Player') P.input.tap = true; }, 100); });
  await G.evaluate(() => { const P = __padel; window.__g = { swings: 0, moved: 0, last: null, serves: 0 }; setInterval(() => { const pl = P.players.Player;
      if (__g.last && Math.hypot(pl.x - __g.last[0], pl.z - __g.last[1]) > .05) __g.moved++; __g.last = [pl.x, pl.z];
      const hc = P.S.hc; if (hc && P.S.phase === 'rally' && hc.ttc < .35 && hc.ttc > -.2 && !__g.armed) { __g.armed = true; __g.swings++; P.swing({ x: (Math.random() - .5) * 1.2, power: .6, kind: 'flick' }); }
      if (!hc) __g.armed = false;
      if (P.S.server === 'Player' && (P.S.phase === 'aiServe' || P.S.phase === 'serveWait')) { __g.serves++; dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); } }, 50); });
  // sample scores while it runs
  let same = 0, diff = 0;
  for (let i = 0; i < 400; i++) { await sleep(1000);
    const h = await H.evaluate(() => ({ s: [__padel.S.gP, __padel.S.gC, __padel.S.pP, __padel.S.pC], ph: __padel.S.phase, res: !document.getElementById('result').hidden, rs: __padel.NET.remoteShots || 0 }));
    const g = await G.evaluate(() => ({ s: [__padel.S.gC, __padel.S.gP, __padel.S.pC, __padel.S.pP], res: !document.getElementById('result').hidden }));
    if (!h.res && !g.res && h.ph !== 'over') { if (h.s.join() === g.s.join()) same++; else diff++; }
    if (h.res && g.res) break; }
  const hEnd = await H.evaluate(() => ({ t: document.getElementById('resTitle').textContent, sub: document.getElementById('resSub').textContent, rs: __padel.NET.remoteShots || 0 }));
  const gEnd = await G.evaluate(() => ({ t: document.getElementById('resTitle').textContent, sub: document.getElementById('resSub').textContent, g: __g }));
  console.log('host', JSON.stringify(hEnd)); console.log('guest', JSON.stringify(gEnd));
  ok('same score on both phones', same > 0 && same >= diff * 4, `same=${same} transient=${diff}`);
  ok('guest player moves', gEnd.g.moved > 20, 'moves=' + gEnd.g.moved);
  ok('guest swipes produce hits on host', hEnd.rs > 0, `guest swings=${gEnd.g.swings} hits=${hEnd.rs}`);
  const hs = (hEnd.sub.match(/(\d+)–(\d+)/) || []).slice(1), gs = (gEnd.sub.match(/(\d+)–(\d+)/) || []).slice(1);
  ok('match finished on both, same result', hs.length && gs.length && hs[0] === gs[1] && hs[1] === gs[0] && /won/.test(hEnd.t) !== /won/.test(gEnd.t), `host "${hEnd.sub}" guest "${gEnd.sub}"`);
  await H.close(); await G.close();

  // 2. connection loss mid-match pauses the host, and it resumes when messages come back
  const H2 = await page(BASE + '?netgames=3'); await H2.click('#goFriend'); await H2.click('#friendInvite'); const link2 = await H2.inputValue('#friendLink');
  const G2 = await page(link2.replace(/^https?:\/\/[^/]+\/[^?]*/, BASE.replace('?netgames=1', '')));
  await H2.waitForFunction(() => __padel.inMatch() && __padel.NET.started, null, { timeout: 30000 }); await G2.waitForFunction(() => __padel.inMatch(), null, { timeout: 30000 });
  // the friend serves only when he taps
  await H2.evaluate(() => { const P = __padel; P.S.order = ['CPU Right', 'Player', 'CPU Left', 'Partner']; P.S.serverIdx = 0; P.newPoint(); });
  await H2.waitForFunction(() => __padel.S.phase === 'aiServe' || __padel.S.phase === 'serveWait', null, { timeout: 10000 }); await sleep(4000);
  const held = await H2.evaluate(() => __padel.S.server === 'CPU Right' && (__padel.S.phase === 'aiServe' || __padel.S.phase === 'serveWait'));
  const gp = await G2.evaluate(() => document.getElementById('prompt').textContent);
  await G2.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })));
  const served = await H2.waitForFunction(() => __padel.S.phase === 'rally' || __padel.S.phase === 'after', null, { timeout: 10000 }).then(() => true).catch(() => false);
  ok('friend serves when he taps', held && served && /serve/i.test(gp), `held=${held} prompt="${gp}" served=${served}`);
  await sleep(1500);
  await G2.evaluate(() => { window.__send = __padel.NET.tr.send; __padel.NET.tr.send = () => {}; });   // guest goes silent
  await H2.waitForFunction(() => !document.getElementById('netLost').hidden && __padel.S.paused, null, { timeout: 15000 }).then(() => ok('lost connection pauses the host', true)).catch(() => ok('lost connection pauses the host', false));
  await G2.waitForFunction(() => !document.getElementById('netLost').hidden || true, null, { timeout: 2000 });
  await G2.evaluate(() => { __padel.NET.tr.send = window.__send; });
  await H2.waitForFunction(() => document.getElementById('netLost').hidden && !__padel.S.paused, null, { timeout: 15000 }).then(() => ok('match resumes when the friend is back', true)).catch(() => ok('match resumes when the friend is back', false));
  // 3. a third phone opening the same link is turned away
  const X = await page(link2.replace(/^https?:\/\/[^/]+\/[^?]*/, BASE.replace('?netgames=1', '')));
  await X.waitForFunction(() => /already has two players/.test(document.getElementById('friendStatus').textContent), null, { timeout: 15000 }).then(() => ok('room full', true)).catch(() => ok('room full', false));
  ok('third phone did not disturb the match', await H2.evaluate(() => __padel.inMatch()) && await G2.evaluate(() => __padel.inMatch()));
  // 4. the guest leaves: the host is told and can end the match
  await G2.close(); await H2.waitForFunction(() => !document.getElementById('netLost').hidden, null, { timeout: 15000 }).then(() => ok('friend leaving is shown', true)).catch(() => ok('friend leaving is shown', false));
  await H2.click('#netLostEnd'); ok('end match goes home', await H2.evaluate(() => !document.getElementById('home').hidden && !__padel.NET.role));
  await H2.close(); await X.close();
  // 5. invite, nobody joins, cancel
  const H3 = await page(BASE); await H3.click('#goFriend'); await H3.click('#friendInvite'); await sleep(500); await H3.click('#friendCancel');
  ok('cancel invite', await H3.evaluate(() => !document.getElementById('home').hidden && !__padel.NET.role));
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  const all = Object.values(results).every(Boolean); console.log(all ? 'PASS online friend' : 'FAIL online friend'); await b.close(); process.exit(all ? 0 : 1);
})();
