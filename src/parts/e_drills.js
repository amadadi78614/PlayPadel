
// ------------------------------------------------------------------ training drills (ball machine)
const DRILLS = [
  { id: 'basics', name: 'Beginner tutorial', start: [-.6, 6.2], zone: 6.5,
    desc: 'Learn by doing: run, hit, aim, lob and play off the back glass. Each step moves on only when you have done it.' },
  { id: 'serve', name: 'Serve placement', start: null, zone: 0,
    desc: 'Ten serves, alternating right and left box. Land on the orange target: T, body or wide. 3 points on target, 2 close, 1 in the box.' },
  { id: 'glass', name: 'Back-glass defence', start: [-.6, 6.6], zone: 6.5,
    desc: 'Fast balls into your back corner. Let them bounce and come off the glass, then return deep: 3 points off the glass into the deep zone.' },
  { id: 'contrapared', name: 'Hit your own back glass', start: [-.6, 7.1], zone: 0,
    desc: 'Contrapared rescue: a ball has bounced past you towards the back glass. Press G or Hit back glass before it reaches the glass, and rebound it over the net.' },
  { id: 'bandeja', name: 'Bandeja', start: [-.8, 5.3], zone: 6.5,
    desc: 'Lobs over your head. Hit the high ball for a bandeja (aim wide for a víbora) into the deep zone: 3 points.' },
  { id: 'smash', name: 'Smash', start: [-.6, 3.2], zone: 5,
    desc: 'Short high balls near the net. Hit hard to smash (fast swipe, or SMASH in Console mode). A full smash that kicks back over is por cuatro: 3 points.' },
];
const DRILL = Object.fromEntries(DRILLS.map(d => [d.id, d]));
const BALLS = 10;
// beginner tutorial: each step waits until you have actually done it
const TUT = [
  { id: 'move', need: 3, title: 'Run to the orange spot',
    how: () => mobile ? 'Put your left thumb down and drag towards the spot' : 'Use W A S D or the arrow keys' },
  { id: 'hit', need: 3, title: 'Hit the ball back over the net',
    how: () => mobile ? (stick() ? 'Tap the right side of the screen as the ball reaches you' : 'Tap as the ball reaches you') : 'Press Space as the ball reaches you' },
  { id: 'aim', need: 2, title: 'Aim into the orange half',
    how: () => mobile ? 'Swipe towards the orange half as the ball arrives' : 'Hold the arrow towards the orange half and press Space' },
  { id: 'lob', need: 2, title: 'Lob it deep, into the orange zone',
    how: () => mobile ? 'Swipe down (towards yourself) to lob' : 'Hold Shift and press Space to lob' },
  { id: 'glass', need: 2, title: 'Let it come off the back glass, then return it',
    how: () => mobile ? 'Stay in front of the glass, wait for the rebound, then hit' : 'Wait for the rebound off the glass, then press Space' },
];
function tutStep() { return TUT[D.step]; }
function tutPrompt(extra) { const t = tutStep(); prompt(t.title + ' · ' + t.how() + (extra ? ' · ' + extra : '')); $('pP').textContent = (D.step + 1) + '/' + TUT.length; $('pC').textContent = D.done + '/' + t.need; }
function tutResult(ok, msg) {
  S.rally.active = false; D.results.push(ok ? 3 : 0); if (ok) { D.done++; D.score += 3; D.miss = 0; } else D.miss++;
  ring.visible = boxHL.visible = reticle.visible = false;
  const t = tutStep(), stepDone = D.done >= t.need;
  call(ok ? (stepDone ? 'Step done!' : 'Good') : msg, ok ? D.done + ' of ' + t.need : D.miss >= 3 ? 'Footwork help switched on' : 'Try again', 1.5);
  if (ok) { sfx(stepDone ? 'cheer' : 'hit', .5); buzz(stepDone ? [20, 30, 20] : 15); } else sfx('groan', .3);
  if (!ok && D.miss >= 3) S.lvl.auto = true;                     // struggling: the player runs for you, you only time the hit
  if (stepDone) { D.step++; D.done = 0; D.miss = 0; S.lvl.auto = D.auto0; }
  S.phase = 'drillWait'; S.wait = stepDone ? 1.8 : 1.1;
}

let D = null;
// machine, scoring zone and serve target
const machine = new THREE.Group();
{ const body = new THREE.Mesh(new THREE.BoxGeometry(.7, .7, .6), mat('#1b2333', .5, { metalness: .4 })); body.position.y = .45; machine.add(body);
  const hop = new THREE.Mesh(new THREE.CylinderGeometry(.32, .2, .35, 16, 1, true), mat('#d8f23a', .6)); hop.position.y = .95; machine.add(hop);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .5, 12), mat('#2a3a5c', .4)); tube.rotation.x = Math.PI / 2.6; tube.position.set(0, .7, .35); machine.add(tube);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .05, 14), mat('#0b0b0b', .8)); w.rotation.z = Math.PI / 2; w.position.set(sx * .37, .1, 0); machine.add(w); }
  machine.traverse(o => { if (o.isMesh) o.castShadow = true; }); machine.position.set(0, 0, -8.6); machine.visible = false; scene.add(machine); }
const zoneMesh = new THREE.Mesh(new THREE.PlaneGeometry(COURT_X * 2, 1), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: .3, depthWrite: false }));
zoneMesh.rotation.x = -Math.PI / 2; zoneMesh.visible = false; scene.add(zoneMesh);
const target = new THREE.Group();
target.add(new THREE.Mesh(new THREE.RingGeometry(.72, .82, 40), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: .95, depthWrite: false })));
target.add(new THREE.Mesh(new THREE.CircleGeometry(.32, 30), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: .8, depthWrite: false })));
target.rotation.x = -Math.PI / 2; target.position.y = .01; target.visible = false; scene.add(target);
function drillReset() { machine.visible = zoneMesh.visible = target.visible = false; D = null; }

function startDrill(id) {
  const d = DRILL[id];
  S.mode = 'drill'; S.ctx = { mode: 'drill', partner: career.partner, opp: menuOpp, games: 0, label: 'Training · ' + d.name };
  S.lvl = { time: .82, ring: settings.ring === '1', auto: settings.auto === '1' || stick() };
  Object.assign(S, { pP: 0, pC: 0, gP: 0, gC: 0, tie: false, matchWinner: null, paused: false, stats: newStats() });
  applySides(); buildModels(S.ctx); if (typeof warmShaders === 'function') setTimeout(warmShaders, 0);
  for (const [k, p] of Object.entries(players)) if (k !== 'Player') { p.mesh.g.visible = false; p.x = 0; p.z = -30; }
  D = { id, ball: 0, score: 0, results: [], glassHit: false, zone: d.zone, step: 0, done: 0, miss: 0, auto0: S.lvl.auto };
  machine.visible = id !== 'serve';
  if (d.zone) { zoneMesh.scale.set(1, COURT_Z - d.zone, 1); zoneMesh.position.set(0, .005, -(d.zone + COURT_Z) / 2); zoneMesh.visible = true; } else zoneMesh.visible = false;
  $('nameP').textContent = 'Ball'; $('nameC').textContent = 'Score'; $('gP').textContent = ''; $('gC').textContent = '';
  $('chipP').style.background = 'var(--ball)'; $('chipC').style.background = 'var(--you)'; $('srvP').classList.remove('on'); $('srvC').classList.remove('on'); $('tbtag').hidden = true;
  $('round').hidden = false; $('round').textContent = 'Training · ' + d.name;
  showScreen(null); $('hud').hidden = false;
  if (d.start) { players.Player.x = d.start[0]; players.Player.z = d.start[1]; }
  nextBall(); setCamera(true); call(d.name, id === 'basics' ? TUT.length + ' steps · learn by doing' : BALLS + ' balls · watch the zone', 2.4);
}
function drillBoard() { $('pP').textContent = Math.min(D.ball, BALLS) + '/' + BALLS; $('pC').textContent = D.score; }
function nextBall() {
  resetBallFX();
  if (D.id === 'basics') return tutNext();
  if (D.ball >= BALLS) { S.phase = 'over'; S.wait = 1.2; prompt(''); target.visible = false; return; }
  D.ball++; D.glassHit = false; D.ownGlass=false; drillBoard(); input.tap = false; input.contraT=0; input.swingT=0;
  if (D.id === 'serve') {
    S.server = 'Player'; S.serveX = D.ball % 2 ? 1 : -1; S.faults = 0;
    const kind = ['T', 'body', 'wide'][(D.ball - 1) % 3], ax = { T: .55, body: 2.5, wide: 4.3 }[kind];
    D.target = { x: -S.serveX * ax, z: -5.9, kind }; target.scale.setScalar(1); target.position.set(D.target.x, .01, D.target.z); target.visible = true;
    placeForServe(); S.phase = 'serveWait';
    prompt('Aim at the ' + kind + ' target · ' + (mobile ? (stick() ? 'tap to bounce, swipe up (left/right aims)' : pro() ? 'steer the target, hold and release SERVE' : 'tap swing') : 'space'));
  } else {
    players.Player.target = DRILL[D.id].start.slice(); S.phase = 'feed'; S.wait = 1.0; prompt(D.id==='contrapared'?'Get ready · press G or Hit back glass before the ball reaches it':'');
  }
}
function tutNext() {
  D.park = false; target.visible = zoneMesh.visible = false; machine.visible = true;
  if (D.step >= TUT.length) { S.phase = 'over'; S.wait = 1.2; prompt(''); return; }
  const t = tutStep(); D.ball++; D.glassHit = false; input.tap = false;
  if (t.id === 'move') {                                   // ball parked; you run to a spot on the floor
    const spots = [[-2.4, 7.4], [2.2, 5.2], [-.6, 8.4]], sp = spots[D.done % spots.length];
    D.spot = sp; target.position.set(sp[0], .01, sp[1]); target.scale.setScalar(.75); target.visible = true;
    D.park = true; S.lvl.auto = false; Object.assign(ball, { x: 0, y: .2, z: -30, vx: 0, vy: 0, vz: 0 }); S.rally.active = false; S.phase = 'rally';
  } else {
    if (t.id === 'aim') { D.side = D.done % 2 ? 1 : -1; zoneMesh.scale.set(.5, COURT_Z, 1); zoneMesh.position.set(D.side * COURT_X / 2, .005, -COURT_Z / 2); zoneMesh.visible = true; }
    else if (t.id === 'lob') { zoneMesh.scale.set(1, COURT_Z - D.zone, 1); zoneMesh.position.set(0, .005, -(D.zone + COURT_Z) / 2); zoneMesh.visible = true; }
    players.Player.target = t.id === 'glass' ? [-.6, 7.2] : [-.6, 6.2]; S.phase = 'feed'; S.wait = 1.1;
  }
  tutPrompt();
}
function launchFeed() {
  Object.assign(ball, { x: rand(-1.5, 1.5), y: 1.0, z: -8.3, out: false, spin: null, spinUsed: true });
  Object.assign(S.rally, { active: true, lastHit: 'C', hitter: 'Machine', bounces: 0, serveState: 0, shots: 0 });
  if (D.id==='contrapared') {
    // Staged rescue after the first bounce; alternate forehand and backhand feeds.
    const p=players.Player, hand=p.mesh?.lefty?-1:1;
    Object.assign(ball,{x:p.x+(D.ball%2?-.55:.55)*hand,y:1.15,z:Math.max(7.55,p.z+.8),vx:0,vy:.2,vz:3.1});
    S.rally.bounces=1; S.rally.bounceT=S.simT-.14;
  } else if (D.id === 'basics') { const t = tutStep().id;                     // gentle, predictable balls to the forehand side
    if (t === 'glass') launchTo(rand(-2.2, -.4), rand(7.6, 8.4), 1.0); else launchTo(rand(-1.6, -.2), rand(5.6, 6.6), 1.25); }
  else if (D.id === 'glass') launchTo(rand(-3.2, 3.2), rand(7.5, 8.6), rand(.95, 1.12));
  else if (D.id === 'bandeja') launchTo(rand(-3, 3), rand(7.2, 8.3), rand(1.7, 1.95));
  else launchTo(rand(-2.5, 2.5), rand(4.4, 5.4), rand(1.45, 1.65));
  S.lastKind = 'feed'; sfx('hit', .5); S.phase = 'rally'; trailPts.length = 0; players.Player.target = null; replan();
}
function drillTick(dt, realDt) {
  if (D && D.park && S.phase === 'rally') { const P = players.Player;        // tutorial: run to the spot
    if (Math.hypot(P.x - D.spot[0], P.z - D.spot[1]) < .55) { D.park = false; tutResult(true); } return; }
  if (S.phase === 'feed') { S.wait -= dt; if (S.wait <= 0) launchFeed(); }
  else if (S.phase === 'drillWait') { S.wait -= realDt; if (S.wait <= 0) nextBall(); }
}
function endBall(pts, msg) {
  S.rally.active = false; D.score += pts; D.results.push(pts); drillBoard(); ring.visible = boxHL.visible = reticle.visible = false;
  call(msg, pts ? '+' + pts + (pts === 1 ? ' point' : ' points') : 'No points', 1.5);
  if (pts >= 3) { sfx('cheer', .5); buzz([20, 30, 20]); } else if (!pts) sfx('groan', .4);
  S.phase = 'drillWait'; S.wait = 1.3;
}
function drillRules(evs) {
  const r = S.rally;
  for (const e of evs) {
    if (e.t === 'floor') sfx('bounce', clamp(e.imp / 8, .2, 1));
    if (e.t === 'wall') { sfx(e.kind, .8); if (sideOf(ball.z) === 'P') buzz(12); }
    if (!r.active) continue;
    const side = sideOf(ball.z);
    if (D.id === 'serve') {
      if (e.t === 'floor' && side === 'C') {
        if (!inBox(ball)) { endBall(0, 'Fault · outside the box'); continue; }
        const d = Math.hypot(ball.x - D.target.x, ball.z - D.target.z);
        endBall(d < .8 ? 3 : d < 1.6 ? 2 : 1, d < .8 ? 'On target!' : d < 1.6 ? 'Close' : 'In the box');
      } else if (e.t === 'net' || (e.t === 'floor' && side === 'P') || e.t === 'out' || (e.t === 'wall' && side === 'C')) endBall(0, 'Fault');
      continue;
    }
    const done = D.id === 'basics' ? (ok, m) => tutResult(ok, m) : null;
    if (r.lastHit === 'C') {                         // ball from the machine, on its way to you
      if (e.t === 'wall' && side === 'P' && r.bounces > 0) D.glassHit = true;
      if (e.t === 'floor' && side === 'P') { r.bounces++; if (r.bounces >= 2) done ? done(false, 'Missed it · get closer to the ball') : endBall(0, 'Missed it'); }
      if (e.t === 'out') done ? done(false, 'Missed it') : endBall(0, 'Missed it');
      continue;
    }
    if (done) {                                      // tutorial: your return
      if (e.t === 'net' || (e.t === 'floor' && side === 'P')) { done(false, 'Into the net'); continue; }
      if (e.t === 'wall' && side === 'C') { done(false, 'Out · it hit the ' + (e.kind === 'glass' ? 'glass' : 'fence') + ' first'); continue; }
      if (e.t === 'out') { done(false, 'Out'); continue; }
      if (e.t === 'floor' && side === 'C') { const t = tutStep().id, deep = Math.abs(ball.z) >= D.zone;
        if (t === 'hit') done(true);
        else if (t === 'aim') done(ball.x * D.side > 0, 'In, but the wrong half');
        else if (t === 'lob') done(S.lastKind === 'lob' && deep, S.lastKind === 'lob' ? 'Lob too short' : 'That was not a lob');
        else done(D.glassHit, 'In · but let it reach the glass first'); }
      continue;
    }
    // your return
    if (D.id==='contrapared' && e.t==='wall' && e.axis==='z' && e.kind==='glass' && side==='P') D.ownGlass=true;
    if (e.t === 'net' || (e.t === 'floor' && side === 'P')) { endBall(0, 'Into the net'); continue; }
    if (e.t === 'wall' && side === 'C') { endBall(0, 'Out · hit the ' + (e.kind === 'glass' ? 'glass' : 'fence') + ' first'); continue; }
    if (e.t === 'out') { endBall(0, 'Out'); continue; }
    if (e.t === 'floor' && side === 'C') {
      const deep = Math.abs(ball.z) >= D.zone, k = S.lastKind;
      if (D.id==='contrapared') endBall(k==='contrapared'&&D.ownGlass?3:1,k==='contrapared'&&D.ownGlass?'Contrapared · off your glass and in!':'In · try hitting your own glass');
      else if (D.id === 'glass') endBall(D.glassHit ? (deep ? 3 : 2) : 1, D.glassHit ? (deep ? 'Off the glass, deep!' : 'Off the glass') : 'Returned · let it reach the glass');
      else if (D.id === 'bandeja') endBall(k === 'bandeja' || k === 'vibora' ? (deep ? 3 : 2) : 1, k === 'bandeja' || k === 'vibora' ? (deep ? SHOT_NAMES[k] + ' into the zone!' : SHOT_NAMES[k] + ' · short') : 'In · try a bandeja');
      else endBall(k === 'kick' ? 3 : k === 'smash' ? (deep ? 2 : 1) : 1, k === 'kick' ? 'Por cuatro!' : k === 'smash' ? (deep ? 'Smash into the zone' : 'Smash · short') : 'In · smash it');
    }
  }
}
function finishDrill() {
  $('hud').hidden = true; prompt(''); ring.visible = boxHL.visible = reticle.visible = target.visible = false;
  const d = DRILL[D.id], prev = career.drills[d.id] || 0, best = Math.max(prev, D.score), xp = D.score * 3;
  career.drills[d.id] = best; const ups = gainXp(xp); saveCareer();
  $('resEyebrow').textContent = 'Training · ' + d.name;
  $('resTitle').innerHTML = D.score > prev ? 'New <em>best</em>' : 'Drill done';
  $('resSub').textContent = `${D.score} points from ${BALLS} balls` + (prev ? ` (previous best ${prev}).` : '.');
  $('resLevel').hidden = !ups; $('resLevel').textContent = 'Level ' + career.level + ' reached · +' + ups * 2 + ' skill points';
  if (d.id === 'basics') { $('resTitle').innerHTML = 'Tutorial <em>done</em>'; $('resSub').textContent = 'You can run, hit, aim, lob and play off the glass. Try a match, or the drills for each shot.'; }
  const rows = d.id === 'basics' ? [['Steps', TUT.length + '/' + TUT.length, 'lime'], ['XP', '+' + xp, 'lime'], ['Balls played', D.ball], ['Good shots', D.results.filter(x => x >= 3).length]] : [['Score', D.score + '/' + BALLS * 3, 'lime'], ['XP', '+' + xp, 'lime'], ['Best', best], ['3-point shots', D.results.filter(x => x >= 3).length], ['Balls in', D.results.filter(x => x > 0).length + '/' + BALLS]];
  $('resStats').innerHTML = rows.map(([k, v, c]) => `<div class="stat ${c || ''}"><b>${v}</b><span>${k}</span></div>`).join('');
  $('btnResNext').textContent = 'Go again'; const id = d.id; $('btnResNext').onclick = () => startDrill(id);
  showScreen('result');
}
function showTraining() {
  $('drillList').innerHTML = DRILLS.map(d => `<div class="tier"><div><h3>${d.name}</h3><p>${d.desc}</p></div>
    <div style="display:grid;gap:8px;justify-items:end"><div class="best">${career.drills[d.id] || '–'}<small>Best of ${BALLS * 3}</small></div><button class="btn small" data-drill="${d.id}">Start</button></div></div>`).join('');
  showScreen('training');
}
$('drillList').addEventListener('click', e => { const b = e.target.closest('button[data-drill]'); if (b) { audio(); startDrill(b.dataset.drill); } });

// ------------------------------------------------------------------ friends leaderboard
let lbTab = 'week', lbRows = null;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function myRow() { return { id: online.id || cloud.uid || 'me', name: career.name || 'Player', country: career.country || '', shirt: career.look.shirt, level: career.level, titles: career.titles, w: career.record.w, l: career.record.l,
  pts: careerPoints(career), weekKey: career.week.key, weekXp: career.week.xp, partner: PART[career.partner].short, me: true }; }
function renderLeaders() {
  const wk = weekKey(), mine = myRow();
  let rows = (lbRows || []).filter(r => r.id !== mine.id).concat([mine]);
  if (lbTab === 'country') rows = rows.filter(r => r.me || (career.country && r.country === career.country));
  rows = lbTab === 'week' ? rows.filter(r => r.me || (r.weekKey === wk && r.weekXp > 0)).sort((a, b) => ((b.weekKey === wk ? b.weekXp : 0) - (a.weekKey === wk ? a.weekXp : 0)))
                          : rows.sort((a, b) => (b.pts || 0) - (a.pts || 0));
  const head = `<tr><th>#</th><th>Player</th><th class="num">Level</th><th class="num">Titles</th><th class="num">W–L</th><th class="num">${lbTab === 'week' ? 'XP this week' : 'Points'}</th></tr>`;
  rows = rows.slice(0, 100);
  $('lbTable').innerHTML = head + rows.map((r, i) => { const t = Object.values(r.titles || {}).reduce((a, b) => a + (+b || 0), 0);
    return `<tr class="${r.me ? 'me' : ''}"><td class="rank">${i + 1}</td><td><span class="dot" style="background:${/^#[0-9a-f]{6}$/i.test(r.shirt) ? r.shirt : '#93a3c2'}"></span>${flag(r.country)} ${esc(r.name)}${r.me ? ' (you)' : ''}<br><span class="rating">with ${esc(r.partner || '')}</span></td>
      <td class="num">${+r.level || 1}</td><td class="num">${t}</td><td class="num">${+r.w || 0}–${+r.l || 0}</td><td class="num"><b>${lbTab === 'week' ? (r.weekKey === wk ? +r.weekXp || 0 : 0) : +r.pts || 0}</b></td></tr>`; }).join('');
  $('lbNote').textContent = online.on ? (lbRows === null ? 'Loading the world ranking…' : lbTab === 'country' && !career.country ? 'Set your country in My player → Look to see your national ranking.'
      : `World ranking of everyone playing PlayPadel. Week ${wk.split('-W')[1]}: XP since Monday. All time: titles, level and wins.`)
    : !cloud.db ? 'Only you are shown here. The shared board works when the game is opened in Claude; share it from its Share menu so friends can join.'
    : cloud.lbDenied ? 'You can see the board, but your own row could not be saved. Ask the owner for "can use" access.'
    : lbRows === null ? 'Loading the board…' : `Week ${wk.split('-W')[1]}: XP from matches and training since Monday. All time: titles, level and wins. Everyone the game is shared with appears after their first match.`;
}
async function loadLeaders() {
  if (online.on) { try { lbRows = await loadOnlineLeaders(); } catch (e) { lbRows = lbRows || []; $('lbNote').textContent = 'Could not reach the online ranking. Check your connection.'; return; } return renderLeaders(); }
  if (!cloud.db) { lbRows = []; return renderLeaders(); }
  try { const snap = await Promise.race([cloud.db.collection('leaderboard').get(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))]);
    lbRows = snap.docs.filter(d => d.exists).map(d => ({ id: d.id, ...(d.data() || {}) })); }
  catch (e) { lbRows = lbRows || []; }
  renderLeaders();
}
function setLbTab(t) { lbTab = t; [['lbWeek', 'week'], ['lbAll', 'all'], ['lbCountry', 'country']].forEach(([id, v]) => $(id).setAttribute('aria-selected', String(t === v))); renderLeaders(); }
$('lbWeek').addEventListener('click', () => setLbTab('week')); $('lbAll').addEventListener('click', () => setLbTab('all')); $('lbCountry').addEventListener('click', () => setLbTab('country'));
function showLeaders() { pushLeaderboard(); renderLeaders(); showScreen('leaders'); loadLeaders(); }
