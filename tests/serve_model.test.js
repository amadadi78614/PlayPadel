// Serve physics: speed, legal contact height, and first-serve fault / ace rates by level (AI servers) and for you.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 400, height: 240 } });
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.players', 'classic'); });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel);
  const r = await p.evaluate(() => { const P = __padel, S = P.S, rows = {};
    for (const [lvl, band] of [['club', [.12, .38]], ['regional', [.30, .58]], ['pro', [.70, .95]]]) { const R = rows[lvl] = { serves: 0, kmh: [], contactY: [], faults: 0, net: 0, long: 0, wide: 0, aces: 0 };
      for (let m = 0; m < 12; m++) { P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp(band), label: '', seed: 900 + m }); P.setAuto(true);
        let tt = 0, nx = 0; P.setStepHook(() => { tt += 1 / 120; if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true; const c = S.hc; if (S.phase === 'rally' && c && c.ttc <= .12 && c.ttc > .06 && tt >= nx) { nx = tt + .6; P.swing({ x: 0, power: .45, kind: 'auto' }); } });   // you return on time
        let last = null; for (let f = 0; f < 60 * 240 && !['done', 'menu'].includes(S.phase); f++) { const ph = S.phase; P.stepFrame(1 / 60);
          if (S.rally.serveState === 1 && S.rally.shots === 0 && ph !== 'rally' && S.phase === 'rally' && S.rally.lastHit === 'C') { R.serves++; R.kmh.push(Math.hypot(P.ball.vx, P.ball.vy, P.ball.vz) * 3.6); R.contactY.push(P.ball.y); last = R; }
          if (last && S.phase !== 'rally' && S.outcome) { const o = S.outcome.reason || ''; if (S.outcome.fault) { R.faults++; if (/net/i.test(o)) R.net++; else if (/long|box|deep|out/i.test(o)) R.long++; else R.wide++; } else if (/ace/i.test(o)) R.aces++; last = null; } }
        P.setStepHook(null); } }
    for (const R of Object.values(rows)) { R.kmh.sort((a, b) => a - b); const q = x => +R.kmh[Math.floor(x * (R.kmh.length - 1))].toFixed(0); R.kmhP10_50_90 = [q(.1), q(.5), q(.9)]; R.maxContactY = +Math.max(...R.contactY).toFixed(2); delete R.kmh; delete R.contactY;
      R.faultPct = Math.round(100 * R.faults / Math.max(1, R.serves)); R.acePct = Math.round(100 * R.aces / Math.max(1, R.serves)); }
    return rows; });
  for (const [k, R] of Object.entries(r)) console.log(`${k.padEnd(8)} AI serves ${R.serves}: speed km/h p10/p50/p90 ${R.kmhP10_50_90}, contact height max ${R.maxContactY} m, faults ${R.faultPct}% (net ${R.net}, long ${R.long}, other ${R.wide}), aces ${R.acePct}%`);
  if (errs.length) console.log('ERR', errs[0]); await b.close(); })();
