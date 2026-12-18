const {load,read,THREE}=require('./headless-candidate.cjs'),{loadRig}=require('./rig-assets.cjs'),assert=require('node:assert/strict');
async function rigs(c) {
 const Q=c.__qa;
 for(const b of ['remy','josh','sophie']) {
   const g=(await loadRig(b)).scene;Q.normaliseRig(g);g.updateMatrixWorld(true);
   let lo=Infinity,hi=-Infinity;const v=new THREE.Vector3();
   g.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.update();const p=o.geometry.attributes.position;
      for(let k=0;k<p.count;k+=5){v.fromBufferAttribute(p,k);o.boneTransform(k,v);v.applyMatrix4(o.matrixWorld);lo=Math.min(lo,v.y);hi=Math.max(hi,v.y);}}});
   assert(hi>lo);Q.markShared(g);Q.REAL.chars[b]={scene:g,h:hi-lo,lo};
 }
 for(const n of ['idle','jog','side','fore','back','smash','win','cheer']){
   const clip=(await loadRig('a_'+n)).animations[0];clip.tracks=clip.tracks.filter(t=>! /\.(position|scale)$/.test(t.name));clip.name=n;Q.REAL.clips[n]=clip;
 }
 Q.REAL.ready=true;
}
module.exports={rigs};
if(require.main===module)(async()=>{
 const c=load(read('web/index.html'));await rigs(c);const Q=c.__qa;
 for(const b of ['remy','josh','sophie']) {
   const mesh=Q.makeRealPlayer({body:b,shirt:'#ff8a3d',racket:'#d8f23a',hand:'R'},1,null,0);
   const J=mesh.J,g=mesh.g;let boneNames=[];g.traverse(o=>{if(o.isBone)boneNames.push(o.name)});
   assert(J.racket.parent.isBone);const p={mesh,x:0,z:0,vx:0,vz:0,swing:0,cool:0,prep:null};
   let cases=0;
   for(const [kind,action] of Object.entries(J.act)){
    for(const a of Object.values(J.act)){a.stop();a.setEffectiveWeight(0);}
    action.reset().play().setEffectiveWeight(1);action.paused=true;
    let min=Infinity,max=-Infinity;for(let i=0;i<=30;i++){
     action.time=action.getClip().duration*i/31;J.mixer.update(0);g.updateMatrixWorld(true);
     const center=J.racket.localToWorld(new THREE.Vector3(0,-.287,0));assert(center.toArray().every(Number.isFinite));
     min=Math.min(min,center.y);max=Math.max(max,center.y);cases++;
    }
    console.log(b,kind,'racket height',min.toFixed(2),max.toFixed(2));
   }
   console.log(b,'bones',boneNames.length,'samples',cases);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
