// Real engine & scene geometry, renderer mocked. Opt-in via query string as in browser.
const {load,read,THREE}=require('./headless-candidate.cjs'),assert=require('node:assert/strict');
const html=read('web/index.html'),on=load(html,[390,844],true,'?outside=1'),off=load(html,[1280,720],false,'?outside=0');
const Q=on.__qa,P=on.__padel,S=P.S;assert(Q.OUTSIDE_PLAY);assert(!off.__qa.OUTSIDE_PLAY);
let checks=0;
function ball(x,y,z,vx,vz=0){return{x,y,z,vx,vy:0,vz,out:false,spin:null,spinUsed:true}}
for(const sx of [-1,1])for(const sz of [-1,1]){
 for(const [z,y,expected] of [[.6,1,'door'],[3,3.2,'side'],[3,1,'mesh'],[8,1,'glass'],[.6,2.5,'mesh']]){
  const b=ball(sx*4.94,y,sz*z,sx*10),ev=[];Q.stepBall(b,1/120,ev);
  assert.equal(ev[0]?.kind,expected,JSON.stringify({b,ev}));assert.equal(ev[0].t,expected==='door'||expected==='side'?'sideExit':'wall');checks++;
 }
 const b=ball(sx*4.94,1,sz*.6,sx*10),ev=[];off.__qa.stepBall(b,1/120,ev);assert(b.out&&ev.some(e=>e.t==='out'));checks++;
 const back=ball(0,4.4,sz*10.19,0,sz*10),e=[];Q.stepBall(back,1/120,e);assert(back.out&&e.some(x=>x.t==='out'));checks++;
 // A player cannot walk through solid glass but can go through an opening.
 let p={x:sx*4.6,z:sz*6,team:sz>0?'P':'C'};
 Q.moveThroughGate(p,sx*4.8,sz*6);assert.equal(Math.abs(p.x),4.7);
 // Approach, exit, chase, route back. Movement increments are bounded.
 const follow=(tx,tz)=>{let maxStep=0;for(let i=0;i<300;i++){const [x,z]=Q.gateWaypoint(p,tx,tz),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.03&&Math.hypot(p.x-tx,p.z-tz)<.04)break;const a=[p.x,p.z];Q.moveThroughGate(p,p.x+dx*Math.min(1,.075/Math.max(d,.001)),p.z+dz*Math.min(1,.075/Math.max(d,.001)));maxStep=Math.max(maxStep,Math.hypot(p.x-a[0],p.z-a[1]));if(Math.abs(p.x)>4.7&&Math.abs(p.x)<5.3)assert(Q.gateBody(p.z));}assert(Math.hypot(p.x-tx,p.z-tz)<.05,JSON.stringify(p));assert(maxStep<.10);};
 follow(sx*7.3,sz*5.5);follow(sx*3.5,sz*5.5);checks+=3;
 // Ray along actual rendered gate through all static geometry.
 Q.scene.updateMatrixWorld(true);const ray=new THREE.Raycaster(new THREE.Vector3(sx*4.6,1,sz*.62),new THREE.Vector3(sx,0,0),0,.85);
 const meshes=Q.scene.children.filter(m=>m.isMesh&&m.visible&&!m.isInstancedMesh);
 assert.equal(ray.intersectObjects(meshes,false).length,0,'opening contains rendered obstruction');checks++;
}
function setup(bounces,side){
 P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp([.3,.5]),label:'gate QA',seed:21});
 Object.assign(S.rally,{active:true,lastHit:side==='P'?'C':'P',hitter:side==='P'?'CPU Left':'Player',bounces,serveState:0,shots:2});S.phase='rally';S.simT=2;S.rally.bounceT=1;
 Object.assign(P.ball,{x:5.15,y:1.2,z:side==='P'?2:-2,vx:5,vy:-1,vz:0,out:false});
}
for(const side of ['P','C']){
 setup(1,side);Q.rules([{t:'sideExit',kind:'door'}]);assert(S.rally.active&&Q.legal(side));checks++;
 Q.rules([{t:'floor',imp:4}]);assert(!S.rally.active&&S.outcome.winner===(side==='P'?'C':'P'));checks++;
 setup(0,side);Q.rules([{t:'sideExit',kind:'side'}]);assert(!S.rally.active&&S.outcome.winner===side);checks++;
 setup(1,side);Q.rules([{t:'out'}]);assert(!S.rally.active&&S.outcome.winner===(side==='P'?'C':'P'));checks++;
}
// Exterior shot over the side enclosure back into the opponent's court (actual launch and physics).
setup(1,'P');Object.assign(P.ball,{x:6.25,y:1.3,z:2.8,vx:0,vy:0,vz:0,out:false});Q.launchTo(-1.5,-5,1.15,false);let landed=false;
for(let i=0;i<700;i++){const e=[];Q.stepBall(P.ball,1/120,e);assert(!P.ball.out,'return hit outer wall or out');if(e.some(x=>x.t==='floor')){assert(P.ball.z<0&&Math.abs(P.ball.x)<5);landed=true;break;}}assert(landed);checks++;
// Input-driven legal shot from the exterior, using the real contact model.
setup(1,'P');Q.rules([{t:'sideExit',kind:'side'}]);const human=P.players.Player;
Object.assign(human,{x:6.05,z:2.8,yaw:Math.PI,cool:0});
const hand=human.mesh.lefty?-1:1;
Object.assign(P.ball,{x:6.05+.679*hand,y:1.217,z:2.8-.749,vx:0,vy:0,vz:0,px:null,out:false});
P.input.swingT=.2;P.input.aim={x:0,power:.5,kind:'auto'};P.input.quality='perfect';
Q.tryHits();assert.equal(S.rally.lastHit,'P',JSON.stringify(P.contactFit(human,P.ball.x,P.ball.y,P.ball.z)));assert.equal(S.rally.hitter,'Player');assert.equal(human.x,6.05);checks++;
// Assisted movement plans toward an exterior interception on the player's side.
setup(1,'P');P.setAuto(true);const runner=P.players.Player,sgn=runner.sideSign;
Object.assign(runner,{x:sgn*4.6,z:.62,react:0,target:null});
Object.assign(P.ball,{x:sgn*6.6,y:1.2,z:2.8,vx:sgn*.2,vy:1,vz:0,px:null,out:false});
Q.plan();assert(runner.target && Math.abs(runner.target[0])>5,JSON.stringify(runner.target));checks++;
// Verify camera projects the run-off ball near the edges on desktop and mobile.
for(const aspect of [390/844,844/390,1280/720])for(const sign of [-1,1]){
 const pos=new THREE.Vector3(),look=new THREE.Vector3(),v=new THREE.Vector3(sign*8.6,1.2,3);
 const cam=new THREE.PerspectiveCamera(Q.courtCamera(pos,look,aspect,'behind',v.y,v.x,v.z),aspect,.1,200);cam.position.copy(pos);cam.lookAt(look);cam.updateMatrixWorld(true);
 v.project(cam);assert(Math.abs(v.x)<.9&&Math.abs(v.y)<.86);checks++;
}
console.log('PASS',checks,'door, wall, route, scoring, legal return and exterior framing assertions; all four openings');
