
// ------------------------------------------------------------------ online (website + Android app): world leaderboard + feedback via Supabase
const BUILD = '__BUILD__', APP_VERSION = '0.9-beta+' + BUILD;
const SB_URL = 'https://xkxmnljalxqjovokfmub.supabase.co', SB_KEY = 'sb_publishable_U6nbcH9-z7u_mth63-isbw_QwuVIWyr';   // Lowveld Padel project (game_* tables)
const EMBEDDED = !!(window.claude && typeof window.claude.use === 'function');    // inside Claude the page uses Claude's own storage instead
const PLATFORM = (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || 'web';
const online = { on: !EMBEDDED, id: null, secret: null, code: null, sig: '', saveSig: '', busy: false };
const COUNTRIES = [['', 'Not set'], ['ZA', 'South Africa'], ['ES', 'Spain'], ['AR', 'Argentina'], ['IT', 'Italy'], ['SE', 'Sweden'], ['GB', 'United Kingdom'], ['PT', 'Portugal'], ['FR', 'France'],
  ['MX', 'Mexico'], ['AE', 'UAE'], ['SA', 'Saudi Arabia'], ['QA', 'Qatar'], ['KW', 'Kuwait'], ['EG', 'Egypt'], ['NL', 'Netherlands'], ['BE', 'Belgium'], ['DE', 'Germany'], ['FI', 'Finland'],
  ['DK', 'Denmark'], ['NO', 'Norway'], ['US', 'United States'], ['BR', 'Brazil'], ['CL', 'Chile'], ['UY', 'Uruguay'], ['PY', 'Paraguay'], ['AU', 'Australia'], ['IN', 'India'], ['PK', 'Pakistan'],
  ['MA', 'Morocco'], ['NG', 'Nigeria'], ['KE', 'Kenya'], ['BW', 'Botswana'], ['NA', 'Namibia'], ['ZW', 'Zimbabwe'], ['MZ', 'Mozambique'], ['IE', 'Ireland'], ['CH', 'Switzerland'], ['AT', 'Austria'], ['PL', 'Poland']];
const flag = c => (c && /^[A-Z]{2}$/.test(c)) ? String.fromCodePoint(...[...c].map(ch => 127397 + ch.charCodeAt(0))) : '';
async function sb(path, body) {
  const r = await fetch(SB_URL + path, { method: body ? 'POST' : 'GET', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error('HTTP ' + r.status); const t = await r.text(); return t ? JSON.parse(t) : null;
}
function newSecret() { const b = new Uint8Array(24); crypto.getRandomValues(b); return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); }
function saveOnlineKeys() { store.set('online2', JSON.stringify({ id: online.id, secret: online.secret, code: online.code })); }
async function onlineInit() {
  if (!online.on) return;
  try { const s = JSON.parse(store.get('online2', 'null')); if (s && s.id && s.secret) { online.id = s.id; online.secret = s.secret; online.code = s.code || null; } } catch (e) {}
  if (!online.id) {
    const secret = newSecret();
    try { const r = await sb('/rest/v1/rpc/game_register', { p_secret: secret, p_name: career.name || 'Player', p_country: career.country || '', p_platform: PLATFORM, p_version: APP_VERSION });
      online.id = r.id; online.code = r.code; online.secret = secret; saveOnlineKeys(); } catch (e) { return; }
  }
  pushOnline(); renderOnlineBits();
}
// Sends leaderboard numbers and the full career (cloud save) when either has changed.
function pushOnline() {
  if (!online.on || !online.id || online.busy) return;
  const row = { name: career.name || 'Player', country: career.country || '', shirt: career.look.shirt, level: career.level, titles: career.titles, wins: career.record.w, losses: career.record.l,
    pts: careerPoints(career), week_key: career.week.key || null, week_xp: career.week.xp, partner: PART[career.partner].short, platform: PLATFORM, app_version: APP_VERSION };
  const sig = JSON.stringify(row), saveJson = JSON.stringify(career), saveChanged = saveJson !== online.saveSig;
  if (sig === online.sig && !saveChanged) return;
  online.busy = true;
  sb('/rest/v1/rpc/game_update', { p_id: online.id, p_secret: online.secret, p_data: row, p_save: saveChanged ? career : null })
    .then(() => { online.sig = sig; online.saveSig = saveJson; online.synced = true; })
    .catch(() => { online.synced = false; }).finally(() => { online.busy = false; renderOnlineBits(); });
}
// Move a career from another phone using its restore code.
async function restoreFromCode(code) {
  const secret = newSecret();
  const r = await sb('/rest/v1/rpc/game_restore', { p_code: code, p_new_secret: secret });
  if (!r || !r.id) throw new Error('Code not found');
  online.id = r.id; online.code = r.code; online.secret = secret; online.sig = ''; online.saveSig = ''; saveOnlineKeys();
  if (r.save) { career = migrate(r.save); store.set('career', JSON.stringify(career)); online.saveSig = JSON.stringify(career); }
  return true;
}
async function loadOnlineLeaders() {
  const cols = 'id,name,country,shirt,level,titles,wins,losses,pts,week_key,week_xp,partner';
  const [all, week] = await Promise.all([sb(`/rest/v1/game_players?select=${cols}&order=pts.desc&limit=100`), sb(`/rest/v1/game_players?select=${cols}&week_key=eq.${weekKey()}&order=week_xp.desc&limit=100`)]);
  const seen = new Map(); for (const r of [...(all || []), ...(week || [])]) seen.set(r.id, r);
  return [...seen.values()].map(r => ({ id: r.id, name: r.name, country: r.country, shirt: r.shirt, level: r.level, titles: r.titles, w: r.wins, l: r.losses, pts: r.pts, weekKey: r.week_key, weekXp: r.week_xp, partner: r.partner }));
}
$('restoreGo').addEventListener('click', async () => {
  const code = $('restoreCodeIn').value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (code.length !== 8) { $('restoreMsg').textContent = 'The code has 8 letters and numbers, like ABCD-2345.'; return; }
  if (!confirm('Replace the career on this phone with the saved career for code ' + code.slice(0, 4) + '-' + code.slice(4) + '?')) return;
  $('restoreGo').disabled = true; $('restoreMsg').textContent = 'Restoring…';
  try { await restoreFromCode(code); $('restoreMsg').textContent = 'Done. Your career is back.'; $('restoreCodeIn').value = ''; renderOnlineBits(); if (typeof renderHome === 'function') renderHome(); }
  catch (e) { $('restoreMsg').textContent = 'That code was not found. Check it and try again.'; }
  $('restoreGo').disabled = false;
});
// feedback
let fbRating = 0;
let fbFromMatch = false;
function showFeedback(fromMatch) {
  fbRating = 0; $('fbText').value = ''; $('fbMsg').textContent = ''; $('fbSend').disabled = false; renderStars();
  fbFromMatch = !!fromMatch; $('fbBack').textContent = fbFromMatch ? '← Back to match' : '← Home';
  if (fbFromMatch) { $('pause').hidden = true; $('feedback').hidden = false; }   // match stays paused underneath
  else showScreen('feedback');
}
$('fbBack').addEventListener('click', e => { if (!fbFromMatch) return; e.stopImmediatePropagation(); fbFromMatch = false; $('feedback').hidden = true; $('pause').hidden = false; }, true);
function renderStars() { $('fbStars').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v <= fbRating))); }
$('fbStars').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; fbRating = +b.dataset.v; renderStars(); });
$('fbSend').addEventListener('click', async () => {
  const msg = $('fbText').value.trim(); if (!msg) { $('fbMsg').textContent = 'Write a few words first: what felt good, what felt wrong.'; return; }
  $('fbSend').disabled = true; $('fbMsg').textContent = 'Sending…';
  try { await sb('/rest/v1/rpc/game_feedback_send', { p_id: online.id, p_secret: online.secret, p_rating: fbRating || null, p_message: msg.slice(0, 2000), p_platform: PLATFORM, p_version: APP_VERSION,
      p_device: (navigator.userAgent || '').slice(0, 200) });
    $('fbMsg').textContent = 'Thanks! Your feedback was sent.'; $('fbText').value = ''; fbRating = 0; renderStars(); }
  catch (e) { $('fbMsg').textContent = 'Could not send. Check your internet connection and try again.'; }
  $('fbSend').disabled = false;
});
function renderOnlineBits() {
  document.querySelectorAll('.online-only').forEach(el => { el.hidden = !online.on; });
  const el = $('saveState'); if (el && online.on) el.textContent = online.id ? (online.synced === false ? 'Saved on this phone · cloud sync pending' : 'Saved to the cloud · ranked online') : 'Saved on this phone';
  const cd = $('restoreCodeShow'); if (cd) { cd.textContent = online.code ? online.code.slice(0, 4) + '-' + online.code.slice(4) : 'Connect to the internet to get your code'; cd.classList.toggle('empty', !online.code); }
  $('verTag').textContent = 'v' + APP_VERSION + (online.on ? ' · ' + PLATFORM : '');
}

// ------------------------------------------------------------------ installable app (PWA) when served from the website
(() => {
  if (EMBEDDED) return;
  const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (standalone || PLATFORM !== 'web') return;
  let deferred = null; const btn = $('btnInstall'), hint = $('installHint');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; btn.hidden = false; });
  btn.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; btn.hidden = true; });
  addEventListener('appinstalled', () => { btn.hidden = true; hint.hidden = true; });
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) { hint.hidden = false; hint.textContent = 'Install: tap Share, then "Add to Home Screen".'; }
})();

// ------------------------------------------------------------------ diagnostics: what the phone's touches actually do (sent to the developer from the website version)
const DIAG = { ev: [], c: {}, steerT: 0, steerDist: 0, sent: 0, px: null, pz: null, mv: 0, rallies: 0 };
function diagLog(e) {
  const k = e.type; DIAG.c[k] = (DIAG.c[k] || 0) + 1; if (k === 'pointermove' && (DIAG.mv++ % 6)) return;
  const t0 = e.touches && e.touches[0] ? e.touches[0] : e.changedTouches && e.changedTouches[0];
  const x = e.clientX != null ? e.clientX : t0 ? t0.clientX : -1, y = e.clientY != null ? e.clientY : t0 ? t0.clientY : -1;
  const tg = e.target ? (e.target.id || (e.target.tagName || '').toLowerCase()) : '?';
  DIAG.ev.push([Math.round(e.timeStamp), k.replace('pointer', 'p.').replace('touch', 't.'), e.pointerType ? e.pointerType[0] : '', e.pointerId != null ? e.pointerId : (e.touches ? e.touches.length : ''),
    Math.round(x), Math.round(y), tg, S.phase, GS.mode, input.joyId !== null ? 1 : 0, input.steer ? 1 : 0]);
  if (DIAG.ev.length > 60) DIAG.ev.shift();
}
for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel']) addEventListener(t, diagLog, { capture: true, passive: true });
function diagTick(dt) {
  const P = players.Player; if (!P) return;
  if (S.phase === 'rally' && input.steer) { DIAG.steerT += dt; if (DIAG.px != null) DIAG.steerDist += Math.hypot(P.x - DIAG.px, P.z - DIAG.pz); }
  DIAG.px = P.x; DIAG.pz = P.z;
  const el = $('dbg'); if (el && !el.hidden) el.textContent = `${BUILD} ${settings.controls} ${S.phase} gs:${GS.mode} joy:${input.joyId} steer:${input.steer ? 1 : 0} m:${input.mx.toFixed(2)},${input.mz.toFixed(2)} me:${P.x.toFixed(1)},${P.z.toFixed(1)} v:${Math.hypot(P.vx, P.vz).toFixed(1)}\n` +
    Object.entries(DIAG.c).map(([k, v]) => k.replace('pointer', 'p').replace('touch', 't') + ':' + v).join(' ') + ` steerT:${DIAG.steerT.toFixed(1)} dist:${DIAG.steerDist.toFixed(1)}`;
}
async function diagSend(reason) {
  if (!online.on || DIAG.sent >= 4) return false; DIAG.sent++;
  const P = players.Player, std = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  const rep = { b: BUILD, r: reason, ua: navigator.userAgent, scr: [innerWidth, innerHeight, devicePixelRatio], tp: navigator.maxTouchPoints, std, ctl: settings.controls, cam: settings.cam, auto: settings.auto, assist: settings.assist,
    hand: career.look.hand, c: DIAG.c, steerT: +DIAG.steerT.toFixed(2), steerDist: +DIAG.steerDist.toFixed(2), me: P ? [+P.x.toFixed(2), +P.z.toFixed(2)] : null, q: qLevel, ev: DIAG.ev };
  let msg = 'DIAG ' + JSON.stringify(rep); while (msg.length > 7900 && rep.ev.length) { rep.ev.shift(); msg = 'DIAG ' + JSON.stringify(rep); }
  try { await sb('/rest/v1/rpc/game_feedback_send', { p_id: online.id, p_secret: online.secret, p_rating: null, p_message: msg, p_platform: PLATFORM, p_version: APP_VERSION, p_device: (navigator.userAgent || '').slice(0, 300) }); return true; } catch (e) { return false; }
}

// ------------------------------------------------------------------ phone racket (prototype)
// Pair a phone as the racket: the game shows a 4-digit code, the phone opens racket.html, and
// swings travel over Supabase Realtime broadcast (the project the game already uses; no extra
// service). Messages are tiny and only sent on a swing. The phone's motion data never leaves the
// phone: only "swing: direction, power, kind" is sent. Round-trip time is measured with pings and
// half of it is credited back to the swing's timing, so network delay does not make every shot late.
const RACKET = { ws: null, code: null, ref: 1, joined: false, phone: false, lag: .2, rtts: [], lastSeen: 0, hb: null };
function rtUrl() { return SB_URL.replace('https://', 'wss://') + '/realtime/v1/websocket?apikey=' + SB_KEY + '&vsn=1.0.0'; }
function rtSend(event, payload) { const w = RACKET.ws; if (!w || w.readyState !== 1) return;
  w.send(JSON.stringify({ topic: 'realtime:pp-racket-' + RACKET.code, event: 'broadcast', payload: { type: 'broadcast', event, payload }, ref: String(RACKET.ref++) })); }
function racketStatus(t) { const el = $('racketStatus'); if (el) el.textContent = t; }
function racketOpen() {
  racketClose();
  RACKET.code = String(1000 + Math.floor(Math.random() * 9000)); RACKET.phone = false; RACKET.rtts = [];
  $('racketCode').textContent = RACKET.code;
  // the website serves its own copy; the Android app (and file previews) point phones at the public site
  const web = /^https?:$/.test(location.protocol) && (/lowveldpadel\.co\.za$/.test(location.hostname) || location.port);
  const url = (web ? location.origin + location.pathname.replace(/[^/]*$/, '') : 'https://www.lowveldpadel.co.za/play/') + 'racket.html?c=' + RACKET.code;
  $('racketUrl').textContent = url.replace(/^https?:\/\//, ''); racketQR(url);
  racketStatus('Connecting…');
  let w; try { w = new WebSocket(rtUrl()); } catch (e) { racketStatus('Could not connect. Check your internet and try again.'); return; }
  RACKET.ws = w;
  w.onopen = () => { w.send(JSON.stringify({ topic: 'realtime:pp-racket-' + RACKET.code, event: 'phx_join', payload: { config: { broadcast: { self: false }, presence: { key: '' }, private: false } }, ref: String(RACKET.ref++) }));
    RACKET.hb = setInterval(() => { if (w.readyState === 1) w.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(RACKET.ref++) })); if (RACKET.phone) rtSend('ping', { t: performance.now() }); if (RACKET.phone && performance.now() - RACKET.lastSeen > 8000) { RACKET.phone = false; racketStatus('Phone disconnected. Open the racket page again.'); } }, 2000); };
  w.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.event === 'phx_reply' && m.payload && m.payload.status === 'ok' && !RACKET.joined) { RACKET.joined = true; racketStatus('Waiting for your phone…'); }
    if (m.event !== 'broadcast' || !m.payload) return; const { event, payload } = m.payload; RACKET.lastSeen = performance.now();
    if (event === 'hello') { RACKET.phone = true; racketStatus('Phone connected. Swing to test.'); rtSend('welcome', {}); }
    else if (event === 'pong') { const rtt = (performance.now() - payload.t) / 1000; RACKET.rtts.push(rtt); if (RACKET.rtts.length > 10) RACKET.rtts.shift();
      const sorted = [...RACKET.rtts].sort((a, b) => a - b); RACKET.lag = Math.min(.3, sorted[Math.floor(sorted.length / 2)] / 2);
      racketStatus('Phone connected · delay ' + Math.round(RACKET.lag * 1000) + ' ms'); }
    else if (event === 'swing') racketSwing(payload); };
  w.onclose = () => { clearInterval(RACKET.hb); if (RACKET.ws === w) { RACKET.joined = false; if (RACKET.phone) racketStatus('Connection closed.'); } };
  w.onerror = () => racketStatus('Connection problem. Check your internet and try again.');
}
function racketClose() { if (RACKET.ws) { try { RACKET.ws.close(); } catch (e) {} } clearInterval(RACKET.hb); RACKET.ws = null; RACKET.joined = false; RACKET.phone = false; }
function racketQR(url) {
  const box = $('racketQR'); box.innerHTML = '';
  const draw = () => { try { const q = qrcode(0, 'M'); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) {} };
  if (window.qrcode) return draw();
  const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = draw; document.head.appendChild(s);
}
// A swing from the phone becomes the same flick the touch controls make. Its network delay is handled by
// closing the timing ring early (cueShift), so the swing is timed as it arrives.
function racketSwing(p) {
  const x = clamp(+p.x || 0, -1, 1), power = clamp(+p.power || 0, 0, 1), lob = p.kind === 'lob', soft = p.kind === 'soft';
  const dx = x * 120, dy = lob ? 140 : soft ? -40 : -(60 + power * 160), ms = soft ? 260 : 110;
  if (S.phase === 'serveWait' && S.server === 'Player') { if (!S.toss) startToss(); if (S.toss) S.toss.queued = [dx, dy, ms]; return; }
  if (S.phase !== 'rally') return;
  input.aim = aimFromFlick(dx, dy, ms); swingStart();   // ring is already shifted by the delay, so time the shot as it arrives
}
$('btnRacket').addEventListener('click', () => { showScreen('racket'); racketOpen(); });
$('racketBack').addEventListener('click', () => { showScreen('settings'); if (!RACKET.phone) racketClose(); });
