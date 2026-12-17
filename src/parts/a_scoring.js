// ------------------------------------------------------------------ scoring engine
// The one set of match rules used by played matches, simulated (AI v AI) matches, challenges
// and results. Pure functions, no DOM, so they are unit-tested in tests/scoring.test.js.
//
// Format (PlayPadel arcade "short match"; not a full FIP set):
//   games   N   first to N games, two clear; at N-N a tie-break decides it (final score N+1 to N)
//   golden      true: at 40-40 the next point wins the game (FIP "golden point" option);
//               false: deuce and advantage
//   tie-break   first to 7 points, two clear; golden point never applies in a tie-break
// Points are counted 0,1,2,3,... and shown as 0/15/30/40/AD by scoreLabels().
const SCORING = (() => {
  const fmt = (o) => ({ games: (o && o.games) || 3, golden: !!(o && o.golden) });
  const fresh = () => ({ pP: 0, pC: 0, gP: 0, gC: 0, tie: false, matchWinner: null });
  // Applies one point won by w ('P' or 'C') to st (mutated). Returns what happened.
  function point(st, w, f) {
    f = fmt(f);
    if (st.matchWinner) return { ignored: true };                  // match over: no more points (no duplicate settlement)
    if (w !== 'P' && w !== 'C') return { ignored: true };
    if (w === 'P') st.pP++; else st.pC++;
    const a = st.pP, b = st.pC; let game = null, tbRotate = false;
    if (!st.tie) {
      if (a >= 4 && (f.golden ? a > b : a - b >= 2)) game = 'P';
      else if (b >= 4 && (f.golden ? b > a : b - a >= 2)) game = 'C';
    } else {
      if (a >= 7 && a - b >= 2) game = 'P'; else if (b >= 7 && b - a >= 2) game = 'C';
      else tbRotate = (a + b) % 2 === 1;                               // tie-break: serve changes after point 1, then every 2 points
    }
    const ev = { game, tbRotate, tieStart: false, match: null };
    if (!game) return ev;
    const wasTie = st.tie;
    if (game === 'P') st.gP++; else st.gC++;
    st.pP = st.pC = 0;
    const N = f.games;
    if (wasTie) st.matchWinner = game;
    else if (st.gP >= N && st.gP - st.gC >= 2) st.matchWinner = 'P';
    else if (st.gC >= N && st.gC - st.gP >= 2) st.matchWinner = 'C';
    else if (st.gP === N && st.gC === N) { st.tie = true; ev.tieStart = true; }
    ev.match = st.matchWinner;
    return ev;
  }
  // Display labels for the current game, in team order [P, C].
  function labels(st) {
    if (st.tie) return [String(st.pP), String(st.pC)];
    const C = ['0', '15', '30', '40'];
    if (st.pP >= 3 && st.pC >= 3) { if (st.pP === st.pC) return ['40', '40']; return st.pP > st.pC ? ['AD', '40'] : ['40', 'AD']; }
    return [C[Math.min(3, st.pP)], C[Math.min(3, st.pC)]];
  }
  // A completed match's final game score is valid for this format.
  function validFinal(a, b, f) {
    const N = fmt(f).games, hi = Math.max(a, b), lo = Math.min(a, b);
    return (hi === N && lo <= N - 2) || (hi === N + 1 && (lo === N - 1 || lo === N));
  }
  // Simulates a whole match point by point. pA = chance team A wins any point.
  function simulate(pA, f, rnd) {
    rnd = rnd || Math.random; const st = fresh(); let guard = 0;
    while (!st.matchWinner && guard++ < 5000) point(st, rnd() < pA ? 'P' : 'C', f);
    return { a: st.gP, b: st.gC, winner: st.matchWinner === 'P' ? 'A' : 'B' };
  }
  return { fmt, fresh, point, labels, validFinal, simulate };
})();
