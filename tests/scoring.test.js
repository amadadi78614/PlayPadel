// Unit tests for the shared scoring engine (src/parts/a_scoring.js). Run: node tests/scoring.test.js
const fs = require('fs'), vm = require('vm');
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/../src/parts/a_scoring.js', 'utf8') + ';this.SCORING=SCORING;', ctx);
const SC = ctx.SCORING; let n = 0, fail = 0;
const t = (name, cond, info) => { n++; if (!cond) fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond || !info ? '' : '  — ' + info)); };
const play = (seq, f, st) => { st = st || SC.fresh(); const evs = []; for (const c of seq) evs.push(SC.point(st, c, f)); return { st, evs }; };
const lab = st => SC.labels(st).join('-');
const ADV = { games: 3 }, GOLD = { games: 3, golden: true };

t('0-0', lab(SC.fresh()) === '0-0');
t('15-15', lab(play('PC', ADV).st) === '15-15');
t('30-40', lab(play('PPCCC', ADV).st) === '30-40');
t('deuce shows 40-40', lab(play('PPPCCC', ADV).st) === '40-40');
t('advantage', lab(play('PPPCCCP', ADV).st) === 'AD-40');
t('advantage lost back to deuce', lab(play('PPPCCCPC', ADV).st) === '40-40');
{ const r = play('PPPCCC' + 'PC'.repeat(10) + 'PP', ADV); t('many deuces, then two in a row wins the game', r.st.gP === 1 && r.st.pP === 0 && r.evs.filter(e => e.game).length === 1); }
{ const r = play('PPPCCCC', GOLD); t('golden point: next point at 40-40 wins the game', r.st.gC === 1 && r.evs[6].game === 'C'); }
{ const r = play('PPPCCC', GOLD); t('golden point: no game at 40-40 before the point', r.st.gP === 0 && r.st.gC === 0); }
t('game to love', play('PPPP', ADV).st.gP === 1);
const G = 'PPPP', H = 'CCCC';
{ const r = play(G + G + H + H, ADV); t('2-2 in games, match continues', r.st.gP === 2 && r.st.gC === 2 && !r.st.matchWinner); }
{ const r = play(G + G + H + H + G, ADV); t('3-2 is not finished (two clear needed)', r.st.gP === 3 && r.st.gC === 2 && !r.st.matchWinner && !r.st.tie); }
{ const r = play(G + G + H + H + G + G, ADV); t('4-2 wins the match', r.st.matchWinner === 'P' && r.st.gP === 4); }
{ const r = play(G + G + G, ADV); t('3-0 wins the match', r.st.matchWinner === 'P'); }
{ const r = play(G + H + G + G, ADV); t('3-1 wins the match', r.st.matchWinner === 'P'); }
{ const r = play(G + G + H + H + G + H, ADV); t('3-3 starts a tie-break', r.st.tie && !r.st.matchWinner && r.evs.at(-1).tieStart); }
{ const base = G + G + H + H + G + H;
  const r = play(base + 'PPPPPPP', ADV); t('tie-break 7-0 wins the match 4-3', r.st.matchWinner === 'P' && r.st.gP === 4 && r.st.gC === 3);
  const r2 = play(base + 'PC'.repeat(6) + 'P', ADV); t('tie-break 7-6 is not enough', !r2.st.matchWinner && r2.st.pP === 7 && r2.st.pC === 6);
  const r3 = play(base + 'PC'.repeat(6) + 'PP', ADV); t('tie-break 8-6 wins', r3.st.matchWinner === 'P' && r3.st.gP === 4);
  const r4 = play(base + 'PC'.repeat(15) + 'CC', ADV); t('extended tie-break 17-15', r4.st.matchWinner === 'C' && r4.st.gC === 4);
  const r5 = play(base + 'PPPCCC', GOLD); t('golden point never applies in a tie-break', !r5.st.matchWinner && r5.st.pP === 3);
  const rot = play(base + 'PCPCP', ADV).evs.slice(-5).map(e => e.tbRotate); t('tie-break serve changes after point 1, then every 2', rot.join() === 'true,false,true,false,true'); }
// six-game format: 6-4, 7-5, 7-6
const six = { games: 6 }, g6 = s => s.split('').map(c => c === 'P' ? G : H).join('');
t('6-4 wins a six-game match', play(g6('PPPPPCCCCP'), six).st.matchWinner === 'P');
t('6-5 is not finished', !play(g6('PPPPPCCCCCP'), six).st.matchWinner);
t('7-5 wins', play(g6('PPPPPCCCCCPP'), six).st.matchWinner === 'P');
{ const r = play(g6('PPPPPCCCCCPC'), six); t('6-6 starts a tie-break', r.st.tie); t('tie-break at 6-6 → 7-6', play('PPPPPPP', six, r.st).st.gP === 7 && r.st.gC === 6); }
// no points after the match, no duplicate settlement
{ const r = play(G + G + G, ADV); const ev = SC.point(r.st, 'C', ADV); t('points after match point are ignored', ev.ignored && r.st.gC === 0 && r.st.pC === 0); }
t('invalid winner ignored', SC.point(SC.fresh(), 'X', ADV).ignored);
// valid finals
const V = [[3,0],[3,1],[4,2],[4,3]], all = []; for (let a = 0; a <= 5; a++) for (let b = 0; b <= 5; b++) all.push([a, b]);
t('valid finals for 3 games are exactly 3-0, 3-1, 4-2, 4-3', all.filter(([a, b]) => a > b && SC.validFinal(a, b, ADV)).map(x => x.join('-')).join() === V.map(x => x.join('-')).join());
// simulation always produces valid results, at many strengths
{ let bad = 0, seen = new Set(); for (const p of [.2, .35, .5, .65, .8]) for (let i = 0; i < 4000; i++) { const r = SC.simulate(p, ADV); seen.add(Math.max(r.a, r.b) + '-' + Math.min(r.a, r.b)); if (!SC.validFinal(r.a, r.b, ADV)) bad++; }
  t('20 000 simulated matches all valid', bad === 0, [...seen].join()); t('simulation reaches every valid result', seen.size === 4, [...seen].join()); }
{ let w = 0; for (let i = 0; i < 4000; i++) if (SC.simulate(.55, ADV).winner === 'A') w++; t('stronger team (55% of points) wins most matches', w / 4000 > .6 && w / 4000 < .95, (w / 40).toFixed(1) + '%'); }
console.log(`\n${n - fail}/${n} passed`); process.exit(fail ? 1 : 0);
