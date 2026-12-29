
// ------------------------------------------------------------------ opponents + tournaments
function makeOpp(band, used) {
  const lp = settings.roster === 'lowveld' ? makeLowveldPair(band, used) : null;
  const names = lp ? lp.players.map(p => lpName(p[0])) : [...SURNAMES].filter(n => !(used && used.has(n))).sort(() => Math.random() - .5).slice(0, 2);
  if (!lp && used) names.forEach(n => used.add(n));
  const kit = lp ? LP_FR[lp.fr][1] : pick(KITS);
  const ratings = [rand(band[0], band[1]), rand(band[0], band[1])];
  const looks = [0, 1].map(i => ({ skin: pick(LOOK.skin), hair: pick(LOOK.hair), hairColor: pick(LOOK.hairColor), shirt: i ? shade(kit, .78) : kit, shorts: pick(['#1b2333', '#0b0b0b', '#f3f6fb']), racket: pick(LOOK.racket), hand: Math.random() < .15 ? 'L' : 'R' }));
  return { name: names.join(' / '), short: names.join(' & '), ratings, styles: [pick(['attacker', 'defender', 'allround']), pick(['attacker', 'defender', 'allround'])],
    looks, nums: [1 + Math.floor(Math.random() * 30), 1 + Math.floor(Math.random() * 30)], kit, rating: Math.round((ratings[0] + ratings[1]) * 50),
    team: lp ? LP_FR[lp.fr][0] : '', full: lp ? lp.players.map(p => p[0]) : null };
}
const ourName = () => (career.name || 'You') + ' + ' + PART[career.partner].short;
function enterTier(id) {
  const t = TIER[id], teams = [{ us: true, name: ourName(), rating: teamRating(career.partner) }];
  const used = new Set();   // nobody plays for two teams in one draw
  for (let i = 1; i < t.size; i++) { const o = makeOpp(t.band, used); teams.push({ name: o.name, rating: o.rating, opp: o }); }
  const order = teams.map((_, i) => i).sort(() => Math.random() - .5), r0 = [];
  for (let i = 0; i < order.length; i += 2) r0.push({ a: order[i], b: order[i + 1], w: null, score: '' });
  career.tour = { tier: id, teams, rounds: [r0], round: 0, out: false };
  saveCareer(); showBracket();
}
function ourMatch() { const T = career.tour; return T && T.rounds[T.round].find(m => (m.a === 0 || m.b === 0) && m.w === null); }
// AI v AI results come from the same scoring engine as played matches (SCORING).
function simScore(N, pA) { const r = SCORING.simulate(pA == null ? .5 : pA, { games: N }); return r.a > r.b ? [r.a, r.b] : [r.b, r.a]; }
function isValidMatchScore(a, b, N) { return SCORING.validFinal(a, b, { games: N }); }
function simMatch(m, teams) {
  const ra = teams[m.a].rating, rb = teams[m.b].rating, pA = 1 / (1 + Math.exp(-(ra - rb) / 9));
  // match-win chance pA becomes a per-point chance, then the match is played out point by point
  const pt = .5 + (pA - .5) * .22, r = SCORING.simulate(pt, { games: 3 });
  m.w = r.winner === 'A' ? m.a : m.b; m.score = r.a + '–' + r.b;
}
function advanceTour(won, score) {
  const T = career.tour, m = ourMatch(); if (!m) return null;
  m.w = won ? 0 : (m.a === 0 ? m.b : m.a); m.score = m.a === 0 ? score : score.split('–').reverse().join('–');
  T.rounds[T.round].forEach(x => { if (x.w === null) simMatch(x, T.teams); });
  const rounds = ROUND_NAMES[TIER[T.tier].size];
  if (!won) { T.out = true; return { done: true, place: rounds[T.round] }; }
  if (T.round === rounds.length - 1) return { done: true, place: 'Champion' };
  const winners = T.rounds[T.round].map(x => x.w), next = [];
  for (let i = 0; i < winners.length; i += 2) next.push({ a: winners[i], b: winners[i + 1], w: null, score: '' });
  T.rounds.push(next); T.round++;
  return { done: false };
}

// ------------------------------------------------------------------ rewards
let nudgeUp = null;
function finishMatch(forfeit) {
  if (S.settled || !S.ctx) return;                                 // settled exactly once (no double rewards); nothing to settle without a match context
  S.settled = true; nudgeUp = null;
  if (typeof logEvent === 'function' && S.ctx) { const chal = S.ctx.mode === 'challenge' && typeof CH !== 'undefined' && CH;   // challenges: done counts as won; detail names the challenge, points won-lost and stars (owner 27 Dec)
    logEvent(forfeit ? 'quit' : chal ? (CH.done ? 'won' : 'lost') : (S.matchWinner === 'P' ? 'won' : 'lost'), S.ctx.mode,
      chal ? 'ch:' + CH.d.id + ' ' + CH.won + '-' + CH.lost + ' ' + (CH.stars || 0) + 'star' : S.gP + '-' + S.gC + (S.ctx.src ? ' ' + S.ctx.src : '')); }
  if (S.ctx && S.ctx.mode === 'challenge') { if (forfeit && CH) { CH.done = false; CH.stars = 0; } return finishChallenge(); }
  $('hud').hidden = true; prompt(''); ring.visible = boxHL.visible = reticle.visible = false;
  if (S.ctx && S.ctx.mode === 'career' && !career.tour) S.ctx = { ...S.ctx, mode: 'quick' };   // championship already over: settle it as a friendly, never crash
  const ctx = S.ctx, won = !forfeit && S.matchWinner === 'P', st = S.stats, score = S.gP + '–' + S.gC;
  const t = ctx.mode === 'career' ? TIER[career.tour.tier] : null, mult = t ? t.xp : .5;
  // Retiring earns only what was played (points and winners): no completion XP, no placement XP, no prize money.
  let xp = Math.round((forfeit ? 4 * st.ptsWon + 10 * st.winners : 30 + 4 * st.ptsWon + 10 * st.winners + (won ? 50 : 10)) * mult), coins = t && won ? 15 * t.stars : 0;
  let headline = won ? 'Match won' : (forfeit ? 'Retired' : 'Match lost'), eyebrow = ctx.label || 'Quick match', extra = '';
  if (ctx.mode === 'career') {
    const res = advanceTour(won, forfeit ? '0–3' : score);
    if (res && res.done) {
      const place = res.place, prizeShare = forfeit ? 0 : ({ Champion: 1, Final: .4, 'Semi-final': .18, 'Quarter-final': .08 }[place] || 0);
      const prize = Math.round(t.prize * prizeShare); coins += prize;
      if (!forfeit) xp += Math.round((place === 'Champion' ? 150 : place === 'Final' ? 70 : 25) * t.xp);
      if (place === 'Champion') { career.titles[t.id] = (career.titles[t.id] || 0) + 1; headline = 'Champions!'; eyebrow = t.name; extra = 'You lift the ' + t.name + ' trophy.'; sfx('cheer'); buzz([40, 60, 40, 60, 80]); }
      else extra = forfeit ? 'You retired in the ' + place.toLowerCase() + ', so no prize money.' : 'Knocked out in the ' + place.toLowerCase() + '. Prize money: ' + prize + '.';
      career.lastTour = { tier: t.id, place }; career.tour = null;
    } else if (res) extra = 'Through to the ' + ROUND_NAMES[t.size][career.tour.round].toLowerCase() + '.';
  }
  if (won) career.record.w++; else career.record.l++;
  if (ctx.mode === 'quick') { const k = settings.diff in DIFF ? settings.diff : 'intermediate'; career.recordBy = career.recordBy || {}; const r = career.recordBy[k] = career.recordBy[k] || { w: 0, l: 0 }; if (won) r.w++; else r.l++;
    extra = (extra ? extra + ' ' : '') + 'Your record at ' + DIFF[k].label + ': ' + r.w + ' won, ' + r.l + ' lost.';
    // three wins in a row without dropping a game at this level: suggest the next level (owner 27 Dec)
    const run = String(store.get('easyRun', '')).split(':'), n = won && !forfeit && S.gC === 0 ? (run[0] === k ? (+run[1] || 0) : 0) + 1 : 0;
    store.set('easyRun', k + ':' + n); const keys = Object.keys(DIFF), up = keys[keys.indexOf(k) + 1];
    if (n >= 3 && up) { nudgeUp = up; extra += ' Three wins in a row without losing a game. Ready for ' + DIFF[up].label + '?'; } }
  career.coins += coins; const ups = gainXp(xp);
  saveCareer();
  $('resEyebrow').textContent = eyebrow; $('resTitle').innerHTML = won ? headline.replace(/(won|Champions!)/, '<em>$1</em>') : headline;
  $('resSub').textContent = (forfeit ? 'You retired from the match.' : 'You and ' + PART[ctx.partner].short + ' ' + (won ? 'beat ' : 'lost to ') + ctx.opp.name + ' ' + score + '.') + (extra ? ' ' + extra : '');
  $('resLevel').hidden = !ups; $('resLevel').textContent = 'Level ' + career.level + ' reached · +' + ups * 2 + ' skill points';
  const rows = [['XP', '+' + xp, 'lime'], ['Coins', '+' + coins, 'gold'], ['Your winners', st.winners], ['Your errors', st.errors], ['Smashes', st.smashes],
    ['Bandejas', st.bandejas], ['Víboras', st.viboras], ['Drop shots', st.drops], ['Chiquitas', st.chiquitas], ['Longest rally', st.longest]];
  $('resStats').innerHTML = rows.map(([k, v, c]) => `<div class="stat ${c || ''}"><b>${v}</b><span>${k}</span></div>`).join('');
  $('btnResNext').textContent = ctx.mode === 'career' ? (career.tour ? 'Back to the draw' : 'Championships') : nudgeUp ? 'Try ' + DIFF[nudgeUp].label : 'Play again';
  const upTo = nudgeUp;
  $('btnResNext').onclick = () => { if (ctx.mode === 'career') { career.tour ? showBracket() : showChamps(); } else if (upTo) { store.set('easyRun', ''); playNowAt(upTo); } else showToss({ ...ctx, opp: makeOpp(diffBand()) }); };
  if (typeof dailyMatch === 'function') dailyMatch(ctx.mode, won, forfeit);
  showScreen('result');
  if (typeof noteFinishedMatch === 'function') noteFinishedMatch(ctx.mode);
  netAfterFinish();
}

function gainXp(xp) { addWeekXp(xp); career.xp += xp; let ups = 0;
  while (career.xp >= xpNeed(career.level) && career.level < 40) { career.xp -= xpNeed(career.level); career.level++; career.sp += 2; ups++; } return ups; }
// ------------------------------------------------------------------ screens
const SCREENS = ['home', 'challenges', 'champs', 'bracketView', 'player', 'partners', 'quick', 'toss', 'pause', 'result', 'training', 'leaders', 'settings', 'feedback', 'friend'];
function showScreen(id) {
  if (id === 'result' && typeof resetRate === 'function') resetRate();
  SCREENS.forEach(s => { $(s).hidden = s !== id; }); if (id !== 'result' && $('rateAsk')) $('rateAsk').hidden = true;
  if (id) { S.phase = 'menu'; S.paused = false; $('hud').hidden = true; if (id !== 'pause') crowd(false); }
  document.querySelectorAll('.coins').forEach(el => { if (el.id !== 'homeCoins' && el.id !== 'chalStars') el.textContent = career.coins; });
}
function initials(n) { return (n || 'You').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase(); }
function renderHome() {
  $('homeName').textContent = career.name || 'You'; const av = $('homeAvatar'); av.textContent = initials(career.name); av.style.background = career.look.shirt;
  $('homeLvl').textContent = `Level ${career.level} · ${career.record.w}–${career.record.l} record · team rating ${teamRating(career.partner)}`;
  $('homeXp').style.width = Math.round(career.xp / xpNeed(career.level) * 100) + '%';
  $('homeCoins').textContent = career.coins;
  $('homeTrophies').innerHTML = TIERS.filter(t => career.titles[t.id]).map(t => `<span class="trophy">${t.name}${career.titles[t.id] > 1 ? ' ×' + career.titles[t.id] : ''}</span>`).join('');
  const T = career.tour; $('champHint').textContent = T ? `In progress: ${TIER[T.tier].name} · ${ROUND_NAMES[TIER[T.tier].size][T.round]}` : 'Win titles from the Lowveld Club Open to the World Padel Finals.';
  $('spBadge').hidden = !career.sp; $('spBadge').textContent = career.sp + ' skill point' + (career.sp > 1 ? 's' : '') + ' to spend';
  $('partnerHint').textContent = `Partner: ${PART[career.partner].name} (${partnerRating(PART[career.partner])})`;
  const done = DRILLS.filter(d => career.drills[d.id]).length; $('trainHint').textContent = done ? `Best scores in ${done} of ${DRILLS.length} drills. Earn XP between tournaments.` : 'Ball-machine drills that earn XP.';
  $('leadHint').textContent = `${careerPoints(career)} ranking points · ${career.week.key === weekKey() ? career.week.xp : 0} XP this week`;
  renderSaveState();
}
function goHome() { if (netActive()) netClose(true); showScreen('home'); renderHome(); if (typeof dailyRender === 'function') dailyRender(); rebuildMenuScene(); const pn = $('playNowSub'); if (pn) pn.textContent = career.record.w + career.record.l ? 'Choose your level · ' + career.record.w + ' won, ' + career.record.l + ' lost' : 'Choose your level and play'; }
function tierState(t) {
  const lv = career.level >= t.minLevel, prev = !t.needs || career.titles[t.needs];
  return { open: lv || (t.needs && career.titles[t.needs]) || !t.needs, why: !t.needs ? '' : `Reach level ${t.minLevel} or win the ${TIER[t.needs].name}` , lv, prev };
}
function showChamps() {
  const T = career.tour;
  $('tierList').innerHTML = TIERS.map(t => { const st = tierState(t), active = T && T.tier === t.id, busy = T && !active;
    const btn = active ? `<button class="btn small" data-tier="${t.id}">Continue</button>` : st.open ? `<button class="btn small" data-tier="${t.id}" ${busy ? 'disabled' : ''}>Enter</button>` : `<button class="btn small ghost" disabled>Locked</button>`;
    return `<div class="tier ${st.open ? '' : 'locked'}"><div><h3>${t.name} <span class="stars">${'★'.repeat(t.stars)}</span></h3>
      <p>${t.size} teams · winner's prize ${t.prize} coins · opponents rated ${Math.round(t.band[0] * 100)}–${Math.round(t.band[1] * 100)}${career.titles[t.id] ? ' · won ×' + career.titles[t.id] : ''}</p>
      ${t.minDiff ? `<p class="tierDiff">Opponents: ${DIFF[t.minDiff].label} or harder</p>` : ''}
      ${st.open ? (busy ? '<p>Finish your current championship first.</p>' : '') : `<p>${st.why}</p>`}</div>${btn}</div>`; }).join('');
  showScreen('champs');
}
$('tierList').addEventListener('click', e => { const b = e.target.closest('button[data-tier]'); if (!b || b.disabled) return;
  if (career.tour && career.tour.tier === b.dataset.tier) showBracket(); else enterTier(b.dataset.tier); });
function showBracket() {
  const T = career.tour; if (!T) return showChamps();
  T.teams[0].name = ourName(); T.teams[0].rating = teamRating(career.partner);
  const t = TIER[T.tier], names = ROUND_NAMES[t.size], m = ourMatch();
  $('brTier').textContent = t.name; $('brTitle').textContent = names[T.round];
  const opp = m ? T.teams[m.a === 0 ? m.b : m.a] : null;
  $('brSub').textContent = opp ? `${ourName()} (rated ${T.teams[0].rating}) against ${opp.opp && opp.opp.full ? opp.opp.full.join(' & ') + ' of ' + opp.opp.team : opp.name} (rated ${opp.rating}).` : '';
  let html = '';
  for (let r = 0; r < names.length; r++) {
    const matches = T.rounds[r] || Array.from({ length: t.size / Math.pow(2, r + 1) }, () => null);
    html += `<div class="round"><h4>${names[r]}</h4>` + matches.map(x => { if (!x) return `<div class="match"><div><span class="rating">To be decided</span></div><div><span class="rating">To be decided</span></div></div>`;
      const row = i => { const tm = T.teams[i], cls = [tm.us ? 'us' : '', x.w === null ? '' : x.w === i ? 'won' : 'lost'].join(' ');
        return `<div class="${cls}"><span>${tm.name}</span><span class="rating">${tm.rating}</span></div>`; };
      return `<div class="match ${x === m ? 'next' : ''}">${row(x.a)}${row(x.b)}${x.score ? `<div><span class="rating">Score</span><span>${x.score}</span></div>` : ''}</div>`; }).join('') + `</div>`;
  }
  $('bracket').innerHTML = html; $('btnRetire').textContent = 'Withdraw from this championship'; $('btnRetire').dataset.armed = '';
  showScreen('bracketView');
}
$('btnPlayNext').addEventListener('click', () => { const T = career.tour, m = ourMatch(); if (!m) return;
  const opp = T.teams[m.a === 0 ? m.b : m.a].opp, t = TIER[T.tier];
  const last = T.round === Math.log2(t.size) - 1;
  // each round tougher than the last; the final is the hardest match of the event. World Finals (owner 28 Dec): the
  // opponents also grow with your own level, so a built-up level-19 player still has to fight for the title.
  const grow = T.tier === 'world' ? clamp(((career.level || 1) - 12) * .004, 0, .04) : 0, ramp = T.round * .05 + (last ? .05 : 0) + grow;
  showToss({ mode: 'career', tier: T.tier, partner: career.partner, games: t.games || 3, opp, ramp, label: t.name + ' · ' + ROUND_NAMES[t.size][T.round] }); });
$('btnRetire').addEventListener('click', e => { const b = e.currentTarget;
  if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to withdraw (no prize money)'; return; }
  career.tour = null; saveCareer(); showChamps(); });
let partnersReturn = 'home';
$('btnPartnerFromBr').addEventListener('click', () => { partnersReturn = 'bracket'; showPartners(); });

// partners
function avatarHTML(look, name) { return `<div class="avatar" style="background:${look.shirt}">${initials(name)}</div>`; }
function showPartners() {
  $('partnerGrid').innerHTML = PARTNERS.map(p => { const owned = career.owned.includes(p.id), sel = career.partner === p.id;
    const bars = [['Speed', p.st.speed], ['Control', p.st.control], ['Reach', p.st.reach], ['Power', p.st.power]]
      .map(([k, v]) => `<span>${k}</span><i><b style="width:${v * 10}%"></b></i><span>${v}</span>`).join('');
    let btn;
    if (sel) btn = `<button class="btn small" disabled>Your partner</button>`;
    else if (owned) btn = `<button class="btn small" data-pick="${p.id}">Play with ${p.short}</button>`;
    else if (career.level < p.lvl) btn = `<button class="btn small ghost" disabled>Reach level ${p.lvl}</button>`;
    else btn = `<button class="btn small" data-buy="${p.id}" ${career.coins < p.cost ? 'disabled' : ''}>Sign for ${p.cost} coins</button>`;
    return `<div class="pcard ${sel ? 'sel' : ''}"><header>${avatarHTML(p.look, p.name)}<div><h3>${p.name}</h3><div class="role">${ROLE[p.style]} · rated ${partnerRating(p)}</div></div></header>
      <div class="mini">${bars}</div><p class="bio">${p.bio}</p>${btn}</div>`; }).join('');
  showScreen('partners');
}
$('partnerGrid').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.buy) { const p = PART[b.dataset.buy]; if (career.coins < p.cost) return; career.coins -= p.cost; career.owned.push(p.id); career.partner = p.id; sfx('cheer', .6); }
  if (b.dataset.pick) career.partner = b.dataset.pick;
  saveCareer(); showPartners(); });
$('partnersBack').addEventListener('click', () => { if (partnersReturn === 'bracket') showBracket(); else goHome(); });

// my player
const ATTR_HINT = Object.fromEntries(ATTRS.map(a => [a[0], a[2]]));
const skillPrice = v => 80 + 40 * v;             // coins for one point when you have no skill points left
const RESET_COST = 50;
function renderSkills() {
  const need = xpNeed(career.level);
  $('plLvl').textContent = career.level; $('plSp').textContent = career.sp; $('plXp').style.width = Math.round(career.xp / need * 100) + '%';
  $('plXpTxt').textContent = `${career.xp} / ${need} XP to level ${career.level + 1}`;
  document.querySelector('.sp-pill').classList.toggle('empty', !career.sp);
  document.querySelectorAll('.coins').forEach(el => { if (el.id !== 'homeCoins' && el.id !== 'chalStars') el.textContent = career.coins; });
  $('attrList').innerHTML = ATTRS.map(([k, lab]) => { const v = career.attrs[k], price = skillPrice(v), max = v >= 10;
    const label = max ? 'MAX' : career.sp ? '+1' : '🪙' + price, can = !max && (career.sp > 0 || career.coins >= price);
    return `<div class="attr"><span class="lab">${lab}</span><div class="meter">${Array.from({ length: 10 }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}</div>
      <span class="val">${v}</span><button class="plus ${career.sp || max ? '' : 'buy'}" data-attr="${k}" aria-label="Raise ${lab}" ${can ? '' : 'disabled'}>${label}</button><span class="hint">${ATTR_HINT[k]}</span></div>`; }).join('');
  const spent = Object.values(career.attrs).reduce((a, v) => a + v - 3, 0);
  $('btnResetSkills').disabled = spent <= 0 || career.coins < RESET_COST;
  $('btnResetSkills').textContent = spent > 0 ? `Reset skills · get ${spent} points back · 🪙${RESET_COST}` : 'Reset skills';
}
$('attrList').addEventListener('click', e => { const b = e.target.closest('button[data-attr]'); if (!b || b.disabled) return;
  const k = b.dataset.attr, v = career.attrs[k], lab = ATTRS.find(a => a[0] === k)[1]; if (v >= 10) return;
  if (career.sp > 0) { career.sp--; $('spMsg').textContent = `${lab} ${v} → ${v + 1}. Used 1 skill point, ${career.sp} left.`; }
  else if (career.coins >= skillPrice(v)) { career.coins -= skillPrice(v); $('spMsg').textContent = `${lab} ${v} → ${v + 1}. Paid ${skillPrice(v)} coins.`; }
  else return;
  career.attrs[k]++; saveCareer(); renderSkills(); previewSwing('fore'); sfx('cheer', .25); });
$('btnResetSkills').addEventListener('click', () => { const spent = Object.values(career.attrs).reduce((a, v) => a + v - 3, 0);
  if (spent <= 0 || career.coins < RESET_COST) return;
  career.coins -= RESET_COST; for (const k of Object.keys(career.attrs)) career.attrs[k] = 3; career.sp += spent;
  $('spMsg').textContent = `Skills reset. You have ${career.sp} skill points to spend again.`; saveCareer(); renderSkills(); });
function renderLook() {
  const L = career.look, sw = (key, list) => `<div class="swatches">${list.map(c => `<button class="sw" data-look="${key}" data-v="${c}" style="background:${c}" aria-label="${key} ${c}" aria-pressed="${L[key] === c}"></button>`).join('')}</div>`;
  $('lookOpts').innerHTML = `
    <label for="inName">Name</label><input id="inName" class="txt" maxlength="14" value="${(career.name || '').replace(/"/g, '&quot;')}">
    <label for="inCountry">Country</label><select id="inCountry" class="txt">${COUNTRIES.map(([c, n]) => `<option value="${c}" ${career.country === c ? 'selected' : ''}>${flag(c)} ${n}</option>`).join('')}</select>
    <label for="inNum">Number</label><input id="inNum" class="txt" type="number" min="1" max="99" value="${career.num}" style="max-width:90px">
    <span class="lab">Plays</span><div class="seg"><button data-look="hand" data-v="R" aria-pressed="${L.hand !== 'L'}">Right-handed</button><button data-look="hand" data-v="L" aria-pressed="${L.hand === 'L'}">Left-handed</button></div>
    ${REAL.ready && realWanted() ? `<span class="lab">Body</span><div class="seg">${[['remy', 'Remy'], ['josh', 'Josh'], ['sophie', 'Sophie']].map(([v, n]) => `<button data-look="body" data-v="${v}" aria-pressed="${(L.body || 'remy') === v}">${n}</button>`).join('')}</div>` : ''}
    <span class="lab">Skin</span>${sw('skin', LOOK.skin)}
    <span class="lab">Hair</span><div class="seg">${LOOK.hair.map(h => `<button data-look="hair" data-v="${h}" aria-pressed="${L.hair === h}">${HAIR_NAMES[h]}</button>`).join('')}</div>
    <span class="lab">Hair colour</span>${sw('hairColor', LOOK.hairColor)}
    <span class="lab">Shirt</span>${sw('shirt', LOOK.shirt)}
    <span class="lab">Shorts</span>${sw('shorts', LOOK.shorts)}
    <span class="lab">Racket</span>${sw('racket', LOOK.racket)}`;
  $('inName').addEventListener('input', e => { career.name = e.target.value.trim().slice(0, 14) || 'You'; saveSoon(); });
  $('inName').addEventListener('change', rebuildPreview);
  $('inCountry').addEventListener('change', e => { career.country = e.target.value; saveSoon(); });
  $('inNum').addEventListener('change', e => { career.num = clamp(Math.round(+e.target.value || 8), 1, 99); e.target.value = career.num; saveSoon(); rebuildPreview(); });
}
$('lookOpts').addEventListener('click', e => { const b = e.target.closest('[data-look]'); if (!b) return;
  career.look[b.dataset.look] = b.dataset.v; saveSoon(); renderLook(); rebuildPreview(); });
let saveT = 0; function saveSoon() { clearTimeout(saveT); saveT = setTimeout(saveCareer, 600); }
function setTab(skills) { $('tabSkills').setAttribute('aria-selected', String(skills)); $('tabLook').setAttribute('aria-selected', String(!skills));
  $('paneSkills').hidden = !skills; $('paneLook').hidden = skills; }
$('tabSkills').addEventListener('click', () => setTab(true)); $('tabLook').addEventListener('click', () => setTab(false));
function showPlayer() { renderSkills(); renderLook(); setTab(true); rebuildPreview(); showScreen('player'); }

// live 3D preview of your player
let pv = null;
function initPreview() {
  try {
    const canvas = $('preview'), r2 = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r2.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r2.setSize(240, 280, false); r2.outputEncoding = THREE.sRGBEncoding;
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xdfe9ff, 0x223, .9)); const d = new THREE.DirectionalLight(0xffffff, .9); d.position.set(2, 4, 3); sc.add(d);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(.9, 40), new THREE.MeshStandardMaterial({ color: 0x1f5fcf, roughness: 1 })); floor.rotation.x = -Math.PI / 2; sc.add(floor);
    const cam = new THREE.PerspectiveCamera(32, 240 / 280, .1, 20); cam.position.set(0, 1.25, 3.7); cam.lookAt(0, .95, 0);
    pv = { r2, sc, cam, model: null, p: { vx: 0, vz: 0, run: 0, swing: 0, swingType: 'fore' }, t: 0, k: 0 };
  } catch (e) { pv = null; }
}
function rebuildPreview() { if (!pv) return; if (pv.model) disposeModel(pv.model); pv.model = makePlayer(career.look, career.num, undefined, 0, career.name); pv.sc.add(pv.model.g); pv.p.mesh = pv.model; }
function previewSwing(type) { if (pv) { pv.p.swing = .32; pv.p.swingType = type; } }
function drawPreview(dt) {
  if (!pv || !pv.model || $('player').hidden) return;
  pv.t += dt; pv.model.g.rotation.y = .4 + pv.t * .7;           // slow turntable: front and back
  if (pv.t > 2.4) { pv.t = 0; pv.k = (pv.k + 1) % 4; previewSwing(['fore', 'over', 'back', 'serve'][pv.k]); }
  pv.p.swing = Math.max(0, pv.p.swing - dt * .8); animatePlayer(pv.p, dt); pv.r2.render(pv.sc, pv.cam);
}

// quick match + toss
const diffBand = () => [.35, .55];   // quick-match opponents; the difficulty level (DIFF) shifts them when the match starts
function showQuick() {
  $('qPartner').innerHTML = career.owned.map(id => `<button data-v="${id}" aria-pressed="${career.partner === id}">${PART[id].short}</button>`).join('');
  showScreen('quick');
}
$('qPartner').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; career.partner = b.dataset.v; saveCareer(); showQuick(); });
$('btnQuickGo').addEventListener('click', () => { audio(); showToss({ mode: 'quick', partner: career.partner, games: settings.games, opp: makeOpp(diffBand()), label: '' }); });
let pendingCtx = null;
function showToss(ctx) {
  pendingCtx = ctx; const won = Math.random() < .5, seg = $('optStart');
  if (!won) settings.start = Math.random() < .5 ? 'serve' : 'receive';
  $('tossTitle').textContent = won ? 'You won the toss' : ctx.opp.short + ' won the toss';
  $('tossText').textContent = won ? 'Choose whether your team serves or receives first, then your side.'
    : 'They chose to ' + (settings.start === 'serve' ? 'receive' : 'serve') + ', so your team starts by ' + (settings.start === 'serve' ? 'serving' : 'receiving') + '. Pick your side.';
  seg.querySelectorAll('button').forEach(b => { b.setAttribute('aria-disabled', String(!won)); b.setAttribute('aria-pressed', String(b.dataset.v === settings.start)); });
  showScreen('toss');
}
$('btnStart').addEventListener('click', () => { audio(); if (pendingCtx) startMatch({ ...pendingCtx, partner: career.partner }); });

// menu scene: your team and a sparring pair on court behind the menus
function rebuildMenuScene() { drillReset(); S.mode = 'match'; buildModels({ partner: career.partner, opp: menuOpp }); for (const p of Object.values(players)) { p.x = p.home[0]; p.z = p.home[1]; } }
const menuOpp = makeOpp([.3, .5]);
function realArrived() { if (S.phase === 'menu') { rebuildMenuScene(); setTimeout(warmShaders, 0); } if (!$('player').hidden) { renderLook(); rebuildPreview(); } }
setTimeout(() => loadRealPlayers(realArrived), 0);

// ------------------------------------------------------------------ wiring
for (const seg of document.querySelectorAll('.seg[data-key]')) {
  const key = seg.dataset.key;
  const sync = () => seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(String(settings[key]) === b.dataset.v)));
  seg._sync = sync;
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    settings[key] = key === 'games' ? +b.dataset.v : b.dataset.v; if (key !== 'start') store.set(key === 'controls' ? 'controls_v3' : key === 'cam' ? 'cam_v2' : key, b.dataset.v); document.querySelectorAll('.seg[data-key="' + key + '"]').forEach(s2 => s2._sync ? s2._sync() : 0); if (key === 'side') applySides(); if (key === 'players') { loadRealPlayers(realArrived); rebuildMenuScene(); } if (key === 'quality') { applyQuality(settings.quality === 'auto' ? (mobile ? 'medium' : 'high') : settings.quality); if (typeof applyLite === 'function') applyLite(); } if (key === 'voice' && settings.voice === '1') speak('Fifteen love'); renderSettingsHint(); if (key === 'controls') applyControlsClass(); if (key === 'roster') applyRoster(); if (key === 'court') setCourtColour(settings.court); });
  sync();
}
document.querySelectorAll('[data-go="home"]').forEach(b => b.addEventListener('click', goHome));
$('goChamps').addEventListener('click', () => { audio(); showChamps(); });
$('goQuick').addEventListener('click', () => { audio(); showQuick(); });
// Play now: one tap from the home screen into a short quick match (3 games) with your partner, no setup screens.
// Play now: pick a level first (Beginner suggested for new players), each level shows your won/lost record there
const LEVEL_BLURB = { beginner: 'New to the game', intermediate: 'Club player', professional: 'Strong opponents', worldclass: 'The very best' };
const recAt = k => (career.recordBy && career.recordBy[k]) || { w: 0, l: 0 };
function openLevelPick() {
  const fresh = !(career.record.w + career.record.l), cur = fresh && !store.get('diffPicked', '') ? 'beginner' : settings.diff;
  $('levelList').innerHTML = Object.entries(DIFF).map(([k, d]) => { const r = recAt(k);
    return `<button class="levelBtn${k === cur ? ' sel' : ''}" data-v="${k}"><span><b>${d.label}${fresh && k === 'beginner' ? '<span class="tag">Start here</span>' : ''}</b><small>${LEVEL_BLURB[k] || ''}</small></span><span class="rec">${r.w + r.l ? r.w + ' won · ' + r.l + ' lost' : 'Not played yet'}</span></button>`; }).join('');
  $('levelPick').hidden = false;
}
function playNowAt(k) {
  settings.diff = k; store.set('diff', k); store.set('diffPicked', '1'); document.querySelectorAll('.seg[data-key="diff"]').forEach(sg => sg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === k))));
  $('levelPick').hidden = true; settings.start = Math.random() < .5 ? 'serve' : 'receive';
  startMatch({ mode: 'quick', partner: career.partner, games: diffCfg().games, opp: makeOpp(diffBand()), label: 'Quick match · ' + diffCfg().label, src: 'playnow' });
}
$('goPlayNow').addEventListener('click', () => { audio(); openLevelPick(); });
$('levelList').addEventListener('click', e => { const b = e.target.closest('.levelBtn'); if (b) playNowAt(b.dataset.v); });
$('levelPickClose').addEventListener('click', () => { $('levelPick').hidden = true; });
$('goPlayer').addEventListener('click', () => { audio(); showPlayer(); });
$('goPartners').addEventListener('click', () => { audio(); partnersReturn = 'home'; showPartners(); });
$('goTraining').addEventListener('click', () => { audio(); showTraining(); });
$('goSettings').addEventListener('click', () => { audio(); showScreen('settings'); });
$('goFeedback').addEventListener('click', () => { audio(); showFeedback(); });
$('pauseReport').addEventListener('click', async () => { $('reportMsg').textContent = 'Sending…'; $('reportMsg').textContent = (await diagSend('manual from pause menu')) ? 'Sent. Thank you, the developer will look at it.' : 'Could not send. Check your internet connection.'; });
if (/[?&]debug/.test(location.search)) $('dbg').hidden = false;
// Feedback from the pause menu opens over the paused match and returns to it. It never retires,
// settles or changes the match.
$('pauseFeedback').addEventListener('click', () => { if (!inMatch()) { showFeedback(); return; } showFeedback(true); });
function applyControlsClass() { document.body.classList.toggle('stick', settings.controls === 'stick'); document.body.classList.toggle('pro', settings.controls === 'pro'); }
function renderSettingsHint() { $('settingsHint').textContent = [({ pro: 'Console controls', stick: 'Simple controls' })[settings.controls] || 'Classic controls', settings.assist === '1' ? 'aim assist on' : 'aim assist off', 'graphics ' + settings.quality].join(' · '); }
applyControlsClass();
renderSettingsHint();
$('goLeaders').addEventListener('click', () => { audio(); showLeaders(); });
$('btnResHome').addEventListener('click', goHome);
$('btnPause').addEventListener('click', togglePause);
$('btnResume').addEventListener('click', togglePause);
// Quitting a championship match is a retirement: ask first.
$('btnQuit').addEventListener('click', () => {
  if (S.ctx && S.ctx.mode === 'career') { $('pause').hidden = true; $('retireAsk').hidden = false; $('retireKeep').focus(); return; }
  $('pause').hidden = true; S.paused = false; goHome(); });
$('retireKeep').addEventListener('click', () => { $('retireAsk').hidden = true; $('pause').hidden = false; });
$('retireGo').addEventListener('click', () => { $('retireAsk').hidden = true; S.paused = false; S.phase = 'done'; finishMatch(true); });
$('btnFull').addEventListener('click', () => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); } catch (e) {} });
$('btnSound').addEventListener('click', () => { settings.sound = !settings.sound; store.set('sound', settings.sound ? '1' : '0'); $('snWave').style.opacity = settings.sound ? 1 : .15; });
$('snWave').style.opacity = settings.sound ? 1 : .15;
document.addEventListener('visibilitychange', () => { if (document.hidden && inMatch() && !S.paused) togglePause(); });

// Owner-phone diagnostic, explicitly opt-in. It uses an independent timer:
 // if the render loop throws, pointer events and the last error remain visible.
function installInputDebug() {
  if(new URLSearchParams(location.search).get('debug')!=='input')return;
  const panel=document.createElement('pre');panel.id='inputDebug';panel.setAttribute('aria-label','Input diagnostics');
  Object.assign(panel.style,{position:'fixed',top:'max(4px,env(safe-area-inset-top))',right:'4px',zIndex:'2147483647',
    margin:'0',padding:'7px',borderRadius:'6px',background:'rgba(0,10,16,.91)',color:'#c8ffe6',
    font:'11px/1.25 monospace',whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxWidth:'min(94vw,440px)',pointerEvents:'none'});
  document.body.appendChild(panel);
  const types=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'];
  const counts={down:0,move:0,up:0,cancel:0,lost:0},stageCounts={down:0,move:0,up:0,cancel:0,lost:0};
  const key=t=>t==='lostpointercapture'?'lost':t.replace('pointer','');
  const history=[];let lastError='',lastNonzero=null,lastPosition=null;
  for(const type of types) {
    window.addEventListener(type,e=>{
      counts[key(type)]++;
      const target=e.target;
      const entry=key(type)+' #'+e.pointerId+' '+(e.pointerType||'?')+' '+Math.round(e.clientX||0)+','+Math.round(e.clientY||0)+' '+(target?.id||target?.tagName||'?');
      if(type==='pointermove' && history[0]?.startsWith('move #'+e.pointerId+' '))history[0]=entry;
      else {history.unshift(entry);if(history.length>4)history.pop();}
    },{capture:true,passive:true});
    stageEl.addEventListener(type,()=>{stageCounts[key(type)]++;},{capture:true,passive:true});
    if(type==='pointermove')stageEl.addEventListener(type,()=>{if(input.mx||input.mz)lastNonzero=[input.mx,input.mz,performance.now()];},{passive:true});
  }
  window.addEventListener('error',e=>{if(e.message)lastError=e.message+(e.lineno?' @'+e.lineno+':'+e.colno:'');},true);
  window.addEventListener('unhandledrejection',e=>{lastError='Promise: '+(e.reason?.message||String(e.reason));});
  const f=x=>Number.isFinite(x)?x.toFixed(3):'-';
  function snapshot() {
    const p=players.Player,J=p?.mesh?.J,g=p?.mesh?.g;
    const v=Math.hypot(p?.vx||0,p?.vz||0);
    if(input.mx||input.mz)lastNonzero=[input.mx,input.mz,performance.now()];
    if(!lastPosition || Math.hypot(p.x-lastPosition.x,p.z-lastPosition.z)>.01)lastPosition={x:p.x,z:p.z,at:performance.now()};
    return {build:BUILD,phase:S.phase,paused:S.paused,simT:S.simT,controls:settings.controls,help:settings.auto,auto:S.lvl?.auto,
      quality:qLevel,pixelRatio:renderer.getPixelRatio?.(),clarity:renderClarityInfo(),modelReady:REAL.ready,modelFailed:REAL.failed,real:!!J?.real,body:J?.body,hand:p?.mesh?.lefty?'L':'R',dpr:devicePixelRatio,counts:{...counts},stageCounts:{...stageCounts},events:history.slice(),
      mx:input.mx,mz:input.mz,steer:!!input.steer,joyId:input.joyId,gsId:GS.id,gsMode:GS.mode,serveId:DIRECT_SERVE.id,
      x:p?.x,z:p?.z,speed:v,visibleX:g?.position?.x,visibleZ:g?.position?.z,clip:J?.cur,settled:!!J?.settledReady,grounded:!!J?.readyGroundApplied,
      lastNonzero,lastPosition,error:lastError||window.__padelLastAnimationError||''};
  }
  window.__padelInputDebug={snapshot};
  const countsText=a=>['down','move','up','cancel','lost'].map(k=>k+':'+a[k]).join(' ');
  function tick() {
    const a=snapshot();
    panel.textContent='INPUT '+a.build+' | '+a.phase+(a.paused?' PAUSED':'')+' t='+f(a.simT)+'\n'+
      'controls '+a.controls+' help '+a.help+' auto '+a.auto+' | '+(a.real?a.body+' '+a.hand:'classic')+' DPR '+a.dpr+' render '+a.quality+'/'+f(a.pixelRatio)+' GLB '+a.modelReady+'\n'+
      'buffer '+a.clarity.width+'×'+a.clarity.height+' ('+a.clarity.nativePercent+'% native) · rally '+a.clarity.fps+' fps · >33ms '+a.clarity.over33+'/'+a.clarity.n+' · clock '+a.clarity.timeScale+'\n'+
      'all '+countsText(a.counts)+'\n'+'court '+countsText(a.stageCounts)+'\n'+
      'mx '+f(a.mx)+' mz '+f(a.mz)+' steer '+a.steer+'\n'+
      'IDs joy '+a.joyId+' GS '+a.gsId+'/'+a.gsMode+' serve '+a.serveId+'\n'+
      'sim '+f(a.x)+','+f(a.z)+' speed '+f(a.speed)+'\n'+
      'body '+f(a.visibleX)+','+f(a.visibleZ)+' '+(a.clip||'-')+' settled '+a.settled+' ground '+a.grounded+'\n'+
      'last move '+(a.lastNonzero?f(a.lastNonzero[0])+','+f(a.lastNonzero[1])+' '+Math.round((performance.now()-a.lastNonzero[2])/1000)+'s ago':'none')+'\n'+
      a.events.slice(0,3).join('\n')+'\nERROR: '+(a.error||'none');
  }
  tick();setInterval(tick,125);
}
installInputDebug();
if(PAD_STROKE_LAB) startPadStrokeLab(); else { initPreview(); goHome(); requestAnimationFrame(frame); initCloud(); renderOnlineBits(); onlineInit(); }

// test hook (state + fast-forward for automated checks)
window.__padel = { CAMC, gfx: { COURT_COLOURS, setCourtColour, court, apron, scene, renderer, glassMat, sideGlassMat, nearGlassMat, lineMat, hemi, sun }, FORM, receiverName, placeForServe, newPoint, ownerOf: t => { const r = ownerOf(t, PLAN_PTS && PLAN_PTS[0]); return r; }, planOwner: () => ({ ...PLAN_OWNER }), contactFit: (p, x, y, z) => ({ ...contactFit(p, x, y, z, {}) }), CONTACT_TOL, forceShot: (k, kind) => { S.forceKind = kind; shot(k, null); }, camera, startDrill, D: () => D, S, ball, players, get career() { return career; }, settings, input, awardPoint, scoreText, makeOpp, showToss, startMatch, enterTier,
  advance(sec, cb) { for (let t = 0; t < sec; t += 1 / 60) { if (cb) cb(); update(1 / 60, 1 / 60); } },
  // drives the real per-frame path (stepFrame), unlike advance(), at a chosen frame rate
  frames(sec, fps, cb) { const d = 1 / (fps || 60); for (let t = 0; t < sec; t += d) { if (cb && cb() === false) break; stepFrame(d); } },
  renderer, scene, goHome, buildModels, REAL: () => REAL, loadRealPlayers, rebuildPreview, initPreview, rebuildMenuScene,
  setStepHook(fn) { STEP_HOOK = fn || null; },
  stepFrame, draw, timeScale, simScore, isValidMatchScore, simMatch, finishMatch, togglePause, inMatch,
  setAuto(on) { S.lvl = { ...S.lvl, auto: on }; }, gesture(dx, dy) { input.aim = { x: 0, power: 0, kind: 'auto' }; swingStart(); aimFromSwipeStick(dx, dy); }, swing(aim) { input.aim = aim || { x: 0, power: .3, kind: 'auto' }; swingStart(); },
  flick(dx, dy, ms) { input.aim = aimFromFlick(dx, dy, ms); swingStart(); return input.aim; }, GS: () => GS, me, startMatch, makeOpp: makeOpp, NET, newPoint };
})();
