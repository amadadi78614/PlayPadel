// Acceptance checks for the experimental outside-play build. Intentionally fails
// until contact occlusion and the after-rally return path are corrected.
// Tests production simulation/contact code; the renderer is mocked.
const {load,read}=require('./headless-candidate.cjs');
const assert=require('node:assert/strict');
const c=load(read('web/index.html'),[390,844],true,'?outside=1');
const P=c.__padel,Q=c.__qa,S=P.S;
assert(Q.OUTSIDE_PLAY);
let failed=0,passed=0;
function check(name,fn) {
  try { fn(); console.log('PASS',name); passed++; }
  catch(e) { console.log('FAIL',name,':',e.message); failed++; }
}
function setup() {
  P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp([.3,.5]),label:'outside adversarial QA',seed:21});
  Object.assign(S.rally,{active:true,lastHit:'C',hitter:'CPU Left',bounces:1,serveState:0,shots:2});
  S.phase='rally'; S.simT=2; S.rally.bounceT=1;
  const p=P.players.Player; const hand=p.mesh.lefty?-1:1;
  for(const [key,m] of Object.entries(P.players)) if(key!=='Player') {m.x=0;m.cool=1;}
  Object.assign(p,{yaw:Math.PI,cool:0,vx:0,vz:0});
  return {p,hand};
}
function swingAt(px,pz,x,y,z) {
  const {p,hand}=setup();Object.assign(p,{x:px*hand,z:pz});
  Object.assign(P.ball,{x:x*hand,y,z,vx:0,vy:0,vz:0,px:null,out:false});
  P.input.swingT=.2;P.input.aim={x:0,power:.5,kind:'auto'};P.input.quality='perfect';
  const fit=P.contactFit(p,P.ball.x,P.ball.y,P.ball.z);assert(fit.res<.1,'fixture must be at contact');
  Q.tryHits();return S.rally.lastHit==='P';
}
check('outside ball cannot be hit through solid side glass from inside',()=>{
  assert.equal(swingAt(4.65,7,5.329,1.217,6.251),false,'a hit was accepted across the glass');
});
check('outside ball cannot be hit through solid mesh from inside',()=>{
  assert.equal(swingAt(4.65,4,5.329,1.217,3.251),false,'a hit was accepted across the mesh');
});
check('same-side exterior shot remains possible',()=>{
  assert.equal(swingAt(6.05,2.8,6.729,1.217,2.051),true);
});
check('player returning for serve must not teleport across the glass',()=>{
  const {p,hand}=setup();P.setAuto(true);
  Object.assign(p,{x:6.5*hand,z:.62,vx:0,vz:0,target:[2.4*hand,7.6]});
  S.phase='serveWait';S.server='Player';S.serveX=hand;
  const [x,z]=[p.x,p.z];Q.movePlayers(1/60);
  const d=Math.hypot(p.x-x,p.z-z);assert(d<=.2,`moved ${d.toFixed(3)} m in 16.7 ms`);
});
console.log(`${passed} passed; ${failed} failed; simulated contact and recovery only.`);
process.exitCode=failed?1:0;
