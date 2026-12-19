// Original synthetic padel-specific motion variants, baked onto existing Mixamo rig.
// These are procedural prototypes, NOT captured sports motions. Source GLB stays intact.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load,read,THREE}=require('../tests/headless-candidate.cjs'),{rigs}=require('../tests/candidate-rig.cjs');
const root=path.join(__dirname,'../web/models'),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),smooth=t=>t*t*(3-2*t);
function aim(bone,child,target){
 const a=bone.parent.worldToLocal(target.clone()).sub(bone.position).normalize();
 const b=child.position.clone().applyQuaternion(bone.quaternion).normalize();
 bone.quaternion.premultiply(Q().setFromUnitVectors(b,a)).normalize();bone.updateMatrixWorld(true);
}
function ik(h,k,f,to,pole,orientation){
 const H=h.getWorldPosition(V()),K=k.getWorldPosition(V()),F=f.getWorldPosition(V()),u=H.distanceTo(K),l=K.distanceTo(F),d0=to.clone().sub(H);
 const d=clamp(d0.length(),Math.abs(u-l)+.002,u+l-.003),dir=d0.normalize(),goal=H.clone().addScaledVector(dir,d);
 pole.addScaledVector(dir,-pole.dot(dir));if(pole.lengthSq()<1e-6)pole.set(0,0,1).addScaledVector(dir,-dir.z);pole.normalize();
 const along=(u*u-l*l+d*d)/(2*d),kn=H.clone().addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)));
 aim(h,k,kn);aim(k,f,goal);
 f.quaternion.copy(f.parent.getWorldQuaternion(Q()).invert().multiply(orientation)).normalize();f.updateMatrixWorld(true);
 return goal.distanceTo(to);
}
function template(){
 const src=fs.readFileSync(path.join(root,'a_jog_cmu.glb')),out=Buffer.from(src),len=src.readUInt32LE(12),doc=JSON.parse(src.toString('utf8',20,20+len)),base=28+len;
 const cs=new Map();
 for(const ch of doc.animations[0].channels){
  const sam=doc.animations[0].samplers[ch.sampler],a=doc.accessors[sam.output],b=doc.bufferViews[a.bufferView],t=doc.accessors[sam.input],v=doc.bufferViews[t.bufferView];
  const name=doc.nodes[ch.target.node].name.replace(':',''),off=base+(b.byteOffset||0)+(a.byteOffset||0),time=base+(v.byteOffset||0)+(t.byteOffset||0);
  cs.set(name+'.'+ch.target.path,{off,time,count:a.count,prev:null});
 }
 return {out,cs,doc,base};
}
function writeFrame(T,bones,i){
 for(const [name,c] of T.cs){if(!name.endsWith('.rotation'))continue;const b=bones[name.slice(0,-9)];if(!b)continue;let q=b.quaternion.clone().normalize();if(c.prev&&q.dot(c.prev)<0){q.x*=-1;q.y*=-1;q.z*=-1;q.w*=-1;}c.prev=q;
  q.toArray().forEach((x,k)=>T.out.writeFloatLE(x,c.off+16*i+4*k));
 }
}
function finish(T,name,duration){
 const c=T.cs.get('mixamorigLeftUpLeg.rotation');for(let i=0;i<c.count;i++)T.out.writeFloatLE(duration*i/(c.count-1),c.time+i*4);
 // Update glTF accessor bounds to match the loop/clip duration. JSON is rebuilt
 // with proper alignment rather than patching string lengths inside the GLB.
 const a=T.doc.accessors[T.doc.animations[0].samplers[0].input];a.min=[0];a.max=[duration];
 T.doc.asset.generator='PlayPadel procedural court motion (original; derived from owned rig and existing ready pose)';
 T.doc.animations[0].name=name;
 const bytes=Buffer.from(JSON.stringify(T.doc)),pad=Buffer.concat([bytes,Buffer.alloc((4-bytes.length%4)%4,32)]),bin=T.out.subarray(T.base),h=Buffer.alloc(28);
 h.writeUInt32LE(0x46546c67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+pad.length+bin.length,8);h.writeUInt32LE(pad.length,12);h.writeUInt32LE(0x4e4f534a,16);h.writeUInt32LE(bin.length,20);h.writeUInt32LE(0x004e4942,24);
 fs.writeFileSync(path.join(root,'a_'+name+'.glb'),Buffer.concat([h.subarray(0,20),pad,h.subarray(20),bin]));
}
async function main(){
 const c=load(read('web/index.html'));await rigs(c);const rig=c.__qa.makeRealPlayer({body:'remy',shirt:'#eee',racket:'#222',hand:'R'},1,null,0),J=rig.J, bones={};
 rig.g.traverse(o=>{if(o.isBone)bones[o.name]=o});Object.values(J.act).forEach(a=>a.stop());
 const idle=J.act.idle;idle.reset().play();idle.paused=true;idle.time=0;J.mixer.update(0);rig.g.updateMatrixWorld(true);
 const rest=new Map(Object.values(bones).map(b=>[b,b.quaternion.clone()]));
 function reset(){for(const [b,q] of rest)b.quaternion.copy(q);rig.g.updateMatrixWorld(true);}
 const baseline=J.motion.legs.map(L=>({x:L.foot.getWorldPosition(V()).x,z:L.foot.getWorldPosition(V()).z,ori:L.foot.getWorldQuaternion(Q())}));
 const frameCount=template().cs.get('mixamorigLeftUpLeg.rotation').count;
 // Direction-labelled lower-body patterns. Each planted foot travels opposite
 // the character at constant speed while the other swings and clears the court.
 // Cycle speed calibrated during runtime by actual local motion.
 for(const [name,axis,sign,duration,speed] of [['shuffle_pos','x',1,.60,1.35],['shuffle_neg','x',-1,.60,1.35],['backpedal','z',-1,.62,1.25]]){
  const T=template();let maxClamp=0;
  for(let i=0;i<frameCount;i++){
   reset();const phase=i/(frameCount-1);
   for(let j=0;j<2;j++){
    const L=J.motion.legs[j],b=baseline[j],u=(phase+(j===0?0:.5)+(sign<0&&axis==='x'?.5:0))%1,stance=.60;
    const travel=speed*duration*stance,off=u<stance?travel*(.5-u/stance):travel*(-.5+smooth((u-stance)/(1-stance)));
    const lift=u<stance?0:.10*Math.sin(Math.PI*(u-stance)/(1-stance));
    let goal=V(b.x,.19+lift,b.z);goal[axis]+=off*sign;
    if(axis==='x')goal.x=Math.sign(b.x)*Math.max(.09,Math.abs(goal.x));
    maxClamp=Math.max(maxClamp,ik(L.hip,L.knee,L.foot,goal,V(Math.sign(b.x)*.12,0,1),b.ori));
   }
   writeFrame(T,bones,i);
  }
  finish(T,name,duration);console.log(name,'max reach adjustment',maxClamp.toFixed(4));
 }
 // Racket centre path for an original low underhand service. The point at t=.4
 // lies near the simulated legal strike location (right-hand player).
 const T=template(),M=J.contactRig,rk=J.racket;assert(M);
 const keys=[{u:0,c:V(-.42,.86,-.05),y:V(.10,.95,-.10)},{u:.25,c:V(-.50,.61,-.20),y:V(.18,.81,.55)},{u:.40,c:V(-.38,.75,.50),y:V(.12,.85,-.50)},{u:.70,c:V(-.18,1.22,.66),y:V(.12,-.25,-.96)},{u:1,c:V(-.19,1.18,.34),y:V(.13,-.65,-.75)}];
 let maxGap=0;
 for(let i=0;i<frameCount;i++){
  reset();const u=i/(frameCount-1),j=Math.max(0,keys.findIndex((k,i)=>i<keys.length-1&&u>=k.u&&u<=keys[i+1].u)),A=keys[j],B=keys[j+1],f=smooth(clamp((u-A.u)/(B.u-A.u),0,1));
  const center=A.c.clone().lerp(B.c,f),y=A.y.clone().lerp(B.y,f).normalize(),x=y.clone().cross(V(0,0,1)).normalize(),z=x.clone().cross(y).normalize();
  const racketQ=Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
  const handQ=racketQ.clone().multiply(rk.quaternion.clone().invert()), scale=M.foot.getWorldScale(V()).x;
  const headOffset=V(0,-.287,0).multiplyScalar(rk.scale.x).applyQuaternion(rk.quaternion).add(rk.position).multiplyScalar(scale).applyQuaternion(handQ);
  const hand=center.clone().sub(headOffset);
  ik(M.hip,M.knee,M.foot,hand,V(-.75,-.55,-.25),handQ);rig.g.updateMatrixWorld(true);
  const gap=rk.localToWorld(V(0,-.287,0)).distanceTo(center);maxGap=Math.max(maxGap,gap);
  writeFrame(T,bones,i);
 }
 finish(T,'serve_procedural',1);console.log('serve authored path max reach adjustment',maxGap.toFixed(4));
}
main().catch(e=>{console.error(e);process.exitCode=1});
