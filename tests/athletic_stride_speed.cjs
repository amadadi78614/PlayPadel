// CPU-only regression on production animation code and actual GLB rigs.
// Optional first argument is a baseline HTML build to compare before/after.
const {load,read,THREE}=require('./qa-fast-harness.cjs');
const {rigs}=require('./candidate-rig.cjs'),{loadRig}=require('./rig-assets.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
const V=()=>new THREE.Vector3();
async function attach(html){
 const c=load(html); await rigs(c);
 for(const n of ['shuffle_pos','shuffle_neg','backpedal','serve_procedural','ready_athletic']){
  const clip=(await loadRig('a_'+n)).animations[0];clip.tracks=clip.tracks.filter(t=>!/\.(position|scale)$/.test(t.name));c.__qa.REAL.clips[n]=clip;
 }
 c.__qa.REAL.clips.idle=c.__qa.REAL.clips.ready_athletic;c.__qa.REAL.clips.idle.athleticReady=true;
 return c;
}
function probe(c,body,hand,k,speed,hz){
 const sign=hand==='L'?-1:1;
 const vx=k==='backpedal'?0:sign*(k==='shuffle_pos'?speed:-speed),vz=k==='backpedal'?-speed:0;
 const Q=c.__qa,m=Q.makeRealPlayer({body,hand,shirt:'#eee',racket:'#222'},1,null,0);
 const p={mesh:m,x:0,z:0,vx,vz,yaw:0,swing:0,cool:0,split:0,prep:null};
 const dt=1/hz,last=[null,null];let sum=0,count=0,maxErr=0,minSep=Infinity,applied=0;
 for(let i=0;i<2*hz;i++){
  p.x+=vx*dt;p.z+=vz*dt;m.g.position.set(p.x,0,p.z);m.g.rotation.y=0;const sim=[p.x,p.z,p.vx,p.vz,p.yaw];
  Q.animateReal(p,dt);m.g.updateMatrixWorld(true);
  assert.deepEqual([p.x,p.z,p.vx,p.vz,p.yaw],sim);assert(m.g.position.distanceTo(new THREE.Vector3(p.x,0,p.z))<1e-8);
  const J=m.J,a=J.act[J.cur],phase=a.time/a.getClip().duration%1;
  const feet=[];
  for(let j=0;j<2;j++){
   const L=J.motion.legs[j],h=L.hip.getWorldPosition(V()),kn=L.knee.getWorldPosition(V()),f=L.foot.getWorldPosition(V());feet.push(f);
   const u=L.knee.position.length()*Math.abs(L.hip.getWorldScale(V()).x),l=L.foot.position.length()*Math.abs(L.knee.getWorldScale(V()).x);
   maxErr=Math.max(maxErr,Math.abs(h.distanceTo(kn)-u),Math.abs(kn.distanceTo(f)-l));assert(f.toArray().every(Number.isFinite));
   const ph=(phase+(j===0?0:.5)+(J.cur==='shuffle_neg'?.5:0))%1,contact=ph>.12&&ph<.48;
   if(J.plant?.legs[j].applied)applied++;
   if(J.cur===k&&i>hz*.5&&contact&&last[j]){sum+=Math.hypot(f.x-last[j].x,f.z-last[j].z)/dt;count++}
   last[j]=J.cur===k&&contact?f:null;
  }
  if(i>hz*.5)minSep=Math.min(minSep,feet[0].distanceTo(feet[1]));
 }
 assert(count>0);assert(maxErr<.006,'bone length changed');assert(!c.__padelLastAnimationError,c.__padelLastAnimationError);
 return {slip:sum/count,count,maxErr,minSep,applied};
}
(async()=>{
 const c=await attach(read('web/index.html')),b=process.argv[2]?await attach(fs.readFileSync(process.argv[2],'utf8')):null;
 const results=[];
 for(const body of ['remy','josh','sophie'])for(const hand of ['R','L'])for(const k of ['shuffle_pos','shuffle_neg','backpedal'])for(const hz of [30,60,120])for(const speed of [5.4,7.2]){
  const t=probe(c,body,hand,k,speed,hz),base=b?probe(b,body,hand,k,speed,hz):null;
  assert(t.applied>0,'no stride correction');
  results.push({body,hand,k,hz,speed,t,base});
 }
 const avg=a=>a.reduce((x,y)=>x+y,0)/a.length, summary={cases:results.length,meanSlip:avg(results.map(r=>r.t.slip)),worstSlip:Math.max(...results.map(r=>r.t.slip)),minFootSeparation:Math.min(...results.map(r=>r.t.minSep)),maxBoneLengthError:Math.max(...results.map(r=>r.t.maxErr))};
 if(b){summary.meanBaseline=avg(results.map(r=>r.base.slip));summary.worstBaseline=Math.max(...results.map(r=>r.base.slip));summary.regressed=results.filter(r=>r.t.slip>r.base.slip+.1).map(r=>[r.body,r.hand,r.k,r.hz,r.speed,r.base.slip,r.t.slip]);}
 console.log(JSON.stringify(summary,null,2));console.log('Worst cases',JSON.stringify(results.sort((a,b)=>b.t.slip-a.t.slip).slice(0,6)));
 assert(summary.meanSlip<.8&&summary.worstSlip<1.2,'support slide remains excessive');
 assert(summary.minFootSeparation>=.12,'ankles too close');
 if(b){assert(summary.meanSlip<summary.meanBaseline*.6,'less than 40% improvement');assert(!summary.regressed.length,'case regressed');}
})().catch(e=>{console.error(e);process.exitCode=1});
