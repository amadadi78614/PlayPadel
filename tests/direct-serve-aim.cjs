// Direct court aiming via real Three.js projection and production pointer handlers.
// Simulation only: does not verify rendering performance, physical touches or human feel.
const {load,read,THREE}=require('./headless-candidate.cjs'),assert=require('node:assert/strict');
const html=read('web/index.html');let pass=0,fail=0;
function test(n,f){try{f();console.log('PASS',n);pass++}catch(e){console.error('FAIL',n,e.stack);fail++}}
assert(!/id="(?:serveTargets|serveGo|serveTarget-t)"/.test(html));
for(const [w,h,touch] of [[320,568,true],[390,844,true],[844,390,true],[1280,720,false]]){
 const c=load(html,[w,h],touch),P=c.__padel,Q=c.__qa,S=P.S,stage=c.document.getElementById('stage');
 let time=performance.now()+2000;
 function init(sx,cam='behind',seed=42,controls='stick'){
  time+=2000;P.settings.controls=controls;P.settings.cam=cam;P.settings.formation='standard';
  P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed});P.setAuto(true);
  Object.assign(P.GS(),{id:null,mode:null});Object.assign(P.input,{joyId:null,swId:null,tap:false,mx:0,mz:0,steer:false});P.input.keys.clear();
  Object.assign(S,{phase:'serveWait',server:'Player',serveX:sx,toss:null,serveStart:time-500,paused:false,faults:0});Q.placeForServe();
  Object.assign(P.players.Player,{x:sx*2.4,z:7.6,vx:0,vz:0});Q.setCamera(true);Q.camera.updateMatrixWorld(true);
 }
 function emit(type,x,z,id=1){const v=new THREE.Vector3(x,0,z).project(Q.camera);assert(Math.abs(v.x)<=1&&Math.abs(v.y)<=1,'target not visible');for(const cb of stage.handlers.get(type)||[])cb({type,clientX:(v.x+1)*w/2,clientY:(1-v.y)*h/2,timeStamp:time+=20,pointerId:id,button:0,target:stage,preventDefault(){}});}
 const aim=(x,z)=>{assert(Math.abs(S.serveAim.x-x)<1e-6,'x '+S.serveAim.x+' expected '+x);assert(Math.abs(S.serveAim.z-z)<1e-6,'z '+S.serveAim.z+' expected '+z);};
 const idle=()=>{assert.equal(S.phase,'serveWait');assert(!S.pendingServe);assert(!P.input.tap);};
 function tap(x,z){emit('pointerdown',x,z);idle();aim(x,z);emit('pointerup',x,z);assert.equal(S.pendingServe,'auto');aim(x,z);}
 for(const cam of ['behind','high','tv'])for(const sx of [-1,1]){
  test(w+'x'+h+' '+cam+' '+sx+' click/drag freely targets T, body, wide and depths',()=>{
   for(const [m,z] of [[.55,-4.4],[2.85,-5.5],[4.35,-6.2]]){init(sx,cam);tap(-sx*m,z);}
   // Owner decision (20 Dec): on touch screens a drag that starts on the court walks your player, it never re-aims or serves;
   // aiming on touch is by tapping the box. With a mouse, dragging the target still works.
   if(!touch){init(sx,cam);emit('pointerdown',-sx*3,-5);idle();emit('pointermove',-sx*.55,-5.9);idle();aim(-sx*.55,-5.9);emit('pointerup',-sx*.75,-6.2);aim(-sx*.75,-6.2);assert.equal(S.pendingServe,'auto');}
   else{init(sx,cam);const x0=P.players.Player.x,a0={...S.serveAim};emit('pointerdown',-sx*3,-5);idle();emit('pointermove',-sx*.55,-5.9);idle();emit('pointerup',-sx*.75,-6.2);for(let f=0;f<30;f++)P.advance(1/60);
     assert.notEqual(S.pendingServe,'auto','a touch drag must not serve');assert.equal(S.phase,'serveWait');assert(Math.abs(P.players.Player.x-x0)>.05||Math.abs(P.players.Player.target?.[0]-x0)>.05,'a touch drag walks the player');}
  });
 }
 test(w+'x'+h+' no serve in wrong box, beyond service line, cancellation or invalid release',()=>{
  init(1);for(const [x,z] of [[2,-5],[-3,-8]]){emit('pointerdown',x,z);emit('pointerup',x,z);idle();}
  emit('pointerdown',-1,-4);emit('pointermove',-3,-6);emit('pointercancel',-3,-6);idle();aim(-2.6,-5.6);
  emit('pointerdown',-1,-4);emit('pointermove',1,-4);emit('pointerup',1,-4);idle();aim(-2.6,-5.6);
  emit('pointerdown',-1,-4);emit('pointerdown',-4,-6,2);emit('pointerup',-4,-6,2);idle();aim(-1,-4);emit('pointerup',-1,-4);assert.equal(S.pendingServe,'auto');
 });
 test(w+'x'+h+' stale touch on the next point does not serve',()=>{init(-1);emit('pointerdown',2,-5);S.serveStart=time+100;Q.placeForServe();emit('pointerup',2,-5);idle();});
 for(const controls of ['classic','pro'])test(w+'x'+h+' direct aiming works in '+controls,()=>{init(1,'behind',42,controls);tap(-.55,-5.1);});
 if(!touch)test('keyboard arrows aim rather than walk; space serves',()=>{
  init(-1);const orig=S.serveAim.x,x=P.players.Player.x;P.input.keys.add('arrowright');P.advance(.1);P.input.keys.clear();assert(S.serveAim.x>orig+.15);assert(Math.abs(P.players.Player.x-x)<.2);
  for(const cb of c.__testWindowHandlers.get('keydown')||[])cb({key:' ',repeat:false,preventDefault(){},target:{tagName:'BODY'}});
  P.advance(1/60);assert.equal(S.phase,'humanServe');
 });
 if(w===390||w===1280)for(const sx of [-1,1])test(w+'x'+h+' '+sx+' actual bounce distribution tracks x AND z',()=>{
  const medians=[];
  for(const [m,z] of [[.65,-4.0],[2.5,-5.0],[4.15,-6.2]]){const xs=[],zs=[];let legal=0;
   for(let i=0;i<20;i++){
    init(sx,'behind',410+i);tap(-sx*m,z);let served=false;
    for(let f=0;f<240;f++){P.advance(1/60);if(S.phase==='rally'&&S.rally.hitter==='Player'){served=true;break;}}
    assert(served);const b={...P.ball};for(let f=0;f<500;f++){const ev=[];Q.stepBall(b,1/120,ev);if(ev.some(e=>e.t==='floor')){xs.push(-sx*b.x);zs.push(b.z);if(Q.inBox(b)&&b.z<0)legal++;break;}}
   }
   assert.equal(xs.length,20);assert(legal>=16,'legal '+legal+'/20');xs.sort((a,b)=>a-b);zs.sort((a,b)=>a-b);medians.push([xs[10],zs[10]]);console.log('  target',-sx*m,z,'legal',legal+'/20','median abs-x/depth',xs[10].toFixed(2),zs[10].toFixed(2));
  }
  assert(medians[1][0]-medians[0][0]>1&&medians[2][0]-medians[1][0]>1);
  assert(medians[0][1]-medians[1][1]>.5&&medians[1][1]-medians[2][1]>.6);
 });
}
console.log(pass+' passed; '+fail+' failed');process.exitCode=fail?1:0;
