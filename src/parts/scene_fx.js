
// ------------------------------------------------------------------ broadcast look: tone mapping, reflections, floodlight glow, glass hardware, court wear, crowd, ball effects
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const envTex = (() => { try {
  const sky = canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#22345a'); gr.addColorStop(.5, '#0a1222'); gr.addColorStop(1, '#173670');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6dc'; for (const x of [.12, .38, .62, .88]) g.fillRect(x * w - 7, h * .2, 14, 6); });
  sky.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromEquirectangular(sky).texture; pm.dispose(); return t; } catch (e) { return null; } })();
if (envTex) { Object.assign(glassMat, { envMap: envTex, envMapIntensity: .7, metalness: .55, roughness: .04, opacity: .09 }); frameMat.envMap = envTex; frameMat.envMapIntensity = .8; glassMat.needsUpdate = frameMat.needsUpdate = true; }
// glass hardware: top rails and steel clips at the panel joints
{ const rail = new THREE.MeshStandardMaterial({ color: 0x9aa6b8, roughness: .3, metalness: .9, envMap: envTex || null });
  const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), rail); m.position.set(x, y, z); scene.add(m); };
  void box; }   // panel-joint clips removed: with near-invisible glass they looked like black blocks on the court
// floodlight glow + soft light beams through the haze
const glowTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, 'rgba(255,250,230,1)'); r.addColorStop(.18, 'rgba(255,240,200,.55)'); r.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const beams = [];
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  const head = new THREE.Vector3(sx * 7.2, 8, sz * 11.3);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .9 }));
  glow.position.copy(head); glow.scale.set(4.2, 4.2, 1); scene.add(glow);
  const target = new THREE.Vector3(sx * 1.5, 0, sz * 4), dir = target.clone().sub(head), len = dir.length(); dir.normalize();
  const beam = new THREE.Mesh(new THREE.ConeGeometry(3.4, len, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1cc, transparent: true, opacity: .045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate()); beam.position.copy(head).addScaledVector(dir, len / 2); beam.visible = false; scene.add(beam); beams.push(beam);   // haze beams washed the court out: kept hidden
}
// court wear: lighter, sandier patches where players stand (serve spots, net, centre of the baseline)
{ const wear = canvasTex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h);
    const spot = (x, y, r, a) => { const gr = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w); gr.addColorStop(0, `rgba(255,248,225,${a})`); gr.addColorStop(1, 'rgba(255,248,225,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
    for (const y of [.12, .88]) { spot(.26, y, .22, .1); spot(.74, y, .22, .1); spot(.5, y + (y < .5 ? -.06 : .06), .3, .07); }
    for (const y of [.36, .64]) { spot(.3, y, .18, .06); spot(.7, y, .18, .06); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,250,235,${Math.random() * .22})`; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } });   // sand sparkle
  const m = new THREE.Mesh(new THREE.PlaneGeometry(COURT_X * 2, COURT_Z * 2), new THREE.MeshBasicMaterial({ map: wear, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .002; void m; }   // court wear overlay off: the court should look fresh
// crowd: tiered stands with fans that bounce, and stand up when a point is won
const CROWD = { bodies: null, heads: null, n: 0, seeds: [], hype: 0, lastPts: -1, frame: 0 };
{ const rows = 6, cols = 42, n = rows * cols * 2, dummy = new THREE.Object3D();
  const step = new THREE.MeshStandardMaterial({ color: 0x141c2c, roughness: 1 });
  for (const sx of [-1, 1]) for (let r = 0; r < rows; r++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.34, .5 + r * .5, 26), step); s.position.set(sx * (7.75 + r * .32), (.5 + r * .5) / 2 - .1, 0); scene.add(s); }
  // Fans are flat painted figures (one textured quad each, turned to face the camera) instead of 3D capsules:
  // 1,000 triangles in one draw call instead of 175,000 in two, and they read as people, not bottles.
  const CW = 64, CH = 96, COLS = 16, shirtsHex = ['#ff8a3d', '#e5484d', '#2a9d8f', '#ffd166', '#8ecae6', '#f3f6fb', '#3a86ff', '#9b5de5', '#06d6a0', '#1b2333'];
  const skins = LOOK.skin, hairs = ['#1b1410', '#3b2414', '#6b4423', '#c9a46a', '#2a2a2a', '#8a8f99'];
  const nCells = shirtsHex.length * skins.length * 2, ROWS = Math.ceil(nCells / COLS);
  const atlas = canvasTex(CW * COLS, CH * ROWS, (g) => { g.clearRect(0, 0, CW * COLS, CH * ROWS); let cell = 0;
    for (let pose = 0; pose < 2; pose++) for (let si = 0; si < shirtsHex.length; si++) for (let ki = 0; ki < skins.length; ki++, cell++) {
      const ox = (cell % COLS) * CW, oy = Math.floor(cell / COLS) * CH, cx = ox + CW / 2, shirt = shirtsHex[si], skin = skins[ki], hair = hairs[(si + ki * 3) % hairs.length];
      const sg = g.createLinearGradient(ox, oy + 40, ox, oy + CH); sg.addColorStop(0, shirt); sg.addColorStop(1, shade(shirt, .55));
      g.fillStyle = sg; g.beginPath();                                                     // torso + shoulders (seated, legs hidden by the row in front)
      g.moveTo(cx - 19, oy + CH); g.lineTo(cx - 21, oy + 54); g.quadraticCurveTo(cx - 20, oy + 42, cx - 8, oy + 40); g.lineTo(cx + 8, oy + 40);
      g.quadraticCurveTo(cx + 20, oy + 42, cx + 21, oy + 54); g.lineTo(cx + 19, oy + CH); g.closePath(); g.fill();
      g.strokeStyle = shirt; g.lineCap = 'round'; g.lineWidth = 9;                           // arms: resting, or raised when the fan is cheering
      if (pose) { for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * 17, oy + 46); g.lineTo(cx + sx * 25, oy + 26); g.stroke(); g.fillStyle = skin; g.beginPath(); g.arc(cx + sx * 26, oy + 21, 5, 0, 7); g.fill(); } }
      else { for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * 18, oy + 48); g.lineTo(cx + sx * 17, oy + 78); g.stroke(); } }
      g.fillStyle = skin; g.fillRect(cx - 4, oy + 33, 8, 9);                                // neck
      const hg = g.createRadialGradient(cx - 3, oy + 22, 2, cx, oy + 25, 13); hg.addColorStop(0, shade(skin, 1.12)); hg.addColorStop(1, shade(skin, .78));
      g.fillStyle = hg; g.beginPath(); g.ellipse(cx, oy + 25, 10, 12, 0, 0, 7); g.fill();  // head
      g.fillStyle = hair; g.beginPath(); g.ellipse(cx, oy + 18, 10.5, 7, 0, Math.PI, 0); g.fill(); } });
  atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(.58, .87); geo.translate(0, .435, 0);
  const cellAttr = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); cellAttr.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aCell', cellAttr);
  const fm = new THREE.MeshLambertMaterial({ map: atlas, alphaTest: .5 });
  fm.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aCell;\n' + sh.vertexShader.replace('#include <uv_vertex>',
    `#ifdef USE_UV\n vUv = (uv + vec2(mod(aCell, ${COLS}.0), ${ROWS}.0 - 1.0 - floor(aCell / ${COLS}.0))) / vec2(${COLS}.0, ${ROWS}.0);\n#endif`); };
  fm.customProgramCacheKey = () => 'crowd-atlas';
  const fans = new THREE.InstancedMesh(geo, fm, n); fans.frustumCulled = false; fans.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const half = shirtsHex.length * skins.length; let i = 0;
  for (const sx of [-1, 1]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = sx * (7.75 + r * .32), y = .5 + r * .5 - .1, z = -12.3 + c * .6 + (Math.random() - .5) * .18, base = ((Math.random() * shirtsHex.length) | 0) * skins.length + ((Math.random() * skins.length) | 0);
    CROWD.seeds.push({ x, y, z, ph: Math.random() * 6.3, sp: 2 + Math.random() * 2.5, fan: Math.random() < .35, base, up: 0, tint: .62 + .38 * Math.random() });
    cellAttr.setX(i, base); fans.setColorAt(i, new THREE.Color().setScalar(CROWD.seeds[i].tint)); dummy.position.set(x, y, z); dummy.updateMatrix(); fans.setMatrixAt(i, dummy.matrix); i++; }
  scene.add(fans); Object.assign(CROWD, { fans, cellAttr, half, n, dummy }); }
// ball: squash on the bounce, stretch at speed, a flash where it hits the glass
const FX = { pvx: 0, pvy: 0, pvz: 0, squash: 0, flashes: [] };
// glass impact: a white ripple that runs out from the contact point and fades in about a quarter of a second
const RIPPLE_T = .28, rippleGeo = new THREE.PlaneGeometry(1.5, 1.5);
const RIPPLE_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const RIPPLE_FS = `uniform float uT; uniform float uK; varying vec2 vUv;
  void main() { float r = length(vUv - .5) * 2.0, t = uT;
    float w1 = smoothstep(.07, 0., abs(r - (.12 + t * .85))), w2 = smoothstep(.05, 0., abs(r - (.02 + t * .55))) * .55;   // two expanding rings
    float core = (1. - smoothstep(0., .22, r)) * (1. - t) * .6;                                                          // bright spot at the hit
    float a = (w1 + w2 + core) * pow(1. - t, 1.6) * uK * (1. - smoothstep(.85, 1., r));
    gl_FragColor = vec4(vec3(.92, .97, 1.) * a, a); }`;
for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(rippleGeo, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 1 } }, vertexShader: RIPPLE_VS, fragmentShader: RIPPLE_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  f.material.forceSinglePass = true; f.visible = false; f.renderOrder = 3; scene.add(f); FX.flashes.push({ m: f, t: 0 }); }
function glassFlash(x, y, z, alongZ, strength) { let f = FX.flashes[0]; for (const q of FX.flashes) if (q.t <= 0) { f = q; break; }
  f.t = RIPPLE_T; f.m.visible = true; f.m.position.set(x, y, z); f.m.rotation.set(0, alongZ ? 0 : Math.PI / 2, 0); f.m.material.uniforms.uK.value = strength == null ? 1 : strength; }
function fxTick(dt) {
  const low = typeof qLevel !== 'undefined' && qLevel === 'low', t = performance.now() / 1000;
  // ball effects
  ballGlow.visible = ballMesh.visible && !low; ballGlow.position.copy(ballMesh.position); ballGlow.material.color.setHex(S.superT > 0 ? 0xff7a2f : 0xe6ff6a);
  if (typeof ball !== 'undefined' && ballMesh.visible) {
    if (FX.pvy < -1 && ball.vy > 0 && ball.y < .35) FX.squash = .09;
    const nearZ = Math.abs(ball.z) > COURT_Z - .45 && ball.y < BACK_GLASS_H, nearX = Math.abs(ball.x) > COURT_X - .45 && ball.y < SIDE_H && Math.abs(ball.z) > SIDE_GLASS_Z;
    if (nearZ && FX.pvz * ball.vz < 0 && Math.abs(FX.pvz) > 3) glassFlash(ball.x, ball.y, Math.sign(ball.z) * (COURT_Z - .02), true, clamp(Math.abs(FX.pvz) / 14, .45, 1.2));
    if (nearX && FX.pvx * ball.vx < 0 && Math.abs(FX.pvx) > 3) glassFlash(Math.sign(ball.x) * (COURT_X - .02), ball.y, ball.z, false, clamp(Math.abs(FX.pvx) / 14, .45, 1.2));
    FX.pvx = ball.vx; FX.pvy = ball.vy; FX.pvz = ball.vz;
    if (FX.squash > 0) { FX.squash -= dt; const s = Math.max(0, FX.squash / .09); ballMesh.rotation.set(0, 0, 0); ballMesh.scale.set(1 + .28 * s, 1 - .34 * s, 1 + .28 * s); }
    else { const v = Math.hypot(ball.vx, ball.vy, ball.vz), k = clamp((v - 12) / 22, 0, .45);
      if (k > 0) { ballMesh.lookAt(ball.x + ball.vx, ball.y + ball.vy, ball.z + ball.vz); ballMesh.scale.set(1 - k * .25, 1 - k * .25, 1 + k); } else ballMesh.scale.set(1, 1, 1); } }
  for (let i = 0; i < FX.flashes.length; i++) { const f = FX.flashes[i]; if (f.t > 0) { f.t -= dt; f.m.material.uniforms.uT.value = Math.min(1, 1 - f.t / RIPPLE_T); if (f.t <= 0) f.m.visible = false; } }
  // crowd
  if (typeof S !== 'undefined' && S.stats) { const pts = S.stats.ptsWon + S.stats.ptsLost; if (CROWD.lastPts >= 0 && pts > CROWD.lastPts) CROWD.hype = 1.6; CROWD.lastPts = pts; }
  CROWD.hype = Math.max(0, CROWD.hype - dt * .55);
  if (low && (CROWD.frame++ % 4)) return;
  const d = CROWD.dummy, h = Math.min(1, CROWD.hype), cam = camera.position; let cellsChanged = false;
  for (let i = 0; i < CROWD.n; i++) { const s = CROWD.seeds[i], wave = Math.sin(t * s.sp + s.ph), up = s.fan ? h * (.22 + .1 * Math.max(0, wave)) : h * .08;
    const cheer = s.fan && h > .35 ? 1 : 0; if (cheer !== s.up) { s.up = cheer; CROWD.cellAttr.setX(i, s.base + cheer * CROWD.half); cellsChanged = true; }   // arms up while cheering
    d.position.set(s.x, s.y + up + wave * .018, s.z); d.rotation.set(0, Math.atan2(cam.x - s.x, cam.z - s.z), wave * .04 * (1 + h * 3)); d.updateMatrix(); CROWD.fans.setMatrixAt(i, d.matrix); }
  CROWD.fans.instanceMatrix.needsUpdate = true; if (cellsChanged) CROWD.cellAttr.needsUpdate = true;
}
// LED scoreboard above the far glass, roof trusses, ball glow
const SB = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  m.position.set(0, 5.4, -(COURT_Z + 2.4)); scene.add(m);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(5.05, 1.75, .14), new THREE.MeshStandardMaterial({ color: 0x0c111b, roughness: .6, metalness: .5 }));
  frame.position.set(0, 5.4, -(COURT_Z + 2.48)); scene.add(frame);
  for (const sx of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.12, 4.6, .12), frame.material); post.position.set(sx * 2.2, 2.3, -(COURT_Z + 2.5)); scene.add(post); }
  return { c, tex }; })();
function scoreboardDraw(a, b, gP, gC, srvTeam, tie) {
  const g = SB.c.getContext('2d'), w = 512, h = 160; g.fillStyle = '#05080e'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120,160,255,.06)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);   // LED rows
  g.font = 'bold 22px system-ui,sans-serif'; g.fillStyle = '#ffb703'; g.textAlign = 'left'; g.fillText(tie ? 'TIE-BREAK' : 'LOWVELD PADEL', 18, 30);
  g.textAlign = 'right'; g.fillStyle = '#8ecae6'; g.fillText('GAMES  PTS', w - 18, 30);
  const row = (name, games, pts, y, srv) => { g.textAlign = 'left'; g.font = 'bold 38px system-ui,sans-serif'; g.fillStyle = '#f3f6fb'; g.fillText(name, 40, y);
    if (srv) { g.fillStyle = '#d8f23a'; g.beginPath(); g.arc(22, y - 13, 8, 0, 7); g.fill(); }
    g.textAlign = 'right'; g.fillStyle = '#ffd166'; g.fillText(String(games), w - 150, y); g.fillStyle = '#06d6a0'; g.fillText(String(pts), w - 18, y); };
  row('HOME', gP, a, 82, srvTeam === 'P'); row('AWAY', gC, b, 136, srvTeam === 'C'); SB.tex.needsUpdate = true; }
scoreboardDraw(0, 0, 0, 0, 'P', false);
{ const steel = new THREE.MeshStandardMaterial({ color: 0x2a3344, roughness: .7, metalness: .6 });
  for (const z of [-12, -6, 0, 6, 12]) { const b = new THREE.Mesh(new THREE.BoxGeometry(18, .22, .22), steel); b.position.set(0, 9.6, z); scene.add(b);
    const d = new THREE.Mesh(new THREE.BoxGeometry(18, .06, .06), steel); d.position.set(0, 9.1, z); scene.add(d); }
  for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, 26), steel); r.position.set(sx * 8.9, 9.6, 0); scene.add(r); } }
const ballGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xe6ff6a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .35 }));
ballGlow.scale.set(.55, .55, 1); scene.add(ballGlow);
// Static scenery is built from many small boxes and planes (posts, frames, stand steps, roof trusses, court
// lines). Each was its own draw call. Pieces that never move and share a material are merged into one mesh
// per material: about 55 fewer draw calls every frame, the biggest CPU cost of a frame on phones.
(function mergeStatic() {
  const groups = new Map();
  for (const o of scene.children) { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || o.children.length || Array.isArray(o.material) || o.material.transparent) continue;
    const g = o.geometry, a = g.attributes; if (!g.index || !a.position || !a.normal || !a.uv || Object.keys(a).length !== 3) continue;
    const k = o.material.uuid; (groups.get(k) || groups.set(k, []).get(k)).push(o); }
  for (const list of groups.values()) { if (list.length < 3) continue;
    let nv = 0, ni = 0; for (const o of list) { nv += o.geometry.attributes.position.count; ni += o.geometry.index.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(); let ov = 0, oi = 0, cast = false, recv = false;
    for (const o of list) { o.updateMatrixWorld(true); nm.getNormalMatrix(o.matrixWorld); const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); pos.set([v.x, v.y, v.z], (ov + i) * 3);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (ov + i) * 3); uv[(ov + i) * 2] = U.getX(i); uv[(ov + i) * 2 + 1] = U.getY(i); }
      for (let i = 0; i < I.count; i++) idx[oi + i] = I.getX(i) + ov;
      ov += P.count; oi += I.count; cast = cast || o.castShadow; recv = recv || o.receiveShadow; scene.remove(o); o.geometry.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, list[0].material); m.castShadow = cast; m.receiveShadow = recv; m.matrixAutoUpdate = false; m.name = 'static-merged'; scene.add(m); }
})();
