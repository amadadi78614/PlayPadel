
// ------------------------------------------------------------------ match state
const players = {
  Player:      { team: 'P', home: [-2.3, 8.4], human: true },
  Partner:     { team: 'P', home: [ 2.3, 8.4] },
  'CPU Left':  { team: 'C', home: [-2.3, -8.4], zone: [-9, 0] },
  'CPU Right': { team: 'C', home: [ 2.3, -8.4], zone: [0, 9] },
};
for (const p of Object.values(players)) Object.assign(p, { x: p.home[0], z: p.home[1], vx: 0, vz: 0, swing: 0, swingType: 'fore', cool: 0, target: null, run: 0, mesh: null,
  ai: { speed: 4.8, err: .12, reach: 1, power: 1, style: 'allround' } });
const ball = { x: 0, y: 1, z: 5, vx: 0, vy: 0, vz: 0, out: false, spin: null, spinUsed: true };
const S = {
  mode: 'match', phase: 'menu', lvl: { time: .82, ring: true, auto: false },
  pP: 0, pC: 0, gP: 0, gC: 0, tie: false, serverIdx: 0, server: 'Player', serveX: 1, faults: 0, games: 3,
  rally: { active: false, lastHit: 'P', hitter: null, bounces: 0, serveState: 0, shots: 0 },
  wait: 0, callT: 0, outcome: null, matchWinner: null, paused: false,
  stats: null, order: ['Player', 'CPU Right', 'Partner', 'CPU Left'], serveAim: { x: 0, z: -5 }, servePreset: null, lastKind: 'drive', ctx: null,
  simT: 0, slowmo: 0, hitstop: 0, shake: 0, hc: null, humanAims: [],
};
const newStats = () => ({ winners: 0, errors: 0, aces: 0, longest: 0, yourShots: 0, smashes: 0, bandejas: 0, drops: 0, viboras: 0, chiquitas: 0, ptsWon: 0, ptsLost: 0,
  // contribution (who actually played the points)
  partnerShots: 0, partnerWinners: 0, partnerErrors: 0, ralliesPlayed: 0, ralliesNoYou: 0, leftForYou: 0, oppErrors: 0, rallyShots: 0 });
S.stats = newStats();
function applySides() {
  const s = settings.side === 'right' ? 1 : -1;
  Object.assign(players.Player, { home: [s * 2.3, 8.4], sideSign: s });
  Object.assign(players.Partner, { home: [-s * 2.3, 8.4], sideSign: -s });
}
applySides();
// your attributes → physical numbers
const ME = { k: [NaN, NaN, NaN, NaN, NaN, NaN], v: null };
function me() { const a = career.attrs, k = ME.k;   // cached: called every step, recomputed only when an attribute changes
  if (ME.v && k[0] === a.speed && k[1] === a.reach && k[2] === a.power && k[3] === a.control && k[4] === a.serve && k[5] === a.smash) return ME.v;
  k[0] = a.speed; k[1] = a.reach; k[2] = a.power; k[3] = a.control; k[4] = a.serve; k[5] = a.smash; return ME.v = {
  move: 6.3 + a.speed * .3, reach: 1.06 + a.reach * .055, drive: 11 + a.power * .35, powerDrive: 14 + a.power * .45,
  scatter: .95 - a.control * .07, serveSpeed: 9 + a.serve * .45, serveScatter: .8 - a.serve * .06, smash: 17 + a.smash * .8, kick: a.smash >= 4 }; }
function buildModels(ctx) {
  const looks = { Player: { look: career.look, num: career.num, marker: 0xff8a3d, name: career.name }, Partner: { look: PART[ctx.partner].look, num: PART[ctx.partner].look.num, name: PART[ctx.partner].short },
    'CPU Left': { look: ctx.opp.looks[0], num: ctx.opp.nums[0], name: (ctx.opp.name || '').split(' / ')[0] || 'Opponent' }, 'CPU Right': { look: ctx.opp.looks[1], num: ctx.opp.nums[1], name: (ctx.opp.name || '').split(' / ')[1] || 'Opponent' } };
  if (ctx.looksOverride) Object.assign(looks, ctx.looksOverride);   /* play a friend: the guest draws the host's four players */
  let slot = 0;
  for (const [k, p] of Object.entries(players)) { disposeModel(p.mesh); const L = looks[k];
    p.mesh = makePlayer(L.look, L.num, L.marker, slot++, L.name); p.mesh.g.rotation.y = p.team === 'P' ? Math.PI : 0; scene.add(p.mesh.g);
    if (k === 'Player') { const a = new THREE.Mesh(new THREE.ConeGeometry(.16, .3, 4), new THREE.MeshBasicMaterial({ color: 0xff8a3d })); a.rotation.x = Math.PI; a.position.y = 2.35; p.mesh.g.add(a); p.mesh.J.youArrow = a; } }
}
function configureAI(ctx) {
  const pa = PART[ctx.partner], st = pa.st;
  players.Partner.ai = { speed: 4.1 + st.speed * .2, err: clamp(.17 - st.control * .012, .04, .2), reach: .9 + st.reach * .03, power: .9 + st.power * .03, style: pa.style, react: clamp(.24 - st.speed * .015, .08, .22) };
  for (const [i, k] of [[0, 'CPU Left'], [1, 'CPU Right']]) { const r = ctx.opp.ratings[i];
    const D = diffCfg(), rr = clamp(r + D.shift + (ctx.ramp || 0), .05, .99);   // difficulty level moves the opponents up or down; championship rounds ramp up (ctx.ramp)
    players[k].ai = { speed: (3.9 + rr * 2.1) * D.speed, err: clamp((.21 - rr * .14) * D.err, .025, .3), reach: .92 + rr * .18, power: .9 + rr * .25, style: ctx.opp.styles[i], react: clamp((.3 - rr * .2) * D.react, .07, .4) }; }
  S.humanAims = [];
}

// ------------------------------------------------------------------ ball physics (pure)
function glassE(b) { return b.spin === 'drop' ? .5 : b.spin === 'slice' ? .68 : b.spin === 'vibora' ? .72 : b.spin === 'kick' ? .9 : .7; }
function stepBall(b, dt, evs) {
  const px = b.x, pz = b.z, py = b.y;
  b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (pz * b.z <= 0 && pz !== b.z && Math.abs(b.x) <= COURT_X + .1) {
    if (b.y < NET_H) { b.z = Math.sign(pz) * .06; b.vz *= -.18; b.vx *= .3; b.vy = Math.min(b.vy, 0); evs && evs.push({ t: 'net' }); }
    else evs && evs.push({ t: 'cross' });
  }
  if (b.y < R) { b.y = R; if (b.vy < 0) { const imp = -b.vy; let e = .72, h = .84;
    if (b.spin && !b.spinUsed) {
      if (b.spin === 'slice') { e = .56; h = .76; } else if (b.spin === 'drop') { e = .34; h = .42; }
      else if (b.spin === 'kick') { e = 1.04; h = .95; } else if (b.spin === 'top') { e = .8; h = .9; }
      else if (b.spin === 'vibora') { e = .58; h = .84; b.vx += Math.sign(b.vx || 1) * 2.4; }   // sidespin kicks it towards the side glass
      else if (b.spin === 'chiq') { e = .55; h = .75; }
      b.spinUsed = true; }
    if (WEATHER.rain) { e *= .8; h = Math.min(.97, h * 1.12); }   // wet turf: the ball skids through low and quick
    b.vy = imp * e; b.vx *= h; b.vz *= h; if (b.vy < .35) b.vy = 0; evs && evs.push({ t: 'floor', imp }); } }
  if (!b.out) {
    // Sweep the side-plane crossing, including an outside return.
    const lim = COURT_X - R, wasOutside = Math.abs(px) > lim, isOutside = Math.abs(b.x) > lim;
    if (wasOutside !== isOutside && Math.abs(b.z) < COURT_Z) {
      const xx = Math.sign(isOutside ? b.x : px) * lim;
      const t = clamp((xx-px)/(b.x-px),0,1), z = pz+(b.z-pz)*t, y = py+(b.y-py)*t;
      const open = gateBall(z,y) || y >= SIDE_H + R;
      if (open) {
        if (isOutside) {
          if (OUTSIDE_PLAY) evs && evs.push({t:'sideExit',kind:gateBall(z,y)?'door':'side'});
          else { b.out=true; evs && evs.push({t:'out'}); }
        }
      } else if (isOutside) {
        const glass = Math.abs(z) > SIDE_GLASS_Z, imp = Math.abs(b.vx); b.x = xx;
        b.vx *= glass ? -glassE(b) : -.3; if (!glass) { b.vz *= .6; b.vy *= .6; b.vz += rand(-.6, .6); } else b.vz *= .92;
        evs && evs.push({t:'wall',kind:glass?'glass':'mesh',axis:'x',imp,x:b.x,y:b.y,z:b.z});
      } else {
        b.out=true; evs && evs.push({t:'out',kind:'exteriorWall'});
      }
    }
    if (Math.abs(b.x) > RUNOFF_X - R || (Math.abs(b.x)>lim && Math.abs(b.z)>COURT_Z)) {
      b.out=true; evs && evs.push({t:'out',kind:'exteriorLimit'});
    }
    if (!b.out && Math.abs(b.z) > COURT_Z - R && Math.abs(b.x) < COURT_X) {
      if (b.y < BACK_H) { const glass = b.y < BACK_GLASS_H, imp = Math.abs(b.vz); b.z = Math.sign(b.z) * (COURT_Z - R);
        b.vz *= glass ? -glassE(b) : -.3; if (!glass) { b.vx += rand(-.6, .6); b.vy *= .5; }
        evs && evs.push({ t: 'wall', kind: glass ? 'glass' : 'mesh', axis: 'z', imp, x: b.x, y: b.y, z: b.z });
      } else if (Math.abs(b.z) > COURT_Z + .2) { b.out = true; evs && evs.push({ t: 'out' }); }
    }
  }
}
// look-ahead scratch: copies of the ball and a reusable event list, so the per-step predictions create no garbage
const AHEAD = { evs: [] };
function ballCopy(o) { o.x = ball.x; o.y = ball.y; o.z = ball.z; o.vx = ball.vx; o.vy = ball.vy; o.vz = ball.vz; o.out = ball.out; o.spin = ball.spin; o.spinUsed = ball.spinUsed; return o; }
const HC_B = {}, AI_B = {};
// predict() reuses one ball copy, one event list, a pool of points and one result object. The returned pts / firstBounce
// are overwritten by the next call (plan() is the only caller and reads them in the same frame; PLAN_PTS always held the
// latest prediction anyway). Same steps, same arithmetic: trajectories are unchanged.
const PRED = { b: {}, evs: [], pool: [], pts: [], fb: { x: 0, z: 0, t: 0 }, out: { pts: null, firstBounce: null } };
function predict(maxT = 2.6, dt = 1 / 60) {
  const b = ballCopy(PRED.b), evs = PRED.evs, pts = PRED.pts, pool = PRED.pool; let bounced = 0, firstBounce = null, n = 0;
  for (let t = 0; t < maxT; t += dt) { evs.length = 0; stepBall(b, dt, evs);
    for (let i = 0; i < evs.length; i++) if (evs[i].t === 'floor') { bounced++; if (!firstBounce) { firstBounce = PRED.fb; firstBounce.x = b.x; firstBounce.z = b.z; firstBounce.t = t; } }
    const q = pool[n] || (pool[n] = { x: 0, y: 0, z: 0, t: 0, bounced: 0 }); q.x = b.x; q.y = b.y; q.z = b.z; q.t = t; q.bounced = bounced; pts[n++] = q;
    if (bounced >= 2) break; }
  pts.length = n; PRED.out.pts = pts; PRED.out.firstBounce = firstBounce; return PRED.out;
}

// ------------------------------------------------------------------ shots
function launchTo(tx, tz, T, netErr) {
  const from = { x: ball.x, y: ball.y, z: ball.z };
  for (let i = 0; i < 8; i++) {
    const vx = (tx - from.x) / T, vz = (tz - from.z) / T, vy = (R - from.y + .5 * G * T * T) / T;
    const tn = vz !== 0 ? -from.z / vz : -1;
    const yn = tn > 0 && tn < T ? from.y + vy * tn - .5 * G * tn * tn : 9;
    const sideT = Math.abs(from.x) > COURT_X && vx !== 0 ? (Math.sign(from.x)*(COURT_X-R)-from.x)/vx : -1;
    const sideY = sideT>0 && sideT<T ? from.y+vy*sideT-.5*G*sideT*sideT : 9;
    const sideZ = sideT>0 && sideT<T ? from.z+vz*sideT : 0;
    const clearSide = sideT<0 || sideY>SIDE_H+.15 || gateBall(sideZ,sideY);
    if ((yn > NET_H + .22 && clearSide) || i === 7) { ball.vx = vx; ball.vy = vy; ball.vz = vz; break; }
    T *= 1.12;
  }
  if (netErr) ball.vy *= .45;
}
const SHOT_NAMES = { contrapared: 'Contrapared', drive: 'Drive', volley: 'Volley', pvolley: 'Power volley', power: 'Power drive', lob: 'Lob', drop: 'Drop shot', bandeja: 'Bandeja', smash: 'Smash', kick: 'Smash por cuatro', vibora: 'Víbora', chiquita: 'Chiquita', superdrive: 'SUPER ROCKET', supersmash: 'SUPER SMASH' };
const QUAL_NAMES = { perfect: 'Perfect', early: 'Early', late: 'Late' };
function shotTag(kind, team, q) {
  const parts = [q && QUAL_NAMES[q], SHOT_NAMES[kind]].filter(Boolean); if (!parts.length) return; const el = $('shotTag'); el.textContent = parts.join(' · ');
  el.style.color = q === 'perfect' ? 'var(--ball)' : q === 'early' || q === 'late' ? '#ffb347' : team === 'P' ? 'var(--you)' : 'var(--cpu)'; el.classList.add('show'); clearTimeout(shotTag.t); shotTag.t = setTimeout(() => el.classList.remove('show'), 650);
}
function swingTypeFor(p) {
  if (ball.y > 1.6) return 'over';
  let rightSide = p.team === 'P' ? ball.x > p.x : ball.x < p.x;   // right-handed: forehand on the right
  if (p.mesh && p.mesh.lefty) rightSide = !rightSide;              // left-handed: forehand on the left
  return rightSide || Math.abs(ball.x - p.x) < .15 ? 'fore' : 'back';
}
const isSuperKind = k => k === 'superdrive' || k === 'supersmash';
function shot(who, aim) {
  const p = players[who], team = p.team, dir = team === 'P' ? -1 : 1;
  if (OUTSIDE_PLAY && Math.abs(ball.x)>COURT_X) prompt('');
  S.prevShot = { who: S.rally.hitter, kind: S.lastKind, glass: !!S.lastGlass };          // the shot before this one (forced errors)
  if (who === 'Partner') S.stats.partnerShots++; if (who === 'Player') S.rally.youHit = true;
  S.rally.hits = S.rally.hits || {}; S.rally.hits[who] = (S.rally.hits[who] || 0) + 1;
  if (p.human) (S.rally.q = S.rally.q || []).push(aim && aim.quality || 'good');
  for (const q of PLIST) q.contraTried = false;
  const incomingBounces = S.rally.bounces || 0, incomingServe = S.rally.serveState > 0;   // read before the reset: tells the animation a volley from a groundstroke
  S.lastGlass = !!S.rally.glassSince; S.rally.glassSince = false; if (S.lastGlass && who === 'Player') S.rally.youGlass = true;   /* challenges: was this shot played off the glass? */
  const r = S.rally; r.lastHit = team; r.hitter = who; r.unforced = false; r.bounces = 0; r.serveState = 0; r.shots++; r.hitT = S.simT; r.netTouch = false; p.cy = ball.y;   // contact height drives the arm pose
  if (!(p.swing > 0) || p.swing > .17) p.swing = .17;
  { const cf = S.forceKind === 'contrapared' ? contraFit(p, FIT) : null;                // contrapared: same model, body turned to the glass
    let f = cf || contactFit(p, ball.x, ball.y, ball.z, FIT_B), cx = ball.x, cy = ball.y, cz = ball.z;   // the same solution the hit test used
    if (f.res > CONTACT_TOL && ball.px != null && Math.hypot(ball.x - ball.px, ball.z - ball.pz) < .6) { const mx = (ball.x + ball.px) / 2, my = (ball.y + ball.py) / 2, mz = (ball.z + ball.pz) / 2, g = contactFit(p, mx, my, mz, FIT);
      if (g.res < f.res) { f = Object.assign(FIT_B, g); cx = mx; cy = my; cz = mz; } }
    p.swingType = f.res < .5 ? f.type : swingTypeFor(p);
    // Snapshot the actual simulation pose at impact, before movePlayers advances it.
    // Refine the presentation with the measured arc of this actual body. Never alter the accepted hit.
    const yaw = p.yaw != null ? p.yaw : (team === 'P' ? Math.PI : 0), turn = cf ? (team === 'P' ? Math.PI : 0) + Math.PI - yaw : 0, legalRes = f.res;   // contrapared: from wherever the body has turned to, round to face the glass
    const arcs = p.mesh && p.mesh.J && VISUAL_CONTACT_ARCS[p.mesh.J.body];
    if (arcs && f.res < .5) { const originalYaw = p.yaw; p.yaw = yaw + turn;
      const v = contactFit(p, cx, cy, cz, { res: 9 }, arcs, p.swingType);
      p.yaw = originalYaw; if (v.res < .5) f = v; }
    p.visualHit = { type: p.swingType, x: cx, y: cy, z: cz, t: f.res < .5 ? f.t : 0, dyaw: (f.res < .5 ? f.dyaw : 0) + turn, lift: f.res < .5 ? f.lift : 0, res: legalRes,
      px: p.x, pz: p.z, yaw, simT: S.simT }; }   // racket meets the ball at the moment of contact
  p.cool = .35; p.prep = null;
  const RA = !p.human && p.remote && aim ? aim : null;   /* play a friend: the friend's swipe picks the shot and the side */
  const Q = p.human ? (aim.quality || 'good') : 'good';
  if (p.human) S.lastHumanQ = Q;
  { const dx = ball.x - p.x, dz = ball.z - p.z, reach = p.human ? reachNow() : p.ai.reach; if (Math.hypot(dx, dz) > reach * .72) { p.lunge = .35; p.lungeDir = Math.sign(p.team === 'P' ? -dx : dx) || 1; } }
  for (const q of Object.values(players)) if (q.team !== team) { q.split = .24; if (!q.human) q.react = q.ai.react || .15; }
  const az = Math.abs(ball.z), overhead = ball.y > 1.6, nearNet = az < 5.2, M = me(), A = p.ai;
  const opp = Object.values(players).filter(q => q.team !== team);
  let kind;
  if (p.human && S.forceKind === 'contrapared') { kind = 'contrapared'; S.forceKind = null; }
  else if (p.human) {
    if (aim.kind === 'pro' && aim.shot === 'super') kind = overhead ? 'supersmash' : 'superdrive';
    else if (aim.kind === 'pro') kind = aim.shot === 'lob' ? 'lob'
      : aim.shot === 'drop' ? (overhead ? 'bandeja' : Math.abs(p.z) < 5.5 ? 'drop' : 'chiquita')
      : aim.shot === 'smash' ? (overhead ? (az < SMASH_Z ? 'smash' : 'vibora') : 'power')
      : overhead ? (Math.abs(aim.x) > .6 ? 'vibora' : 'bandeja') : aim.power > .6 ? 'power' : 'drive';
    else if (aim.kind === 'lob') kind = 'lob';
    else if (aim.kind === 'tap') kind = overhead ? 'bandeja' : 'drive';
    else if (aim.kind === 'flick') kind = overhead ? (Math.abs(aim.x) > .5 ? 'vibora' : aim.power >= .72 && az < SMASH_Z ? 'smash' : 'bandeja')   // high ball: angled = víbora, straight hard = smash, straight = bandeja
      : aim.touch ? (Math.abs(p.z) < 5.5 ? 'drop' : 'chiquita') : aim.power >= .72 ? 'power' : 'drive';
    else if (aim.kind === 'side') kind = overhead ? 'vibora' : Math.abs(p.z) < 5.5 ? 'drop' : 'chiquita';
    else if (aim.kind === 'drop') kind = Math.abs(p.z) > 5.5 && !overhead ? 'chiquita' : 'drop';   // from the back a soft ball is a chiquita
    else if (overhead) kind = aim.power > .45 && az < SMASH_Z ? 'smash' : Math.abs(aim.x) > .55 ? 'vibora' : 'bandeja';
    else kind = aim.power > .55 ? 'power' : 'drive';
  } else if (RA) kind = netRemoteKind(RA, overhead, az, p);
  else {
    var loose = S.prevShot && S.prevShot.who === 'Player' && /early|late/.test(S.lastHumanQ || '');
    const oppAtNet = opp.some(q => Math.abs(q.z) < 5.5), oppDeep = opp.every(q => Math.abs(q.z) > 7);
    const atk = A.style === 'attacker' ? 1.35 : A.style === 'defender' ? .6 : 1, def = A.style === 'defender' ? 1.5 : 1;
    if (S.forceKind) { kind = S.forceKind; S.forceKind = null; }   // tests only
    else if (overhead) { const r = grand();
      kind = nearNet && ball.y > 2 && r < .5 * atk ? 'smash' : r < .5 + .2 * atk ? (grand() < .35 * atk ? 'vibora' : 'bandeja') : r < .9 ? 'bandeja' : 'lob'; }
    else if (oppDeep && nearNet && grand() < .28 * atk) kind = 'drop';
    else if (oppAtNet && Math.abs(p.z) > 6 && grand() < .22 * def) kind = 'chiquita';
    else if (grand() < (oppAtNet ? .3 : .08) * def) kind = 'lob';
    else kind = grand() < .2 * atk ? 'power' : 'drive';
    // A loose ball (your early or late shot just came over) gets attacked: driven hard into the gap.
    if (loose && !overhead && kind === 'drive' && grand() < .6) kind = 'power';
  }
  // Visual-only facts for the stroke animation (ChatGPT's request on PR #21): the shot actually selected and whether it
  // was played before the ball bounced. Physics, ownership and the calibrated contact arc are unchanged.
  if (p.visualHit) { p.visualHit.shotKind = kind; p.visualHit.isVolley = incomingBounces === 0 && !incomingServe && kind !== 'contrapared'; }
  let tx;
  const gapL = Math.min(...opp.map(q => Math.abs(q.x + 3))), gapR = Math.min(...opp.map(q => Math.abs(q.x - 3)));
  if (p.human) { const sc = Q === 'perfect' ? .15 : Q === 'good' ? .6 : 1;
    if (aim.kind === 'pro') tx = Math.abs(aim.x) > .25 ? aim.x * 4.3 : settings.assist === '1' && grand() < diffCfg().help ? (gapL > gapR ? -1 : 1) * rand(1.6, 3.4) : rand(-1.6, 1.6);   // tap: open side (less often on harder levels)   // left stick aims
    else if (stick() && aim.kind === 'flick') tx = aim.x * 4.3;                         // you aim with the flick
    else if (stick() && aim.kind === 'tap') tx = settings.assist === '1' ? (gapL > gapR ? -1 : 1) * rand(1.6, 3.2) : rand(-1.2, 1.2);
    else tx = settings.assist === '1' && Math.abs(aim.x) < .2 ? (gapL > gapR ? -1 : 1) * rand(1.8, 3.6) : aim.x * 4.2;   // aim assist picks the open side
    tx += rand(-M.scatter, M.scatter) * sc; }
  else if (RA) { tx = Math.abs(RA.x) < .2 ? (gapL > gapR ? -1 : 1) * rand(1.8, 3.6) : -RA.x * 4.3; tx += rand(-.6, .6); }   /* mirrored: the friend sees the court from the other end */
  else { const gapL = Math.min(...opp.map(q => Math.abs(q.x + 3))), gapR = Math.min(...opp.map(q => Math.abs(q.x - 3)));
         // Padel is played mostly cross-court: the diagonal is the safest, longest shot. Opponents
         // mix it with going for the open gap (attackers look for gaps more). Before, every shot
         // went to the bigger gap, so whoever stood still in position (often you) was never played.
         const cross = !loose && grand() < (A.style === 'attacker' ? .45 : .6);
         tx = cross ? -Math.sign(p.x || (grand() < .5 ? -1 : 1)) * rand(1.6, 4.0) : (gapL > gapR ? -1 : 1) * rand(1.5, 4.2);
         // Playing on one opponent is a real padel tactic, and the one they pick on is you: you came to play.
         const you = players.Player; if (p.team === 'C' && !loose && Math.abs(you.x) > .4 && Math.sign(tx) !== Math.sign(you.x) && grand() < .27) tx = Math.sign(you.x) * rand(1.4, 3.8);
         tx += rand(-.6, .6); }
  let tz, T, speed, spin = null, netErr = false, tagKind = kind;
  const power = p.human ? aim.power : RA ? (RA.power || .6) : rand(.5, 1), pw = p.human ? 1 : A.power;
  switch (kind) {
    case 'lob': { // A good lob goes high and deep (lands near the glass): the net players can only retreat for a bandeja or
      // víbora, or let it bounce. A poor lob lands short and lower: that is the one you can punish with a smash.
      const good = p.human ? (Q === 'perfect' ? .95 : Q === 'good' ? .75 : .35) : clamp(1 - A.err * 3, .35, .9);
      S.lobDeep = grand() < good;
      if (S.lobDeep) { tz = dir * rand(8.7, 9.5); T = rand(2.25, 2.55); } else { tz = dir * rand(6.4, 8.0); T = rand(1.7, 2.0); }
      break; }
    case 'contrapared': { // into your own back glass, rebounding high over the net: solved on the unfolded path (glass restitution shared with the simulation)
      const own = -dir, zg = own * (COURT_Z - R), e = glassE({spin:null}); tz = dir * rand(3, 7.5); tx = clamp(tx * .5, -3.5, 3.5); T = rand(1.9, 2.3);
      const d1 = Math.abs(zg - ball.z), d2 = Math.abs(zg - tz), vz = (d1 + d2 / e) / T;
      S.contra = { vx: (tx - ball.x) / T, vy: (R - ball.y + .5 * G * T * T) / T, vz: own * vz }; spin = null; if (p.human) S.stats.contras = (S.stats.contras || 0) + 1; break; }
    case 'drop': tz = dir * rand(1.1, 2.6); T = clamp(.55 + az * .07, .7, 1.3); spin = 'drop'; tx *= .6;
      if (az > 6.5 && grand() < (p.human ? .45 - career.attrs.control * .03 : .25)) netErr = true;
      if (p.human) S.stats.drops++; break;
    case 'bandeja': tz = dir * rand(6.3, 8.6); speed = 12.5 * pw; spin = 'slice'; if (p.human) S.stats.bandejas++; break;
    case 'vibora': tz = dir * rand(6.8, 9); tx = Math.sign(tx || (grand() < .5 ? -1 : 1)) * rand(2.8, 4.4); speed = (p.human ? 13 + career.attrs.smash * .35 : 15 * pw); spin = 'vibora';
      if (p.human) S.stats.viboras++; break;
    case 'chiquita': tz = dir * rand(2.4, 4.2); tx *= .7; speed = 9.5; spin = 'chiq'; if (p.human) S.stats.chiquitas++; break;
    case 'smash':
      if (ball.y > 2.2 && az < 5.6 && power > .8 && (p.human ? M.kick : A.style === 'attacker' || grand() < .4)) { tz = dir * rand(4.2, 5.6); speed = 25; spin = 'kick'; tagKind = 'kick'; }
      else { tz = dir * rand(5.5, 8); speed = p.human ? M.smash + power * 2.5 : 20 * pw; spin = 'top'; }
      if (p.human) S.stats.smashes++; break;
    case 'superdrive': tz = dir * rand(8.4, 9.3); tx = Math.sign(tx || (gapL > gapR ? -1 : 1)) * rand(3.6, 4.4); speed = 25 + career.attrs.power * .4; spin = 'top'; break;
    case 'supersmash': tz = dir * rand(4.4, 5.4); speed = 28 + career.attrs.smash * .4; spin = 'kick'; break;
    case 'power': tz = dir * rand(7, 9.2); speed = p.human ? M.powerDrive : 16 * pw; spin = 'top'; break;
    default: tz = dir * (p.human ? 5 + power * 3.6 + rand(-M.scatter, M.scatter) : rand(5, 9)); speed = p.human ? M.drive + power * 2 : rand(11.5, 14) * pw;
  }
  if (!p.human) {
    let err = A.err * (1 + Math.max(0, r.shots - 10) * .08 + Math.max(0, r.shots - 20) ** 2 * .015) * (loose ? .7 : 1);   // tiring legs: marathon AI rallies end before ~35 shots
    if (kind === 'smash' || kind === 'power') err *= 1.4; if (kind === 'bandeja') err *= .7;
    if (grand() < err) { const e = grand();
      if (e < .25) tz = dir * rand(10.6, 12); else if (e < .55) tx = Math.sign(tx || 1) * rand(5.4, 6.2); else netErr = true; }
  } else {
    S.stats.yourShots++;
    if (Q === 'perfect') { if (speed) speed *= 1.12; }   // no slow-motion mid-rally: it read as the game freezing   // soft-touch shots are slow already: slow-mo read as the ball freezing in the air
    if (Q === 'early') { tx -= Math.sign(p.x || 1) * (settings.controls !== 'classic' ? .7 : 1.3); if (speed) speed *= .86; if (grand() < .1) tx = Math.sign(tx || 1) * rand(5.4, 6); }   // pulled across the court, slower: easier for them to attack
    if (Q === 'late') { tx += Math.sign(tx || p.x || 1) * (settings.controls !== 'classic' ? .7 : 1.3); if (speed) speed *= .9;                                                      // pushed wide and weak
      if (grand() < .14) { if (grand() < .5) netErr = true; else tz = dir * rand(10.4, 11.5); } }
    { // Realistic unforced errors for you too: riskier shots, poor timing, a stretched contact and lower control all add risk.
      const base = { power: .09, smash: .10, kick: .12, vibora: .06, bandeja: .04, lob: .05, drop: .08, chiquita: .06 }[kind] || .03;
      const qf = Q === 'perfect' ? .4 : Q === 'good' ? 1 : Q === 'early' ? 2.2 : 2.5, ctrl = clamp(1.3 - career.attrs.control * .08, .8, 1.3);
      const stretch = 1 + clamp((p.visualHit && p.visualHit.res || 0) / CONTACT_TOL, 0, 1) * .6, lvl = diffCfg().spread || 1;   /* your shot scatter by difficulty level (was keyed to the old easy/hard names) */
      if (!isSuperKind(kind) && grand() < base * qf * ctrl * stretch * lvl) { S.rally.unforced = true; const e = grand();   // marked only: the opponents can still volley it back, so afterRally counts it if the point is actually lost
        if (e < .3) tz = dir * rand(10.5, 11.8); else if (e < .55) tx = Math.sign(tx || 1) * rand(5.4, 6.2); else netErr = true; } }
    S.humanAims.push(Math.sign(tx) || 0); if (S.humanAims.length > 6) S.humanAims.shift();
  }
  const isSuper = kind === 'superdrive' || kind === 'supersmash';
  if (isSuper) { netErr = false; S.energy = 0; if (pro()) S.stamina = Math.max(0, S.stamina - .3);  S.shake = .5; S.superT = 1.2;
    call('SUPER SHOT!', kind === 'supersmash' ? 'Smash por cuatro' : 'Rocket into the corner', 1.6); if (settings.voice === '1') speak('Super shot!'); sfx('cheer', 1); }
  else if (p.human && S.energy !== undefined) S.energy = Math.min(1, S.energy + (Q === 'perfect' ? .2 : Q === 'good' ? .09 : .03) * (S.stamina < .25 ? .5 : 1));
  if (!T) T = Math.hypot(tx - ball.x, tz - ball.z) / speed;
  if (kind === 'contrapared' && S.contra) { ball.vx = S.contra.vx; ball.vy = S.contra.vy; ball.vz = S.contra.vz; S.contra = null; if (netErr) ball.vy *= .7; }
  else launchTo(tx, tz, T, netErr);
  ball.spin = spin; ball.spinUsed = false;
  if (team === 'C' && tx != null) { const toYou = tx * players.Player.sideSign > 0; S.rally.toYou = (S.rally.toYou || 0) + (toYou ? 1 : 0); S.rally.toMate = (S.rally.toMate || 0) + (toYou ? 0 : 1); }
  S.lastKind = tagKind; showShotSpeed(); if (p.human) markPlayed(tagKind); shotTag(incomingBounces === 0 && !incomingServe && (tagKind === 'drive' || tagKind === 'power') ? (tagKind === 'power' ? 'pvolley' : 'volley') : tagKind, team, p.human ? Q : null);   // you always see what you played
  if (kind === 'smash' && !isSuper) { S.shake = p.human ? .3 : .15; }
  { const sp = Math.hypot(ball.vx, ball.vy, ball.vz), soft = /drop|chiquita|lob/.test(kind);   /* the strike sounds like the shot: pace sets the weight, touch shots stay soft */
    sfx(kind === 'smash' || kind === 'kick' || (kind === 'power' && sp > 17) ? 'smash' : soft ? 'soft' : 'hit', clamp((soft ? .55 : .7) + (sp - 11) / 16, .45, 1.2) * (p.human ? 1.1 : .9)); }
  if (p.human) buzz(kind === 'smash' ? [20, 30, 40] : kind === 'drop' ? 14 : 28);
  replan();
}

// ------------------------------------------------------------------ rules
function diagOptIn() { if (settings.diag === '1') return true; try { return new URLSearchParams(location.search).get('diag') === '1'; } catch (e) { return false; } }
function endRally(winner, reason, isFault) {
  const r = S.rally; if (!r.active) return; r.active = false;
  if (GS.mode === 'move') { stopSteer(); GS.mode = 'done'; }
  ++DIAG.rallies;   // automatic reports are opt-in only: ?diag=1 or settings.diag === '1' (the pause-menu report button is unaffected)
  if (diagOptIn() && (DIAG.rallies === 3 || DIAG.rallies === 10)) diagSend('auto after ' + DIAG.rallies + ' points');
  input.contraT=0; input.swingT=0; S.outcome = { winner, reason, fault: !!isFault }; S.phase = 'after'; S.wait = .5;   /* owner 28 Dec "delay in scoring": score and call 0.5 s after the point ends (was 0.9) */ ring.visible = false; boxHL.visible = false;
}
const pointOther = reason => endRally(other(S.rally.lastHit), reason);
const pointLast = reason => endRally(S.rally.lastHit, reason);
// Body shot (owner 28 Dec): in padel a ball that hits a player before it bounces is a point to the side that hit it. "Eish!"
const BODY = { r2: .025, v: 12.5 }; window.__body = BODY;   // a hard ball (>= 45 km/h) within ~16 cm of the body; slower balls players get out of the way of
function bodyShot() { const r = S.rally;
  if (S.mode !== 'match' || S.phase !== 'rally' || !r.active || r.bounces > 0 || r.serveState === 1 || ball.out || S.simT - (r.hitT || 0) < .15) return;
  const side = sideOf(ball.z); if (side === r.lastHit) return;
  for (const q of Object.values(players)) { if (q.team !== side || q.swing > 0) continue; const dx = ball.x - q.x, dz = ball.z - q.z;
    if (dx * dx + dz * dz < BODY.r2 && ball.y > .3 && ball.y < 1.7 && Math.hypot(ball.vx, ball.vy, ball.vz) >= BODY.v) { q.flinch = .7; ball.vx *= -.25; ball.vz *= -.25; ball.vy = Math.min(ball.vy, 1);
      S.stats.bodyShots = (S.stats.bodyShots || 0) + 1; sfx('groan', 1); endRally(r.lastHit, 'Eish! Body shot'); return; } } }
const serveAware = (fr, pr) => (S.rally.serveState > 0 ? endRally(null, fr, true) : pointOther(pr));
function inBox(b) { return b.x * S.serveX <= .025 && Math.abs(b.z) <= SVC_Z + .025 && Math.abs(b.x) <= COURT_X; } // 5 cm service lines are in
function rules(evs) {
  if (S.mode === 'drill') return drillRules(evs.some(e=>e.t==='sideExit')?evs.map(e=>e.t==='sideExit'?{t:'out'}:e):evs);
  const r = S.rally;
  for (const e of evs) {
    if (e.t === 'floor') { sfx('bounce', clamp(e.imp / 8, .2, 1)); if (WEATHER.rain) rainSplash(ball.x, ball.z, .35 + clamp(e.imp / 10, 0, .5)); }
    if (e.t === 'wall') { sfx(e.kind, .8); if (sideOf(ball.z) === 'P') buzz(12); }
    if (!r.active) continue;
    const side = sideOf(ball.z);
    if (e.t === 'net') r.netTouch = true;
    if (e.t === 'cross' || e.t === 'net') {
      if (r.bounces > 0) pointLast(S.lastKind === 'kick' ? 'Smash por cuatro!' : 'It bounced back over the net');
      else if (e.t === 'net') serveAware('Fault · serve in the net', 'Into the net');
    } else if (e.t === 'floor') {
      if (Math.abs(ball.x)>COURT_X || Math.abs(ball.z)>COURT_Z) {
        if (r.bounces>=1) pointLast('Out of court · double bounce');
        else serveAware('Fault · serve out','Out · first bounce outside');
        continue;
      }
      if (side === r.lastHit) serveAware('Fault · serve did not clear the net', r.netTouch ? 'Into the net' : 'Didn\'t reach the net');
      else { r.bounces++; r.bounceT = S.simT;
        if (r.serveState === 1) { if (inBox(ball)) r.serveState = 2; else { endRally(null, 'Fault · outside the service box', true); continue; } }
        if (r.bounces >= 2) pointLast(r.serveState === 2 ? 'Ace!' : S.lastKind === 'drop' ? 'Drop shot winner' : S.lastKind === 'bandeja' ? 'Bandeja winner' : S.lastKind === 'vibora' ? 'Víbora winner' : S.lastKind === 'chiquita' ? 'Chiquita winner' : 'Double bounce'); }
    } else if (e.t === 'wall') {
      if (e.kind === 'glass' && r.bounces >= 1 && side !== r.lastHit) r.glassSince = true;   // a ball off your own glass, still playable
      if (r.bounces === 0 && side !== r.lastHit) serveAware('Fault · serve hit the ' + (e.kind === 'glass' ? 'glass' : 'fence') + ' first', 'Out · hit the ' + (e.kind === 'glass' ? 'glass' : 'fence') + ' before bouncing');
      else if (r.serveState === 2 && e.kind === 'mesh') endRally(null, 'Fault · serve hit the fence', true);
    } else if (e.t === 'sideExit') {
      if (r.bounces>=1 && side!==r.lastHit) {
        if (side==='P') prompt('Run through the side entrance to save it!');
      } else serveAware('Fault · serve out','Out · left the enclosure before bouncing');
    } else if (e.t === 'out') {
      if (r.bounces >= 1 && side !== r.lastHit) pointLast(r.serveState === 2 ? 'Ace! Out of the court' : /kick|smash/.test(S.lastKind) ? 'Smash por tres!' : 'Out of the court · winner');
      else serveAware('Fault · serve out', 'Out');
    }
  }
}
function legal(team) { const r = S.rally; return r.active && r.lastHit !== team && sideOf(ball.z) === team && r.serveState !== 1 && r.bounces < 2 && !ball.out; }
// Padel serve rules: only the player diagonally opposite the server returns the serve, and only after it bounces.
// The receiver is the player on the receiving team standing on the side of the target service box.
function receiverName() {
  const srvTeam = players[S.server] ? players[S.server].team : 'P', boxSide = -S.serveX;
  const names = srvTeam === 'P' ? ['CPU Left', 'CPU Right'] : ['Player', 'Partner'];
  return names.find(n => Math.sign(players[n].home[0]) === Math.sign(boxSide)) || names[0];
}
const isServeReturn = () => S.rally.active && S.rally.shots === 0 && S.rally.serveState > 0;
// After a bounce the ball has to come up off the floor before anyone can strike it (no hitting it on the floor).
// After a bounce, play the ball as a real player would: once it has risen to about knee-to-waist height,
// or on its way down if it stays low (drop shots) — never straight off the floor.
const offFloor = () => {
  const r = S.rally; if (r.bounces < 1) return true;
  if (S.simT - (r.bounceT || 0) < .07 || ball.y < .14) return false;
  return ball.y >= .35 || ball.vy < 0 || Math.abs(ball.z) > COURT_Z - .6;   // a rising ball can be played from knee height (a low serve bounces to ~0.6 m); near the back glass: take it when you can
};
function canHit(who) {
  const p = players[who]; if (!legal(p.team)) return false;
  if (p.slip > .3) return false;   // mid-slip (rain): feet gone, no swing
  if (isServeReturn() && who !== receiverName()) return false;
  return offFloor();
}
function contactPathClear(p,b) {
  const a=Math.abs(p.x), c=Math.abs(b.x);
  if ((a>COURT_X)===(c>COURT_X)) return true;
  const side=Math.sign(c>COURT_X?b.x:p.x), dx=b.x-p.x;
  if (Math.abs(dx)<1e-6) return false;
  const t=clamp((side*COURT_X-p.x)/dx,0,1);
  return gateBall(p.z+(b.z-p.z)*t,1.25+(b.y-1.25)*t) || 1.25+(b.y-1.25)*t>SIDE_H+R;
}
function inReach(p, reach) {
  if (!contactPathClear(p,ball)) return false;
  if (!(ball.y < maxContactY(p.z)) || overPast(p, ball.z, ball.y)) return false;
  const nominal = p.human ? reachNow() : p.ai ? p.ai.reach : reach, tol = CONTACT_TOL + Math.max(0, reach / nominal - 1) * 1.5;   // callers asking a looser question pass a larger reach
  let f = contactFit(p, ball.x, ball.y, ball.z, FIT);
  if (f.res > tol && ball.px != null && Math.hypot(ball.x - ball.px, ball.z - ball.pz) < .6) { const g = contactFit(p, (ball.x + ball.px) / 2, (ball.y + ball.py) / 2, (ball.z + ball.pz) / 2, FIT_B); if (g.res < f.res) Object.assign(FIT, g); f = FIT; }   // swept: the ball moves up to 0.2 m a step
  return f.res <= tol;
}
const maxContactY = z => Math.abs(z) < 5 ? 3.1 : 2.75;      // a jump near the net reaches higher than a retreating overhead
// An overhead needs you under or behind the ball: a lob already past you (over your head, towards your own
// glass) cannot be smashed. You have to turn, let it bounce and play it off the glass.
const OVER_BEHIND = .35;
const overPast = (p, bz, by) => by > 1.6 && (bz - p.z) * (p.team === 'P' ? 1 : -1) > OVER_BEHIND;
// ------------------------------------------------------------------ shared contact model (docs/CONTACT_MODEL.md)
// One function decides both whether a player can hit the ball and how the body meets it. The racket-head centre
// was measured on the three realistic bodies along each stroke's swing arc (body frame: +z forward, -x = racket
// side for a right-hander; heights for a 1.8 m player). A ball is hittable only when, after the movements a
// player really makes at contact (a little extra shoulder turn, a knee bend or small jump, and at most an arm's
// adjustment), the racket centre is within CONTACT_TOL of the ball. The animation applies exactly the same
// solution, so what counts as a hit is what you see.
const CONTACT_ARC = {   // [clip s from strike frame, racket centre x,y,z, hand x,y,z, shoulder x,y,z, max shoulder-hand]: front part of each arc (tests/contact_arcs.cjs)
  fore: [[-0.06, -0.936, 1.098, 0.061, -0.678, 1.151, 0.28, -0.264, 1.373, 0.13, 0.495], [-0.04, -0.927, 1.132, 0.327, -0.61, 1.195, 0.439, -0.251, 1.38, 0.157, 0.495], [-0.02, -0.837, 1.181, 0.567, -0.5, 1.243, 0.567, -0.236, 1.389, 0.179, 0.495], [0, -0.679, 1.217, 0.749, -0.354, 1.272, 0.658, -0.224, 1.395, 0.197, 0.495], [0.02, -0.475, 1.277, 0.882, -0.187, 1.312, 0.699, -0.208, 1.402, 0.212, 0.495], [0.04, -0.172, 1.33, 0.964, 0.018, 1.338, 0.68, -0.183, 1.4, 0.232, 0.495]],
  back: [[-0.04, 0.678, 1.169, 0.117, 0.353, 1.252, 0.188, 0.021, 1.529, 0.047, 0.495], [-0.02, 0.65, 1.161, 0.26, 0.321, 1.253, 0.239, -0.001, 1.528, 0.033, 0.495], [0, 0.589, 1.151, 0.393, 0.28, 1.25, 0.284, -0.02, 1.525, 0.022, 0.495], [0.02, 0.494, 1.151, 0.521, 0.229, 1.243, 0.324, -0.038, 1.516, 0.02, 0.495], [0.04, 0.372, 1.138, 0.615, 0.172, 1.231, 0.353, -0.056, 1.506, 0.02, 0.495], [0.06, 0.23, 1.126, 0.68, 0.113, 1.218, 0.371, -0.074, 1.493, 0.02, 0.495]],
  over: [[-0.04, -0.359, 1.963, 0.057, -0.392, 1.84, 0.375, -0.08, 1.505, 0.217, 0.495], [-0.02, -0.366, 1.961, 0.186, -0.347, 1.8, 0.488, -0.069, 1.495, 0.235, 0.495], [0, -0.357, 1.948, 0.326, -0.295, 1.739, 0.59, -0.06, 1.485, 0.248, 0.495], [0.02, -0.333, 1.911, 0.471, -0.241, 1.651, 0.674, -0.056, 1.474, 0.256, 0.495], [0.04, -0.291, 1.843, 0.648, -0.178, 1.532, 0.736, -0.049, 1.46, 0.265, 0.495]] };
// Rig-specific strike arcs (generated by tests/contact-arcs-per-body.cjs) are used only to refine the rendered pose.
// Gameplay continues using the shared arc, so switching graphics quality or body cannot alter reach.
const VISUAL_CONTACT_ARCS = {
  remy: {
    fore: [[-0.06,-0.9372,1.0644,0.036,-0.6791,1.11745,0.25511,-0.26272,1.34057,0.10425,0.4979],[-0.04,-0.92807,1.09771,0.30216,-0.61045,1.16118,0.41405,-0.25022,1.34714,0.13069,0.4979],[-0.02,-0.83726,1.14717,0.54347,-0.50023,1.20919,0.54327,-0.23476,1.35536,0.15283,0.4979],[0,-0.67892,1.18293,0.72546,-0.3534,1.23804,0.63363,-0.22263,1.36178,0.17063,0.4979],[0.02,-0.47377,1.2435,0.85794,-0.1861,1.27808,0.67497,-0.20705,1.36855,0.18573,0.4979],[0.04,-0.1705,1.29663,0.93957,0.02012,1.30383,0.65488,-0.18188,1.367,0.20507,0.4979]],
    back: [[-0.04,0.66282,1.13759,0.09741,0.3381,1.22088,0.16851,0.00439,1.49925,0.02626,0.4979],[-0.02,0.63546,1.12871,0.24019,0.30608,1.22086,0.21902,-0.01695,1.49762,0.01176,0.4979],[0,0.57468,1.11835,0.37268,0.26535,1.21742,0.26344,-0.03588,1.49392,0.00023,0.4979],[0.02,0.48007,1.11885,0.50031,0.21475,1.21092,0.30394,-0.05339,1.48539,-0.00157,0.4979],[0.04,0.35832,1.10501,0.59446,0.1587,1.19785,0.33184,-0.07067,1.4751,-0.00288,0.4979],[0.06,0.21679,1.09302,0.65867,0.09965,1.18468,0.34994,-0.08819,1.46198,-0.00263,0.4979]],
    over: [[-0.04,-0.36768,1.9337,0.02929,-0.40015,1.81054,0.34742,-0.08698,1.47373,0.1879,0.4979],[-0.02,-0.37505,1.93203,0.15776,-0.35634,1.77095,0.45965,-0.07606,1.46411,0.20537,0.4979],[0,-0.36618,1.91889,0.29721,-0.30433,1.70966,0.56147,-0.06804,1.45411,0.21764,0.4979],[0.02,-0.34279,1.88183,0.44228,-0.25041,1.62171,0.64535,-0.06434,1.44412,0.22517,0.4979],[0.04,-0.3007,1.81399,0.61877,-0.18796,1.50277,0.70744,-0.05887,1.4306,0.23351,0.4979]]
  },
  josh: {
    fore: [[-0.06,-0.95109,1.11053,0.08288,-0.693,1.16358,0.30198,-0.29096,1.38219,0.15765,0.48175],[-0.04,-0.94232,1.14378,0.34892,-0.6247,1.20725,0.46082,-0.27605,1.39006,0.18861,0.48175],[-0.02,-0.8527,1.19357,0.59079,-0.51568,1.25558,0.59059,-0.25769,1.39986,0.21461,0.48175],[0,-0.69699,1.2305,0.77431,-0.37147,1.28561,0.68249,-0.24311,1.40762,0.23561,0.48175],[0.02,-0.49426,1.29193,0.90946,-0.20658,1.32651,0.72648,-0.22451,1.41575,0.25331,0.48175],[0.04,-0.19246,1.34436,0.99586,-0.00184,1.35155,0.71118,-0.19476,1.41411,0.275,0.48175]],
    back: [[-0.04,0.65855,1.2088,0.14786,0.33383,1.29209,0.21897,0.01351,1.56133,0.07459,0.48175],[-0.02,0.62812,1.20008,0.28575,0.29874,1.29223,0.26458,-0.01083,1.55982,0.05889,0.48175],[0,0.56552,1.18937,0.4138,0.25619,1.28844,0.30456,-0.03234,1.55586,0.04631,0.48175],[0.02,0.46939,1.18795,0.53864,0.20407,1.28003,0.34227,-0.05215,1.54608,0.0442,0.48175],[0.04,0.34629,1.17204,0.63056,0.14668,1.26488,0.36795,-0.07178,1.53426,0.04255,0.48175],[0.06,0.203,1.15701,0.69294,0.08586,1.24866,0.38422,-0.09183,1.51911,0.04252,0.48175]],
    over: [[-0.04,-0.37036,1.97943,0.0848,-0.40283,1.85627,0.40293,-0.09634,1.53328,0.24914,0.48175],[-0.02,-0.37692,1.97751,0.2137,-0.35821,1.81643,0.51558,-0.08343,1.52221,0.27019,0.48175],[0,-0.36772,1.96479,0.35275,-0.30587,1.75556,0.617,-0.07371,1.51059,0.28497,0.48175],[0.02,-0.34452,1.92897,0.49692,-0.25214,1.66885,0.69999,-0.06888,1.4989,0.29403,0.48175],[0.04,-0.30262,1.86262,0.67316,-0.18988,1.5514,0.76183,-0.0622,1.48305,0.30376,0.48175]]
  },
  sophie: {
    fore: [[-0.06,-0.92059,1.12,0.06462,-0.6625,1.17305,0.28372,-0.23812,1.39737,0.12867,0.5065],[-0.04,-0.91127,1.15363,0.32884,-0.59365,1.2171,0.44074,-0.2273,1.40347,0.15056,0.5065],[-0.02,-0.82028,1.20291,0.56817,-0.48325,1.26493,0.56797,-0.2143,1.41084,0.16905,0.5065],[0,-0.66202,1.23745,0.74871,-0.3365,1.29256,0.65688,-0.20527,1.41621,0.18482,0.5065],[0.02,-0.45708,1.29689,0.87921,-0.16941,1.33147,0.69624,-0.19301,1.42183,0.19837,0.5065],[0.04,-0.15409,1.34997,0.95775,0.03653,1.35717,0.67306,-0.17142,1.42002,0.21642,0.5065]],
    back: [[-0.04,0.7124,1.16077,0.10658,0.38768,1.24405,0.17768,0.04572,1.52732,0.03955,0.5065],[-0.02,0.68664,1.15301,0.25516,0.35726,1.24516,0.23399,0.02576,1.52689,0.02818,0.5065],[0,0.62647,1.14417,0.39269,0.31714,1.24324,0.28345,0.00786,1.52462,0.01918,0.5065],[0.02,0.53261,1.14717,0.52357,0.26729,1.23925,0.3272,-0.00863,1.51798,0.01882,0.5065],[0.04,0.41119,1.13606,0.62075,0.21158,1.2289,0.35813,-0.02515,1.50985,0.01912,0.5065],[0.06,0.26988,1.12767,0.68806,0.15274,1.21933,0.37933,-0.04229,1.49933,0.02123,0.5065]],
    over: [[-0.04,-0.33976,1.97673,0.05717,-0.37223,1.85357,0.37531,-0.05705,1.50813,0.2125,0.5065],[-0.02,-0.34652,1.97492,0.18684,-0.32781,1.81384,0.48873,-0.04619,1.49912,0.22944,0.5065],[0,-0.33668,1.96113,0.32755,-0.27483,1.7519,0.5918,-0.03789,1.48971,0.24141,0.5065],[0.02,-0.31208,1.9229,0.47385,-0.21969,1.66278,0.67692,-0.03357,1.48028,0.24892,0.5065],[0.04,-0.26867,1.85345,0.65123,-0.15593,1.54223,0.7399,-0.02731,1.46736,0.25729,0.5065]]
  }
};
const CONTACT_TOL = .13, CROUCH_MAX = .6, TURN_MAX = .5;
const FIT = { res: 9, r: 9, type: 'fore', t: 0, dyaw: 0, lift: 0 }, FIT_B = { res: 9, r: 9, type: 'fore', t: 0, dyaw: 0, lift: 0 };
let OWN_CHECK = false;   // ownership questions ignore the assist setting: assist helps you hit, it does not make more balls yours
const armReach = p => p.human ? .3 + (settings.assist === '1' && !OWN_CHECK ? .05 : 0) + (career.attrs.reach - 3) * .02 : .3 + clamp((p.ai ? p.ai.reach : .95) - .9, 0, .25) * .6;
function contactFit(p, bx, by, bz, out, arcs = CONTACT_ARC, onlyType = null) {
  out = out || FIT; out.res = 9; out.r = 9;
  const yaw = p.yaw != null ? p.yaw : (p.team === 'P' ? Math.PI : 0), mir = p.mesh && p.mesh.lefty ? -1 : 1, ik = armReach(p);
  const wx = bx - p.x, wz = bz - p.z, jump = Math.abs(p.z) < 5 ? .35 : .15;
  for (const type of ['fore', 'back', 'over']) {
    if (onlyType && type !== onlyType) continue;
    if (type === 'over' ? by < 1.6 : by > 2.05) continue;
    const arc = arcs[type];
    for (let k = -2; k <= 2; k++) { const dy = k * TURN_MAX / 2, a = -(yaw + dy), c = Math.cos(a), sn = Math.sin(a);
      const lx = (wx * c + wz * sn) * mir, lz = -wx * sn + wz * c;                      // ball in the body frame
      for (let i = 0; i < arc.length; i++) { const A = arc[i], ty = clamp(by, A[2] - CROUCH_MAX, A[2] + (type === 'over' ? jump : .05)), lift = ty - A[2];
        const ex = lx - A[1], ey = by - ty, ez = lz - A[3], r = Math.sqrt(ex * ex + ey * ey + ez * ez);
        // arm adjustment: at most `ik` metres, and the hand cannot move further from the shoulder than the arm allows
        let k2 = r > ik ? ik / r : 1, cx = ex * k2, cy = ey * k2, cz = ez * k2;
        const hx = A[4] + cx - A[7], hy = A[5] + cy - A[8], hz = A[6] + cz - A[9], hl = Math.sqrt(hx * hx + hy * hy + hz * hz);
        if (hl > A[10]) { const q = A[10] / hl; cx = A[7] + hx * q - A[4]; cy = A[8] + hy * q - A[5]; cz = A[9] + hz * q - A[6]; }
        const rx = ex - cx, ry = ey - cy, rz = ez - cz, res = Math.sqrt(rx * rx + ry * ry + rz * rz) + Math.abs(dy) * .01;
        if (res < out.res || (res === out.res && r < out.r)) { out.res = res; out.r = r; out.type = type; out.t = A[0]; out.dyaw = dy; out.lift = lift; } } } }
  return out;
}
// Contrapared: the ball has gone past you towards your own back glass. Turned to face that glass you can still
// meet it and hit it into the glass so it rebounds over the net. Same contact model, body turned round.
function contraFit(p, out) {
  if (!contactPathClear(p,ball)) return null;
  const s = p.team === 'P' ? 1 : -1;
  if (!(ball.vz * s > 0 && (ball.z - p.z) * s > .2 && Math.abs(ball.z) > 7.4 && ball.y > .35 && ball.y < 2.1 && sideOf(ball.z) === p.team)) return null;
  const y0 = p.yaw; p.yaw = (s > 0 ? Math.PI : 0) + Math.PI; const f = contactFit(p, ball.x, ball.y, ball.z, out || FIT_B); p.yaw = y0;   // facing the own glass
  return f.type !== 'over' && f.res <= CONTACT_TOL ? f : null;
}
// Where the body should stand for the racket (stroke `type`, no extra turn) to meet a ball at (cx, cy, cz).
function bodyTargetFor(p, cx, cz, type, reverse=false) {
  const A = CONTACT_ARC[type][type === 'over' ? 2 : type === 'back' ? 2 : 3], mir = p.mesh && p.mesh.lefty ? -1 : 1, yaw = (p.team === 'P' ? Math.PI : 0)+(reverse?Math.PI:0);
  const ox = A[1] * mir * Math.cos(yaw) + A[3] * Math.sin(yaw), oz = -A[1] * mir * Math.sin(yaw) + A[3] * Math.cos(yaw);
  return [cx - ox, cz - oz];
}
function strokeTarget(p, cx, cy, cz, reverse=false) {        // the nearer of the forehand and backhand stance (forehand preferred by 0.3 m)
  if (cy > 1.75) return bodyTargetFor(p, cx, cz, 'over',reverse);
  const f = bodyTargetFor(p, cx, cz, 'fore',reverse), b = bodyTargetFor(p, cx, cz, 'back',reverse);
  return Math.hypot(f[0] - p.x, f[1] - p.z) - .3 <= Math.hypot(b[0] - p.x, b[1] - p.z) ? f : b;
}

// ------------------------------------------------------------------ scoring
const CALLS = ['0', '15', '30', '40'];
function scoreText() { return SCORING.labels(S); }
function callScore() {                          // the serving team's score is always called first
  const srvP = players[S.order[S.serverIdx]].team === 'P', a = srvP ? S.pP : S.pC, b = srvP ? S.pC : S.pP;
  if (S.tie) return a + ' – ' + b;
  if (S.pP >= 3 && S.pC >= 3) return S.pP === S.pC ? (settings.deuce === 'golden' ? 'Golden point' : 'Deuce') : (S.pP > S.pC ? 'Advantage your team' : 'Advantage ' + (S.ctx ? S.ctx.opp.short : 'them'));
  return CALLS[a] + ' – ' + CALLS[b];
}
const matchFormat = () => ({ games: S.games, golden: settings.deuce === 'golden' });
function awardPoint(w) {
  if (S.matchWinner) return '';                                     // a finished match takes no more points
  const ev = SCORING.point(S, w, matchFormat());
  if (ev.ignored) return '';
  if (w === 'P') { S.stats.ptsWon++; S.energy = Math.min(1, (S.energy || 0) + .12); } else S.stats.ptsLost++;
  if (ev.tbRotate) S.serverIdx = (S.serverIdx + 1) % 4;
  if (!ev.game) return callScore();
  S.serverIdx = (S.serverIdx + 1) % 4;
  let msg = ev.game === 'P' ? 'Game, your team' : 'Game, ' + (S.ctx ? S.ctx.opp.short : 'opponents');
  if (ev.tieStart) msg += ' · Tie-break, first to 7';
  return msg;
}
function setupServer() {
  S.server = S.order[S.serverIdx];
  const team = players[S.server].team, even = (S.pP + S.pC) % 2 === 0;
  S.serveX = (even ? 1 : -1) * (team === 'P' ? 1 : -1);
  S.faults = 0;
}

// ------------------------------------------------------------------ HUD
function renderBoard() {
  const [a, b] = scoreText();
  // Score pop: the number that changed bumps briefly (CSS .bump, off for reduced motion)
  for (const [id, v] of [['pP', a], ['pC', b], ['gP', S.gP], ['gC', S.gC]]) { const el = $(id); if (el.textContent !== String(v)) { el.textContent = v; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
  const team = players[S.server].team; $('srvP').classList.toggle('on', team === 'P'); $('srvC').classList.toggle('on', team === 'C');
  $('tbtag').hidden = !S.tie;
  try { scoreboardDraw(a, b, S.gP, S.gC, team, S.tie); } catch (e) {}
}
// small HUD badges under the scoreboard (serve speed, break point / match point)
function badge(id, text, secs) { let el = $(id); if (!el) { el = document.createElement('div'); el.id = id; el.className = 'hudBadge'; const b = $('board'); if (!b) return; b.parentNode.insertBefore(el, b.nextSibling); }
  el.textContent = text; el.hidden = !text; el.classList.remove('pop'); void el.offsetWidth; if (text) el.classList.add('pop'); clearTimeout(el.t); if (secs) el.t = setTimeout(() => { el.hidden = true; }, secs * 1000); }
// Pressure moments, from the scoring rules: break point(s) for the receiving team, match point for either.
function pressureBadge() {
  if (S.mode !== 'match' || S.matchWinner) { badge('pressure', ''); return; }
  const f = matchFormat(), srvTeam = players[S.order[S.serverIdx]].team;
  const winsNext = team => { const c = { pP: S.pP, pC: S.pC, gP: S.gP, gC: S.gC, tie: S.tie, matchWinner: null }, ev = SCORING.point(c, team, f); return { game: ev.game === team, match: ev.match === team }; };
  const lead = (t) => { const a = t === 'P' ? S.pP : S.pC, b = t === 'P' ? S.pC : S.pP; return f.golden || S.tie ? 1 : Math.max(1, Math.min(3, a - b)); };
  let text = '', cls = '';
  for (const t of ['P', 'C']) { const w = winsNext(t); if (w.match) { text = (t === 'P' ? 'MATCH POINT · YOU' : 'MATCH POINT · THEM'); cls = 'mp'; break; }
    if (w.game && t !== srvTeam && !S.tie) { const n = lead(t); text = (n > 1 ? n + ' BREAK POINTS' : 'BREAK POINT') + (t === 'P' ? ' · YOU' : ' · THEM'); cls = 'bp'; } }
  badge('pressure', text, 0); const el = $('pressure'); if (el) el.dataset.k = cls; }
function call(main, sub, secs = 2.2) { const el = $('call'); el.innerHTML = ''; el.append(main); if (sub) { const s = document.createElement('small'); s.textContent = sub; el.append(s); }
  el.classList.add('show'); S.callT = secs; }
function prompt(t) { const el = $('prompt'); if (!t) { el.hidden = true; return; } el.textContent = t; el.hidden = false; }

// ------------------------------------------------------------------ input
const input = { mx: 0, mz: 0, swingT: 0, aim: { x: 0, power: 0, kind: 'auto' }, tap: false, keys: new Set(), joyId: null, joy0: null, swId: null, sw0: null };
const inMatch = () => !['menu', 'done'].includes(S.phase);
function contraAvailable() {
  const r=S.rally,p=players.Player;
  return S.phase==='rally' && r.active && !S.paused && r.lastHit==='C' &&
    (!isServeReturn() || receiverName()==='Player') && Math.abs(ball.x)<COURT_X &&
    ball.z>5.3 && ball.vz>0 && (ball.z>p.z-.6) && Math.abs(ball.x-p.x)<3.1;
}
function requestContra() {
  if (!contraAvailable()) return false;
  input.contraT=1.5; input.swingT=1.5; input.quality='good'; input.aim={x:0,power:.45,kind:'contra'};
  S.rally.swings=(S.rally.swings||0)+1; S.rally.lastInput=S.simT; replan();
  const el=$('shotTag'); el.textContent='Back-glass shot queued · meet it before the glass'; el.style.color='var(--ball)'; el.classList.add('show');
  clearTimeout(shotTag.t); shotTag.t=setTimeout(()=>el.classList.remove('show'),850);
  return true;
}
$('btnContra').addEventListener('click',()=>{audio();requestContra();});
let lastContraVisible=false,lastContraQueued=false;
function refreshContra() {
  const visible=contraAvailable(), queued=input.contraT>0 && visible;
  if(visible===lastContraVisible && queued===lastContraQueued) return;
  lastContraVisible=visible;lastContraQueued=queued;
  const b=$('btnContra');b.hidden=!visible;b.textContent=queued?'Back glass queued':mobile?'Hit back glass':'Hit back glass · G';b.setAttribute('aria-pressed',String(queued));
}
function swingStart() {
  if (NET.role === 'guest') { netGuestSwing(); return; }   /* play a friend: the guest's swings go to the host's phone */
  if(input.contraT>0){input.contraT=0;input.swingT=0;}
  input.tap = true; $('swing').classList.add('hot'); if (S.phase === 'rally') { S.rally.swings = (S.rally.swings || 0) + 1; S.rally.lastInput = S.simT; }
  if (S.phase !== 'rally') { input.swingT = .45; return; }
  const P = players.Player; if (input.swingT > 0 || P.swing > .2) return;      // already mid-swing
  const c = S.hc; let q = 'good', win = .3;
  if (c) { const d = c.ttc - LEAD; q = Math.abs(d) <= .06 ? 'perfect' : (d > .2 ? 'early' : d < -.07 ? 'late' : 'good');
    if (c.ttc > 1.3) { P.swing = .32; P.swingType = c.type; input.swingT = 0; shotTag('', 'P', 'early'); $('shotTag').textContent = 'Too early'; return; }
    // Swiped well ahead (0.8-1.3 s): still played on time so you never whiff, but as an early,
    // weaker shot. Only a swing timed near contact earns a clean or perfect shot, so mashing the
    // button no longer turns into well-timed returns.
    if (c.ttc > .8) q = 'early';
    win = c.ttc + .15; }
  else if (legal('P') && inReach(P, reachNow())) q = 'late';
  input.quality = q; input.swingT = win; input.delta = c ? c.ttc - LEAD : -.2;
}
addEventListener('error', e => { const el = $('errBox'); if (!el) return; el.hidden = false; el.textContent = 'Game error: ' + (e.message || e) + (e.lineno ? ' @' + e.lineno : '') + ' · screenshot this for support'; });
const stick = () => settings.controls === 'stick';
// Assisted mobile play uses the same gesture grammar across the whole court.
// Manual footwork retains the existing left-hand stick.
const assistedSwipe = () => mobile && stick() && !!S.lvl?.auto;
const returnAssist = () => false;   // owner: on the return you move yourself (it used to walk you into position automatically)
const pro = () => settings.controls === 'pro';
// Console controls: left thumb = run + aim, right = DRIVE / LOB / DROP / SMASH. Hold to build power, release as the ring closes.
const PRO = { id: null, shot: null, t0: 0, btn: null };
const proCharge = () => PRO.id === null ? 0 : clamp((performance.now() - PRO.t0) / 650, 0, 1);
function proRelease(auto) {
  if (PRO.id === null) return; const charge = proCharge();
  input.aim = { kind: 'pro', shot: PRO.shot, x: clamp(input.mx + ((input.keys.has('arrowright') || input.keys.has('d')) ? 1 : 0) - ((input.keys.has('arrowleft') || input.keys.has('a')) ? 1 : 0), -1, 1),
    power: PRO.shot === 'smash' ? .55 + charge * .45 : charge };
  if (PRO.btn) PRO.btn.classList.remove('hot'); PRO.id = null; PRO.btn = null; $('pwr').classList.remove('on');
  swingStart(); if (auto) { input.quality = 'late'; }
}
let padMode = '';
function padState() {
  const m = !['serveWait', 'humanServe', 'aiServe'].includes(S.phase) ? 'play' : S.server === 'Player' ? 'me' : 'them';
  if (m === padMode) return; padMode = m; document.body.classList.toggle('srv-me', m === 'me'); document.body.classList.toggle('srv-them', m === 'them');
  $('pbDrive').textContent = m === 'me' ? 'SERVE' : 'DRIVE';
}
function meters() {
  if (S.aimShow > 0) { S.aimShow -= 1 / 60; reticle.visible = S.aimShow > 0; if (S.serveAim) reticle.position.set(S.serveAim.x, .012, S.serveAim.z); }
  if (S.energy === undefined) return; $('supFill').style.width = (S.energy * 100) + '%'; $('stamFill').style.width = (S.stamina * 100) + '%';
  $('stamFill').classList.toggle('low', S.stamina < .3);
  const ready = S.energy >= 1 && S.stamina >= .3 && S.mode === 'match'; $('meters').classList.toggle('ready', ready);
  const show = ready && S.phase === 'rally'; if ($('pbSuper').hidden === show) $('pbSuper').hidden = !show;
  if (S.superT > 0) S.superT -= 1 / 60; const sup = S.superT > 0; ballMesh.material.emissive.setHex(sup ? 0xff5a1f : 0x5a6b00);
}
function proTick() { padState(); meters(); if (!pro() && PRO.id === null) return;
  if (PRO.id === null) return; const c = proCharge(); $('pwrFill').style.width = (c * 100) + '%';
  if (S.phase === 'rally' && S.hc && S.hc.ttc <= LEAD - .1 && legal('P')) proRelease(true);      // held too long: you still hit, but late
}
for (const b of document.querySelectorAll('.pb')) {
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); if (!inMatch()) return; if (PRO.id !== null && performance.now() - PRO.t0 < 2500) return;
    if (['serveWait', 'humanServe', 'aiServe'].includes(S.phase) && (S.server !== 'Player' || b.dataset.shot !== 'drive')) return;   // a fresh press during your serve is always accepted
    if (PRO.btn) PRO.btn.classList.remove('hot');
    try { b.setPointerCapture(e.pointerId); } catch (_) {}
    Object.assign(PRO, { id: e.pointerId, shot: b.dataset.shot, t0: performance.now(), btn: b }); b.classList.add('hot'); $('pwr').classList.add('on'); $('pwrFill').style.width = '0%'; });
  const up = e => { if (e.pointerId === PRO.id) proRelease(false); };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
}
// Stick-style gestures, one thumb anywhere:
//   flick  = hit towards where you flick (angle = direction, length/speed = power; long fast flick on a high ball = smash)
//   short soft flick = touch shot (drop at the net, chiquita from the back) · flick down = lob · tap = safe drive (bandeja on a high ball)
//   press and hold, then drag = move your player yourself (auto-run takes over again when you let go)
const GS = { id: null, t0: 0, x0: 0, y0: 0, mode: null, ax: 0, ay: 0 };
function aimFromFlick(dx, dy, ms) {
  const k = 390 / clamp(Math.min(innerWidth, innerHeight), 320, 900); dx *= k; dy *= k;   // normalise to a 390px-wide phone
  const len = Math.hypot(dx, dy), speed = len / Math.max(ms, 16);
  if (dy > 22 && dy > Math.abs(dx) * .6) return len < 70 && speed < .75 ? { x: clamp(dx / 100, -1, 1), power: .3, kind: 'flick', touch: true }   // thumb pulled down a little, gently: drop shot
    : { x: clamp(dx / 100, -1, 1), power: 0, kind: 'lob' };                                                                           // pulled down further or faster: lob
  const ang = Math.atan2(dx, Math.max(-dy, 1));                     // 0 = straight at the opponents
  // Tuned for thumbs on a phone: an ordinary flick (2-3 cm) is a firm shot, a long or quick one is full power. A drop
  // shot / chiquita needs a deliberate tiny, slow flick, so a normal volley is never played as a drop.
  const a = { x: clamp(ang / .75, -1, 1), power: clamp((len - 30) / 150 + (speed - .6) * .3, .3, 1), kind: 'flick', touch: len < 38 && speed < .35 };
  if (S.energy >= 1 && (S.stamina ?? 1) >= .3 && a.power > .85 && !a.touch) return { kind: 'pro', shot: 'super', x: a.x, power: a.power };   // full SUPER bar: a hard swipe fires the super shot
  return a;
}
// swipe trail so you can see your stroke
const fx = { pts: [], drawn: false };
function fxAdd(x, y) { if (assistedSwipe()) return; fx.pts.push([x, y, performance.now()]); if (fx.pts.length > 40) fx.pts.shift(); }
function fxDraw() {
  const c = $('swipeFx'); if (!c) return;
  if (assistedSwipe()) { fx.pts.length = 0; if (fx.drawn) c.getContext('2d').clearRect(0, 0, c.width, c.height); fx.drawn = false; return; }
  if (!fx.pts.length && !fx.drawn) return;
  const now = performance.now(); fx.pts = fx.pts.filter(p => now - p[2] < 320);
  const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr));
  if (c.width !== w) c.width = w; if (c.height !== h) c.height = h;
  const g = c.getContext('2d'); g.setTransform(w / Math.max(1, innerWidth), 0, 0, h / Math.max(1, innerHeight), 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); fx.drawn = fx.pts.length >= 2; if (!fx.drawn) return;
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 1; i < fx.pts.length; i++) { const a = fx.pts[i - 1], b = fx.pts[i], age = (now - b[2]) / 320;
    g.strokeStyle = `rgba(216,242,58,${(1 - age) * .85})`; g.lineWidth = 3 + 9 * (1 - age) * (i / fx.pts.length); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
}
const MANUAL_DRAG = 12;
const JOY_R = 34;   // full speed at 34 px of thumb travel, left or right
function stickVec(dx, dy, m) { const d = Math.hypot(dx, dy); if (d < 1) return [0, 0, 0, 0];
  const n = Math.min(1, d / m), k = n < .1 ? 0 : Math.pow((n - .1) / .9, .55);          // 10% dead zone, then fast response
  return [dx / d * k, dy / d * k, dx / d * Math.min(d, m), dy / d * Math.min(d, m)]; }
// Owner (S22, 21 Dec): "if I move my finger left he only catches up afterwards". A stick fixed where you first touched
// makes every change of direction cost the whole way back across the centre (up to 2 x 34 px of thumb travel before he
// runs the other way). The stick centre now trails your thumb (never more than one radius behind), and when your thumb
// comes back 6 px towards it, the centre jumps so the new direction starts at once. Same stick size and dead zone.
function stickNew(x, y) { return { ox: x, oy: y, px: x, py: y, pd: 0 }; }
function followStick(st, x, y, R = JOY_R) {
  let dx = x - st.ox, dy = y - st.oy, d = Math.hypot(dx, dy);
  if (d > R) { st.ox = x - dx / d * R; st.oy = y - dy / d * R; d = R; }                       // centre trails the thumb
  if (d >= st.pd) { st.pd = d; st.px = x; st.py = y; }
  else if (st.pd - d > 6 && st.pd > R * .3) {                                                   // thumb turned back: new direction now
    const ux = x - st.px, uy = y - st.py, u = Math.hypot(ux, uy) || 1;
    st.ox = x - ux / u * R * .35; st.oy = y - uy / u * R * .35; st.pd = R * .35; st.px = x; st.py = y; }
  return stickVec(x - st.ox, y - st.oy, R); }
function steerTo(x, y) { if (!GS.st) GS.st = stickNew(GS.ax, GS.ay); const [mx, mz, kx, ky] = followStick(GS.st, x, y);   // same stick size on both sides of the screen
  input.mx = mx; input.mz = mz; input.steer = true; $('joyKnob').style.transform = `translate(${kx}px,${ky}px)`; }
function startSteer(x, y) { GS.mode = 'move'; GS.ax = x; GS.ay = y; GS.st = stickNew(x, y); if (assistedSwipe()) return; const j = $('joy'); j.classList.add('active'); j.style.left = (x - 60) + 'px'; j.style.top = (y - 60) + 'px'; j.style.bottom = 'auto'; }
function stopSteer() { input.steer = false; input.mx = input.mz = 0; const j = $('joy'); j.classList.remove('active'); j.style.left = j.style.top = j.style.bottom = ''; $('joyKnob').style.transform = ''; }
function stickTick() {             // touch and hold on the right, then drag = run (same as the left thumb)
  if (stick() && !assistedSwipe() && GS.id !== null && GS.mode === null && S.phase === 'rally' && performance.now() - GS.t0 > 380 && (GS.lastD || 0) < 12) { startSteer(GS.x0, GS.y0); GS.auto = true; GS.moved = false; } }
// Serve input: any touch that starts after the serve prompt appears is accepted at once (no silent
// 400 ms rejection). A finger still down from the previous point (touch began before the prompt)
// is ignored, so a late rally tap can never fire the serve.
const myServeReady = t0 => S.phase === 'serveWait' && S.server === 'Player' && (t0 != null ? t0 >= (S.serveStart || 0) - 50 : performance.now() - (S.serveStart || 0) > 150);
const preServePhase = () => (S.phase === 'serveWait' || S.phase === 'aiServe') && S.mode === 'match';
// Direct court targeting uses the actual rendered camera, not arbitrary screen offsets.
const SERVE_RAY = new THREE.Raycaster(), SERVE_NDC = new THREE.Vector2(), SERVE_PLANE = new THREE.Plane(new THREE.Vector3(0,1,0),0), SERVE_HIT = new THREE.Vector3();
const DIRECT_SERVE = { id:null, epoch:0, x:0, z:0, preset:null, accepted:false };
function serveCourtAt(e) {
  const rect=stageEl.getBoundingClientRect();
  if(!rect.width||!rect.height)return null;
  SERVE_NDC.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
  camera.updateMatrixWorld(true); SERVE_RAY.setFromCamera(SERVE_NDC,camera);
  const hit=SERVE_RAY.ray.intersectPlane(SERVE_PLANE,SERVE_HIT);
  return hit&&Number.isFinite(hit.x)&&Number.isFinite(hit.z)?hit:null;
}
function serveTargetLegal(hit) {
  // Include the painted service lines. Keep the intended bounce just inside
  // the line, allowing the existing execution error to produce real faults.
  return hit && hit.z<=.025 && hit.z>=-SVC_Z-.025 &&
    hit.x*S.serveX<=.025 && Math.abs(hit.x)<=COURT_X+.025;
}
function showServeAim() {
  reticle.position.set(S.serveAim.x,.012,S.serveAim.z); reticle.visible=true;
}
function aimServeAt(hit) {
  S.servePreset=null; S.serveAim.x=clampServeX(hit.x);
  S.serveAim.z=clamp(hit.z,-SVC_Z+.12,-.9); showServeAim();
}
function serveHelp(second=false) {
  const action=mobile&&assistedSwipe()?'Swipe up to serve · left thumb moves you':mobile?'Tap the highlighted box to serve · drag anywhere to move':'Drag your half or WASD to move · click target to serve';
  return (second?'Second serve · ':'')+action;
}
function resetDirectServe(restore=false) {
  if(DIRECT_SERVE.id===null)return;
  const id=DIRECT_SERVE.id, walking=DIRECT_SERVE.walking;DIRECT_SERVE.id=null;DIRECT_SERVE.walking=false;
  if(walking){stopSteer();const p=players.Player;p.target=[p.x,p.z];p.vx=p.vz=0;}
  if(restore && S.phase==='serveWait' && S.server==='Player' && DIRECT_SERVE.epoch===S.serveStart){
    S.serveAim.x=DIRECT_SERVE.x;S.serveAim.z=DIRECT_SERVE.z;S.servePreset=DIRECT_SERVE.preset;showServeAim();
  }
  try{if(stageEl.hasPointerCapture(id))stageEl.releasePointerCapture(id);}catch(_){}
}
function beginDirectServe(e) {
  if(DIRECT_SERVE.id!==null)return true; // do not accept extra fingers
  if(assistedSwipe())return false;       // swipe play (Stick Tennis style): no target box, you swipe the serve
  if(S.paused || !myServeReady(e.timeStamp||performance.now()) || S.pendingServe || (e.button!=null&&e.button!==0))return false;
  if(GS.id!==null || input.joyId!==null || input.swId!==null || PRO.id!==null)return false;
  const hit=serveCourtAt(e), touch=e.pointerType==='touch'||e.pointerType==='pen';
  const targetSide=hit && hit.z<=.025 && hit.z>=-COURT_Z && Math.abs(hit.x)<=COURT_X+.025;
  // Every touch owns one pre-serve gesture; a desktop drag outside the receiving
  // half also moves the server. A mouse drag in that half still aims the serve.
  Object.assign(DIRECT_SERVE,{id:e.pointerId,epoch:S.serveStart,x:S.serveAim.x,z:S.serveAim.z,preset:S.servePreset,accepted:serveTargetLegal(hit),sx:e.clientX,sy:e.clientY,st:e.timeStamp||performance.now(),touch,walkOnly:!targetSide,walking:false,maxD:0,fo:null});
  try{stageEl.setPointerCapture(e.pointerId);}catch(_){}
  if(!touch&&targetSide&&DIRECT_SERVE.accepted){aimServeAt(hit);prompt('Release to serve');}
  else if(!touch&&targetSide)prompt('Aim inside the highlighted service box');
  if(e.preventDefault)e.preventDefault();return true;
}
function updateDirectServe(e) {
  if(e.pointerId!==DIRECT_SERVE.id)return false;
  if(S.paused || S.phase!=='serveWait'||S.server!=='Player'||S.serveStart!==DIRECT_SERVE.epoch){resetDirectServe(false);return true;}
  const dx=e.clientX-DIRECT_SERVE.sx,dy=e.clientY-DIRECT_SERVE.sy,d=Math.hypot(dx,dy);
  DIRECT_SERVE.maxD=Math.max(DIRECT_SERVE.maxD,d);
  if(DIRECT_SERVE.touch || DIRECT_SERVE.walkOnly){
    if(!DIRECT_SERVE.walking && d>=MANUAL_DRAG){
      DIRECT_SERVE.walking=true;
      prompt(serveHelp(!!S.faults));
    }
    if(DIRECT_SERVE.walking){
      if(!DIRECT_SERVE.fo)DIRECT_SERVE.fo=stickNew(DIRECT_SERVE.sx,DIRECT_SERVE.sy);
      const [mx,mz]=followStick(DIRECT_SERVE.fo,e.clientX,e.clientY);
      input.mx=mx;input.mz=mz;input.steer=true;
    }
    return true;
  }
  const hit=serveCourtAt(e);
  const valid=!!serveTargetLegal(hit);
  if(valid)aimServeAt(hit);
  if(valid!==DIRECT_SERVE.accepted)prompt(valid?'Release to serve':'Aim inside the highlighted service box');
  DIRECT_SERVE.accepted=valid;
  return true;
}
function endDirectServe(e) {
  if(e.pointerId!==DIRECT_SERVE.id)return false;
  const distance=Math.hypot(e.clientX-DIRECT_SERVE.sx,e.clientY-DIRECT_SERVE.sy);
  if(DIRECT_SERVE.walking || ((DIRECT_SERVE.touch||DIRECT_SERVE.walkOnly) && Math.max(DIRECT_SERVE.maxD,distance)>=MANUAL_DRAG) || (DIRECT_SERVE.walkOnly&&!DIRECT_SERVE.touch)){
    resetDirectServe(true);if(S.phase==='serveWait'&&S.server==='Player')prompt(serveHelp(!!S.faults));return true;
  }
  const hit=e.type==='pointerup'&&serveCourtAt(e);
  const valid=e.type==='pointerup' && !S.paused && S.phase==='serveWait' && S.server==='Player' && S.serveStart===DIRECT_SERVE.epoch && serveTargetLegal(hit);
  if(!valid){resetDirectServe(true);if(S.phase==='serveWait'&&S.server==='Player')prompt(serveHelp(!!S.faults));return true;}
  aimServeAt(hit);resetDirectServe(false);
  // Preserve the honest underarm bounce, swing and serve-scatter model.
  // A release selects landing location; the automatic bounce handles timing.
  S.toss=null;S.pendingServe='auto';input.tap=true;input.aim={x:0,power:.45,kind:'auto'};
  prompt('Serving…');return true;
}
function walkTo(dx, dy) {                   // drag before the serve: walk to a new spot (server stays behind the service line, in his half)
  const P = players.Player, srv = S.server === 'Player', sx = S.serveX;
  let x = GS.px + dx / 40, z = GS.pz + dy / 55;
  if (srv) { x = sx > 0 ? clamp(x, .4, COURT_X - .4) : clamp(x, -COURT_X + .4, -.4); z = clamp(z, 7.2, COURT_Z - .4); }
  else { x = clamp(x, -COURT_X + .4, COURT_X - .4); z = clamp(z, S.server === 'Partner' ? 1.2 : 5, COURT_Z - .4); }
  P.target = [x, z]; }
function servePositionReady(p) { return Math.abs(p.x)<=COURT_X-BODY_RADIUS && p.x*S.serveX>=.25 && Math.abs(p.z)>=7.0; }
function startToss() { if (!servePositionReady(players.Player)) { S.pendingServe='manual'; prompt('Moving to service position…'); return; } S.pendingServe=null; S.toss = { t: 0 }; players.Player.swing = 0; prompt(assistedSwipe() ? 'Swipe up to serve' : 'Swipe up after the bounce, or aim in the highlighted box'); }
function simpleServe(dx, dy, ms) {          // swipe during the toss: sideways aims inside the box, speed adds pace, top of the toss = best
  const sx = S.serveX, a = S.serveAim, speed = Math.hypot(dx, dy) / Math.max(ms, 16), t = S.toss ? S.toss.t - .43 : .38;
  if (!S.servePreset) { const normal = 390 / clamp(Math.min(innerWidth, innerHeight),320,500); a.x = clampServeX(-sx * 2.5 + clamp(dx * normal / 90,-1,1) * 2.45); } reticle.position.set(a.x, .012, a.z);
  const top = t > .22 && t < .58; if (top) shotTag('', 'P', 'perfect');
  input.aim = { x: 0, power: clamp((speed - .4) * .8, 0, 1) * (top ? 1 : .6), kind: 'auto' }; input.swId = null; S.aimShow = 1.1;
  S.tossY = ball.y; S.toss = null; S.phase = 'humanServe'; S.wait = .02; }      // simple mode: the player runs by himself, you only swipe
function aimFromSwipe(dx, dy) { input.aim = { x: clamp(dx / 90, -1, 1), power: clamp(-dy / 110, 0, 1), kind: dy > 55 ? 'lob' : 'auto' }; }
function keyAim(kind) { const k = input.keys;
  return { x: (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0), power: k.has('arrowup') || k.has('w') ? 1 : 0, kind }; }
const dialogOpen = () => !$('feedback').hidden || !$('retireAsk').hidden;
addEventListener('keydown', e => {
  if (!inMatch()) return;
  if (dialogOpen() || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test((e.target && e.target.tagName) || '')) return;   // typing feedback never steers or unpauses
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  input.keys.add(e.key.toLowerCase());
  const proKey = { j: 'drive', k: 'lob', l: 'drop', i: 'smash', u: 'super' }[e.key.toLowerCase()];
  if (proKey === 'super' && !(S.energy >= 1 && S.stamina >= .3)) return;
  if (pro() && proKey && !e.repeat && PRO.id === null) { Object.assign(PRO, { id: 'key:' + e.key.toLowerCase(), shot: proKey, t0: performance.now(), btn: null }); $('pwr').classList.add('on'); }
  if (e.key === ' ' && !e.repeat) { if(DIRECT_SERVE.id!==null||S.pendingServe==='auto')return; const k = input.keys;
    if (stick()) { const sx = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0);
      input.aim = k.has('shift') ? { x: sx, power: 0, kind: 'lob' } : k.has('z') ? { x: sx, power: 0, kind: 'flick', touch: true } : { x: sx * .9, power: k.has('arrowup') || k.has('w') ? 1 : .45, kind: sx || k.has('arrowup') || k.has('w') ? 'flick' : 'tap' }; }
    else input.aim = keyAim(k.has('shift') ? 'lob' : 'auto');
    swingStart(); }
  if (e.key.toLowerCase()==='f' && !e.repeat) setServeFormation(settings.formation==='australian'?'standard':'australian');
  if (['1','2','3'].includes(e.key) && !e.repeat) pickServeTarget({1:'t',2:'body',3:'wide'}[e.key]);
  if (e.key.toLowerCase()==='g' && !e.repeat) { e.preventDefault(); requestContra(); }
  if ((e.key === 'z' || e.key === 'Z') && !e.repeat) { input.aim = keyAim('drop'); swingStart(); }
  if (e.key.toLowerCase() === 'p' || e.key === 'Escape') togglePause();
});
addEventListener('keyup', e => { if (PRO.id === 'key:' + e.key.toLowerCase()) proRelease(false); input.keys.delete(e.key.toLowerCase()); if (e.key === ' ') $('swing').classList.remove('hot'); });
// Recover from browser interruptions and pointer-ID reuse. Touch normally has
// implicit capture, but explicitly capture owned stage gestures so a drag that
// crosses HUD elements or a browser edge cannot strand an old gesture ID.
function cancelStageGestures() {
  resetDirectServe(true);
  const ids=[GS.id,input.joyId,input.swId];
  GS.id=null; GS.mode=null; GS.auto=false; GS.moved=false;
  input.joyId=input.swId=null; stopSteer();
  $('swing').classList.remove('hot');
  for(const id of ids) if(id!==null) try { if(stageEl.hasPointerCapture(id)) stageEl.releasePointerCapture(id); } catch(_) {}
}
addEventListener('blur', () => {input.keys.clear();cancelStageGestures();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelStageGestures();});

stageEl.addEventListener('pointerdown', e => {
  audio(); if (!inMatch() || S.paused) return;
  // A new primary touch means there is no previous active touch. Recover even
  // if Android/WebView discarded its terminal event or reused the pointer ID.
  if(e.pointerType==='touch' && e.isPrimary && (GS.id!==null || input.joyId!==null || input.swId!==null || DIRECT_SERVE.id!==null)) cancelStageGestures();
  if (beginDirectServe(e)) return;
  if (S.phase==='serveWait' && S.server==='Player' && S.pendingServe) return;
  if (stick()) {
    if (e.clientX < innerWidth * .45 && input.joyId === null && (S.phase === 'rally' || (preServePhase() && S.server !== 'Player'))) {      // left thumb: run; own serve uses the whole court for tap/drag/swipe
      input.joyId = e.pointerId; input.joy0 = [e.clientX, e.clientY]; input.joySt = null; input.joyT0 = e.timeStamp || performance.now(); input.joyMax = 0; input.steer = true;
      const j = $('joy'); j.classList.add('active'); j.style.left = (e.clientX - 60) + 'px'; j.style.top = (e.clientY - 60) + 'px'; j.style.bottom = 'auto'; return; }
    if (GS.id !== null) return;
    Object.assign(GS, { id: e.pointerId, t0: e.timeStamp || performance.now(), x0: e.clientX, y0: e.clientY, mode: null, lastD: 0, maxD: 0, px: players.Player.x, pz: players.Player.z });   // touch time, not processing time
    fx.pts.length = 0; if (e.pointerType !== 'touch' || assistedSwipe() || S.phase !== 'rally') fxAdd(e.clientX, e.clientY);
    return; }
  if (pro()) { if (input.joyId !== null) return; input.joyId = e.pointerId; input.joy0 = [e.clientX, e.clientY]; input.joySt = null; input.steer = true;
    const j = $('joy'); j.classList.add('active'); j.style.left = (e.clientX - 60) + 'px'; j.style.top = (e.clientY - 60) + 'px'; j.style.bottom = 'auto'; return; }
  const left = !stick() && e.clientX < innerWidth * .45;    // stick mode: the whole screen is the swing area
  if (left && input.joyId === null) { input.joyId = e.pointerId; input.joy0 = [e.clientX, e.clientY]; input.joySt = null;
    const j = $('joy'); j.style.left = (e.clientX - 60) + 'px'; j.style.top = (e.clientY - 60) + 'px'; j.style.bottom = 'auto'; }
  else if (!left && input.swId === null) { input.swId = e.pointerId; input.sw0 = [e.clientX, e.clientY]; input.aim = { x: 0, power: 0, kind: 'auto' };
    input.aim0 = S.serveAim ? { ...S.serveAim } : null; swingStart(); }
});
// The previous handler assigns ownership. Do not capture unrelated HUD touches.
stageEl.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch' && (e.pointerId===GS.id || e.pointerId===input.joyId || e.pointerId===input.swId || e.pointerId===DIRECT_SERVE.id))
    try { stageEl.setPointerCapture(e.pointerId); } catch(_) {}
});
stageEl.addEventListener('pointermove', e => {
  if(updateDirectServe(e)) return;
  if (stick() && e.pointerId === input.joyId) { input.joyMax = Math.max(input.joyMax || 0, Math.hypot(e.clientX - input.joy0[0], e.clientY - input.joy0[1])); const quickTap = e.pointerType === 'touch' && S.phase === 'rally' && input.joyMax < MANUAL_DRAG; if (!input.joySt) input.joySt = stickNew(input.joy0[0], input.joy0[1]); const [mx, mz, kx, ky] = quickTap ? [0,0,0,0] : followStick(input.joySt, e.clientX, e.clientY);
    input.mx = mx; input.mz = mz; input.steer = true; $('joyKnob').style.transform = `translate(${kx}px,${ky}px)`; return; }
  if (stick()) { if (e.pointerId !== GS.id) return;
    const dx = e.clientX - GS.x0, dy = e.clientY - GS.y0, ms = (e.timeStamp || performance.now()) - GS.t0; GS.lastD = Math.hypot(dx, dy); GS.maxD = Math.max(GS.maxD || 0, GS.lastD); if (e.pointerType !== 'touch' || assistedSwipe() || S.phase !== 'rally') fxAdd(e.clientX, e.clientY);
    if (!assistedSwipe() && preServePhase() && !S.toss && (GS.mode === 'walk' || (GS.mode === null && GS.lastD > 10))) { GS.mode = 'walk'; walkTo(dx, dy); return; }
    // Manual phone footwork starts after 12 px, the same as the tap tolerance, so a short drag on the right moves you as
    // readily as one on the left (it used to need 28 px and could be read as a tap). Serving and assisted swipes keep 28 px.
    const manualRun = e.pointerType === 'touch' && !assistedSwipe() && S.phase === 'rally' && !(myServeReady(GS.t0) && S.toss);
    if (GS.mode === null && (manualRun ? GS.lastD >= MANUAL_DRAG : GS.lastD > 28)) {
      if (myServeReady(GS.t0) && S.toss) { GS.mode = 'serve'; } // finish the gesture on release, including its final direction
      else if (S.phase === 'rally' && ms < 280 && (e.pointerType !== 'touch' || assistedSwipe())) { GS.mode = 'flick'; input.aim = aimFromFlick(dx, dy, ms); swingStart(); }     // desktop/assisted swipe = shot; manual phone drag is always footwork
      else if (S.phase === 'rally') { startSteer(GS.x0, GS.y0); GS.auto = false; GS.moved = true; steerTo(e.clientX, e.clientY); } }                            // manual touch drag = run, regardless of event timing
    else if (GS.mode === 'move' && GS.auto && !GS.moved && ms < 280 && GS.lastD > 28 && S.phase === 'rally' && (e.pointerType !== 'touch' || assistedSwipe())) {   // a slow frame started 'run' before the flick arrived: it was a shot
      stopSteer(); GS.mode = 'flick'; input.aim = aimFromFlick(dx, dy, ms); swingStart(); }
    else if (GS.mode === 'move') { GS.moved = true; steerTo(e.clientX, e.clientY); }
    else if (GS.mode === 'flick' && input.swingT > 0) input.aim = aimFromFlick(dx, dy, Math.min(ms, 450));        // keep refining until the ball is struck
    return; }
  if (e.pointerId === input.joyId) { if (!input.joySt) input.joySt = stickNew(input.joy0[0], input.joy0[1]); const [mx, mz, kx, ky] = followStick(input.joySt, e.clientX, e.clientY, 46);
    input.mx = mx; input.mz = mz; if (pro()) input.steer = true; $('joyKnob').style.transform = `translate(${kx}px,${ky}px)`; }
  if (e.pointerId === input.swId) { const dx = e.clientX - input.sw0[0], dy = e.clientY - input.sw0[1];
    if (stick() && S.phase === 'humanServe' && input.aim0) {          // drag the serve target, release to serve
      const sx = S.serveX, a = S.serveAim; S.servePreset = null; a.x = clampServeX(input.aim0.x + dx / 55); a.z = clamp(input.aim0.z + dy / 55, -SVC_Z + .12, -.9);
      reticle.position.set(a.x, .012, a.z); input.aim = { x: 0, power: 0, kind: 'auto' }; }
    else (stick() ? aimFromSwipeStick : aimFromSwipe)(dx, dy); }
});
let dragCancels = 0;
function endPointer(e) {
  if(endDirectServe(e)) return;
  if (e.type === 'pointercancel' && (e.pointerId === input.joyId || (e.pointerId === GS.id && GS.mode === 'move')) && ++dragCancels === 2)
    call('Your phone interrupted the drag', EMBEDDED ? 'Tip: play at lowveldpadel.co.za/play in Chrome for full control' : 'Tip: tap full screen (top right) and try again', 4);
  if (stick() && e.pointerId === GS.id) {
    if (GS.mode === 'move' && GS.auto && !GS.moved && (GS.lastD || 0) < 12 && (e.timeStamp || performance.now()) - GS.t0 < 380) { stopSteer(); GS.mode = null; }   // a tap held through a slow frame is still a tap
    if (assistedSwipe() && e.type === 'pointerup' && GS.mode === null && myServeReady(GS.t0) && !S.toss) { const dx = e.clientX - GS.x0, dy = e.clientY - GS.y0;   // one swipe: toss and serve (any swipe speed)
      if (Math.hypot(dx, dy) > 28) { startToss(); if (S.toss) S.toss.queued = [dx, dy, clamp((e.timeStamp || performance.now()) - GS.t0, 60, 600)]; GS.id = null; GS.mode = null; return; } }
    if (e.type !== 'pointercancel' && GS.mode === null && (e.timeStamp || performance.now()) - GS.t0 < 450) {
      const dx = e.clientX - GS.x0, dy = e.clientY - GS.y0, ms = (e.timeStamp || performance.now()) - GS.t0, dist = Math.hypot(dx, dy);
      if (assistedSwipe() && S.phase === 'rally' && dist > 28 && ms < 280) { input.aim = aimFromFlick(dx, dy, ms); swingStart(); }
      else if (e.pointerType === 'touch' && !assistedSwipe() && S.phase === 'rally' ? Math.max(dist, GS.maxD || 0) < MANUAL_DRAG : (dist < 12 || (!assistedSwipe() && S.phase === 'rally'))) { if (myServeReady(GS.t0) && !S.toss) startToss(); else if (S.phase === 'rally') { input.aim = { x: 0, power: 0, kind: 'tap' }; swingStart(); } }
    }
    if (e.type === 'pointerup' && (GS.mode === 'serve' || (GS.mode === null && Math.hypot(e.clientX-GS.x0,e.clientY-GS.y0)>28)) && myServeReady(GS.t0) && S.toss) {
      const dx=e.clientX-GS.x0, dy=e.clientY-GS.y0, ms=(e.timeStamp||performance.now())-GS.t0;
      if (S.toss.t > .45) simpleServe(dx,dy,ms); else S.toss.queued=[dx,dy,ms];
    }
    if (GS.mode === 'move') stopSteer();
    GS.id = null; GS.mode = null; $('swing').classList.remove('hot');
    if (e.pointerId !== input.swId) return; }
  if (stick() && assistedSwipe() && e.pointerId === input.joyId && e.type === 'pointerup' && S.phase === 'rally') {   /* swipe play: a quick flick with the left thumb is still a shot (hold and drag = run) */
    const fdx = e.clientX - input.joy0[0], fdy = e.clientY - input.joy0[1], fms = (e.timeStamp || performance.now()) - (input.joyT0 || 0);
    if (Math.hypot(fdx, fdy) > 28 && fms < 280) { input.aim = aimFromFlick(fdx, fdy, fms); swingStart(); } }
  if (stick() && e.pointerId === input.joyId && e.type === 'pointerup' && Math.max(input.joyMax || 0, Math.hypot(e.clientX-input.joy0[0], e.clientY-input.joy0[1])) < MANUAL_DRAG && (e.timeStamp || performance.now()) - (input.joyT0 || 0) < 380 && S.phase === 'rally') {   // a quick tap on the left also hits: one-thumb play
    input.aim = { x: 0, power: 0, kind: 'tap' }; swingStart(); }
  if (e.pointerId === input.joyId) { input.joyId = null; input.mx = input.mz = 0; input.steer = false; $('joy').classList.remove('active'); $('joyKnob').style.transform = ''; const j = $('joy'); j.style.left = ''; j.style.top = ''; j.style.bottom = ''; }
  if (e.pointerId === input.swId) { input.swId = null; input.swingT = Math.max(input.swingT, .18); $('swing').classList.remove('hot'); }
}
// keep the host app / browser from grabbing drags (scroll, pull-to-refresh, swipe-to-close): otherwise a held drag gets cancelled and the player stops
for (const t of ['touchstart', 'touchmove']) {
  stageEl.addEventListener(t, e => { if (inMatch() && e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener(t, e => { if (inMatch() && e.target.closest && !e.target.closest('button, input, select, textarea, a, .overlay') && e.cancelable) e.preventDefault(); }, { passive: false }); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#hud button'); if (b && e.detail > 0) b.blur(); }, true);   // mouse clicks don't leave focus on HUD buttons
document.documentElement.style.overscrollBehavior = 'none'; document.body.style.overscrollBehavior = 'none';
stageEl.addEventListener('pointerup', endPointer); stageEl.addEventListener('pointercancel', endPointer);
stageEl.addEventListener('lostpointercapture',e=>{
  // Direct-serve drag may release and immediately recapture this same pointer.
  try { if(stageEl.hasPointerCapture(e.pointerId)) return; } catch(_) {}
  if(e.pointerId===DIRECT_SERVE.id)resetDirectServe(true);
  if(e.pointerId===input.joyId || e.pointerId===input.swId || e.pointerId===GS.id)
    endPointer({type:'pointercancel',pointerId:e.pointerId,timeStamp:e.timeStamp});
});
// Terminal event fallback when capture fails or the browser changes hit target.
for(const t of ['pointerup','pointercancel']) addEventListener(t,e=>{
  if(e.pointerId===input.joyId || e.pointerId===input.swId || e.pointerId===GS.id || e.pointerId===DIRECT_SERVE.id)endPointer(e);
});
addEventListener('contextmenu', e => e.preventDefault());
// Swipe play shot bar: tap DRIVE / LOB / DROP / POWER (SMASH on a high ball) and the shot is played when the ball
// arrives; the game has already run you there. Swiping still works and also aims.
document.querySelectorAll('#shotBar .sb').forEach(b => {
  // Tap = the game picks the open side. Press and slide left or right before letting go = aim down that side
  // (down the line or cross-court). The aim is read when the ball is struck, so sliding until contact counts.
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); try { b.setPointerCapture(e.pointerId); } catch (_) {}
    b._x0 = e.clientX; b._pid = e.pointerId; playShotBtn(b.dataset.shot, b); b.classList.add('hot'); });
  b.addEventListener('pointermove', e => { if (b._pid !== e.pointerId || b._x0 == null) return; e.stopPropagation();
    const dx = e.clientX - b._x0, ax = clamp(dx / 45, -1, 1); b.style.transform = 'translateX(' + clamp(dx, -28, 28) + 'px)';
    if (input.aim && input.aim.kind === 'pro' && Math.abs(dx) > 12) input.aim.x = ax; });
  for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, e => { e.stopPropagation(); b._x0 = null; b._pid = null; b.style.transform = ''; b.classList.remove('hot'); });
});
// Same shots on laptop and phone: click the buttons or press J (drop) K (lob) L (drive) I (power / smash);
// A/D or the arrows held while pressing aim left or right.
function playShotBtn(shot, b) { if (S.phase !== 'rally') return; const k = input.keys, sx = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0);
  input.aim = { kind: 'pro', shot, x: sx * .9, power: shot === 'smash' ? .9 : .55 }; swingStart(); if (b && b._pid == null) { b.classList.add('hot'); setTimeout(() => b.classList.remove('hot'), 160); } }
addEventListener('keydown', e => { const shot = { j: 'drop', k: 'lob', l: 'drive', i: 'smash' }[e.key.toLowerCase()]; if (!shot || e.repeat || !inMatch() || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
  playShotBtn(shot, document.querySelector('#shotBar .sb[data-shot="' + shot + '"]')); });
const SHOT_BTN = { drive: 'drive', power: 'smash', superdrive: 'smash', lob: 'lob', drop: 'drop', chiquita: 'drop', smash: 'smash', supersmash: 'smash', kick: 'smash', bandeja: 'smash', vibora: 'smash' };
function markPlayed(kind) { const k = SHOT_BTN[kind]; document.querySelectorAll('#shotBar .sb').forEach(b => b.classList.toggle('played', b.dataset.shot === k)); clearTimeout(markPlayed.t); markPlayed.t = setTimeout(() => document.querySelectorAll('#shotBar .sb.played').forEach(b => b.classList.remove('played')), 900); }
let swipeplayWas = null, powerLabel = '';
function shotBarTick() { const on = inMatch(); /* same shot buttons on phone and laptop */ if (on !== swipeplayWas) { document.body.classList.toggle('swipeplay', on); swipeplayWas = on; }
  if (!on) return; document.body.classList.toggle('rallying', S.phase === 'rally');
  const lbl = S.hc && S.hc.type === 'over' ? 'SMASH' : 'POWER'; if (lbl !== powerLabel) { $('sbPower').textContent = lbl; powerLabel = lbl; } }
for (const [id, kind] of [['btnLob', 'lob'], ['btnDrop', 'drop']]) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); input.aim = { x: 0, power: 0, kind }; swingStart(); b.classList.add('hot'); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { b.classList.remove('hot'); $('swing').classList.remove('hot'); });
}

// ------------------------------------------------------------------ point flow
// Doubles formations of the serving team. Each player has a preferred side (home[0]: drive or revés) and a slot,
// the side they cover this point. Normal: server wide on the service side, partner at the net on the other side;
// if the server is on his non-preferred side the pair cross over behind/in front of each other after the serve.
// Australian: server near the T, partner at the net on the same side (keeping his preferred side), the server
// crosses to the other side after the serve. Which formation is used is decided by FORM.pick (serve tactics, kept
// separate so ChatGPT's formation selection can plug in); FORM.P / FORM.C force one, for tests and settings.
const FORM = { pick: null, P: null, C: null };
const prefSide = p => Math.sign(p.home[0]) || 1;
const slotOf = p => p.slot || prefSide(p);
const slotX = p => slotOf(p) * 2.3;
function chooseFormation(team, cross) {
  const f = FORM[team] || (FORM.pick ? FORM.pick(team, { cross, server: S.server, serveX: S.serveX, score: [S.pP, S.pC] }) : 'normal');
  return f === 'australian' ? 'australian' : 'normal'; }
// Serve tactics are opt-in and only selectable before the ball is tossed.
// The diagonal service box and receiver order do not change with formation.
const SERVE_TARGETS = { t: .55, body: 2.5, wide: 4.35 };
// One formation engine (FORM above). The user-facing Standard/Australian toggle feeds FORM.pick for our team;
// 'standard' is the engine's 'normal', and Australian is only used when the server would otherwise be off his side.
FORM.pick = (team, info) => team === 'P' && S.mode === 'match' && settings.formation === 'australian' && info.cross ? 'australian' : 'normal';
const australianServe = () => !!(S.form && S.form.kind === 'australian' && players[S.server] && S.form.team === players[S.server].team);
function serveOrigin() { const p = players[S.server], s = p.team === 'P' ? 1 : -1; return australianServe() ? [S.serveX * .85, s * 7.6] : [S.serveX * 2.4, s * 7.6]; }
function clampServeX(x) { return -S.serveX * clamp(-S.serveX * x, .12, COURT_X - .12); }
function pickServeTarget(k) {
  if (S.phase !== 'serveWait' || S.server !== 'Player' || S.toss || S.paused || S.pendingServe || DIRECT_SERVE.id!==null || !(k==='free'||SERVE_TARGETS[k])) return false;
  S.servePreset = k==='free' ? null : k;
  S.serveAim.x = -S.serveX * (SERVE_TARGETS[S.servePreset] || 2.6);
  S.serveAim.z = -5.6; reticle.position.set(S.serveAim.x, .012, S.serveAim.z); reticle.visible = true;
  prompt(S.servePreset ? (k==='t'?'T · down the middle':k==='body'?'Body serve':'Wide serve')+' · Space to serve' : serveHelp());
  refreshServeTactics(); return true;
}
function setServeFormation(k) {          // the player's choice (toggle / F key), persisted
  if (S.mode !== 'match' || S.phase !== 'serveWait' || S.toss || S.paused || S.pendingServe || DIRECT_SERVE.id!==null || players[S.server]?.team !== 'P' || !['standard','australian'].includes(k)) return false;
  if (settings.formation === k) return true;
  settings.formation = k; store.set('formation',k);
  placeForServe(true);
  if (S.server === 'Partner') S.autoServe = Math.max(S.autoServe || 0, 1.25);
  refreshServeTactics(); return true;
}
let tacticTeam, tacticFormation;
function refreshServeTactics() {
  const team=S.phase==='serveWait' && !S.toss && !S.paused && !S.pendingServe &&
    S.mode==='match' && players[S.server]?.team==='P';
  if(team===tacticTeam && settings.formation===tacticFormation)return;
  tacticTeam=team;tacticFormation=settings.formation;
  const b=$('serveFormationToggle');b.hidden=!team;
  const aus=settings.formation==='australian';b.textContent=aus?'Formation: Australian':'Formation: Standard';b.setAttribute('aria-pressed',String(aus));
}
$('serveFormationToggle').addEventListener('click',()=>setServeFormation(settings.formation==='australian'?'standard':'australian'));
function placeForServe(preserveAim = false) {
  resetDirectServe(false);S.pendingServe=null;input.contraT=0;S.aimShow=0;
  const srv = players[S.server], team = srv.team, s = team === 'P' ? 1 : -1, sx = S.serveX;
  const cross = prefSide(srv) !== sx, kind = cross ? chooseFormation(team, cross) : 'normal', aus = kind === 'australian';   // Australian is the answer to a crossover: with nobody off his side there is nothing to fix
  S.form = { team, kind, cross, active: false, cancelled: false, t0: 0 };
  for (const [k, p] of Object.entries(players)) {
    p.slot = prefSide(p);
    if (k === S.server) { p.target = aus ? [sx * .85, s * 7.6] : [sx * 2.4, s * 7.6]; p.slot = aus ? -sx : sx; }      // Australian: serve from beside the T
    else if (p.team === team) { p.target = aus ? [p.home[0], s * 3.6] : [-sx * 2.4, s * 3.6]; p.slot = aus ? sx : -sx; }   // Australian: net player keeps his own side
    else { const zs = Math.sign(p.home[1]), rcv = k === receiverName();
      p.target = rcv ? [-sx * 2.7, zs * 9.0] : [sx * 2.4, zs * 6.6]; }
  }
  const oppSide = team === 'P' ? -1 : 1;
  boxHL.position.set(-sx * COURT_X / 2, .006, oppSide * SVC_Z / 2); boxHL.visible = true;
  if (srv.human) { if (!preserveAim) { S.servePreset = null; S.serveAim = { x: -sx * 2.6, z: oppSide * 5.6 }; } reticle.position.set(S.serveAim.x, .012, S.serveAim.z); reticle.visible = true; } else { S.servePreset = null; reticle.visible = false; } S.toss = null;
}
function moveServeAim(dt) {
  const k = input.keys, sx = S.serveX;
  const wasd = mobile;                         // on a keyboard WASD walks the server, arrows aim
  const ax = (k.has('arrowright') || wasd && k.has('d') ? 1 : 0) - (k.has('arrowleft') || wasd && k.has('a') ? 1 : 0) + input.mx;
  const az = (k.has('arrowdown') || wasd && k.has('s') ? 1 : 0) - (k.has('arrowup') || wasd && k.has('w') ? 1 : 0) + input.mz;
  const a = S.serveAim; if(DIRECT_SERVE.id!==null||S.pendingServe||(!ax&&!az))return; S.servePreset=null; a.x = clampServeX(a.x + ax * 3.4 * dt); a.z = clamp(a.z + az * 3.4 * dt, -SVC_Z + .12, -.9);
  reticle.position.set(a.x, .012, a.z);
}
// Everyone inside the court, and the receiver close to the receiving spot, before an opponent or partner serves.
function allBackOnCourt() {
  for (const q of Object.values(players)) if (Math.abs(q.x) > COURT_X - BODY_RADIUS + .05) return false;
  const rc = players[receiverName()]; return !rc || !rc.target || Math.hypot(rc.x - rc.target[0], rc.z - rc.target[1]) < 1.2;
}
// Golden point (owner 28 Dec): at 40-40 with golden point on, the receiving pair chooses who receives. Your pair: you pick on
// screen (8 s, then you receive). The opponents pick too, and the call says who. The serve then goes to that player's box.
function isGoldenPoint() { return S.mode === 'match' && settings.deuce === 'golden' && !S.tie && S.pP === 3 && S.pC === 3; }
function setReceiver(name) { const q = players[name]; if (!q) return; S.serveX = -Math.sign(q.home[0] || 1); placeForServe(); }
function goldenPick(name) { const el = $('goldenPick'); if (el) el.hidden = true; if (!S.goldenAsk) return;
  S.goldenAsk = false; setReceiver(name); const who = name === 'Player' ? 'You receive' : ((PART[S.ctx && S.ctx.partner] || {}).short || 'Partner') + ' receives';
  call('Golden point', who, 1.6); if (players[S.server].human) prompt(serveHelp()); }
function goldenPointSetup() { S.goldenAsk = false; const el = $('goldenPick'); if (el) el.hidden = true; if (!isGoldenPoint() || (typeof netActive === 'function' && netActive())) return;   // online: the usual receiver takes it
  if (players[S.server].team === 'P') {   // the opponents receive: they pick (their stronger returner, or either if even)
    const opp = (S.ctx && S.ctx.opp && S.ctx.opp.name ? S.ctx.opp.name : '').split(' / '), r = S.ctx && S.ctx.opp && S.ctx.opp.ratings, pick = r && r[1] > r[0] ? 'CPU Right' : r && r[0] > r[1] ? 'CPU Left' : (Math.random() < .5 ? 'CPU Left' : 'CPU Right');
    setReceiver(pick); call('Golden point', (pick === 'CPU Left' ? opp[0] : opp[1]) || 'They choose', 2.2); return; }
  S.goldenAsk = true;
  S.goldenT = 8; if (!el) { goldenPick('Player'); return; }   // no answer within 8 s of game time: you receive
  $('goldenPartner').textContent = (PART[S.ctx && S.ctx.partner] || {}).short || 'Partner'; $('goldenMe').onclick = () => goldenPick('Player'); $('goldenPartner').onclick = () => goldenPick('Partner'); el.hidden = false; }
function newPoint() {
  resetBallFX();
  S.hitstop = 0; S.slowmo = 0;
  setupServer(); renderBoard(); placeForServe(); pressureBadge(); goldenPointSetup();
  { const el = $('pressure'); if (el && !el.hidden && settings.voice === '1' && el.dataset.k === 'mp') speak(el.textContent.startsWith('MATCH POINT') ? 'Match point' : ''); }
  S.phase = 'serveWait'; S.rally.active = false; S.rally.serveState = 0; S.rally.youHit = false; S.rally.hits = {}; S.rally.swings = 0; S.rally.q = []; S.rally.toYou = 0; S.rally.toMate = 0; input.tap = false; S.autoServe = S.server === 'Partner' ? 3.2 : 2.2; S.serveStart = performance.now(); PRO.id = null; $('pwr').classList.remove('on'); document.querySelectorAll('.pb.hot').forEach(b => b.classList.remove('hot'));
  prompt(S.server === 'Player' ? serveHelp() : (mobile ? (pro() || stick() ? (S.server === 'Partner' ? PART[career.partner].short + ' serves' : 'Opponents serve') : 'Tap swing when ready') : 'Press space when ready'));
}
function secondServe() { placeForServe(true); S.phase = 'serveWait'; input.tap = false; S.serveStart = performance.now();
  if (S.server === 'Player') prompt(serveHelp(true)); else { prompt(''); S.phase = 'aiServe'; S.wait = .9; } }
// After the serve each player heads for the side they will cover: their preferred side in normal formation, the
// opposite of the service side for the Australian server. Crossing players pass at different depths (the net player
// stays forward, the back player stays deep until he is across), so they never run into each other.
function startCrossover() {
  const f = S.form; if (!f) return; const srv = players[S.server], mate = teammate(S.server), sx = S.serveX;
  if (f.kind === 'australian') { srv.slot = -sx; mate.slot = sx; } else { srv.slot = prefSide(srv); mate.slot = prefSide(mate); }
  f.active = [srv, mate].some(p => Math.sign(p.x) !== p.slot || Math.abs(p.x) < .6); f.t0 = S.simT; f.cancelled = false;
}
function crossoverTick() {
  const f = S.form; if (!f || !f.active) return; const ks = TEAM_KEYS[f.team], a = players[ks[0]], b = players[ks[1]];
  const done = p => Math.sign(p.x) === p.slot && Math.abs(p.x) > .7;
  if ((done(a) && done(b)) || S.simT - f.t0 > 3.5 || !S.rally.active) f.active = false;
}
function crossoverShape(p) {                       // keep the two crossing players at different depths until they are across
  const f = S.form; if (!f || !f.active || p.team !== f.team || !p.target) return; const s = p.team === 'P' ? 1 : -1;
  if (Math.sign(p.x) === p.slot && Math.abs(p.x) > .7) return;
  const mate = teammate(Object.keys(players).find(k => players[k] === p)), deep = Math.abs(p.z) >= Math.abs(mate.z);
  p.target[1] = deep ? s * Math.max(Math.abs(p.target[1]), 6.3) : s * Math.min(Math.abs(p.target[1]), 4.6);
}
// The opponents went for the space the crossover is leaving: whoever is still on that side plays it and the pair
// stays switched for the point instead of both running for the same ball.
function crossoverCancel(owner, contact) {
  const f = S.form; if (!f || !f.active || !owner || owner.team !== f.team || !contact) return;
  const side = Math.sign(contact.x) || 1; if (Math.abs(contact.x) < .6 || owner.slot === side || Math.sign(owner.x) !== side) return;
  const mate = teammate(Object.keys(players).find(k => players[k] === owner)); owner.slot = side; mate.slot = -side; f.active = false; f.cancelled = true;
}
function serveTmin(tx, tz) {          // shortest flight to (tx, tz) that clears the net with the ball's radius to spare
  for (let T = .3; T < 2; T += .01) { const vz = (tz - ball.z) / T, vy = (R - ball.y + .5 * G * T * T) / T, tn = -ball.z / vz;
    if (tn <= 0 || tn >= T) continue; const yn = ball.y + vy * tn - .5 * G * tn * tn; if (yn >= NET_H + .04 + R) return T; }
  return 1;
}
function doServe() {
  const srv = players[S.server], team = srv.team, oppSide = team === 'P' ? -1 : 1, s = team === 'P' ? 1 : -1, M = me();
  Object.assign(ball, { x: srv.x + (team === 'P' ? .38 : -.38) * (srv.mesh && srv.mesh.lefty ? -1 : 1), y: S.tossY || .75, z: srv.z + (team === 'P' ? -.5 : .5), out: false }); S.tossY = 0; S.toss = null; srv.holdBall = false;
  Object.assign(S.rally, { active: true, lastHit: team, hitter: S.server, bounces: 0, serveState: 1, shots: 0, netTouch: false });
  // Serve physics (underarm, contact at or below the waist, no spin modelled): for the chosen landing point there is
  // a fastest flight that still clears the net. A server picks a pace between a safe looping serve and that limit;
  // execution error scatters the flight time and the landing point, so pushing the pace brings net and long faults.
  let tx = -S.serveX * rand(1.2, 4), tz = oppSide * rand(3.0, 6.3), pace, err;   // deeper serves when pushing the pace (set below)
  if (srv.human) { if(S.servePreset) S.serveAim.x=-S.serveX*SERVE_TARGETS[S.servePreset]; tx = S.serveAim.x + rand(-M.serveScatter, M.serveScatter) * .6; tz = S.serveAim.z + rand(-M.serveScatter, M.serveScatter) * .6;
    pace = clamp((M.serveSpeed - 9) / 4 + (input.aim.power || 0) * .5, .15, 1); err = .02 + M.serveScatter * .03 + Math.max(0, pace - .8) * .12; }
  else { const sk = clamp((.22 - srv.ai.err) / .17, 0, 1); pace = clamp(.2 + sk * .35 + (grand() - .5) * .25, .1, .85); err = .12 - sk * .07 + Math.max(0, pace - .7) * .12; }
  tz = oppSide * Math.min(6.8, Math.abs(tz) + (srv.human?0:pace*.6));                                // AI pace still biases depth; human aim is the requested landing point
  const gn = () => (grand() + grand() + grand() - 1.5) * 1.41;                           // roughly normal, from the seeded RNG
  const Tmin = serveTmin(tx, tz), Tplan = Tmin * (1 + (1 - pace) * .55);
  const T = Tplan * (1 + gn() * err * 1.5), tzE = tz + gn() * err * 12, txE = tx + gn() * err * 8;
  ball.vx = (txE - ball.x) / T; ball.vz = (tzE - ball.z) / T; ball.vy = (R - ball.y + .5 * G * T * T) / T;
  ball.spin = null; ball.spinUsed = true; reticle.visible = false; boxHL.visible=false; S.aimShow=0; S.lastKind = 'serve'; showShotSpeed();
  // Presentation snapshot only. The serve physics above is unchanged.
  srv.visualServe = { x: ball.x, y: ball.y, z: ball.z, px: srv.x, pz: srv.z, yaw: team === 'P' ? Math.PI : 0, simT: S.simT };
  if (!(srv.swing > .04)) srv.swing = .32; srv.swingType = 'serve'; sfx('hit'); if (srv.human) buzz(22);
  S.phase = 'rally'; prompt(''); $('legend').classList.add('gone'); trailPts.length = 0; players.Player.target = null; startCrossover(); replan();
  { const kmh = Math.round(Math.hypot(ball.vx, ball.vy, ball.vz) * 3.6);              // serve speed, as simulated
    badge('srvSpd', (team === 'P' ? (srv.human ? 'Your serve ' : 'Partner serve ') : 'Serve ') + kmh + ' km/h', 2.2); }
}
function afterRally() {
  const o = S.outcome;
  if (o.fault) { S.faults++;
    if (S.faults < 2) { call(o.reason, 'Second serve', 1.8); secondServe(); return; }
    o.winner = other(players[S.server].team); o.reason = 'Double fault'; }
  const r = S.rally;
  S.stats.longest = Math.max(S.stats.longest, r.shots);
  if (o.winner === 'P') { if (/Ace/.test(o.reason)) S.stats.aces++; if (r.hitter === 'Player' && r.lastHit === 'P') S.stats.winners++; }
  if (o.winner === 'C' && r.hitter === 'Player' && r.lastHit === 'P') { S.stats.errors++; if (r.unforced) S.stats.unforced = (S.stats.unforced || 0) + 1; }   // every point lost on your shot; the unforced ones also counted apart
  if (!o.fault && r.shots > 0) { const st = S.stats; st.ralliesPlayed++; st.rallyShots += r.shots; if (!r.youHit) st.ralliesNoYou++;
    if (o.winner === 'P' && r.hitter === 'Partner' && r.lastHit === 'P') st.partnerWinners++;
    if (o.winner === 'C' && r.hitter === 'Partner' && r.lastHit === 'P') st.partnerErrors++;
    if (o.winner === 'P' && r.lastHit === 'C') st.oppErrors++; }
  // Telemetry: one record per completed point (bounded; read by tests and the debug overlay only).
  { const h = r.hits || {}, team = k => (players[k] ? players[k].team : null);
    const ending = o.fault ? 'double fault' : r.shots === 0 ? 'serve not returned' : (r.lastHit === o.winner ? 'winner by ' : 'error by ') + (r.hitter || '?');
    const rec = { n: S.pointLog.length + 1, server: S.server, receiver: receiverName(), winner: o.winner, reason: o.reason || '?', ending, shots: r.shots,
      you: h.Player || 0, partner: h.Partner || 0, opp: (h['CPU Left'] || 0) + (h['CPU Right'] || 0), swings: r.swings || 0, oppToYou: r.toYou || 0, oppToPartner: r.toMate || 0, quality: (r.q || []).join(','),
      lastHitter: r.hitter || null, lastTeam: r.lastHit, score: S.pP + '-' + S.pC + ' g' + S.gP + '-' + S.gC };
    if (S.pointLog.length < 300) S.pointLog.push(rec); }
  const srvTeam = players[S.server].team, servedBy = S.server, gBefore = [S.gP, S.gC];
  const msg = awardPoint(o.winner);
  if (S.ctx && S.ctx.mode === 'challenge') challengeAfterPoint(o, r, srvTeam, servedBy, gBefore);
  if (typeof dailyPoint === 'function') dailyPoint(o, r, servedBy);
  sfx(o.winner === 'P' ? 'cheer' : 'groan', /Game/.test(msg) ? 1.3 : .9); buzz(o.winner === 'P' ? [30, 50, 30] : 70);
  for (const q of Object.values(players)) { q.celebrate = 1; q.celeType = q.team === o.winner ? 'win' : 'lose'; q.dance = null; }   // point dance removed (owner 28 Dec: "the celebration I hate")
  { const h = r.hitter, opp = ((S.ctx && S.ctx.opp && S.ctx.opp.name) || '').split(' / ');   /* say whose shot decided the point, so a winner from a ball off the glass is never a mystery */
    const who = o.fault || !r.shots && !/Ace/.test(o.reason || '') ? '' : h === 'Player' ? 'Your shot' : h === 'Partner' ? ((PART[S.ctx.partner] || {}).short || 'Partner') + "'s shot" : h === 'CPU Left' ? (opp[0] || 'Opponent') + "'s shot" : h === 'CPU Right' ? (opp[1] || opp[0] || 'Opponent') + "'s shot" : '';
    call((who ? who + ' · ' : '') + o.reason, msg, 2.4); }
  renderBoard(); speak(msg);
  if (S.stats.ptsWon + S.stats.ptsLost >= 3) $('legend').classList.add('gone');
  if (S.matchWinner) { S.phase = 'over'; S.wait = 2.6; return; }
  S.phase = 'between'; S.wait = 1.1;
}
// Build every shader before play: a shader built the first time an effect shows stalls the screen for up to 2 s.
// See-through two-sided materials (glass, flashes, rings) are otherwise drawn twice a frame with a
// back/front flip that marks them changed each time: 28 material rebuilds a frame and ~13 MB/s of
// garbage, which showed up as stutters. One pass looks the same for these thin planes.
function singlePassTransparents() { scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; }); }); }
function warmShaders() { const culled = []; try { singlePassTransparents(); const hidden = []; scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } }); renderer.compile(scene, camera);
  // one hidden draw into a tiny offscreen target also builds the shadow-pass shaders (compile() does not). Force the shadow pass and
  // switch culling off so every player body (each rig has its own skinned depth shader) is drawn into it once. Without this the first
  // shadow refresh after a point built them mid-match: a 1-7 s freeze between points (owner 28 Dec, "freezing in between").
  const rt = warmShaders.rt || (warmShaders.rt = new THREE.WebGLRenderTarget(16, 16)); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
  renderer.shadowMap.needsUpdate = true; hidden.forEach(o => o.visible = false); } catch (e) { renderer.setRenderTarget(null); } culled.forEach(o => o.frustumCulled = true); }
// TV scoreboard line: venue or tournament, plus the speed of the last shot (owner 27 Dec, after Padel Legends)
let VENUE_LINE = 'LOWVELD ROOFTOP';
function setVenueLine(ctx) { const champ = ctx && ctx.mode !== 'quick' && ctx.mode !== 'challenge' && ctx.label ? String(ctx.label).split(' · ')[0] : '';
  VENUE_LINE = (champ || (VENUE === 'arena' ? 'Lowveld Stadium' : 'Lowveld Rooftop')).toUpperCase(); const el = $('venueName'); if (el) el.textContent = VENUE_LINE; }
function showShotSpeed() { const el = $('venueName'); if (!el || !inMatch()) return; const kmh = Math.round(Math.hypot(ball.vx, ball.vy, ball.vz) * 3.6);
  try { el.innerHTML = ''; el.append(document.createTextNode(VENUE_LINE + ' '), Object.assign(document.createElement('b'), { className: 'kmh', textContent: kmh + ' km/h' })); } catch (e) {} }
function startMatch(ctx) {
  if(!ensureMatchRig(()=>startMatch(ctx)))return;
  $('legend').classList.remove('gone');
  S.ctx = ctx; S.games = ctx.games; S.mode = 'match'; drillReset(); setVenueLine(ctx);
  if (typeof logPlay === 'function') logPlay(ctx.mode, ctx.src || '');
  S.seed = (ctx.seed != null ? ctx.seed : (Math.random() * 4294967296)) >>> 0; RNG.seed(S.seed);   // replayable: same seed + same inputs = same match
  S.lvl = { time: .88, ring: settings.ring === '1', auto: settings.auto === '1' || pro() };
  Object.assign(S, { pP: 0, pC: 0, gP: 0, gC: 0, tie: false, serverIdx: 0, matchWinner: null, paused: false, stats: newStats(), energy: 0, stamina: 1, superT: 0, hitstop: 0, slowmo: 0, settled: false, pointLog: [], matchId: Date.now().toString(36) + grand().toString(36).slice(2, 6) });
  applySides(); buildModels(ctx); configureAI(ctx);
  const ours = settings.first === 'partner' ? ['Partner', 'Player'] : ['Player', 'Partner'];
  const cpu = grand() < .5 ? ['CPU Left', 'CPU Right'] : ['CPU Right', 'CPU Left'];
  S.order = settings.start === 'serve' ? [ours[0], cpu[0], ours[1], cpu[1]] : [cpu[0], ours[0], cpu[1], ours[1]];
  // Reset every per-match transient so nothing from the previous match or the menu scene
  // carries over (needed for replayable matches and for fairness).
  for (const p of Object.values(players)) Object.assign(p, { x: p.home[0], z: p.home[1], vx: 0, vz: 0, target: null, prep: null, cool: 0, swing: 0, cy: 0, visualHit: null, visualServe: null, yaw: null, prepYaw: 0, swingType: 'fore', squeak: 0, run: 0, lunge: 0, lungeDir: 0, formZ: undefined, formFor: undefined });
  Object.assign(ball, { x: 0, y: 1, z: 5, vx: 0, vy: 0, vz: 0, out: false, spin: null, spinUsed: true });
  cancelStageGestures();
  Object.assign(input, { mx: 0, mz: 0, swingT: 0, aim: { x: 0, power: 0, kind: 'auto' }, tap: false });
  S.rally = { active: false, lastHit: 'P', hitter: null, bounces: 0, serveState: 0, shots: 0 }; S.simT = 0; S.toss = null; S.prevShot = null; S.lastKind = null; S.lastGlass = false;
  acc = 0; simAcc = 0; planT = 0;
  $('nameP').textContent = (career.name || 'You') + ' + ' + PART[ctx.partner].short; $('nameC').textContent = ctx.opp.name;
  $('chipP').style.background = career.look.shirt; $('chipC').style.background = ctx.opp.kit;
  $('round').hidden = !ctx.label; $('round').textContent = ctx.label || '';
  showScreen(null); $('hud').hidden = false; crowd(true);
  newPoint(); setCamera(true); warmShaders(); call(ctx.label || 'Quick match', (ctx.opp.full ? 'vs ' + ctx.opp.full.join(' & ') + ' · ' + ctx.opp.team + ' · ' : '') + 'First to ' + ctx.games + ' games', 2.6);
  netOnMatchStart();
}
function togglePause() { if (!inMatch() || dialogOpen()) return; if (NET.role === 'guest' && NET.started) { netSend({ t: 'pause' }); return; } S.paused = !S.paused; if(S.paused)cancelStageGestures(); $('pause').hidden = !S.paused;
  $('pauseNote').textContent = S.ctx && S.ctx.mode === 'career' ? 'Quitting a championship match counts as a loss.' : ''; }

// ------------------------------------------------------------------ AI
let planT = 0;
function replan() { planT = 0; }
// Interception: of the playable points on the ball's path, the one this player can get to first with time to set
// (run time at their speed plus 0.15 s to set the stance); if none can be reached in time, the one they will be least late for.
let PLAN_PTS = null; const PLAN_OWNER = { team: null, k: null };
// Time to run to (tx, tz) at the speed the movement code really allows: running backwards is slower (backpedal), a long
// way back is a turn-and-run (see movePlayers). Interception planning used the forward speed for every direction, so
// players chose contacts behind them they could not reach and the ball died beside them.
function travelTime(p, tx, tz, sp) {
  const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < 1e-3) return 0;
  if (dz * (p.team === 'P' ? 1 : -1) <= 0) return d / sp;
  const b = p.human && !S.lvl.auto ? HUMAN_BACKPEDAL : (d > RETREAT_RUN ? RETREAT_SPEED : BACKPEDAL), f = b + (1 - b) * Math.abs(dx) / d;
  return d / (sp * f);
}
function interceptFor(p, pts, fallback) {
  if (!pts) return fallback; const sp = p.human ? me().move : p.ai.speed, side = p.team === 'P' ? 1 : -1; let best = null, bestLate = 9, r = S.rally, early = null, earlyLate = 0;
  for (let i = 0; i < pts.length; i += 2) { const q = pts[i]; if (sideOf(q.z) !== p.team || q.bounced > 1) continue;
    const okVolley = q.bounced === 0 && Math.abs(q.z) < (p.human ? 7 : 5.2) && q.y < 2.3 && q.y > .5 && r.serveState !== 1;
    const outside=OUTSIDE_PLAY && S.mode!=='drill' && Math.abs(q.x)>COURT_X;
    const okBounce = (outside ? r.bounces+q.bounced===1 : q.bounced===1) && q.y < 1.6 && q.y > .3;
    if (outside && r.bounces+q.bounced!==1) continue;
    if (!okVolley && !okBounce) continue;
    if (overPast(p, q.z, q.y) || q.y > maxContactY(q.z)) continue;
    const T = strokeTarget(p, q.x, q.y, q.z); if(outside) T[0]=Math.sign(q.x)*clamp(T[0]*Math.sign(q.x),COURT_X+BODY_RADIUS+.06,RUNOFF_X-BODY_RADIUS); const late = (outside ? gateDistance(p,T[0],T[1]) / sp : travelTime(p, T[0], T[1], sp)) + .15 + (p.react > 0 ? p.react : 0) - q.t;
    if (late <= 0) { if (!okVolley && (q.y < .55 || q.y > 1.3)) { if (!early) { early = q; earlyLate = late; } continue; }   /* reachable but at an awkward height: keep looking for a comfortable one (ball at hip height, often off the glass) */
      INTERCEPT.late = late; return q; } if (late < bestLate) { bestLate = late; best = q; } }
  if (early) { INTERCEPT.late = earlyLate; return early; }
  INTERCEPT.late = best ? bestLate : 9; return best || fallback;
}
const INTERCEPT = { late: 9 };
// Who takes it: the partner who can get to a good contact first. In the middle band, if both arrive within 0.12 s of
// each other (0.08 s), the player whose forehand faces the middle takes it (the usual padel call). Out wide, the player on that
// side keeps it unless the partner is clearly earlier (0.35 s). Both partners compute the same answer, so nobody
// leaves the ball and nobody collides.
function ownerOf(team, contact) {
  const ks = TEAM_KEYS[team]; if (!contact || ks.length < 2) return null;
  const L = ks.map(k => { interceptFor(players[k], PLAN_PTS, contact); return INTERCEPT.late; });
  const mid = Math.abs(contact.x) < 1.1, side = k => (contact.x >= 0) === (slotOf(players[k]) >= 0);
  const fhMiddle = k => { const q = players[k], fwd = q.team === 'P' ? -1 : 1, fh = (q.mesh && q.mesh.lefty ? -1 : 1) * -fwd;   // forehand side in world x for a player facing the net
    return Math.sign(fh) === Math.sign(-slotOf(q)); };
  if ((L[0] <= 0) !== (L[1] <= 0)) return L[0] <= 0 ? ks[0] : ks[1];                 // only one can get there in time
  if (mid && team === 'P' && Math.abs(L[0] - L[1]) < .25 && L[ks.indexOf('Player')] < .1) return 'Player';   // your team: a middle ball you can reach in time is yours (you came to play)
  if (mid) { if (Math.abs(L[0] - L[1]) < .08) return fhMiddle(ks[0]) ? ks[0] : fhMiddle(ks[1]) ? ks[1] : (L[0] <= L[1] ? ks[0] : ks[1]); return L[0] <= L[1] ? ks[0] : ks[1]; }
  const z = side(ks[0]) ? 0 : 1, o = 1 - z; return L[o] + .35 < L[z] ? ks[o] : ks[z];
}
function contraIntercept(p,pts) {
  if(!input.contraT || !pts) return null;
  let best=null, bestLate=Infinity;
  for(let i=1;i<pts.length;i+=2){
    const q=pts[i],prev=pts[i-1],s=p.team==='P'?1:-1;
    if(q.t>input.contraT || q.z*s<7.4 || q.z*s>=COURT_Z-.15 || (q.z-prev.z)*s<=0 || q.y<.45 || q.y>1.65 || Math.abs(q.x)>4.6 || S.rally.bounces+q.bounced>1 || (S.rally.serveState===1&&q.bounced===0)) continue;
    const t=strokeTarget(p,q.x,q.y,q.z,true);
    if(t[1]*s<1.2 || t[1]*s>9.6 || Math.abs(t[0])>4.6) continue;
    const late=Math.hypot(t[0]-p.x,t[1]-p.z)/me().move+.07-q.t;
    if(late<=0)return t;
    if(late<bestLate){best=t;bestLate=late;}
  }
  return bestLate<.16?best:null;
}
function plan() {
  const r = S.rally; const incoming = r.active ? other(r.lastHit) : null;
  let contact = null, bounceP = null;
  if (incoming) {
    const pr = predict(); bounceP = pr.firstBounce; PLAN_PTS = pr.pts; PLAN_OWNER.team = null;
    for (const q of pr.pts) { if (sideOf(q.z) !== incoming) continue;
      const okVolley = q.bounced === 0 && Math.abs(q.z) < 5.2 && q.y < 2.3 && q.y > .6 && r.serveState !== 1;
      const okBounce = q.bounced === 1 && q.y < 1.35 && q.y > .12;
      if (okVolley || okBounce) { contact = q; break; } }
    if (OUTSIDE_PLAY && r.bounces===1 && Math.abs(ball.x)>COURT_X) contact=pr.pts.find(q=>sideOf(q.z)===incoming && Math.abs(q.x)>COURT_X && q.bounced===0 && q.y>.3 && q.y<1.6)||contact;
    if (!contact) contact = pr.pts.find(q => sideOf(q.z) === incoming && q.bounced === 1) || null;
  }
  crossoverTick();
  if (S.phase === 'rally' && !S.lvl.auto) { const h = players.Player;           // you steer yourself: your partner takes the other side of wherever you are
    if (Math.abs(h.x) > .25 && Math.sign(h.x) !== slotOf(h) && !(S.form && S.form.active && S.form.team === 'P')) { h.slot = Math.sign(h.x); players.Partner.slot = -h.slot; }
    else if (S.form && S.form.active && S.form.team === 'P' && S.simT - S.form.t0 > 1.2 && Math.abs(h.x) > .6) { h.slot = Math.sign(h.x); players.Partner.slot = -h.slot; } }
  for (const [k, p] of Object.entries(players)) {
    if (S.phase !== 'rally') continue;
    if (p.human && !S.lvl.auto && !returnAssist()) continue;
    if (S.mode === 'drill' && !p.human) continue;
    if (!p.human && p.react > 0) continue;                       // still reacting to the last shot
    const s = p.team === 'P' ? 1 : -1;
    if (p.human && incoming==='P' && input.contraT>0 && S.lvl.auto) { const t=contraIntercept(p,PLAN_PTS); if(t){p.target=t;continue;} }
    if (incoming === p.team && contact) {
      if (p.team === 'C' && PLAN_OWNER.team !== 'C') { PLAN_OWNER.team = 'C'; PLAN_OWNER.k = ownerOf('C', contact); crossoverCancel(players[PLAN_OWNER.k], contact); }
      if (p.team === 'P' && S.lvl.auto && PLAN_OWNER.team !== 'P') { PLAN_OWNER.team = 'P'; PLAN_OWNER.k = ownerOf('P', contact); crossoverCancel(players[PLAN_OWNER.k], contact); }
      const mine = S.mode === 'drill' ? true : isServeReturn() ? k === receiverName() : p.team === 'P' ? (S.lvl.auto && PLAN_OWNER.team === 'P' && PLAN_OWNER.k ? PLAN_OWNER.k === k : contact.x * slotOf(p) > -.3) : PLAN_OWNER.k ? PLAN_OWNER.k === k : (contact.x >= 0) === (p.zone[0] >= 0);
      if (mine) { const q = interceptFor(p, PLAN_PTS, contact), T = strokeTarget(p, q.x, q.y, q.z);   // the contact this player can actually get to in time
        const chase=OUTSIDE_PLAY && S.mode!=='drill' && Math.abs(q.x)>COURT_X && r.bounces+q.bounced===1;
        const limit=chase?RUNOFF_X-BODY_RADIUS:4.6, zMin=chase?.5:1.2; if(chase) T[0]=Math.sign(q.x)*clamp(T[0]*Math.sign(q.x),COURT_X+BODY_RADIUS+.06,limit);
        p.target = [clamp(T[0],-limit,limit), clamp(T[1],s>0?zMin:-9.6,s>0?9.6:-zMin)]; continue; }   // stand so the racket, not the body, meets the ball
      const mate = teammate(k);                                  // partner of the player taking it: stay level, cover the middle
      p.target = [clamp(slotX(p) * .75 + clamp(contact.x * .25, -.8, .8) + shadeFor(p), -4, 4), S.lastKind === 'lob' ? s * 8.2 : clamp(Math.abs(mate.z), 4, 8.4) * s]; crossoverShape(p); continue;   // lean towards the ball: cover the middle
    }
    const netBias = p.ai.style === 'attacker' ? .75 : p.ai.style === 'defender' ? .3 : .5;
    if (r.active && r.lastHit === p.team) {                      // we just hit: press the net together or hold the back
      if (p.formFor !== r.shots + ':' + r.hitter) { p.formFor = r.shots + ':' + r.hitter;
        const soft = /lob|bandeja|vibora|drop|chiquita/.test(S.lastKind), hitterAtNet = Math.abs(players[r.hitter] ? players[r.hitter].z : 9) < 6;
        const mateForm = teammate(k).formZ, go = soft || hitterAtNet || (S.lastKind === 'serve' && grand() < .6 + netBias * .4) || grand() < netBias * .55;   // after the serve the pair usually takes the net
        p.formZ = mateForm && teammate(k).formFor === p.formFor ? mateForm : (go ? s * 4.2 : s * 7.9); }
      // follow the ball across: the player on the ball's side guards the line, the other closes the middle
      const tOpp = Math.abs(ball.z + s * 7) / Math.max(Math.abs(ball.vz), 2), ex = clamp(ball.x + ball.vx * tOpp, -4.5, 4.5);
      p.target = [clamp(slotX(p) * .8 + ex * .3 + shadeFor(p), -4.2, 4.2), p.formZ]; crossoverShape(p);
    } else { p.target = [clamp(slotX(p) + clamp(ball.x * .25, -.8, .8) + shadeFor(p), -4.2, 4.2), s * 8]; crossoverShape(p); }
  }
  const lobIn = S.lastKind === 'lob' && incoming === 'P' && bounceP && sideOf(bounceP.z) === 'P';
  ring.visible = !!(bounceP && sideOf(bounceP.z) === 'P' && incoming === 'P' && (S.lvl.ring || lobIn));
  // lobs: a bigger landing ring, orange for a deep lob (get back, let it bounce), green for a short one (smash it)
  ring.material.color.setHex(lobIn && S.lobDeep ? 0xff9f43 : 0xd8f23a); ring.scale.setScalar(lobIn ? 1.9 : 1);
  if (lobIn && S.rally.lobCalled !== S.rally.shots) { S.rally.lobCalled = S.rally.shots; const el = $('shotTag');
    if (el && settings.calls !== '0') { el.textContent = S.lobDeep ? 'Deep lob · get back, let it bounce' : 'Short lob · smash it!'; el.style.color = S.lobDeep ? '#ff9f43' : 'var(--ball)';
      el.classList.add('show'); clearTimeout(shotTag.t); shotTag.t = setTimeout(() => el.classList.remove('show'), 1300); } }
  if (ring.visible) ring.position.set(bounceP.x, .008, bounceP.z);
}
function teammate(k) { return players[{ Player: 'Partner', Partner: 'Player', 'CPU Left': 'CPU Right', 'CPU Right': 'CPU Left' }[k]]; }
function shadeFor(p) { if (p.team !== 'C' || !S.humanAims.length) return 0; return S.humanAims.reduce((a, b) => a + b, 0) / S.humanAims.length * .5; }  // CPUs lean towards your favourite side
function reachNow() { return me().reach + (settings.assist === '1' ? .1 : 0); }
const LEAD = .1;
const BACKPEDAL = .6;
const RETREAT_RUN = (() => { try { const v = parseFloat(new URLSearchParams(location.search).get('retreat')); return v >= 0 ? v : 1.8; } catch (e) { return 1.8; } })();   // metres back before a player turns and runs (?retreat=99 = old behaviour)
const RETREAT_SPEED = .9;
// Your own backpedal: owner found movement sluggish. Backwards stays slower than forwards, but not 40% slower.
// A/B on a phone with ?backpedal=0.6 (the old value).
const HUMAN_BACKPEDAL = (() => { try { const v = parseFloat(new URLSearchParams(location.search).get('backpedal')); return v > 0 && v <= 1 ? v : .95; } catch (e) { return .8; } })();
const SMASH_Z = 5.8;   // a full smash only from in front of the service line; further back it is a bandeja or víbora   // share of full speed when running back towards your own glass      // press this long before the ball reaches you for a perfect hit
// Last-step footwork (aim assist on): when your ball is coming and the hitting spot is a step or two away, your player
// runs the last metres himself at normal running speed, like a real player reading the ball. No hitbox change, no
// teleport: he still has to get there in time, and pulling the stick away from the ball cancels it.
const WALK_BETWEEN = 3.0, STEP_RANGE = 1.9, STEP_WINDOW = .75;
function lastStep(p, speed, dt) {
  const c = S.hc; if (settings.assist !== '1' || diffCfg().help <= 0 || !c || c.ttc > (c.type === 'over' ? 1.15 : STEP_WINDOW) || !legal('P') || (isServeReturn() && receiverName() !== 'Player')) return;
  const range = (c.type === 'over' ? 3.2 : STEP_RANGE) * diffCfg().help;                               // a lob over you: he turns and runs back under it
  const dx = c.tx - p.x, dz = c.tz - p.z, d = Math.hypot(dx, dz); if (d < .08 || d > range) return;
  if ((input.mx || input.mz) && (input.mx * dx + input.mz * dz) < 0) return;          // you are running somewhere else: your call
  const v = Math.min(speed, d / Math.max(.1, c.ttc - .06)), a = Math.min(1, dt * 18);
  p.vx += (dx / d * v - p.vx) * a; p.vz += (dz / d * v - p.vz) * a;
}
function computeHumanContact() {
  const r = S.rally, P = players.Player;
  if (input.contraT>0) { S.hc=null; return; }
  if (!(r.active && r.lastHit === 'C' && S.phase === 'rally') || (isServeReturn() && receiverName() !== 'Player')) { S.hc = null; return; }
  const b = ballCopy(HC_B), evs = AHEAD.evs; let best = false, bounced = r.bounces, bt = 0, bd = 9, bx = 0, bz = 0, by = 0, btype = 'fore', bdy = 0, be = 9, reach = false;
  const run = S.lvl.auto ? me().move * .8 : settings.assist === '1' ? me().move * .55 : 0;   // footwork (auto or last-step assist) moves you: count the ground you can cover                                    // footwork help moves you: count the ground you can cover
  for (let t = 0; t < 1.2; t += 1 / 60) { evs.length = 0; stepBall(b, 1 / 60, evs); for (let i = 0; i < evs.length; i++) if (evs[i].t === 'floor' && sideOf(b.z) === 'P') bounced++;
    if (bounced >= 2) break;
    if (sideOf(b.z) !== 'P' || (r.serveState === 1 && bounced === 0)) continue;
    if (b.y > maxContactY(b.z) || overPast(P, b.z, b.y)) continue;
    const f = contactFit(P, b.x, b.y, b.z, FIT_B);                                    // how far the racket would be from the ball, from where you stand now
    const eff = Math.max(0, f.res - run * Math.max(0, t - .15));                     // ... after running towards it for the time left
    if (run && eff <= CONTACT_TOL) { if (!reach || f.res < bd - 1e-4 && eff <= 0) { const first = !reach; reach = true; best = true; bt = t; bd = f.res; be = eff; bx = b.x; bz = b.z; by = b.y; btype = f.type; bdy = f.dyaw; if (!first || f.res <= CONTACT_TOL) break; } continue; }   // earliest contact you can get to
    if (reach) continue;
    if (eff < be - 1e-4) { best = true; bt = t; bd = f.res; be = eff; bx = b.x; bz = b.z; by = b.y; btype = f.type; bdy = f.dyaw; } else if (be <= CONTACT_TOL && eff > be + .05) break; }
  if (!(best && (bd < .9 || reach))) { S.hc = null; return; }
  const hc = S.hc || (S.hc = {});   // reused object: one contact estimate per step, no garbage
  hc.ttc = bt; hc.dist = bd; hc.x = bx; hc.z = bz; hc.y = by; hc.type = btype; hc.dyaw = bdy;
  const T = strokeTarget(P, bx, by, bz); hc.tx = T[0]; hc.tz = T[1];                // where to stand for a clean contact (used by the assist)
}
const MOVE_KEYS = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'], WASD = ['a', 'd', 'w', 's'], TIMERS = ['split', 'lunge', 'celebrate', 'react', 'flinch', 'slip', 'slipCD'];
function anyKey(list) { for (let i = 0; i < list.length; i++) if (input.keys.has(list[i])) return true; return false; }
// Each team has its own opening to either side of the net. A finite wall
// band prevents players passing through solid glass or mesh.
function gateWaypoint(p,tx,tz) {
  const ax=Math.abs(p.x), at=Math.abs(tx), sign=Math.sign(ax>COURT_X? p.x : tx)||1;
  if ((ax<=COURT_X-BODY_RADIUS && at>COURT_X) ||
      (ax>=COURT_X+BODY_RADIUS && at<COURT_X) ||
      (ax>COURT_X-BODY_RADIUS && ax<COURT_X+BODY_RADIUS)) {
    const toOutside=at>COURT_X; return [sign*(COURT_X+(toOutside?.48:-.48)), (p.team==='P'?1:-1)*.62];
  }
  return [tx,tz];
}
function gateDistance(p,tx,tz) {
  const w=gateWaypoint(p,tx,tz);
  return Math.hypot(w[0]-p.x,w[1]-p.z)+Math.hypot(tx-w[0],tz-w[1]);
}
function moveThroughGate(p,nx,nz) {
  const inside=COURT_X-BODY_RADIUS, outside=COURT_X+BODY_RADIUS, ax=Math.abs(p.x);
  nx=clamp(nx,-RUNOFF_X+BODY_RADIUS,RUNOFF_X-BODY_RADIUS);
  nz=p.team==='P'?clamp(nz,.5,COURT_Z-BODY_RADIUS):clamp(nz,-COURT_Z+BODY_RADIUS,-.5);
  if (ax<=inside && Math.abs(nx)>inside && !gateBody(nz)) nx=Math.sign(nx)*inside;
  if (ax>=outside && Math.abs(nx)<outside && !gateBody(nz)) nx=Math.sign(p.x)*outside;
  if ((Math.abs(nx)>inside && Math.abs(nx)<outside) || (ax>inside && ax<outside)) {
    const side=p.team==='P'?1:-1;
    nz=side*clamp(nz*side,Math.max(.5,GATE_LO+BODY_RADIUS),GATE_HI-BODY_RADIUS);
  }
  p.x=nx;p.z=nz;
}
function blockedV(v, moved) { return moved * v <= 0 ? 0 : Math.abs(moved) < Math.abs(v) ? moved : v; }
function movePlayers(dt) {
  const M = me();
  for (let pi = 0; pi < PLIST.length; pi++) { const p = PLIST[pi];
    if (S.mode === 'drill' && !p.human) continue;
    const speed = p.human ? M.move * (S.mode === 'match' && pro() ? .78 + .22 * Math.min(1, (S.stamina ?? 1) / .35) : 1) : p.ai.speed;
    const keysMove = p.human && anyKey(!mobile&&S.phase==='serveWait'&&S.server==='Player'?WASD:MOVE_KEYS);
    const deskWalk = p.human && !mobile && S.phase === 'serveWait' && S.server === 'Player' && anyKey(WASD);
    const preServe = ((S.phase === 'serveWait' || S.phase === 'aiServe') && !S.toss && !(S.server === 'Player' && PRO.id !== null)) || deskWalk;   // every control scheme can move before the point
    const walkIn = p.human && S.server === 'Player' && S.phase === 'serveWait' && S.pendingServe && !servePositionReady(p);   // only after you've asked to serve: until then you move yourself   // your serve: walk to a legal spot first (never snapped there)
    if (walkIn && (!p.target || !(p.target[0] * S.serveX >= .3 && Math.abs(p.target[1]) >= 7.1 && Math.abs(p.target[0]) <= COURT_X - BODY_RADIUS))) p.target = serveOrigin();
    if (!walkIn && p.human && !(preServe && Math.abs(p.x)>COURT_X-BODY_RADIUS) && ((!S.lvl.auto && !returnAssist()) || input.steer || (stick() && keysMove) || deskWalk) && (S.phase === 'rally' || (preServe && (input.steer || keysMove || input.mx || input.mz)))) {
      const k2 = input.keys, ar = !deskWalk; const kx = (ar && k2.has('arrowright') || k2.has('d') ? 1 : 0) - (ar && k2.has('arrowleft') || k2.has('a') ? 1 : 0);
      const kz = (ar && k2.has('arrowdown') || k2.has('s') ? 1 : 0) - (ar && k2.has('arrowup') || k2.has('w') ? 1 : 0);
      let ax = kx + input.mx, az = kz + input.mz; const m = Math.hypot(ax, az); if (m > 1) { ax /= m; az /= m; }
      if (az * (p.team === 'P' ? 1 : -1) > 0) az *= p.human ? HUMAN_BACKPEDAL : BACKPEDAL;   // running backwards is slower than running forwards
      const ovx = p.vx, ovz = p.vz, a = Math.min(1, dt * ((ax || az) ? 60 : 70) * (WEATHER.rain && S.phase === 'rally' ? .28 : 1));   /* rain: less grip, he drifts on turns and stops */ /* your player answers the stick within about two frames (was 28/34: about 0.1 s to reach speed) */ p.vx += (ax * speed - p.vx) * a; p.vz += (az * speed - p.vz) * a;
      if (settings.assist === '1' && S.hc && S.hc.ttc < .55 && legal('P') && !(isServeReturn() && receiverName() !== 'Player') && !(S.hc.type === 'over' && (S.hc.z - p.z) * (p.team === 'P' ? 1 : -1) > .3)) { const dx = S.hc.tx - p.x, dz = S.hc.tz - p.z, d = Math.hypot(dx, dz);   // step to where the racket meets the ball
        if (d > .12 && d < .9 && (ax || az)) { const pull = Math.min(speed * .35, (d - .12) / Math.max(.2, S.hc.ttc)); p.vx += (dx / d * pull - p.vx) * .1; p.vz += (dz / d * pull - p.vz) * .1; } }   // a small nudge while you are already running at it, never a lunge
      if (Math.hypot(ovx - p.vx, ovz - p.vz) > 6 && (p.squeak = (p.squeak || 0) - 1) < 0) { sfx('squeak', .8); p.squeak = 25; }
    } else if (p.target) {
      const route=OUTSIDE_PLAY && S.mode!=='drill' ? gateWaypoint(p,p.target[0],p.target[1]):p.target;
      const dx = route[0] - p.x, dz = route[1] - p.z, d = Math.hypot(dx, dz), back = dz * (p.team === 'P' ? 1 : -1) > 0 ? (d > RETREAT_RUN ? RETREAT_SPEED : BACKPEDAL) + (1 - (d > RETREAT_RUN ? RETREAT_SPEED : BACKPEDAL)) * Math.abs(dx) / Math.max(d, 1e-3) : 1,   /* a long way back: turn and run (render turns him, see turnFx), short adjustments: backpedal */ sp = S.phase === 'rally' ? speed * back : WALK_BETWEEN;   /* between points: walk at a natural pace, facing where you go (see facing), never a fast backwards scuttle */
      const a = Math.min(1, dt * (p.human ? 20 : 11) * (WEATHER.rain && S.phase === 'rally' ? .45 : 1));                     // accelerate and brake instead of snapping
      if (d > .05) { p.vx += (dx / d * Math.min(sp, d * 5) - p.vx) * a; p.vz += (dz / d * Math.min(sp, d * 5) - p.vz) * a; } else { p.vx *= 1 - a; p.vz *= 1 - a; }
    } else { p.vx *= .8; p.vz *= .8; }
    if (p.human && S.phase === 'rally') lastStep(p, speed, dt);
    rainSlip(p, dt);
    const wasServeReady=p.human&&S.server==='Player'&&S.phase==='serveWait'&&servePositionReady(p);
    const ox = p.x, oz = p.z, wx = ox + p.vx * dt, wz = oz + p.vz * dt;   // where the velocity would take him this step
    if (OUTSIDE_PLAY && S.mode!=='drill') moveThroughGate(p,p.x+p.vx*dt,p.z+p.vz*dt);
    else { p.x = clamp(p.x + p.vx * dt, -COURT_X + .3, COURT_X - .3);
      p.z = p.team === 'P' ? clamp(p.z + p.vz * dt, .5, COURT_Z - .3) : clamp(p.z + p.vz * dt, -COURT_Z + .3, -.5); }
    if (p.human && (pro() || stick() || S.server === 'Player') && (S.phase === 'serveWait' || S.phase === 'aiServe')) {          // free to take position before the serve
      if (S.server === 'Player' && (wasServeReady||servePositionReady(p))) { const sx = S.serveX; p.x = sx > 0 ? clamp(p.x, .3, COURT_X - .3) : clamp(p.x, -COURT_X + .3, -.3); p.z = clamp(p.z, 7.1, COURT_Z - .4); }   // once there, you stay in the serving half
      if ((input.steer || deskWalk) && !walkIn) p.target = [p.x, p.z]; }
    // A wall, the gate or the serving half stopped him: keep only the velocity he actually moved with, so a player pushing
    // into a boundary is not left 'running' at up to 7.2 m/s (the legs moonwalked). Only ever reduces velocity (a clamp that
    // snaps him into place never adds speed). Untouched when nothing clamped him.
    if (dt > 0) { if (p.x !== wx) p.vx = blockedV(p.vx, (p.x - ox) / dt); if (p.z !== wz) p.vz = blockedV(p.vz, (p.z - oz) / dt); }
    p.run += Math.hypot(p.vx, p.vz) * dt * 3.2;
    if (p.human && S.stamina !== undefined && S.mode === 'match' && pro()) { const sp = Math.hypot(p.vx, p.vz) / speed;
      if (S.phase === 'rally') S.stamina = clamp(S.stamina - dt * sp * (input.steer ? .075 : .03) * (1.15 - career.attrs.speed * .05) + (sp < .15 ? dt * .05 : 0), 0, 1);
      else S.stamina = Math.min(1, S.stamina + dt * .22); }
    { const face = p.team === 'P' ? Math.PI : 0, look = Math.atan2(ball.x - p.x, ball.z - p.z);    // facing lives in the simulation: contact depends on it
      const waiting = !(S.phase === 'rally' || S.phase === 'after') && !(S.toss && p === players[S.server]);
      let want = waiting ? face : face + clamp(((look - face + Math.PI * 3) % (Math.PI * 2)) - Math.PI, -.7, .7);
      if (waiting && !(S.toss) && p.target && Math.hypot(p.vx, p.vz) > 1.1 && Math.hypot(p.target[0] - p.x, p.target[1] - p.z) > .7 && !(p.human && (input.steer || input.mx || input.mz))) want = Math.atan2(p.vx, p.vz);   // walking back to position: turn round and walk like a person, then face the net on arrival
      if (p.prep && p.prepYaw) want = p.yaw + p.prepYaw * .5;                          // shoulders already turning into the stroke
      const s2 = p.team === 'P' ? 1 : -1;                                               // a ball past you heading for your glass: turn round to play it off the glass / contrapared
      const deepGlass=S.phase==='rally'&&sideOf(ball.z)===p.team&&Math.abs(ball.z)>7.8&&Math.abs(p.z)>6.7&&S.rally.lastHit!==p.team;
      if(deepGlass){
        const turn=Math.atan2(Math.sin(look-face),Math.cos(look-face));
        const contra=p.human&&input.contraT>0&&ball.vz*s2>0&&(ball.z-p.z)*s2>.2;
        // Standard rebound: open the shoulders side-on, don't turn fully away
        // from the outgoing shot path. Only an explicitly requested contrapared
        // turns the human all the way toward the glass.
        want=contra?face+Math.PI*Math.sign(turn||1):face+clamp(turn,-1.05,1.05);
      }
      if (p.yaw == null) p.yaw = face;
      p.yaw += Math.atan2(Math.sin(want-p.yaw),Math.cos(want-p.yaw))*Math.min(1,dt*5); }
    p.swing = Math.max(0, p.swing - dt); p.cool = Math.max(0, p.cool - dt);
    for (let ti = 0; ti < 4; ti++) { const k = TIMERS[ti]; if (p[k] > 0) { p[k] -= dt; if (k === 'react' && p[k] <= 0 && !p.human) replan(); } } if (p.slip > 0) p.slip = Math.max(0, p.slip - dt); if (p.slipCD > 0) p.slipCD -= dt;   /* rain slip: he gets back up (owner 1 Jan: player stayed down at the net) */   /* reaction over: plan now, not at the next 0.18 s tick (that added up to 0.18 s of standing still) */
    // racket preparation as the ball comes
    if (p.human) { p.prep = S.hc && S.hc.ttc < .55 ? S.hc.type : null; if (S.hc) { p.cy = S.hc.y; p.prepT = S.hc.ttc; p.prepYaw = S.hc.dyaw; } }
    else if (S.phase !== 'rally') p.prep = null;                       // in rallies the AI prepares in aiPreSwing()
  }
}
function separateTeammates(dt) {                 // partners never overlap: a gentle push apart, limited to running speed
  for (const t of ['P', 'C']) { const [a, b] = TEAM_KEYS[t].map(k => players[k]), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), MIN = .9;
    if (d >= MIN) continue; const push = Math.min((MIN - d) / 2, 4 * dt), ux = d > 1e-4 ? dx / d : (a.slot || -1) * -1, uz = d > 1e-4 ? dz / d : 0;
    const ma = a.human && !S.lvl.auto ? 0 : 1, mb = b.human && !S.lvl.auto ? 0 : 1, sum = ma + mb || 1;   // the one you steer is never pushed
    a.x -= ux * push * 2 * ma / sum; a.z -= uz * push * 2 * ma / sum; b.x += ux * push * 2 * mb / sum; b.z += uz * push * 2 * mb / sum; } }
// AI swing timing: predict where each computer player will meet the ball and start the swing 0.17 s before,
// exactly like your own swing, so the racket is on the ball at contact instead of starting from the ready stance.
const TEAM_KEYS = { P: Object.keys(players).filter(k => players[k].team === 'P'), C: Object.keys(players).filter(k => players[k].team === 'C') }, PLIST = Object.values(players);
function aiPreSwing() {
  if (players[NET_REMOTE].remote) NET.ttc = null;
  const r = S.rally; if (!r.active || S.phase !== 'rally' || S.mode === 'drill') return;
  const team = other(r.lastHit), ks = TEAM_KEYS[team];
  const b = ballCopy(AI_B), evs = AHEAD.evs; let bounced = r.bounces, hit = null;
  for (let t = 0; t < .6 && !hit; t += 1 / 60) { evs.length = 0; stepBall(b, 1 / 60, evs);
    for (let i = 0; i < evs.length; i++) if (evs[i].t === 'floor' && sideOf(b.z) === team) bounced++;
    if (bounced >= 2 || b.out) break;
    if (sideOf(b.z) !== team || (r.serveState === 1 && bounced === 0) || b.y > maxContactY(b.z)) continue;
    if (bounced === 1 && b.y < .14) continue;
    let best = null;
    for (const k of ks) { const q = players[k]; if (overPast(q, b.z, b.y)) continue;
      if (isServeReturn() && k !== receiverName()) continue;
      const f = contactFit(q, b.x, b.y, b.z, FIT_B); if (f.res <= CONTACT_TOL + .03 && (!best || f.res < best.d)) best = { k, d: f.res, type: f.type, dyaw: f.dyaw }; }
    if (best) hit = { k: best.k, t, x: b.x, y: b.y, type: best.type, dyaw: best.dyaw }; }
  if (hit && hit.k === NET_REMOTE && players[NET_REMOTE].remote) NET.ttc = hit.t;   /* the friend's timing ring */
  for (const k of ks) { const p = players[k]; if (p.human) continue;
    if (!hit || hit.k !== k) { if (!(p.swing > 0)) p.prep = null; continue; }
    const type = hit.type;
    p.cy = hit.y; if (hit.t < .55) { p.prep = type; p.prepT = hit.t; p.prepYaw = hit.dyaw; }
    if (hit.t <= .17 && !(p.swing > 0) && p.cool <= 0 && !(p.remote && !(NET.swingT > 0))) { p.swing = .32; p.swingType = type; } }
}
// Doubles ownership: a ball on your half (or the middle, slightly to your side) that you can reach
// is yours. The partner leaves it and calls "Yours!" instead of taking every ball it can reach.
function yourBall() {
  const hum = players.Player; if (S.mode === 'drill' || isServeReturn() || store.get('partnerOwn', '1') === '0') return false;   // partnerOwn=0: old behaviour, kept for A/B tests
  if (!(ball.x * slotOf(hum) > -.3)) return false; if (contraFit(hum) || input.contraT>0 && contraIntercept(hum,PLAN_PTS)) return true; OWN_CHECK = true; const r = inReach(hum, me().reach * 1.1 + (settings.assist === '1' ? .1 : 0)); OWN_CHECK = false; return r;
}
function partnerCall(text) { if (settings.calls === '0') return; const el = $('shotTag'); if (!el) return; el.textContent = 'Partner: ' + text; el.style.color = '#9fe7ff'; el.classList.add('show'); clearTimeout(shotTag.t); shotTag.t = setTimeout(() => el.classList.remove('show'), 900); }
function tryHits() {
  if (!S.rally.active) return;
  const hum = players.Player;
  if (input.swingT > 0 && legal('P') && isServeReturn() && receiverName() !== 'Player' && inReach(hum, reachNow())) {   // not your serve to return
    input.swingT = 0; const el = $('shotTag'); el.textContent = "Partner's return"; el.style.color = '#ffb347'; el.classList.add('show'); clearTimeout(shotTag.t); shotTag.t = setTimeout(() => el.classList.remove('show'), 900); }
  if (input.swingT > 0 && !(input.contraT>0) && canHit('Player') && inReach(hum, reachNow())) { input.swingT = 0; shot('Player', { ...input.aim, quality: input.quality || 'good' }); return; }
  if (input.swingT > 0 && canHit('Player') && contraFit(hum)) { input.swingT = 0; input.contraT=0; S.forceKind = 'contrapared'; shot('Player', { ...input.aim, quality: input.quality || 'good' }); return; }
  if (S.mode === 'drill') return;
  if (players[NET_REMOTE].remote && netRemoteHit()) return;   /* play a friend: the friend's player hits only when the friend swipes */
  for (const k of ['Partner', 'CPU Left', 'CPU Right']) {
    const p = players[k]; if (p.remote || p.cool > 0 || !canHit(k)) continue;
    if (k === 'Partner' && yourBall()) { if (S.rally.leftCalled !== S.rally.shots) { S.rally.leftCalled = S.rally.shots; S.stats.leftForYou++; partnerCall('Yours!'); } continue; }
    if (S.rally.bounces === 0 && Math.abs(ball.z) > 5.2 && !(ball.y > 1.9)) continue;
    if (!inReach(p, p.ai.reach) && contraFit(p) && !p.contraTried) { p.contraTried = true; if (grand() < .35 + (1 - p.ai.err * 4) * .4) { S.forceKind = 'contrapared'; shot(k, null); return; } }
    if (inReach(p, p.ai.reach)) {
      const fast = Math.hypot(ball.vx, ball.vz) > 15 || /smash|kick/.test(S.lastKind);
      if (/super/.test(S.lastKind) && p.team === 'C' && grand() < .85) { p.cool = .8; continue; }
      if (fast && !isServeReturn() && grand() < (p.team === 'C' ? .5 - p.ai.reach * .1 : .3)) { p.cool = .6; continue; }   // a serve return is never skipped on purpose
      shot(k, null); return;                                   // the contact window is now the racket's real path (a step or two): no per-step coin flip
    }
  }
}

// ------------------------------------------------------------------ camera + loop
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camLookS = new THREE.Vector3();
// Portrait uses an original long-lens broadcast composition: less foreshortening,
// larger player silhouettes, and the same full-court and high-ball visibility limits.
// Keep the camera fixed during rallies except for high-ball framing.
const CAM_BACK = new THREE.Vector3(), CAM_UP = new THREE.Vector3();
function courtCamera(outPos, outLook, aspect, mode, ballY, ballX = 0, ballZ = 0) {
  const portrait = aspect < 1, high = mode === 'high', behind = mode === 'behind';
  const angle = (portrait ? (high ? 48 : behind ? 39 : 43) : high ? 55 : behind ? 34 : 43) * Math.PI / 180;
  const fov = portrait ? (behind ? 32 : 36) : 48;
  const tanV = Math.tan(fov * Math.PI / 360), tanH = tanV * Math.max(.25, aspect);
  const h = Math.max(2.35, Math.min(8, ballY || 0));
  outLook.set(0, Math.min(h - 2.35, 3) * .22, .15);
  CAM_BACK.set(0, Math.sin(angle), Math.cos(angle));
  CAM_UP.set(0, Math.cos(angle), -Math.sin(angle));
  // Perspective distance for each corner of the court / player clearance volume.
  let distance = 0;
  for (let xi = -1; xi <= 1; xi += 2) for (let zi = -1; zi <= 1; zi += 2) for (let y = 0; y <= 2.35; y += 2.35) {
    const x = xi * 5.25, z = zi * 10.25;
    const dy = y - outLook.y, dz = z - outLook.z;
    const depth = dy * CAM_BACK.y + dz * CAM_BACK.z;
    const up = dy * CAM_UP.y + dz * CAM_UP.z;
    distance = Math.max(distance, depth + Math.abs(x) / (tanH * .90), depth + Math.abs(up) / (tanV * .85));
  }
  // For a lob, reserve height over the centre of the court without framing an entire
  // eight-metre-high box (which would unnecessarily shrink every player).
  const dy = h - outLook.y, dz = clamp(ballZ, -10.25, 10.25) - outLook.z;
  const depth = dy * CAM_BACK.y + dz * CAM_BACK.z, up = dy * CAM_UP.y + dz * CAM_UP.z;
  distance = Math.max(distance, depth + Math.abs(clamp(ballX, OUTSIDE_PLAY?-RUNOFF_X:-5.25, OUTSIDE_PLAY?RUNOFF_X:5.25)) / (tanH * .88), depth + Math.abs(up) / (tanV * .76));
  outPos.copy(outLook).addScaledVector(CAM_BACK, distance + .3);
  return fov;
}
// Landscape cameras (owner 23 Dec: the far, flat landscape view "is not doing it"). b (default): closer broadcast view that
// follows the play a little; c: lower and wider behind your player; a: the current view (default). Try with ?lcam=b / ?lcam=c.
const LCAM = { a: { l: { y: 6.0, z: 23.0, fz: 0, lz: 0, fx: 0, bx: 0, fov: 25 }, lw: { y: 6.2, z: 23.0, fz: 0, lz: 0.2, fx: 0, bx: 0, fov: 24 } },
  b: { l: { y: 8.6, z: 18.4, fz: .08, lz: 2.8, fx: .22, bx: .10, fov: 37 }, lw: { y: 8.4, z: 18.8, fz: .08, lz: 3.0, fx: .22, bx: .10, fov: 34 } },
  c: { l: { y: 5.6, z: 15.6, fz: .2, lz: .4, fx: .45, bx: .12, fov: 50 }, lw: { y: 5.4, z: 15.8, fz: .2, lz: .6, fx: .45, bx: .12, fov: 46 } },
  e: { l: { y: 6.8, z: 17.4, fz: .12, lz: 1.9, fx: .34, bx: .12, fov: 44 }, lw: { y: 6.6, z: 17.6, fz: .12, lz: 2.1, fx: .34, bx: .12, fov: 41 } },
  f: { l: { y: 5.6, z: 17.0, fz: .12, lz: -.4, fx: .34, bx: .12, fov: 47 }, lw: { y: 5.4, z: 17.2, fz: .12, lz: -.2, fx: .34, bx: .12, fov: 44 } },   // e: stadium broadcast (owner 27 Dec, after Padel Legends): lower, the stands and far crowd in view
  d: { l: { y: 11.5, z: 21.5, fz: .08, lz: 1.6, fx: .30, bx: .10, fov: 33 }, lw: { y: 11.0, z: 22.0, fz: .08, lz: 1.8, fx: .30, bx: .10, fov: 30 } } };   // d: the upright view's look, sideways (high behind, whole court, players a good size)
const LCAM_PICK = LCAM[(typeof location !== 'undefined' && (new URLSearchParams(location.search).get('lcam') || '')).toLowerCase()] || (typeof VENUE !== 'undefined' && VENUE === 'arena' ? LCAM.f : LCAM.b);   // owner picked B on 26 Dec (closer broadcast, court lifted clear of the shot buttons); ?lcam=a for the old view
const CAMC = { l: LCAM_PICK.l, lw: LCAM_PICK.lw, p: { y: 11.2, z: 16.4, fz: .08, lz: .6, fx: .06, bx: .03, fov: 62 } };
// Upright phones (owner, S22 21 Dec: "the court is cut off on both sides"): the whole court must fit, both near corners
// and your partner, with your player following as before. Solved for the biggest players that still fit the 10 m width,
// with the court sitting low enough to leave the top for the scoreboard: a long lens from high behind. Tall S22-class
// screens (0.47, full screen) and 0.6 screens (with browser bars) were solved separately; in between it blends.
const PCAM = { y: 0, z: 0, fz: .08, lz: 0, fx: .06, bx: .03, fov: 0 };
// Upright phones (most players: 7 of 8 matches on 25 Dec were played in portrait). 'b' (default): closer, so the
// players are bigger, and it follows your player sideways so the side of the court you are on stays in view.
// ?pcam=a gives the previous whole-court view.
const PCAM_PICK = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('pcam')) || 'b';
function portraitCam(a) { const t = clamp((a - .466) / (.604 - .466), -.5, 1), m = (u, v) => u + (v - u) * t;
  if (PCAM_PICK === 'a') { PCAM.y = m(23.85, 22.5); PCAM.z = m(37.16, 39.97); PCAM.lz = m(-1, 1); PCAM.fov = m(36, 27); PCAM.fx = .06; PCAM.bx = .03; PCAM.fz = .08; return PCAM; }
  PCAM.y = m(19.6, 19.0); PCAM.z = m(30.5, 33.5); PCAM.lz = m(.6, 2.0); PCAM.fov = m(36, 28); PCAM.fx = .42; PCAM.bx = .10; PCAM.fz = .10; return PCAM; }
// A service-only, fixed elevated view on landscape screens. The approved
// rally/portrait framing remains untouched, and the court-ray uses this same camera.
let serveViewWas=false;
const SERVE_AIM_SCREEN=new THREE.Vector3();
function landscapeServeView() {
  return false && innerWidth>innerHeight && settings.cam==='behind' && S.mode==='match' &&
    S.server==='Player' && ['serveWait','humanServe'].includes(S.phase);
}
function drawServePin() {
  const pin=$('serveAimPin');
  if (!pin) return;
  const active=S.server==='Player' && ['serveWait','humanServe'].includes(S.phase) &&
    !!S.serveAim && reticle.visible && !$('hud').hidden && !S.paused;
  if (!active) {pin.hidden=true;return;}
  camera.updateMatrixWorld(true);
  const v=SERVE_AIM_SCREEN.set(S.serveAim.x,0,S.serveAim.z).project(camera);
  if (Math.abs(v.x)>1||Math.abs(v.y)>1||v.z< -1||v.z>1) {pin.hidden=true;return;}
  pin.hidden=false;
  pin.style.left=((v.x+1)*50)+'%';pin.style.top=((1-v.y)*50)+'%';
}
function setCamera(snap) {
  let fov;
  const serveView=landscapeServeView();
  // Enter the stable aiming camera at the point boundary, not halfway through
  // a touch. Exit with the normal camera damping, using the same vertical FOV.
  if(serveView&&!serveViewWas)snap=true;
  serveViewWas=serveView;
  if (S.phase === 'menu') {
    const t = performance.now() / 9000; camPos.set(Math.sin(t) * 13, 5.5, Math.cos(t) * 13);
    camLook.set(0, .8, 0); fov = innerHeight > innerWidth ? 66 : 48;
  } else if (serveView) {
    const C=innerWidth/innerHeight>1.95?CAMC.lw:CAMC.l;
    camPos.set(0,26,31);camLook.set(0,0,.8);fov=C.fov;
  } else if (settings.cam === 'behind') {
    // Fixed long-lens broadcast camera, framed to match London Padel Club's court view (owner's choice): centred far
    // behind your baseline (6 m up, 13 m back, 25 deg lens) so the court fills the width with flat, TV-like perspective.
    // Wide phones (aspect > 1.95) get a slightly tighter lens so the court still fills the screen.
    const portrait = innerHeight > innerWidth, P = players.Player, inPlay = S.phase === 'rally' || S.phase === 'humanServe' || S.phase === 'serveWait';
    const C = portrait ? portraitCam(innerWidth / innerHeight) : (innerWidth / innerHeight > 1.95 ? CAMC.lw : CAMC.l), px = inPlay ? P.x : 0, bx = S.phase === 'rally' ? ball.x : 0, pz = inPlay ? clamp(P.z, 2, 10) : 8;
    camPos.set(px * C.fx + bx * C.bx, C.y, C.z + (pz - 8) * C.fz); camLook.set(px * C.fx * .6 + bx * C.bx, 0, C.lz);
    fov = C.fov;
  } else {
    fov = courtCamera(camPos, camLook, camera.aspect, settings.cam,
      S.phase === 'rally' ? ball.y : 0, ball.x, ball.z);
  }
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (snap) { camera.position.copy(camPos); camLookS.copy(camLook); camera.lookAt(camLookS); }
}
// Lowveld backdrop (owner's Big Five / escarpment painting): a screen-space background, as in a broadcast game with a
// fixed camera. The painting is scaled so its horizon and wildlife band sit above the far wall (seen through the
// glass), with mirrored copies filling wide screens; no extra geometry or draw calls.
const BACKDROP = { img: null, tex: null };
if (typeof Image !== 'undefined') { const im = new Image(); im.onload = () => { BACKDROP.img = im; drawBackdrop(); setTimeout(drawBackdrop, 1500); };
  im.onerror = () => { if (!im.dataset.f) { im.dataset.f = '1'; im.src = 'backdrop-lowveld.jpg'; } }; im.src = '__BACKDROP_SRC__'; }
function drawBackdrop() { const im = BACKDROP.img; if (!im) return;
  const w = Math.min(2048, Math.round(innerWidth * Math.min(devicePixelRatio || 1, 1.5))), h = Math.max(1, Math.round(w * innerHeight / innerWidth));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const v = new THREE.Vector3(0, 0, -COURT_Z).project(camera), yFloor = Math.max(h * .12, (1 - v.y) / 2 * h);
  const ih = yFloor / .7, iw = ih * im.width / im.height, top = yFloor - .85 * ih, x0 = (w - iw) / 2;
  const sky = g.createLinearGradient(0, 0, 0, Math.max(1, top + ih * .3)); sky.addColorStop(0, '#5a4a6e'); sky.addColorStop(1, '#e9a877');
  g.fillStyle = sky; g.fillRect(0, 0, w, h); const low = g.createLinearGradient(0, top + ih * .85, 0, h); low.addColorStop(0, '#1d1c10'); low.addColorStop(1, '#07090b'); g.fillStyle = low; g.fillRect(0, top + ih * .85, w, h);
  for (let k = -3; k <= 3; k++) { const x = x0 + k * iw; if (x > w || x + iw < 0) continue;
    g.save(); if (k % 2) { g.translate(x + iw, top); g.scale(-1, 1); g.drawImage(im, 0, 0, iw, ih); } else g.drawImage(im, x, top, iw, ih); g.restore(); }
  if (WEATHER.rain) { g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,.85)'; g.fillRect(0, 0, w, h);   // storm: grey it out
    g.globalCompositeOperation = 'multiply'; const st = g.createLinearGradient(0, 0, 0, h); st.addColorStop(0, '#3a4350'); st.addColorStop(.6, '#6b7480'); st.addColorStop(1, '#4a525c');
    g.fillStyle = st; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    g.strokeStyle = 'rgba(200,215,235,.18)'; g.lineWidth = Math.max(1, w / 900); const r = mulberry32(7); g.beginPath();   // far rain curtain
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, L = h * (.04 + r() * .05); g.moveTo(x, y); g.lineTo(x - L * .12, y + L); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  if (BACKDROP.tex) BACKDROP.tex.dispose(); BACKDROP.tex = t; scene.background = t; }
let backdropTimer = 0;
function resize() { const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
  if(renderer.userData?.qualityPixelBudget) renderer.setPixelRatio(qualityRenderRatio(renderer.userData.qualityPixelBudget,w,h));
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); setCamera(true);
  clearTimeout(backdropTimer); backdropTimer = setTimeout(drawBackdrop, 150); }
addEventListener('resize', resize); resize();
let last = performance.now(), acc = 0;
const STEP = 1 / 120;
function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = (now - last) / 1000, dt = Math.min(MAX_CATCHUP, rawDt); last = now;
  sampleRenderTiming(rawDt); liteTick(rawDt); rainTick(rawDt);
  if (PROF) { const t0 = performance.now(), pr0 = renderer.info.programs ? renderer.info.programs.length : 0; stepFrame(dt); const t1 = performance.now(); draw(dt); const t2 = performance.now(); renderer.render(scene, camera); const t3 = performance.now(); drawPreview(dt);
    const gap = now - PROF.prev; PROF.prev = now; const pr1 = renderer.info.programs ? renderer.info.programs.length : 0, i = PROF.n++ % PROF.N, vis = document.visibilityState === 'visible';
    PROF.gap[i] = gap; PROF.sim[i] = t1 - t0; PROF.anim[i] = t2 - t1; PROF.sub[i] = t3 - t2; PROF.vis[i] = vis ? 1 : 0; PROF.play[i] = inMatch() ? 1 : 0;
    if (pr1 !== pr0) PROF.mark.push([Math.round(now), 'shaders+' + (pr1 - pr0)]); if (S.slowmo > 0 || S.hitstop > 0) PROF.mark.push([Math.round(now), 'timescale']);
    if (gap > 60 || t3 - t0 > 30) PROF.slow.push({ at: Math.round(now), gap: Math.round(gap), logic: Math.round(t1 - t0), draw: Math.round(t2 - t1), render: Math.round(t3 - t2), newShaders: pr1 - pr0, phase: S.phase, vis });
    if (PROF.slow.length > 400) PROF.slow.shift(); if (PROF.mark.length > 400) PROF.mark.shift(); return; }
  stepFrame(dt);
  draw(dt); renderer.render(scene, camera); drawPreview(dt);
}
// ?prof in the address: record slow frames and what they spent time on (testing only, off by default)
const PROF = /[?&]prof\b/.test(location.search) ? (window.__prof = { prev: performance.now(), slow: [], mark: [], n: 0, N: 7200,
  gap: new Float32Array(7200), sim: new Float32Array(7200), anim: new Float32Array(7200), sub: new Float32Array(7200), vis: new Uint8Array(7200), play: new Uint8Array(7200),
  reset() { this.n = 0; this.slow.length = 0; this.mark.length = 0; this.prev = performance.now(); },
  // frame-interval report for visible in-match frames; hidden-tab gaps reported separately
  report() { const n = Math.min(this.n, this.N), g = [], seg = { sim: [], anim: [], sub: [] }; let hidden = 0, ms = 0;
    for (let k = 0; k < n; k++) { if (!this.play[k]) continue; if (!this.vis[k]) { hidden = Math.max(hidden, this.gap[k]); continue; } g.push(this.gap[k]); ms += this.gap[k]; seg.sim.push(this.sim[k]); seg.anim.push(this.anim[k]); seg.sub.push(this.sub[k]); }
    const q = (a, p) => { if (!a.length) return 0; const b = Float32Array.from(a).sort(); return +b[Math.min(b.length - 1, Math.floor(p * b.length))].toFixed(1); }, mins = ms / 60000 || 1;
    return { frames: g.length, activeMinutes: +mins.toFixed(2), p50: q(g, .5), p95: q(g, .95), p99: q(g, .99), max: q(g, 1), over50PerMin: +(g.filter(x => x > 50).length / mins).toFixed(1), over100PerMin: +(g.filter(x => x > 100).length / mins).toFixed(1), over400PerMin: +(g.filter(x => x > 400).length / mins).toFixed(1),
      longestHiddenGap: Math.round(hidden), simP95: q(seg.sim, .95), animP95: q(seg.anim, .95), submitP95: q(seg.sub, .95), markers: this.mark.slice(-20) }; } }) : null;
if (PROF) document.addEventListener('visibilitychange', () => PROF.mark.push([Math.round(performance.now()), 'visibility:' + document.visibilityState]));
// One frame of game time. Hitstop and slow-motion are short effects measured in real
// seconds: they tick down exactly once per frame, only while a match is running, and
// can never go negative or NaN (a commented-out decrement once left the game at 4% speed).
function timeScale() {
  const h = S.hitstop > 0 ? S.hitstop : 0, m = S.slowmo > 0 ? S.slowmo : 0;
  return h > 0 ? .04 : m > 0 ? 1 - .55 * Math.min(1, m / .22) : 1;
}
function tickEffects(realDt) {
  const remain = t => { const n = (+t || 0) - realDt; return n > 1e-9 ? n : 0; };
  S.hitstop = remain(S.hitstop); S.slowmo = remain(S.slowmo);
}
// Fixed-timestep simulation: the game always advances in 1/120 s steps, whatever the frame rate,
// so the same seed and inputs give the same match at 5 fps or 144 fps. Real time is accumulated
// (bounded to 0.25 s so a stall or backgrounding never fast-forwards a rally) and at most 30 steps
// run per frame (no spiral of death on slow devices: the game slows down instead).
const FIXED = 1 / 120, MAX_CATCHUP = .25, MAX_STEPS = 30;
let simAcc = 0, STEP_HOOK = null;   // STEP_HOOK: test-only, called once per fixed step (scripted inputs)
function stepFrame(dt) {
  if (!(dt > 0) || !isFinite(dt)) return;
  netTick(dt); if (NET.role === 'guest' && NET.started) { if (inMatch() && !S.paused) netGuestFrame(dt); if (S.callT > 0) { S.callT -= dt; if (S.callT <= 0) $('call').classList.remove('show'); } return; }   /* play a friend: the guest shows the host's match */
  autoQuality(dt);                                       // settles the quality level on the menu (never changes it mid-match)
  if (S.paused || !inMatch()) { simAcc = 0; return; }
  simAcc = Math.min(simAcc + dt, MAX_CATCHUP);
  let n = 0;
  while (simAcc >= FIXED && n < MAX_STEPS && !S.paused && inMatch()) {
    if (STEP_HOOK) STEP_HOOK();
    const sc = timeScale(); tickEffects(FIXED);
    update(FIXED * S.lvl.time * sc, FIXED); simAcc -= FIXED; n++;
  }
  netHostTick(dt);
}
function update(dt, realDt) {
  if (S.callT > 0) { S.callT -= realDt; if (S.callT <= 0) $('call').classList.remove('show'); }
  input.swingT = Math.max(0, input.swingT - dt); input.contraT=Math.max(0,(input.contraT||0)-dt); if(S.phase!=='rally'||S.rally.lastHit!=='C') input.contraT=0; S.simT += dt;
  computeHumanContact(); stickTick(); proTick(); refreshServeTactics(); refreshContra(); diagTick(dt);
  { const P = players.Player; if (input.swingT > 0 && S.hc && S.hc.ttc <= .17 && P.swing <= 0 && S.phase === 'rally') { P.swing = .32; P.swingType = S.hc.type; } }
  if (S.phase === 'serveWait') {
    if (S.pendingServe && S.server==='Player' && servePositionReady(players.Player)) {
      const mode=S.pendingServe; S.pendingServe=null;
      if(mode==='manual') startToss(); else input.tap=true;
    }
    if ((pro() || stick()) && S.server !== 'Player' && (S.autoServe -= realDt) <= 0 && !(stick() && (GS.mode === 'walk' || input.joyId !== null))) input.tap = true;
    if (input.tap) { input.tap = false; if (S.server === 'Player') { if (!servePositionReady(players.Player)) { S.pendingServe=null; prompt('Move behind the service line on your side to serve'); } else { S.pendingServe=null; S.phase = 'humanServe'; S.wait = stick() && input.swId !== null ? 4 : .35; if (!stick() || input.swId === null) S.toss = { t: 0, auto: true }; } } else { S.phase = 'aiServe'; S.wait = .55; prompt(''); } }
  } else if (S.phase === 'humanServe') { S.wait -= realDt; if (!(S.toss && S.toss.auto) && (input.swId === null || S.wait <= 0)) doServe();
  } else if (S.phase === 'aiServe') { S.wait -= dt; if (netHoldServe(dt)) S.wait = Math.max(S.wait, .01); if (S.goldenAsk && (S.goldenT -= dt) <= 0) goldenPick('Player'); if (S.wait <= 0 && !S.toss) { const srv=players[S.server]; const near = !srv.target || Math.hypot(srv.x-srv.target[0],srv.z-srv.target[1]) < (australianServe() ? .16 : .3); if (!S.goldenAsk && servePositionReady(srv) && (near || S.wait < -2.5) && (allBackOnCourt() || S.wait < -8)) S.toss = { t: 0, auto: true }; } }   /* nobody serves while a player is still outside the court after a run-out (tester report 26 Dec) */
  if (S.mode === 'drill') drillTick(dt, realDt);
  if (['rally', 'after', 'between', 'over', 'drillWait'].includes(S.phase) && !(S.mode === 'drill' && D && D.park)) {   // tutorial run-to-spot: ball parked
    acc += dt; while (acc >= STEP) { acc -= STEP; const evs = []; ball.px = ball.x; ball.py = ball.y; ball.pz = ball.z; stepBall(ball, STEP, evs); if (evs.length) { if (S.phase === 'rally' || S.phase === 'after') ballImpactEvents(evs); rules(evs); if (evs.some(e => e.t !== 'cross')) replan(); } bodyShot();
      if (S.phase === 'rally') tryHits(); }
  } else acc = 0;
  planT -= dt; if (planT <= 0) { plan(); planT = .18; }
  movePlayers(dt); separateTeammates(dt); aiPreSwing();
  if (S.phase === 'after') { S.wait -= dt; if (S.wait <= 0) afterRally(); }
  else if (S.phase === 'between') { S.wait -= realDt; if (S.wait <= 0) newPoint(); }
  else if (S.phase === 'over') { S.wait -= realDt; if (S.wait <= 0) { S.phase = 'done'; S.mode === 'drill' ? finishDrill() : finishMatch(); } }
  if (S.phase === 'serveWait' && S.server === 'Player' && (!pro() || PRO.id !== null || !mobile)) moveServeAim(realDt);
  if (['serveWait', 'aiServe', 'humanServe'].includes(S.phase)) {
    const srv = players[S.server], t = S.simT, rs = (srv.team === 'P' ? 1 : -1) * (srv.mesh && srv.mesh.lefty ? -1 : 1), fw = srv.team === 'P' ? -1 : 1;
    let y = .9 + Math.sin(t * 2) * .015, lat = -.3, fo = .34, fire = false;          // ball held in the free hand, not the racket hand
    if (S.toss) { const T = S.toss.t += srv.human ? realDt : dt, k = clamp(T / .3, 0, 1); lat = lerp(-.3, .38, k); fo = lerp(.34, .5, k);   // dropped in front, on the racket side
      if (T < .43) y = Math.max(.06, .95 - 4.905 * T * T);                                      // drop
      else { const tb = T - .43; y = .06 + 4.0 * tb - 4.905 * tb * tb; if (!S.toss.b) { S.toss.b = 1; sfx('bounce', .6); }   // bounce up to about waist height
        if (S.toss.queued && tb > .25) { const q = S.toss.queued; S.toss.queued = null; simpleServe(q[0], q[1], q[2]); }   // clears S.toss
        if (!S.toss) { Object.assign(ball, { x: srv.x + rs * lat, z: srv.z + fw * fo, y, vx: 0, vy: 0, vz: 0, out: false }); return; }
        if (S.toss.auto && tb > .1 && !S.toss.sw) { S.toss.sw = 1; srv.swing = .32; srv.swingType = 'serve'; }     // start the underhand swing as the ball comes up
        if (S.toss.auto && tb >= .3) fire = true;
        if (!S.toss.auto && y < .06 && tb > .5) { S.toss = null; y = .9; prompt(serveHelp(!!S.faults)); } } }
    srv.holdBall = !(srv.swing > 0);                                  // racket stays low through the bounce until the swing
    Object.assign(ball, { x: srv.x + rs * lat, z: srv.z + fw * fo, y, vx: 0, vy: 0, vz: 0, out: false });
    if (fire) { S.tossY = y; doServe(); }
  }
}
const BALL_HAND = new THREE.Vector3(), BALL_OFF = new THREE.Vector3();
function draw(dt) {
  fxDraw(); // display-time effect, not a fixed simulation step
  // When the current display frame contains a rally hit, show the ball and the
  // striking player at the same recorded instant once. The live simulation is
  // never paused or moved backwards; stale events after stalls are not replayed.
  const hitter = S.phase === 'rally' && players[S.rally.hitter], rig = hitter && hitter.mesh && hitter.mesh.J;
  const service = hitter && rig && rig.real && MOTION_LAYER && rig.act.serve_procedural && S.lastKind === 'serve' && S.rally.shots === 0 && hitter.visualServe;
  const hit = service || (hitter && hitter.visualHit), age = hit ? S.simT - hit.simT : Infinity;
  const sampled = hit && rig && rig.real && (service ? rig.seenServe !== hit : rig.seenHit !== hit) && age >= 0 && age < .040 &&
    Math.hypot(ball.x - hit.x, ball.y - hit.y, ball.z - hit.z) < .75 && !ball.out;
  let bx = sampled ? hit.x : ball.x, by = sampled ? hit.y : ball.y, bz = sampled ? hit.z : ball.z;
  ballMesh.position.set(bx, by, bz);
  { // Before the toss the ball sits in the server's free hand (render only; the simulation keeps its own hold point)
    const srv = ['serveWait', 'aiServe', 'humanServe'].includes(S.phase) && !S.toss && players[S.server], fh = srv && srv.mesh && srv.mesh.J && srv.mesh.J.freeHand;
    if (fh && srv.holdBall) { const ff = srv.mesh.J.freeFinger || fh; ff.updateWorldMatrix(true, false); fh.updateWorldMatrix(true, false); BALL_HAND.setFromMatrixPosition(fh.matrixWorld); BALL_OFF.setFromMatrixPosition(ff.matrixWorld); ballMesh.position.copy(BALL_HAND).lerp(BALL_OFF, .7); ballMesh.position.y -= .035; /* in the palm */ bx = ballMesh.position.x; bz = ballMesh.position.z; } }
  blob.position.set(bx, .007, bz); blob.material.opacity = clamp(.5 - by * .08, .12, .5); blob.scale.setScalar(1 + by * .15);
  const showBall = inMatch(); ballMesh.visible = showBall; blob.visible = showBall && Math.abs(ball.x) < (OUTSIDE_PLAY?RUNOFF_X:COURT_X+1.4) && Math.abs(ball.z) < COURT_Z + 1.4;
  fxTick(dt);
  if ((S.phase === 'rally' || S.phase === 'after') && showBall) { trailPush(bx, by, bz, dt); trailDraw(camera.position, S.superT > 0); } else if (RIB.n) trailReset();
  if (assistedSwipe()) { reticle.visible = false; boxHL.visible = false; }   // swipe play: no serve target or box marks
  shotBarTick();
  for (const p of Object.values(players)) {
    if (!p.mesh) continue;
    const g = p.mesh.g; g.position.set(p.x, 0, p.z); if (p.mesh.J.youArrow) { p.mesh.J.youArrow.position.y = 2.35 + Math.sin(performance.now() / 220) * .08; p.mesh.J.youArrow.visible = S.mode === 'match' && inMatch(); }
    { // Turn and run (render only): retreating fast for a lob, a person turns and runs back over his shoulder
      // instead of a fast tiny-step backpedal. Turns back square before the stroke, which sets its own facing.
      const J = p.mesh.J, back = p.vz * (p.team === 'P' ? 1 : -1), side = Math.abs(p.vx), stroke = p.prep || p.swing > 0 || (p.human && S.hc && S.hc.ttc < .45);
      // Owner 28 Dec "players stagger": the old version eased 40% of the gap per frame (up to 70 degrees in one frame) and flipped
      // sides whenever the ball crossed the player, so the body snapped and the legs flickered between jog, shuffle and backpedal.
      // Now: start only on a real retreat, stop with hysteresis, keep the chosen side, and turn at a human rate (about 0.4 s).
      const go = S.phase === 'rally' && !stroke && (J.turnOn ? back > 1.6 : back > 2.6 && back > side * .8);
      if (go && !J.turnOn) J.turnSide = (ball.x > p.x ? -1 : 1) * (p.team === 'P' ? 1 : -1);
      J.turnOn = go; const want = go ? J.turnSide * 2.6 : 0, cur = J.turnFx || 0, maxStep = dt * (want ? 6.5 : 8.5);
      J.turnFx = cur + clamp(want - cur, -maxStep, maxStep); if (!want && Math.abs(J.turnFx) < .01) J.turnFx = 0; }
    g.rotation.y = (p.yaw != null ? p.yaw : (p.team === 'P' ? Math.PI : 0)) + (p.mesh.J.yawFx || 0) + (p.mesh.J.turnFx || 0);   // facing comes from the simulation
    g.rotation.x = 0; g.rotation.z = 0;
    if (p.dance && S.phase === 'between' && Math.hypot(p.vx || 0, p.vz || 0) < .25) { const t = p.danceT = (p.danceT || 0) + dt;   // render only, and only standing still:
      // a dance while walking read as stumbling (owner 28 Dec, "players stagger"). Gentle bounce and a side sway, no body twist.
      const fade = Math.min(1, t / .2), spin = p.dance === 'spin' ? Math.min(1, t / .8) : 1, e = spin * spin * (3 - 2 * spin);
      if (spin < 1) { g.rotation.y += e * Math.PI * 2; g.position.y = Math.sin(spin * Math.PI) * .18; }
      else { const k = t - (p.dance === 'spin' ? .8 : 0); g.position.y = Math.abs(Math.sin(k * 8)) * .045 * fade; g.rotation.z = Math.sin(k * 8) * .07 * fade; } }
    else if (p.dance && S.phase !== 'between') p.dance = null;
    else if (p.dance) p.danceT = Math.max(p.danceT || 0, p.dance === 'spin' ? .8 : 0);   // walking: pause the dance, never restart a spin mid-walk
    if (p.flinch > 0) g.rotation.x = -.32 * Math.min(1, p.flinch / .35);   // body shot: rocks back
    if (p.slip > 0) { const k = Math.min(1, p.slip / .35);
      if (p.slipHit) { const j = Math.min(1, (.75 - Math.min(.75, p.slip)) * 8) * k;   /* slammed into it: body jolts back off the net/glass, knees buckle, no sinking into it */
        g.rotation.x = (p.slipHit === 'net' ? .28 : -.28) * j * (p.team === 'P' ? 1 : -1) * (p.slipHit === 'side' ? 0 : 1); g.rotation.z = p.slipHit === 'side' ? -Math.sign(p.x) * (p.team === 'P' ? 1 : -1) * .3 * j : 0; g.position.y = -.22 * j; }
      else { g.rotation.z = (p.slipSide || 1) * .95 * k; g.rotation.x = -.25 * k; g.position.y = -.38 * k; } }   // rain: feet go, body tips
    if (!inMatch()) { p.vx = p.vz = 0; }
    animatePlayer(p, dt);
  }
  const hc = S.hc, P = players.Player;
  approach.visible = !!(hc && S.phase === 'rally' && hc.ttc < 1.1 && inMatch());
  if (approach.visible) { const d = hc.ttc - LEAD; approach.scale.setScalar(.5 + .65 * clamp(d / .68, 0, 1)); approach.position.set(P.x, .015, P.z);
    approach.material.color.set(Math.abs(d) <= .06 ? 0xd8f23a : 0xb8d8ed); approach.material.opacity = Math.abs(d) <= .06 ? .95 : .44 + .22 * (1 - clamp(d / .68, 0, 1)); }
  setCamera(false); camera.position.lerp(camPos, 1 - Math.exp(-dt * 5)); camLookS.lerp(camLook, 1 - Math.exp(-dt * 5)); camera.lookAt(camLookS);
  drawServePin();
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt);
}
// timing meter: a ring that shrinks onto your marker; press when they meet
const approach = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 40), new THREE.MeshBasicMaterial({ color: 0xf3f6fb, transparent: true, opacity: .7, depthWrite: false }));
approach.rotation.x = -Math.PI / 2; approach.visible = false; scene.add(approach);
// rendering quality: auto steps down on slow phones
// dyn: players and ball cast real-time shadows (high only). Medium and low draw the static shadows once and give
// players and ball soft contact shadows instead, which removes the whole per-frame shadow pass (about a third of
// the draw calls with realistic players) on laptops with integrated graphics and on phones.
const QUAL = {
  high:{pr:mobile?3.5:2.5,pixels:mobile?3400000:8300000,sh:mobile?1024:2048,shadows:true,dyn:!mobile},
  medium:{pr:mobile?3:2,pixels:mobile?3200000:4200000,sh:1024,shadows:true,dyn:false},
  low:{pr:1.5,pixels:mobile?1250000:2100000,sh:512,shadows:true,dyn:false}
};
function renderRatio(q,w=innerWidth,h=innerHeight){
  return Math.min(devicePixelRatio||1,q.pr,Math.sqrt(q.pixels/Math.max(1,w*h)));
}
function dynShadows() { return typeof qLevel === 'undefined' || !qLevel || !QUAL[qLevel] || QUAL[qLevel].dyn; }
let qLevel = null, qFrames = 0, qTime = 0;
// Mobile clarity scales only the drawing buffer, not physics, models, shaders
// or shadows. The high/Sharp option is a static-shadow native-density A/B.
const SHARP_MOBILE=mobile&&/[?&]sharp=1(?:&|$)/.test(location.search);
const Q_STEPS=[1.5,1.75,2,2.25,2.5,2.75,3,3.25,3.5];
let qAutoIndex=2,qPendingIndex=null,qLastChange=-Infinity;
const Q_TIMING={n:0,total:0,over20:0,over33:0,over50:0,wall:0,fps:0,last:{fps:0,over20:0,over33:0,over50:0,n:0}};
function qualityRenderRatio(q,w=innerWidth,h=innerHeight){
  const limit=renderRatio(q,w,h), base=mobile&&settings.quality==='auto'&&!SHARP_MOBILE?Math.min(limit,Q_STEPS[qAutoIndex]):limit;
  return Math.max(.5,base*((LITE_RES||[1])[liteLevel()]||1));
}
// Self-adjusting graphics (owner 28 Dec, "how does Netflix do it?"): during rallies the game watches its own frame rate. When a device
// cannot keep up it steps detail down between points (never mid-rally), and back up when it copes again. Level 0 is the full picture.
//   1: 85% resolution, crowd animates less often · 2: 72% resolution, crowd and floodlight glow still · 3: 60% resolution, no seat detail
// Only with Graphics on Auto. The level is remembered on the device so the next match starts where this one settled.
var LITE_RES=[1,.85,.72,.6];   // var: resize() can run before this line
var LITE={level:(()=>{try{const r=localStorage.getItem('padel3d.lite');if(r===null)return null;const v=+r;return v>=0&&v<=3?v|0:0;}catch(e){return 0;}})(),n:0,t:0,slow:0,pending:null,since:0,good:0};
function liteLevel(){ return LITE&&settings.quality==='auto'?LITE.level:0; }
function applyLite(){ const L=liteLevel();
  if(typeof CROWD!=='undefined'){CROWD.frozen=L>=2;}
  // owner 28 Dec stutter on Intel HD 620: the four players are most of the picture's cost, and each one is drawn a
  // second time for its shadow. From level 1 players stop casting shadows (court, glass and the ground rings stay).
  scene.traverse(o=>{ if(o.isMesh&&o.userData.caster){ if(o.userData.castWas===undefined)o.userData.castWas=o.castShadow; o.castShadow=L>=1?false:o.userData.castWas; } });
  renderer.shadowMap.needsUpdate=true;
  scene.traverse(o=>{ if(o.name==='arena-flood-glow')o.visible=L<2; if(o.name==='arena-seat-cushions'||o.name==='arena-seat-backs')o.visible=L<3; });
  const q=renderer.userData?.qualityPixelBudget; if(q)renderer.setPixelRatio(qualityRenderRatio(q));
  richFx();
  try{localStorage.setItem('padel3d.lite',String(LITE.level));}catch(e){} }
// ---- Rich graphics (owner 31 Dec, from the "name the technique" videos): only on strong devices — high quality and the
// self-adjusting graphics at full level. Everything is set up once and switched by intensity/opacity/scale, so turning it
// on or off never recompiles a shader mid-match.
//  1. Turf sheen: a second court layer that adds only light — the low sun glints off the fibres (procedural normal map).
//  2. Kit fabric: a fine knit normal map so shirts and shorts catch the light instead of looking printed flat.
//  3. Bounced light: a soft court-coloured light from below fills the players' undersides, as the turf does in a real hall.
//  4. Floodlight glow: bigger, brighter halos on the stadium lights.
const RICH = { on: null };
const fibreNormal = canvasTex(512, 512, (g, w, h) => {
  const img = g.createImageData(w, h), d = img.data, rnd = mulberry32(0x46494252);
  for (let i = 0; i < w * h; i++) { d[i * 4] = 128; d[i * 4 + 1] = 128; d[i * 4 + 2] = 255; d[i * 4 + 3] = 255; }
  for (let k = 0; k < 26000; k++) {   // short tilted blades: each one bends the surface a little in its own direction
    const x = rnd() * w | 0, y = rnd() * h | 0, len = 2 + rnd() * 4 | 0, nx = 128 + (rnd() - .5) * 150 | 0, ny = 128 + (rnd() - .5) * 150 | 0;
    for (let j = 0; j < len; j++) { const yy = (y + j) % h, i = (yy * w + x) * 4; d[i] = nx; d[i + 1] = ny; d[i + 2] = 225; }
  }
  g.putImageData(img, 0, 0);
});
fibreNormal.wrapS = fibreNormal.wrapT = THREE.RepeatWrapping; fibreNormal.repeat.set(10, 20);
const turfSheen = new THREE.Mesh(court.geometry, new THREE.MeshStandardMaterial({ color: 0x000000, roughness: .5, metalness: 0, normalMap: fibreNormal,
  normalScale: new THREE.Vector2(.7, .7), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
turfSheen.name = 'turf-sheen'; turfSheen.rotation.x = -Math.PI / 2; turfSheen.position.y = .001; turfSheen.renderOrder = 1; turfSheen.visible = false; scene.add(turfSheen);
const bounce = new THREE.DirectionalLight(0x3d7dff, 0); bounce.name = 'court-bounce'; bounce.position.set(0, -6, 2); scene.add(bounce); scene.add(bounce.target);
function richFx() {
  const on = qLevel === 'high' && !(liteLevel() >= 1);   // phones and weak laptop chips run Medium by default, so this is strong devices (or a player who picks High)
  if (RICH.on === on) return; RICH.on = on;
  turfSheen.visible = on || (WEATHER.rain && !(liteLevel() >= 2)); bounce.intensity = on ? .55 : 0;
  scene.traverse(o => {
    if (o.name === 'arena-flood-glow') { o.scale.setScalar(on ? 3.6 : 2.4); o.material.opacity = on ? 1 : .85; }
    if (o.isMesh && o.material && o.material.userData && o.material.userData.kitFabric) o.material.normalScale.setScalar(on ? .6 : 0);
  });
}
window.__rich = RICH;
// ---- Rain (owner 31 Dec). Players who cut hard at speed on the wet turf can slip: they slide on in the old direction for
// about half a second and can't swing; near the side or back glass they slide into it (thud, crowd "ooh"). Same rule for
// everyone, the computer players too. The ball skids low off the wet turf (stepBall). Visuals: falling rain, a darker,
// shinier court, a duller sky and the sound of rain.
function rainSlip(p, dt) {
  if (!WEATHER.rain || S.phase !== 'rally' || !(dt > 0)) { p.pvx = p.vx; p.pvz = p.vz; return; }
  if (p.slip > 0) {
    if (p.slipHit) { p.vx = p.vz = 0; return; }                          // pressed against the net or glass: no more sliding
    const f = p.slip / .9; p.vx = p.slipVx * f; p.vz = p.slipVz * f;
    // The same limits movePlayers clamps to: .3 m from the glass, .5 m from the net. Sliding into one is a collision,
    // not a body sinking into it: he stops dead, the glass ripples where he hit (or the net bulges), "Ouch!".
    const s = p.team === 'P' ? 1 : -1, nx = p.x + p.vx * dt, nz = p.z + p.vz * dt, back = COURT_Z - .3;
    let hit = null, vn = 0;
    if (Math.abs(nx) >= COURT_X - .3 && p.vx * nx > 0) { hit = 'side'; vn = Math.abs(p.vx); }
    else if (nz * s >= back && p.vz * s > 0) { hit = 'back'; vn = Math.abs(p.vz); }
    else if (nz * s <= .5 && p.vz * s < 0) { hit = 'net'; vn = Math.abs(p.vz); }
    if (hit && vn > 1.2) slipImpact(p, hit, vn);
    return; }
  // Compare the run direction with where he was heading about a quarter of a second ago (smoothed), so a sharp cut
  // registers even though the velocity itself turns over several frames.
  const k = Math.min(1, dt * 4); p.svx = (p.svx ?? p.vx) + (p.vx - (p.svx ?? p.vx)) * k; p.svz = (p.svz ?? p.vz) + (p.vz - (p.svz ?? p.vz)) * k;
  const sp0 = Math.hypot(p.svx, p.svz), sp1 = Math.hypot(p.vx, p.vz);
  if (sp0 > 3.2 && !(p.slipCD > 0)) {
    const cos = sp1 > .4 ? (p.svx * p.vx + p.svz * p.vz) / (sp0 * sp1) : -1;   // a hard stop counts as a full cut
    if (cos < .3 && Math.random() < dt * (p.human ? .9 : .7)) {   // now and then a hard cut or stop at speed on wet turf ends in a slip (a few a match)
      p.slip = .9; p.slipCD = 7; p.slipBang = false; p.slipVx = p.svx; p.slipVz = p.svz;
      p.slipHit = null; p.slipSide = Math.sign(p.slipVx * (p.team === 'P' ? 1 : -1)) || (Math.random() < .5 ? -1 : 1);
      if (Math.abs(p.x) > COURT_X - 1.7) p.slipSide = -Math.sign(p.x) * (p.team === 'P' ? 1 : -1);   // near the side glass he goes down towards the court, never through the glass p.vx = p.slipVx; p.vz = p.slipVz; sfx('squeak', 1);
      rainSplash(p.x, p.z, 1.1); rainSplash(p.x + p.svx * .1, p.z + p.svz * .1, .8);   // water sprays up
      call(p.human ? 'Slip!' : (p.name || 'They') + ' slipped!', '', .9);
      S.stats && (S.stats.slips = (S.stats.slips || 0) + 1); } }
  p.pvx = p.vx; p.pvz = p.vz;
}
function slipImpact(p, hit, vn) {
  const s = p.team === 'P' ? 1 : -1, k = clamp(vn / 6, .35, 1.1);
  p.slipHit = hit; p.slip = Math.max(p.slip, .75); p.vx = p.vz = 0; p.slipVx = p.slipVz = 0;   // stops dead, stays against it a moment, then gets up
  if (hit === 'side') { p.x = Math.sign(p.x) * (COURT_X - .3); try { glassFlash(Math.sign(p.x) * (COURT_X - .025), 1.05, p.z, false, k); } catch (e) {} sfx('glass', .6 + .4 * k); }
  else if (hit === 'back') { p.z = s * (COURT_Z - .3); try { glassFlash(p.x, 1.05, s * (COURT_Z - .025), true, k); } catch (e) {} sfx('glass', .6 + .4 * k); }
  else { p.z = s * .5; NETBUMP.t = 0; NETBUMP.x = p.x; NETBUMP.dir = -s; NETBUMP.k = k; sfx('mesh', .9); }
  sfx('groan', .8); ouch();
  rainSplash(p.x, p.z, 1);
  call(p.human ? (hit === 'net' ? 'Into the net! Ouch!' : 'Into the glass! Ouch!') : (p.name || 'They') + (hit === 'net' ? ' slid into the net!' : ' slid into the glass!'), '', 1.4);
  S.stats && (S.stats.slipHits = (S.stats.slipHits || 0) + 1);
}
// "Ouch!": a short spoken cry (the device's own voice, no download), only with sound on.
function ouch() { if (!settings.sound || !('speechSynthesis' in window)) return;
  try { const u = new SpeechSynthesisUtterance(LANG === 'es' ? '¡Ay!' : 'Ouch!'); u.rate = 1.35; u.pitch = 1.25; u.volume = 1; u.lang = LANG === 'es' ? 'es-ES' : 'en-GB'; speechSynthesis.speak(u); } catch (e) {} }
// The net bulges where a player slid into it and swings back (net and tape move together).
const NETBUMP = { t: 9, x: 0, dir: 1, k: 1 };
function netBumpTick(dt) { if (NETBUMP.t > 1.2) { if (net.position.z) { net.position.z = tape.position.z = 0; } return; }
  NETBUMP.t += dt; const t = NETBUMP.t, off = NETBUMP.dir * .14 * NETBUMP.k * Math.exp(-t * 4) * Math.cos(t * 17);
  net.position.z = off; tape.position.z = off * .6; }
const RAIN = { mesh: null, n: 0, t: 0, src: null, u: { uTime: { value: 0 } } };
// Rain is drawn on the GPU: one mesh of soft, slanted streaks that face the camera, and one mesh of splashes (a ring
// plus a little crown of droplets) that pop up all over the court. The shaders move them, so the CPU does nothing per frame.
function rainSetup() {
  if (!WEATHER.rain || RAIN.mesh) return;
  const lite = mobile || weakGPU, n = lite ? 1400 : 3000, rnd = mulberry32(0x5241494e);
  // streaks: 4 vertices per drop; aBase = start position, aSeed = speed/length variation, aCorner = quad corner
  const base = new Float32Array(n * 12), corner = new Float32Array(n * 8), seed = new Float32Array(n * 4), idx = [];
  for (let i = 0; i < n; i++) { const x = (rnd() - .5) * 24, z = (rnd() - .5) * 36 - 2, y = rnd() * 12, sd = rnd();
    for (let k = 0; k < 4; k++) { base.set([x, y, z], i * 12 + k * 3); seed[i * 4 + k] = sd; }
    corner.set([-1, 0, 1, 0, 1, 1, -1, 1], i * 8); const o = i * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(base, 3)); g.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1)); g.setIndex(idx);
  RAIN.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: RAIN.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aCorner; attribute float aSeed; uniform float uTime; varying vec2 vC; varying float vA;
      void main(){ vec3 p = position; float sp = 11.0 + aSeed * 6.0; p.y = mod(p.y - uTime * sp, 12.0); p.x += (12.0 - p.y) * .06;
        float len = .45 + aSeed * .5; vec3 toCam = normalize(cameraPosition - p); vec3 right = normalize(cross(vec3(0.0,1.0,0.0), toCam));
        p += right * aCorner.x * (.012 + aSeed * .01) + vec3(.03, 1.0, 0.0) * aCorner.y * len;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; vC = aCorner;
        float d = -mv.z; vA = smoothstep(1.0, 4.0, d) * (1.0 - smoothstep(22.0, 40.0, d)) * (.35 + .4 * aSeed); }`,
    fragmentShader: `varying vec2 vC; varying float vA; void main(){ float a = (1.0 - abs(vC.x)) * smoothstep(0.0, .35, vC.y) * (1.0 - smoothstep(.6, 1.0, vC.y));
      gl_FragColor = vec4(vec3(.78, .85, 1.0) * a * vA, 1.0); }` }));
  RAIN.mesh.name = 'rain'; RAIN.mesh.frustumCulled = false; scene.add(RAIN.mesh);
  // splashes: each slot replays every .5 s at a new random spot on the court (hash of slot + cycle)
  const sn = lite ? 160 : 360, sb = new Float32Array(sn * 4 * 3), sc = new Float32Array(sn * 8), ss = new Float32Array(sn * 4), si = [];
  for (let i = 0; i < sn; i++) { for (let k = 0; k < 4; k++) ss[i * 4 + k] = i; sc.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8); const o = i * 4; si.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sb, 3)); sg.setAttribute('aCorner', new THREE.BufferAttribute(sc, 2));
  sg.setAttribute('aSlot', new THREE.BufferAttribute(ss, 1)); sg.setIndex(si);
  RAIN.u.uCourt = { value: new THREE.Vector2(COURT_X, COURT_Z) };
  RAIN.splash = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: RAIN.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aCorner; attribute float aSlot; uniform float uTime; uniform vec2 uCourt; varying vec2 vC; varying float vT;
      float h(float n){ return fract(sin(n) * 43758.5453); }
      void main(){ float ph = h(aSlot * 1.7); float c = uTime * 2.0 + ph; float cyc = floor(c); vT = fract(c);
        vec3 p = vec3((h(aSlot * 3.1 + cyc * 7.7) - .5) * 2.0 * uCourt.x, .015, (h(aSlot * 5.3 + cyc * 3.9) - .5) * 2.0 * uCourt.y);
        float r = .08 + vT * .26; p.x += aCorner.x * r; p.z += aCorner.y * r;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); vC = aCorner; }`,
    fragmentShader: `varying vec2 vC; varying float vT; void main(){ float d = length(vC); float ring = smoothstep(.65, .85, d) * (1.0 - smoothstep(.85, 1.0, d));
      float dots = 0.0; float an = atan(vC.y, vC.x); dots = step(.82, fract(an * 1.27)) * smoothstep(.2, .5, d) * (1.0 - smoothstep(.55, .7, d)) * (1.0 - smoothstep(0.0, .45, vT)) * 1.6;
      float a = (ring * .9 + dots) * (1.0 - vT) * (1.0 - vT); if (a < .01) discard; gl_FragColor = vec4(vec3(.8, .88, 1.0) * a, 1.0); }` }));
  RAIN.splash.name = 'rain-splash'; RAIN.splash.frustumCulled = false; RAIN.splash.renderOrder = 2; scene.add(RAIN.splash);
  // event splashes (ball bounce, slips, footsteps): a small pool of crown sprites
  const crown = canvasTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); const r = mulberry32(3);
    for (let i = 0; i < 26; i++) { const an = Math.PI * (.08 + .84 * r()), L = h * (.25 + r() * .3), x = w / 2 + Math.cos(an) * L * .9, y = h * .95 - Math.sin(an) * L;
      const gr = c.createRadialGradient(x, y, 0, x, y, 4 + r() * 4); gr.addColorStop(0, 'rgba(235,243,255,.95)'); gr.addColorStop(1, 'rgba(235,243,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); }
    const gl = c.createRadialGradient(w / 2, h * .95, 0, w / 2, h * .95, w * .45); gl.addColorStop(0, 'rgba(220,235,255,.5)'); gl.addColorStop(1, 'rgba(220,235,255,0)'); c.fillStyle = gl; c.fillRect(0, h * .7, w, h * .3); });
  RAIN.crowns = []; for (let i = 0; i < 24; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: crown, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.center.set(.5, .05); sp.visible = false; sp.userData.t = 9; scene.add(sp); RAIN.crowns.push(sp); }
  court.material.color.setRGB(.62, .67, .8);                           // wet turf reads darker
  turfSheen.material.roughness = .5; turfSheen.material.normalScale.set(.8, .8); turfSheen.material.opacity = .45; turfSheen.material.transparent = true; turfSheen.visible = true;
  hemi.intensity *= .92;                                                // the court lights stay on: players keep their shape and colour
  if (scene.fog && scene.fog.color) scene.fog.color.setRGB(.32, .35, .4);
  if (typeof drawBackdrop === 'function') drawBackdrop();
}
setTimeout(rainSetup, 0);   // after the rest of the game has loaded (weakGPU is defined further down)
function rainSplash(x, z, size) { if (!RAIN.crowns) return; const sp = RAIN.crowns[(RAIN.ci = ((RAIN.ci || 0) + 1) % RAIN.crowns.length)];
  sp.position.set(x, .01, z); sp.userData.t = 0; sp.userData.s = size || .5; sp.visible = true; }
function rainTick(dt) {
  netBumpTick(dt);
  if (!RAIN.mesh) return; RAIN.u.uTime.value = (RAIN.u.uTime.value + dt) % 1000;
  const heavy = !(liteLevel() >= 2); RAIN.splash.visible = heavy;
  for (const sp of RAIN.crowns) { if (!sp.visible) continue; const t = (sp.userData.t += dt), k = t / .32;
    if (k >= 1) { sp.visible = false; continue; } const s = sp.userData.s * (.4 + k * .9); sp.scale.set(s * 1.3, s * (1 - k * .35), 1); sp.material.opacity = (1 - k) * .95; }
  if (inMatch() && S.phase === 'rally') for (const p of PLIST) { const v = Math.hypot(p.vx, p.vz);   // feet kick up water when running
    if (v > 2.2 && (p.wetStep = (p.wetStep || 0) - dt * v) < 0) { p.wetStep = 1.1; rainSplash(p.x + (Math.random() - .5) * .3, p.z + (Math.random() - .5) * .3, .28 + v * .03); } }
  if (settings.sound && inMatch() && !RAIN.src) { const ctx = audio(); if (ctx && ctx.state === 'running') { try {
    const n = nz(ctx, 3); n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400; const gn = ctx.createGain(); gn.gain.value = .05;
    n.connect(f); f.connect(gn); gn.connect(out(ctx)); n.start(); RAIN.src = { n, gn }; } catch (e) {} } }
  if (RAIN.src && (!settings.sound || !inMatch())) { try { RAIN.src.n.stop(); } catch (e) {} RAIN.src = null; }
}
function liteTick(dt){
  if(settings.quality!=='auto'||document.hidden||S.paused||!inMatch()||!(dt>0)||dt>2){LITE.n=LITE.t=LITE.slow=0;return;}
  LITE.since+=dt;
  if(LITE.pending!==null&&(S.phase==='between'||S.phase==='after')){LITE.level=LITE.pending;LITE.pending=null;LITE.since=0;LITE.good=0;applyLite();return;}
  if(S.phase!=='rally')return;
  LITE.n++;LITE.t+=dt;if(dt>.05)LITE.slow++;
  if(LITE.t<2)return;
  const fps=LITE.n/LITE.t,slowShare=LITE.slow/LITE.n;LITE.n=LITE.t=LITE.slow=0;LITE.last={fps:+fps.toFixed(1),slowShare:+slowShare.toFixed(2),level:LITE.level};
  if((fps<40||slowShare>.15)&&LITE.level<3&&LITE.since>=2)LITE.pending=Math.min(3,LITE.level+(fps<25?2:1));
  else if(fps>=56&&slowShare<.03&&LITE.level>0){LITE.good+=3;if(LITE.good>=20&&LITE.since>=20)LITE.pending=LITE.level-1;}
  else LITE.good=0;
}
window.__lite={get level(){return LITE.level;},get pending(){return LITE.pending;},get last(){return LITE.last;},set level(v){LITE.level=v;applyLite();},tick:liteTick};
function clearRenderTiming(){Q_TIMING.n=Q_TIMING.total=Q_TIMING.over20=Q_TIMING.over33=Q_TIMING.over50=0;}
function sampleRenderTiming(dt){
  if(document.hidden||S.paused||!inMatch()||!(dt>0)||!Number.isFinite(dt)){clearRenderTiming();qPendingIndex=null;return;}
  Q_TIMING.wall+=dt;
  // Resolution changes only between points. Never reallocate the backbuffer
  // during a rally or serve swing; never rebuild the shadow map here.
  if(qPendingIndex!==null&&Q_TIMING.wall-qLastChange>=8&&(S.phase==='after'||(S.phase==='serveWait'&&!S.toss&&!S.pendingServe))){
    qAutoIndex=qPendingIndex;qPendingIndex=null;qLastChange=Q_TIMING.wall;
    const q=renderer.userData?.qualityPixelBudget;
    if(q)renderer.setPixelRatio(qualityRenderRatio(q));
    clearRenderTiming();return;
  }
  if(S.phase!=='rally')return;
  const m=dt*1000;Q_TIMING.n++;Q_TIMING.total+=dt;
  if(m>20)Q_TIMING.over20++;if(m>33.4)Q_TIMING.over33++;if(m>50)Q_TIMING.over50++;
  if(Q_TIMING.n<90)return;
  const n=Q_TIMING.n,fps=n/Q_TIMING.total;
  Q_TIMING.last={fps:+fps.toFixed(1),over20:Q_TIMING.over20,over33:Q_TIMING.over33,over50:Q_TIMING.over50,n};
  if(mobile&&settings.quality==='auto'&&!SHARP_MOBILE&&qPendingIndex===null&&Q_TIMING.wall-qLastChange>=8){
    const top=renderRatio(QUAL[qLevel]||QUAL.medium);
    if((fps<45||Q_TIMING.over33/n>.22)&&qAutoIndex>0&&Q_STEPS[qAutoIndex-1]<top)qPendingIndex=qAutoIndex-1;
    else if(fps>=57&&Q_TIMING.over20/n<.08&&qAutoIndex<Q_STEPS.length-1&&Q_STEPS[qAutoIndex]<top-.04)qPendingIndex=qAutoIndex+1;
  }
  clearRenderTiming();
}
function renderClarityInfo(){
  const ratio=renderer.getPixelRatio?.()||1,dpr=devicePixelRatio||1;
  return {ratio,dpr,nativePercent:Math.round(100*ratio/dpr),width:renderer.domElement.width||Math.round(innerWidth*ratio),height:renderer.domElement.height||Math.round(innerHeight*ratio),...Q_TIMING.last,autoIndex:qAutoIndex,pending:qPendingIndex,timeScale:S.lvl.time};
}
function applyQuality(l) { if(!QUAL[l])return; if(qLevel===l){qPendingIndex=null;clearRenderTiming();renderer.setPixelRatio(qualityRenderRatio(QUAL[l]));return;} qLevel = l; const q = QUAL[l];
  renderer.userData=renderer.userData||{};renderer.userData.qualityPixelBudget=q;qPendingIndex=null;clearRenderTiming();renderer.setPixelRatio(qualityRenderRatio(q)); renderer.setSize(innerWidth, innerHeight, false); sun.castShadow = q.shadows;
  renderer.shadowMap.autoUpdate = q.dyn; renderer.shadowMap.needsUpdate = true; ballMesh.castShadow = q.dyn;
  for (const k in players) if (players[k].mesh) players[k].mesh.g.traverse(o => { if (o.isMesh && o.userData.caster) o.castShadow = q.dyn; });
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; if (typeof PROF !== "undefined" && PROF) PROF.mark.push([Math.round(performance.now()), "shadow-realloc " + l]); } sun.shadow.mapSize.set(q.sh, q.sh); }
function autoQuality(dt) {
  if(mobile||settings.quality!=='auto'||S.phase!=='menu'||document.hidden||(realWanted()&&!REAL.ready)){qFrames=0;qTime=0;return;}
  qFrames++;qTime+=dt;
  if(qTime>6){const fps=qFrames/qTime;qFrames=0;qTime=0;
    if(fps<30&&qLevel!=='low')applyQuality(qLevel==='high'?'medium':'low');
  }
}   // settle quality on the menu; a change mid-match rebuilds the shadows (about 1 s on a laptop)
const weakGPU = (() => { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return /intel|hd graphics|uhd|mali|adreno|powervr|swiftshader/i.test(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''); } catch (x) { return false; } })();
applyQuality(SHARP_MOBILE?'high':settings.quality === 'auto' ? (mobile || weakGPU ? 'medium' : 'high') : settings.quality);
if(LITE.level===null)LITE.level=(weakGPU||window.PADEL_PORTAL)?1:0;   // portals: many cheap laptops/Chromebooks, start one step lighter   // first visit on a weak laptop/phone chip: start one step lighter
applyLite();   // start where this device settled last time
