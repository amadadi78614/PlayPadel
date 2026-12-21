// Deterministic source-integration test, no physical GPU claim.
const {load,read}=require('./headless-candidate.cjs');
const assert=require('node:assert/strict');
const html=read('web/index.html').replace('window.__padel = {','window.__clarityQA={QUAL,renderRatio,qualityRenderRatio,applyQuality,sampleRenderTiming,renderClarityInfo,Q_TIMING,SHARP_MOBILE};window.__padel = {');
function setup(query=''){
 const c=load(html,[800,400],true,query),P=c.__padel,Q=c.__clarityQA;
 c.devicePixelRatio=3;P.settings.quality='auto';let ratio=0,calls=0;
 P.renderer.setPixelRatio=v=>{ratio=v;calls++};P.renderer.getPixelRatio=()=>ratio;
 Q.applyQuality(query?'high':'medium');P.S.phase='rally';
 return {c,P,Q,get ratio(){return ratio},get calls(){return calls}};
}
let a=setup();assert.equal(a.ratio,2);assert.equal(a.Q.QUAL.high.dyn,false);
const shadowObj=a.P.renderer.shadowMap, shadowState=JSON.stringify(shadowObj);
for(let i=0;i<100;i++)a.Q.sampleRenderTiming(1/60);
assert.equal(a.ratio,2,'cannot reallocate during rally');assert.equal(a.Q.renderClarityInfo().pending,3);
a.P.S.phase='after';a.Q.sampleRenderTiming(1/60);assert.equal(a.ratio,2.25);assert.equal(JSON.stringify(shadowObj),shadowState,'no shadow change');
a.P.S.phase='rally';for(let i=0;i<400;i++)a.Q.sampleRenderTiming(1/30);
assert.equal(a.ratio,2.25,'slow rally never reallocates');assert.equal(a.Q.renderClarityInfo().pending,2);
a.P.S.phase='serveWait';a.P.S.toss=null;a.P.S.pendingServe=null;a.Q.sampleRenderTiming(1/60);assert.equal(a.ratio,2);
assert.equal(a.Q.renderClarityInfo().nativePercent,67);
assert.equal(a.Q.renderClarityInfo().timeScale,a.P.S.lvl.time);
let sharp=setup('?sharp=1');assert.equal(sharp.Q.SHARP_MOBILE,true);assert.equal(sharp.ratio,3,'native 2400x1200');
for(let i=0;i<200;i++)sharp.Q.sampleRenderTiming(1/20);
sharp.P.S.phase='after';sharp.Q.sampleRenderTiming(1/20);assert.equal(sharp.ratio,3,'explicit sharp comparison stays fixed');
assert(sharp.Q.renderRatio(sharp.Q.QUAL.high,1200,800)**2*1200*800<=3400000.01);
assert.equal(sharp.Q.renderClarityInfo().nativePercent,100);
console.log('PASS native 3x DPR at 800x400; measured frame windows tune auto 2→2.25→2; no rally reallocation, no shadow rebuild, fixed sharp A/B');
