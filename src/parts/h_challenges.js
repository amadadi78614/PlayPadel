
// ------------------------------------------------------------------ challenges (Stick Cricket style): one goal, 1–3 stars, tiers unlock with stars
const CHALLENGES = [
  { id: 'first', tier: 1, name: 'First blood', desc: 'Win 3 points before your opponents win 3.', goal: { type: 'points', n: 3, fail: 3 }, band: [.15, .35] },
  { id: 'ace', tier: 1, name: 'Serve it out', desc: 'Win a point straight off your serve: an ace, or a return they miss. You serve every point, 8 serves.', goal: { type: 'ace', n: 1 }, limit: 8, setup: { server: 'Player', always: true }, band: [.15, .35] },
  { id: 'drop', tier: 1, name: 'Drop shot artist', desc: 'Win 2 points with a drop shot (short, soft swipe): a winner, or they miss it. 10 points.', goal: { type: 'kind', kinds: ['drop', 'chiquita'], n: 2 }, limit: 10, band: [.15, .4] },
  { id: 'lob', tier: 1, name: 'Over the top', desc: 'Win a point with a lob over the net players (swipe down): a winner, or they miss it. 12 points.', goal: { type: 'kind', kinds: ['lob'], n: 1 }, limit: 12, band: [.15, .4] },
  { id: 'hold', tier: 1, name: 'Hold your serve', desc: 'Win your own service game.', goal: { type: 'game', serving: true }, setup: { server: 'Player' }, band: [.2, .45] },
  { id: 'rally8', tier: 1, name: 'Keep it going', desc: 'Win a point that lasts 8 shots or more. 15 points.', goal: { type: 'rally', len: 8, n: 1 }, limit: 15, band: [.15, .35] },
  { id: 'streak3', tier: 1, name: 'Hot streak', desc: 'Win 3 points in a row. 12 points.', goal: { type: 'streak', n: 3 }, limit: 12, band: [.15, .35] },
  { id: 'smash1', tier: 1, name: 'Smash it', desc: 'Win a point with a smash (hard flick, or SMASH, on a high ball). 14 points.', goal: { type: 'kind', kinds: ['smash', 'kick', 'supersmash'], n: 1 }, limit: 14, band: [.15, .35] },
  { id: 'glass1', tier: 1, name: 'Off the glass', desc: 'Play a ball after it comes off your back or side glass, and win that point. 16 points.', goal: { type: 'glass', n: 1 }, limit: 16, band: [.15, .4] },
  { id: 'lvlbeg', tier: 1, name: 'First win', desc: 'Beat a Beginner pair, first to 3 games.', goal: { type: 'set' }, games: 3, level: 'beginner', band: [.35, .55] },
  { id: 'vibora', tier: 2, name: 'Víbora venom', desc: 'Win 2 points with a víbora (angled swipe on a high ball). 14 points.', goal: { type: 'kind', kinds: ['vibora'], n: 2 }, limit: 14, band: [.3, .55] },
  { id: 'bandeja', tier: 2, name: 'Bandeja wall', desc: 'Win 3 points with a bandeja (straight swipe on a high ball). 15 points.', goal: { type: 'kind', kinds: ['bandeja'], n: 3 }, limit: 15, band: [.3, .55] },
  { id: 'break', tier: 2, name: 'Break of serve', desc: 'Win a game while the opponents are serving.', goal: { type: 'game', serving: false }, setup: { server: 'C' }, band: [.35, .6] },
  { id: 'comeback', tier: 2, name: 'From 0–40', desc: 'You are serving at 0–40. Win the game.', goal: { type: 'game', serving: true }, setup: { server: 'Player', pC: 3 }, band: [.3, .55] },
  { id: 'cuatro', tier: 2, name: 'Por cuatro', desc: 'Win a point with a smash that bounces out of the court (Overhead 4+, or a super smash). 16 points.', goal: { type: 'reason', re: 'cuatro|bounced back over', n: 1 }, limit: 16, band: [.3, .55] },
  { id: 'lovehold', tier: 2, name: 'Hold to love', desc: 'Win one of your team’s service games without losing a point. 4 games.', goal: { type: 'love', serving: true }, limitGames: 4, setup: { server: 'Player' }, band: [.3, .55] },
  { id: 'breakback', tier: 2, name: 'Break back', desc: 'They just broke you: 2–3, and they serve. Break straight back.', goal: { type: 'game', serving: false }, setup: { server: 'C', gP: 2, gC: 3 }, band: [.35, .6] },
  { id: 'glass3', tier: 2, name: 'Glass master', desc: 'Win 3 points in which you played a ball off the glass. 24 points.', goal: { type: 'glass', n: 3 }, limit: 24, band: [.3, .55] },
  { id: 'streak5', tier: 2, name: 'On fire', desc: 'Win 4 points in a row. 18 points.', goal: { type: 'streak', n: 4 }, limit: 18, band: [.3, .55] },
  { id: 'lvlint', tier: 2, name: 'Club champion', desc: 'Beat an Intermediate pair, first to 3 games.', goal: { type: 'set' }, games: 3, level: 'intermediate', band: [.35, .55] },
  { id: 'love', tier: 3, name: 'Flawless', desc: 'Win a game to love (4–0). You have 3 games.', goal: { type: 'love' }, limitGames: 3, band: [.5, .75] },
  { id: 'super', tier: 3, name: 'Super show', desc: 'Win 2 points with super shots (hard flick when SUPER is full). Starts with a full bar. 20 points.', goal: { type: 'kind', kinds: ['superdrive', 'supersmash'], n: 2 }, limit: 20, setup: { energy: 1 }, band: [.5, .75] },
  { id: 'tiebreak', tier: 3, name: 'Tie-break clutch', desc: 'Tie-break at 6–6 and you are 3–5 down. Win it.', goal: { type: 'set' }, games: 6, setup: { tie: true, gP: 6, gC: 6, pP: 3, pC: 5 }, band: [.55, .8] },
  { id: 'saveset', tier: 3, name: 'Save the set', desc: 'You are 3–5 down in the set. Win it.', goal: { type: 'set' }, games: 6, setup: { gP: 3, gC: 5 }, band: [.55, .8] },
  { id: 'giant', tier: 3, name: 'Giant killer', desc: 'Beat a World Finals pair, first to 3 games.', goal: { type: 'set' }, games: 3, band: [.82, .95] },
  { id: 'tb03', tier: 3, name: 'Tie-break comeback', desc: 'Tie-break at 6–6 and you are 0–3 down. Win it.', goal: { type: 'set' }, games: 6, setup: { tie: true, gP: 6, gC: 6, pP: 0, pC: 3 }, band: [.55, .8] },
  { id: 'rally14', tier: 3, name: 'Marathon point', desc: 'Win a point that lasts 14 shots or more. 25 points.', goal: { type: 'rally', len: 14, n: 1 }, limit: 25, band: [.5, .75] },
  { id: 'smash4', tier: 3, name: 'Smash show', desc: 'Win 4 points with smashes. 24 points.', goal: { type: 'kind', kinds: ['smash', 'kick', 'supersmash'], n: 4 }, limit: 24, band: [.5, .75] },
  { id: 'lvlpro', tier: 3, name: 'Pro tour', desc: 'Beat a Professional pair, first to 4 games.', goal: { type: 'set' }, games: 4, level: 'professional', band: [.35, .55] },
  { id: 'lvlwc', tier: 3, name: 'World champion', desc: 'Beat a World Class pair in a full set, first to 6 games.', goal: { type: 'set' }, games: 6, level: 'worldclass', band: [.35, .55] },
];
const CH_UNLOCK = { 1: 0, 2: 12, 3: 30 }, CH_TIER = { 1: 'Club', 2: 'Pro', 3: 'Legend' };
const chStars = () => Object.values(career.challenges || {}).reduce((a, b) => a + b, 0);
let CH = null;
function startChallenge(id) {
  const d = CHALLENGES.find(c => c.id === id); if (!d) return;
  CH = { d, pts: 0, won: 0, lost: 0, count: 0, games: 0, gameLost: 0, streak: 0, best: 0, done: null, stars: 0 };
  const opp = makeOpp(d.band || [.2, .5]);
  startMatch({ mode: 'challenge', id, level: d.level || null, partner: career.partner, games: d.games || 6, opp, label: 'Challenge · ' + d.name, src: 'ch:' + id });
  const su = d.setup || {};
  Object.assign(S, { pP: su.pP || 0, pC: su.pC || 0, gP: su.gP || 0, gC: su.gC || 0, tie: !!su.tie });
  if (su.server) S.serverIdx = su.server === 'Player' ? S.order.indexOf('Player') : S.order.findIndex(k => players[k].team === 'C');
  if (su.energy) S.energy = 1;
  newPoint(); renderBoard(); chBanner(); $('chal').hidden = false;
  call(d.name, d.desc, 3.2);
}
function chBanner() {
  if (!CH) return; const g = CH.d.goal, left = CH.d.limit ? ` · ${CH.d.limit - CH.pts} points left` : '';
  const txt = g.type === 'points' ? `Points ${CH.won}/${g.n} · they have ${CH.lost}/${g.fail}`
    : g.type === 'ace' ? `Serve winners ${CH.count}/${g.n}${left}` : g.type === 'streak' ? `In a row ${CH.streak}/${g.n} · best ${CH.best}${left}` : g.type === 'rally' || g.type === 'glass' ? `${CH.d.name}: ${CH.count}/${g.n}${left}` : g.type === 'kind' || g.type === 'reason' ? `${CH.d.name}: ${CH.count}/${g.n}${left}`
    : g.type === 'game' ? (g.serving ? 'Hold your serve' : 'Break their serve') : g.type === 'love' ? `Win a game to love · game ${CH.games + 1} of ${CH.d.limitGames}` : 'Win the set';
  $('chal').textContent = '🎯 ' + txt;
}
// called after every point while a challenge runs
function challengeAfterPoint(o, r, srvTeam, servedBy, gBefore) {
  if (!CH || CH.done !== null) return; const g = CH.d.goal; CH.pts++;
  if (o.winner === 'P') { CH.won++; CH.streak++; CH.best = Math.max(CH.best, CH.streak); } else { CH.lost++; CH.gameLost++; CH.streak = 0; }
  const gameEnded = S.gP + S.gC !== gBefore[0] + gBefore[1] || S.matchWinner, gameWonByUs = S.gP > gBefore[0] || S.matchWinner === 'P';
  const ourKind = o.winner !== 'P' ? null : r.hitter === 'Player' && r.lastHit === 'P' ? S.lastKind      // clean winner
    : r.lastHit === 'C' && S.prevShot && S.prevShot.who === 'Player' ? S.prevShot.kind : null;                // they missed your shot
  if (g.type === 'points') { if (CH.won >= g.n) CH.done = true; else if (CH.lost >= g.fail) CH.done = false; }
  else if (g.type === 'ace') { if (o.winner === 'P' && servedBy === 'Player' && (/Ace/.test(o.reason) || (r.shots <= 1 && r.lastHit === 'C'))) CH.count++; }
  else if (g.type === 'kind') { if (ourKind && g.kinds.includes(ourKind)) CH.count++; }
  else if (g.type === 'streak') { if (CH.streak >= g.n) CH.done = true; }
  else if (g.type === 'rally') { if (o.winner === 'P' && r.shots >= g.len) CH.count++; }
  else if (g.type === 'glass') { if (o.winner === 'P' && r.youGlass) CH.count++; }
  else if (g.type === 'reason') { if (o.winner === 'P' && new RegExp(g.re, 'i').test(o.reason)) CH.count++; }
  else if (g.type === 'game') { if (gameEnded) CH.done = gameWonByUs && (srvTeam === 'P') === g.serving; }
  else if (g.type === 'love') { if (gameEnded) { CH.games++; if (gameWonByUs && CH.gameLost === 0 && (!g.serving || srvTeam === 'P')) CH.done = true; else if (CH.games >= CH.d.limitGames) CH.done = false; CH.gameLost = 0; } }
  else if (g.type === 'set') { if (S.matchWinner) CH.done = S.matchWinner === 'P'; }
  if (CH.done === null && g.n && CH.count >= g.n) CH.done = true;
  if (CH.done === null && CH.d.limit && CH.pts >= CH.d.limit) CH.done = false;
  if (CH.done === null && S.matchWinner) CH.done = false;
  if (CH.done === null && CH.d.setup && CH.d.setup.always) S.serverIdx = S.order.indexOf('Player');      // you keep serving
  if (CH.done !== null) {
    const ratio = CH.d.limit ? CH.pts / CH.d.limit : 0;
    CH.stars = !CH.done ? 0 : g.type === 'points' ? (CH.lost === 0 ? 3 : CH.lost === 1 ? 2 : 1)
      : g.type === 'ace' ? (CH.pts <= 2 ? 3 : CH.pts <= 5 ? 2 : 1) : g.type === 'love' ? 4 - CH.games
      : g.type === 'game' || g.type === 'set' ? (CH.lost <= Math.max(1, CH.won * .3) ? 3 : CH.lost <= CH.won * .7 ? 2 : 1)
      : (ratio <= .5 ? 3 : ratio <= .8 ? 2 : 1);
    CH.stars = clamp(CH.stars, 0, 3); S.matchWinner = S.matchWinner || 'X';
  }
  chBanner();
}
// a tip after three failed tries at the same challenge (owner 27 Dec)
const CH_TIPS = { points: 'Play safe, deep shots down the middle and let them make the mistakes.', ace: 'Mix your serves: wide into the corner of the box, then straight at the T.',
  drop: 'Wait for a ball near the net, then a short soft swipe so it drops just over the net.', lob: 'When both opponents are at the net, swipe down to lob over them.',
  smash: 'Get under a high ball and flick hard when it drops to head height.', vibora: 'On a high ball, swipe at an angle across the court.',
  bandeja: 'On a high ball, swipe straight and controlled towards their back glass.', hold: 'Serve to the body and keep every ball deep.',
  brk: 'Return low and cross-court, then lob when they rush the net.', streak: 'Take fewer risks: keep the ball in play and wait for an easy ball to finish.',
  rally: 'Do not go for winners early; keep the ball deep until the rally is long enough.', glass: 'Let deep balls pass you, then hit them after they come off the glass.',
  cuatro: 'Smash a high ball near the net as hard as you can so it bounces out over the glass.', set: 'Practise at a lower level in Play now first, then come back.' };
function chTip(d) { const g = d.goal, k = (g.kinds || [])[0];
  return g.type === 'kind' ? CH_TIPS[k === 'chiquita' ? 'drop' : k === 'kick' || k === 'supersmash' ? 'smash' : k] : g.type === 'game' ? CH_TIPS[g.serving ? 'hold' : 'brk'] : g.type === 'love' ? CH_TIPS.hold
    : g.type === 'reason' ? CH_TIPS.cuatro : CH_TIPS[g.type] || ''; }
function finishChallenge() {
  $('hud').hidden = true; $('chal').hidden = true; prompt(''); ring.visible = boxHL.visible = reticle.visible = false;
  const d = CH.d, prev = (career.challenges || {})[d.id] || 0, gain = Math.max(0, CH.stars - prev);
  career.challenges = career.challenges || {}; if (CH.stars > prev) career.challenges[d.id] = CH.stars;
  dailyAdd('stars2', gain);
  const coins = gain * 30, xp = 20 + gain * 25 + (CH.done ? 15 : 0); career.coins += coins; const ups = gainXp(xp); saveCareer();
  $('resEyebrow').textContent = 'Challenge · ' + CH_TIER[d.tier];
  $('resTitle').innerHTML = CH.done ? `<em>${'★'.repeat(CH.stars)}</em>${'☆'.repeat(3 - CH.stars)}` : 'Not this time';
  career.chFails = career.chFails || {}; career.chFails[d.id] = CH.done ? 0 : (career.chFails[d.id] || 0) + 1; saveCareer();
  const tip = !CH.done && career.chFails[d.id] >= 3 ? chTip(d) : '';
  $('resSub').textContent = d.name + ': ' + (CH.done ? 'challenge complete.' : 'challenge failed. ' + d.desc) + (gain ? ` New best: ${CH.stars} stars.` : '') + (tip ? ' Tip: ' + tip : '');
  $('resLevel').hidden = !ups; $('resLevel').textContent = 'Level ' + career.level + ' reached · +' + ups * 2 + ' skill points';
  const rows = [['XP', '+' + xp, 'lime'], ['Coins', '+' + coins, 'gold'], ['Points played', CH.pts], ['Won', CH.won], ['Lost', CH.lost], ['Total stars', chStars() + ' / ' + CHALLENGES.length * 3]];
  $('resStats').innerHTML = rows.map(([k, v, c]) => `<div class="stat ${c || ''}"><b>${v}</b><span>${k}</span></div>`).join('');
  $('btnResNext').textContent = CH.done && CH.stars === 3 ? 'Next challenge' : 'Try again';
  const id = d.id, idx = CHALLENGES.findIndex(c => c.id === id), next = CHALLENGES[idx + 1], perfect = CH.done && CH.stars === 3;
  $('btnResNext').onclick = () => { if (perfect && next && chStars() >= CH_UNLOCK[next.tier]) startChallenge(next.id); else startChallenge(id); };
  if (CH.done) { sfx('cheer'); buzz([30, 50, 30]); }
  CH = null; if (S.ctx) S.ctx.level = null; showScreen('result'); if (typeof noteFinishedMatch === 'function') noteFinishedMatch('challenge');
}
function showChallenges() {
  const have = chStars(); let html = '';
  for (const t of [1, 2, 3]) { const locked = have < CH_UNLOCK[t];
    html += `<h3 class="eyebrow" style="margin:6px 0 0">${CH_TIER[t]} ${locked ? `· 🔒 needs ${CH_UNLOCK[t]} ★` : ''}</h3>`;
    html += CHALLENGES.filter(c => c.tier === t).map(c => { const st = (career.challenges || {})[c.id] || 0;
      return `<div class="tier ${locked ? 'locked' : ''}"><div><h3>${c.name}</h3><p>${c.desc}</p></div><div style="display:grid;gap:8px;justify-items:end"><div class="stars" style="font-size:20px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div>
        <button class="btn small" data-chal="${c.id}" ${locked ? 'disabled' : ''}>${st ? 'Replay' : 'Play'}</button></div></div>`; }).join(''); }
  $('chalList').innerHTML = html; showScreen('challenges'); $('chalStars').textContent = have + ' / ' + CHALLENGES.length * 3 + ' ★';
}
$('chalList').addEventListener('click', e => { const b = e.target.closest('button[data-chal]'); if (b && !b.disabled) { audio(); startChallenge(b.dataset.chal); } });
$('goChallenges').addEventListener('click', () => { audio(); showChallenges(); });

// ------------------------------------------------------------------ daily goals: 3 a day (same 3 for everyone on a given date), coins for each, a bonus for all 3. Device only.
var DAILY_READY = false;   // goHome() runs before this file's constants exist; the chip is drawn once they do
const DAILY_POOL = [
  { id: 'win2', text: 'Win 2 matches', n: 2 }, { id: 'play3', text: 'Play 3 matches', n: 3 }, { id: 'tour1', text: 'Play a championship match', n: 1 },
  { id: 'stars2', text: 'Earn 2 new challenge stars', n: 2 }, { id: 'smash3', text: 'Win 3 points with a smash', n: 3 }, { id: 'lob1', text: 'Win a point with a lob', n: 1 },
  { id: 'drop2', text: 'Win 2 points with a drop shot', n: 2 }, { id: 'rally10', text: 'Win a point that lasts 10 shots', n: 1 }, { id: 'ace2', text: 'Win 2 points straight off your serve', n: 2 },
  { id: 'glass2', text: 'Win 2 points where you played off the glass', n: 2 }, { id: 'pts25', text: 'Win 25 points', n: 25 } ];
const DAILY_COINS = 25, DAILY_BONUS = 50;
function dailyKey(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dailyPick(key) { let h = 2166136261; for (const c of key) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } const rnd = mulberry32(h >>> 0), ids = DAILY_POOL.map(g => g.id), out = [];
  while (out.length < 3) { const id = ids.splice(Math.floor(rnd() * ids.length), 1)[0]; out.push(id); } return out; }
function dailyState() { const key = dailyKey(); let st = null; try { st = JSON.parse(store.get('daily', '') || 'null'); } catch (e) {}
  if (!st || st.key !== key || !Array.isArray(st.ids)) { st = { key, ids: dailyPick(key), prog: {}, paid: {}, bonus: false }; store.set('daily', JSON.stringify(st)); }
  return st; }
function dailyDone(st) { return st.ids.filter(id => st.paid[id]).length; }
function dailyAdd(id, k) { if (!k || !DAILY_READY) return; const st = dailyState(); if (!st.ids.includes(id) || st.paid[id]) return; const g = DAILY_POOL.find(x => x.id === id);
  st.prog[id] = Math.min(g.n, (st.prog[id] || 0) + k);
  if (st.prog[id] >= g.n) { st.paid[id] = true; let coins = DAILY_COINS, msg = 'Daily goal done · +' + DAILY_COINS + ' coins';
    if (!st.bonus && dailyDone(st) === 3) { st.bonus = true; coins += DAILY_BONUS; msg = 'All 3 daily goals done · +' + (DAILY_COINS + DAILY_BONUS) + ' coins'; }
    career.coins += coins; saveCareer(); if (typeof badge === 'function' && S.mode === 'match') badge('dailyBadge', msg, 3); }
  store.set('daily', JSON.stringify(st)); dailyRender(); }
// after every point of a match (any mode except training)
function dailyPoint(o, r, servedBy) {
  if (S.mode !== 'match' || !o || o.fault && !o.winner) return; const won = o.winner === 'P'; if (!won) return;
  const ourKind = r.hitter === 'Player' && r.lastHit === 'P' ? S.lastKind : r.lastHit === 'C' && S.prevShot && S.prevShot.who === 'Player' ? S.prevShot.kind : null;
  const ourGlass = !!r.youGlass;
  dailyAdd('pts25', 1);
  if (['smash', 'kick', 'supersmash'].includes(ourKind)) dailyAdd('smash3', 1);
  if (ourKind === 'lob') dailyAdd('lob1', 1);
  if (ourKind === 'drop' || ourKind === 'chiquita') dailyAdd('drop2', 1);
  if (r.shots >= 10) dailyAdd('rally10', 1);
  if (servedBy === 'Player' && (/Ace/.test(o.reason || '') || (r.shots <= 1 && r.lastHit === 'C'))) dailyAdd('ace2', 1);
  if (ourGlass) dailyAdd('glass2', 1);
}
function dailyMatch(mode, won, forfeit) { if (forfeit || mode === 'challenge' || mode === 'online') return; dailyAdd('play3', 1); if (won) dailyAdd('win2', 1); if (mode === 'career') dailyAdd('tour1', 1); }
function dailyRender() { if (!DAILY_READY) return; const st = dailyState(), el = $('dailyChip'); if (el) { const n = dailyDone(st); el.textContent = 'Today ' + n + '/3'; el.classList.toggle('done', n === 3); }
  const list = $('dailyList'); if (!list || $('dailyBox').hidden) return;
  list.innerHTML = st.ids.map(id => { const g = DAILY_POOL.find(x => x.id === id), p = st.prog[id] || 0, ok = !!st.paid[id];
    return `<div class="dailyRow${ok ? ' ok' : ''}"><span class="dTick">${ok ? '✓' : ''}</span><span class="dTxt"><b>${g.text}</b><small>${p}/${g.n} · +${DAILY_COINS} coins</small></span><i style="width:${Math.round(p / g.n * 100)}%"></i></div>`; }).join('');
  $('dailyBonus').textContent = st.bonus ? 'Bonus collected · +' + DAILY_BONUS + ' coins' : 'Finish all 3 for a bonus of ' + DAILY_BONUS + ' coins'; }
$('dailyChip').addEventListener('click', e => { e.stopPropagation(); audio(); $('dailyBox').hidden = false; dailyRender(); });
$('dailyClose').addEventListener('click', () => { $('dailyBox').hidden = true; });
DAILY_READY = true; dailyRender();
if (window.__padel) Object.assign(window.__padel, { dailyState, dailyAdd, dailyPick, DAILY_POOL, CHALLENGES, CH_UNLOCK, startChallenge, challengeAfterPoint, playNowAt, chStars, chState: () => CH && { id: CH.d.id, pts: CH.pts, count: CH.count, streak: CH.streak, done: CH.done } });
