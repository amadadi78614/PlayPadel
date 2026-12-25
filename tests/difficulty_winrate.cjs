// Win rate of a human-like player at each difficulty level (quick-match opponents). Human model: the game runs him to
// the ball (default), he taps a random shot button with timing noise (sd 0.09 s) and misses 8% of swings outright.
// Simulation only. node tests/difficulty_winrate.cjs [matches per level]
const { load, read } = require('./headless-candidate.cjs');
const N = +process.argv[2] || 4, html = read('web/index.html');
function play(level, seed) { const c = load(html, [390, 844], true, ''); const P = c.__padel, S = P.S, I = P.input;
  let t = seed * 7919; const rnd = () => { t = (t * 16807) % 2147483647; return t / 2147483647; };
  P.settings.diff = level; P.settings.controls = 'stick';
  const ctx = { mode: 'quick', partner: P.career.partner, games: 3, opp: P.makeOpp([.35, .55]), label: 'QA', seed }; P.startMatch(ctx); P.setAuto(true);
  let plan = null;
  for (let f = 0; f < 60 * 60 * 25 && S.mode === 'match' && !S.settled; f++) {
    if (S.phase === 'serveWait' && S.server === 'Player') I.tap = true;
    if (S.phase === 'rally' && S.hc && !(I.swingT > 0)) { if (!plan || plan.n !== (S.rally.shots || 0)) { const g = (() => { let u = 0; for (let k = 0; k < 6; k++) u += rnd(); return (u - 3) / 1.6; })(); plan = { n: S.rally.shots || 0, at: .12 + g * .09, skip: rnd() < .08 }; }
      if (!plan.skip && S.hc.ttc <= plan.at + .12 && S.hc.ttc > 0) { I.quality = 'good'; const d = S.hc.ttc; I.swingT = d + .15; I.aim = { kind: 'pro', shot: ['drive', 'drive', 'lob', 'drop', 'smash'][Math.floor(rnd() * 5)], x: 0, power: .55 }; plan.skip = true; } }
    P.stepFrame(1 / 60); }
  return { won: S.matchWinner === 'P', score: S.gP + '-' + S.gC, settled: !!S.settled }; }
for (const lv of ['beginner', 'intermediate', 'professional', 'worldclass']) { let w = 0, sc = [];
  for (let i = 0; i < N; i++) { const r = play(lv, 101 + i); if (r.won) w++; sc.push(r.score + (r.settled ? '' : '?')); }
  console.log(lv.padEnd(13), 'won', w + '/' + N, sc.join(' ')); }
