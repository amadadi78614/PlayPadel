'use strict';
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

(()=>{
 const $=id=>document.getElementById(id),stage=$('stage'),status=$('status');let canvas=$('viewer');
 // Software preview uses the exact animated bone world positions and camera
 // projection, rather than pretending to render the textured mesh. No WebGL.
 class PoseRenderer {
   constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');if(!this.ctx)throw Error('Canvas2D unavailable');this.r=1}
   setPixelRatio(r){this.r=r}getPixelRatio(){return this.r}
   setSize(w,h){this.canvas.width=Math.round(w*this.r);this.canvas.height=Math.round(h*this.r)}
   setScissorTest(){} setScissor(){}
   setViewport(x,y,w,h){this.view=[x,y,w,h]}
   render(scene,camera){
     const [x,y,w,h]=this.view,g=this.ctx;g.setTransform(this.r,0,0,this.r,0,0);
     g.save();g.beginPath();g.rect(x,y,w,h);g.clip();const bg=g.createLinearGradient(x,y,x,y+h);bg.addColorStop(0,'#0c326c');bg.addColorStop(1,'#1a55af');g.fillStyle=bg;g.fillRect(x,y,w,h);
     scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const v=new THREE.Vector3();
     const project=p=>{const q=p.clone().project(camera);return {x:x+(q.x+1)*w/2,y:y+(1-q.y)*h/2,z:q.z}};
     const pos=(a,b,c)=>project(new THREE.Vector3(a,b,c));
     const floor=[pos(-3,0,-1.35),pos(3,0,-1.35),pos(3,0,4),pos(-3,0,4)];
     g.beginPath();floor.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fillStyle='#0e56df';g.fill();g.strokeStyle='#b2d9ff';g.lineWidth=1.5;g.stroke();
     const c=pos(0,.01,0),scale=Math.min(w,h)/3.3;g.beginPath();g.ellipse(c.x,c.y,scale*.42,scale*.15,0,0,Math.PI*2);g.fillStyle='#06275c88';g.fill();
     const bones={};scene.traverse(o=>{if(o.isBone&&o.name.startsWith('mixamorig'))bones[o.name.slice(9)]=project(o.getWorldPosition(new THREE.Vector3()))});
     // Lowercase/uppercase naming normalization follows the real-rig loader.
     const B=key=>bones[key];const thin=$('bones').checked;const stroke=(a,b,color,width)=>{if(!a||!b)return;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.stroke()};
     const limbs=[];
     for(const side of ['Left','Right']){
       for(const [a,b,clr,width] of [['UpLeg','Leg','#17213e',.15],['Leg','Foot','#b4c9e6',.115],['Foot','ToeBase','#f7f8ff',.115],['Shoulder','Arm','#3c88ed',.14],['Arm','ForeArm','#b9d2e5',.105],['ForeArm','Hand','#c5def0',.085]]){
         const p=B(side+a),q=B(side+b);if(p&&q)limbs.push({p,q,clr,width,z:(p.z+q.z)/2});
       }
     }
     const torso=[B('LeftArm'),B('RightArm'),B('RightUpLeg'),B('LeftUpLeg')].filter(Boolean);
     const tz=torso.length?torso.reduce((s,p)=>s+p.z,0)/torso.length:0;
     function drawTorso(){if(torso.length!==4)return;g.beginPath();torso.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();const shade=g.createLinearGradient(torso[0].x,torso[0].y,torso[2].x,torso[2].y);shade.addColorStop(0,'#7ec5ff');shade.addColorStop(.5,'#175ed2');shade.addColorStop(1,'#133376');g.fillStyle=shade;g.fill();g.strokeStyle='#8fc6ff';g.lineWidth=thin?1.8:1;g.stroke()}
     limbs.push({z:tz,torso:true});limbs.sort((a,b)=>b.z-a.z);
     for(const l of limbs){if(l.torso){drawTorso();continue}stroke(l.p,l.q,thin?'#c6e3ff':l.clr,thin?2:Math.max(4,scale*l.width));if(thin){g.beginPath();g.arc(l.q.x,l.q.y,3,0,Math.PI*2);g.fillStyle='#fbc56e';g.fill();}}
     const neck=B('Neck'),head=B('Head'),top=B('HeadTop_End');if(neck&&head){stroke(neck,head,'#c5def0',thin?2:scale*.075);let p=top?{x:(head.x+top.x)/2,y:(head.y+top.y)/2}:head;g.beginPath();g.ellipse(p.x,p.y,scale*.075,scale*.10,0,0,Math.PI*2);g.fillStyle='#bdd7ee';g.fill();g.strokeStyle='#dceeff';g.lineWidth=1.4;g.stroke()}
     const rk=scene.getObjectByName('labRacket');if(rk){const handle=project(rk.getWorldPosition(v)),face=project(rk.localToWorld(new THREE.Vector3(0,-.205,0))),tip=project(rk.localToWorld(new THREE.Vector3(0,-.31,0)));stroke(handle,face,'#18233b',scale*.025);g.beginPath();g.ellipse(face.x,face.y,scale*.077,scale*.10,Math.atan2(tip.y-face.y,tip.x-face.x)-Math.PI/2,0,Math.PI*2);g.fillStyle='#eea64a';g.fill();g.strokeStyle='#ffe2a4';g.lineWidth=2;g.stroke()}
     g.restore();
   }
 }
 let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});}catch(e){
   const replacement=document.createElement('canvas');replacement.id='viewer';canvas.replaceWith(replacement);canvas=replacement;
   try{renderer=new PoseRenderer(canvas);$('rendererNote').textContent='Software pose preview — measured joint motion, not the textured character.';}catch(e){status.textContent='3D and software preview are unavailable on this device.';return}
 }
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputEncoding=THREE.sRGBEncoding;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.26;
 renderer.setScissorTest(true);
 const camera=new THREE.PerspectiveCamera(35,1,.1,35),target=new THREE.Vector3(0,1.04,0);
 const loader=new THREE.GLTFLoader(),cache=new Map();
 const asset=p=>{if(!cache.has(p))cache.set(p,new Promise((resolve,reject)=>loader.load(p,resolve,undefined,reject)).catch(e=>{cache.delete(p);throw e}));return cache.get(p)};
 let models=[],generation=0,playing=true,t=0,last=performance.now(),azimuth=0.46,drag=null;
 const label={fore:'Forehand',back:'Two-handed backhand',smash:'Overhead smash',forevolley:'Forehand volley',backvolley:'One-handed backhand volley'};
 const old={fore:'fore',back:'back',smash:'smash',forevolley:'fore',backvolley:'back'};
 function racket(hand){
   const group=new THREE.Group();group.name='labRacket';const handle=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.14,12),new THREE.MeshStandardMaterial({color:0x13192c,roughness:.7}));group.add(handle);
   const face=new THREE.Mesh(new THREE.CylinderGeometry(.118,.118,.019,40),new THREE.MeshStandardMaterial({color:0xfcad4d,roughness:.42,metalness:.15}));face.rotation.x=Math.PI/2;face.scale.set(1,1,1.18);face.position.y=-.205;group.add(face);
   const rim=new THREE.Mesh(new THREE.TorusGeometry(.118,.009,8,40),new THREE.MeshStandardMaterial({color:0x20283a,roughness:.45}));rim.position.y=-.205;rim.scale.y=1.18;group.add(rim);
   const ws=hand.getWorldScale(new THREE.Vector3()).x;group.scale.setScalar(1.15/ws);group.position.set(0,.09/ws,.02/ws);group.rotation.set(Math.PI/2,0,Math.PI/2);hand.add(group);
 }
 function makeScene(base,clip){
   const scene=new THREE.Scene();scene.background=new THREE.Color(0x183e80);scene.fog=new THREE.Fog(0x183e80,5,13);
   scene.add(new THREE.HemisphereLight(0xbadeff,0x6552a6,2.1));
   const key=new THREE.DirectionalLight(0xe2f5ff,2.7);key.position.set(-3,5,4);scene.add(key);const rimLight=new THREE.DirectionalLight(0xffcd83,1.6);rimLight.position.set(4,2,-4);scene.add(rimLight);
   const floor=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshStandardMaterial({color:0x0e56e9,roughness:.9}));floor.rotation.x=-Math.PI/2;scene.add(floor);
   const line=new THREE.Mesh(new THREE.PlaneGeometry(9,.035),new THREE.MeshBasicMaterial({color:0xe2efff}));line.rotation.x=-Math.PI/2;line.position.set(0,.005,-1.35);scene.add(line);
   const player=THREE.SkeletonUtils.clone(base.scene);player.traverse(o=>{if(o.isBone)o.name=o.name.replace(/^mixamorig\d*:?/,'mixamorig');if(o.isMesh){o.frustumCulled=false;if(/^(Tops|Ch23_Suit|Ch22_Shirt)$/.test(o.name))o.material=new THREE.MeshStandardMaterial({color:0x225cc8,roughness:.73});else if(/Pants|Bottoms/.test(o.name))o.material=new THREE.MeshStandardMaterial({color:0x151d38,roughness:.82});else if(/Shoes|Sneakers/.test(o.name))o.material=new THREE.MeshStandardMaterial({color:0xe9f2ff,roughness:.55});}});
   player.updateMatrixWorld(true);
   let lo=Infinity,hi=-Infinity;const v=new THREE.Vector3();player.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.update();const p=o.geometry.attributes.position;for(let k=0;k<p.count;k+=5){v.fromBufferAttribute(p,k);o.boneTransform(k,v);v.applyMatrix4(o.matrixWorld);lo=Math.min(lo,v.y);hi=Math.max(hi,v.y)}}});
   if(!(hi>lo))throw Error('Player bounds');
   blankFaces(player);const scale=1.8/(hi-lo);player.scale.setScalar(scale);player.position.y=-lo*scale;const root=new THREE.Group();root.add(player);scene.add(root);player.updateMatrixWorld(true);
   const hand=player.getObjectByName('mixamorigRightHand');if(hand)racket(hand);
   const shadow=new THREE.Mesh(new THREE.CircleGeometry(.40,36),new THREE.MeshBasicMaterial({color:0x092d86,transparent:true,opacity:.65}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.008;scene.add(shadow);
   const tracks=clip.tracks.filter(t=>/\.quaternion$/.test(t.name));const clean=new THREE.AnimationClip(clip.name,clip.duration,tracks);
   const mixer=new THREE.AnimationMixer(player),action=mixer.clipAction(clean);action.play();action.paused=true;
   const skeleton=new THREE.SkeletonHelper(player);skeleton.material.depthTest=false;skeleton.visible=$('bones').checked;scene.add(skeleton);
   return {scene,root,mixer,action,skeleton,duration:clean.duration};
 }
 async function refresh(){
   const id=++generation;status.textContent='Loading motion…';const kind=$('stroke').value,mode=$('mode').value;
   try{
     const body=await asset('models/'+$('body').value+'.glb');
     const assets=await Promise.all([asset('models/tennis-mocap/a_'+kind+'.glb'),...(mode==='compare'?[asset('models/a_'+old[kind]+'.glb')]:[])]);
     if(id!==generation)return;
     models=(mode==='compare'?[assets[1],assets[0]]:[assets[0]]).map(x=>makeScene(body,x.animations[0]));
     $('labels').innerHTML=mode==='compare'?'<span>Current '+(kind.includes('volley')?'groundstroke':'animation')+'</span><span class="is-capture">Captured '+label[kind]+'</span>':'<span class="is-capture">Captured '+label[kind]+'</span>';
     t=0;status.textContent='';
   }catch(e){console.error(e);if(id===generation)status.textContent='Could not load the 3D assets. Try another player or reload.';}
 }
 function render(now){
   requestAnimationFrame(render);const dt=Math.min((now-last)/1000,.05);last=now;
   if(playing&&models.length)t=(t+dt*Number($('speed').value))%1.8;
   $('timeline').value=Math.round(t*1000);$('time').textContent=t.toFixed(2)+' s';
   const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight),ratio=renderer.getPixelRatio();
   if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio))renderer.setSize(w,h,false);
   if(!models.length)return;
   let width=w/models.length;
   for(let i=0;i<models.length;i++){
     const m=models[i];m.root.scale.x=$('hand').value==='L'?-1:1;m.skeleton.visible=$('bones').checked;
     m.action.time=Math.min(m.duration-.00001,t/1.8*m.duration);m.mixer.update(0);
     camera.aspect=width/h;camera.fov=35;const dist=Math.max(3.65,3.4/Math.max(camera.aspect,.55));camera.position.set(Math.sin(azimuth)*dist,1.54,Math.cos(azimuth)*dist);camera.lookAt(target);camera.updateProjectionMatrix();
     const x=Math.floor(i*width),sw=Math.floor((i+1)*width)-x;renderer.setViewport(x,0,sw,h);renderer.setScissor(x,0,sw,h);renderer.render(m.scene,camera);
   }
 }
 for(const id of ['stroke','body','mode'])$(id).addEventListener('change',refresh);
 $('angle').addEventListener('change',()=>{azimuth={front:.46,side:Math.PI/2,rear:Math.PI+.35}[$('angle').value]});
 $('play').addEventListener('click',()=>{playing=!playing;$('play').textContent=playing?'Pause':'Play'});
 $('timeline').addEventListener('input',e=>{t=Number(e.target.value)/1000;playing=false;$('play').textContent='Play'});
 canvas.addEventListener('pointerdown',e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(drag!==null){azimuth+=(e.clientX-drag)*.008;drag=e.clientX}});canvas.addEventListener('pointerup',()=>{drag=null});canvas.addEventListener('pointercancel',()=>{drag=null});
 refresh();requestAnimationFrame(render);
})();
