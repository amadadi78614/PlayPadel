// Real r149 bone sampling; this is CPU/rig verification, not physical-device QA.
const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),{loadRig}=require('./rig-assets.cjs'),assert=require('node:assert/strict');
const V=()=>new THREE.Vector3(),names=['shuffle_pos','shuffle_neg','backpedal','serve_procedural'];
async function attach(search,trial){
 const c=load(read('web/index.html'),[1280,720],false,search);await rigs(c);
 for(const n of [...names,'ready_athletic']){const clip=(await loadRig('a_'+n)).animations[0];clip.tracks=clip.tracks.filter(t=>!/\.(position|scale)$/.test(t.name));c.__qa.REAL.clips[n]=clip}
 if(trial){c.__qa.REAL.clips.idle=c.__qa.REAL.clips.ready_athletic;c.__qa.REAL.clips.idle.athleticReady=true;}
 return c;
}
function sample(mesh,name,t){for(const a of Object.values(mesh.J.act))a.stop();const a=mesh.J.act[name];a.reset().play();a.paused=true;a.time=t;mesh.J.mixer.update(0);mesh.g.updateMatrixWorld(true)}
function points(m){return m.J.motion.legs.map(L=>[L.hip,L.knee,L.foot].map(o=>o.getWorldPosition(V()).toArray()))}
function spread(ps){let d=0;for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++)d=Math.max(d,Math.hypot(...ps[i].map((x,k)=>x-ps[j][k])));return d}
(async()=>{
 const base=await attach('?athletic=off',false),trial=await attach('',true),results=[],evidence={};
 const ready=(ctx,body,hand,trial)=>{const m=ctx.__qa.makeRealPlayer({body,hand,shirt:'#d2a15a',racket:'#252b35'},1,null,0),pts=[[],[]],pose=[];
  for(let i=0;i<61;i++){sample(m,'idle',m.J.act.idle.getClip().duration*i/61);const q=points(m);q.forEach((l,j)=>pts[j].push(l[2]));if(i%15===0)pose.push(q)}
  const settled=ctx.__qa.makeRealPlayer({body,hand,shirt:'#ccc',racket:'#222'},1,null,0);
  const p={mesh:settled,x:0,z:0,vx:0,vz:0,yaw:0,swing:0,cool:0,split:0,prep:null};
  for(let i=0;i<60;i++)ctx.__qa.animateReal(p,1/60);
  let min=Infinity;settled.g.updateMatrixWorld(true);
  settled.g.traverse(o=>{if(!o.isSkinnedMesh||! /Shoes|Sneakers/.test(o.name))return;o.skeleton.update();const pos=o.geometry.attributes.position,v=V();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);o.boneTransform(i,v);v.applyMatrix4(o.matrixWorld);min=Math.min(min,v.y)}});
  if(trial)assert(min>=-.005&&min<.012,body+' ready sole gap '+min);
  return {drift:Math.max(...pts.map(spread)),pose,min}
 };
 for(const body of ['remy','josh','sophie'])for(const hand of ['R','L']){
  const b=ready(base,body,hand,false),t=ready(trial,body,hand,true);assert(t.drift<.005,body+' planted ready drift '+t.drift);assert(b.drift>t.drift);
  if(hand==='R')evidence[body]={before:b.pose,after:t.pose};
  const gait=[];
  for(const [k,vx,vz] of [['shuffle_pos',1.67,0],['shuffle_neg',-1.67,0],['backpedal',0,-1.67]]){
   function run(ctx){const m=ctx.__qa.makeRealPlayer({body,hand,shirt:'#d2a15a',racket:'#252b35'},1,null,0),p={mesh:m,x:0,z:0,vx:hand==='L'?-vx:vx,vz,yaw:0,swing:0,cool:0,split:0,prep:null},d=1/60;
    const samples=[[],[]],segments=[],counts=[0,0];let locked=0;let maxErr=0;
    for(let i=0;i<180;i++){p.x+=p.vx*d;p.z+=p.vz*d;m.g.position.set(p.x,0,p.z);const orig=[p.x,p.z,p.vx,p.vz,p.yaw];ctx.__qa.animateReal(p,d);m.g.updateMatrixWorld(true);assert.deepEqual([p.x,p.z,p.vx,p.vz,p.yaw],orig);assert(m.g.position.distanceTo(new THREE.Vector3(p.x,0,p.z))<1e-8);
     const J=m.J;if(J.cur!==k)continue;const phase=(J.act[k].time/J.act[k].getClip().duration)%1;
     for(let j=0;j<2;j++){const L=J.motion.legs[j],h=L.hip.getWorldPosition(V()),kn=L.knee.getWorldPosition(V()),f=L.foot.getWorldPosition(V());
      const u=L.knee.position.length()*Math.abs(L.hip.getWorldScale(V()).x),l=L.foot.position.length()*Math.abs(L.knee.getWorldScale(V()).x);
      maxErr=Math.max(maxErr,Math.abs(h.distanceTo(kn)-u),Math.abs(kn.distanceTo(f)-l));assert(f.toArray().every(Number.isFinite));
      if(J.plant&&J.plant.legs[j].applied)locked++;
      const ph=(phase+(j===0?0:.5)+(k==='shuffle_neg'?.5:0))%1;
      if(ph>.12&&ph<.48&&i>20){samples[j].push(f.toArray());counts[j]++}else if(samples[j].length){if(samples[j].length>4)segments.push(spread(samples[j]));samples[j]=[]}
     }
    }
    assert(maxErr<.006);return {mean:segments.reduce((a,b)=>a+b,0)/segments.length,segments:segments.length,locked,maxErr}
   }
   const b=run(base),t=run(trial);gait.push({k,b,t});if(body==='remy')assert.equal(t.locked,0);else assert(t.locked>0,'support lock never applied'); assert(t.mean<=b.mean+1e-7,body+' '+k+' support drift regressed');
  }
  results.push({body,hand,readyBefore:b.drift,readyAfter:t.drift,soleBefore:b.min,soleAfter:t.min,gait});
 }
 const flat=results.flatMap(r=>r.gait), avg=(a)=>a.reduce((x,y)=>x+y,0)/a.length;
 const summary={rigs:results.length,readyBeforeMean:avg(results.map(r=>r.readyBefore)),readyAfterMax:Math.max(...results.map(r=>r.readyAfter)),soleBeforeMean:avg(results.map(r=>r.soleBefore)),soleAfterMax:Math.max(...results.map(r=>r.soleAfter)),gaitMeanBefore:avg(flat.map(r=>r.b.mean)),gaitMeanAfter:avg(flat.map(r=>r.t.mean)),supportSegments:flat.reduce((a,r)=>a+r.t.segments,0),appliedFrames:flat.reduce((a,r)=>a+r.t.locked,0),maxBoneLengthError:Math.max(...flat.map(r=>r.t.maxErr))};console.log(JSON.stringify(summary,null,2));console.log(JSON.stringify(results));assert(summary.gaitMeanAfter<summary.gaitMeanBefore,'foot lock did not improve mean drift');
 require('fs').writeFileSync('/tmp/padel_ready_evidence.json',JSON.stringify(evidence));
})().catch(e=>{console.error(e);process.exitCode=1});
