// Test one-frame impact presentation using actual GLB skeletons and authored clips.
// Root pose and ball position are the same recorded simulation instant; live state
// must never be changed. All bodies, both hands, three strokes, two directions.
const {loadRig}=require('./rig-assets.cjs');
const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),assert=require('node:assert/strict');
(async()=>{
 const c=load(read('web/index.html'));await rigs(c);const ra=(await loadRig('a_ready_athletic')).animations[0];ra.athleticReady=true;c.__qa.REAL.clips.idle=ra;const P=c.__padel,Q=c.__qa,S=P.S;
 P.settings.players='real';P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed:21});
 const p=P.players.Player;let cases=0,maxError=0;
 for(const body of ['remy','josh','sophie'])for(const hand of ['R','L'])for(const type of ['fore','back','over'])for(const yaw of [Math.PI,Math.PI-.4]){
  p.mesh=Q.makeRealPlayer({body,shirt:'#ff8a3d',racket:'#d8f23a',hand},1,null,0);p.yaw=yaw;p.x=.2;p.z=5;p.vx=p.vz=0;p.swing=p.cool=p.split=0;p.prep=null;p.holdBall=false;p.celebrate=0;p.visualHit=null;p.visualServe=null;p.mesh.g.rotation.y=yaw;p.mesh.g.position.set(p.x,0,p.z);for(let i=0;i<30;i++)Q.animateReal(p,1/60);assert(p.mesh.J.readyGroundApplied);const x=p.x,z=p.z;
  const a=Q.VISUAL_CONTACT_ARCS[body][type].find(x=>x[0]===0),mir=hand==='L'?-1:1,lift=type==='over'?.15:-.13;
  const localX=a[1]*mir,localZ=a[3],bx=x+localX*Math.cos(yaw)+localZ*Math.sin(yaw),bz=z-localX*Math.sin(yaw)+localZ*Math.cos(yaw),by=a[2]+lift;
  S.phase='rally';S.rally.hitter='Player';S.simT=10;
  p.swing=.17;p.swingType=type;p.cool=.35;p.visualHit={type,x:bx,y:by,z:bz,t:0,dyaw:0,lift,px:x,pz:z,yaw,simT:S.simT};
  // A display update arrives after the fixed simulation has advanced.
  S.simT+=.018;p.x+=.08;p.z-=.04;p.yaw+=.05;Object.assign(P.ball,{x:bx+.07,y:by+.02,z:bz-.22,vx:3,vy:1,vz:-14,out:false});
  const logical=[p.x,p.z,p.yaw,P.ball.x,P.ball.y,P.ball.z];
  P.draw(1/60);assert.deepEqual(Q.ballMesh.position.toArray(),[bx,by,bz]);
  const center=p.mesh.J.racket.localToWorld(new THREE.Vector3(0,-.287,0)),err=center.distanceTo(Q.ballMesh.position);
  assert(err<.07,body+' '+hand+' '+type+' visual centre gap '+err);maxError=Math.max(maxError,err);
  assert.deepEqual([p.x,p.z,p.yaw,P.ball.x,P.ball.y,P.ball.z],logical);
  P.draw(1/60);assert.deepEqual(Q.ballMesh.position.toArray(),logical.slice(3));assert.equal(p.mesh.g.position.x,p.x);
  // A frame too late after the contact must not rewind the ball/player.
  p.visualHit={...p.visualHit,simT:S.simT-.15};P.draw(1/60);
  assert.deepEqual(Q.ballMesh.position.toArray(),logical.slice(3));assert.equal(p.mesh.g.position.x,p.x);
  cases++;
 }
 console.log('PASS',cases,'calibrated contact frames; both hands, 3 bodies, 3 strokes; max centre error',maxError.toFixed(4),'m; no simulation rewind');
})().catch(e=>{console.error(e);process.exitCode=1});
