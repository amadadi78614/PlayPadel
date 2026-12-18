// Real-speed strokes: log the racket clip's time against game time around your own hits and an opponent's,
// and render frames of one of your strokes. Effective playback speed = clip seconds / game seconds.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 900, height: 600 } });
  await p.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort()); await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('padel3d.quality', 'medium'); });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/index.html'); await p.waitForFunction(() => window.__padel && __padel.REAL().ready, null, { timeout: 120000 });
  const r = await p.evaluate(() => { const P = __padel, S = P.S; P.startMatch({ mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.45, .45]), label: '', seed: 21 }); P.setAuto(true);
    let t = 0, nx = 0; P.setStepHook(() => { t += 1 / 120; if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true; const c = S.hc; if (S.phase === 'rally' && c && c.ttc <= .12 && c.ttc > .06 && t >= nx) { nx = t + .6; P.swing({ x: 0, power: .5, kind: 'auto' }); } });
    const logs = { Player: [], 'CPU Left': [], 'CPU Right': [] }, hits = []; let shots = 0, gt = 0;
    for (let f = 0; f < 60 * 40; f++) { P.stepFrame(1 / 60); P.draw(1 / 60); gt += 1 / 60;
      for (const k in logs) { const J = P.players[k].mesh.J, a = J.act[J.cur]; logs[k].push([+gt.toFixed(3), J.cur, a ? +a.time.toFixed(3) : 0, J.prepping ? 1 : 0, P.players[k].swing > 0 ? 1 : 0]); }
      if (S.rally.shots !== shots) { shots = S.rally.shots; hits.push([+gt.toFixed(3), S.rally.hitter]); } }
    // effective speed during each stroke: from first prep/swing frame to contact (backswing+forward) and contact+0.3 s (follow-through)
    const STR = { fore: .98, back: 1.0, smash: .83 }, res = [];
    for (const [ht, who] of hits) { if (!logs[who]) continue; const L = logs[who], i = L.findIndex(x => x[0] >= ht); if (i < 0) continue; const kind = L[i][1]; if (!STR[kind]) continue;
      let j = i; while (j > 0 && L[j - 1][1] === kind && (L[j - 1][3] || L[j - 1][4])) j--;
      const pre = (L[i][0] - L[j][0]) > 0 ? (L[i][2] - L[j][2]) / (L[i][0] - L[j][0]) : 0, k = Math.min(L.length - 1, i + 18), post = (L[k][2] - L[i][2]) / (L[k][0] - L[i][0]);
      res.push({ who, kind, prepGameSec: +(L[i][0] - L[j][0]).toFixed(2), clipAtContact: L[i][2], strikeFrame: STR[kind], speedBefore: +pre.toFixed(2), speedFollow: +post.toFixed(2) }); }
    return res; });
  const rows = r.slice(0, 14); rows.forEach(x => console.log(`${x.who.padEnd(9)} ${x.kind.padEnd(5)} stroke shown ${x.prepGameSec}s before contact, clip at contact ${x.clipAtContact} (strike frame ${x.strikeFrame}), speed before contact ${x.speedBefore}x, follow-through ${x.speedFollow}x`));
  await b.close(); })();
