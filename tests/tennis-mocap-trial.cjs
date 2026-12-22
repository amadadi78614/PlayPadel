// Renderer-independent trial: real GLTFLoader, three actual game body rigs, both
// handedness settings. No physics/rules/control changes and no visual claim.
const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),{loadRig}=require('./rig-assets.cjs'),assert=require('node:assert/strict');
(async()=>{
 const c=load(read('web/index.html'));await rigs(c);const Q=c.__qa;
 const manifest=require('../web/models/tennis-mocap/manifest.json');
 const samples={};
 for(const kind of Object.keys(manifest)){
   const gltf=await loadRig('tennis-mocap/a_'+kind),clip=gltf.animations[0];
   assert(clip.validate()&&Math.abs(clip.duration-1.8)<1e-5);
   assert(clip.tracks.every(t=>t.name.endsWith('.quaternion')));
   assert(clip.tracks.every(t=>t.values.every(Number.isFinite)));
   for(const t of clip.tracks)for(let i=0;i<t.values.length;i+=4)assert(Math.abs(Math.hypot(...t.values.slice(i,i+4))-1)<1e-5);
   clip.name='trial_'+kind;Q.REAL.clips[clip.name]=clip;
 }
 let cases=0,frames=0;
 for(const body of ['remy','josh','sophie'])for(const hand of ['R','L']){
   const mesh=Q.makeRealPlayer({body,shirt:'#194fa5',racket:'#f98b2c',hand},1,null,0,'TEST');
   const {J,g}=mesh,bones={};g.traverse(o=>{if(o.isBone)bones[o.name]=o});
   const right=bones.mixamorigRightHand,left=bones.mixamorigLeftHand;
   assert(right&&left&&J.racket.parent===right);
   for(const kind of Object.keys(manifest)){
     const a=J.act['trial_'+kind];for(const old of Object.values(J.act))old.stop();
     a.reset().play();a.paused=true;
     let maxStep=0,last=null,closest=Infinity,maxGap=0,peakPoint=null;
     for(let i=0;i<=108;i++){
       a.time=i/60;J.mixer.update(0);g.updateMatrixWorld(true);
       const p=J.racket.localToWorld(new THREE.Vector3(0,-.287,0));
       const rw=right.getWorldPosition(new THREE.Vector3()),lw=left.getWorldPosition(new THREE.Vector3());
       assert([...p.toArray(),...rw.toArray(),...lw.toArray()].every(Number.isFinite));
       const gap=rw.distanceTo(lw);closest=Math.min(gap,closest);maxGap=Math.max(gap,maxGap);
       if(last)maxStep=Math.max(maxStep,p.distanceTo(last));last=p.clone();
       if(i===54)peakPoint={x:+p.x.toFixed(3),y:+p.y.toFixed(3),z:+p.z.toFixed(3),wristGap:+gap.toFixed(3)};
       frames++;
     }
     assert(maxStep<.35,kind+' discontinuity '+maxStep);
     samples[body+' '+hand+' '+kind]={peakPoint,maxFrameStep:+maxStep.toFixed(3),minWristGap:+closest.toFixed(3),maxWristGap:+maxGap.toFixed(3)};
     cases++;
   }
 }
 console.log(JSON.stringify(samples,null,2));console.log('PASS',cases,'rig/hand/stroke trials;',frames,'pose frames. Racket/ball contact NOT certified.');
})().catch(e=>{console.error(e);process.exitCode=1});
