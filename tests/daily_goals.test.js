// Daily goals: same 3 goals for a given date, progress from real play, coins paid once, bonus for all 3, chip and list on the home screen,
// and the home screen still fits without scrolling (English and Spanish, 3 screen sizes). Emulated Chromium; not a phone test.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const BASE = process.env.BASE || 'http://127.0.0.1:8765'; const fails = [];
  const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'ok   ' : 'FAIL ') + m); };
  { const cx = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }); const p = await cx.newPage(); p.setDefaultTimeout(600000); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { if (!sessionStorage.i) { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); sessionStorage.i = 1; } });
    await p.goto(BASE + '/index.html'); await p.waitForFunction(() => window.__padel && window.__padel.dailyState);
    const a = await p.evaluate(() => { const P = __padel; const d1 = P.dailyPick('2026-12-27'), d1b = P.dailyPick('2026-12-27'), d2 = P.dailyPick('2026-12-28'); const days = []; for (let i = 1; i <= 28; i++) days.push(P.dailyPick('2027-02-' + String(i).padStart(2, '0')).join());
      return { d1, same: d1.join() === d1b.join(), distinct: new Set(d1).size === 3, valid: d1.every(id => P.DAILY_POOL.some(g => g.id === id)), differs: new Set(days).size, st: P.dailyState() }; });
    ok(a.same && a.distinct && a.valid, 'same 3 distinct goals for a date: ' + a.d1.join(', ')); ok(a.differs >= 20, 'goals change from day to day (' + a.differs + ' different sets in 28 days)');
    ok(a.st.ids.length === 3 && a.st.key.length === 10, "today's state created on the device: " + a.st.key);
    const old = await p.evaluate(() => { localStorage.setItem('padel3d.daily', JSON.stringify({ key: '2020-01-01', ids: ['win2', 'play3', 'tour1'], prog: { win2: 1 }, paid: {}, bonus: false })); const st = __padel.dailyState(); return st.key !== '2020-01-01' && !st.prog.win2; });
    ok(old, "yesterday's goals are replaced by today's");
    // real play: set today's goals to point/match goals, play a quick match with a human-like player
    const play = await p.evaluate(() => { const P = __padel, S = P.S, I = P.input; const st = P.dailyState(); st.ids = ['pts25', 'play3', 'win2']; st.prog = {}; st.paid = {}; st.bonus = false; localStorage.setItem('padel3d.daily', JSON.stringify(st));
      const c0 = P.career.coins; P.settings.diff = 'beginner'; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.2, .35]), label: 'QA daily' }); P.setAuto(true);
      let seed = 99, f = 0, plan = null; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      while (f < 60 * 60 * 25 && S.mode === 'match' && !S.settled) { if ((S.phase === 'serveWait' || S.phase === 'humanServe') && S.server === 'Player') I.tap = true;
        if (S.phase === 'rally' && S.hc && !(I.swingT > 0)) { if (!plan || plan.n !== S.rally.shots) { let u = 0; for (let j = 0; j < 6; j++) u += rnd(); plan = { n: S.rally.shots, at: .12 + (u - 3) / 1.6 * .08, skip: rnd() < .06 }; }
          if (!plan.skip && S.hc.ttc <= plan.at + .12 && S.hc.ttc > 0) { I.quality = 'good'; I.swingT = S.hc.ttc + .15; I.aim = { kind: 'pro', shot: 'drive', x: rnd() < .5 ? -1 : 1, power: .5 }; plan.skip = true; } }
        P.stepFrame(1 / 60); f++; }
      const s2 = P.dailyState(); return { settled: !!S.settled, won: S.matchWinner === 'P', ptsWon: S.stats.ptsWon, prog: s2.prog, paid: s2.paid, coins: P.career.coins - c0 }; });
    ok(play.settled, 'quick match played to the end (' + (play.won ? 'won' : 'lost') + ', ' + play.ptsWon + ' points won)');
    ok(play.prog.pts25 === Math.min(25, play.ptsWon), 'points won counted towards "Win 25 points": ' + play.prog.pts25);
    ok(play.prog.play3 === 1, '"Play 3 matches" counts the finished match'); ok((play.prog.win2 || 0) === (play.won ? 1 : 0), '"Win 2 matches" counts only a win');
    // rewards: finish the rest by hand, coins once each, bonus once
    const pay = await p.evaluate(() => { const P = __padel; const c0 = P.career.coins; P.dailyAdd('pts25', 25); const c1 = P.career.coins; P.dailyAdd('pts25', 5); const c2 = P.career.coins;
      P.dailyAdd('play3', 5); const c3 = P.career.coins; P.dailyAdd('win2', 5); const c4 = P.career.coins; P.dailyAdd('win2', 5); const st = P.dailyState();
      return { first: c1 - c0, again: c2 - c1, second: c3 - c2, last: c4 - c3, after: P.career.coins - c4, bonus: st.bonus, chip: document.getElementById('dailyChip').textContent }; });
    ok(pay.first === 25 || pay.first === 0, 'goal pays 25 coins (' + pay.first + ', 0 if already done in play)'); ok(pay.again === 0 && pay.after === 0, 'a finished goal never pays twice');
    ok(pay.last === 75 && pay.bonus, 'third goal pays 25 + 50 bonus'); ok(pay.chip === 'Today 3/3', 'chip shows ' + pay.chip);
    const saved = await p.evaluate(() => { location.reload(); return true; }); await p.waitForFunction(() => window.__padel && window.__padel.dailyState);
    ok(await p.evaluate(() => { const st = __padel.dailyState(); return st.bonus && Object.keys(st.paid).length === 3; }), 'progress is kept on the device after a reload');
    ok(!errs.length, 'no page errors ' + errs.join(';')); await cx.close(); }
  for (const loc of ['en-ZA', 'es-AR']) for (const [w, h] of [[390, 844], [375, 667], [844, 390]]) { const cx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, locale: loc }); const p = await cx.newPage(); p.setDefaultTimeout(120000);
    await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { localStorage.clear(); }); await p.goto(BASE + '/index.html'); await p.waitForFunction(() => window.__padel && window.__padel.dailyState); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const h = document.getElementById('home'), c = document.querySelector('#home .card.home'), ch = document.getElementById('dailyChip').getBoundingClientRect();
      return { scroll: Math.max(h.scrollHeight - h.clientHeight, c.scrollHeight - c.clientHeight, document.documentElement.scrollHeight - innerHeight), chip: ch.width > 0 && ch.bottom <= innerHeight, text: document.getElementById('dailyChip').textContent }; });
    await p.click('#dailyChip'); await p.waitForTimeout(150); const rows = await p.evaluate(() => document.querySelectorAll('#dailyList .dailyRow').length);
    ok(r.scroll <= 0 && r.chip && rows === 3, `${loc} ${w}x${h}: home fits (scroll ${r.scroll}px), chip "${r.text}" visible, list has ${rows} goals`); await cx.close(); }
  console.log(fails.length ? 'FAIL daily goals' : 'PASS daily goals'); await b.close(); process.exit(fails.length ? 1 : 0); })();
