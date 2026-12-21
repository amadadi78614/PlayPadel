// Measures the shared contact model's swing arcs from the real clips (racket-head centre, hand and shoulder along
// the part of each stroke in front of the body; each body separately). Prints VISUAL_CONTACT_ARCS.
const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs');
(async()=>{const c=load(read('web/index.html'));await rigs(c);const Q=c.__qa;const STR=Q.REAL_STRIKE||{fore:.90,back:1.10,smash:.76};const out={};
const ts={fore:[-.06,-.04,-.02,0,.02,.04],back:[-.04,-.02,0,.02,.04,.06],smash:[-.04,-.02,0,.02,.04]};
for(const k of ['fore','back','smash']){
 for(const body of ['remy','josh','sophie']){const mesh=Q.makeRealPlayer({body,shirt:'#ff8a3d',racket:'#d8f23a',hand:'R'},1,null,0),J=mesh.J,g=mesh.g;const R=J.contactRig;
  for(const a of Object.values(J.act)){a.stop();a.setEffectiveWeight(0);}const a=J.act[k];a.reset().play().setEffectiveWeight(1);a.paused=true;
  for(const dt of ts[k]){a.time=STR[k]+dt;J.mixer.update(0);g.updateMatrixWorld(true);const rc=J.racket.localToWorld(new THREE.Vector3(0,-.287,0)),sh=R.hip.getWorldPosition(new THREE.Vector3()),el=R.knee.getWorldPosition(new THREE.Vector3()),ha=R.foot.getWorldPosition(new THREE.Vector3());
   ((out[body]??={})[k==='smash'?'over':k]??=[]).push([dt,...[...rc.toArray(),...ha.toArray(),...sh.toArray(),(sh.distanceTo(el)+el.distanceTo(ha))*.985].map(x=>+x.toFixed(5))]);}}
}
console.log(JSON.stringify(out));})();
