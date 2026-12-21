const assert=require('node:assert/strict');
const {load,read}=require('./headless-candidate.cjs');
const html=process.argv[2] ? require('fs').readFileSync(process.argv[2],'utf8') : read('web/index.html');
function setup(w,h){
 const c=load(html.replace('window.__padel = {','window.__extra = {fx,fxDraw,fxAdd,stickTick,tickEffects};window.__padel = {'),[w,h],true);
 const P=c.__padel; P.settings.controls='stick';P.settings.auto=false;
 P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'',seed:11});
 P.S.phase='rally'; P.input.swingT=0; P.input.tap=false;
 const handlers=c.__testDOM.get('stage').handlers;
 let pid=0,t=performance.now();
 const fire=(type,x,y)=>{ for(const f of handlers.get(type)||[])f({type,clientX:x,clientY:y,pointerId:pid,pointerType:'touch',isPrimary:true,timeStamp:t+=5}); };
 const gesture=(x,px,move=true,cancel=false)=>{pid++;P.input.swingT=0;P.input.tap=false;fire('pointerdown',x,h*.62);if(move)fire('pointermove',x+px,h*.62);const mx=P.input.mx;fire(cancel?'pointercancel':'pointerup',x+px,h*.62);return {mx,swing:P.input.swingT>0||P.input.tap};};
 return {c,P,gesture};
}
let checks=0;const check=(fn)=>{fn();checks++};
for(const [w,h] of [[844,390],[390,844]]){
 const {c,P,gesture}=setup(w,h);
 for(const side of [.2,.8]){
  const x=w*side;
  check(()=>{let r=gesture(x,12); assert(r.mx>.05&&!r.swing,JSON.stringify({w,side,r}));});
  check(()=>{let r=gesture(x,34); assert(r.mx>.95&&!r.swing);});
  check(()=>{let r=gesture(x,8); assert(r.mx===0&&r.swing);});
  check(()=>{let r=gesture(x,34,false); assert(!r.swing,'missing move must not turn drag into swing');});
  check(()=>{let r=gesture(x,34,true,true);assert(!r.swing&&!P.input.steer&&P.input.mx===0);});
 }
 c.devicePixelRatio=1.375;const fx=c.__extra;const canvas=c.document.getElementById('swipeFx');let cw=0,ch=0,resize=0,draw=0;
 Object.defineProperties(canvas,{width:{get:()=>cw,set:v=>{cw=Math.trunc(v);resize++;}},height:{get:()=>ch,set:v=>{ch=Math.trunc(v);resize++;}}});
 canvas.getContext=()=>({setTransform(){},clearRect(){draw++},beginPath(){},moveTo(){},lineTo(){},stroke(){}});
 fx.fx.pts.length=0;fx.fxAdd(1,2);fx.fxAdd(3,4);
 fx.fxDraw();const n=resize;for(let i=0;i<30;i++)fx.fxDraw();
 check(()=>assert.equal(resize,n,'fractional DPR repeatedly resized canvas'));
 c.innerHeight+=11;fx.fxDraw();check(()=>assert.equal(ch,Math.round(c.innerHeight*1.375),'height-only viewport change not applied'));
 const d=draw;fx.stickTick();check(()=>assert.equal(draw,d,'simulation step must not repaint gesture canvas'));
}
for(const t of [.1,.2,.5]){
 const {c,P}=setup(844,390);P.S.hitstop=t;P.S.slowmo=t;
 for(let i=0;i<Math.round(t*120);i++)c.__extra.tickEffects(1/120);
 check(()=>{assert.equal(P.S.hitstop,0,'hitstop must expire on exact tick');assert.equal(P.S.slowmo,0);assert.equal(P.timeScale(),1)});
}
console.log('PASS',checks,'manual gesture, drawing and timer invariants (renderer-free)');
