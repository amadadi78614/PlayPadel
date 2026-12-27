
// ------------------------------------------------------------------ online (website + Android app): world leaderboard + feedback via Supabase
const BUILD = '__BUILD__', APP_VERSION = '0.9-beta+' + BUILD;
const SB_URL = 'https://xkxmnljalxqjovokfmub.supabase.co', SB_KEY = 'sb_publishable_U6nbcH9-z7u_mth63-isbw_QwuVIWyr';   // Lowveld Padel project (game_* tables)
const EMBEDDED = !!(window.claude && typeof window.claude.use === 'function');    // inside Claude the page uses Claude's own storage instead
const PLATFORM = (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || 'web';
// Test builds (any host other than the live site or the app) never talk to the production leaderboard or cloud save:
// scores from testing stay on the device, and a TEST BUILD badge says so.
const LIVE_HOST = /(^|\.)lowveldpadel\.co\.za$/i.test(location.hostname) || PLATFORM !== 'web';
// Game-portal build (CrazyGames, itch.io...): set by src/make_portal.py. Fully offline: no leaderboard, cloud save,
// feedback or play counter calls, no outbound links, no TEST BUILD badge.
const PORTAL = (typeof window !== 'undefined' && window.PADEL_PORTAL) || '';
const TEST_BUILD = !EMBEDDED && !LIVE_HOST && !PORTAL;
if (TEST_BUILD) addEventListener('DOMContentLoaded', () => { const b = document.createElement('div'); b.textContent = 'TEST BUILD · scores stay on this device';
  b.style.cssText = 'position:fixed;left:50%;bottom:4px;transform:translateX(-50%);z-index:9999;font:600 9px system-ui,sans-serif;letter-spacing:.06em;color:#0a1120;background:#ffd166;padding:1px 6px;border-radius:8px;opacity:.6;pointer-events:none;transition:opacity 1s'; document.body.appendChild(b); setTimeout(() => b.style.opacity = '.22', 6000); });
const online = { on: !EMBEDDED && LIVE_HOST, id: null, secret: null, code: null, sig: '', saveSig: '', busy: false };
const COUNTRIES = [['', 'Not set'], ['ZA', 'South Africa'], ['ES', 'Spain'], ['AR', 'Argentina'], ['IT', 'Italy'], ['SE', 'Sweden'], ['GB', 'United Kingdom'], ['PT', 'Portugal'], ['FR', 'France'],
  ['MX', 'Mexico'], ['AE', 'UAE'], ['SA', 'Saudi Arabia'], ['QA', 'Qatar'], ['KW', 'Kuwait'], ['EG', 'Egypt'], ['NL', 'Netherlands'], ['BE', 'Belgium'], ['DE', 'Germany'], ['FI', 'Finland'],
  ['DK', 'Denmark'], ['NO', 'Norway'], ['US', 'United States'], ['BR', 'Brazil'], ['CL', 'Chile'], ['UY', 'Uruguay'], ['PY', 'Paraguay'], ['AU', 'Australia'], ['IN', 'India'], ['PK', 'Pakistan'],
  ['MA', 'Morocco'], ['NG', 'Nigeria'], ['KE', 'Kenya'], ['BW', 'Botswana'], ['NA', 'Namibia'], ['ZW', 'Zimbabwe'], ['MZ', 'Mozambique'], ['IE', 'Ireland'], ['CH', 'Switzerland'], ['AT', 'Austria'], ['PL', 'Poland']];
const flag = c => (c && /^[A-Z]{2}$/.test(c)) ? String.fromCodePoint(...[...c].map(ch => 127397 + ch.charCodeAt(0))) : '';
async function sb(path, body) {
  const r = await fetch(SB_URL + path, { method: body ? 'POST' : 'GET', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error('HTTP ' + r.status); const t = await r.text(); return t ? JSON.parse(t) : null;
}
// Anonymous play counter: one row per match started and per match finished (won / lost / quit), live site/app only
// (test builds never write to production). Sends a random per-device id (to count unique devices), the mode, platform,
// version, portrait/landscape and a short detail (score or where the match was started from). No names.
function playDevice() { let d = store.get('play_dev', ''); if (!/^[0-9a-f-]{36}$/.test(d)) { d = crypto.randomUUID ? crypto.randomUUID() : ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)); store.set('play_dev', d); } return d; }
function logEvent(event, mode, detail) {
  if (!online.on) { try { (window.__playLog = window.__playLog || []).push([event, mode, String(detail || '')]); if (window.__playLog.length > 40) window.__playLog.shift(); } catch (e) {} return; }   // local and test builds: keep the last events for tests, send nothing
  try { sb('/rest/v1/rpc/game_play_event', { p_device: playDevice(), p_event: event, p_mode: String(mode || 'match'), p_platform: PLATFORM, p_version: APP_VERSION, p_screen: innerWidth > innerHeight ? 'landscape' : 'portrait', p_detail: String(detail || '').slice(0, 60) }).catch(() => {}); } catch (e) {}
}
function logPlay(mode, detail) { logEvent('start', mode, detail); }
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
// Star rating after every game. Kept on this device; on the live site it also goes to the developer with the
// feedback (rating + a one-line game summary). On a test build nothing is sent: "Share my ratings" lets the
// player pass them on themselves (WhatsApp, SMS...) when they choose to.
let rateDone = false;
function rateList() { try { return JSON.parse(store.get('ratings', '[]')) || []; } catch (e) { return []; } }
function resetRate() { rateDone = false; if ($('resComment')) { $('resComment').hidden = true; $('resCommentText').value = ''; $('resCommentSend').disabled = false; } $('resRateLbl').textContent = 'Rate this game'; $('resStars').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false')); $('resShare').hidden = online.on || !!PORTAL || !rateList().length; }
$('resStars').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const v = +b.dataset.v;
  $('resStars').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.v <= v)));
  const game = [$('resEyebrow').textContent, $('resTitle').textContent, $('resSub').textContent].filter(Boolean).join(' · ').slice(0, 300);
  const list = rateList(), entry = { at: (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'))(new Date()), stars: v, game, ver: APP_VERSION };
  if (rateDone) list.pop(); list.push(entry); while (list.length > 60) list.shift(); store.set('ratings', JSON.stringify(list));
  $('resRateLbl').textContent = 'Thanks! ' + '★'.repeat(v); $('resShare').hidden = online.on || !!PORTAL;
  if (online.on && !rateDone) { try { await sb('/rest/v1/rpc/game_feedback_send', { p_id: online.id, p_secret: online.secret, p_rating: v, p_message: 'Post-game rating · ' + game, p_platform: PLATFORM, p_version: APP_VERSION, p_device: (navigator.userAgent || '').slice(0, 200) }); } catch (err) {} }
  rateDone = true; const fb = $('resComment'); if (fb) fb.hidden = false;
});
$('resCommentSend') && $('resCommentSend').addEventListener('click', async () => {
  const t = $('resCommentText').value.trim(); if (!t) return; $('resCommentSend').disabled = true;
  if (online.on) { try { await sb('/rest/v1/rpc/game_feedback_send', { p_id: online.id, p_secret: online.secret, p_rating: null, p_message: 'Comment · ' + t.slice(0, 500), p_platform: PLATFORM, p_version: APP_VERSION, p_device: (navigator.userAgent || '').slice(0, 200) }); } catch (err) {} }
  $('resComment').hidden = true; $('resRateLbl').textContent = 'Thanks, we read every comment.';
});
// Rating pop-up: after the 3rd finished match (again after the 8th and 20th if not rated). It drives the result
// screen's own stars and comment box, so a rating is recorded and sent exactly as before (nothing sent on a test build).
const RATE_ASK_AT = [3, 8, 20];
function noteFinishedMatch(mode) {
  if (!/^(quick|career|challenge)$/.test(mode || '')) return;
  const n = (+store.get('finished', '0') || 0) + 1; store.set('finished', String(n));
  if (store.get('rated', '') === '1' || !RATE_ASK_AT.includes(n) || PORTAL) return;
  setTimeout(() => { if (!$('result').hidden) { $('rateAskMore').hidden = true; $('rateAskStars').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false'));
    $('rateAskTitle').textContent = 'Enjoying PlayPadel?'; $('rateAsk').hidden = false; } }, 1400);
}
$('rateAskStars').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = +b.dataset.v;
  $('rateAskStars').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.v <= v)));
  const rb = $('resStars').querySelector('[data-v="' + v + '"]'); if (rb) rb.click();
  store.set('rated', '1'); $('rateAskTitle').textContent = v >= 4 ? 'Thank you!' : 'Thanks, tell us more'; $('rateAskMore').hidden = false; $('rateAskText').focus(); });
$('rateAskSend').addEventListener('click', () => { const t = $('rateAskText').value.trim();
  if (t && $('resCommentText')) { $('resCommentText').value = t; $('resCommentSend').click(); } $('rateAskText').value = ''; $('rateAsk').hidden = true; });
$('rateAskLater').addEventListener('click', () => { $('rateAsk').hidden = true; });
$('resShare').addEventListener('click', async () => {
  const list = rateList(), avg = list.reduce((a, r) => a + r.stars, 0) / Math.max(1, list.length);
  const text = 'PlayPadel test ratings (' + list.length + ' games, average ' + avg.toFixed(1) + '/5)\n' + list.slice(-15).map(r => r.at + ' ' + '★'.repeat(r.stars) + ' ' + r.game).join('\n');
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { return; }
  open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
});
function renderOnlineBits() {
  document.querySelectorAll('.online-only').forEach(el => { el.hidden = !online.on; });
  if (PORTAL) document.querySelectorAll('#home .credit a').forEach(a => a.replaceWith(document.createTextNode(a.textContent)));   // portals: no outbound links
  const el = $('saveState'); if (el && online.on) el.textContent = online.id ? (online.synced === false ? 'Saved on this phone · cloud sync pending' : 'Saved to the cloud · ranked online') : 'Saved on this phone';
  const cd = $('restoreCodeShow'); if (cd) { cd.textContent = online.code ? online.code.slice(0, 4) + '-' + online.code.slice(4) : 'Connect to the internet to get your code'; cd.classList.toggle('empty', !online.code); }
  $('verTag').textContent = 'v' + APP_VERSION + (online.on ? ' · ' + PLATFORM : '');
}

// ------------------------------------------------------------------ installable app (PWA) when served from the website
(() => {
  if (EMBEDDED) return;
  const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
  if (!PORTAL && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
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
