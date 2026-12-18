const assert = require('node:assert/strict');
const { load, read, THREE } = require('./headless-candidate.cjs');
const c = load(read('web/index.html')), Q = c.__qa, P = c.__padel;
const v = new THREE.Vector3(), pos = new THREE.Vector3(), look = new THREE.Vector3();
let frames = 0, tested = 0, maxX = 0, maxY = 0;
for (const [w,h] of [[320,568],[360,800],[390,844],[414,896],[768,1024],[844,390],[1024,768],[1280,720],[1920,1080],[2560,1080]]) {
  for (const mode of ['behind','tv','high']) for (const y of [0,2.35,4,6,8]) {
    const fov=Q.courtCamera(pos,look,w/h,mode,y);
    const cam = new THREE.PerspectiveCamera(fov,w/h,.1,200); cam.position.copy(pos); cam.lookAt(look); cam.updateMatrixWorld(true);
    for(const x of [-5.25,5.25]) for(const z of [-10.25,10.25]) for(const y of [0,2.35]) {
      v.set(x,y,z).project(cam); assert(Math.abs(v.x)<=.91 && Math.abs(v.y)<=.86 && v.z<1, `${w}x${h} ${mode} ${v.toArray()}`);
      maxX=Math.max(maxX,Math.abs(v.x)); maxY=Math.max(maxY,Math.abs(v.y)); tested++;
    }
    frames++;
  }
}
let lobCases=0;
for(const aspect of [320/568,390/844,16/9,844/390]) for(const mode of ['behind','tv','high']) for(const x of [-4.8,0,4.8]) for(const z of [-9.8,0,9.8]) for(const y of [3,5,7]) {
 const fov=Q.courtCamera(pos,look,aspect,mode,y,x,z);
 const cam=new THREE.PerspectiveCamera(fov,aspect,.1,200);cam.position.copy(pos);cam.lookAt(look);cam.updateMatrixWorld(true);
 v.set(x,y,z).project(cam);assert(Math.abs(v.x)<.90&&Math.abs(v.y)<.85&&v.z<1);lobCases++;
}
console.log('Lob framing:',lobCases,'high-ball positions');
console.log('Camera:',frames,'configurations;',tested,'court corners; max NDC',maxX.toFixed(3),maxY.toFixed(3));
let n=0;for(let vx=-40;vx<=40;vx+=5) for(let vy=-40;vy<=40;vy+=5) for(let vz=-40;vz<=40;vz+=5) for(const squash of [0,.025,.095]) {
  Q.deformBall(Q.ballMesh,vx,vy,vz,squash);
  const s=Q.ballMesh.scale; assert(Number.isFinite(s.x*s.y*s.z)); assert(Math.abs(s.x*s.y*s.z-1)<1e-10);
  assert(Q.ballMesh.quaternion.toArray().every(Number.isFinite));n++;
}
console.log('Ball deformation:',n,'finite, volume-preserving states');
let collisions=0;for(const [axis,sign] of [['x',1],['x',-1],['z',1],['z',-1]]) for(const speed of [2,5,12,30]) for(const dt of [1/120,1/60,1/30]) {
  Q.resetBallFX();const b={x:axis==='x'?sign*4.96:0,y:1.2,z:axis==='z'?sign*9.96:7,vx:axis==='x'?sign*speed:0,vy:0,vz:axis==='z'?sign*speed:0,out:false};
  const events=[];Q.stepBall(b,dt,events);const e=events.find(e=>e.t==='wall');
  assert(e && e.kind==='glass' && e.axis===axis && e.imp===speed);
  assert(Q.FX.flashes.every(f=>!f.m.visible), 'prediction has no effects');
  Q.ballImpactEvents(events);const f=Q.FX.flashes.find(f=>f.m.visible);
  assert(f);assert(Math.abs(f.m.position[axis]-sign*(axis==='x'?4.975:9.975))<1e-8);
  assert(Math.abs(f.m.position.y-e.y)<1e-9);
  Q.resetBallFX();assert(Q.FX.flashes.every(f=>!f.m.visible));collisions++;
}
Q.ballImpactEvents([{t:'wall',kind:'mesh',axis:'x',imp:30,x:5,y:1,z:0}]);assert(Q.FX.flashes.every(f=>!f.m.visible));
Q.ballImpactEvents([{t:'floor',imp:6}]);assert(Q.FX.squash>0);
console.log('Glass:',collisions,'real collision events, no predictive or mesh false positives; floor/reset checks passed');
// Check that the actual render path places glow at the new position, including the first frame of a rally.
P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed:7});
P.ball.x=2;P.ball.y=1;P.ball.z=4;P.draw(1/60);
assert.deepEqual(Q.ballMesh.position.toArray(),[2,1,4]);
console.log('Render-independent draw path passed');
