// Renderer-free measurement of the actual rig clips: lead-foot step, stable
// contact plant, pelvis transfer, hip turn and return to ready. Not a visual approval.
const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),{loadRig}=require('./rig-assets.cjs'),assert=require('node:assert/strict');
(async()=>{
 const c=load(read('web/index.html'));await rigs(c);const Q=c.__qa;
 const idle=(await loadRig('a_ready_athletic')).animations[0];idle.tracks=idle.tracks.filter(t=>!/\.(position|scale)$/.test(t.name));Q.REAL.clips.idle=idle;idle.athleticReady=true;
 const times={fore:.52,back:.52,smash:.55,back_slice:.46,serve:.53,fore_volley:.32,back_volley:.34,bandeja:.51,vibora:.49,rulo:.52};
 let count=0,minStep=Infinity,minTransfer=Infinity,maxPlantDrift=0,maxRecovery=0,maxSole=0;
 for(const body of ['remy','josh','sophie'])for(const hand of ['R','L']){
  const m=Q.makeRealPlayer({body,shirt:'#ff8a3d',racket:'#d8f23a',hand},1,null,0),J=m.J,b={};
  m.g.traverse(o=>{if(o.isBone)b[o.name.replace(/^mixamorig/,'')]=o;});
  const pos=n=>m.g.worldToLocal(b[n].getWorldPosition(new THREE.Vector3()));
  for(const [name,hit] of Object.entries(times)){
   for(const a of Object.values(J.act))a.stop();
   const a=J.act['pad_'+name],end=a.getClip().duration; a.reset().play();a.paused=true;
   const lead=/^back/.test(name)?'RightFoot':'LeftFoot',rear=lead==='RightFoot'?'LeftFoot':'RightFoot';
   const sample=t=>{a.time=t;J.mixer.update(0);m.g.updateMatrixWorld(true);return {lead:pos(lead),rear:pos(rear),hips:pos('Hips'),rot:b.Hips.quaternion.clone()};};
   const start=sample(0),load=sample(hit*.40),contact=sample(hit),planted=sample(hit+(end-hit)*.25),recovered=sample(end-.001);
   const step=contact.lead.z-start.lead.z,shift=contact.hips.z-load.hips.z,drift=contact.lead.distanceTo(planted.lead),rec=recovered.lead.distanceTo(start.lead),turn=load.rot.angleTo(start.rot);
   assert(step>.12,body+' '+name+' step '+step);assert(shift>.06,body+' '+name+' pelvis transfer '+shift);assert(drift<.055,body+' '+name+' planted drift '+drift);assert(rec<.04,body+' '+name+' recovery '+rec);assert(turn>.025,body+' '+name+' hip turn '+turn);
   minStep=Math.min(minStep,step);minTransfer=Math.min(minTransfer,shift);maxPlantDrift=Math.max(maxPlantDrift,drift);maxRecovery=Math.max(maxRecovery,rec);count++;
   console.log(body,hand,name,'step',step.toFixed(3),'transfer',shift.toFixed(3),'plant drift',drift.toFixed(3),'hip turn',turn.toFixed(2));
  }
 }
 console.log('PASS',count,'footwork cases; step min',minStep.toFixed(3),'m; pelvis transfer min',minTransfer.toFixed(3),'m; planted drift max',maxPlantDrift.toFixed(3),'m; recovery max',maxRecovery.toFixed(3),'m');
})().catch(e=>{console.error(e);process.exitCode=1});
