
// ------------------------------------------------------------------ players: jointed models
const matCache = new Map();
function mat(color, rough = .75, extra) { const k = color + rough + (extra ? JSON.stringify(extra) : ''); if (!matCache.has(k)) { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...(extra || {}) }); m.userData.shared = true; matCache.set(k, m); } return matCache.get(k); }
function shade(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); }
function shirtTexture(color, num, name) {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = shade(color, .72); g.fillRect(w * .22, 0, 10, h); g.fillRect(w * .78 - 10, 0, 10, h);     // side panels
    g.fillStyle = shade(color, 1.25); g.fillRect(0, 0, w, 7);                                                // collar band
    g.fillStyle = kitInk(color); g.font = 'bold 17px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(kitName(name), w * .5, h * .23, w * .46); g.font = 'bold 61px Arial, sans-serif';
    g.fillText(String(num), w * .5, h * .56);                                                                 // number on the back
    g.font = '800 20px "Saira Condensed", Arial Narrow, sans-serif'; g.fillText('PADEL', w * .06, h * .3); g.fillText('PADEL', w * .94, h * .3);
  });
}
const racketGeo = (() => {                      // padel racket: solid perforated teardrop head on a short bridge (45 cm long, 26 cm wide)
  const cy = -.285, rx = .13, ry = .135, a1 = .82, s = new THREE.Shape();
  s.moveTo(-.021, -.075); s.lineTo(.021, -.075);
  s.quadraticCurveTo(.03, -.13, rx * Math.cos(a1), cy + ry * Math.sin(a1));
  s.absellipse(0, cy, rx, ry, a1, Math.PI - a1 - Math.PI * 2, true);
  s.quadraticCurveTo(-.03, -.13, -.021, -.075);
  const tri = new THREE.Path(); tri.moveTo(0, -.102); tri.lineTo(-.03, -.152); tri.lineTo(.03, -.152); tri.lineTo(0, -.102); s.holes.push(tri);   // open bridge
  for (let y = -.185; y > -.4; y -= .029) for (let x = -.1; x <= .101; x += .029) {
    const nx = x / (rx * .82), ny = (y - cy) / (ry * .82); if (nx * nx + ny * ny > 1) continue;
    const h = new THREE.Path(); h.absarc(x, y, .0062, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelThickness: .004, bevelSize: .005, bevelSegments: 1, curveSegments: 10 });
  g.translate(0, 0, -.015); return g;
})();
const throatGeo = new THREE.CylinderGeometry(.016, .02, .2, 8);
const CONTACT_MAT = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .55, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c); })() });
const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const GEO = {
  torso: lathe([[.001, -.25], [.16, -.25], [.175, -.15], [.185, -.02], [.205, .12], [.215, .2], [.2, .245], [.12, .27], [.001, .27]]),     // waist → chest → shoulders
  shorts: lathe([[.001, -.16], [.178, -.16], [.184, -.12], [.178, -.02], [.168, .07], [.001, .07]]),
  thigh: new THREE.CapsuleGeometry(.066, .3, 4, 12), calf: new THREE.CapsuleGeometry(.05, .3, 4, 12),
  upper: new THREE.CapsuleGeometry(.047, .2, 4, 10), fore: new THREE.CapsuleGeometry(.038, .2, 4, 10),
  leg: new THREE.CapsuleGeometry(.074, .05, 4, 12), sleeve: new THREE.CapsuleGeometry(.062, .06, 4, 12),
  shoe: new THREE.CapsuleGeometry(.052, .16, 4, 12), sole: new THREE.BoxGeometry(.1, .022, .25), hand: new THREE.SphereGeometry(.045, 12, 10),
  collar: new THREE.TorusGeometry(.07, .018, 8, 20), toe: new THREE.SphereGeometry(.055, 12, 8), lace: new THREE.BoxGeometry(.006, .03, .12),
  stripe: new THREE.BoxGeometry(.012, .17, .05), band: new THREE.TorusGeometry(.04, .016, 8, 16), contact: new THREE.CircleGeometry(.55, 24), skull: new THREE.SphereGeometry(.115, 24, 18), brow: new THREE.CapsuleGeometry(.008, .035, 2, 6),
};
function makePlayer(look, num, marker, slot, name) {
  if (REAL.ready && realWanted() && slot != null) return makeRealPlayer(look, num, marker, slot, name);
  const g = new THREE.Group(), J = {};
  const skin = mat(look.skin, .7), shirtM = new THREE.MeshStandardMaterial({ map: shirtTexture(look.shirt, num, name), roughness: .8 });
  const shorts = mat(look.shorts, .85), sock = mat('#f3f6fb', .9), shoe = mat('#f3f6fb', .5), sole = mat(shade(look.shirt, .8), .6), hairM = mat(look.hairColor, .9);
  const pelvis = new THREE.Group(); pelvis.position.y = .9; g.add(pelvis); J.pelvis = pelvis;
  const sh = new THREE.Mesh(GEO.shorts, shorts); sh.position.y = -.03; pelvis.add(sh);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(GEO.stripe, mat(look.shirt, .7)); st.position.set(s * .182, -.06, 0); st.rotation.z = s * .1; pelvis.add(st); }
  J.legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * .095, -.1, 0); pelvis.add(hip);
    const thighSleeve = new THREE.Mesh(GEO.leg, shorts); thighSleeve.position.y = -.09; hip.add(thighSleeve);
    const thigh = new THREE.Mesh(GEO.thigh, skin); thigh.position.y = -.21; hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -.4; hip.add(knee);
    const calf = new THREE.Mesh(GEO.calf, skin); calf.position.y = -.19; calf.scale.set(1, 1, 1.08); knee.add(calf);
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(.045, .043, .1, 10), sock); sk.position.y = -.34; knee.add(sk);
    const foot = new THREE.Group(); foot.position.y = -.4; knee.add(foot);
    const sh1 = new THREE.Mesh(GEO.shoe, shoe); sh1.rotation.x = Math.PI / 2; sh1.scale.set(1, 1, .72); sh1.position.set(0, -.012, .05); foot.add(sh1);
    const sh2 = new THREE.Mesh(GEO.sole, sole); sh2.position.set(0, -.05, .05); foot.add(sh2);
    const cap = new THREE.Mesh(GEO.toe, mat(shade(look.shirt, .9), .5)); cap.position.set(0, -.03, .155); cap.scale.set(1, .55, .8); foot.add(cap);
    const lace = new THREE.Mesh(GEO.lace, mat(look.racket, .5)); lace.position.set(s * .052, -.012, .05); foot.add(lace);
    J.legs.push({ hip, knee });
  }
  const torso = new THREE.Group(); torso.position.y = .06; pelvis.add(torso); J.torso = torso;
  const chest = new THREE.Mesh(GEO.torso, shirtM); chest.position.y = .26; chest.scale.set(1.02, 1, .78); torso.add(chest);
  const collar = new THREE.Mesh(GEO.collar, mat(shade(look.shirt, .7), .8)); collar.rotation.x = Math.PI / 2; collar.position.y = .53; collar.scale.set(1, 1.15, 1); torso.add(collar);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.05, .055, .09, 10), skin); neck.position.y = .57; torso.add(neck);
  const head = new THREE.Group(); head.position.y = .71; torso.add(head); J.head = head;
  const skull = new THREE.Mesh(GEO.skull, skin); skull.scale.set(.9, 1.06, 1); head.add(skull);
  const jaw = new THREE.Mesh(GEO.skull, skin); jaw.scale.set(.62, .5, .7); jaw.position.set(0, -.062, .022); head.add(jaw);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), skin); ear.position.set(s * .108, 0, 0); ear.scale.set(.5, 1, .8); head.add(ear); }
  const hairCap = (sc = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.126 * sc, 20, 12, 0, Math.PI * 2, 0, Math.PI * .58), hairM); m.position.set(0, .016, -.012); m.scale.set(.98, 1.08, 1.08); return m; };
  const st = look.hair;
  if (st === 'short' || st === 'long' || st === 'ponytail' || st === 'headband') head.add(hairCap());
  if (st === 'buzz') { const m = hairCap(.985); m.material = mat(shade(look.hairColor, 1.1), 1); head.add(m); }
  if (st === 'long') { const b = new THREE.Mesh(new THREE.BoxGeometry(.2, .24, .06, 1, 1, 1), hairM); b.position.set(0, -.1, -.085); head.add(b); }
  if (st === 'ponytail') { const k = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8), hairM); k.position.set(0, .03, -.125); head.add(k);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.03, .012, .2, 8), hairM); t.position.set(0, -.07, -.145); t.rotation.x = .25; head.add(t); }
  if (st === 'headband') { const b = new THREE.Mesh(new THREE.TorusGeometry(.115, .016, 6, 24), mat(look.racket, .6)); b.rotation.x = Math.PI / 2; b.position.y = .045; head.add(b); }
  if (st === 'cap') { const c = new THREE.Mesh(new THREE.SphereGeometry(.124, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5), mat(look.racket, .6)); c.position.y = .02; head.add(c);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .012, 18, 1, false, -Math.PI / 2, Math.PI), mat(look.racket, .6)); v.position.set(0, .03, .07); v.scale.set(1, 1, .9); head.add(v); }
  J.arms = [];
  for (const s of [-1, 1]) {           // s = -1 is the right arm (model faces +z, so its right is -x)
    const shY = new THREE.Group(); shY.position.set(s * .245, .47, 0); torso.add(shY);
    const shX = new THREE.Group(); shY.add(shX);
    const sleeve = new THREE.Mesh(GEO.sleeve, mat(look.shirt, .8)); sleeve.position.y = -.04; shX.add(sleeve);
    const up = new THREE.Mesh(GEO.upper, skin); up.position.y = -.16; shX.add(up);
    const elbow = new THREE.Group(); elbow.position.y = -.29; shX.add(elbow);
    const fore = new THREE.Mesh(GEO.fore, skin); fore.position.y = -.13; elbow.add(fore);
    const hand = new THREE.Mesh(GEO.hand, skin); hand.scale.set(1, 1.15, .85); hand.position.y = -.28; elbow.add(hand);
    if (s === -1) { const band = new THREE.Mesh(GEO.band, mat(look.racket, .8)); band.rotation.x = Math.PI / 2; band.position.y = -.225; elbow.add(band); }
    const arm = { shY, shX, elbow };
    if (s === -1) { const rk = new THREE.Group(); rk.position.y = -.29; elbow.add(rk);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(.018, .017, .13, 8), mat('#1b1b1b', .5)); grip.position.y = -.01; rk.add(grip);     // short padel handle
      const butt = new THREE.Mesh(new THREE.CylinderGeometry(.021, .021, .012, 8), mat(shade(look.racket, .6), .5)); butt.position.y = .055; rk.add(butt);
      const head = new THREE.Mesh(racketGeo, [mat(look.racket, .4, { metalness: .15 }), mat('#16191f', .35)]); head.position.y = -.002; rk.add(head);
      arm.racket = rk; }
    J.arms.push(arm);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = dynShadows() && !(typeof liteLevel === 'function' && liteLevel() >= 1); o.userData.caster = true; o.userData.castWas = dynShadows(); } });
  const contact = new THREE.Mesh(GEO.contact, CONTACT_MAT); contact.rotation.x = -Math.PI / 2; contact.position.y = .009; g.add(contact);   // soft shadow that grounds the feet
  const lefty = look.hand === 'L';
  if (lefty) { g.scale.x = -1; const t = shirtM.map; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.needsUpdate = true; }   // mirror the body; keep the shirt number readable
  if (marker) { const m = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 32), new THREE.MeshBasicMaterial({ color: marker, transparent: true, opacity: .9, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = .012; g.add(m); J.marker = m; }
  // pose state (smoothed)
  J.pose = { rY: -.25, rX: -.55, rE: 1.35, wr: -1, ro: 0, lY: -.2, lX: -.8, lE: 1.2, tw: 0, legs: [[-.3, .55], [-.3, .55]], py: 0 };
  return { g, J, lefty };
}
// Ownership: a player model owns only what it creates for itself (shirt texture and material,
// small one-off geometries, markers). Shared assets (GEO, racket, cached mat(), CONTACT_MAT and
// every GLB geometry/material/texture used by clones) are tagged userData.shared and never disposed.
// Each cloned realistic player owns its Skeletons; three.js gives every skeleton a GPU bone texture,
// and these were never freed (+30 GPU textures per rebuild of four players, ~60 per match: the
// extended-session crash). disposeModel() now disposes the clone's skeletons and mixer.
function markShared(root) {
  const tag = x => { if (x) x.userData.shared = true; };
  root.traverse(o => { if (!o.isMesh) return; tag(o.geometry);
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(mm => { tag(mm); for (const k in mm) if (mm[k] && mm[k].isTexture) tag(mm[k]); }); });
}
// shared building blocks used by every player model
for (const gg of [racketGeo, throatGeo, ...Object.values(GEO)]) if (gg && gg.userData) gg.userData.shared = true;
CONTACT_MAT.userData.shared = true; if (CONTACT_MAT.map) CONTACT_MAT.map.userData.shared = true;
function disposeModel(m) { if (!m) return; m.g.parent && m.g.parent.remove(m.g);
  if (m.J && m.J.mixer) { m.J.mixer.stopAllAction(); m.J.mixer.uncacheRoot(m.J.mixer.getRoot()); m.J.mixer = null; }
  m.g.traverse(o => { if (!o.isMesh) return;
    if (o.isSkinnedMesh && o.skeleton && o.skeleton !== (o.userData.srcSkeleton)) o.skeleton.dispose();   // each clone owns its skeleton and its GPU bone texture
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(mm => { if (!mm || mm.userData.shared) return;
      for (const k in mm) if (mm[k] && mm[k].isTexture && !mm[k].userData.shared) mm[k].dispose();
      mm.dispose(); }); }); }
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
// Routine points return to normal footwork. Save the restrained one-shot
// celebration for the end of a won match; keep simulation timers unchanged.
function matchCelebration(p) { return p.celebrate > 0 && p.celeType === 'win' && S.phase === 'over'; }
// pose solver: swing types fore / back / over / serve, plus ready crouch and run cycle
function animatePlayer(p, dt) {
  if (p.mesh.J.real) return animateReal(p, dt);
  const J = p.mesh.J, P = J.pose, k = Math.min(1, dt * 14), t = performance.now() / 1000;
  const sp = Math.hypot(p.vx, p.vz), m = clamp(sp / 4, 0, 1), ph = p.run;
  let rY = lerp(-.25, -.4, m), rX = lerp(-.55, -.7 + Math.sin(ph) * .35, m), rE = lerp(1.35, 1.0, m), wr = lerp(-1.0, -.7, m), ro = 0,
      lY = lerp(-.2, .35, m), lX = lerp(-.8, -.45 - Math.sin(ph) * .5, m), lE = lerp(1.2, .7, m), tw = 0, py = -.05 * (1 - m) + Math.sin(t * 2.2 + (p.x || 0)) * .006;
  let lean = .14 * m, side = 0, headX = 0, spread = .07;
  { const ph2 = t * 2.4 + (p.x || 0) * 2.1 + (p.z || 0), idle = 1 - m;                // alive at rest: racket drifts, knees pulse
    rX += Math.sin(ph2) * .06 * idle; rY += Math.sin(ph2 * .7) * .08 * idle; wr += Math.sin(ph2 * 1.3) * .12 * idle; py += Math.sin(ph2 * 1.6) * .003 * idle; }
  const gy = p.mesh.g.rotation.y, fwd = p.vx * Math.sin(gy) + p.vz * Math.cos(gy), lat = p.vx * Math.cos(gy) - p.vz * Math.sin(gy);
  const shuffle = sp > .6 && Math.abs(lat) > Math.abs(fwd) * 1.15;          // sideways: shuffle steps instead of a running stride
  let legs = [[lerp(-.32, Math.sin(ph) * .8, m), lerp(.6, .25 + Math.max(0, -Math.sin(ph)) * 1.2, m)],
              [lerp(-.32, -Math.sin(ph) * .8, m), lerp(.6, .25 + Math.max(0, Math.sin(ph)) * 1.2, m)]];
  if (shuffle) { const st = Math.abs(Math.sin(ph * .9)); legs = [[-.25 - st * .15, .55 + st * .25], [-.25 - (1 - st) * .15, .55 + (1 - st) * .25]]; spread = .12 + st * .22; lean = .08; rX = -.6; rE = 1.25; wr = -.95; lX = -.75; lE = 1.1; lY = -.15; py -= .07; }
  if (p.prep && !(p.swing > 0)) {           // racket back early, like a real player reading the ball
    if (p.prep === 'fore') { rY = -1.45; rX = -1.0; rE = .7; wr = -.45; ro = 1.57; tw = -.45; lX = -.9; lY = .9; lE = .7; }
    else if (p.prep === 'back') { rY = 1.35; rX = -.95; rE = .9; wr = -.45; ro = 1.57; tw = .5; lX = -.7; lY = .9; lE = .7; }
    else { rX = 2.5; rE = 1.2; wr = .2; lX = 2.9; lY = 0; lE = .3; tw = .25; py -= .06; }    // load the legs for the jump
    py -= .04; }
  if (p.holdBall && !(p.swing > 0)) { const sw = Math.sin(t * 1.6 + (p.x || 0) * 3);           // ball in the free hand, racket loose at the side
    lX = -.95 + sw * .04; lE = .45; lY = -.05; rX = .3 + sw * .12; rE = .35 + sw * .05; rY = -.35; wr = .25 + sw * .1; ro = 0; tw = -.2 + sw * .04; lean = .1; }
  if (p.split > 0) { const s = clamp(p.split / .24, 0, 1); py += Math.sin(s * Math.PI) * .07; spread = .22; }
  const cy = p.cy == null ? 1 : p.cy, reach = -1.2 - clamp((cy - 1) * .75, -.45, .55);    // arm meets the ball's height
  const low = clamp((.8 - cy) / .6, 0, 1);                                   // 0 = waist height, 1 = ball near the floor
  if (p.prep === 'fore' || p.prep === 'back') { rX = reach + .2; py -= .26 * low; lean += .3 * low; wr += .35 * low; spread = .2 + .1 * low; }
  if (p.swing > 0) {
    const s = ease(clamp(1 - p.swing / .32, 0, 1));
    if (low > 0 && p.swingType !== 'over' && p.swingType !== 'serve') { py -= .3 * low; lean += .45 * low; spread = .22 + .12 * low;   // bend the knees for low balls
      legs = [[lerp(legs[0][0], -1.05, low), legs[0][1]], [lerp(legs[1][0], .25, low), legs[1][1]]]; }
    switch (p.swingType) {
      case 'fore': rX = lerp(reach, reach - .5, Math.max(0, s - .6) * 2.5); rY = lerp(-1.8, 1.3, s); rE = lerp(.5, s > .7 ? .9 : .15, s); ro = 1.57; wr = lerp(-.45, .1, s) + .4 * low; tw = lerp(-.6, .6, s); lX = lerp(-.9, -.4, s); lY = lerp(.9, .4, s); break;
      case 'back': rX = reach + .05; rY = lerp(1.6, -1.1, s); rE = lerp(.9, .15, s); ro = 1.57; wr = lerp(-.45, .1, s) + .4 * low; tw = lerp(.6, -.45, s); lX = lerp(-.8, -.3, s); lY = lerp(1.0, .5, s); break;
      case 'over': { const jmp = clamp((cy - 2.0) / .8, 0, 1);              // jump for smashes and high balls
        rY = .1; rX = lerp(2.7, 4.5, s); rE = lerp(1.3, .1, s); wr = lerp(.3, -.1, s); ro = 0; tw = lerp(.35, -.25, s); lX = lerp(3.0, .3, s); lE = .3; lY = 0;
        py = Math.sin(s * Math.PI) * (.1 + .45 * jmp);
        legs = [[-.15 - .75 * jmp * Math.sin(s * Math.PI), .3 + 1.2 * jmp * Math.sin(s * Math.PI)], [-.1 - .2 * jmp, .3 + .55 * jmp * Math.sin(s * Math.PI)]]; lean = lerp(-.1, .25, s); break; }
      case 'serve': rY = -.55; rX = lerp(1.1, -1.25, s); rE = lerp(.35, .15, s); wr = .15; ro = 0; tw = lerp(-.35, .3, s); lX = lerp(-.7, -.2, s); lY = .5;        // underhand, below the waist
        lean = .22; py = -.07; legs = [[-.45, .7], [.15, .35]]; break;
    }
  }
  if (p.lunge > 0) { const s = Math.sin(clamp(p.lunge / .35, 0, 1) * Math.PI); py -= .13 * s; lean += .22 * s; side = (p.lungeDir || 1) * .22 * s;
    legs[0] = [lerp(legs[0][0], -.95, s), lerp(legs[0][1], .95, s)]; legs[1] = [lerp(legs[1][0], .35, s), lerp(legs[1][1], .3, s)]; }
  // keep both feet on the floor: when the hips drop, bend each knee just enough (thigh and shin are .4 each)
  if (py < 0) { const need = (.8 + Math.min(0, py)) / .4;
    for (const l of legs) { const c = need - Math.cos(l[0]); if (c < 1) l[1] = Math.min(2.5, Math.max(l[1], Math.acos(clamp(c, -1, 1)) - l[0])); } }
  if (matchCelebration(p) && !(p.swing > 0)) {
    if (p.celeType === 'win') { const pump = Math.abs(Math.sin(t * 10)); lX = 2.4 + pump * .5; lE = 1.4 + pump * .4; lY = .1; if (p.celebrate > .5) { rX = 2.4; rE = .5; rY = .2; } py += Math.abs(Math.sin(t * 9)) * .05 * clamp(p.celebrate, 0, 1); }
    else { headX = .38; lean = .2; rX = -.25; rE = .2; lX = -.15; lE = .15; } }
  const k2 = Math.min(1, k * (p.swing > 0 ? 3 : 1.6));
  P.rY = lerp(P.rY, rY, k2); P.rX = lerp(P.rX, rX, k2); P.rE = lerp(P.rE, rE, k); P.wr = lerp(P.wr, wr, k2); P.ro = lerp(P.ro, ro, k2); P.lY = lerp(P.lY, lY, k); P.lX = lerp(P.lX, lX, k); P.lE = lerp(P.lE, lE, k);
  P.tw = lerp(P.tw, tw, k); P.py = lerp(P.py, py, k);
  for (let i = 0; i < 2; i++) { P.legs[i][0] = lerp(P.legs[i][0], legs[i][0], k); P.legs[i][1] = lerp(P.legs[i][1], legs[i][1], k); }
  const [R_, L_] = J.arms;
  R_.shY.rotation.y = P.rY; R_.shX.rotation.x = P.rX; R_.elbow.rotation.x = -P.rE;
  L_.shY.rotation.y = P.lY; L_.shX.rotation.x = P.lX; L_.elbow.rotation.x = -P.lE;
  if (R_.racket) R_.racket.rotation.set(P.wr, P.ro, 0);
  J.torso.rotation.y = P.tw; J.pelvis.position.y = .9 + P.py;
  J.torso.rotation.x = lerp(J.torso.rotation.x, lean, k); J.torso.rotation.z = lerp(J.torso.rotation.z, side, k); J.head.rotation.x = lerp(J.head.rotation.x, headX, k);
  if (typeof ball !== 'undefined' && p.x != null) { let yaw = Math.atan2(ball.x - p.x, ball.z - p.z) - gy - P.tw; yaw = ((yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;   // eyes on the ball
    J.head.rotation.y = lerp(J.head.rotation.y, clamp(yaw, -.9, .9) * (p.mesh.lefty ? -1 : 1), k); }
  J.legs.forEach((l, i) => { l.hip.rotation.x = P.legs[i][0]; l.knee.rotation.x = P.legs[i][1]; l.hip.rotation.z = lerp(l.hip.rotation.z, (i ? 1 : -1) * spread, k); });
}

// ------------------------------------------------------------------ realistic players (Adobe Mixamo characters + motion clips)
// Loaded in the background. The menu may preview classic figures, but matches wait for real rigs unless Classic is deliberately selected.
const REAL = { ready: false, failed: false, chars: {}, clips: {}, tried: false };
const REAL_BODIES = ['remy', 'josh', 'sophie'];
// knit normal map for kits (owner 31 Dec): strength 0 on weaker devices (see richFx), so no shader change when it switches
const knitNormal=canvasTex(128,128,(g,w,h)=>{const img=g.createImageData(w,h),d=img.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,a=Math.sin(x*1.6+(y%4<2?0:1.6)),b=Math.sin(y*1.2);d[i]=128+a*38|0;d[i+1]=128+b*30|0;d[i+2]=240;d[i+3]=255;}g.putImageData(img,0,0);});
knitNormal.wrapS=knitNormal.wrapT=THREE.RepeatWrapping;knitNormal.repeat.set(6,6);
function kitFabric(m){m.normalMap=knitNormal;m.normalScale=new THREE.Vector2(0,0);if(typeof RICH!=='undefined'&&RICH.on)m.normalScale.setScalar(.6);m.userData.kitFabric=true;return m;}
const realFabric=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#f4f6fa';g.fillRect(0,0,w,h);const rnd=mulberry32(0x4b4954);
  // Micro-knit mesh, not enlarged checkerboard cloth.
  for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){
    g.fillStyle=rnd()<.55?'rgba(25,33,51,.085)':'rgba(255,255,255,.22)';
    g.fillRect(x+(y%2),y,1,2);
  }
},[3,3]);realFabric.anisotropy=8;realFabric.userData.shared=true;
// Original, personalised sportswear artwork baked into each existing garment UV atlas.
// No floating labels, extra render passes, changed skin weights or proprietary artwork.
const KIT_SIZE = 512, KIT_ART = 256;
const kitProjectCache = new WeakMap();
function kitName(value) { return String(value || 'PLAYER').trim().slice(0, 14).toUpperCase() || 'PLAYER'; }
function kitInk(color) {
  const rgb = new THREE.Color(color);
  return .2126*rgb.r + .7152*rgb.g + .0722*rgb.b > .57 ? '#091d3c' : '#f8faff';
}
function kitSecond(color) {   // two-tone kits (owner 27 Dec, after Padel Legends): navy yoke and sleeves on light shirts, white on dark ones
  const c = new THREE.Color(color); return .2126*c.r + .7152*c.g + .0722*c.b > .3 ? '#14223d' : '#eef2f7';
}
function kitNumber(num) { return String(clamp(Math.round(Number(num) || 1), 1, 99)); }
function jerseyArt(color, name, num, back) {
  const c = document.createElement('canvas'); c.width = c.height = KIT_ART;
  const g = c.getContext('2d'), ink = kitInk(color), w = KIT_ART, h = KIT_ART;
  const base = g.createLinearGradient(0,0,w,h);
  base.addColorStop(0,shade(color,1.13)); base.addColorStop(.47,color);
  base.addColorStop(1,shade(color,.77)); g.fillStyle=base; g.fillRect(0,0,w,h);
  // Tonal side panels and two narrow contrast seams, integrated into the cloth.
  for (const side of [-1,1]) {
    g.save(); g.translate(side===1?w:0,0); g.scale(-side,1);
    g.fillStyle=shade(color,.64); g.beginPath(); g.moveTo(0,0); g.lineTo(30,0);
    g.lineTo(15,h*.48); g.lineTo(35,h); g.lineTo(0,h); g.closePath(); g.fill();
    g.strokeStyle=shade(color,1.30); g.lineWidth=2; g.beginPath(); g.moveTo(30,0);
    g.lineTo(15,h*.48); g.lineTo(35,h); g.stroke(); g.restore();
  }
  // shoulder yoke in the second colour, with a V at the front and a bright piping line
  { const sec=kitSecond(color), yb=back?h*.11:h*.15, yv=back?h*.11:h*.24;
    g.fillStyle=sec; g.beginPath(); g.moveTo(0,0); g.lineTo(w,0); g.lineTo(w,yb); g.lineTo(w*.5,yv); g.lineTo(0,yb); g.closePath(); g.fill();
    g.strokeStyle=shade(color,1.35); g.lineWidth=4; g.beginPath(); g.moveTo(0,yb+3); g.lineTo(w*.5,yv+3); g.lineTo(w,yb+3); g.stroke(); }
  const rnd=mulberry32(0x4b495450);
  for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){g.fillStyle=rnd()<.5?'rgba(0,0,0,.065)':'rgba(255,255,255,.13)';g.fillRect(x+(y%2),y,1,2);}
  g.textAlign='center'; g.textBaseline='middle'; g.fillStyle=ink;
  if(back){
    g.font='bold 30px Arial, sans-serif'; g.fillText(kitName(name),w*.5,h*.27,w*.69);
    g.font='bold 103px Arial, sans-serif'; g.fillText(kitNumber(num),w*.5,h*.56,w*.65);
    g.font='bold 12px Arial, sans-serif'; g.fillText('PLAYPADEL',w*.5,h*.82,w*.6);
  }else{
    // Original PlayPadel monogram and understated front number on the chest.
    g.font='bold 28px Arial, sans-serif'; g.fillText('PP',w*.67,h*.36,w*.20);
    g.font='bold 14px Arial, sans-serif'; g.fillText('PLAYPADEL',w*.5,h*.50,w*.66);
    g.font='bold 28px Arial, sans-serif'; g.fillText(kitNumber(num),w*.33,h*.36,w*.20);
  }
  return g.getImageData(0,0,w,h).data;
}
// Build a reusable atlas-to-torso lookup in the source rig's bind pose. The
// shirt texture then follows the original skinned garment through every stroke.
function kitProjection(mesh) {
  const geo=mesh.geometry, cached=kitProjectCache.get(geo); if(cached)return cached;
  const pos=geo.attributes.position, uv=geo.attributes.uv, idx=geo.index;
  if(!pos||!uv||!idx||!mesh.skeleton)return null;
  mesh.updateMatrixWorld(true); mesh.skeleton.update();
  const bones=mesh.skeleton.bones, point=n=>bones.find(b=>b.name==='mixamorig'+n)?.getWorldPosition(new THREE.Vector3());
  const left=point('LeftArm'),right=point('RightArm'),neck=point('Neck'),spine=point('Spine1');
  if(!left||!right||!neck||!spine)return null;
  const verts=new Float32Array(pos.count*3), v=new THREE.Vector3();
  let bottom=Infinity;
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);mesh.boneTransform(i,v);v.applyMatrix4(mesh.matrixWorld);
    verts.set([v.x,v.y,v.z],i*3);bottom=Math.min(bottom,v.y);}
  const cx=(left.x+right.x)/2, half=Math.abs(left.x-right.x)*.5, height=neck.y-bottom;
  if(!(half>0&&height>0))return null;
  const N=KIT_SIZE, art=KIT_ART, out=new Int32Array(N*N), weights=new Float32Array(N*N);
  out.fill(-1);
  for(let t=0;t<idx.count;t+=3){
    const a=idx.getX(t),b=idx.getX(t+1),c=idx.getX(t+2);
    const x0=uv.getX(a)*N,y0=uv.getY(a)*N,x1=uv.getX(b)*N,y1=uv.getY(b)*N,x2=uv.getX(c)*N,y2=uv.getY(c)*N;
    const den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2); if(Math.abs(den)<1e-7)continue;
    const A=a*3,B=b*3,C=c*3;
    const ux=verts[B]-verts[A],uy=verts[B+1]-verts[A+1],uz=verts[B+2]-verts[A+2];
    const vx=verts[C]-verts[A],vy=verts[C+1]-verts[A+1],vz=verts[C+2]-verts[A+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,mag=Math.hypot(nx,ny,nz);
    if(mag<1e-10)continue;
    const facing=Math.abs(nz)/mag;
    // Leave side-facing and sleeve triangles as base fabric, avoiding printed text wrapped across arms.
    if(facing<.30)continue;
    const loX=Math.max(0,Math.floor(Math.min(x0,x1,x2))),hiX=Math.min(N-1,Math.ceil(Math.max(x0,x1,x2)));
    const loY=Math.max(0,Math.floor(Math.min(y0,y1,y2))),hiY=Math.min(N-1,Math.ceil(Math.max(y0,y1,y2)));
    for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){
      const u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/den;
      const vv=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/den,w=1-u-vv;
      if(u<-.001||vv<-.001||w<-.001)continue;
      const px=u*verts[A]+vv*verts[B]+w*verts[C],py=u*verts[A+1]+vv*verts[B+1]+w*verts[C+1],pz=u*verts[A+2]+vv*verts[B+2]+w*verts[C+2];
      const tx=(px-cx)/(2*half)+.5,ty=(neck.y-py)/height;
      if(tx<0||tx>1||ty<0||ty>1)continue;
      // The source rigs stand facing +Z. Torso depth guards against inner fabric faces.
      const back=pz<spine.z, side=back?1:0, sx=back?1-tx:tx;
      const k=y*N+x;if(facing<weights[k])continue;
      weights[k]=facing;
      out[k]=side*art*art+Math.min(art-1,Math.floor(ty*art))*art+Math.min(art-1,Math.floor(sx*art));
    }
  }
  // One texel gutter around mapped islands reduces seams at mip levels.
  const filled=out.slice();for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){let i=y*N+x;if(out[i]<0){for(const j of [i-1,i+1,i-N,i+N])if(out[j]>=0){filled[i]=out[j];break;}}}
  kitProjectCache.set(geo,filled);return filled;
}
function makeJerseyTexture(source,look,num,name){
  const mapping=kitProjection(source);if(!mapping)return null;
  const front=jerseyArt(look.shirt,name,num,false),back=jerseyArt(look.shirt,name,num,true);
  const tex=canvasTex(KIT_SIZE,KIT_SIZE,(g,w,h)=>{
    const img=g.createImageData(w,h),d=img.data,rnd=mulberry32(0x504b4954);
    const rgb=new THREE.Color(kitSecond(look.shirt));
    for(let i=0;i<mapping.length;i++){
      let k=mapping[i],j=i*4;if(k>=0){
        const rear=k>=KIT_ART*KIT_ART; k%=KIT_ART*KIT_ART;
        if(look.hand==='L')k=Math.floor(k/KIT_ART)*KIT_ART+(KIT_ART-1-k%KIT_ART);
        const a=rear?back:front,ix=k*4;d[j]=a[ix];d[j+1]=a[ix+1];d[j+2]=a[ix+2];
      }else{const n=.95+rnd()*.10; d[j]=rgb.r*255*n;d[j+1]=rgb.g*255*n;d[j+2]=rgb.b*255*n;}
      d[j+3]=255;
    }g.putImageData(img,0,0);
  });
  // glTF UVs are top-origin, unlike the procedural classic meshes.
  tex.flipY=false;tex.anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||1);
  return tex;
}
const REAL_SHIRT = /^(Tops|Ch23_Suit|Ch22_Shirt)$/;          // the garment that carries the team colour
const REAL_STRIKE = { fore: .90, back: 1.10, smash: .76, ...PAD_STRIKE };    // measured racket-head position: in front, on the proper side / overhead
// Rig clean-up at load: some exports prefix bones "mixamorig2:" / "mixamorig2Hips" (Sophie). The clips and the
// racket hand look for "mixamorigHips" etc., so the prefix is normalised or the body never animates and holds no racket.
// (Merging each body's parts onto one skeleton was tried and rejected: the parts were bound with different bind
// poses per bone, so a shared skeleton would distort them.)
function normaliseRig(root) { root.traverse(o => { if (o.isBone) o.name = o.name.replace(/^mixamorig\d*:?/, 'mixamorig'); }); }
// Mesh quality is a deliberate player setting; GPU quality only changes render cost.
function realWanted() { return settings.players !== 'classic' && typeof THREE.GLTFLoader === 'function' && typeof THREE.SkeletonUtils === 'object'; }
// Test-only motion trial: ?mocap=cmu swaps in clips retargeted from the CMU Graphics Lab Motion Capture Database
// (free, commercial use allowed; tools/bvh2mixamo.py). Default: the CMU run (better stride and arm swing); the side-step
// stays the original (the CMU one is a casual crossover, not a padel shuffle). ?mocap=off = original clips, ?mocap=cmu = both.
// The raw CMU jog crosses both ankles over the sagittal plane on all three rigs.
// The offline aligned derivative retains CMU timing, stride height, depth and arms,
// but corrects the knee/ankle lateral targets. ?mocap=raw is diagnostic only.
const MOCAP_MODE = (() => { try { return new URLSearchParams(location.search).get('mocap') || ''; } catch (e) { return ''; } })();
// Independent A/B switch: only the animation presentation changes, never the simulation.
const ATHLETIC_MOTION = (() => { try { return new URLSearchParams(location.search).get('athletic') !== 'off'; } catch (e) { return true; } })();
function motionAsset(n) {
  if (n === 'idle' && ATHLETIC_MOTION) return 'a_ready_athletic';
  // Default is now the original clip: the owner saw the CMU-retargeted run as legs swinging "like a fish tail".
  if (n === 'jog' && (MOCAP_MODE === 'cmu' || MOCAP_MODE === 'cmu-jog' || MOCAP_MODE === 'raw'))
    return MOCAP_MODE === 'raw' ? 'a_jog_cmu' : 'a_jog_cmu_aligned';
  if (n === 'side' && (MOCAP_MODE === 'cmu' || MOCAP_MODE === 'cmu-side')) return 'a_side_cmu';
  return 'a_' + n;
}
const MOTION_LAYER = (() => { try { return new URLSearchParams(location.search).get('motion') !== 'off'; } catch (e) { return true; } })();
// Faces are left blank on purpose (no eyes, eyebrows, nose or mouth), as the owner asked. At load, for each body:
// eye and eyelash meshes are hidden, and a smooth skin-coloured shell is fitted over the front of the head (from chin
// to hairline, ear to ear) and attached to the head bone, so it moves with the head. The skin colour is sampled from
// the cheeks of the body's own texture. Clones copy the shell, so this runs once per body.
const comp = (A, i, k) => k === 0 ? A.getX(i) : k === 1 ? A.getY(i) : k === 2 ? A.getZ(i) : A.getW(i);   // r149 has no getComponent
function blankFaces(root) {
  root.traverse(o => { if (o.isMesh && /eye|lash|teeth|tongue/i.test(o.name)) o.visible = false; });
  let done = false;
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (done || !o.isSkinnedMesh || !/body/i.test(o.name)) return;
    const g = o.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, UV = g.attributes.uv;
    if (!P || !SI || !SW) return;
    const hb = o.skeleton.bones.findIndex(b => /Head$/.test(b.name)); if (hb < 0) return;
    const bone = o.skeleton.bones[hb], toBone = new THREE.Matrix4().multiplyMatrices(o.skeleton.boneInverses[hb], o.bindMatrix);
    const v = new THREE.Vector3(), pts = [], uvs = [];
    for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (comp(SI, i, k) === hb) w += comp(SW, i, k);
      if (w > .5) { v.fromBufferAttribute(P, i).applyMatrix4(toBone); pts.push(v.clone()); uvs.push(UV ? [UV.getX(i), UV.getY(i)] : null); } }
    if (pts.length < 50) return;
    const box = new THREE.Box3().setFromPoints(pts), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    // which bone axis points out of the face: the bind pose faces +Z in model space
    const fwd = new THREE.Vector3(0, 0, 1).transformDirection(new THREE.Matrix4().extractRotation(toBone)).normalize();
    const ax = Math.abs(fwd.x) > Math.abs(fwd.y) && Math.abs(fwd.x) > Math.abs(fwd.z) ? 'x' : Math.abs(fwd.y) > Math.abs(fwd.z) ? 'y' : 'z';
    // skin colour from the cheeks: points on the front, at mid height, off-centre
    let col = new THREE.Color(0xd9a58a);
    const map = o.material && o.material.map, img = map && map.image;
    try { if (img && img.width && UV) { const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const c2 = cv.getContext('2d'); c2.drawImage(img, 0, 0);
      const up = ax === 'y' ? 'z' : 'y', side = ax === 'x' ? 'z' : 'x', samp = [];
      pts.forEach((q, i) => { const f = (q[ax] - c[ax]) * Math.sign(fwd[ax]) / (sz[ax] / 2), h = (q[up] - c[up]) / (sz[up] / 2), sd = Math.abs(q[side] - c[side]) / (sz[side] / 2);
        if (f > .45 && Math.abs(h + .15) < .25 && sd > .3 && sd < .6 && uvs[i]) { const [u, w] = uvs[i]; const d = c2.getImageData(Math.min(cv.width - 1, u * cv.width | 0), Math.min(cv.height - 1, (map.flipY ? 1 - w : w) * cv.height | 0), 1, 1).data; samp.push(d); } });
      if (samp.length) { samp.sort((p, q) => (p[0] + p[1] + p[2]) - (q[0] + q[1] + q[2])); const s0 = samp[Math.floor(samp.length * .7)]; col = new THREE.Color(`rgb(${s0[0]},${s0[1]},${s0[2]})`); } } } catch (e) {}
    col.convertSRGBToLinear();   // texture pixels are sRGB; material colours are linear
    // the shell: the front part of an ellipsoid a little larger than the head, chin to hairline
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24, Math.PI * .18, Math.PI * .64, Math.PI * .28, Math.PI * .67),
      new THREE.MeshStandardMaterial({ color: col, emissive: col.clone().multiplyScalar(.28), roughness: .8, metalness: 0 }));   // a little self-light keeps the shell as even as real skin
    shell.name = 'blankFace';
    // SphereGeometry: phi around Y starting at -X... front (+Z) is phi = PI/2. Orient its +Z along the face direction.
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), fwd); shell.quaternion.copy(q);
    const upv = new THREE.Vector3(0, 1, 0).transformDirection(new THREE.Matrix4().extractRotation(toBone)).normalize();
    const curUp = new THREE.Vector3(0, 1, 0).applyQuaternion(q); const tw = new THREE.Quaternion().setFromUnitVectors(curUp, upv.clone().projectOnPlane(fwd).normalize()); shell.quaternion.premultiply(tw);
    const half = sz.clone().multiplyScalar(.5);
    const sx = (ax === 'x' ? half.z : half.x), sy = (ax === 'y' ? half.z : half.y), sf = half[ax];
    shell.scale.set(sx * .96, sy * 1.1, sf * 1.13);   // deep enough to cover the nose tip, low enough for the chin
    shell.position.copy(c).addScaledVector(fwd, -sf * .02).addScaledVector(upv, -sy * .1);
    shell.castShadow = false; shell.receiveShadow = false; shell.frustumCulled = false;
    bone.add(shell);
    // Optional padel cap (shown per player in makeRealPlayer): a dome over the crown plus a curved brim to the front.
    const right = new THREE.Vector3().crossVectors(upv, fwd).normalize(), basis = new THREE.Matrix4().makeBasis(right, upv, fwd);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .75 });
    const cap = new THREE.Group(); cap.name = 'kitCap'; cap.visible = false; cap.quaternion.setFromRotationMatrix(basis);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5), capMat); dome.scale.set(sx * 1.1, sy * .62, sf * 1.12); cap.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .04, 24, 1, false, -Math.PI * .5, Math.PI), capMat);
    brim.scale.set(sx * 1.02, sy * .12, sf * .95); brim.position.set(0, -sy * .02, sf * .55); brim.rotation.x = -.12; cap.add(brim);
    cap.position.copy(c).addScaledVector(upv, sy * .3); cap.traverse(q => { if (q.isMesh) { q.castShadow = true; q.frustumCulled = false; } });
    bone.add(cap); done = true;
  });
}
function loadRealPlayers(done) {
  if(!realWanted())return Promise.resolve(false);
  if(REAL.ready)return Promise.resolve(true);
  if(REAL.tried)return REAL.loading||Promise.resolve(false);
  REAL.tried=true;REAL.failed=false;
  const L = new THREE.GLTFLoader(), get = u => new Promise((res, rej) => L.load('models/' + u + '.glb', res, undefined, rej));
  const normal = ['idle', 'jog', 'side', 'fore', 'back', 'smash', 'win', 'cheer'];
  const extra = MOTION_LAYER ? ['shuffle_pos', 'shuffle_neg', 'backpedal', 'serve_procedural'] : [];
  REAL.loading=Promise.all([...REAL_BODIES.map(get), ...normal.map(n => get(motionAsset(n)).catch(e => { if (motionAsset(n) !== 'a_' + n) return get('a_' + n); throw e; })),
    ...extra.map(n => get('a_' + n).catch(() => null))]).then(list => {
    REAL_BODIES.forEach((b, i) => { const g = list[i].scene; normaliseRig(g); try { blankFaces(g); } catch (e) { (window.__faceErr = window.__faceErr || []).push(b + ': ' + e.message); } g.updateMatrixWorld(true);
      let lo = 1e9, hi = -1e9; const v = new THREE.Vector3();
      g.traverse(o => { if (o.isSkinnedMesh) { o.skeleton.update(); const pos = o.geometry.attributes.position;
        for (let k = 0; k < pos.count; k += 5) { v.fromBufferAttribute(pos, k); o.boneTransform(k, v); v.applyMatrix4(o.matrixWorld); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } } });
      // Keep the original skin/hair/shoe maps sharp at oblique court angles.
      const af=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||1);
      g.traverse(o=>{if(o.isMesh&&o.material)for(const m of [].concat(o.material))if(m.map&&m.map.anisotropy<af){m.map.anisotropy=af;m.map.needsUpdate=true;}});
      g.traverse(o=>{if(o.isSkinnedMesh&&REAL_SHIRT.test(o.name))kitProjection(o);}); // precompute while model loading is gated
      markShared(g);                                                   // cloned players reuse these: never dispose them
      REAL.chars[b] = { scene: g, h: hi - lo, lo }; });
    [...normal, ...extra].forEach((n, i) => { const asset = list[REAL_BODIES.length + i], c = asset && asset.animations[0];
      if (!c) return; c.athleticReady = n === 'idle' && c.name === 'ready_athletic'; c.tracks = c.tracks.filter(t => !/\.(position|scale)$/.test(t.name)); c.name = n; REAL.clips[n] = c; });   // rotations only: the game moves the player
    // Pre-decode each bank with the downloaded models, before match setup.
    if(AUTHORED_STROKES&&!PAD_REBAKE)for(const b of REAL_BODIES)REAL.chars[b].padBank=decodePadBank(b);
    REAL.ready=true;REAL.failed=false;
    try{if(done)done();}catch(e){console.error('Model preview refresh failed',e);}
    return true;
  }).catch(e=>{REAL.failed=true;REAL.loadError=String(e?.message||'A character or animation failed to download.');return false;});
  return REAL.loading;
}
// Prevent a fast Start tap or a slow connection from silently locking classic
// figures into an entire match. The loading panel can be cancelled or retried.
let rigGate=null;
function ensureMatchRig(start){
  if(settings.players==='classic'||REAL.ready)return true;
  if(rigGate)return false;
  const gate=document.createElement('div');rigGate=gate;gate.id='rigLoadGate';gate.setAttribute('role','dialog');gate.setAttribute('aria-modal','true');
  gate.style.cssText='position:fixed;inset:0;z-index:2000;background:#071222ed;display:grid;place-items:center;padding:20px;color:#eef4fc;text-align:center';
  const inner=document.createElement('div');inner.style.cssText='max-width:380px;font:500 15px/1.55 system-ui,sans-serif';
  const title=document.createElement('h2'),msg=document.createElement('p'),retry=document.createElement('button'),cancel=document.createElement('button'),classic=document.createElement('button');
  title.textContent='Preparing the court';msg.textContent='Loading detailed players and stroke animations…';
  for(const b of [retry,cancel,classic]){b.style.cssText='display:block;margin:10px auto 0;padding:10px 18px;color:#eef4fc;background:#182b44;border:1px solid #506278;border-radius:7px;font:600 14px system-ui;';inner.appendChild(b);}
  retry.textContent='Retry loading';retry.hidden=true;classic.textContent='Play with classic figures instead';classic.hidden=true;cancel.textContent='Cancel';
  inner.prepend(title,msg);gate.appendChild(inner);document.body.appendChild(gate);
  let active=true;
  function close(){active=false;rigGate=null;gate.remove();}
  cancel.addEventListener('click',close);
  classic.addEventListener('click',()=>{close();settings.players='classic';store.set('players','classic');start();});
  function attempt(reset){
    if(reset){REAL.tried=false;REAL.loading=null;REAL.failed=false;}
    title.textContent='Preparing the court';msg.textContent='Loading detailed players and stroke animations…';retry.hidden=true;classic.hidden=true;
    loadRealPlayers().then(ok=>{
      if(!active)return;
      if(ok&&REAL.ready){close();start();}
      else{title.textContent='Players could not load';msg.textContent='Check your connection and retry. The game will not silently reduce character quality.';retry.hidden=false;classic.hidden=false;}
    });
  }
  retry.addEventListener('click',()=>attempt(true));attempt(false);return false;
}
function realBodyFor(look, slot) {
  if (look.body && REAL_BODIES.includes(look.body)) return look.body;
  return slot % 2 ? 'josh' : 'remy';
}
// Soft rim light on players only (fresnel in the shader, no extra lights): lifts them off the court like a broadcast key-back light.
function addRim(m, k) { if (!m || m.userData.rim) return m; m.userData.rim = true; const kk = (k == null ? .55 : k).toFixed(2);
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n  { float fr = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += vec3(1.0, .93, .82) * pow(fr, 3.0) * ' + kk + '; }'); };
  m.customProgramCacheKey = () => 'rim' + kk; return m; }
function makeRealPlayer(look, num, marker, slot, name) {
  const body = realBodyFor(look, slot || 0), src = REAL.chars[body];
  const g = new THREE.Group(), J = { real: true, body };
  const m = THREE.SkeletonUtils.clone(src.scene), s = 1.8 / src.h;
  m.scale.setScalar(s); m.position.y = -src.lo * s; g.add(m);
  let hand = null;
  const garments=new Map();src.scene.traverse(o=>{if(o.isSkinnedMesh&&REAL_SHIRT.test(o.name))garments.set(o.name,o);});
  m.traverse(o => { if (o.isBone && o.name === 'mixamorigRightHand') hand = o; if (o.isBone && o.name === 'mixamorigLeftHand') J.freeHand = o; if (o.isBone && o.name === 'mixamorigLeftHandMiddle1') J.freeFinger = o;   // free hand holds the ball before the serve
    if (o.isMesh) { o.castShadow = dynShadows() && !(typeof liteLevel === 'function' && liteLevel() >= 1); o.userData.caster = true; o.userData.castWas = dynShadows(); o.frustumCulled = false;
      if (REAL_SHIRT.test(o.name)) {
        const source=garments.get(o.name), custom=source?makeJerseyTexture(source,look,num,name):null;
        o.material = addRim(kitFabric(new THREE.MeshStandardMaterial({color:custom?0xffffff:srgb(look.shirt),map:custom||realFabric,roughness:.78})));
      }
      // Proper match kit: team shorts and clean white court sneakers instead of the models' street clothes.
      else if (/Pants|Bottoms/.test(o.name)) o.material = addRim(kitFabric(new THREE.MeshStandardMaterial({ color: srgb(look.shorts || '#1b2433'), map: realFabric, roughness: .82 })), .3);
      else if (/Shoes|Sneakers/.test(o.name)) o.material = new THREE.MeshStandardMaterial({ color: srgb(0xf1f3f6), normalMap:o.material?.normalMap||null, roughness: .55 }); }
    if (o.name === 'kitCap') { const h = [...String(look.shirt) + (num || 0) + slot].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7);
      o.visible = look.cap !== undefined ? !!look.cap : (Math.abs(h) % 2 === 0);
      const cm = new THREE.MeshStandardMaterial({ color: srgb(Math.abs(h) % 3 ? '#f4f6f9' : look.shirt), roughness: .75 }); o.traverse(q => { if (q.isMesh) q.material = cm; }); } });
  m.traverse(o => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.material.userData.rim) addRim(o.material, .4); });   // skin, hair and shoes get the same soft rim
  // racket in the right hand, sized in world metres whatever the skeleton's units
  const rk = new THREE.Group();
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(.018, .017, .13, 8), mat('#1b1b1b', .5)); grip.position.y = -.01; rk.add(grip);
  const head = new THREE.Mesh(racketGeo, [mat(look.racket, .4, { metalness: .15 }), mat('#16191f', .35)]); head.position.y = -.002; rk.add(head);
  if (hand) { m.updateMatrixWorld(true); const ws = hand.getWorldScale(new THREE.Vector3()).x || 1; rk.scale.setScalar(1.15 / ws);
    rk.position.set(0, .09 / ws, .02 / ws); rk.rotation.set(Math.PI / 2, 0, Math.PI / 2); hand.add(rk); }
  J.racket = rk;
  const contact = new THREE.Mesh(GEO.contact, CONTACT_MAT); contact.rotation.x = -Math.PI / 2; contact.position.y = .009; g.add(contact);
  const lefty = look.hand === 'L'; if (lefty) g.scale.x = -1;
  if (marker) { const mk = new THREE.Mesh(new THREE.RingGeometry(.44, .48, 40), new THREE.MeshBasicMaterial({ color: marker, transparent: true, opacity: .45, depthWrite: false }));
    mk.rotation.x = -Math.PI / 2; mk.position.y = .012; g.add(mk); J.marker = mk; }
  J.mixer = new THREE.AnimationMixer(m); J.act = {}; for (const n in REAL.clips) J.act[n] = J.mixer.clipAction(REAL.clips[n]);
  J.cur = null; J.swingFor = 0;
  if(AUTHORED_STROKES) {
    try {
      if(!src.padBank)src.padBank=decodePadBank(body)||buildPadStrokeBank(g,m,rk);
      J.padBank=src.padBank;
      if(J.padBank)for(const [k,c] of Object.entries(J.padBank.tracks))J.act[k]=J.mixer.clipAction(c);
    } catch(e){reportAthleticError(J,'stroke bank',e);}
  }
  // The existing simulation already raises p.split when the other team strikes.
  // Give the realistic rig a short, original split-step rather than ignoring it.
  J.motion = makeSplitRig(g, m);
  J.plant = makeAthleticPlant(J.motion);
  J.contactRig = makeContactRig(g, m, rk);
  J.prepLayer = makePrepLayer(m, J.padBank);
  realPlay(J, 'idle', 0);
  // Sample actual skinned shoe soles once per body, not ankle joint heights.
  // This correction is visual-only and applies only to a fully settled ready pose.
  J.readyGround = 0; J.readyGroundApplied = false; J.settledReady = false;
  if (ATHLETIC_MOTION && J.motion && J.act.idle && J.act.idle.getClip().athleticReady) {
    try {
    if (src.readyGround == null) {
      J.mixer.update(0); g.updateMatrixWorld(true);
      let sole = Infinity; const v = new THREE.Vector3();
      m.traverse(o => { if (!o.isSkinnedMesh || !o.skeleton || !o.geometry?.attributes?.position || !/Shoes|Sneakers/.test(o.name)) return;
        o.skeleton.update(); const pos=o.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);o.boneTransform(i,v);v.applyMatrix4(o.matrixWorld);sole=Math.min(sole,v.y);}
      });
      src.readyGround = Number.isFinite(sole) ? clamp(sole-.003,0,.085) : 0;
    }
    J.readyGround = src.readyGround;
    } catch(e) { J.readyGround=0; reportAthleticError(J, 'shoe calibration', e); }
  }
  return { g, J, lefty };
}
function realPlay(J, n, fade, opts) {
  const a = J.act[n]; if (!a) return;
  if (J.cur === n && !(opts && opts.restart)) { if (opts && opts.ts != null) a.timeScale = opts.ts; return; }
  a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.timeScale = opts && opts.ts != null ? opts.ts : 1;
  a.setLoop(opts && opts.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!(opts && opts.once);
  if (opts && opts.at != null) a.time = opts.at;
  a.play(); if (J.cur && J.act[J.cur] && J.cur !== n) J.act[J.cur].crossFadeTo(a, fade, false); else if (fade) a.fadeIn(fade);
  J.cur = n; }
function makeSplitRig(g, model) {
  const bones = {};
  model.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const legs = ['Left', 'Right'].map(side => {
    const hip = bones['mixamorig' + side + 'UpLeg'], knee = bones['mixamorig' + side + 'Leg'], foot = bones['mixamorig' + side + 'Foot'];
    return hip && knee && foot ? { hip, knee, foot, saved: [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()],
      h: new THREE.Vector3(), k: new THREE.Vector3(), f: new THREE.Vector3(), worldFoot: new THREE.Matrix4() } : null;
  });
  if (legs.some(l => !l)) return null;
  return { g, model, baseY: model.position.y, legs, applied: false, weight: 0,
    dir: new THREE.Vector3(), pole: new THREE.Vector3(), goal: new THREE.Vector3(), kneeGoal: new THREE.Vector3(),
    a: new THREE.Vector3(), b: new THREE.Vector3(), lateral: new THREE.Vector3(), q: new THREE.Quaternion(), matrix: new THREE.Matrix4() };
}
function restoreSplitRig(M) {
  if (!M || !M.applied) return;
  M.model.position.y = M.baseY;
  for (const L of M.legs) { L.hip.quaternion.copy(L.saved[0]); L.knee.quaternion.copy(L.saved[1]); L.foot.quaternion.copy(L.saved[2]); }
  M.applied = false;
}
// Visual-only support-foot correction. The baseline pose is restored before the
// next mixer update; never write p.x/p.z/yaw, contact data, or simulation time.
function reportAthleticError(J, stage, e) {
  // Optional visual corrections must never stop the match or other rigs.
  const message = J.body + ' ' + stage + ': ' + (e && e.message || String(e));
  window.__padelLastAnimationError = message;
  console.error('PlayPadel athletic layer disabled:', message);
}
function makeAthleticPlant(M) {
  if (!M || !ATHLETIC_MOTION) return null;
  return { kind: '', phase: -1, residual: new THREE.Vector3(), carryT: 0, legs: M.legs.map(() => ({
    anchor: new THREE.Vector3(), current: new THREE.Vector3(), goal: new THREE.Vector3(),
    offset: new THREE.Vector3(), carry: new THREE.Vector3(),
    saved: [new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()],
    locked: false, applied: false, weight: 0, support: 0
  })) };
}
function restoreAthleticPlant(M, P) {
  if (!M || !P) return;
  for(let i=0;i<M.legs.length;i++){
    const L=M.legs[i], F=P.legs[i];
    if(F.applied){ L.hip.quaternion.copy(F.saved[0]); L.knee.quaternion.copy(F.saved[1]); L.foot.quaternion.copy(F.saved[2]); F.applied=false; }
  }
}
function resetAthleticPlant(P) {
  if(!P)return;
  P.kind=''; P.phase=-1; P.carryT=0;
  for(const F of P.legs){F.locked=false;F.weight=0;F.offset.set(0,0,0);F.carry.set(0,0,0);}
}
// World-space direction of the authored procedural court gait. Mirror only
// lateral clips; the actual movement vector is owned by the simulation.
function courtGaitAxis(k,mesh,out) {
  const yaw=mesh.g.rotation.y, cos=Math.cos(yaw), sin=Math.sin(yaw);
  if(k==='backpedal')return out.set(-sin,0,-cos);
  const sign=(k==='shuffle_neg'?-1:1)*(mesh.lefty?-1:1);
  return out.set(cos*sign,0,-sin*sign);
}
function applyAthleticPlant(J,p,sp,dt) {
  const M=J.motion,P=J.plant,k=J.cur,a=J.act[k];
  // Contact, crouch and split-step solvers have exclusive ownership of the legs.
  if(!M || !P || !a || M.applied || (J.prepLayer?.active&&J.prepLayer.legWeight>.10) || p.swing>0 || J.swingFor>0 || p.split>0 || matchCelebration(p) || p.holdBall
     || dt>.08) {resetAthleticPlant(P);return;}
  const court=k==='shuffle_pos'||k==='shuffle_neg'||k==='backpedal';
  // Keep the outgoing correction across the same .13s clip crossfade. A
  // hard reset at shuffle -> jog otherwise snaps the ankle by up to 24 cm.
  if(P.kind!==k){
    P.kind=k;P.phase=-1;P.carryT=P.legs.some(F=>F.offset.lengthSq()>1e-6)?.13:0;
    for(const F of P.legs){F.carry.copy(F.offset);F.locked=false;F.weight=0;}
  }
  if(!court || sp<.35){
    if((k==='jog'||k==='side') && P.carryT>0){
      M.g.updateMatrixWorld(true);
      for(let i=0;i<2;i++){
        const L=M.legs[i],F=P.legs[i];L.foot.getWorldPosition(F.current);F.goal.copy(F.current);
        finishCourtFoot(M,L,F,P.carryT);
      }
      P.carryT=Math.max(0,P.carryT-dt);
    }else resetAthleticPlant(P);
    return;
  }
  const duration=a.getClip().duration, phase=(a.time/duration)%1;
  const nominal=k==='backpedal'?1.25:1.35;
  // The clip already supplies travel along its own axis. Correct the *vector
  // difference*, including the perpendicular component on diagonals, not just
  // the excess scalar speed along the player's direction of travel.
  courtGaitAxis(k,p.mesh,M.lateral);
  const cycle=a.timeScale>0?duration/a.timeScale*.6:0;
  M.dir.set(p.vx,0,p.vz).addScaledVector(M.lateral,-nominal*a.timeScale).multiplyScalar(cycle);
  const stride=M.dir.length();
  if(stride>.48)M.dir.multiplyScalar(.48/stride);
  // Store the residual separately; the two-bone solver reuses M.dir.
  P.residual.copy(M.dir);
  const blend=clamp(stride/.10,0,1), trajectory=blend*blend*(3-2*blend);
  if(J.body==='remy' && stride<1e-5 && !P.carryT){
    for(const F of P.legs)F.offset.set(0,0,0);
    return;
  }
  if(P.phase>=0 && (phase-P.phase+1)%1>.3){for(const F of P.legs){F.locked=false;F.weight=0;}}
  P.phase=phase; M.g.updateMatrixWorld(true);
  const weight=clamp(a.getEffectiveWeight(),0,1);
  for(let i=0;i<2;i++){
    const L=M.legs[i],F=P.legs[i],u=(phase+(i===0?0:.5)+(k==='shuffle_neg'?.5:0))%1;
    const w=clamp(Math.min((u-.035)/.08,(.57-u)/.08),0,1);
    L.foot.getWorldPosition(F.current);F.goal.copy(F.current);
    // Retargeted bodies need a support anchor at nominal travel. Fade that
    // correction out rather than abandoning it at the speed-cap boundary.
    if(w<=0 || trajectory>=1 || J.body==='remy'){F.locked=false;F.weight=0;}
    else {
      if(!F.locked){F.anchor.copy(F.current);F.locked=true;F.weight=0;}
      F.anchor.y=F.current.y;
      const reach=F.anchor.distanceTo(F.current);
      const release=1-clamp((reach-.09)/.09,0,1);
      F.weight+=(w-F.weight)*(1-Math.exp(-dt*35));
      F.goal.lerp(F.anchor,F.weight*release*(1-trajectory)*weight);
      if(reach>=.18){F.locked=false;F.weight=0;}
    }
    const v=clamp((u-.6)/.4,0,1),arc=u<.6?.5-u/.6:-.5+v*v*(3-2*v);
    F.goal.addScaledVector(P.residual,arc*trajectory*weight);
    F.support=w;
  }
  if(trajectory>0 && k!=='backpedal'){
    const A=P.legs[0],B=P.legs[1];
    M.lateral.set(1,0,0).transformDirection(M.g.matrixWorld);
    const sign=Math.sign(M.a.copy(A.current).sub(B.current).dot(M.lateral))||1;
    const gap=M.a.copy(A.goal).sub(B.goal).dot(M.lateral)*sign;
    const correction=Math.max(0,.135-gap)*weight*trajectory;
    const share=(A.support+B.support)>.001?B.support/(A.support+B.support):.5;
    A.goal.addScaledVector(M.lateral,sign*correction*share);
    B.goal.addScaledVector(M.lateral,-sign*correction*(1-share));
  }
  for(let i=0;i<2;i++)finishCourtFoot(M,M.legs[i],P.legs[i],P.carryT,trajectory>0);
  P.carryT=Math.max(0,P.carryT-dt);
}
function finishCourtFoot(M,L,F,carryT,clampReach) {
  if(carryT>0){
    const u=clamp(carryT/.13,0,1),w=u*u*(3-2*u);
    F.goal.lerp(F.current, w).addScaledVector(F.carry,w);
  }
  solvePlantedFoot(M,L,F,clampReach||carryT>0);
  // Save only the actually applied, reach-limited correction, not an
  // unreachable target. No extra skeleton sampling or allocation.
  if(F.applied)F.offset.copy(F.goal).sub(F.current);else F.offset.set(0,0,0);
}
function solvePlantedFoot(M,L,F,clampReach) {
    if(F.goal.distanceTo(F.current)<.002)return;
    L.hip.getWorldPosition(L.h);L.knee.getWorldPosition(L.k);L.foot.getWorldPosition(L.f);
    const upper=L.h.distanceTo(L.k),lower=L.k.distanceTo(L.f);
    M.dir.copy(F.goal).sub(L.h);let d=M.dir.length();
    if(d>upper+lower-.001 || d<Math.abs(upper-lower)+.001){
      if(!clampReach || d<1e-6)return;
      d=clamp(d,Math.abs(upper-lower)+.001,upper+lower-.001);
      F.goal.copy(L.h).addScaledVector(M.dir.normalize(),d);
    }
    M.dir.normalize();
    M.pole.copy(L.k).sub(L.h);M.pole.addScaledVector(M.dir,-M.pole.dot(M.dir));
    if(M.pole.lengthSq()<1e-7)return;M.pole.normalize();
    const along=(upper*upper-lower*lower+d*d)/(2*d);
    M.kneeGoal.copy(L.h).addScaledVector(M.dir,along).addScaledVector(M.pole,Math.sqrt(Math.max(0,upper*upper-along*along)));
    F.saved[0].copy(L.hip.quaternion);F.saved[1].copy(L.knee.quaternion);F.saved[2].copy(L.foot.quaternion);
    L.worldFoot.copy(L.foot.matrixWorld);
    F.applied=true; // mark before editing, so an exception can roll back the partial solve
    rotateJointTo(M,L.hip,L.knee,M.kneeGoal);rotateJointTo(M,L.knee,L.foot,F.goal);
    M.matrix.copy(L.foot.parent.matrixWorld).invert().multiply(L.worldFoot);M.matrix.decompose(M.a,L.foot.quaternion,M.b);L.foot.quaternion.normalize();
    F.applied=true;
}
function rotateJointTo(M, bone, child, target) {
  // Work in the joint parent's local frame so this also works for mirrored left-hand players.
  M.a.copy(target); bone.parent.worldToLocal(M.a); M.a.sub(bone.position).normalize();
  M.b.copy(child.position).applyQuaternion(bone.quaternion).normalize();
  bone.quaternion.premultiply(M.q.setFromUnitVectors(M.b, M.a)).normalize(); bone.updateMatrixWorld(true);
}
function applySplitRig(M, p, sp, dt) {
  if (!M) return;
  const u = clamp(1 - (p.split || 0) / .24, 0, 1);
  const active = p.split > 0 && !(p.swing > 0) && !p.holdBall && !matchCelebration(p);
  const target = active ? (1 - clamp((sp - .55) / 1.8, 0, 1)) : 0;
  M.weight += (target - M.weight) * (1 - Math.exp(-dt * 30));
  const wave = Math.sin(Math.PI * u) * M.weight;
  if (!(wave > .002)) return;
  // A small hop during the first half, then compression at landing. Feet are
  // solved to explicit targets; no root travel and no changing contact/physics.
  const hop = Math.max(0, Math.sin(2 * Math.PI * u)) * .022 * M.weight;
  const sink = Math.max(0, -Math.sin(2 * Math.PI * u)) * .042 * M.weight;
  M.g.updateMatrixWorld(true);
  M.lateral.set(1, 0, 0).transformDirection(M.g.matrixWorld);
  for (const L of M.legs) {
    L.saved[0].copy(L.hip.quaternion); L.saved[1].copy(L.knee.quaternion); L.saved[2].copy(L.foot.quaternion);
    L.hip.getWorldPosition(L.h); L.knee.getWorldPosition(L.k); L.foot.getWorldPosition(L.f); L.worldFoot.copy(L.foot.matrixWorld);
  }
  M.model.position.y = M.baseY + hop - sink; M.g.updateMatrixWorld(true);
  for (const L of M.legs) {
    const upper = L.h.distanceTo(L.k), lower = L.k.distanceTo(L.f);
    // Spread away from the character's centre using the actual foot location,
    // so retargeted or mirrored skeletons do not cross their feet.
    const side = Math.sign(M.a.copy(L.f).sub(M.g.position).dot(M.lateral)) || 1;
    L.hip.getWorldPosition(L.h);
    M.goal.copy(L.f).addScaledVector(M.lateral, side * .065 * wave); M.goal.y += hop;
    M.dir.copy(M.goal).sub(L.h);
    const distance = clamp(M.dir.length(), Math.abs(upper - lower) + .001, upper + lower - .001);
    M.dir.normalize(); M.goal.copy(L.h).addScaledVector(M.dir, distance);
    // Keep the knee bending plane from the animation's base pose.
    M.pole.copy(L.k).sub(L.h); M.pole.addScaledVector(M.dir, -M.pole.dot(M.dir));
    if (M.pole.lengthSq() < 1e-8) continue;
    M.pole.normalize();
    const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
    const offset = Math.sqrt(Math.max(0, upper * upper - along * along));
    M.kneeGoal.copy(L.h).addScaledVector(M.dir, along).addScaledVector(M.pole, offset);
    rotateJointTo(M, L.hip, L.knee, M.kneeGoal);
    rotateJointTo(M, L.knee, L.foot, M.goal);
    // Restore the base foot orientation after bending the leg.
    M.matrix.copy(L.foot.parent.matrixWorld).invert().multiply(L.worldFoot);
    M.matrix.decompose(M.a, L.foot.quaternion, M.b); L.foot.quaternion.normalize();
  }
  M.applied = true;
}
// Contact stance (shared contact model): knees bend to lower the whole body for a low ball (feet stay planted,
// solved like the split-step) or the body rises for a high ball. Amount comes from contactFit's `lift`.
const STRIKE_Y = { fore: 1.217, back: 1.151, smash: 1.948 };
function applyStance(M, lift) {
  if (!M || M.applied || Math.abs(lift) < .01) return;
  if (lift > 0) { M.model.position.y = M.baseY + lift; M.applied = true; for (const L of M.legs) { L.saved[0].copy(L.hip.quaternion); L.saved[1].copy(L.knee.quaternion); L.saved[2].copy(L.foot.quaternion); } return; }
  M.g.updateMatrixWorld(true);
  for (const L of M.legs) { L.saved[0].copy(L.hip.quaternion); L.saved[1].copy(L.knee.quaternion); L.saved[2].copy(L.foot.quaternion);
    L.hip.getWorldPosition(L.h); L.knee.getWorldPosition(L.k); L.foot.getWorldPosition(L.f); L.worldFoot.copy(L.foot.matrixWorld); }
  M.model.position.y = M.baseY + lift; M.g.updateMatrixWorld(true);
  for (const L of M.legs) { const upper = L.h.distanceTo(L.k), lower = L.k.distanceTo(L.f);
    L.hip.getWorldPosition(L.h); M.goal.copy(L.f); M.dir.copy(M.goal).sub(L.h);
    const distance = clamp(M.dir.length(), Math.abs(upper - lower) + .001, upper + lower - .001); M.dir.normalize(); M.goal.copy(L.h).addScaledVector(M.dir, distance);
    M.pole.copy(L.k).sub(L.h); M.pole.addScaledVector(M.dir, -M.pole.dot(M.dir)); if (M.pole.lengthSq() < 1e-8) continue; M.pole.normalize();
    const along = (upper * upper - lower * lower + distance * distance) / (2 * distance), off = Math.sqrt(Math.max(0, upper * upper - along * along));
    M.kneeGoal.copy(L.h).addScaledVector(M.dir, along).addScaledVector(M.pole, off);
    rotateJointTo(M, L.hip, L.knee, M.kneeGoal); rotateJointTo(M, L.knee, L.foot, M.goal);
    M.matrix.copy(L.foot.parent.matrixWorld).invert().multiply(L.worldFoot); M.matrix.decompose(M.a, L.foot.quaternion, M.b); L.foot.quaternion.normalize(); }
  M.applied = true;
}
function makeContactRig(g, model, racket) {
  const bones = {};
  model.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const hip = bones.mixamorigRightArm, knee = bones.mixamorigRightForeArm, foot = bones.mixamorigRightHand;
  if (!hip || !knee || !foot || racket.parent !== foot) return null;
  return { g, racket, hip, knee, foot, saved: [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()],
    h: new THREE.Vector3(), k: new THREE.Vector3(), f: new THREE.Vector3(), center: new THREE.Vector3(),
    correction: new THREE.Vector3(), delta: new THREE.Vector3(), goal: new THREE.Vector3(), kneeGoal: new THREE.Vector3(),
    dir: new THREE.Vector3(), pole: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(),
    q: new THREE.Quaternion(), matrix: new THREE.Matrix4(), worldHand: new THREE.Matrix4(), applied: false, remaining: 0,
    adaptive:false, turn:new THREE.Quaternion(), turnBlend:new THREE.Quaternion(), offset:new THREE.Vector3(), radial:new THREE.Vector3(), axis:new THREE.Vector3(), turnMatrix:new THREE.Matrix4() };
}
function restoreContactRig(M) {
  if (!M || !M.applied) return;
  M.hip.quaternion.copy(M.saved[0]); M.knee.quaternion.copy(M.saved[1]); M.foot.quaternion.copy(M.saved[2]);
  M.applied = false;
}
function solveContactArm(M, contact, dt) {
  if (!M) return;
  if (!contact) { M.remaining = Math.max(0, M.remaining - dt); if (!M.remaining) return; }
  M.g.updateMatrixWorld(true);
  M.hip.getWorldPosition(M.h); M.knee.getWorldPosition(M.k); M.foot.getWorldPosition(M.f);
  const upper = M.h.distanceTo(M.k), lower = M.k.distanceTo(M.f);
  if (contact) {
    M.racket.localToWorld(M.center.set(0, -.287, 0));
    M.correction.set(contact.x, contact.y, contact.z).sub(M.center);
    M.turn.identity();
    if(M.adaptive){
      M.offset.copy(M.center).sub(M.f);M.radial.set(contact.x,contact.y,contact.z).sub(M.h);
      const len=M.offset.length(),d=M.radial.length();
      if(len>.001&&d>.001){
        const cos=M.offset.dot(M.radial)/(len*d),fit=padCone(d,len,(upper+lower)*.985-.008,cos,PAD_WRIST_TURN);
        M.axis.crossVectors(M.offset,M.radial);
        if(fit.turn>.001&&M.axis.lengthSq()>1e-8){
          M.turn.setFromAxisAngle(M.axis.normalize(),fit.turn);
          M.offset.applyQuaternion(M.turn);
          M.correction.set(contact.x,contact.y,contact.z).sub(M.f).sub(M.offset);
        }
      }
    }
    // Keep correction bounded; the arm cannot stretch and we must not teleport a body
    // to excuse the physics engine's broad reach envelope.
    if (M.correction.length() > (M.adaptive?.85:.55)) M.correction.setLength(M.adaptive?.85:.55);
    M.remaining = .16;
  }
  M.goal.copy(M.f).addScaledVector(M.correction, Math.pow(M.remaining / .16, 2));
  M.dir.copy(M.goal).sub(M.h);
  const d = clamp(M.dir.length(), Math.abs(upper - lower) + .02, (upper + lower) * .985);
  if (M.dir.lengthSq() < 1e-8) return;
  M.dir.normalize(); M.goal.copy(M.h).addScaledVector(M.dir, d);
  M.pole.copy(M.k).sub(M.h); M.pole.addScaledVector(M.dir, -M.pole.dot(M.dir));
  if (M.pole.lengthSq() < 1e-8) return;
  M.pole.normalize();
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  M.kneeGoal.copy(M.h).addScaledVector(M.dir, along).addScaledVector(M.pole, Math.sqrt(Math.max(0, upper * upper - along * along)));
  M.saved[0].copy(M.hip.quaternion); M.saved[1].copy(M.knee.quaternion); M.saved[2].copy(M.foot.quaternion);
  M.worldHand.copy(M.foot.matrixWorld);
  if(M.adaptive){M.turnBlend.identity().slerp(M.turn,Math.pow(M.remaining/.16,2));M.turnMatrix.makeRotationFromQuaternion(M.turnBlend);M.worldHand.premultiply(M.turnMatrix);}
  rotateJointTo(M, M.hip, M.knee, M.kneeGoal); rotateJointTo(M, M.knee, M.foot, M.goal);
  M.matrix.copy(M.foot.parent.matrixWorld).invert().multiply(M.worldHand);
  M.matrix.decompose(M.a, M.foot.quaternion, M.b); M.foot.quaternion.normalize();
  M.applied = true;
}
// Preparation overlay: arms load while moving, then the lead foot and
// pelvis blend toward the authored step as the player arrives at the ball.
// Read-only simulation inputs; no logical root motion. Fast pursuit retains gait.
function makePrepLayer(model, bank) {
  const bones = {}; model.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const clips = {}, entries = [], map = new Map();
  for (const n of ['fore','back','smash',...(bank?Object.keys(bank.tracks):[])]) {
    const clip = bank?.tracks[n] || REAL.clips[n]; if (!clip) continue;
    clips[n] = clip.tracks.flatMap(t=>{
      const upper=/^(mixamorig(?:Spine\d*|Neck|Head|(?:Left|Right)(?:Shoulder|Arm|ForeArm|Hand.*)))\.quaternion$/.test(t.name);
      const leg=n.startsWith('pad_')&&/^(mixamorig(?:Hips|(?:Left|Right)(?:UpLeg|Leg|Foot|ToeBase)))\.quaternion$/.test(t.name);
      const position=n.startsWith('pad_')&&t.name==='mixamorigHips.position';
      if(!upper&&!leg&&!position)return [];
      const bone=bones[t.name.substring(0,t.name.lastIndexOf('.'))];if(!bone)return [];
      const property=position?'position':'quaternion';let entry=map.get(t.name);
      if(!entry){entry={bone,property,saved:position?new THREE.Vector3():new THREE.Quaternion()};map.set(t.name,entry);entries.push(entry);}
      return [{entry,leg:leg||position,position,interp:t.createInterpolant(new Float32Array(position?3:4))}];
    });
  }
  return {clips,entries,active:false,kind:'',time:0,weight:0,legWeight:0,legTime:0,q:new THREE.Quaternion(),v:new THREE.Vector3()};
}
function restorePrepLayer(L) {
  if (!L || !L.active) return;
  for (const e of L.entries) e.bone[e.property].copy(e.saved);
  L.active = false;
}
function applyPrepLayer(L,kind,time,weight) {
  if(!L||!L.clips[kind]||weight<.002)return;
  for(const e of L.entries)e.saved.copy(e.bone[e.property]);
  for(const t of L.clips[kind]){
    const w=t.leg?L.legWeight:weight;if(w<.002)continue;
    const value=t.interp.evaluate(t.leg?L.legTime:time);
    if(t.position)t.entry.bone.position.lerp(L.v.fromArray(value),w);
    else t.entry.bone.quaternion.slerp(L.q.fromArray(value).normalize(),w).normalize();
  }
  L.active=true;
}
function gaitFor(J, p, sp) {
  // Schmitt trigger between run and shuffle: avoid resetting clips at diagonals.
  const gy = p.mesh.g.rotation.y, fwd = p.vx * Math.sin(gy) + p.vz * Math.cos(gy), lat = p.vx * Math.cos(gy) - p.vz * Math.sin(gy);
  const moving = sp > (J.gaitMoving ? .36 : .62);
  J.gaitMoving = moving;
  if (!moving) { J.gaitShown = 'idle'; return 'idle'; }
  const lateral = Math.abs(lat) > Math.abs(fwd) * (J.gait === 'side' || (J.gait || '').startsWith('shuffle_') ? .85 : 1.22);
  if (lateral) {
    const shuffle = lat * (p.mesh.lefty ? -1 : 1) >= 0 ? 'shuffle_pos' : 'shuffle_neg';
    J.gait = MOCAP_MODE !== 'cmu' && MOCAP_MODE !== 'cmu-side' && J.act[shuffle] ? shuffle : 'side';
  } else J.gait = fwd < -.2 && J.act.backpedal ? 'backpedal' : 'jog';
  // hold each running style for at least 0.2 s (owner 28 Dec, "players stagger": styles flickered for a frame or two)
  const now = performance.now() / 1000;
  if (J.gaitShown && J.gait !== J.gaitShown && J.gaitShown !== 'idle' && now - (J.gaitSince || 0) < .2) return J.gaitShown;
  if (J.gait !== J.gaitShown) { J.gaitShown = J.gait; J.gaitSince = now; }
  return J.gait;
}
function playCourtGait(J, p, sp) {
  const k = gaitFor(J, p, sp);
  if (k === 'idle') realPlay(J, k, .22, { ts: 1 });
  else if (k.startsWith('shuffle_') || k === 'backpedal') {
    const yaw=p.mesh.g.rotation.y, fwd=p.vx*Math.sin(yaw)+p.vz*Math.cos(yaw), lat=p.vx*Math.cos(yaw)-p.vz*Math.sin(yaw);
    const along=k==='backpedal'?-fwd:Math.abs(lat);
    const prior = J.act[J.cur], opts = { ts: clamp(along / (k === 'backpedal' ? 1.25 : 1.35), .55, 2.7) };   /* legs keep pace (no foot slide); a fast retreat turns and runs instead (turnFx) */
    // The negative shuffle was authored half a cycle out of phase. Transfer
    // the physical support phase, not the raw clip time, across directions.
    if (J.cur !== k && prior && (J.cur.startsWith('shuffle_') || J.cur === 'backpedal')) {
      const phase=(prior.time/prior.getClip().duration+(J.cur==='shuffle_neg'?.5:0)-(k==='shuffle_neg'?.5:0)+1)%1;
      opts.at=phase*J.act[k].getClip().duration;
    }
    realPlay(J, k, .13, opts);
  } else if (k === 'side') realPlay(J, k, .12, { ts: clamp(sp / 2.5, .72, 2.5) });
  else realPlay(J, k, .13, { ts: clamp(sp / 3.2, .65, 2.4) });   // legs keep up with a full sprint (capped at 1.7 they glided: "dragging his feet")
}
function animateReal(p, dt) {
  // Strokes at (close to) real speed: as the ball comes the racket goes back with the clip's own backswing, timed
  // so it is loaded about 0.2 s of clip before contact and holds there; the forward swing then runs to the strike
  // frame in the time left (about 1-1.5x real speed) and the follow-through plays at real speed. Before, the whole
  // stroke was squeezed into 0.32 s at 2.2x speed.
  const J = p.mesh.J, sp = Math.hypot(p.vx || 0, p.vz || 0), LOAD = .2, BACK = .55;
  J.settledReady=false;
  // Reach lunge (render only): carried from the contact frame and eased out through the follow-through.
  if (J.lungeT > 0) { const w = J.lungeT / J.lungeDur, e = w * w * (3 - 2 * w); p.mesh.g.position.x += J.lungeX * e; p.mesh.g.position.z += J.lungeZ * e; p.mesh.g.position.y += (J.lungeY || 0) * e; J.lungeT = Math.max(0, J.lungeT - dt); }
  if (J.readyGroundApplied) { if(J.motion) J.motion.model.position.y=J.motion.baseY; J.readyGroundApplied=false; }
  restoreAthleticPlant(J.motion,J.plant);
  restoreSplitRig(J.motion);
  restoreContactRig(J.contactRig);
  restorePrepLayer(J.prepLayer);
  const legacyClip = t => t === 'over' ? 'smash' : t === 'back' ? 'back' : 'fore';
  const clipFor = t => choosePadVisual(J,p,t,null);
  if (J.prepping && !(p.prep && !(p.swing > 0))) { const a = J.act[J.cur]; if (a) a.paused = false; J.prepping = false; }
  const service = MOTION_LAYER && J.act.serve_procedural && p.visualServe && J.seenServe !== p.visualServe &&
    S.simT >= p.visualServe.simT && S.simT - p.visualServe.simT < .12 ? p.visualServe : null;
  if (service) {
    J.seenServe = service; if (J.prepLayer) J.prepLayer.weight = 0;
    const liveYaw = p.yaw != null ? p.yaw : p.mesh.g.rotation.y, recent = S.simT - service.simT < .040;
    if (recent) { p.mesh.g.position.set(service.px, 0, service.pz); J.yawFx = service.yaw - liveYaw; p.mesh.g.rotation.y = service.yaw; }
    const sk = AUTHORED_STROKES && J.act.pad_serve ? 'pad_serve' : 'serve_procedural', st=sk==='pad_serve'?PAD_STRIKE[sk]:.4;
    realPlay(J, sk, 0, { restart: true, once: true, at: st, ts: 1 });
    for (const n in J.act) if (n !== sk) J.act[n].stop();
    const a = J.act[sk]; a.stopFading(); a.setEffectiveWeight(1); a.time = st;
    J.swingFor = .36; J.prevSwing = p.swing; J.mixer.update(0);
    resetAthleticPlant(J.plant); if(J.contactRig)J.contactRig.adaptive=sk.startsWith('pad_'); solveContactArm(J.contactRig, service, 0); return;
  }
  const contact = p.visualHit && J.seenHit !== p.visualHit ? p.visualHit : null;
  if (contact) {
    J.seenHit = contact;
    if (J.prepLayer) { J.prepLayer.weight = 0; J.prepLayer.kind = ''; }
    let kind = choosePadVisual(J,p,contact.type,contact), fit = kind.startsWith('pad_') ? padVisualFit(J,p,contact,kind) : null;
    // Rare out-of-envelope balls retain the calibrated legacy visual action;
    // no geometrically impossible reach, false hit, or altered rules.
    if(kind.startsWith('pad_')&&!fit){J.padFallbacks=(J.padFallbacks||0)+1;kind=legacyClip(contact.type);}
    const at = REAL_STRIKE[kind];
    // Synchronise to an actual collision, never to a cooldown (AI also uses
    // cooldown for deliberately missed returns). The new pose is sampled at
    // contact even if several fixed simulation ticks elapsed before rendering.
    const atT = at + (fit ? fit.t : (contact.t || 0));                                                 // the point on the swing arc the model chose
    const liveYaw = p.yaw != null ? p.yaw : p.mesh.g.rotation.y;
    const recent = Number.isFinite(contact.simT) && S.simT >= contact.simT && S.simT - contact.simT < .040;
    const hitYaw = recent ? contact.yaw : liveYaw;
    // Sample a real pose that occurred this frame, not a guessed future position.
    // Never rewind after a long frame stall; simulation/root positions remain untouched.
    if (recent) p.mesh.g.position.set(contact.px, 0, contact.pz);
    J.yawFx = (fit ? fit.dyaw : (contact.dyaw || 0)) + hitYaw - liveYaw;
    p.mesh.g.rotation.y = liveYaw + J.yawFx; p.mesh.g.updateMatrixWorld(true); J.lift = fit ? fit.lift : (contact.lift || 0); J.liftT = .35;   // absolute facing: the model's facing plus its extra turn
    if (J.cur !== kind) realPlay(J, kind, 0, { restart: true, once: true, at: atT, ts: 1 });
    const a = J.act[kind];
    for (const n in J.act) if (n !== kind) J.act[n].stop();
    a.stopFading(); a.stopWarping(); a.enabled = true; a.paused = false; a.setEffectiveWeight(1);
    a.time = atT; a.timeScale = 1; J.swingFor = kind.startsWith('pad_') ? Math.max(.20, Math.min(.43, a.getClip().duration-atT)) : .32;
    J.prevSwing = p.swing; J.mixer.update(0);
    applyStance(J.motion, J.lift);
    resetAthleticPlant(J.plant); if(J.contactRig)J.contactRig.adaptive=kind.startsWith('pad_'); solveContactArm(J.contactRig, contact, 0);
    if(kind.startsWith('pad_')&&J.contactRig){
      // An impossible accepted contact is a real defect, not a reason to
      // silently substitute a full groundstroke. Keep the bounded pose and
      // expose the error for match-level QA.
      // Accepted edge-of-reach contacts (sim residual up to the contact tolerance, e.g. a low drive at full stretch):
      // the arm alone cannot close the last centimetres, so the whole body lunges toward the ball, the way a player
      // reaches with the lead step. Render-only: the mesh moves, the simulation position does not. Bounded to 0.30 m.
      J.lungeT=0;
      { const c0=J.racket.localToWorld(J.contactRig.center.set(0,-.287,0)),dx=contact.x-c0.x,dz=contact.z-c0.z,dh=Math.hypot(dx,dz);
        const dy=contact.y-c0.y;J.lungeY=dy>.02?Math.min(.32,dy):0;   // a ball above full stretch (smash): the player jumps for it
        if(dh>.02||J.lungeY){const k=dh>.02?Math.min(1,.30/dh):0;J.lungeX=dx*k;J.lungeZ=dz*k;J.lungeDur=J.swingFor+.12;J.lungeT=J.lungeDur;
          p.mesh.g.position.x+=J.lungeX;p.mesh.g.position.z+=J.lungeZ;p.mesh.g.position.y+=J.lungeY;p.mesh.g.updateMatrixWorld(true);J.mixer.update(0);applyStance(J.motion,J.lift);solveContactArm(J.contactRig,contact,0);} }
      const gap=J.racket.localToWorld(J.contactRig.center.set(0,-.287,0)).distanceTo(J.contactRig.radial.set(contact.x,contact.y,contact.z));
      J.padContacts=(J.padContacts||0)+1;J.padMaxGap=Math.max(J.padMaxGap||0,gap);
      if(gap>.13)J.padUnresolved=(J.padUnresolved||0)+1;
    }
    return;
  }
  if (p.swing > 0) {
    const hitFollow=J.seenHit===p.visualHit && p.visualHit && p.cool>0 && p.visualHit.type===p.swingType;
    const serveFollow=J.seenServe===p.visualServe && p.visualServe && p.swingType==='serve' && p.cool>0;
    const kind = (hitFollow || serveFollow) && REAL_STRIKE[J.cur]!=null ? J.cur :
      p.swingType === 'serve' ? (AUTHORED_STROKES && J.act.pad_serve ? 'pad_serve' : MOTION_LAYER && J.act.serve_procedural ? 'serve_procedural' : 'fore') : clipFor(p.swingType), S0 = kind === 'serve_procedural' ? .4 : REAL_STRIKE[kind];
    const fresh = !(J.prevSwing > 0) || p.swing > J.prevSwing + 1e-4 || J.cur !== kind;
    if (fresh) { const gs = typeof S !== 'undefined' && S.lvl && S.lvl.time ? S.lvl.time : 1;                // game time runs at S.lvl.time of real time
      const left = Math.max(.08, (p.swingType === 'serve' ? .2 * gs : (p.prepT != null && p.prepT < .4 ? p.prepT : p.swing - .15)) / gs);
      if (J.cur === kind && J.act[kind] && J.act[kind].isRunning() && J.act[kind].time < S0) { const a = J.act[kind]; a.paused = false; a.timeScale = clamp((S0 - a.time) / left, .8, 3); }
      else { const from = Math.max(S0 - (kind === 'serve_procedural' ? .24 : p.swingType === 'serve' ? .5 : .32), J.prepLayer && J.prepLayer.kind === kind && J.prepLayer.weight > .3 ? Math.min(S0 - .04, J.prepLayer.time) : 0); realPlay(J, kind, .06, { restart: true, once: true, at: Math.max(0, from), ts: clamp((S0 - Math.max(0, from)) / left, .8, 3) }); }
      J.swingFor = .32; }
    const a = J.act[J.cur];
    if (a && p.swingType !== 'serve') { if (J.seenHit === p.visualHit && p.visualHit && p.swingType === p.visualHit.type && p.cool > 0) { /* follow-through */ }
      else if (a.time > S0 - .02) a.time = S0 - .02; }                     // not struck yet: hold just before contact
    if (a && a.time >= S0 - .01) a.timeScale = 1.05;                                         // follow-through at real speed
  } else if (J.swingFor > 0) { J.swingFor -= dt; const a = J.act[J.cur]; if (a && REAL_STRIKE[J.cur] != null && a.time >= REAL_STRIKE[J.cur] - .01) a.timeScale = 1.05;
  } else if (MOTION_LAYER && p.prep && p.prepT != null && REAL_STRIKE[clipFor(p.prep)] != null) {
    const kind = clipFor(p.prep), at = REAL_STRIKE[kind], L = J.prepLayer;
    // Keep feet moving while smoothly loading the racket. Preserve the original
    // stroke start/contact sequence when the actual swing begins.
    if (L && L.kind !== kind) { L.kind = kind; L.time = Math.max(0, at - BACK); L.weight = 0; L.legWeight=0; }
    if (L) { L.time = Math.max(L.time, clamp(at - LOAD - Math.max(0, p.prepT - .15), Math.max(0, at - BACK), at - LOAD));
      L.weight += (1 - L.weight) * (1 - Math.exp(-dt * 14));
      L.legTime=clamp(at-p.prepT,0,at);
      const arrival=kind.startsWith('pad_')?(1-clamp((sp-.65)/1.45,0,1))*clamp((.36-p.prepT)/.22,0,1):0;
      L.legWeight+=(arrival-L.legWeight)*(1-Math.exp(-dt*18)); }
    playCourtGait(J, p, sp);
  } else if (p.prep && p.prepT != null && REAL_STRIKE[clipFor(p.prep)] != null) {       // legacy full-body preparation for A/B
    const kind = clipFor(p.prep), S0 = REAL_STRIKE[kind], t = clamp(S0 - LOAD - Math.max(0, p.prepT - .15), Math.max(0, S0 - BACK), S0 - LOAD);
    if (J.cur !== kind || !J.prepping) { realPlay(J, kind, .12, { restart: true, once: true, at: Math.max(0, S0 - BACK), ts: 1 }); J.prepping = true; }
    const a = J.act[kind]; a.paused = true; a.time = Math.max(a.time, t);              // never runs backwards
  } else if (matchCelebration(p) && sp < .15) realPlay(J, 'cheer', .2, { once: true });
  else if (MOTION_LAYER) playCourtGait(J, p, sp);
  else if (sp > .6) {
    const gy = p.mesh.g.rotation.y, fwd = p.vx * Math.sin(gy) + p.vz * Math.cos(gy), lat = p.vx * Math.cos(gy) - p.vz * Math.sin(gy);
    if (Math.abs(lat) > Math.abs(fwd) * 1.15) realPlay(J, 'side', .15, { ts: clamp(sp / 3, .8, 2.5) });
    else realPlay(J, 'jog', .15, { ts: clamp(sp / 3.2, .7, 2.4) });
  } else realPlay(J, 'idle', .25);
  J.prevSwing = p.swing; J.mixer.update(dt);
  if (MOTION_LAYER && J.prepLayer) {
    const L = J.prepLayer, preparing = p.prep && p.prepT != null && !(p.swing > 0) && !(J.swingFor > 0) && !matchCelebration(p);
    if (!preparing) {L.weight = p.swing > 0 || J.swingFor > 0 ? 0 : L.weight * Math.exp(-dt * 16);L.legWeight*=Math.exp(-dt*20);}
    if (L.weight > .002) applyPrepLayer(L, L.kind, L.time, L.weight);
  }
  applySplitRig(J.motion, p, sp, dt);
  { const k = p.prep ? (p.prep === 'over' ? 'smash' : p.prep) : null;                // ease the stance: towards the predicted contact height while preparing, back to standing after
    if (J.liftT > 0) J.liftT -= dt;
    else {
      // Predicted contact height changes as the interception planner updates.
      // Don't repeatedly squat while running/awaiting a ball. Gradually load
      // the knees in the last 220 ms, capped at 14 cm; the true hit above
      // still applies the exact contact model lift, including deep lows.
      const imminent = k && Number.isFinite(p.prepT) && Number.isFinite(p.cy)
        ? clamp((.22 - p.prepT) / .15, 0, 1) : 0;
      const planted = 1 - clamp((sp - .4) / 2.1, 0, 1);
      const target = imminent && planted ? clamp(p.cy - STRIKE_Y[k], -.14, k === 'smash' ? .12 : .035) * imminent * planted : 0;
      J.lift = (J.lift || 0) + (target - (J.lift || 0)) * (1 - Math.exp(-dt * 11));
    }
    J.yawFx = (J.yawFx || 0) * Math.max(0, 1 - dt * 4);
    applyStance(J.motion, J.lift || 0); }
  // Crossfade the visual height alongside the idle weight. Early contact/serve
  // branches restore the nominal pose above, so contact calibration is untouched.
  // A gait crossfade can still be called 'idle' while accelerating. That is
  // not a settled pose. Release the grounding on the very first steering input,
  // including a held drag before the next fixed tick has updated velocity.
  const steering = p.human && (input.mx !== 0 || input.mz !== 0);
  if (J.motion && !J.motion.applied && J.readyGround>0 && J.cur==='idle' &&
      !steering && sp === 0 && !p.swing && !(J.swingFor>0) && !p.prep && !p.split && !p.holdBall && !matchCelebration(p)) {
    const w=J.act.idle.getEffectiveWeight(), offset=J.readyGround*clamp((w-.55)/.45,0,1);
    if(offset>0) {
      J.motion.model.position.y=J.motion.baseY-offset;
      J.settledReady=J.readyGroundApplied=true; J.motion.g.updateMatrixWorld(true);
    }
  }
  if(J.plant) {
    try { applyAthleticPlant(J,p,sp,dt); }
    catch(e) { restoreAthleticPlant(J.motion,J.plant); J.plant=null; reportAthleticError(J,'foot support',e); }
  }
  if (J.contactRig) {
    if (J.cur !== 'fore' && J.cur !== 'back' && J.cur !== 'smash' && J.cur !== 'serve_procedural' && !J.cur?.startsWith('pad_')) J.contactRig.remaining = 0;
    solveContactArm(J.contactRig, null, dt);
  }
}

