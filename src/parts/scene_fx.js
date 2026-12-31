
// ------------------------------------------------------------------ broadcast look: tone mapping, reflections, floodlight glow, glass hardware, court wear, crowd, ball effects
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
const envTex = (() => { try {
  const sky = canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#29406e'); gr.addColorStop(.5, '#0b1426'); gr.addColorStop(1, '#1a3c7a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff7e2'; for (const x of [.12, .38, .62, .88]) g.fillRect(x * w - 8, h * .19, 16, 8); });
  sky.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromEquirectangular(sky).texture; pm.dispose(); return t; } catch (e) { return null; } })();
if (envTex) { for (const m of [glassMat,sideGlassMat]) { Object.assign(m, { envMap: envTex, envMapIntensity: .92, metalness: .38, roughness: .065 }); m.needsUpdate = true; } frameMat.envMap = envTex; frameMat.envMapIntensity = .85; frameMat.needsUpdate = true; }
// glass hardware: top rails and steel clips at the panel joints
{ const rail = new THREE.MeshStandardMaterial({ color: 0x9aa6b8, roughness: .3, metalness: .9, envMap: envTex || null });
  const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), rail); m.position.set(x, y, z); scene.add(m); };
  void box; }   // panel-joint clips removed: with near-invisible glass they looked like black blocks on the court
// floodlight glow + soft light beams through the haze
const glowTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, 'rgba(255,250,230,1)'); r.addColorStop(.18, 'rgba(255,240,200,.55)'); r.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
// Championship venue: finished open-air spectator bowl, built outside the
// legal runoff. Use a small material palette so mergeStatic batches architecture.
const CROWD = { bodies: null, heads: null, n: 0, seeds: [], hype: 0, lastPts: -1, frame: 0 };
if (VENUE === 'arena') {
  // Stadium (owner 27 Dec, after Padel Legends): stands on both sides and behind the far glass, LED boards round the
  // court, floodlight rigs and a bright, full crowd. The painted Lowveld sunset stays as the sky above the stands.
  const rows=16,cols=52,dummy=new THREE.Object3D(), aisle=c=>c%17===8;
  const occupied=[];const rgen=mulberry32(0x4152454e);
  const startX=RUNOFF_X+.62,pitch=.6, rise=.46, first=.5, stepWidth=.62;
  const concrete=new THREE.MeshStandardMaterial({color:srgb(0x3d4a5c),roughness:.92});
  const fascia=new THREE.MeshStandardMaterial({color:srgb(0x101c2e),roughness:.72});
  const rails=new THREE.MeshStandardMaterial({color:srgb(0x8a98aa),metalness:.4,roughness:.48});
  const trim=new THREE.MeshBasicMaterial({color:srgb(0x9fb4c6),toneMapped:false});
  const accent=new THREE.MeshBasicMaterial({color:srgb(0xd8f23a),toneMapped:false});
  const seatMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.72});
  const tierLed=new THREE.MeshBasicMaterial({color:srgb(0x35e0d0),toneMapped:false});
  function box(name,w,h,d,x,y,z,mat){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.name=name;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;
  }
  const topY=first+(rows-1)*rise;
  // side stands
  for(const sx of [-1,1]){
    box('arena-plinth',rows*pitch+.4,.24,27,sx*(startX+(rows-1)*pitch/2),.08,0,fascia);
    for(let r=0;r<rows;r++){
      const x=sx*(startX+r*pitch),y=first+r*rise;
      box('arena-tier',stepWidth,y,26,x,y/2,0,concrete);
      box('arena-nosings',.05,.045,26,x-sx*(stepWidth/2-.025),y+.015,0,trim);
      for(let c=0;c<cols;c++){
        const z=-12.75+c*.5;if(aisle(c)) continue;
        occupied.push({nx:-sx,nz:0,x,y,z,person:rgen()>.05});
      }
      if(r%4===0) box('arena-tier-led',.04,.03,26,x-sx*(stepWidth/2+.01),y-.06,0,tierLed);
    }
    const rear=startX+(rows-.5)*pitch;
    box('arena-back-wall',.22,topY+.85,26,sx*rear,(topY+.85)/2,0,fascia);
    box('arena-back-cap',.32,.1,26,sx*rear,topY+.86,0,rails);
    box('arena-front-fascia',.16,.68,26,sx*(RUNOFF_X+.18),.34,0,fascia);
    box('arena-front-handrail',.09,.07,26,sx*(RUNOFF_X+.18),1.02,0,rails);
    for(let z=-12.6;z<=12.6;z+=1.8)box('arena-railing-post',.055,.4,.055,sx*(RUNOFF_X+.18),.84,z,rails);
    box('arena-near-end-wall',rows*pitch+.45,topY+.25,.2,sx*(startX+(rows-1)*pitch/2),(topY+.25)/2,13,fascia);
    // roof canopy over the stand, carried on columns at the back
    box('arena-roof',rows*pitch+1.4,.16,27.5,sx*(startX+(rows-1)*pitch/2+.3),topY+3.1,0,fascia);
    box('arena-roof-edge',.14,.3,27.5,sx*(startX-.4),topY+3.0,0,rails);
    for(let z=-12.5;z<=12.5;z+=6.25)box('arena-roof-column',.22,topY+3.1,.22,sx*(rear+.1),(topY+3.1)/2,z,fascia);
  }
  // far-end stand behind the far glass: same tiers, running across the court
  const endZ=-15.6, endCols=54, endRows=9, endTop=first+(endRows-1)*rise;
  box('arena-end-concourse',30,.18,3.1,0,.02,-14.1,concrete);
  for(let r=0;r<endRows;r++){
    const z=endZ-.4-r*pitch,y=first+r*rise;
    box('arena-end-tier',27.2,y,stepWidth,0,y/2,z,concrete);
    box('arena-end-nosings',27.2,.045,.05,0,y+.015,z+(stepWidth/2-.025),trim);
    for(let c=0;c<endCols;c++){ if(c%18===9) continue; const x=-13.25+c*.5;
      occupied.push({nx:0,nz:1,x,y,z,person:rgen()>.05}); }
    if(r%4===0) box('arena-end-tier-led',27.2,.03,.04,0,y-.06,z+stepWidth/2+.01,tierLed);
  }
  const endRear=endZ-.4-(endRows-.5)*pitch;
  box('arena-end-back-wall',27.6,endTop+.85,.22,0,(endTop+.85)/2,endRear,fascia);
  box('arena-end-roof',28.4,.16,endRows*pitch+1.4,0,endTop+3.1,endZ-.1-(endRows-1)*pitch/2,fascia);
  box('arena-end-roof-edge',28.4,.3,.14,0,endTop+3.0,endZ+.2,rails);
  for(let x=-13;x<=13;x+=6.5)box('arena-end-roof-column',.22,endTop+3.1,.22,x,(endTop+3.1)/2,endRear-.1,fascia);
  // the stand's front wall carries the tournament banner
  box('arena-end-wall',28,1.25,.30,0,.62,endZ+.15,fascia);
  const banner=canvasTex(2048,256,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#071a2c');gr.addColorStop(.5,'#0d2c48');gr.addColorStop(1,'#071a2c');g.fillStyle=gr;g.fillRect(0,0,w,h);
    g.fillStyle='#d8f23a';g.fillRect(0,0,w,8);g.fillRect(0,h-8,w,8);
    g.textAlign='center';g.textBaseline='middle';g.font='800 120px Arial, sans-serif';
    g.fillStyle='#eaf2fd';g.fillText('PLAY',w*.5-150,h/2+4);g.fillStyle='#d8f23a';g.fillText('PADEL',w*.5+170,h/2+4);
    g.font='700 64px Arial, sans-serif';g.fillStyle='#7fe3ff';if(window.PADEL_PORTAL){g.fillText('WORLD FINALS',w*.16,h/2+4);g.fillText('PADEL TOUR',w*.86,h/2+4);}else{g.fillText('LOWVELD PADEL',w*.16,h/2+4);g.fillText('NOMZ',w*.86,h/2+4);}
  });
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(26,1.1),new THREE.MeshBasicMaterial({map:banner,toneMapped:false}));
  sign.name='arena-championship-brand';sign.position.set(0,.64,endZ+.31);scene.add(sign);
  // LED advertising boards on the front of both side stands, facing the court
  const ledTex=canvasTex(2048,128,(g,w,h)=>{ g.fillStyle='#041322';g.fillRect(0,0,w,h);
    // game portals (CrazyGames etc.) forbid cross-promotion: no Lowveld Padel / Nomz / Oravond names there (owner 30 Dec)
    const words=window.PADEL_PORTAL?[['PLAYPADEL','#d8f23a'],['WORLD FINALS','#7fe3ff'],['PLAYPADEL','#ffffff'],['PADEL TOUR','#ffb35c']]:[['PLAYPADEL','#d8f23a'],['LOWVELD PADEL','#7fe3ff'],['NOMZ','#ffffff'],['ORAVOND','#ffb35c']];
    g.textBaseline='middle';g.font='800 72px Arial, sans-serif';let x=40;
    for(let k=0;k<8;k++){const [t,c]=words[k%4];g.fillStyle=c;g.fillText(t,x,h/2+3);x+=g.measureText(t).width+110;}
    g.fillStyle='rgba(0,0,0,.25)';for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1); });
  const ledMat=new THREE.MeshBasicMaterial({map:ledTex,toneMapped:false});
  for(const sx of [-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(25.6,.62),ledMat);m.name='arena-led-board';
    m.position.set(sx*(RUNOFF_X+.09),.36,0);m.rotation.y=-sx*Math.PI/2;scene.add(m);}
  // two tall masts at the far corners with cables down to the side roofs: the stadium's silhouette against the sunset
  { const mastMat=new THREE.MeshStandardMaterial({color:srgb(0x1b2636),roughness:.5,metalness:.6});
    const rod=(a,b,r)=>{const d=new THREE.Vector3().subVectors(b,a),L=d.length();const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,6),mastMat);
      m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.name='arena-mast';scene.add(m);};
    for(const sx of [-1,1]){const top=new THREE.Vector3(sx*12.5,19,-24);rod(new THREE.Vector3(sx*12.5,0,-24),top,.28);
      for(let k=0;k<5;k++){const z=-12+k*5.5;rod(top,new THREE.Vector3(sx*(startX+(rows-1)*pitch/2),topY+3.2,z),.035);}
      rod(top,new THREE.Vector3(sx*4,first+8*rise+3.2,endZ-2.5),.035); } }
  // floodlight rigs under the roof edges: bright heads with a soft glow (sprites only, no extra real lights)
  const headMat=new THREE.MeshBasicMaterial({color:0xfff6dc,toneMapped:false});
  const glowMat=new THREE.SpriteMaterial({map:glowTex,color:0xfff2d0,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.85});
  const lamp=(x,y,z)=>{box('arena-flood-head',.5,.18,.32,x,y,z,headMat);const s=new THREE.Sprite(glowMat);s.position.set(x,y-.05,z);s.scale.set(2.4,2.4,1);s.name='arena-flood-glow';scene.add(s);};
  for(const sx of [-1,1]) for(let z=-10;z<=10;z+=5) lamp(sx*(startX-.2),topY+2.82,z);
  for(let x=-10;x<=10;x+=5) lamp(x,first+8*rise+2.82,endZ+.05);
  // Molded seat backs and cushions use two instanced draws, no physics/animation.
  const cushions=new THREE.InstancedMesh(new THREE.BoxGeometry(.4,.07,.42),seatMat,occupied.length);
  const backs=new THREE.InstancedMesh(new THREE.BoxGeometry(.09,.36,.42),seatMat,occupied.length);
  const colors=[0x263b56,0x2f4e72,0x172e49,0x455a70];
  occupied.forEach((q,i)=>{
    const color=srgb(colors[(i+Math.floor(i/12))%colors.length]);
    const ry=q.nz?Math.PI/2:0;
    dummy.position.set(q.x,q.y+.29,q.z);dummy.rotation.set(0,ry,0);dummy.updateMatrix();cushions.setMatrixAt(i,dummy.matrix);cushions.setColorAt(i,color);
    dummy.position.set(q.x-q.nx*.19,q.y+.47,q.z-q.nz*.19);dummy.rotation.set(q.nz*-.12,ry,q.nx*.12);dummy.updateMatrix();backs.setMatrixAt(i,dummy.matrix);backs.setColorAt(i,color);
  });
  cushions.name='arena-seat-cushions';backs.name='arena-seat-backs';scene.add(cushions,backs);
  const people=occupied.filter(q=>q.person),n=people.length;
  // Fans are flat painted figures (one textured quad each, turned to face the camera) instead of 3D capsules:
  // 1,000 triangles in one draw call instead of 175,000 in two, and they read as people, not bottles.
  const CW = 64, CH = 96, COLS = 16, shirtsHex = ['#9a7a45', '#8c3a48', '#2f7a74', '#bdb8ac', '#46658f', '#9c5634', '#2a3f62', '#5e4c72', '#3c6f53', '#23293a'];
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
  const geo = new THREE.PlaneGeometry(.47, .7); geo.translate(0, .35, 0);
  const cellAttr = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); cellAttr.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aCell', cellAttr);
  const fm = new THREE.MeshLambertMaterial({ map: atlas, alphaTest: .5 });
  fm.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aCell;\n' + sh.vertexShader.replace('#include <uv_vertex>',
    `#ifdef USE_UV\n vUv = (uv + vec2(mod(aCell, ${COLS}.0), ${ROWS}.0 - 1.0 - floor(aCell / ${COLS}.0))) / vec2(${COLS}.0, ${ROWS}.0);\n#endif`); };
  fm.customProgramCacheKey = () => 'crowd-atlas';
  const fans = new THREE.InstancedMesh(geo, fm, n); fans.frustumCulled = false; fans.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const half = shirtsHex.length * skins.length; let i = 0;
  for(const q of people){
    const x=q.x+q.nx*.05,y=q.y+.27,z=q.z+q.nz*.05,base=((rgen()*shirtsHex.length)|0)*skins.length+((rgen()*skins.length)|0);
    CROWD.seeds.push({x,y,z,ph:rgen()*6.3,sp:2+rgen()*2.5,fan:rgen()<.25,base,up:0,tint:.62+.22*rgen()});
    cellAttr.setX(i,base);fans.setColorAt(i,new THREE.Color().setScalar(CROWD.seeds[i].tint));
    dummy.position.set(x,y,z);dummy.rotation.set(0,Math.atan2(-x,16-z),0);dummy.updateMatrix();fans.setMatrixAt(i,dummy.matrix);i++;
  }
  fans.name='arena-seated-spectators';scene.add(fans);Object.assign(CROWD,{fans,cellAttr,half,n,dummy}); }
// ball: squash on the bounce, stretch at speed, a flash where it hits the glass
const FX = { squash: 0, flashes: [] };
// glass impact: a white ripple that runs out from the contact point and fades in about a quarter of a second
const RIPPLE_T = .28, rippleGeo = new THREE.PlaneGeometry(1.5, 1.5);
const RIPPLE_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const RIPPLE_FS = `uniform float uT; uniform float uK; varying vec2 vUv;
  void main() { float r = length(vUv - .5) * 2.0, t = uT;
    float w1 = (1. - smoothstep(0., .07, abs(r - (.12 + t * .85)))), w2 = (1. - smoothstep(0., .05, abs(r - (.02 + t * .55)))) * .55;   // two expanding rings
    float core = (1. - smoothstep(0., .22, r)) * (1. - t) * .6;                                                          // bright spot at the hit
    float a = (w1 + w2 + core) * pow(1. - t, 1.6) * uK * (1. - smoothstep(.85, 1., r));
    gl_FragColor = vec4(vec3(.92, .97, 1.) * a, a); }`;
for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(rippleGeo, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 1 } }, vertexShader: RIPPLE_VS, fragmentShader: RIPPLE_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  f.material.forceSinglePass = true; f.visible = false; f.renderOrder = 3; scene.add(f); FX.flashes.push({ m: f, t: 0 }); }
function glassFlash(x, y, z, alongZ, strength) { let f = FX.flashes[0]; for (const q of FX.flashes) if (q.t <= 0) { f = q; break; }
  f.t = RIPPLE_T; f.m.visible = true; f.m.position.set(x, y, z); f.m.rotation.set(0, alongZ ? 0 : Math.PI / 2, 0); f.m.material.uniforms.uK.value = strength == null ? 1 : strength; }
// Only the real simulation calls this; predictive bounces must never spawn effects.
function ballImpactEvents(events) {
  for (const e of events) {
    if (e.t === 'floor' && e.imp > 1) FX.squash = .095;
    if (e.t === 'wall' && e.kind === 'glass' && e.imp > 1) {
      const strength = clamp(e.imp / 14, .25, 1.15);
      if (e.axis === 'z') glassFlash(e.x, e.y, Math.sign(e.z) * (COURT_Z - .025), true, strength);
      else if (e.axis === 'x') glassFlash(Math.sign(e.x) * (COURT_X - .025), e.y, e.z, false, strength);
    }
  }
}
function resetBallFX() {
  FX.squash = 0;
  for (const f of FX.flashes) { f.t = 0; f.m.visible = false; }
  ballMesh.scale.setScalar(1); ballMesh.rotation.set(0, 0, 0);
  trailReset();
}
function deformBall(mesh, vx, vy, vz, squash) {
  // Preserve apparent volume. Compress along the impact normal, stretch along velocity.
  if (squash > 0) {
    const y = 1 - .25 * clamp(squash / .095, 0, 1), xz = 1 / Math.sqrt(y);
    mesh.rotation.set(0, 0, 0); mesh.scale.set(xz, y, xz);
  } else {
    const speed = Math.hypot(vx, vy, vz), z = 1 + .23 * clamp((speed - 12) / 22, 0, 1);
    const xy = 1 / Math.sqrt(z);
    if (speed > 1e-6) mesh.lookAt(mesh.position.x + vx, mesh.position.y + vy, mesh.position.z + vz);
    else mesh.rotation.set(0, 0, 0);
    mesh.scale.set(xy, xy, z);
  }
}

// Oravond blimp (owner 28 Dec): drifts slowly across above the far glass (high enough to clear lobs, low enough for upright phones to see it), ORAVOND.COM on both sides. A handful of meshes, no lights.
const BLIMP = (() => {
  const g = new THREE.Group(); g.name = 'oravond-blimp';
  const L = 5.4, R = 1.6;
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshStandardMaterial({ color: srgb(0xeef2f7), roughness: .45, metalness: .05 }));
  body.scale.set(L, R, R); g.add(body);
  const tex = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = '#0b1a33'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8f23a'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10);
    c.textBaseline = 'middle'; c.font = '800 132px Arial, sans-serif'; const a = c.measureText('ORAVOND').width, b = c.measureText('.COM').width, x0 = (w - a - b) / 2;
    c.fillStyle = '#ffffff'; c.fillText('ORAVOND', x0, h / 2 + 6); c.fillStyle = '#d8f23a'; c.fillText('.COM', x0 + a, h / 2 + 6); });
  const bandMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide });
  for (const side of [1, -1]) {   // a banner bent to follow the hull, one per side
    const geo = new THREE.PlaneGeometry(L * 1.22, R * .82, 32, 4), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), r = R * Math.sqrt(Math.max(.05, 1 - (x / L) ** 2)) + .035, th = y / R;
      pos.setXYZ(i, side * x, r * Math.sin(th), side * r * Math.cos(th)); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, bandMat); m.name = 'oravond-blimp-banner'; g.add(m);
  }
  const finMat = new THREE.MeshStandardMaterial({ color: srgb(0x0b1a33), roughness: .6 });
  for (const [ry, rx] of [[0, 0], [0, Math.PI / 2], [0, Math.PI], [0, -Math.PI / 2]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, .07), finMat);
    f.position.set(-L + .85, 0, 0); f.rotation.x = rx; f.translateY(R * .55 + .38); g.add(f); }
  const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.7, .42, .6), finMat); gondola.position.set(.3, -R - .15, 0); g.add(gondola);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4a4a, toneMapped: false })); lamp.position.set(.3, -R - .4, 0); g.add(lamp);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  g.position.set(-70, 6.1, -13.4); scene.add(g);
  return { g, dir: 1, wait: 6, x: -70 };
})();
function blimpTick(dt) {
  const B = BLIMP; if (!B) return;
  if (B.g.parent) B.g.parent.remove(B.g); B.g.visible = false; return;   // owner 31 Dec: blimp removed (looked cheap, flew through the crowd)
  // eslint-disable-next-line no-unreachable
  const t = performance.now() / 1000;
  if (B.wait > 0) { B.wait -= dt; B.g.visible = false; return; }
  B.g.visible = true; B.x += B.dir * 2.4 * dt;
  B.g.position.set(B.x, 6.1 + Math.sin(t * .35) * .2, -13.4); B.g.rotation.set(Math.sin(t * .5) * .03, B.dir > 0 ? 0 : Math.PI, Math.sin(t * .27) * .02);
  if (Math.abs(B.x) > 70) { B.dir = -B.dir; B.x = Math.sign(B.x) * 70; B.wait = 25; }   // off screen, rests, then comes back the other way
}
if (window.PADEL_PORTAL) BLIMP.visible = false;   // owner 30 Dec: no ORAVOND.COM blimp on game portals (cross-promotion rule)
window.__blimp = BLIMP;
function fxTick(dt) {
  blimpTick(dt);
  const low = typeof qLevel !== 'undefined' && qLevel === 'low', t = performance.now() / 1000;
  ballGlow.visible = ballMesh.visible && !low; ballGlow.position.copy(ballMesh.position);
  ballGlow.material.color.setHex(S.superT > 0 ? 0xff7a2f : 0xe6ff6a);
  if (ballMesh.visible) deformBall(ballMesh, ball.vx, ball.vy, ball.vz, FX.squash);
  FX.squash = Math.max(0, FX.squash - dt);
  for (let i = 0; i < FX.flashes.length; i++) { const f = FX.flashes[i]; if (f.t > 0) { f.t -= dt; f.m.material.uniforms.uT.value = Math.min(1, 1 - f.t / RIPPLE_T); if (f.t <= 0) f.m.visible = false; } }
  // crowd
  if (typeof S !== 'undefined' && S.stats) { const pts = S.stats.ptsWon + S.stats.ptsLost; if (CROWD.lastPts >= 0 && pts > CROWD.lastPts) CROWD.hype = 1.6; CROWD.lastPts = pts; }
  CROWD.hype = Math.max(0, CROWD.hype - dt * .55);
  const stride = low ? 4 : (typeof qLevel !== 'undefined' && qLevel === 'medium' ? 2 : 1);
  if (!CROWD.fans || CROWD.frozen || CROWD.frame++ % stride) return;   // frozen: self-adjusting graphics on a struggling device
  const d = CROWD.dummy, h = Math.min(1, CROWD.hype), cam = camera.position; let cellsChanged = false;
  for (let i = 0; i < CROWD.n; i++) { const s = CROWD.seeds[i], wave = Math.sin(t * s.sp + s.ph), up = s.fan ? h * (.22 + .1 * Math.max(0, wave)) : h * .08;
    const cheer = s.fan && h > .35 ? 1 : 0; if (cheer !== s.up) { s.up = cheer; CROWD.cellAttr.setX(i, s.base + cheer * CROWD.half); cellsChanged = true; }   // arms up while cheering
    d.position.set(s.x, s.y + up + wave * .018, s.z); d.rotation.set(0, Math.atan2(cam.x - s.x, cam.z - s.z), wave * .04 * (1 + h * 3)); d.updateMatrix(); CROWD.fans.setMatrixAt(i, d.matrix); }
  CROWD.fans.instanceMatrix.needsUpdate = true; if (cellsChanged) CROWD.cellAttr.needsUpdate = true;
}
// LED scoreboard above the far glass and ball glow
const SB = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  m.position.set(0, 5.4, -(COURT_Z + 2.4)); scene.add(m);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(5.05, 1.75, .14), new THREE.MeshStandardMaterial({ color: 0x0c111b, roughness: .6, metalness: .5 }));
  frame.position.set(0, 5.4, -(COURT_Z + 2.48)); scene.add(frame);
  for (const sx of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.12, 4.6, .12), frame.material); post.position.set(sx * 2.2, 2.3, -(COURT_Z + 2.5)); scene.add(post); }
  if (VENUE === 'rooftop' || VENUE === 'arena') { m.visible = false; frame.visible = false; scene.children.slice(-2).forEach(o => { if (o.geometry && o.geometry.type === 'BoxGeometry' && o.material === frame.material) o.visible = false; }); }   // the HUD scoreboard is enough on the rooftop
  return { c, tex }; })();
function scoreboardDraw(a, b, gP, gC, srvTeam, tie) {
  const g = SB.c.getContext('2d'), w = 512, h = 160; g.fillStyle = '#05080e'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120,160,255,.06)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);   // LED rows
  g.font = 'bold 22px system-ui,sans-serif'; g.fillStyle = '#ffb703'; g.textAlign = 'left'; g.fillText(tie ? 'TIE-BREAK' : (window.PADEL_PORTAL ? 'PLAYPADEL' : 'LOWVELD PADEL'), 18, 30);
  g.textAlign = 'right'; g.fillStyle = '#8ecae6'; g.fillText('GAMES  PTS', w - 18, 30);
  const row = (name, games, pts, y, srv) => { g.textAlign = 'left'; g.font = 'bold 38px system-ui,sans-serif'; g.fillStyle = '#f3f6fb'; g.fillText(name, 40, y);
    if (srv) { g.fillStyle = '#d8f23a'; g.beginPath(); g.arc(22, y - 13, 8, 0, 7); g.fill(); }
    g.textAlign = 'right'; g.fillStyle = '#ffd166'; g.fillText(String(games), w - 150, y); g.fillStyle = '#06d6a0'; g.fillText(String(pts), w - 18, y); };
  row('HOME', gP, a, 82, srvTeam === 'P'); row('AWAY', gC, b, 136, srvTeam === 'C'); SB.tex.needsUpdate = true; }
scoreboardDraw(0, 0, 0, 0, 'P', false);
// Open Lowveld rooftop (default venue): a stone terrace around the court, a glass balustrade with a warm LED strip,
// planters with bush, aloes and palms, and lamp posts. Everything beyond is the painted Lowveld backdrop.
// Repeated pieces are instanced; static pieces are merged below, so this adds only a handful of draw calls.
if (VENUE === 'rooftop') {
  // Warm charcoal limestone pavers with irregular aggregate, staggered joints,
  // and restrained fine texture. Small grout lines rather than a giant tiled grid.
  const deckTex=canvasTex(512,512,(g,w,h)=>{
    const rnd=mulberry32(77);
    // Owner palette (21-22 Dec): deep violet-plum stone with warm-gold joints instead of grey limestone.
    g.fillStyle='#4a3a2e';g.fillRect(0,0,w,h);
    for(let row=0;row<4;row++)for(let col=-1;col<3;col++){
      const x=col*256+(row%2)*128,y=row*128,v=rnd()*10;
      g.fillStyle=`rgb(${40+v},${34+v*.7},${66+v*1.1})`;g.fillRect(x+1.5,y+1.5,253,125);
    }
    for(let i=0;i<55000;i++){g.fillStyle=rnd()<.5?'rgba(20,10,45,.12)':'rgba(190,200,255,.07)';g.fillRect(rnd()*w,rnd()*h,.6+rnd()*1.2,.6+rnd()*1.5);}
  },[7.5,8.5]);deckTex.anisotropy=8;
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(30, 34), new THREE.MeshStandardMaterial({ map: deckTex, roughness: .9 }));
  deck.rotation.x = -Math.PI / 2; deck.position.y = -.06; deck.receiveShadow = true; scene.add(deck);
  apron.visible = false;                                            // outside the walls is terrace, not a dark slab
  // the court sits on a low plinth with a warm LED lip all round, like the reference rooftop court
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(COURT_X * 2 + .8, .05, COURT_Z * 2 + .8), new THREE.MeshStandardMaterial({ color: srgb(0x13204a), roughness: .5 }));
  plinth.position.y = -.036; plinth.receiveShadow = true; scene.add(plinth);
  const lip = new THREE.MeshBasicMaterial({ color: 0xffb35c, toneMapped: false });
  for (const [w, d, x, z] of [[COURT_X * 2 + .8, .04, 0, COURT_Z + .4], [COURT_X * 2 + .8, .04, 0, -COURT_Z - .4], [.04, COURT_Z * 2 + .8, COURT_X + .4, 0], [.04, COURT_Z * 2 + .8, -COURT_X - .4, 0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, .03, d), lip); m.position.set(x, .012, z); scene.add(m); }
  const EX = 13.5, EZ = 15.5;                                       // balustrade line (court is ±5 x ±10, apron ±9 x ±11.5)
  const glassRail = new THREE.MeshStandardMaterial({ color: 0xd8ecff, transparent: true, opacity: .16, roughness: .05, metalness: .1, depthWrite: false, side: THREE.DoubleSide });
  const led = new THREE.MeshBasicMaterial({ color: 0xffc47a, toneMapped: false });
  const edges = [[0, -EZ, EX * 2, 0], [-EX, 0, EZ * 2, Math.PI / 2], [EX, 0, EZ * 2, Math.PI / 2], [0, EZ, EX * 2, 0]];
  for (const [x, z, len, ry] of edges) {
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.05), glassRail); gp.position.set(x, .55, z); gp.rotation.y = ry; scene.add(gp);
    const top = new THREE.Mesh(new THREE.BoxGeometry(len, .05, .07), frameMat); top.position.set(x, 1.1, z); top.rotation.y = ry; scene.add(top);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(len, .035, .05), led); strip.position.set(x, .04, z); strip.rotation.y = ry; scene.add(strip); }
  // planters along the inside of the balustrade (not on the camera side, which stays open)
  const spots = []; const r = mulberry32(2026);
  for (let z = -EZ + 1; z <= EZ - 3; z += 2.2) for (const sx of [-1, 1]) spots.push([sx * (EX - .7), z]);
  for (let x = -EX + 1.2; x <= EX - 1.2; x += 2.4) spots.push([x, -EZ + .7]);
  const pot = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .7, .9), new THREE.MeshStandardMaterial({ color: srgb(0x1f3f8f), roughness: .45 }), spots.length);   // glossy deep cobalt
  const soil=new THREE.InstancedMesh(new THREE.BoxGeometry(.86,.025,.76),new THREE.MeshStandardMaterial({color:srgb(0x382f29),roughness:1}),spots.length);
  const rim=new THREE.InstancedMesh(new THREE.BoxGeometry(1.03,.065,.93),new THREE.MeshStandardMaterial({color:srgb(0xe0a63c),metalness:.55,roughness:.32}),spots.length);   // gold rim
  // agave rosettes and aloe flowers in the planters (leaf instances, one draw call), not round bushes
  // Broad tapered succulent blades, not straight cone spikes. One low-poly instanced mesh;
  // a folded rib and smooth curve catch the warm light without adding animation or draw calls.
  const leafGeo=(()=>{
    const pos=[],uv=[],idx=[],N=5;
    for(let i=0;i<=N;i++){
      const t=i/N, width=.09*Math.sin(Math.PI*t)*(.95-.35*t), y=.70*t, z=.18*t*t;
      pos.push(-width,y,z,0,y,z+.024*Math.sin(Math.PI*t),width,y,z);
      uv.push(0,t,.5,t,1,t);
      if(i<N){const a=i*3;idx.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5);}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return geo;
  })();
  const LEAVES = 14, bush = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ color: srgb(0x52947e), emissive: srgb(0x0d1a14), roughness: .8, side: THREE.DoubleSide }), spots.length * LEAVES);
  const aloeGeo = new THREE.ConeGeometry(.04, .55, 5); aloeGeo.translate(0, .275, 0);
  const aloe = new THREE.InstancedMesh(aloeGeo, new THREE.MeshStandardMaterial({ color: srgb(0xe2551f), emissive: srgb(0x5a1a05), roughness: .6 }), spots.length * 2);
  const d = new THREE.Object3D(); let bi = 0, ai = 0;
  spots.forEach(([x, z], i) => { d.position.set(x, .35, z); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); pot.setMatrixAt(i, d.matrix);
    d.position.y=.715;d.updateMatrix();rim.setMatrixAt(i,d.matrix);d.position.y=.751;d.updateMatrix();soil.setMatrixAt(i,d.matrix);
    for (let k = 0; k < LEAVES; k++) { const yaw = k / LEAVES * Math.PI * 2 + r() * .3, tilt = .35 + (k % 3) * .28 + r() * .15;
      d.position.set(x, .755, z); d.rotation.set(0, 0, 0); d.rotateY(yaw); d.rotateX(tilt); const sc = .75 + r() * .45; d.scale.set(sc, sc, sc); d.updateMatrix(); bush.setMatrixAt(bi++, d.matrix); }
    for (let k = 0; k < 2; k++) { d.position.set(x + (r() - .5) * .3, .9, z + (r() - .5) * .3); d.rotation.set((r() - .5) * .2, 0, (r() - .5) * .2); d.scale.set(1, .9 + r() * .6, 1); d.updateMatrix(); aloe.setMatrixAt(ai++, d.matrix); } });
  for (const m of [pot, rim, soil, bush, aloe]) { m.castShadow = false; m.receiveShadow = true; scene.add(m); }
  // (3D palms removed: their flat fronds read as black bars against the sun; the painting already has palms)
  // (terrace lamp posts removed: the floodlight masts on the court frame replace them)
}
// Open-air championship arena: no overhead steel across the camera-to-court sightlines.
const ballGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xe6ff6a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .16 }));
ballGlow.scale.set(.55, .55, 1); scene.add(ballGlow);
// Static scenery is built from many small boxes and planes (posts, frames, stand steps, court
// lines). Each was its own draw call. Pieces that never move and share a material are merged into one mesh
// per material: about 55 fewer draw calls every frame, the biggest CPU cost of a frame on phones.
scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.material && (o.material === frameMat || o.material.metalness >= .55)) o.castShadow = false; });   // thin steel: no jagged stripe shadows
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
