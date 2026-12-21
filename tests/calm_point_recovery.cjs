// Tests actual GLB skeletal poses with the game renderer stub; not a visual/device test.
const assert=require('node:assert/strict'),{load,read}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs');
(async()=>{
 const c=load(read('web/index.html'));await rigs(c);const P=c.__padel,Q=c.__qa,S=P.S;
 let cases=0,early=0,moving=0,late=0;
 for(const body of ['remy','josh','sophie'])for(const hand of ['R','L']){
  const m=Q.makeRealPlayer({body,hand,shirt:'#ff8a3d',racket:'#d8f23a'},1,null,0),J=m.J;
  const p={mesh:m,x:0,z:0,yaw:0,vx:0,vz:0,swing:0,cool:0,split:0,prep:null,celebrate:1,celeType:'win'};
  S.phase='between';for(let i=0;i<30;i++)Q.animateReal(p,1/60);
  assert.notEqual(J.cur,'cheer','ordinary point must not play cheer');
  p.vx=3;for(let i=0;i<20;i++)Q.animateReal(p,1/60);assert(['jog','side','shuffle_pos','shuffle_neg'].includes(J.cur),'point timer blocked locomotion');
  p.vx=0;p.celebrate=0;p.prep='fore';p.prepT=.4;p.cy=.4;S.phase='rally';
  for(let i=0;i<30;i++)Q.animateReal(p,1/60);
  early=Math.max(early,Math.abs(J.lift||0));assert(Math.abs(J.lift||0)<.015,'premature crouch');
  p.prepT=.04;p.vx=3;
  for(let i=0;i<30;i++)Q.animateReal(p,1/60);
  moving=Math.max(moving,Math.abs(J.lift||0));assert(Math.abs(J.lift||0)<.015,'moving player crouches');
  p.vx=0;for(let i=0;i<30;i++)Q.animateReal(p,1/60);
  late=Math.max(late,Math.abs(J.lift||0));assert(J.lift<-.10&&J.lift>=-.141,'imminent low ball must load knees gently');
  p.prep=null;for(let i=0;i<30;i++)Q.animateReal(p,1/60);assert(Math.abs(J.lift||0)<.015,'does not recover upright');
  p.celebrate=1;S.phase='over';Q.animateReal(p,1/60);assert.equal(J.cur,'cheer');assert.equal(J.act.cheer.loop,c.THREE.LoopOnce,'match celebration must not loop');
  cases++;
 }
 console.log('PASS',cases,'real rigs, both hands: no point cheer, movement during recovery, calm low-ball anticipation, one-shot match celebration; max early/moving/late crouch (m)',[early,moving,late].map(x=>x.toFixed(3)).join('/'));
})().catch(e=>{console.error(e);process.exitCode=1});
