// Original PlayPadel animation authoring. No third-party mocap samples/trajectories.
// Units: body-frame metres, +z toward the net, -x dominant (right) side, +y up.
// Racket positions are blade CENTRES, shaft points grip -> blade; face normal faces net.
// This module only creates presentation clips. It cannot select a gameplay shot, move a
// simulation root, change a contact envelope, or affect scoring/ball velocity.
const AUTHORED_STROKES = (() => { try { return new URLSearchParams(location.search).get('strokes') !== 'off'; } catch (_) { return true; } })();
const PAD_READY = [[-.08,1.21,.55],[.25,.94,-.12],.08,0,.78,[.24,1.04,.28]];
// centre, shaft, face openness (positive=up), shoulder yaw (radians), guide weight,
// free hand target. Each stroke has independent prep/contact/follow poses.
const PAD_STROKES = {
  fore:       {hit:.52,end:1.00,base:'fore',type:'fore',poses:[
    [[-.73,1.13,-.09],[-.78,.44,-.44],.03,.55,0,[.29,1.25,.31]],
    [[-.66,1.22,.75],[-.70,.44,.56],.02,.12,0,[.29,1.14,.35]],
    [[.38,1.48,.52],[.68,.60,.42],.05,-.34,0,[.20,1.11,.24]]]},
  back:       {hit:.52,end:1.00,base:'back',type:'back',poses:[
    [[.62,1.14,-.12],[.80,.50,-.30],.01,-.64,1,[.20,1.13,.13]],
    [[.60,1.16,.45],[.68,.54,.49],.04,-.23,.9,[.20,1.16,.34]],
    [[-.28,1.48,.55],[-.53,.71,.46],.00,.34,.8,[.05,1.24,.36]]]},
  smash:      {hit:.55,end:1.03,base:'smash',type:'over',poses:[
    [[-.37,1.91,-.30],[-.34,.86,-.39],-.16,.51,0,[.27,1.77,.36]],
    [[-.36,1.96,.34],[-.17,.94,.29],-.23,.12,0,[.29,1.17,.20]],
    [[.27,1.04,.63],[.53,-.60,.59],-.13,-.42,0,[.24,1.00,.12]]]},
  back_slice: {hit:.46,end:.91,base:'back',type:'back',poses:[
    [[.46,1.48,.02],[.66,.69,-.30],.25,-.59,1,[.21,1.20,.24]],
    [[.56,1.17,.48],[.67,.43,.60],.30,-.23,0,[.40,1.20,-.13]],
    [[-.07,1.03,.72],[-.17,.26,.95],.25,.08,0,[.52,1.09,-.19]]]},
  serve:      {hit:.53,end:.98,base:'fore',type:'fore',poses:[
    [[-.55,.84,-.12],[-.50,-.78,-.38],.12,.38,0,[.15,.95,.40]],
    [[-.47,.82,.52],[-.32,-.70,.64],.16,.09,0,[.26,.98,.15]],
    [[.08,1.36,.60],[.16,.81,.56],.12,-.20,0,[.23,1.12,.15]]]},
  fore_volley:{hit:.32,end:.66,base:'fore',type:'fore',poses:[
    [[-.48,1.37,.27],[-.53,.84,-.07],.15,.24,.10,[.24,1.17,.33]],
    [[-.67,1.23,.70],[-.90,.43,.08],.18,.12,0,[.24,1.15,.24]],
    [[-.29,1.20,.71],[-.26,.73,.63],.18,-.08,0,[.22,1.07,.20]]]},
  back_volley:{hit:.34,end:.69,base:'back',type:'back',poses:[
    [[.36,1.45,.25],[.47,.86,-.18],.21,-.42,1,[.20,1.18,.28]],
    [[.58,1.20,.43],[.87,.46,.16],.23,0,0,[.42,1.13,-.14]],
    [[.28,1.22,.67],[.38,.91,.13],.19,-.10,0,[.46,1.11,-.20]]]},
  bandeja:    {hit:.51,end:.96,base:'smash',type:'over',poses:[
    [[-.72,1.77,-.06],[-.85,.42,-.32],.42,.48,0,[.31,1.68,.36]],
    [[-.67,1.70,.48],[-.80,.37,.48],.43,.19,0,[.29,1.32,.20]],
    [[.15,1.20,.58],[.75,.12,.64],.33,-.30,0,[.24,1.08,.17]]]},
  vibora:     {hit:.49,end:.91,base:'smash',type:'over',poses:[
    [[-.32,1.86,-.28],[.17,.78,-.60],.11,.60,0,[.31,1.70,.37]],
    [[-.65,1.80,.44],[-.89,.28,.37],.15,.20,0,[.28,1.30,.14]],
    [[.27,1.30,.54],[.80,.10,.58],.13,-.40,0,[.24,1.04,.15]]]},
  rulo:       {hit:.52,end:.94,base:'smash',type:'over',poses:[
    [[-.21,1.87,-.13],[.48,.82,-.30],-.03,.29,0,[.33,1.70,.26]],
    [[.24,2.03,.43],[.38,.88,.28],-.08,-.08,0,[.28,1.29,.19]],
    [[.34,1.59,.56],[.73,.45,.51],-.06,-.24,0,[.24,1.10,.16]]]}
};
const PAD_NAMES = Object.keys(PAD_STROKES).map(k=>'pad_'+k);
const PAD_STRIKE = Object.fromEntries(Object.entries(PAD_STROKES).map(([k,s])=>['pad_'+k,s.hit]));
function padSwingKind(type, shotKind, isVolley) {
  if (shotKind === 'serve') return 'pad_serve';
  if (shotKind === 'bandeja' || shotKind === 'vibora' || shotKind === 'rulo') return 'pad_'+shotKind;
  if (shotKind === 'smash' || type === 'over') return 'pad_smash';
  if (isVolley) return type === 'back' ? 'pad_back_volley' : 'pad_fore_volley';
  if (type === 'back' && /^(slice|back_slice|drop|chiquita)$/.test(shotKind || '')) return 'pad_back_slice';
  return type === 'back' ? 'pad_back' : 'pad_fore';
}
function padMixValue(a,b,u) {
  if (Array.isArray(a)) return a.map((x,i)=>padMixValue(x,b[i],u));
  return a+(b-a)*u;
}
function padPose(s,t) {
  const follow = Math.min(s.end-.13,s.hit+(s.end-s.hit)*.52);
  const keys=[0,s.hit*.64,s.hit,follow,s.end], vals=[PAD_READY,...s.poses,PAD_READY];
  let i=0;while(i<keys.length-2 && t>keys[i+1])i++;
  let u=clamp((t-keys[i])/(keys[i+1]-keys[i]),0,1);
  // Contact lies inside an accelerating/decelerating path, not at a frozen key.
  if(i===0 || i===3)u=u*u*(3-2*u);
  return padMixValue(vals[i],vals[i+1],u);
}
function buildPadStrokeBank(g,m,racket) {
  if (!racket.parent || !racket.parent.isBone || !REAL.clips.idle) return null;
  const bones={};m.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig/,'')]=o;});
  for(const n of ['Spine','Spine1','Spine2','RightArm','RightForeArm','RightHand','LeftArm','LeftForeArm','LeftHand'])if(!bones[n])return null;
  const all=Object.values(bones),saved=all.map(b=>b.quaternion.clone()),mirror=g.scale.x;
  const V=a=>new THREE.Vector3(...a),q=new THREE.Quaternion(),I=new THREE.Quaternion(),
    tmp={a:new THREE.Vector3(),b:new THREE.Vector3(),q:new THREE.Quaternion()};
  const Y=new THREE.Vector3(0,1,0);
  const sample=(clip)=>clip.tracks.filter(t=>/\.quaternion$/.test(t.name)).map(t=>{
    const n=t.name.replace(/^mixamorig/,'').replace(/\.quaternion$/,'');
    return {b:bones[n],n,i:t.createInterpolant(new Float32Array(4))};
  }).filter(x=>x.b);
  const idle=sample(REAL.clips.idle),legPattern=/^(Hips|(?:Left|Right)(?:UpLeg|Leg|Foot|ToeBase))/;
  const setWorldRot=(b,w)=>{b.parent.getWorldQuaternion(q);b.quaternion.copy(q.invert().multiply(w)).normalize();b.updateMatrixWorld(true);};
  const pos=b=>b.getWorldPosition(new THREE.Vector3());
  const solve=(side,goal,pole)=>{
    const a=bones[side+'Arm'],e=bones[side+'ForeArm'],h=bones[side+'Hand'],A=pos(a),E=pos(e),H=pos(h);
    const L1=A.distanceTo(E),L2=E.distanceTo(H),d=goal.clone().sub(A);
    const len=clamp(d.length(),Math.abs(L1-L2)+.012,(L1+L2)*.985);if(d.lengthSq()<1e-8)return;
    d.normalize();const B=A.clone().addScaledVector(d,len);
    const bend=pole.clone().sub(A);bend.addScaledVector(d,-bend.dot(d));
    if(bend.lengthSq()<1e-7)bend.set(0,-1,0).addScaledVector(d,d.y);bend.normalize();
    const along=(L1*L1-L2*L2+len*len)/(2*len),K=A.clone().addScaledVector(d,along).addScaledVector(bend,Math.sqrt(Math.max(0,L1*L1-along*along)));
    rotateJointTo(tmp,a,e,K);rotateJointTo(tmp,e,h,B);
  };
  const tracks={},arcs={},oldq=racket.quaternion.clone().invert();
  // Bake once per character body, unmirrored. Every action later shares this
  // compact quaternion-only bank; no per-render-frame IK authoring or allocations.
  try {
    g.scale.x=1;g.updateMatrixWorld(true);
    const rscale=racket.getWorldScale(new THREE.Vector3()).x, hscale=bones.RightHand.getWorldScale(new THREE.Vector3()).x;
    const origin=g.position.clone();
    const authoredBones=all.filter(b=>!/(Thumb|Index|Middle|Ring|Pinky|End$)/.test(b.name));
    for(const [name,s] of Object.entries(PAD_STROKES)){
      const old=REAL.clips[s.base],lower=old?sample(old).filter(x=>legPattern.test(x.n)):[],strike=REAL_STRIKE[s.base]||.5;
      const shoulderBase=name==='back_volley'&&old?sample(old).filter(x=>/^(Hips|Spine\d*|(?:Right|Left)Shoulder)$/.test(x.n)):[];
      const times=Array.from(new Set([...Array.from({length:Math.ceil(s.end*30)+1},(_,j)=>Math.min(j/30,s.end)),...[-.06,-.04,-.02,0,.02,.04,.06].map(d=>s.hit+d),s.end])).sort((a,b)=>a-b);
      const data=Object.fromEntries(authoredBones.map(b=>[b.name,[]])),k='pad_'+name;arcs[k]=[];
      for(const t of times){
        all.forEach((b,i)=>b.quaternion.copy(saved[i]));
        for(const a of idle)a.b.quaternion.fromArray(a.i.evaluate(0)).normalize();
        // Existing authorized lower-body action contributes a modest planted step;
        // the new torso, arm, racket and follow-through are independently authored.
        let w=Math.sin(Math.PI*t/s.end)*(/volley/.test(name)?.20:.48);
        let bt=clamp(strike+(t-s.hit),0,old?old.duration:0);
        for(const a of lower)a.b.quaternion.slerp(I.fromArray(a.i.evaluate(bt)).normalize(),w);
        for(const a of shoulderBase)a.b.quaternion.slerp(I.fromArray(a.i.evaluate(strike)).normalize(),Math.sin(Math.PI*t/s.end)*.95);
        g.updateMatrixWorld(true);
        const [centerA,shaftA,open,yaw,guide,freeA]=padPose(s,t);
        for(const n of ['Spine','Spine1','Spine2']){
          const b=bones[n],r=b.getWorldQuaternion(new THREE.Quaternion());r.premultiply(new THREE.Quaternion().setFromAxisAngle(Y,yaw/3));setWorldRot(b,r);
        }
        const shaft=V(shaftA).normalize(),face=V([0,open,1]);face.addScaledVector(shaft,-face.dot(shaft)).normalize();
        const y=shaft.clone().negate(),x=y.clone().cross(face).normalize(),z=x.clone().cross(y).normalize();
        const rq=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z)),hq=rq.clone().multiply(oldq);
        const center=V(centerA).add(origin),grip=center.clone().addScaledVector(shaft,-.287*rscale);
        const hgoal=grip.clone().sub(racket.position.clone().multiplyScalar(hscale).applyQuaternion(hq));
        const shoulder=pos(bones.RightArm),pole=shoulder.clone().add(V([-.32,-.32,.15]));
        if(s.type==='over')pole.copy(shoulder).add(V([-.35,.16,-.10]));
        solve('Right',hgoal,pole);setWorldRot(bones.RightHand,hq);
        g.updateMatrixWorld(true);
        const actualGrip=racket.getWorldPosition(new THREE.Vector3()),leftGuide=actualGrip.clone().addScaledVector(shaft,.13);
        const lgoal=V(freeA).add(origin).lerp(leftGuide,guide),lpole=pos(bones.LeftArm).add(V([.32,-.31,.02]));
        solve('Left',lgoal,lpole);
        g.updateMatrixWorld(true);
        for(const b of authoredBones){
          const arr=data[b.name],v=b.quaternion.toArray();
          if(arr.length && arr[arr.length-4]*v[0]+arr[arr.length-3]*v[1]+arr[arr.length-2]*v[2]+arr[arr.length-1]*v[3]<0)for(let i=0;i<4;i++)v[i]*=-1;
          arr.push(...v);
        }
        const d=t-s.hit;
        if(Math.abs(d)<=.061){
          const a=racket.localToWorld(new THREE.Vector3(0,-.287,0)).sub(origin),h=pos(bones.RightHand).sub(origin),sh=pos(bones.RightArm).sub(origin);
          const reach=(pos(bones.RightArm).distanceTo(pos(bones.RightForeArm))+pos(bones.RightForeArm).distanceTo(pos(bones.RightHand)))*.985;
          arcs[k].push([d,...a.toArray(),...h.toArray(),...sh.toArray(),reach]);
        }
      }
      const c=new THREE.AnimationClip(k,s.end,authoredBones.map(b=>new THREE.QuaternionKeyframeTrack(b.name+'.quaternion',times,data[b.name])));
      if(!c.validate())throw new Error('Invalid authored clip '+k);
      tracks[k]=c.optimize();
    }
    return {tracks,arcs};
  } finally { all.forEach((b,i)=>b.quaternion.copy(saved[i]));g.scale.x=mirror;g.updateMatrixWorld(true); }
}
// Determine an animation from existing gameplay facts. The branch intentionally
// does not add new gameplay actions; rulo / explicit slice await Claude's shot event.
function choosePadVisual(J,p,type,hit) {
  const legacy=type==='over'?'smash':type==='back'?'back':'fore';
  if(!AUTHORED_STROKES || !J.padBank) return legacy;
  if(hit && (typeof hit.shotKind !== 'string' || hit.shotKind === 'contrapared')) return legacy; // older callers/tests
  const volley=hit?hit.isVolley:(S.rally && !S.rally.bounces && !S.rally.serveState);
  let shot=hit?.shotKind;
  if(!hit && type==='over')shot=Math.abs(p.z)>5.8?'bandeja':'smash';
  const k=padSwingKind(type,shot,volley);return J.act[k]?k:legacy;
}
function padVisualFit(J,p,contact,kind) {
  const arr=J.padBank?.arcs[kind];if(!arr || !arr.length)return null;
  const type=contact.type;
  // contactFit is pure with respect to the simulation; use the recorded impact
  // position and facing rather than the post-impact live position.
  const proxy={...p,x:contact.px,z:contact.pz,yaw:contact.yaw};
  const f=contactFit(proxy,contact.x,contact.y,contact.z,{res:9,r:9}, {[type]:arr},type);
  return Number.isFinite(f.res)?f:null;
}

// Isolated owner-review mode: reuses the same live game rig and baked clips.
// No scoring, network, training progression or gameplay is run in this mode.
const PAD_STROKE_LAB = (()=>{try{return new URLSearchParams(location.search).get('strokeLab')==='1';}catch(_){return false;}})();
async function startPadStrokeLab(){
  const panel=document.createElement('section');panel.id='padStrokeLab';
  panel.style.cssText='position:fixed;inset:0;z-index:999999;background:#091a37;color:#f2f7ff;display:flex;flex-direction:column;font:15px system-ui;overflow:auto;padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));box-sizing:border-box';
  panel.innerHTML=`<style>#padStrokeLab *{box-sizing:border-box}#padStrokeLab select,#padStrokeLab button,#padStrokeLab a{border:1px solid #4067a1;border-radius:8px;background:#152f5b;color:#fff;padding:9px 12px;font:inherit}#padStrokeLab label{display:grid;gap:4px;color:#c2d6f5;font-size:12px}#padStrokeLab .controls{display:flex;gap:8px;flex-wrap:wrap;align-items:end}#padStrokeLab .controls select{max-width:100%}#padStrokeLab canvas{display:block;width:100%!important;height:100%!important}#padStrokeLab input{accent-color:#f6c368;width:100%}#padStrokeLab .head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}#padStrokeLab .head strong{font-size:22px}#padStrokeLab .head a{text-decoration:none;white-space:nowrap}#padStrokeLab .foot{display:flex;gap:10px;align-items:center;margin-top:10px}#padStrokeLab .canvasbox{flex:1;min-height:300px;margin-top:10px;background:#173e7c;position:relative;border-radius:12px;overflow:hidden}@media(max-width:520px){#padStrokeLab .controls label{flex:1 1 40%}#padStrokeLab .head strong{font-size:18px}}</style>
  <div class="head"><strong>PlayPadel · Stroke Lab</strong><a href="index.html?strokes=on">Play match</a></div>
  <div class="controls">
  <label>Stroke<select id="labStroke">${[['fore','Forehand'],['back','Two-handed backhand'],['smash','Smash'],['back_slice','Backhand slice'],['serve','Padel serve'],['fore_volley','Forehand volley'],['back_volley','Backhand volley'],['bandeja','Bandeja'],['vibora','Víbora'],['rulo','Rulo']].map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')}</select></label>
  <label>Character<select id="labBody"><option value="remy">Remy</option><option value="josh">Josh</option><option value="sophie">Sophie</option></select></label>
  <label>Hand<select id="labHand"><option value="R">Right</option><option value="L">Left</option></select></label>
  <label>View<select id="labAngle"><option value="front">Front</option><option value="side">Side</option><option value="three">Three-quarter</option></select></label>
  <label>Speed<select id="labSpeed"><option value=".25">¼ speed</option><option value=".5">½ speed</option><option value="1">Real speed</option></select></label>
  <button id="labPlay">Pause</button>
  </div><div class="canvasbox" id="labCanvas"><span id="labStatus" style="position:absolute;left:14px;top:12px;color:#f6c368;z-index:1">Loading game character…</span></div>
  <div class="foot"><label style="flex:1">Timeline<input id="labTime" type="range" min="0" max="1000" value="0"/></label><output id="labPhase" style="min-width:112px;text-align:right">Ready</output></div>
  <small style="color:#acc3e9;margin:6px 0 0">Original authored motion · gold ball is the illustrative contact target · not a recorded match</small>`;
  document.body.appendChild(panel);
  const $lab=id=>panel.querySelector('#'+id),host=$lab('labCanvas'),status=$lab('labStatus');
  try {
    settings.players='real';
    if(!await loadRealPlayers())throw Error('Player assets unavailable');
    const sc=new THREE.Scene();sc.background=new THREE.Color(0x173f83);
    sc.add(new THREE.HemisphereLight(0xe5f3ff,0x6050a0,2.1));
    const key=new THREE.DirectionalLight(0xffefdb,1.8);key.position.set(4,7,5);sc.add(key);
    const rim=new THREE.DirectionalLight(0xb6dcff,1.1);rim.position.set(-3,4,-4);sc.add(rim);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshStandardMaterial({color:0x0b56f8,roughness:.86}));floor.rotation.x=-Math.PI/2;floor.position.y=-.008;sc.add(floor);
    const line=new THREE.Mesh(new THREE.PlaneGeometry(.035,5),new THREE.MeshBasicMaterial({color:0xf0f5ff}));line.rotation.x=-Math.PI/2;line.position.set(-1.7,.001,0);sc.add(line);
    const targetBall=new THREE.Mesh(new THREE.SphereGeometry(.034,16,12),new THREE.MeshStandardMaterial({color:0xe5ef58,emissive:0x8a7f20,emissiveIntensity:.25}));sc.add(targetBall);
    const cam=new THREE.PerspectiveCamera(34,1,.1,60);
    renderer.domElement.style.position='static';renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';host.appendChild(renderer.domElement);
    let model=null,action=null,kind='fore',t=0,playing=true,prev=performance.now(),w=0,h=0;
    function reset(){
      if(model){sc.remove(model.g);disposeModel(model);}
      kind=$lab('labStroke').value;
      model=makeRealPlayer({body:$lab('labBody').value,shirt:'#1d70e5',shorts:'#142342',racket:'#dcad56',hand:$lab('labHand').value,cap:false},1,null,0);
      sc.add(model.g);
      for(const a of Object.values(model.J.act))a.stop();
      action=model.J.act['pad_'+kind];if(!action)throw Error('Missing clip '+kind);
      action.reset().play().setEffectiveWeight(1);action.paused=true;t=0;
      const a=model.J.padBank.arcs['pad_'+kind].find(x=>Math.abs(x[0])<.0001);
      targetBall.position.set(a[1]*($lab('labHand').value==='L'?-1:1),a[2],a[3]);
      status.textContent='';panel.dataset.ready='true';
    }
    for(const id of ['labStroke','labBody','labHand'])$lab(id).addEventListener('change',reset);
    $lab('labPlay').onclick=()=>{playing=!playing;$lab('labPlay').textContent=playing?'Pause':'Play';};
    $lab('labTime').oninput=()=>{t=+$lab('labTime').value/1000*action.getClip().duration;playing=false;$lab('labPlay').textContent='Play';};
    reset();
    function render(now){
      requestAnimationFrame(render);
      const dur=action.getClip().duration,hit=PAD_STROKES[kind].hit,dt=Math.min(.04,(now-prev)/1000);prev=now;
      if(playing)t=(t+dt*Number($lab('labSpeed').value))%(dur+.28);
      action.time=Math.min(dur-.00001,t);model.J.mixer.update(0);model.g.updateMatrixWorld(true);
      targetBall.visible=Math.abs(t-hit)<.034;
      $lab('labTime').value=Math.round(Math.min(1,t/dur)*1000);$lab('labPhase').textContent=t<hit*.35?'Ready':t<hit-.045?'Preparation':t<hit+.045?'Contact':t<hit+.23?'Follow-through':'Recovery';
      const W=host.clientWidth,H=host.clientHeight;
      if(W!==w||H!==h){w=W;h=H;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.setSize(Math.max(1,w),Math.max(1,h),false);cam.aspect=w/Math.max(1,h);cam.updateProjectionMatrix();}
      const theta={front:0,side:Math.PI/2,three:.52}[$lab('labAngle').value],dist=Math.max(3.4,3.25/Math.max(.65,cam.aspect));
      cam.position.set(Math.sin(theta)*dist,1.37,Math.cos(theta)*dist);cam.lookAt(0,1.1,.17);
      renderer.render(sc,cam);
    }
    requestAnimationFrame(render);
  } catch(e){status.textContent='Stroke lab could not load: '+e.message;panel.dataset.error=String(e.message);console.error(e);}
}
