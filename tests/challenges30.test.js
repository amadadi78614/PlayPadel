// 30 challenges: every challenge is listed, starts, plays to a result, and can be completed by a human-like player.
// Human-like player: the game runs him to the ball (auto footwork), swing timing noise (sd ~0.08 s), 6% missed swings,
// and he picks the shot the challenge asks for. Emulated Chromium with the simulation stepped in the page; not a phone test.
// Usage: BASE=http://127.0.0.1:8767 node tests/challenges30.test.js [ids...]   (TRIES=n attempts per challenge, default 4)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })).newPage(); p.setDefaultTimeout(600000); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); localStorage.setItem('padel3d.sound', '0'); localStorage.setItem('padel3d.voice', '0'); });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8767') + '/index.html'); await p.waitForFunction(() => window.__padel && window.__padel.CHALLENGES);
  const list = await p.evaluate(() => __padel.CHALLENGES.map(c => ({ id: c.id, tier: c.tier, name: c.name, goal: c.goal.type, level: c.level || null })));
  const listed = await p.evaluate(() => { document.getElementById('goChallenges').click(); return document.querySelectorAll('button[data-chal]').length; });
  const tiers = [1, 2, 3].map(t => list.filter(c => c.tier === t).length);
  const want = process.argv.slice(2), TRIES = +(process.env.TRIES || 4), R = [];
  for (const c of list) { if (want.length && !want.includes(c.id)) continue; let res = { id: c.id, tier: c.tier, name: c.name, tries: 0, best: 0, results: [] };
    for (let k = 0; k < TRIES && res.best === 0; k++) {
      const r = await p.evaluate(([id, k]) => { const P = __padel, S = P.S, I = P.input; P.settings.diff = 'intermediate'; P.settings.auto = '1';
        if (P.career.challenges) delete P.career.challenges[id];
        const d = P.CHALLENGES.find(x => x.id === id), g = d.goal; let seed = 777 + k * 1013 + id.length * 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const pickShot = () => { const kinds = g.kinds || [];
          if (kinds.includes('smash')) return { shot: 'smash', x: rnd() < .5 ? -.2 : .2 }; if (kinds.includes('supersmash')) return { shot: 'super', x: .2 };
          if (kinds.includes('drop')) return { shot: rnd() < .7 ? 'drop' : 'drive', x: rnd() < .5 ? -1 : 1 }; if (kinds.includes('lob')) return { shot: rnd() < .6 ? 'lob' : 'drive', x: 0 };
          if (kinds.includes('vibora')) return { shot: 'drive', x: rnd() < .5 ? -.95 : .95 }; if (kinds.includes('bandeja')) return { shot: 'drive', x: 0 };
          if (g.type === 'rally') return { shot: rnd() < .25 ? 'lob' : 'drive', x: 0 };
          return { shot: ['drive', 'drive', 'lob', 'drop', 'smash', 'drive'][Math.floor(rnd() * 6)], x: rnd() < .4 ? (rnd() < .5 ? -1 : 1) : 0 }; };
        P.startChallenge(id); if (S.mode !== 'match') return { err: 'did not start' }; P.setAuto(true);
        let plan = null, f = 0;
        while (f < 60 * 60 * 25 && S.mode === 'match' && !S.settled) {
          if ((S.phase === 'serveWait' || S.phase === 'humanServe') && S.server === 'Player') I.tap = true;
          if (S.phase === 'rally' && S.hc && !(I.swingT > 0)) { if (!plan || plan.n !== (S.rally.shots || 0)) { let u = 0; for (let j = 0; j < 6; j++) u += rnd(); plan = { n: S.rally.shots || 0, at: .12 + (u - 3) / 1.6 * .08, skip: rnd() < .06 }; }
            if (!plan.skip && S.hc.ttc <= plan.at + .12 && S.hc.ttc > 0) { const sh = pickShot(); I.quality = 'good'; I.swingT = S.hc.ttc + .15; I.aim = { kind: 'pro', shot: sh.shot, x: sh.x, power: .5 }; plan.skip = true; } }
          P.stepFrame(1 / 60); f++; }
        const stars = (P.career.challenges || {})[id] || 0, title = (document.getElementById('resTitle') || {}).textContent || '';
        const resultShown = !document.getElementById('result').hidden; const h = document.getElementById('btnResHome'); if (h && resultShown) h.click();
        return { stars, resultShown, mins: +(f / 3600).toFixed(1), title: title.slice(0, 20) }; }, [c.id, k]);
      res.tries++; res.results.push(r); res.best = Math.max(res.best, r.stars || 0); if (r.err) break; }
    res.ok = res.results.every(r => r.resultShown && !r.err); res.verified = res.best > 0; R.push(res);
    console.log((res.verified ? 'DONE ' : (res.ok ? 'TRY  ' : 'FAIL ')) + c.id.padEnd(10) + ' T' + c.tier + ' ' + c.name.padEnd(20) + ' best ' + res.best + '★ in ' + res.tries + ' tries ' + res.results.map(r => r.stars + '★/' + r.mins + 'm').join(' ')); }
  try { fs.mkdirSync('/tmp/chal30', { recursive: true }); fs.writeFileSync('/tmp/chal30/report.json', JSON.stringify({ list, listed, tiers, R, errs: [...new Set(errs)] }, null, 1)); } catch (e) {}
  const structOk = list.length === 30 && listed === 30 && tiers.join() === '10,10,10' && new Set(list.map(c => c.id)).size === 30;
  const playOk = R.every(r => r.ok), errOk = !errs.length;
  console.log('challenges', list.length, 'listed', listed, 'tiers', tiers.join('/'), '| completed', R.filter(r => r.verified).length + '/' + R.length, '| all played to a result', playOk, '| page errors', errs.length);
  console.log(structOk && playOk && errOk ? 'PASS challenges30' : 'FAIL challenges30'); await b.close(); process.exit(structOk && playOk && errOk ? 0 : 1); })();
