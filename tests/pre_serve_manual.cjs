// Actual event dispatch, game simulation and camera raycasting; no real GPU/browser claims.
const assert=require('node:assert/strict'),fs=require('fs');
const {load,read,THREE}=require('./qa-fast-harness.cjs');
const html=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):read('web/index.html');
let checks=0;
for(const [w,h] of [[1366,640],[844,390],[390,844]]){
 const touch=w!==1366,c=load(html,[w,h],touch),startChecks=checks;
 const P=c.__padel,stage=c.__testDOM.get('stage');let id=0,capture=null,t=performance.now();
 stage.setPointerCapture=i=>capture=i;stage.hasPointerCapture=i=>capture===i;stage.releasePointerCapture=i=>{if(capture===i)capture=null;};
 // Events arrive after the match/serve setup, which reads performance.now().
 // Keep synthetic event spacing but never let the event clock lag wall time.
 // Otherwise a fresh pointerdown can look like a stale previous-point touch
 // and be routed to the legacy position-target walk instead of direct steering.
 const fire=(type,x,y,pointerType=touch?'touch':'mouse')=>{
  t=Math.max(t+8,performance.now());
  for(const f of stage.handlers.get(type)||[])f({type,clientX:x,clientY:y,pointerId:id,pointerType,isPrimary:true,timeStamp:t,button:0,preventDefault(){}});
 };
 const tick=n=>{for(let i=0;i<n;i++)P.stepFrame(1/60);};
 const start=s=>{P.settings.first='you';P.settings.start='serve';P.settings.controls='stick';P.settings.auto='0';P.settings.cam='behind';
  P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'',seed:11});
  assert.equal(P.S.server,'Player');P.S.serveX=s;P.placeForServe();const p=P.players.Player;Object.assign(p,{x:s*2.4,z:7.6,vx:0,vz:0,target:[s*2.4,7.6]});
  P.camera.aspect=w/h;P.camera.updateProjectionMatrix(); P.camera.updateMatrixWorld(true);
  return p;};
 const screen=(x,z)=>{const v=new THREE.Vector3(x,0,z).project(P.camera);return [(v.x+1)*w/2,(1-v.y)*h/2];};
 for(const s of [-1,1]){
  for(const origin of ['near','opponent','wide']){
   if(!touch&&origin==='opponent')continue; // desktop target drag aims, as approved
   const p=start(s),[x,y]=origin==='near'?screen(s*2,8):origin==='opponent'?screen(-s*2, -4):[w*.15,h*.65];
   const aim={...P.S.serveAim};
   id++;fire('pointerdown',x,y);fire('pointermove',x-s*34,y);
   assert.equal(capture,id,'direct serve gesture must own pointer capture');
   assert(P.input.steer&&P.input.mx*s<-.99&&Math.abs(P.input.mz)<1e-6,'drag must continuously steer, not use a legacy position target');
   tick(36);
   assert((2.4-Math.abs(p.x))>1.25,JSON.stringify({w,s,origin,x:p.x,phase:P.S.phase,aim:P.S.serveAim}));
   assert.equal(P.S.phase,'serveWait'); assert(!P.S.toss&&!P.input.tap);
   assert.equal(P.S.serveAim.x,aim.x,'footwork must never aim the serve');
   fire('pointerup',x-s*34,y);tick(50);
   assert(!P.input.steer&&P.input.mx===0&&P.input.mz===0);
   assert(p.x*s>=.25&&p.z>=7&&p.z<=9.7);checks++;
   console.log('PASS',w+'x'+h,'side',s,'origin',origin,'legal manual serve movement and release');
  }
  const p=start(s),[x,y]=screen(-s*2,-4);
  id++;fire('pointerdown',x,y);fire('pointerup',x-s*35,y);tick(30);
  if(touch){assert.equal(P.S.phase,'serveWait','lost move should not turn drag into serve');checks++;}
  start(s);id++;fire('pointerdown',x,y);fire('pointerup',x,y);tick(90);assert.equal(P.S.phase,'rally','tap target must still serve');checks++;
  if(touch){start(s);id++;fire('pointerdown',x,y);fire('pointermove',x-s*34,y);tick(4);fire('pointercancel',x-s*34,y);assert(!P.input.steer&&P.input.mx===0);assert.equal(P.S.phase,'serveWait');checks++;}
 }
 console.log('PASS',w+'x'+h,checks-startChecks,'pre-serve checks');
}
console.log('PASS',checks,'pre-serve manual movement, selected target, cancellation, and legal service tests');
