// ------------------------------------------------------------------ play a friend online (invite link, no sign-up)
// Host-authoritative: the host's phone runs the whole match. The friend (guest) controls one opponent ('CPU Right' on the
// host) with the same swipes as normal play, footwork is automatic for that player, and the computer plays both partners.
// The guest's phone runs no simulation: it shows the host's state, mirrored so the guest also sees himself at the bottom,
// and steps the ball physics between updates so the flight stays smooth.
// Transport: Supabase Realtime broadcast (no tables, public key only) on the live site and app; a BroadcastChannel
// between tabs of one browser on test builds, so testing never talks to production.
const NET_REMOTE = 'CPU Right';
const NET_MAP = { Player: 'CPU Right', Partner: 'CPU Left', 'CPU Left': 'Partner', 'CPU Right': 'Player' };   // host key <-> guest key (symmetric)
const NET_KEYS = ['Player', 'Partner', 'CPU Left', 'CPU Right'];
const NET_HZ = 10;                  // host state updates per second, plus one at every hit and score change (free-tier realtime: 100 msgs/s per project)
const NET_LOST = 4.5;               // seconds of silence before the match pauses
const NET_ON = !PORTAL && !EMBEDDED;
const NET = { role: '', code: '', tr: null, id: Math.random().toString(36).slice(2, 10), peer: null, peerName: '', lastRecv: 0, lastSent: 0, hbT: 0, sendT: 0, swingT: 0, aim: null,
  serveGo: false, serveWait: 0, ttc: null, lost: false, snap: null, snapAt: 0, rtt: .15, seq: 0, lastSc: '', started: false, ended: false, joinT: 0, pingAt: 0 };
const netCode = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; const r = crypto.getRandomValues(new Uint8Array(6)); for (const x of r) s += a[x % a.length]; return s; };
const netRoomFromUrl = () => { try { const c = (new URLSearchParams(location.search).get('room') || '').toUpperCase(); return /^[A-Z0-9]{4,8}$/.test(c) ? c : ''; } catch (e) { return ''; } };
const netActive = () => !!NET.role && !!NET.tr;
// owner 29 Dec: two default players both showed as "You" ("Online · vs You"). The other phone sees 'Friend' instead.
const netMyName = () => { const n = String(career.name || '').trim(); return !n || /^(you|tú|player)$/i.test(n) ? (LANG === 'es' ? 'Amigo' : 'Friend') : n; };

// --- transports: { send(obj), close() }, calling onMsg(obj) for every message from the other phone
function netBroadcastChannel(code, onMsg) {
  const ch = new BroadcastChannel('playpadel-room-' + code); ch.onmessage = e => onMsg(e.data);
  return { kind: 'local', send: o => { try { ch.postMessage(o); } catch (e) {} }, close: () => { try { ch.close(); } catch (e) {} } };
}
function netSupabase(code, onMsg, onState) {          // Supabase Realtime (Phoenix protocol over a websocket), broadcast only
  /* test links use their own rooms: never mixed with live players */ const topic = 'realtime:playpadel-' + (TEST_BUILD ? 'test-' : '') + code; let ws, ref = 0, hb = null, joined = false, closed = false, queue = [];
  const raw = o => { try { ws && ws.readyState === 1 && ws.send(JSON.stringify(o)); } catch (e) {} };
  const open = () => {
    ws = new WebSocket(SB_URL.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(SB_KEY) + '&vsn=1.0.0');
    ws.onopen = () => { raw({ topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, ref: String(++ref), join_ref: '1' });
      hb = setInterval(() => raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }), 25000); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.topic !== topic) return;
      if (m.event === 'phx_reply' && m.ref === '1' || (m.event === 'phx_reply' && !joined && m.payload && m.payload.status === 'ok')) { joined = m.payload.status === 'ok'; onState && onState(joined ? 'ok' : 'error'); if (joined) { queue.forEach(send); queue = []; } }
      else if (m.event === 'broadcast' && m.payload && m.payload.event === 'm') onMsg(m.payload.payload);
      else if (m.event === 'phx_error' || m.event === 'phx_close') { joined = false; onState && onState('error'); } };
    ws.onclose = () => { clearInterval(hb); joined = false; if (!closed) setTimeout(open, 1500); };   // reconnect: the match pauses meanwhile
    ws.onerror = () => {};
  };
  const send = o => { if (!joined) { if (queue.length < 20) queue.push(o); return; } raw({ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: o }, ref: String(++ref), join_ref: '1' }); };
  open();
  return { kind: 'supabase', send, close: () => { closed = true; clearInterval(hb); try { ws.close(); } catch (e) {} } };
}
function netOpen(code) {
  if (NET.tr) NET.tr.close();
  NET.code = code; NET.lastRecv = performance.now();
  // Owner 29 Dec: test links go over the real network too (phone-to-phone test), in separate test rooms. Automated tests on
  // localhost, or ?net=local, keep the in-browser channel.
  const netLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]net=local\b/.test(location.search) || location.protocol === 'file:';
  NET.tr = netLocal ? netBroadcastChannel(code, netRecv) : netSupabase(code, netRecv, st => { if (st === 'error' && !NET.started) netStatus(netT('Could not reach the online service. Check your connection and try again.')); });
}
function netSend(o) { if (!NET.tr) return; o.from = NET.id; NET.tr.send(o); NET.lastSent = performance.now(); }
function netClose(bye = true) {
  if (NET.tr && bye) netSend({ t: 'bye' });
  if (NET.tr) NET.tr.close();
  const wasGuest = NET.role === 'guest';
  Object.assign(NET, { role: '', tr: null, peer: null, peerName: '', started: false, ended: false, lost: false, snap: null, swingT: 0, aim: null, serveGo: false, ttc: null, lastSc: '' });
  $('netLost').hidden = true; players[NET_REMOTE].remote = false;
  if (wasGuest) { try { history.replaceState(null, '', location.pathname); } catch (e) {} }
}
const netT = s => s;                 // strings go through the page translator (Spanish) like the rest of the UI
function netStatus(t) { const el = $('friendStatus'); if (el) el.textContent = t || ''; }

// --- screens
function showFriend() {
  showScreen('friend'); netStatus(''); $('friendStart').hidden = false; $('friendWait').hidden = true; $('friendEndRow').hidden = true; $('friendIntro').hidden = false;
}
function netInvite() {
  netClose(false); NET.role = 'host'; const code = netCode(); netOpen(code);
  const link = location.origin + location.pathname + '?room=' + code;
  $('friendCode').textContent = code; $('friendLink').value = link;
  $('friendStart').hidden = true; $('friendWait').hidden = false; $('friendEndRow').hidden = false;
  netStatus(netT('Waiting for your friend to join…'));
}
function netShareWa() { const text = (LANG === 'es' ? 'Juega al pádel contra mí en PlayPadel: ' : 'Play padel against me on PlayPadel: ') + $('friendLink').value; open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); }
async function netCopy() { const v = $('friendLink').value; try { await navigator.clipboard.writeText(v); netStatus(netT('Link copied. Send it to your friend.')); } catch (e) { const i = $('friendLink'); i.select(); try { document.execCommand('copy'); } catch (x) {} netStatus(netT('Link copied. Send it to your friend.')); } }
function netJoin(code) {
  netClose(false); NET.role = 'guest'; netOpen(code); NET.joinT = performance.now();
  showScreen('friend'); $('friendStart').hidden = true; $('friendWait').hidden = true; $('friendEndRow').hidden = false; $('friendIntro').hidden = false;
  netStatus(netT('Joining your friend’s match…'));
  const hello = () => { if (NET.role !== 'guest' || NET.started || NET.peer) return; netSend({ t: 'join', name: netMyName(), look: career.look, num: career.num });
    if (performance.now() - NET.joinT > 12000) { netStatus(netT('Could not find that match. Ask your friend to send a new link.')); return; } setTimeout(hello, 1000); };
  hello();
}
function netCancel() { netClose(true); goHome(); }

// --- messages
function netRecv(m) {
  if (!m || m.from === NET.id || !NET.role) return;
  if (NET.peer && m.from !== NET.peer && m.t !== 'join') return;          // a third phone in the room: ignored
  NET.lastRecv = performance.now();
  if (NET.lost && NET.started) netResume();
  if (m.t === 'ping') { netSend({ t: 'pong', at: m.at }); return; }
  if (m.t === 'pong') { const r = (performance.now() - m.at) / 1000; if (r > 0 && r < 5) NET.rtt = NET.rtt * .7 + r * .3; return; }
  if (NET.role === 'host') {
    if (m.t === 'join') {
      if (NET.peer && m.from !== NET.peer) { netSend({ t: 'full', to: m.from }); return; }
      if (NET.peer === m.from && NET.started) return;
      NET.peer = m.from; NET.peerName = String(m.name || 'Friend').slice(0, 24); netStatus(NET.peerName + ' ' + netT('joined. Starting…'));
      const ctx = netHostCtx(m); netSend({ t: 'welcome', to: m.from, ctx: netGuestCtx(ctx) }); setTimeout(() => { if (NET.role === 'host' && NET.peer) { NET.started = true; startMatch(ctx); netSendState(true); } }, 1200);
    } else if (m.t === 'swing') { if (S.phase === 'rally') { NET.aim = m.aim; NET.swingT = .9; } else if (S.server === NET_REMOTE) NET.serveGo = true; }
    else if (m.t === 'serve') NET.serveGo = true;
    else if (m.t === 'pause') { if (inMatch() && !S.matchWinner) togglePause(); }
    else if (m.t === 'bye') netPeerLeft();
  } else if (NET.role === 'guest') {
    if (m.t === 'full' && m.to === NET.id) { netStatus(netT('This match already has two players.')); netClose(false); return; }
    if (m.t === 'welcome' && m.to === NET.id && !NET.started) { NET.peer = m.from; NET.peerName = m.ctx.hostName; NET.started = true; netStatus(netT('Connected. Starting…')); netGuestStart(m.ctx); }
    else if (m.t === 's' && NET.started) netApply(m);
    else if (m.t === 'bye') netPeerLeft();
  }
}
function netPeerLeft() {
  if (S.matchWinner || NET.ended) { NET.peerGone = true; return; }   // the match is over: the friend closing his result screen changes nothing
  if (!NET.started || NET.ended) { if (NET.role === 'host') { NET.peer = null; netStatus(netT('Your friend left. Send the link again to play.')); } else { netStatus(netT('Your friend closed the match.')); netClose(false); } return; }
  S.paused = true; NET.lost = true; $('netLostTitle').textContent = netT('Your friend left the match'); $('netLostSub').textContent = netT('The match ends here and does not count.'); $('netLost').hidden = false;
}

// --- host side
function netHostCtx(m) {
  const o = makeOpp([.5, .62]), ai = (o.name || '').split(' / ')[0] || 'Partner', guestName = NET.peerName;
  const look = m.look && typeof m.look === 'object' ? m.look : o.looks[1];
  const ng = (() => { try { return +new URLSearchParams(location.search).get('netgames'); } catch (e) { return 0; } })();   // tests: shorter matches
  return { mode: 'online', games: ng >= 1 && ng <= 6 ? ng : 3, partner: career.partner, label: 'Online · vs ' + guestName, src: 'friend',
    opp: { ...o, name: ai + ' / ' + guestName, short: ai + ' & ' + guestName, full: null, looks: [o.looks[0], look], nums: [o.nums[0], +m.num || 7], ratings: [.55, .7], styles: [o.styles[0], 'allround'] } };
}
function netGuestCtx(ctx) {                       // what the guest needs to draw the same four players
  const pa = PART[ctx.partner];
  return { games: ctx.games, hostName: netMyName(), looks: {
    Player: { look: career.look, num: career.num, name: netMyName() }, Partner: { look: pa.look, num: pa.look.num, name: pa.short },
    'CPU Left': { look: ctx.opp.looks[0], num: ctx.opp.nums[0], name: ctx.opp.name.split(' / ')[0] } } };
}
function netOnMatchStart() {                      // called by startMatch on the host: equal partners and a fair player for the friend
  if (NET.role !== 'host' || !S.ctx || S.ctx.mode !== 'online') return;
  players[NET_REMOTE].remote = true;
  const even = { speed: 4.9, err: .085, reach: 1.0, power: 1.0, style: 'allround', react: .14 };
  players[NET_REMOTE].ai = { ...even, err: .07, reach: 1.04 }; players['CPU Left'].ai = { ...even }; players.Partner.ai = { ...even };
}
function netHoldServe(dt) {                       // the friend serves when he taps (or after 12 s)
  if (NET.role !== 'host' || S.server !== NET_REMOTE || !players[NET_REMOTE].remote) return false;
  if (NET.serveGo) return false; NET.serveWait += dt; return NET.serveWait < 12;
}
function netRemoteHit() {                         // in tryHits: the friend's player only hits when the friend swung
  const k = NET_REMOTE, p = players[k];
  if (p.cool > 0 || !canHit(k) || !(NET.swingT > 0) || !inReach(p, p.ai.reach)) return false;
  const a = NET.aim || { x: 0, power: .5, kind: 'tap' }; NET.swingT = 0; NET.aim = null; NET.remoteShots = (NET.remoteShots || 0) + 1; shot(k, a); return true;
}
function netRemoteKind(aim, overhead, az, p) {    // the same swipe-to-shot rules as your own swipes
  if (aim.kind === 'pro' && aim.shot === 'super') return overhead ? 'smash' : 'power';
  if (aim.kind === 'lob') return 'lob';
  if (aim.kind === 'tap') return overhead ? 'bandeja' : 'drive';
  if (aim.kind === 'flick') return overhead ? (Math.abs(aim.x) > .5 ? 'vibora' : aim.power >= .72 && az < SMASH_Z ? 'smash' : 'bandeja') : aim.touch ? (Math.abs(p.z) < 5.5 ? 'drop' : 'chiquita') : aim.power >= .72 ? 'power' : 'drive';
  if (aim.kind === 'drop') return Math.abs(p.z) > 5.5 && !overhead ? 'chiquita' : 'drop';
  if (aim.kind === 'pro') return aim.shot === 'lob' ? 'lob' : aim.shot === 'drop' ? (overhead ? 'bandeja' : 'drop') : aim.shot === 'smash' ? (overhead ? 'smash' : 'power') : overhead ? 'bandeja' : 'drive';
  return overhead ? 'bandeja' : aim.power > .55 ? 'power' : 'drive';
}
const netR = v => Math.round(v * 100) / 100;
function netSendState(force) {
  if (NET.role !== 'host' || !NET.started || !NET.peer) return;
  const ps = NET_KEYS.map(k => { const p = players[k]; return [netR(p.x), netR(p.z), netR(p.vx), netR(p.vz), p.yaw == null ? null : netR(p.yaw), netR(p.swing || 0), p.swingType || 'fore', p.prep || 0, netR(p.cy || 0), netR(p.lunge || 0), p.lungeDir || 0, p.holdBall ? 1 : 0, netR(p.split || 0)]; });
  netSend({ t: 's', q: ++NET.seq, ph: S.phase, b: [netR(ball.x), netR(ball.y), netR(ball.z), netR(ball.vx), netR(ball.vy), netR(ball.vz), ball.spin || 0, ball.out ? 1 : 0],
    p: ps, sc: [S.pP, S.pC, S.gP, S.gC, S.tie ? 1 : 0, S.serverIdx], srv: S.server, sx: S.serveX, hit: S.rally.hitter || 0, lk: S.lastKind || 0, mw: S.matchWinner || 0, pa: S.paused ? 1 : 0,
    tt: NET.ttc == null ? -1 : netR(NET.ttc), tos: S.toss ? 1 : 0, ord: S.order });
  NET.sendT = 0;
}
function netHostTick(dt) {
  if (NET.role !== 'host' || !NET.started) return;
  NET.swingT = Math.max(0, NET.swingT - dt);
  if (S.phase !== 'aiServe' && S.phase !== 'serveWait') { NET.serveGo = false; NET.serveWait = 0; }
  const sc = S.pP + ',' + S.pC + ',' + S.gP + ',' + S.gC + ',' + S.phase + ',' + (S.rally.shots || 0);
  NET.sendT += dt; if (NET.sendT >= 1 / NET_HZ || sc !== NET.lastSc) { NET.lastSc = sc; netSendState(); }
}

// --- guest side
function netGuestStart(g) {
  const L = g.looks, looks = { Player: { look: career.look, num: career.num, marker: 0xff8a3d, name: career.name || 'You' }, Partner: L['CPU Left'], 'CPU Left': L.Partner, 'CPU Right': L.Player };
  const ctx = { mode: 'online', games: g.games, partner: career.partner, label: 'Online · vs ' + g.hostName, src: 'friend-guest', looksOverride: looks,
    opp: { name: L.Partner.name + ' / ' + g.hostName, short: L.Partner.name + ' & ' + g.hostName, full: null, looks: [L.Partner.look, L.Player.look], nums: [L.Partner.num, L.Player.num], ratings: [.5, .5], styles: ['allround', 'allround'], kit: (L.Player.look && L.Player.look.shirt) || '#e24' } };
  startMatch(ctx);
  $('nameP').textContent = (career.name || 'You') + ' + ' + L['CPU Left'].name;
}
function netApply(m) {
  if (NET.snap && m.q <= NET.snap.q) return;
  NET.snap = m; NET.snapAt = performance.now();
  const b = m.b; Object.assign(ball, { x: -b[0], y: b[1], z: -b[2], vx: -b[3], vy: b[4], vz: -b[5], spin: b[6] || null, out: !!b[7] });
  NET_KEYS.forEach((hk, i) => { const p = players[NET_MAP[hk]], a = m.p[i];
    p.tx = -a[0]; p.tz = -a[1]; if (p.x == null || Math.hypot(p.x - p.tx, p.z - p.tz) > 2.5) { p.x = p.tx; p.z = p.tz; }
    p.vx = -a[2]; p.vz = -a[3]; p.yaw = a[4] == null ? null : a[4] + Math.PI; if (a[5] > (p.swing || 0) + .02 || a[5] === 0) p.swing = a[5];
    p.swingType = a[6]; p.prep = a[7] || null; p.cy = a[8]; p.lunge = a[9]; p.lungeDir = a[10]; p.holdBall = !!a[11]; p.split = a[12]; });
  const sc = m.sc, prev = S.pP + ',' + S.pC + ',' + S.gP + ',' + S.gC;
  S.pP = sc[1]; S.pC = sc[0]; S.gP = sc[3]; S.gC = sc[2]; S.tie = !!sc[4]; S.serverIdx = sc[5]; if (m.ord) S.order = m.ord.map(k => NET_MAP[k]);
  S.server = NET_MAP[m.srv] || S.server; S.serveX = -m.sx; S.rally.hitter = m.hit ? NET_MAP[m.hit] : null; S.lastKind = m.lk || null; S.toss = m.tos ? (S.toss || { t: 0, auto: true }) : null;
  const was = S.phase; S.phase = m.ph === 'done' ? 'over' : m.ph; S.rally.active = S.phase === 'rally';
  if (S.phase === 'rally') { const lg = $('legend'); if (lg) lg.classList.add('gone'); }   // owner 29 Dec: the how-to box stayed over the court on the friend's phone
  S.hc = m.tt >= 0 ? { ttc: m.tt - NET.rtt, type: players.Player.prep || 'fore' } : null;
  if (S.pP + ',' + S.pC + ',' + S.gP + ',' + S.gC !== prev) { renderBoard(); if (was !== 'menu') { const t = callScore(); call(t, ''); } }
  if (m.mw && !NET.ended) { NET.ended = true; S.matchWinner = m.mw === 'P' ? 'C' : 'P'; setTimeout(netGuestFinish, 2200); }
  const mine = S.server === 'Player' && (S.phase === 'aiServe' || S.phase === 'serveWait') && !S.toss;
  prompt(m.pa ? netT('Paused') : mine ? (mobile ? netT('Tap to serve') : netT('Press space to serve')) : (S.phase === 'serveWait' || S.phase === 'aiServe') ? netT('Opponents serve') : '');
}
function netGuestFrame(dt) {                      // between updates: ball physics and smooth movement, no rules
  const evs = []; if (S.phase === 'rally' || S.phase === 'after') { let t = dt; while (t > 1e-6) { const h = Math.min(t, STEP); evs.length = 0; stepBall(ball, h, evs); t -= h; } }
  for (const k of NET_KEYS) { const p = players[k]; if (p.tx == null) continue;
    p.tx += (p.vx || 0) * dt; p.tz += (p.vz || 0) * dt; const f = 1 - Math.exp(-dt * 14); p.x += (p.tx - p.x) * f; p.z += (p.tz - p.z) * f;
    p.swing = Math.max(0, (p.swing || 0) - dt); p.lunge = Math.max(0, (p.lunge || 0) - dt); p.split = Math.max(0, (p.split || 0) - dt); }
  if (S.hc) S.hc.ttc -= dt;
}
function netGuestSwing() {                        // every swipe and shot button on the guest goes to the host
  if (!NET.started) return;
  netSend({ t: S.phase === 'rally' || S.phase === 'after' ? 'swing' : 'serve', aim: { ...input.aim } });
  const sw = $('swing'); if (sw) { sw.classList.add('hot'); setTimeout(() => sw.classList.remove('hot'), 160); }
}
function netGuestFinish() {
  if (NET.role !== 'guest') return;
  S.phase = 'done'; const sc = S.gP + '–' + S.gC, won = S.matchWinner === 'P', host = NET.peerName;
  finishMatch();
  $('btnResNext').textContent = 'Play a friend'; $('btnResNext').onclick = () => showFriend();
  $('resSub').textContent = (won ? 'You beat ' : 'You lost to ') + host + ' ' + sc + '.';
  netClose(true);
}
function netAfterFinish() {                       // host: result screen text, tell the friend, then close the room
  if (NET.role !== 'host' || !S.ctx || S.ctx.mode !== 'online') return;
  const won = S.matchWinner === 'P', sc = S.gP + '–' + S.gC;
  $('resSub').textContent = (won ? 'You beat ' : 'You lost to ') + NET.peerName + ' ' + sc + '.';
  $('btnResNext').textContent = 'Play a friend'; $('btnResNext').onclick = () => { netClose(true); showFriend(); };
  NET.ended = true; for (let i = 0; i < 3; i++) setTimeout(() => { if (NET.role === 'host') netSendState(true); }, i * 400);
  setTimeout(() => { if (NET.role === 'host' && NET.ended) netClose(true); }, 2500);
}

// --- connection watch (both phones), called every frame
function netTick(dt) {
  if (!netActive()) return;
  const now = performance.now();
  if (now - NET.pingAt > 1000) { NET.pingAt = now; if (NET.peer || NET.role === 'guest') netSend({ t: 'ping', at: now }); }
  if (NET.started && !NET.ended && !S.matchWinner && !NET.lost && NET.peer && (now - NET.lastRecv) / 1000 > NET_LOST && inMatch()) netLostNow();
}
function netLostNow() {
  NET.lost = true; if (NET.role === 'host') S.paused = true;
  $('netLostTitle').textContent = netT('Connection lost'); $('netLostSub').textContent = (NET.peerName || 'Your friend') + ' · ' + netT('waiting for the connection to come back…'); $('netLost').hidden = false;
}
function netResume() { if (!NET.lost || NET.ended) return; NET.lost = false; $('netLost').hidden = true; if (NET.role === 'host') S.paused = false; }
function netEndLost() { netClose(true); goHome(); }

if (NET_ON) {
  $('goFriend').addEventListener('click', () => { audio(); showFriend(); });
  $('friendBack').addEventListener('click', () => { netCancel(); });
  $('friendInvite').addEventListener('click', () => { audio(); netInvite(); });
  $('friendWa').addEventListener('click', netShareWa); $('friendCopy').addEventListener('click', netCopy);
  $('friendCancel').addEventListener('click', netCancel); $('netLostEnd').addEventListener('click', netEndLost);
  // guest serve: a tap anywhere on the court (not on a button) while it is your serve
  const serveTap = e => { if (NET.role !== 'guest' || !NET.started || !inMatch()) return; if (e.target.closest && e.target.closest('button,a,input,textarea,.overlay:not(#hud),.rateAsk')) return;
    if (S.server === 'Player' && (S.phase === 'aiServe' || S.phase === 'serveWait')) { e.stopPropagation(); e.preventDefault && e.type !== 'pointerdown' && e.preventDefault(); if (e.type === 'pointerup' || e.type === 'keydown') netSend({ t: 'serve' }); } };
  addEventListener('pointerdown', serveTap, true); addEventListener('pointerup', serveTap, true);
  addEventListener('keydown', e => { if (e.key === ' ' && NET.role === 'guest' && NET.started && inMatch()) { e.preventDefault(); e.stopPropagation(); if (S.server === 'Player' && (S.phase === 'aiServe' || S.phase === 'serveWait')) netSend({ t: 'serve' }); else { input.aim = { x: 0, power: .5, kind: 'tap' }; netGuestSwing(); } } }, true);
  addEventListener('pagehide', () => { if (netActive()) netSend({ t: 'bye' }); });
} else { const g = $('goFriend'); if (g) g.remove(); }

if (NET_ON) { const rc = netRoomFromUrl(); if (rc) setTimeout(() => netJoin(rc), 400); }   // opened from an invite link
