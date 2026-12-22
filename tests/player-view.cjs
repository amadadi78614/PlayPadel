// Real Three.js r149 projection/aim-ray checks. No browser/GPU or visual-quality claim.
const {load,read,THREE:T}=require('./headless-candidate.cjs');
const assert=require('node:assert/strict');
const html=read('web/index.html').replace('window.__padel = {','window.__cameraQA={playerCamera,serveCourtAt,playerFit,draw};window.__padel = {');
const V=(x,y,z)=>new T.Vector3(x,y,z);
function inside(p,c,desc){const q=p.clone().project(c);assert(Number.isFinite(q.x)&&Number.isFinite(q.y)&&Math.abs(q.x)<=1.00001&&Math.abs(q.y)<=1.00001&&q.z>=-1&&q.z<=1,desc+' '+q.toArray());}
for(const [w,h] of [[780,390],[393,850],[360,740],[1280,720]]){
 const c=load(html,[w,h],true,'?view=player'),P=c.__padel,Q=c.__qa,R=c.__cameraQA,cam=Q.camera;
 assert.equal(P.settings.cam,'player');
 P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'',seed:11});
 P.S.phase='serveWait';
 const keys=['Player','Partner','CPU Left','CPU Right'];
 for(const k of keys){let p=P.players[k];p.x=p.target[0];p.z=p.target[1];}
 let p=P.players.Player;
 const snap=mode=>{P.settings.cam=mode;Q.setCamera(true);cam.updateMatrixWorld(true);};
 const height=()=>h*(V(p.x,1.8,p.z).project(cam).y-V(p.x,0,p.z).project(cam).y)/2;
 P.S.phase='rally';P.ball.out=true;snap('behind');const old=height();snap('player');const next=height();
 assert(next>=old*1.25,'player view must be at least 25% larger in a service stance');
 console.log(w+'x'+h,'projection:',old.toFixed(1)+'px → '+next.toFixed(1)+'px ('+Math.round(next/old*100)+'%)');
 P.S.phase='serveWait';snap('player');
 for(let x of [-4.9,-.15,.15,4.9])for(let z of [-6.8,-3.5,-.15]){
   const v=V(x,0,z);inside(v,cam,'service box');const ndc=v.clone().project(cam);
   const hit=R.serveCourtAt({clientX:(ndc.x+1)*w/2,clientY:(1-ndc.y)*h/2});
   assert(hit&&hit.distanceTo(v)<1e-5,'projected tap must map back to court metres');
 }
 // Deterministic court, outside retrieval, low/fast balls, high lobs, wall rebounds.
 P.S.phase='rally';P.ball.out=false;
 for(let i=0;i<240;i++){
   let side=i%2?1:-1,ext=i%17===0;
   for(let j=0;j<keys.length;j++){let a=P.players[keys[j]];let s=j<2?1:-1;
     a.x=(j%2?1:-1)*(.5+4*Math.abs(Math.sin(i*.19+j)));
     a.z=s*(1+8.6*Math.abs(Math.cos(i*.17+j*.8)));
     if(ext&&j===0){a.x=side*8.6;a.z=.5;}
   }
   Object.assign(P.ball,{x:side*(ext?8.7:4.9*Math.abs(Math.sin(i*.7))),y:i%8===0?8.3:.1+2.5*Math.abs(Math.sin(i*.45)),z:9.9*Math.sin(i*.47),vx:side*16,vy:i%8===0?3:-6,vz:12*Math.cos(i*.47)});
   // Draw applies actual dolly safety and smoothing, rather than measuring just ideal target.
   R.draw(1/60);cam.updateMatrixWorld(true);
   for(const key of keys){let a=P.players[key];inside(V(a.x,0,a.z),cam,key+' feet');inside(V(a.x,2.45,a.z),cam,key+' head');}
   inside(V(P.ball.x,P.ball.y,P.ball.z),cam,'ball');
   assert(cam.position.z>=11.5&&cam.position.y>=3.75,'camera stays behind and above court glass');
 }
 console.log('  240 live frames: 4 player anchors + ball visible, including lobs and outside retrieval');
}
const normal=load(html,[1280,720],false);assert.equal(normal.__padel.settings.cam,'behind');
assert(html.includes('id="pauseCamera"')&&html.includes('data-v="player"'));
console.log('PASS: direct serve ray alignment, default unchanged, close camera option and 960 projection frames.');
