// Offline correction of the existing permitted CMU 02_03 retarget, NOT new motion capture.
// Bake the crossed sagittal-plane ankle/knee targets back onto the proper leg
// using a two-bone solve; retain original height, stride timing, arm motion, foot attitude.
// Requires the existing local QA GLTF loader and Three.js. Source asset is never overwritten.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load,read,THREE}=require('../tests/headless-candidate.cjs');
const {rigs}=require('../tests/candidate-rig.cjs');
const {loadRig}=require('../tests/rig-assets.cjs');
const root=path.join(__dirname,'../web/models'), V=()=>new THREE.Vector3();
function aim(bone, child, target) {
 const a=bone.parent.worldToLocal(target.clone()).sub(bone.position).normalize();
 const b=child.position.clone().applyQuaternion(bone.quaternion).normalize();
 bone.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(b,a)).normalize();
 bone.updateMatrixWorld(true);
}
async function main(){
 const source=fs.readFileSync(path.join(root,'a_jog_cmu.glb')), out=Buffer.from(source);
 const size=source.readUInt32LE(12), doc=JSON.parse(source.toString('utf8',20,20+size)), binAt=28+size;
 const c=load(read('web/index.html'));await rigs(c);const Q=c.__qa;
 const raw=(await loadRig('a_jog_cmu')).animations[0];raw.tracks=raw.tracks.filter(t=>!/\.(position|scale)$/.test(t.name));raw.name='jog';
 Q.REAL.clips.jog=raw;
 const model=Q.makeRealPlayer({body:'remy',shirt:'#fff',racket:'#111',hand:'R'},1,null,0),J=model.J;
 const a=J.act.jog;Object.values(J.act).forEach(x=>x.stop());a.reset().play();a.paused=true;
 const channels=new Map();for(const ch of doc.animations[0].channels){
  if(ch.target.path!=='rotation')continue;const sample=doc.animations[0].samplers[ch.sampler],name=doc.nodes[ch.target.node].name.replace(':','');
  const ac=doc.accessors[sample.output],bv=doc.bufferViews[ac.bufferView], times=doc.accessors[sample.input],tv=doc.bufferViews[times.bufferView];
  channels.set(name,{offset:binAt+(bv.byteOffset||0)+(ac.byteOffset||0),count:ac.count,timeOffset:binAt+(tv.byteOffset||0)+(times.byteOffset||0),prev:null});
 }
 const time=channels.get('mixamorigLeftUpLeg');assert(time&&time.count>5);
 let maxTargetError=0,rawCross=0;
 for(let i=0;i<time.count;i++){
  a.time=source.readFloatLE(time.timeOffset+i*4);J.mixer.update(0);model.g.updateMatrixWorld(true);
  for(const L of J.motion.legs){
   const h=L.hip.getWorldPosition(V()),k=L.knee.getWorldPosition(V()),f=L.foot.getWorldPosition(V()),foot=L.foot.matrixWorld.clone();
   const side=Math.sign(h.x);assert(side);if(f.x*side<0)rawCross++;
   const goal=f.clone();goal.x=side*Math.max(.08,Math.abs(f.x));
   const hint=k.clone();hint.x=side*Math.abs(k.x);
   const u=h.distanceTo(k),l=k.distanceTo(f),dir=goal.clone().sub(h),d=Math.max(Math.abs(u-l)+.002,Math.min(u+l-.002,dir.length()));dir.normalize();
   goal.copy(h).addScaledVector(dir,d);
   const pole=hint.sub(h);pole.addScaledVector(dir,-pole.dot(dir));
   if(pole.lengthSq()<1e-8){pole.set(0,0,1);pole.addScaledVector(dir,-pole.dot(dir));}pole.normalize();
   const along=(u*u-l*l+d*d)/(2*d),kn=h.clone().addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)));
   aim(L.hip,L.knee,kn);aim(L.knee,L.foot,goal);
   const lm=L.foot.parent.matrixWorld.clone().invert().multiply(foot);
   lm.decompose(V(),L.foot.quaternion,V());L.foot.quaternion.normalize();model.g.updateMatrixWorld(true);
   maxTargetError=Math.max(maxTargetError,L.foot.getWorldPosition(V()).distanceTo(goal));
   for(const b of [L.hip,L.knee,L.foot]){
    const ch=channels.get(b.name);assert.equal(ch.count,time.count);const q=b.quaternion.clone().normalize();
    if(ch.prev&&q.dot(ch.prev)<0){q.x*=-1;q.y*=-1;q.z*=-1;q.w*=-1;}ch.prev=q;
    q.toArray().forEach((x,j)=>out.writeFloatLE(x,ch.offset+i*16+j*4));
   }
  }
 }
 assert(maxTargetError<.003);fs.writeFileSync(path.join(root,'a_jog_cmu_aligned.glb'),out);
 console.log({frames:time.count,rawCross,maxTargetError});
}
main().catch(e=>{console.error(e);process.exitCode=1});
