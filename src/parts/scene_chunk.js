// ------------------------------------------------------------------ audio (synthesised, no files)
let actx = null;
function audio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } try { if (actx && actx.state === 'suspended') actx.resume(); } catch (e) {} return actx; }
function noise(ctx, dur) { const b = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * dur | 0), ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; }
let noiseBuf = null;
function nz(ctx, dur) { if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loopStart = 0; s.loopEnd = 2; s.loop = dur > 1.9; return s; }
let master = null;
function out(ctx) { if (!master) { master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 4; master.connect(ctx.destination); } return master; }
function env(ctx, t, peak, a, d) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); return g; }
function tone(ctx, t, type, f0, f1, dur, vol, dest) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = env(ctx, t, vol, .002, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05); }
function burst(ctx, t, ftype, freq, q, dur, vol, dest, off = 0) { const n = nz(ctx, dur), f = ctx.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q;
  const g = env(ctx, t, vol, .001, dur); n.connect(f); f.connect(g); g.connect(dest); n.start(t, off + Math.random()); n.stop(t + dur + .05); }
const SFXQ = [];
function sfx(kind, vol = 1) {
  if (!settings.sound) return; const ctx = audio(); if (!ctx) return;
  // Never queue sounds the device cannot play: a suspended or interrupted audio context (before the
  // first tap, during a phone call) has a frozen clock, so scheduled nodes never end and pile up in
  // native memory. Also cap the rate, so a burst of events (or accelerated play) cannot flood it.
  if (ctx.state !== 'running') return;
  const nowMs = performance.now(); SFXQ.push(nowMs); while (SFXQ.length && nowMs - SFXQ[0] > 1000) SFXQ.shift(); if (SFXQ.length > 40) return;
  const t = ctx.currentTime + .005, o = out(ctx), pr = .92 + Math.random() * .16;
  if (kind === 'hit' || kind === 'smash' || kind === 'soft') {
    // padel "pock": hollow foam-core body + short string/face crack
    const big = kind === 'smash', soft = kind === 'soft';
    tone(ctx, t, 'sine', (big ? 210 : 260) * pr, 90, big ? .09 : .06, (soft ? .25 : .6) * vol, o);
    burst(ctx, t, 'bandpass', (big ? 1500 : 1900) * pr, 2.2, big ? .05 : .035, (soft ? .2 : .55) * vol, o);
    burst(ctx, t, 'highpass', 4200, .7, .012, (soft ? .08 : .3) * vol, o);
    // hollow "pock" of a pressurised padel ball (mid range: phone speakers play it) and the racket's foam-core body
    burst(ctx, t, 'bandpass', (soft ? 950 : 780) * pr, 6, soft ? .045 : .06, (soft ? .22 : .42) * vol, o);
    tone(ctx, t, 'triangle', (big ? 150 : 175) * pr, 70, big ? .12 : .08, (soft ? .12 : big ? .5 : .3) * vol, o);
    if (big) burst(ctx, t + .004, 'lowpass', 900, .8, .05, .35 * vol, o);   // smash: extra weight
  } else if (kind === 'glass') {
    // heavy "thwack" of a ball into a 12 mm glass panel. No high ring (that read as a ping on phone speakers): a short
    // slap, a mid-range panel thump that small speakers can play, and a low body for headphones and laptops.
    burst(ctx, t, 'lowpass', 1500, .7, .028, .45 * vol, o);            // contact slap
    burst(ctx, t, 'bandpass', 420 * pr, 1.1, .085, .75 * vol, o);      // panel thump
    tone(ctx, t, 'sine', 240 * pr, 110, .11, .55 * vol, o);            // body, audible on phones
    tone(ctx, t, 'sine', 95 * pr, 50, .18, .45 * vol, o);              // low weight (headphones)
    burst(ctx, t + .018, 'bandpass', 260, 3, .07, .14 * vol, o);       // frame shudder
  } else if (kind === 'mesh') {
    // fence rattle: a few metallic ticks through a comb-like resonator
    for (let i = 0; i < 6; i++) burst(ctx, t + i * .022 + Math.random() * .01, 'bandpass', 3000 + Math.random() * 2500, 9, .05, (.22 - i * .03) * vol, o);
    tone(ctx, t, 'sine', 110, 70, .12, .2 * vol, o);
  } else if (kind === 'bounce') {
    tone(ctx, t, 'sine', 120 * pr, 70, .05, .25 * vol, o); burst(ctx, t, 'bandpass', 700, 1.2, .025, .12 * vol, o);
  } else if (kind === 'squeak') {
    tone(ctx, t, 'triangle', 2300 * pr, 3100, .07, .05 * vol, o);
  } else if (kind === 'cheer' || kind === 'groan') { applause(kind === 'cheer' ? vol : vol * .35, kind === 'groan'); }
}
function applause(vol = 1, ooh = false) {
  if (!settings.sound) return; const ctx = audio(); if (!ctx) return; const t0 = ctx.currentTime, o = out(ctx);
  if (ooh) { const n = nz(ctx, 1.2), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(420, t0); f.frequency.linearRampToValueAtTime(300, t0 + 1); f.Q.value = 4;
    const g = env(ctx, t0, .16 * vol, .25, .9); n.connect(f); f.connect(g); g.connect(o); n.start(t0, Math.random()); n.stop(t0 + 1.3); return; }
  const claps = Math.round(40 * Math.min(1.5, vol));
  for (let i = 0; i < claps; i++) { const t = t0 + Math.pow(Math.random(), 1.6) * 1.5; burst(ctx, t, 'bandpass', 1100 + Math.random() * 1400, 1.4, .03, (.05 + Math.random() * .06) * vol, o); }
  const n = nz(ctx, 1.6), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .6;
  const g = env(ctx, t0, .07 * vol, .2, 1.3); n.connect(f); f.connect(g); g.connect(o); n.start(t0, Math.random()); n.stop(t0 + 1.7);
}
// Background: a Lowveld day in the bush instead of the old filtered-noise crowd murmur (owner, 26 Dec). A soft breeze,
// birds (warblers, a dove's "coo-coo-coo", a whistling bou-bou call), now and then a distant elephant trumpet or a
// lion's roar far off. All made in Web Audio (no recordings, nothing to license), low enough to sit under the game.
let crowdNode = null;
function crowd(on) {
  const ctx = actx; if (!ctx) return;
  if (!on || !settings.sound) { if (crowdNode) { const c = crowdNode; crowdNode = null; clearTimeout(c.tm); try { c.g.gain.setTargetAtTime(0, ctx.currentTime, .4); setTimeout(() => { try { c.n.stop(); c.g.disconnect(); } catch (e) {} }, 2000); } catch (e) {} } return; }
  if (crowdNode) return;
  const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, 1.2); g.connect(out(ctx));
  const n = nz(ctx, 4); n.loop = true; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
  const bg = ctx.createGain(); bg.gain.value = .006; n.connect(hp); hp.connect(lp); lp.connect(bg); bg.connect(g); n.start();   // breeze through the grass
  const node = crowdNode = { n, g, tm: 0, nextBig: ctx.currentTime + 18 + Math.random() * 20 };
  const R = (a, b) => a + Math.random() * (b - a);
  // space: a faint echo off the bush so calls sound far away rather than in your ear
  const dl = ctx.createDelay(1), fb = ctx.createGain(), dlf = ctx.createBiquadFilter(), wet = ctx.createGain(); dl.delayTime.value = .21; fb.gain.value = .28; dlf.type = 'lowpass'; dlf.frequency.value = 2400; wet.gain.value = .35;
  const bus = ctx.createGain(); bus.connect(g); bus.connect(dl); dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(wet); wet.connect(g);
  // one bird note: pitch glide + vibrato (fm) + a little roughness (am), panned, softened by distance
  const note = (t, f0, f1, d, v, pan, o = {}) => { const osc = ctx.createOscillator(), e = ctx.createGain(), lp = ctx.createBiquadFilter(), pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f0, t); if (o.peak) { osc.frequency.linearRampToValueAtTime(o.peak, t + d * .4); osc.frequency.linearRampToValueAtTime(f1, t + d); } else osc.frequency.exponentialRampToValueAtTime(f1, t + d);
    if (o.vib) { const m = ctx.createOscillator(), mg = ctx.createGain(); m.frequency.value = o.vib; mg.gain.value = o.vibD || f0 * .03; m.connect(mg); mg.connect(osc.frequency); m.start(t); m.stop(t + d + .02); }
    lp.type = 'lowpass'; lp.frequency.value = o.lp || 7000; const vv = v * 1.7 * R(.75, 1.15);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vv, t + Math.min(.03, d * .25)); e.gain.setValueAtTime(vv * .8, t + d * .7); e.gain.exponentialRampToValueAtTime(.0001, t + d);
    osc.connect(lp); lp.connect(e); if (pn) { pn.pan.value = pan; e.connect(pn); pn.connect(bus); } else e.connect(bus); osc.start(t); osc.stop(t + d + .03); };
  const BIRDS = [
    [5, (t, p) => { const k = 4 + (Math.random() * 4 | 0); for (let i = 0; i < k; i++) note(t + i * .1, R(2200, 2600), R(2900, 3400), .07, .010, p, { vib: 40, vibD: 120 }); note(t + k * .1 + .05, 3200, 2400, .16, .011, p); }],                                   // dark-capped bulbul: chit-chit-chirrup
    [4, (t, p) => { const f = R(560, 620); note(t, f, f * .95, .22, .014, p, { vib: 28, vibD: 8, lp: 1600 }); note(t + .34, f * 1.06, f, .38, .016, p, { vib: 28, vibD: 8, lp: 1600 }); note(t + .86, f, f * .94, .26, .013, p, { vib: 28, vibD: 8, lp: 1600 }); }],   // cape turtle dove: work-HAR-der
    [3, (t, p) => { let tt = t, gap = .42; for (let i = 0; i < 9; i++) { note(tt, 520 - i * 6, 470 - i * 6, .13, .011 * (1 - i * .06), p, { lp: 1400 }); tt += gap; gap *= .84; } }],                                                               // emerald-spotted wood dove: falling, quickening du-du-du
    [3, (t, p) => { note(t, 1150, 1100, .26, .013, p, { vib: 6, vibD: 10 }); note(t + .3, 900, 860, .3, .012, -p, { vib: 6, vibD: 10 }); }],                                                                                                          // tropical boubou duet
    [2, (t, p) => { const b = R(5200, 6400); note(t, b, b * .72, .08, .006, p); note(t + .15, b * .98, b * .7, .08, .006, p); if (Math.random() < .5) note(t + .3, b, b * .72, .08, .005, p); }],                                                    // sunbird tsip
    [2, (t, p) => { note(t, 1700, 2300, .32, .010, p, { peak: 2600, vib: 9, vibD: 60 }); for (let i = 0; i < 3; i++) note(t + .5 + i * .2, 2000, 1700, .12, .008, p); }],                                                                              // fish eagle far off: weee-ah, hyo-hyo-hyo
    [1, (t, p) => { for (let i = 0; i < 3; i++) note(t + i * .5, 760, 620, .36, .018, p * (1 - i * .4), { type: 'sawtooth', lp: 1300, vib: 30, vibD: 25 }); }] ];                                                                                     // hadeda flying over: haa-haa-haa
  const WSUM = BIRDS.reduce((a, b) => a + b[0], 0);
  const bird = t => { let x = Math.random() * WSUM; for (const [w, f] of BIRDS) { if ((x -= w) <= 0) { f(t, R(-.85, .85)); return; } } };
  const elephant = t => { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), e = ctx.createGain(), vib = ctx.createOscillator(), vg = ctx.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(380, t); o.frequency.linearRampToValueAtTime(720, t + .35); o.frequency.linearRampToValueAtTime(640, t + 1.1); o.frequency.linearRampToValueAtTime(520, t + 1.5);
    o2.frequency.setValueAtTime(383, t); o2.frequency.linearRampToValueAtTime(726, t + .35); o2.frequency.linearRampToValueAtTime(646, t + 1.1); o2.frequency.linearRampToValueAtTime(524, t + 1.5);
    vib.frequency.value = 7; vg.gain.value = 18; vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 2.5; f2.type = 'lowpass'; f2.frequency.value = 2600;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.05, t + .25); e.gain.setValueAtTime(.045, t + 1.1); e.gain.exponentialRampToValueAtTime(.0001, t + 1.7);
    o.connect(f); o2.connect(f); f.connect(f2); f2.connect(e); e.connect(bus); [o, o2, vib].forEach(x => { x.start(t); x.stop(t + 1.8); });
    burst(ctx, t, 'bandpass', 1800, 1.5, .5, .012, g); };                                                                                                                                                       // trumpet, far off
  const lion = t => { const step = (t0, d, f0, f1, v) => { const o = ctx.createOscillator(), am = ctx.createOscillator(), ag = ctx.createGain(), lpf = ctx.createBiquadFilter(), e = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + d); am.frequency.value = R(22, 30); ag.gain.value = .5;
      lpf.type = 'lowpass'; lpf.frequency.value = 520; e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(v, t0 + d * .25); e.gain.exponentialRampToValueAtTime(.0001, t0 + d);
      const amp = ctx.createGain(); amp.gain.value = .5; am.connect(ag); ag.connect(amp.gain); o.connect(lpf); lpf.connect(amp); amp.connect(e); e.connect(bus); [o, am].forEach(x => { x.start(t0); x.stop(t0 + d + .05); }); };
    step(t, 1.9, 150, 85, .09); let tt = t + 2.3; for (let i = 0; i < 5; i++) { step(tt, .55 - i * .05, 120 - i * 6, 80, .07 - i * .01); tt += .75 + i * .12; } };                                                 // roar, then grunts fading
  const tick = () => { if (crowdNode !== node || !settings.sound) return; const t = ctx.currentTime + .05;
    bird(t); if (Math.random() < .12) bird(t + R(1.5, 3));   /* spread out: one call every 4-11 s, now and then two birds */
    if (t > node.nextBig) { (Math.random() < .55 ? elephant : lion)(t + R(.5, 2)); node.nextBig = t + R(70, 140); }
    node.tm = setTimeout(tick, R(4000, 11000)); };
  node.tm = setTimeout(tick, 600);
}
const SAY = { '0': 'love', '15': 'fifteen', '30': 'thirty', '40': 'forty', 'AD': 'advantage' };
function speak(text) {
  if (!settings.sound || settings.voice !== '1' || !('speechSynthesis' in window)) return;
  try { let t = String(text).replace(/·/g, ',').replace(/\s*–\s*/g, ' ');
    if (LANG === 'es') { const SE = { '0': 'nada', '15': 'quince', '30': 'treinta', '40': 'cuarenta', 'AD': 'ventaja' };   // Spanish umpire: quince nada, treinta iguales, iguales, ventaja, juego
      t = /^(\d+|AD) (\d+|AD)$/.test(t) ? t.replace(/^(\d+|AD) (\d+|AD)$/, (m, a, b) => a === b ? (a === '40' ? 'iguales' : (SE[a] || a) + ' iguales') : (SE[a] || a) + ' ' + (SE[b] || b)) : (typeof tr === 'function' ? tr(t) : t); }
    else t = t.replace(/^(\d+|AD) (\d+|AD)$/, (m, a, b) => a === b ? (a === '40' ? 'deuce' : (SAY[a] || a) + ' all') : (SAY[a] || a) + ' ' + (SAY[b] || b));
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t), v = umpireVoice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = LANG === 'es' ? 'es-ES' : 'en-GB';
    u.rate = .94; u.pitch = .9; u.volume = 1; speechSynthesis.speak(u); } catch (e) {}
}
// Umpire voice: the most natural English voice the device has (natural/neural/enhanced voices first, a British male
// umpire tone preferred), instead of the device default robot voice. Chosen once, when the voice list is ready.
let UMP_VOICE;
function umpireVoice() {
  if (UMP_VOICE !== undefined) return UMP_VOICE;
  const vs = (speechSynthesis.getVoices && speechSynthesis.getVoices()) || []; if (!vs.length) return null;
  const want = LANG === 'es' ? 'es' : 'en', loc = ((navigator.language || '').toLowerCase().match(/^es[-_](\w\w)/) || [])[1];
  const score = v => { const n = v.name.toLowerCase(), l = (v.lang || '').toLowerCase(); if (!l.startsWith(want)) return -1;
    if (want === 'es') { let s = 0; if (/natural|neural|enhanced|premium|wavenet|online/.test(n)) s += 60; if (loc && l.endsWith(loc)) s += 25; else if (/^es[-_]es/.test(l)) s += 15; if (/google/.test(n)) s += 6; if (/espeak|compact/.test(n)) s -= 80; return s; }
    let s = 0; if (/natural|neural|enhanced|premium|wavenet|online/.test(n)) s += 60;
    if (/^en[-_]gb/.test(l)) s += 25; else if (/^en[-_](au|ie|za|nz)/.test(l)) s += 15; else if (/^en[-_]us/.test(l)) s += 8;
    if (/ryan|thomas|daniel|arthur|oliver|george|uk english male|guy|william|liam|male/.test(n)) s += 12;
    if (/google/.test(n)) s += 6; if (/female|zira|hazel|susan|samantha|libby|sonia|maisie/.test(n)) s -= 4;
    if (/espeak|compact|novelty|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|albert|fred|junior|ralph|jester|organ|superstar/.test(n)) s -= 80;
    return s; };
  let best = null, bs = -1; for (const v of vs) { const sc = score(v); if (sc > bs) { bs = sc; best = v; } }
  UMP_VOICE = best; return best;
}
try { if ('speechSynthesis' in window) { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', () => { UMP_VOICE = undefined; }); } } catch (e) {}
function buzz(p) { try { if (settings.haptics !== '0' && navigator.vibrate) navigator.vibrate(p); } catch (e) {} }   // vibration can be turned off in Settings

// ------------------------------------------------------------------ three.js scene
const stageEl = $('stage');
// Start the 3D renderer safely. Try full quality, then lighter settings; if the browser cannot
// give us WebGL at all, show a clear message with Retry instead of a menu that silently does nothing.
function gfxFail(reason) {
  const d = document.createElement('div'); d.id = 'gfxFail'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-labelledby', 'gfxFailT');
  d.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:24px;background:#070d1a;color:#eef3ff;font:16px/1.5 system-ui,sans-serif;text-align:center';
  d.innerHTML = '<div style="max-width:420px"><h1 id="gfxFailT" style="font-size:24px;margin:0 0 10px">Your court couldn\u2019t load</h1>' +
    '<p style="opacity:.85;margin:0 0 18px">Your browser could not start the 3D graphics PlayPadel needs. Try turning on hardware acceleration in your browser settings, updating your browser, or using another device.</p>' +
    '<div style="display:grid;gap:10px"><button id="gfxRetry" style="min-height:48px;border:0;border-radius:12px;background:#c6f432;color:#0b1426;font-weight:800;font-size:16px">Retry</button>' +
    '<button id="gfxLow" style="min-height:48px;border:1px solid #334;border-radius:12px;background:transparent;color:#eef3ff;font-size:15px">Retry with low graphics</button>' +
    (window.PADEL_PORTAL ? '' : '<a href="https://www.lowveldpadel.co.za/" style="color:#c6f432;padding:10px">Back to Lowveld Padel</a>') + '</div>' +
    '<p style="opacity:.5;font-size:12px;margin-top:14px">Your saved progress is safe on this device.</p></div>';
  document.body.appendChild(d);
  d.querySelector('#gfxRetry').onclick = () => location.reload();
  d.querySelector('#gfxLow').onclick = () => { try { localStorage.setItem('padel3d.quality', 'low'); } catch (e) {} location.reload(); };
  try { console.warn('PlayPadel graphics unavailable:', reason); } catch (e) {}
  addEventListener('error', e => { if (String(e.message).includes('PP_NO_WEBGL')) e.preventDefault(); });
  throw new Error('PP_NO_WEBGL');
}
function makeRenderer() {
  const tries = [{ antialias: true, powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false }];
  let last = null;
  for (const o of tries) { try { return new THREE.WebGLRenderer(o); } catch (e) { last = e; } }
  return gfxFail(last && last.message);
}
const renderer = makeRenderer();
renderer.domElement.addEventListener('webglcontextlost', e => {          // GPU reset or memory pressure: pause, keep the match
  e.preventDefault(); try { if (typeof inMatch === 'function' && inMatch() && !S.paused) togglePause(); } catch (err) {}
  document.body.classList.add('gfx-lost');
}, false);
renderer.domElement.addEventListener('webglcontextrestored', () => { document.body.classList.remove('gfx-lost'); }, false);
const mobile = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
stageEl.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070d1a);
scene.fog = new THREE.FogExp2(0x5a4650, 0.0042); // subtle arena depth (Gemini); ~3% at 40 m, so the court stays clear
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);

// Less flat fill, stronger key: the court reads lit against a dark arena and player shadows show on the turf.
// Golden hour to match the Lowveld painting: warm low sun from behind the far end, cool-violet sky fill.
const hemi = new THREE.HemisphereLight(0xbfe8ff, 0x6150a0, 0.9); scene.add(hemi);   // owner palette: icy sky fill, violet (not grey) shadow fill
const sun = new THREE.DirectionalLight(0xffd6a6, 1.38);   // warm golden key
// High arena floodlights instead of a low harsh sun: short shadows preserve ball/feet clarity.
sun.position.set(-6, 14, -16); sun.castShadow = true; sun.shadow.normalBias = .018; sun.shadow.bias = -.00015;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 15, bottom: -15, near: 2, far: 50 });
scene.add(sun);

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
scene.background = new THREE.Color(0x0d1b3d);
// surroundings
// Surround colours are authored in sRGB and converted: r149 takes hex colours as linear, which turned the
// dark arena floor, runoff and stands into a pale slate grey that washed out the whole picture.
// Venue: the open Lowveld rooftop (default) or the old stadium with crowd stands (?venue=arena).
const VENUE = (() => { try { const q = new URLSearchParams(location.search).get('venue'); if (q === 'arena' || q === 'rooftop') return q;
  const v = localStorage.getItem('padel3d.venue'); return v === 'rooftop' ? 'rooftop' : 'arena'; } catch (e) { return 'arena'; } })();   // owner 27 Dec: stadium (crowd all round) by default; Settings > Venue keeps the rooftop
const srgb = hex => new THREE.Color(hex).convertSRGBToLinear();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: srgb(0x070b12), roughness: 1 }));
ground.visible = VENUE === 'arena'; // complete arena ground; rooftop retains the painted horizon
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true; scene.add(ground);
// court turf
// Original high-resolution turf: multi-scale, non-striped fibre and sand grain.
const COURT_COLOURS = { blue: ['#0b56f8', 0x1a2433], teal: ['#0e6373', 0x16252c], midnight: ['#10254e', 0x171f2b], green: ['#0b513c', 0x18241f], grey: ['#39485b', 0x222d3a] };   // blue = owner-approved royal blue (London Padel Club sample #0B56F8-#0E5DF9)
const makeTurf = hex => {
  const t=canvasTex(1024,2048,(g,w,h)=>{
    const base=[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16)), rnd=mulberry32(0x50414445);
    const img=g.createImageData(w,h),d=img.data;
    // Correlated macro grain with finer irregular individual filaments, no visible repeating stripes.
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4, broad=2.6*Math.sin(x*.028+y*.017)+1.8*Math.sin(y*.043-x*.019);
      const u=rnd(),noise=(u-.5)*17+(rnd()-.5)*7+broad;
      const sand=u>.977?11:0;
      // A baked, broad centre-to-edge light falloff gives the court volume
      // without an extra render pass or flickering additive floor lights.
      const nx=2*x/w-1,ny=2*y/h-1,lit=1.06-.13*nx*nx-.045*ny*ny;
      d[i]=clamp(base[0]*lit+noise*.55+sand,0,255);d[i+1]=clamp(base[1]*lit+noise*.88+sand,0,255);d[i+2]=clamp(base[2]*lit+noise*1.2+sand,0,255);d[i+3]=255;
    }
    g.putImageData(img,0,0);
    // Short flecks aligned roughly with the groomed turf, never long painted bands.
    for(let i=0;i<58000;i++){
      g.fillStyle=i%3?'rgba(0,7,30,.17)':'rgba(180,211,247,.09)';
      g.fillRect(rnd()*w,rnd()*h,.65+rnd()*.9,1.2+rnd()*2.4);
    }
    // Subtle wear at the service zones, with dark edges where the turf meets the glass.
    for(const z of [.18,.42,.58,.82]) for(const x of [.25,.75]){
      const q=g.createRadialGradient(w*x,h*z,0,w*x,h*z,w*.18);q.addColorStop(0,'rgba(174,195,216,.038)');q.addColorStop(1,'rgba(174,195,216,0)');g.fillStyle=q;g.fillRect(0,0,w,h);
    }
    for(const [x0,y0,x1,y1] of [[0,0,48,0],[w,0,w-48,0],[0,0,0,48],[0,h,0,h-48]]){
      const q=g.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,'rgba(0,8,26,.24)');q.addColorStop(1,'rgba(0,8,26,0)');g.fillStyle=q;g.fillRect(0,0,w,h);
    }
  });
  t.anisotropy=Math.min(16,renderer.capabilities?.getMaxAnisotropy?.()||8);
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
  return t;
};
let turfColour=COURT_COLOURS[settings.court]?settings.court:'blue';
const turf=makeTurf(COURT_COLOURS[turfColour][0]);
// Colour grade baked in sRGB. Do not multiply the blue by the warm key or the sky
// fill: a calibrated surface is the same on all quality tiers and orientations.
const court=new THREE.Mesh(new THREE.PlaneGeometry(COURT_X*2,COURT_Z*2),new THREE.MeshBasicMaterial({map:turf,toneMapped:false,fog:false}));
court.rotation.x=-Math.PI/2;scene.add(court);
// Retain grounding and directional shadows with a single separate, neutral overlay.
// The existing static/dynamic shadow policy still controls when the shadow map updates.
const courtShade=new THREE.Mesh(court.geometry,new THREE.ShadowMaterial({color:0x000000,opacity:.30,depthWrite:false,toneMapped:false,fog:false}));
courtShade.name='Court shadow overlay';courtShade.rotation.x=-Math.PI/2;courtShade.position.y=.002;courtShade.receiveShadow=true;scene.add(courtShade);
const apronTex = canvasTex(256, 256, (g,w,h) => {
  g.fillStyle='#d6dfec';g.fillRect(0,0,w,h);const rnd=mulberry32(0x52554e4f);
  for(let i=0;i<10000;i++){g.fillStyle=rnd()<.5?'rgba(0,0,0,.10)':'rgba(255,255,255,.13)';g.fillRect(rnd()*w,rnd()*h,1,1);}
  // Reinforced dark surround of the actual turf, baked into the runoff texture.
  const x=w*(.5-COURT_X/(RUNOFF_X*2)),z=h*(.5-COURT_Z/(COURT_Z*2+3));
  g.strokeStyle='rgba(15,25,42,.45)';g.lineWidth=2;g.strokeRect(x-2,z-2,w-2*x+4,h-2*z+4);
});
const apron = new THREE.Mesh(new THREE.PlaneGeometry(RUNOFF_X * 2, COURT_Z * 2 + 3), new THREE.MeshStandardMaterial({ color: 0x172333, map: apronTex, roughness: .95 }));
apron.rotation.x = -Math.PI / 2; apron.position.y = -0.005; apron.receiveShadow = true; scene.add(apron);
function setCourtColour(name) { name=COURT_COLOURS[name]?name:'blue'; const c=COURT_COLOURS[name];
  if(name!==turfColour){const old=court.material.map;court.material.map=makeTurf(c[0]);court.material.needsUpdate=true;turfColour=name;if(old)old.dispose();}
  apron.material.color.copy(srgb(c[1])); }
setCourtColour(settings.court);
const lineMat = new THREE.MeshBasicMaterial({color:srgb(0xf7f9fd),toneMapped:false});
// Exact FIP court markings: 5 cm wide service lines at ±6.95 m, and
// centre line protruding 20 cm past each service line, NOT ticks at the back walls.
const LINE_W=.05, LINE_EXT=.20;
const courtMarkings=[];
function line(w,d,x,z){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),lineMat);m.rotation.x=-Math.PI/2;
  m.position.set(x,.008,z);m.name='Court marking';courtMarkings.push({w,d,x,z});scene.add(m);}
line(COURT_X*2,LINE_W,0,SVC_Z);line(COURT_X*2,LINE_W,0,-SVC_Z);
line(LINE_W,2*(SVC_Z+LINE_W/2+LINE_EXT),0,0);

// walls: glass + mesh
// A single transparent pass per panel; the faint reflections and panel seams
// live in a baked texture, not extra obstructing geometry or a reflection pass.
const glassTex = canvasTex(128,256,(g,w,h)=>{
  const t=g.createLinearGradient(0,0,w,h);t.addColorStop(0,'rgba(194,228,255,.58)');t.addColorStop(.42,'rgba(165,213,240,.16)');t.addColorStop(.8,'rgba(160,205,240,.23)');t.addColorStop(1,'rgba(208,232,255,.4)');
  g.fillStyle=t;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(217,240,255,.82)';g.fillRect(0,0,1,h);g.fillRect(w-1,0,1,h);g.fillRect(0,0,w,2);
  g.fillStyle='rgba(215,239,255,.40)';g.fillRect(8,0,2,h);
},[4,1]);
const glassMat = new THREE.MeshStandardMaterial({ color: srgb(0xd9ebfa), map:glassTex, transparent: true, opacity: .20, roughness: .12, metalness: .06, side: THREE.DoubleSide, depthWrite: false });
glassMat.forceSinglePass=true;
// Fresnel sheen: glass brightens and becomes more opaque at grazing angles, so the walls read as real glass panes.
const glassFresnel = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>',
  'float frn = pow(1.0 - abs(dot(normalize(-vViewPosition), normalize(normal))), 3.0); gl_FragColor.rgb += vec3(.75, .85, .95) * frn * .12; gl_FragColor.a = min(1.0, gl_FragColor.a + frn * .12);\n#include <dithering_fragment>'); };
glassMat.onBeforeCompile = glassFresnel; glassMat.customProgramCacheKey = () => 'glass-fresnel';
const sideGlassTex=glassTex.clone();sideGlassTex.repeat.set(2,1);sideGlassTex.needsUpdate=true;
const sideGlassMat=glassMat.clone();sideGlassMat.map=sideGlassTex;sideGlassMat.forceSinglePass=true;sideGlassMat.onBeforeCompile=glassFresnel;sideGlassMat.customProgramCacheKey=()=>'glass-fresnel';
// Welded square wire mesh (50 x 50 mm look), as on real padel fences.
const meshTex = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(26,33,41,.77)'; g.lineWidth = 4;
  g.strokeRect(0, 0, w, h); }, [1, 1]);
function meshMaterial(rx, ry) { const t = meshTex.clone(); t.needsUpdate = true; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx*6, ry*6);
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false }); }
const frameMat = new THREE.MeshStandardMaterial({ color: srgb(0x303b45), roughness: .50, metalness: .18 }); // black powder-coated steel
function panel(w, h, mat, x, y, z, ry) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; }
function post(x, z, h) { const p = new THREE.Mesh(new THREE.BoxGeometry(.08, h, .08), frameMat); p.position.set(x, h / 2, z); p.castShadow = true; scene.add(p); }
// The back glass at your end sits between the follow camera and the court: a near-clear pane (no reflection
// map, faint edges) so it does not lay a milky veil and bright seam lines over the whole court.
const nearGlassTex = canvasTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(210,235,255,.5)'; g.fillRect(0, 0, w, 3); }, [4, 1]);
const nearGlassMat = new THREE.MeshStandardMaterial({ color: 0xc7eaff, map: nearGlassTex, transparent: true, opacity: .1, roughness: .1, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
nearGlassMat.forceSinglePass = true;
for (const s of [-1, 1]) {
  panel(COURT_X * 2, BACK_GLASS_H, s > 0 ? nearGlassMat : glassMat, 0, BACK_GLASS_H / 2, s * COURT_Z, 0);               // back glass
  if (s < 0) panel(COURT_X * 2, BACK_H - BACK_GLASS_H, meshMaterial(30, 3), 0, BACK_GLASS_H + .5, s * COURT_Z, 0); // camera side left open for the view
  for (const sx of [-1, 1]) {
    // FIP stepped side wall: 2 m of 3 m-high glass at the back wall, then 2 m of 2 m-high glass, with mesh above each
    // (to 4 m and 3 m), then 3 m mesh to the net. No gaps: the mesh sits directly on the glass.
    panel(2, SIDE_H, sideGlassMat, sx * COURT_X, SIDE_H / 2, s * (COURT_Z - 1), Math.PI / 2);
    panel(2, 2, sideGlassMat, sx * COURT_X, 1, s * (COURT_Z - 3), Math.PI / 2);
    panel(2, 1, meshMaterial(6, 3), sx * COURT_X, 2.5, s * (COURT_Z - 3), Math.PI / 2);
    // corner panel: 1 m of mesh above the glass, stepping the wall from 4 m down to 3 m (FIP layout)
    panel(2, 1, meshMaterial(6, 3), sx * COURT_X, SIDE_H + .5, s * (COURT_Z - 1), Math.PI / 2);
  }
}
// Steel structure as on a real court: square columns every 2 m with base plates, rails along the glass and mesh
// tops and a bottom beam (FIP variant 1 layout, as in the owner's reference photos).
{ const accent = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x2c3036).convertSRGBToLinear(), roughness: .4, metalness: .6 });   // anthracite powder-coat (orange read as a toy gantry)
  const col = (x, z, h, mat, w) => { const c = new THREE.Mesh(new THREE.BoxGeometry(w || .1, h, w || .1), mat || frameMat); c.position.set(x, h / 2, z); c.castShadow = true; scene.add(c);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(.24, .02, .24), frameMat); plate.position.set(x, .01, z); scene.add(plate); };
  for (const sx of [-1, 1]) for (let z = -8; z <= 8; z += 2) { if (Math.abs(z) < 1) continue; col(sx * COURT_X, z, Math.abs(z) === 8 ? BACK_H : SIDE_H); }
  for (let x = -3; x <= 3; x += 2) col(x, -COURT_Z, BACK_H);
  // corner columns run to the top of the 4 m corner (back glass + mesh); there is no frame above the walls on a real court
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) col(sx * COURT_X, sz * COURT_Z, BACK_H, frameMat, .12);
  // Court lighting as on the reference panoramic courts: four curved light posts standing just outside the side
  // fences, arms bending in over the wall, each carrying two LED floodlights aimed down at the court. Each light
  // throws a soft warm pool on the turf (additive decal, no extra real-time lights, so phones stay fast).
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff5e2, toneMapped: false });
  const poolTex = canvasTex(128, 128, (g, w, h) => { const q = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); q.addColorStop(0, 'rgba(255,236,200,.55)'); q.addColorStop(.55, 'rgba(255,226,180,.18)'); q.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: .7 });
  const haloTex = canvasTex(64, 64, (g, w, h) => { const q = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); q.addColorStop(0, 'rgba(255,248,225,1)'); q.addColorStop(.3, 'rgba(255,236,190,.45)'); q.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  for (const sx of [-1, 1]) for (const z of [-8, -1.5]) {   // far half only: posts on the near half would cut across your view
    const bx = sx * (COURT_X + .25), curve = new THREE.CatmullRomCurve3([new THREE.Vector3(bx, 0, z), new THREE.Vector3(bx, 5.2, z), new THREE.Vector3(bx - sx * .15, 6.25, z), new THREE.Vector3(bx - sx * .85, 6.7, z), new THREE.Vector3(bx - sx * 1.5, 6.6, z)]);
    const pole = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, .065, 8), frameMat); scene.add(pole);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(.26, .03, .26), frameMat); plate.position.set(bx, .015, z); scene.add(plate);
    for (const dz of [-.36, .36]) { const hx = bx - sx * 1.55, hz = z + dz;
      const body = new THREE.Mesh(new THREE.BoxGeometry(.5, .07, .32), frameMat); body.position.set(hx, 6.56, hz); body.rotation.z = sx * .35; scene.add(body);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(.44, .27), lampMat); face.rotation.x = Math.PI / 2; face.rotation.y = sx * .35; face.position.set(hx + sx * .01, 6.52, hz); scene.add(face);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8, toneMapped: false }));
      halo.position.set(hx, 6.45, hz); halo.scale.set(1.1, 1.1, 1); scene.add(halo); }
    void poolMat; }   // light pools on the turf removed: they flickered on phones
  const base = (len, x, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(len, .06, .08), frameMat); m.position.set(x, .03, z); m.rotation.y = ry; scene.add(m); };
  base(COURT_X * 2, 0, -COURT_Z, 0); for (const sx of [-1, 1]) base(COURT_Z * 2, sx * COURT_X, 0, Math.PI / 2);
  // navy kick band with the club name along the outside foot of the court, as on pro courts
  const band = canvasTex(1024, 64, (g, w, h) => { g.fillStyle = '#0b1526'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.font = '800 40px "Saira Condensed", Arial Narrow, sans-serif';
    for (let x = 30; x < w; x += 340) { g.fillStyle = '#d8f23a'; g.fillText('NOMZ', x, h / 2 + 2); g.fillStyle = '#ffffff'; g.fillText('PLAYPADEL', x + g.measureText('NOMZ ').width, h / 2 + 2); } }, [1, 1]);
  band.wrapS = THREE.RepeatWrapping;
  const bandAt = (len, x, z, ry) => { const t = band.clone(); t.needsUpdate = true; t.repeat.set(len / 6, 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(len, .22), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
    m.position.set(x, .11, z); m.rotation.y = ry; scene.add(m); };
  for (const sx of [-1, 1]) bandAt(COURT_Z * 2, sx * (COURT_X + .1), 0, sx * Math.PI / 2);
  bandAt(COURT_X * 2, 0, -(COURT_Z + .1), Math.PI); }
// Black steel rails along the top of the glass so every pane reads as a framed panel (not on your back glass,
// which would draw a bar across the bottom of the picture).
{ const rail = (len, y, x, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(len, .07, .07), frameMat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; scene.add(m); };
  rail(COURT_X * 2, BACK_GLASS_H, 0, -COURT_Z, 0); rail(COURT_X * 2, BACK_H, 0, -COURT_Z, 0);
  for (const sx of [-1, 1]) for (const s of [-1, 1]) rail(2, BACK_H, sx * COURT_X, s * (COURT_Z - 1), Math.PI / 2);
  for (const sx of [-1, 1]) for (const s of [-1, 1]) { rail(2, SIDE_H, sx * COURT_X, s * (COURT_Z - 1), Math.PI / 2); rail(2, 2, sx * COURT_X, s * (COURT_Z - 3), Math.PI / 2);
    rail(2, SIDE_H, sx * COURT_X, s * (COURT_Z - 3), Math.PI / 2); rail(SIDE_GLASS_Z - GATE_HI, SIDE_H, sx * COURT_X, s * (SIDE_GLASS_Z + GATE_HI) / 2, Math.PI / 2); } }
// The fence is physically split around the access openings; no transparent mesh in the doorway.
const gatePad = frameMat;   // gate frames in the same black steel as the posts
function gateFrame(x,z,w,h,y) { const m = new THREE.Mesh(new THREE.BoxGeometry(.12,h,w),gatePad); m.position.set(x,y,z); m.castShadow = true; scene.add(m); }
for (const sx of [-1,1]) {
  for (const s of [-1,1]) {
    const width = SIDE_GLASS_Z-GATE_HI;
    const fence = panel(width,SIDE_H,meshMaterial(width*3,9),sx*COURT_X,SIDE_H/2,s*(SIDE_GLASS_Z+GATE_HI)/2,Math.PI/2);
    fence.name = 'entrance-side-fence';
    gateFrame(sx*COURT_X,s*(GATE_HI+.06),.12,GATE_H+.12,(GATE_H+.12)/2);
    // Opening above is fenced; 2.1m of actual clear headroom below.
    panel(GATE_HI-GATE_LO,SIDE_H-GATE_H,meshMaterial(3,2.7),sx*COURT_X,(SIDE_H+GATE_H)/2,s*(GATE_LO+GATE_HI)/2,Math.PI/2).name='entrance-header-mesh';
    gateFrame(sx*COURT_X,s*(GATE_LO+GATE_HI)/2,GATE_HI-GATE_LO,.12,GATE_H+.06);
  }
  gateFrame(sx*COURT_X,0,GATE_LO*2,SIDE_H,SIDE_H/2);
}
// back-glass branding
for (const s of [-1, 1]) {
  const t = canvasTex(1024, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 54px "Saira Condensed", Arial Narrow, sans-serif'; g.fillStyle = 'rgba(216,242,58,.95)'; g.fillText('N O M Z', w / 2, h * .26);
    g.font = '800 120px "Saira Condensed", Arial Narrow, sans-serif'; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText('PLAYPADEL', w / 2, h * .66); });
  if (s > 0) continue;   // your own back glass stays clear
  const m = panel(1.86, .47, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), 0, 1.9, s * (COURT_Z + .01), s > 0 ? Math.PI : 0);
}
// net
// Tournament net: fine black knotted mesh with a faint dark body, white headband, black side posts.
const netTex = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(6,8,12,.16)'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(8,10,14,.96)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,1)'; for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) g.fillRect(x - 3, y - 3, 6, 6); }, [190, 16]);
netTex.anisotropy = 8;
const net = new THREE.Mesh(new THREE.PlaneGeometry(COURT_X * 2, NET_H - .06), new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
net.position.set(0, (NET_H - .06) / 2, 0); scene.add(net);
const tape = new THREE.Mesh(new THREE.BoxGeometry(COURT_X * 2, .075, .035), lineMat); tape.position.set(0, NET_H - .035, 0); scene.add(tape);
{ const bt = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#0b1424'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8f23a'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
    g.textBaseline = 'middle'; g.font = '800 50px "Saira Condensed", Arial Narrow, sans-serif'; const a = g.measureText('NOMZ ').width, b = g.measureText('PLAYPADEL').width, k = Math.min(1, (w * .86) / (a + b));
    g.save(); g.translate(w / 2, h / 2 + 2); g.scale(k, 1); g.textAlign = 'left'; g.fillStyle = '#d8f23a'; g.fillText('NOMZ ', -(a + b) / 2, 0); g.fillStyle = '#ffffff'; g.fillText('PLAYPADEL', -(a + b) / 2 + a, 0); g.restore(); });
  for (const f of [1, -1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .36), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false }));
    b.position.set(0, NET_H - .26, f * .012); b.rotation.y = f > 0 ? 0 : Math.PI; scene.add(b); } }
const netCable = new THREE.Mesh(new THREE.BoxGeometry(COURT_X * 2, .02, .02), frameMat); netCable.position.set(0, .03, 0); scene.add(netCable);
for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, NET_H + .06, 14), frameMat); p.position.set(sx * (COURT_X + .06), (NET_H + .06) / 2, 0); p.castShadow = true; scene.add(p); }
// Championship architecture is constructed in scene_fx.js. The common
// far-half curved LED court masts above are the only luminaires for both venues.
// No obsolete near-camera poles, suspended lamps or blank fascia planes.
// serve box highlight + landing ring
const boxHL = new THREE.Mesh(new THREE.PlaneGeometry(COURT_X, SVC_Z), new THREE.MeshBasicMaterial({ color: srgb(0xd8f23a), transparent: true, opacity: .10, depthWrite: false, toneMapped:false }));
boxHL.rotation.x = -Math.PI / 2; boxHL.position.y = .006; boxHL.visible = false; scene.add(boxHL);
const ring = new THREE.Mesh(new THREE.RingGeometry(.22, .3, 28), new THREE.MeshBasicMaterial({ color: 0xd8f23a, transparent: true, opacity: .8, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; ring.position.y = .008; ring.visible = false; scene.add(ring);

// serve target (you place it inside the diagonal box)
const reticle = new THREE.Group();
// Floor footprint, independent of the screen-space pinpoint drawn after projection.
const serveInk=new THREE.MeshBasicMaterial({color:srgb(0xd8f23a),transparent:true,opacity:.9,depthWrite:false,toneMapped:false});
reticle.add(new THREE.Mesh(new THREE.RingGeometry(.5,.63,36),serveInk));
for (const r of [0, Math.PI / 2]) { const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .06), serveInk); bar.rotation.z = r; reticle.add(bar); }
reticle.rotation.x = -Math.PI / 2; reticle.position.y = .012; reticle.visible = false; scene.add(reticle);

// ball, shadow, trail
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), new THREE.MeshStandardMaterial({ color: 0xd8f23a, emissive: 0x5a6b00, roughness: .5 }));
ballMesh.castShadow = true; scene.add(ballMesh);
const ballShadowTex=canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);r.addColorStop(0,'rgba(0,0,0,.9)');r.addColorStop(.46,'rgba(0,0,0,.5)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,w,h);});
const blob = new THREE.Mesh(new THREE.CircleGeometry(.15, 20), new THREE.MeshBasicMaterial({ map:ballShadowTex, color: 0xffffff, transparent: true, opacity: .45, depthWrite: false }));
blob.rotation.x = -Math.PI / 2; scene.add(blob);
// ball ribbon: one continuous tapering strip behind the ball (a single draw call, no per-frame garbage).
// The last RIB_N ball positions live in a ring buffer; each frame the strip is rebuilt facing the camera.
const RIB_N = 48, RIB_LIFE = .3, RIB = { n: 0, head: 0, pts: new Float32Array(RIB_N * 3), age: new Float32Array(RIB_N), clock: 0 };
const ribbon = (() => { const g = new THREE.BufferGeometry(), pos = new Float32Array(RIB_N * 2 * 3), col = new Float32Array(RIB_N * 2 * 4), idx = [];
  for (let i = 0; i < RIB_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.material.forceSinglePass = true; m.frustumCulled = false; m.visible = false; m.renderOrder = 2; scene.add(m); return m; })();
function trailReset() { RIB.n = 0; RIB.head = 0; ribbon.visible = false; }
function trailPush(x, y, z, dt) { RIB.clock += dt; const P = RIB.pts, h = RIB.head; P[h * 3] = x; P[h * 3 + 1] = y; P[h * 3 + 2] = z; RIB.age[h] = RIB.clock; RIB.head = (h + 1) % RIB_N; if (RIB.n < RIB_N) RIB.n++; }
const _rv = { ax: 0, ay: 0, az: 0 };
function trailDraw(cam, hot) {      // hot: 0 normal, 1 power shot (orange)
  let n = 0; while (n < RIB.n && RIB.clock - RIB.age[((RIB.head - 1 - n) % RIB_N + RIB_N) % RIB_N] <= RIB_LIFE) n++;   // only the last RIB_LIFE seconds, whatever the frame rate
  ribbon.visible = n > 2; if (n <= 2) return;
  const P = RIB.pts, pos = ribbon.geometry.attributes.position.array, col = ribbon.geometry.attributes.color.array;
  const cr = hot ? 1 : .85, cg = hot ? .48 : .95, cb = hot ? .18 : .23;
  for (let i = 0; i < RIB_N; i++) {
    const k = Math.min(i, n - 1), j = ((RIB.head - 1 - k) % RIB_N + RIB_N) % RIB_N, jn = ((RIB.head - 1 - Math.min(k + 1, n - 1)) % RIB_N + RIB_N) % RIB_N, jp = ((RIB.head - 1 - Math.max(k - 1, 0)) % RIB_N + RIB_N) % RIB_N;
    const x = P[j * 3], y = P[j * 3 + 1], z = P[j * 3 + 2];
    let dx = P[jp * 3] - P[jn * 3], dy = P[jp * 3 + 1] - P[jn * 3 + 1], dz = P[jp * 3 + 2] - P[jn * 3 + 2];       // direction along the path
    const vx = cam.x - x, vy = cam.y - y, vz = cam.z - z;                                                     // towards the camera
    let sx = dy * vz - dz * vy, sy = dz * vx - dx * vz, sz = dx * vy - dy * vx; const L = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
    const f = i < n ? 1 - (RIB.clock - RIB.age[j]) / RIB_LIFE : 0, w = .085 * Math.pow(f, .7); sx *= w / L; sy *= w / L; sz *= w / L;
    const o = i * 6; pos[o] = x + sx; pos[o + 1] = y + sy; pos[o + 2] = z + sz; pos[o + 3] = x - sx; pos[o + 4] = y - sy; pos[o + 5] = z - sz;
    const a = .83 * f * f, c = i * 8, hotHead = f*f*f*.36; col[c] = cr+(1-cr)*hotHead; col[c + 1] = cg+(1-cg)*hotHead; col[c + 2] = cb+(1-cb)*hotHead; col[c + 3] = a; col[c + 4] = col[c]; col[c + 5] = col[c + 1]; col[c + 6] = col[c + 2]; col[c + 7] = a; }
  ribbon.geometry.attributes.position.needsUpdate = true; ribbon.geometry.attributes.color.needsUpdate = true;
}
const trailPts = { set length(v) { trailReset(); } };   // old call sites reset the trail with trailPts.length = 0

