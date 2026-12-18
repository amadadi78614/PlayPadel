const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),assert=require('node:assert/strict');
(async()=>{
const c=load(read('web/index.html'));await rigs(c);const Q=c.__qa;
let samples=0,maxJump=0,maxLegChange=0,maxFootError=0;
for(const body of ['remy','josh','sophie'])for(const hand of ['R','L'])for(const angle of [0,Math.PI,.7]){
 const mesh=Q.makeRealPlayer({body,shirt:'#ff8a3d',racket:'#d8f23a',hand},1,null,0);
 mesh.g.position.set(-2,0,7);mesh.g.rotation.y=angle;assert(mesh.J.motion);
 const p={mesh,x:-2,z:7,vx:0,vz:0,swing:0,cool:0,prep:null,split:0};
 const M=mesh.J.motion,V=new THREE.Vector3();
 Q.animateReal(p,1/60);mesh.g.updateMatrixWorld(true);
 let previous=M.legs.map(L=>L.foot.getWorldPosition(new THREE.Vector3()));
 for(let i=0;i<48;i++){
  p.split=i<15?Math.max(0,.24-i/60):0;
  if(i===9)p.swing=.32; if(i>=10)p.swing=0;
  // Check active overlay preserves segment lengths compared with the base pose.
  Q.animateReal(p,1/60);mesh.g.updateMatrixWorld(true);
  for(let j=0;j<2;j++){
   const L=M.legs[j],f=L.foot.getWorldPosition(new THREE.Vector3()),h=L.hip.getWorldPosition(new THREE.Vector3()),k=L.knee.getWorldPosition(new THREE.Vector3());
   assert(f.toArray().every(Number.isFinite));assert(L.hip.quaternion.toArray().every(Number.isFinite));assert(Math.abs(L.hip.quaternion.length()-1)<1e-4);
   if(M.applied){const upper=L.h.distanceTo(L.k),lower=L.k.distanceTo(L.f); // L.h is translated by the overlay
    const worldScale=L.hip.getWorldScale(V); const correctUpper=L.knee.position.length()*Math.abs(worldScale.x),correctLower=L.foot.position.length()*Math.abs(L.knee.getWorldScale(V).x);
    const change=Math.max(Math.abs(h.distanceTo(k)-correctUpper),Math.abs(k.distanceTo(f)-correctLower));
    maxLegChange=Math.max(maxLegChange,change);assert(change<.005);
   }
   maxJump=Math.max(maxJump,f.distanceTo(previous[j]));previous[j]=f;samples++;
  }
 }
 assert(!M.applied);assert(Math.abs(M.model.position.y-M.baseY)<1e-9);
}
console.log('Split-step:',samples,'foot samples; 18 rigs/orientations; max segment length error',maxLegChange.toFixed(6),'m; max frame-to-frame foot displacement (includes stroke transition)',maxJump.toFixed(3),'m');
})().catch(e=>{console.error(e);process.exitCode=1});
