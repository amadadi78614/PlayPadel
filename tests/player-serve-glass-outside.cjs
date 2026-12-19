// Verify the actual new button event handlers, legal first-bounce rules and
// side-door recovery in the real simulation, with a mocked renderer.
const {load,read,THREE}=require('./headless-candidate.cjs'),assert=require('node:assert/strict');
const html=read('web/index.html');
let pass=0,fail=0;
function test(n,f){try{f();console.log('PASS',n);pass++}catch(e){console.error('FAIL',n,e.message);fail++}}
for(const [w,h,touch] of [[1280,720,false],[390,844,true],[844,390,true]]){
 const c=load(html,[w,h],touch),P=c.__padel,Q=c.__qa,S=P.S,pl=P.players.Player;
 const click=id=>{const el=c.document.getElementById(id);assert(el.handlers.has('click'),id);for(const cb of el.handlers.get('click'))cb({});};
 const start=(seed=42)=>{P.settings.controls='stick';P.settings.formation='standard';P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed});P.setAuto(true);P.input.swingT=0;P.input.contraT=0;P.input.keys.clear();};
 for(const sx of [-1,1])test(w+'x'+h+' Direct T tap -> actual bounce '+sx,()=>{
  let legal=0,xs=[];
  for(let n=0;n<10;n++){
   start(180+n);Object.assign(S,{phase:'serveWait',server:'Player',serveX:sx,toss:null,faults:0});Q.placeForServe();
   Object.assign(pl,{x:-sx*2.4,z:5.7,vx:0,vz:0});P.advance(.016);
   Q.setCamera(true);Q.camera.updateMatrixWorld(true);const v=new THREE.Vector3(-sx*.55,0,-5.6).project(Q.camera),stage=c.document.getElementById('stage'),time=performance.now()+2000;
   for(const type of ['pointerdown','pointerup'])for(const cb of stage.handlers.get(type)||[])cb({type,clientX:(v.x+1)*w/2,clientY:(1-v.y)*h/2,pointerId:1,timeStamp:time,preventDefault(){}});
   assert.equal(S.pendingServe,'auto');
   let served=false,maxStep=0;for(let f=0;f<400;f++){const px=pl.x,pz=pl.z;P.advance(1/60);maxStep=Math.max(maxStep,Math.hypot(pl.x-px,pl.z-pz));if(S.phase==='rally'&&S.rally.hitter==='Player'){served=true;break;}}
   assert(served,'serve button never released a serve');assert(maxStep<.25,'server teleported');assert(Math.abs(S.serveAim.x+sx*.55)<1e-6);
   const b={...P.ball};for(let k=0;k<400;k++){const ev=[];Q.stepBall(b,1/120,ev);if(ev.some(e=>e.t==='floor')){if(b.z<0&&Q.inBox(b))legal++;xs.push(Math.abs(b.x));break;}}
  }
  xs.sort((a,b)=>a-b);assert(legal>=8,'legal '+legal+'/10');assert(xs[5]<1,'median '+xs[5]);console.log('  first bounce',legal+'/10','median',xs[5].toFixed(2));
 });
 test(w+'x'+h+' explicit back glass button, genuine human contact and rebound',()=>{
  let hits=0,landed=0;
  for(let n=0;n<10;n++){
   start(380+n);P.startDrill('contrapared');P.setAuto(n%2===0);
   for(let f=0;f<180&&S.phase!=='rally';f++)P.advance(1/60);
   assert.equal(S.phase,'rally');P.advance(1/60);assert(!c.document.getElementById('btnContra').hidden,'button not shown');
   click('btnContra');assert(P.input.contraT>0);
   for(let f=0;f<400;f++){P.advance(1/60);if(S.rally.hitter==='Player'&&S.lastKind==='contrapared')hits++;if(S.phase==='drillWait'){if(P.D().score===3)landed++;break;}}
  }
  assert(landed>=8,'3-point shots '+landed+'/10');console.log('  scored proper own-glass return',landed+'/10');
 });
 test(w+'x'+h+' glass button cannot fire on a ball in front or an opponent point',()=>{
  start();Object.assign(S,{phase:'rally'});Object.assign(S.rally,{active:true,lastHit:'C',bounces:0,serveState:0,shots:2});Object.assign(pl,{x:0,z:7});Object.assign(P.ball,{x:0,y:1,z:4,vz:3});click('btnContra');assert(!P.input.contraT);
  S.rally.lastHit='P';P.ball.z=8;click('btnContra');assert(!P.input.contraT);
 });
 test(w+'x'+h+' outside enabled by default and assisted route through entrance',()=>{
  start();assert(Q.OUTSIDE_PLAY);const sx=pl.sideSign;
  Object.assign(S.rally,{active:true,lastHit:'C',hitter:'CPU Left',bounces:1,serveState:0,shots:2});S.phase='rally';S.simT=2;S.rally.bounceT=1;
  Object.assign(pl,{x:sx*4.1,z:.62,vx:0,vz:0,target:[sx*6.4,.62],react:0});
  let max=0;for(let f=0;f<150;f++){const px=pl.x,pz=pl.z;Q.movePlayers(1/60);max=Math.max(max,Math.hypot(pl.x-px,pl.z-pz));if(Math.abs(pl.x)>4.7&&Math.abs(pl.x)<5.3)assert(Q.gateBody(pl.z));}
  assert(Math.abs(pl.x)>6.2);assert(max<.23);
 });
}
// Ball really crosses the opening / sidewall, then the assisted player runs
// through the gate and hits a legal return. No direct player/ball teleport after setup.
for(const sx of [-1,1])for(const z of [.62,1.5])test('outside save '+sx+' '+(z===.62?'door':'over sidewall'),()=>{
 const c=load(html,[390,844],true),P=c.__padel,Q=c.__qa,S=P.S;
 P.settings.side=sx>0?'right':'left';P.settings.controls='stick';P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed:42});P.setAuto(true);
 const pl=P.players.Player;Object.assign(pl,{x:sx*4.4,z:.62,vx:0,vz:0,yaw:Math.PI,target:null,react:0,cool:0,swing:0});
 Object.assign(P.players.Partner,{x:-sx*3,z:8,cool:20,react:20});for(const k of ['CPU Left','CPU Right']){P.players[k].cool=20;P.players[k].react=20;}
 Object.assign(S,{phase:'rally',simT:2});Object.assign(S.rally,{active:true,lastHit:'C',hitter:'CPU Left',bounces:1,serveState:0,shots:2,bounceT:1});
 Object.assign(P.ball,{x:sx*4.92,z,y:z===.62?1.9:3.15,vx:sx*1.2,vy:2,vz:1,px:null,out:false,spin:null,spinUsed:true});Q.replan();
 let hit=false,exit=false,escaped=false;
 for(let i=0;i<180&&S.phase==='rally';i++){
  if(Math.abs(pl.x)>5.3&&P.contactFit(pl,P.ball.x,P.ball.y,P.ball.z).res<=.10&&S.rally.lastHit==='C'&&!P.input.swingT)P.swing({x:0,power:.45,kind:'tap'});
  const px=pl.x,pz=pl.z;P.advance(1/60);assert(Math.hypot(pl.x-px,pl.z-pz)<.25);if(Math.abs(pl.x)>4.7&&Math.abs(pl.x)<5.3)assert(Q.gateBody(pl.z));
  if(Math.abs(pl.x)>5.3)exit=true;if(Math.abs(P.ball.x)>5)escaped=true;
  if(S.rally.hitter==='Player'){hit=true;break;}
 }
 assert(escaped&&exit&&hit,'failed to run out and return');
 let landed=false;const b={...P.ball};for(let f=0;f<800;f++){const ev=[];Q.stepBall(b,1/120,ev);assert(!b.out,'return out');if(ev.some(e=>e.t==='floor')){landed=b.z<0&&Math.abs(b.x)<5;break;}}
 assert(landed,'returned ball did not land in opponent court');
});
console.log(pass+' passed; '+fail+' failed');process.exitCode=fail?1:0;
