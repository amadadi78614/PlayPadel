// Render-independent, actual GLB bone/animation verification. Not a GPU or
// subjective visual-quality acceptance test. Run from repository root.
const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),{loadRig}=require('./rig-assets.cjs'),assert=require('node:assert/strict');
const V=()=>new THREE.Vector3(),names=['jog_cmu','jog_cmu_aligned','shuffle_pos','shuffle_neg','backpedal','serve_procedural'];
async function attach(c){
 await rigs(c);
 for(const n of names){const clip=(await loadRig('a_'+n)).animations[0];clip.tracks=clip.tracks.filter(t=>!/\.(position|scale)$/.test(t.name));clip.name=n;c.__qa.REAL.clips[n]=clip;}
 c.__qa.REAL.clips.jog=c.__qa.REAL.clips.jog_cmu_aligned;
}
function sample(mesh,name,t){
 for(const a of Object.values(mesh.J.act))a.stop();
 const a=mesh.J.act[name];a.reset().play();a.paused=true;a.time=t;mesh.J.mixer.update(0);mesh.g.updateMatrixWorld(true);
}
(async()=>{
 const ctx=load(read('web/index.html'));await attach(ctx);const Q=ctx.__qa,P=ctx.__padel,S=P.S;let bad=0,aligned=0,feet=0,minSep=Infinity,maxLegErr=0,maxServiceGap=0,prepCases=0,serviceCases=0,steps=0,maxDrift=0;
 for(const body of ['remy','josh','sophie'])for(const hand of ['R','L']){
  const m=Q.makeRealPlayer({body,hand,shirt:'#eceeef',racket:'#242f3c'},1,null,0);m.g.rotation.y=.7;m.g.position.set(1,0,4);const J=m.J;
  for(const k of ['jog_cmu','jog_cmu_aligned','shuffle_pos','shuffle_neg','backpedal']){
   for(let i=0;i<60;i++){
    sample(m,k,J.act[k].getClip().duration*i/60);
    const f=J.motion.legs.map(L=>m.g.worldToLocal(L.foot.getWorldPosition(V())));
    const cross=f[0].x<=0||f[1].x>=0;if(k==='jog_cmu')bad+=+cross;else{aligned+=+cross;minSep=Math.min(minSep,f[0].x-f[1].x);feet+=2;}
    for(const L of J.motion.legs){const h=L.hip.getWorldPosition(V()),kn=L.knee.getWorldPosition(V()),ank=L.foot.getWorldPosition(V());
     const u=L.knee.position.length()*Math.abs(L.hip.getWorldScale(V()).x),l=L.foot.position.length()*Math.abs(L.knee.getWorldScale(V()).x);
     const e=Math.max(Math.abs(h.distanceTo(kn)-u),Math.abs(kn.distanceTo(ank)-l));maxLegErr=Math.max(maxLegErr,e);assert(e<.006);
     assert([h,kn,ank].every(v=>v.toArray().every(Number.isFinite)));}
   }
  }
  // Measure stance-foot drift with the root moving at the authored nominal speed.
  for(const [name,axis,dir,duration,speed] of [['shuffle_pos','x',1,.60,1.35],['shuffle_neg','x',-1,.60,1.35],['backpedal','z',-1,.62,1.25]]){
   m.g.position.set(0,0,0);m.g.rotation.y=0;let run=[null,null];const d=axis==='x'?dir*(hand==='L'?-1:1):dir;
   for(let i=0;i<60;i++){
    const u=i/60;m.g.position[axis]=d*speed*duration*u;
    sample(m,name,duration*u);
    for(let j=0;j<2;j++){const phase=(u+(j===0?0:.5)+(dir<0&&axis==='x'?.5:0))%1;
     // Measure each contiguous support interval separately, never across a wrap.
     if(phase<.08||phase>.52){if(run[j]){maxDrift=Math.max(maxDrift,run[j].max-run[j].min);steps++;run[j]=null;}continue;}
     const x=J.motion.legs[j].foot.getWorldPosition(V())[axis];
     if(!run[j])run[j]={min:x,max:x};else{run[j].min=Math.min(run[j].min,x);run[j].max=Math.max(run[j].max,x);}
    }
   }
   for(const r of run)if(r){maxDrift=Math.max(maxDrift,r.max-r.min);steps++;}
  }
  // Fresh rig for actual game animation (sample() intentionally stops actions).
  for(const [vx,vz,expected] of [[0,2.5,'jog'],[0,-1.6,'backpedal'],[1.35,0,hand==='R'?'shuffle_pos':'shuffle_neg'],[-1.35,0,hand==='R'?'shuffle_neg':'shuffle_pos']]){
   const pm=Q.makeRealPlayer({body,hand,shirt:'#fff',racket:'#111'},1,null,0),p={mesh:pm,x:0,z:0,vx,vz,yaw:0,swing:0,cool:0,split:0,prep:'fore',prepT:.7,cy:1.15};
   pm.g.rotation.y=0;const baseline=[p.x,p.z,p.vx,p.vz,p.yaw];
   for(let i=0;i<30;i++){p.prepT=.7-i/60;Q.animateReal(p,1/60);}
   assert.equal(pm.J.cur,expected);assert(pm.J.prepLayer.active&&pm.J.prepLayer.weight>.9&&pm.J.prepLayer.entries.length>20);
   assert(pm.J.act[expected].time>0,'locomotion continues under preparation');
   assert.deepEqual([p.x,p.z,p.vx,p.vz,p.yaw],baseline);prepCases++;
  }
  // The actual serve presentation snapshot is independent of incoming shot or team.
  for(const yaw of [0,Math.PI])for(const height of [.66,.82]){
   P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed:7});
   const who=yaw===Math.PI?'Player':'CPU Left',p=P.players[who];p.mesh=Q.makeRealPlayer({body,hand,shirt:'#fff',racket:'#111'},1,null,0);
   p.x=.2;p.z=yaw===Math.PI?7.6:-7.6;p.yaw=yaw;p.swing=.17;p.swingType='serve';const side=hand==='L'?1:-1;
   const x=p.x+.38*side*Math.cos(yaw)+.5*Math.sin(yaw),z=p.z-.38*side*Math.sin(yaw)+.5*Math.cos(yaw);
   S.server=who;S.phase='serveWait';S.simT=10;S.tossY=height;S.serveX=1;S.serveAim={x:-2,z:p.team==='P'?-5:5};
   Q.doServe();assert.equal(S.rally.hitter,who);assert(Math.abs(p.visualServe.x-x)<1e-8);assert(Math.abs(p.visualServe.z-z)<1e-8);assert.equal(p.visualServe.y,height);S.simT+=.018;
   Object.assign(P.ball,{x:x+.03,y:height+.02,z:z+.10});
   const logic=[p.x,p.z,p.yaw,P.ball.x,P.ball.y,P.ball.z];P.draw(1/60);
   assert.deepEqual(Q.ballMesh.position.toArray(),[p.visualServe.x,p.visualServe.y,p.visualServe.z]);assert.deepEqual(logic,[p.x,p.z,p.yaw,P.ball.x,P.ball.y,P.ball.z]);
   assert.equal(p.mesh.J.cur,'serve_procedural');
   const gap=p.mesh.J.racket.localToWorld(new THREE.Vector3(0,-.287,0)).distanceTo(Q.ballMesh.position);maxServiceGap=Math.max(maxServiceGap,gap);assert(gap<.08,body+' '+hand+' serve centre gap '+gap);
   P.draw(1/60);assert.deepEqual(Q.ballMesh.position.toArray(),logic.slice(3));serviceCases++;
  }
 }
 assert(bad>300);assert.equal(aligned,0);assert(minSep>.15);assert(maxDrift<.06);
 console.log(JSON.stringify({rawCrossedFrames:bad,correctedCrossedFrames:aligned,correctedFootSamples:feet,minFootSeparation:minSep,maxLegErr,prepCases,serviceCases,maxServiceGap,measuredSupportSegments:steps,maxDrift},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
