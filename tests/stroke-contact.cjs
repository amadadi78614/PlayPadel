// Run with node tests/stroke-contact.cjs. A linear track encodes clip time as X.
// Tests mixer timing and blending only, not racket geometry.
const fs=require('node:fs'), assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../src/parts/b_players.js','utf8');
const THREE=require('../web/three.min.js'), clamp=(v,a,b)=>Math.min(b,Math.max(v,a));
const {REAL_STRIKE,realPlay,animateReal}=require('node:vm').runInNewContext(
  source.match(/const REAL_STRIKE = .*?;/)[0]+'\n'+source.slice(source.indexOf('function realPlay'))+
  '\n;({REAL_STRIKE,realPlay,animateReal})',{THREE,clamp});
for(const hz of [20,30,60,90,120,144])for(const start of [.32,.17]){
let err=0,min=1;
for(const [swingType,k] of [['fore','fore'],['back','back'],['over','smash'],['serve','fore']]){
let root=new THREE.Object3D(),mixer=new THREE.AnimationMixer(root),J={act:{},mixer},p={mesh:{J,g:root},swingType};
for(const n of ['idle',k])J.act[n]=mixer.clipAction(new THREE.AnimationClip(n,2,[new THREE.NumberKeyframeTrack('.position[x]',[0,2],[0,n==='idle'?0:2])]));
realPlay(J,'idle',0);mixer.update(.2);
for(let s=start;s>.170001;s-=1/hz){p.swing=s;animateReal(p,1/hz)}
p.swing=.17;animateReal(p,1/hz);
err=Math.max(err,Math.abs(root.position.x-REAL_STRIKE[k])/J.act[k].timeScale*1000);min=Math.min(min,J.act[k].getEffectiveWeight());
}
assert.ok(Number.isFinite(err) && err < .01 && min > .999, JSON.stringify({hz,start,err,min}));
}