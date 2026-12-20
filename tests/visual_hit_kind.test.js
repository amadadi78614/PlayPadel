// Interface for the animation workstream: every accepted hit exposes the selected shot kind and whether it was a volley.
const { load } = require('./qa-fast-harness.cjs'), fs = require('fs');
const c = load(fs.readFileSync(process.argv[2] || 'web/index.html', 'utf8'), [1280, 720], false), P = c.__padel, S = P.S;
let hits = 0, volleys = 0, ground = 0, bad = 0; const kinds = {};
for (let seed = 1; seed <= 6; seed++) { c.__qa.RNG.seed(seed); P.startMatch({ mode: 'quick', games: 3, partner: 'sipho', opp: P.makeOpp([.5, .6]), label: 'x', seed }); P.setAuto(true);
  let last = 0, t = 0; P.setStepHook(() => { if (S.phase === 'serveWait' && S.server === 'Player') P.input.tap = true;
    if (S.phase === 'rally' && S.rally.shots > last) { last = S.rally.shots; const h = P.players[S.rally.hitter], v = h && h.visualHit;
      if (v && v.simT === S.simT) { hits++; if (typeof v.shotKind !== 'string' || typeof v.isVolley !== 'boolean') bad++; else { kinds[v.shotKind] = (kinds[v.shotKind] || 0) + 1; v.isVolley ? volleys++ : ground++; } } }
    if (S.phase !== 'rally') last = 0; if (S.phase === 'rally' && S.hc && S.hc.ttc < .1 && S.rally.lastHit === 'C') P.swing({ x: 0, power: .45, kind: 'auto' }); });
  while (P.inMatch() && t < 300) { P.stepFrame(1 / 30); t += 1 / 30; } P.setStepHook(null); }
console.log(JSON.stringify({ hits, volleys, ground, bad, kinds }));
const ok = hits > 50 && bad === 0 && volleys > 0 && ground > 0; console.log(ok ? 'PASS every hit exposes shotKind and isVolley' : 'FAIL'); process.exit(ok ? 0 : 1);
