// Tutorial progress must depend on player action, and finish on the results screen.
// Run in the simulated desktop and phone viewports (no real device/browser input).
const {load,read}=require('./headless-candidate.cjs'),assert=require('node:assert/strict');
const touch=process.argv[2]==='touch';
const c=load(read('web/index.html'),touch?[844,390]:[1280,720],touch),P=c.__padel,S=P.S;
P.startDrill('basics');P.frames(15,60);assert.equal(P.D().step,0);assert.equal(P.D().done,0);
P.startDrill('basics');let frames=0,swung=-1,steps=[];
function move(){
 const d=P.D(),p=P.players.Player;P.input.keys.clear();P.input.mx=P.input.mz=0;P.input.steer=false;
 if(!d.park)return;
 const dx=d.spot[0]-p.x,dz=d.spot[1]-p.z;
 if(touch){const n=Math.max(.1,Math.hypot(dx,dz));P.input.mx=dx/n;P.input.mz=dz/n;P.input.steer=true;}
 else {if(dx>.2)P.input.keys.add('d');else if(dx<-.2)P.input.keys.add('a');if(dz>.2)P.input.keys.add('s');else if(dz<-.2)P.input.keys.add('w');}
}
while(P.D().step===0&&frames<3000){move();P.stepFrame(1/60);frames++;}
assert.equal(P.D().step,1);move();
P.frames(35,60);assert.equal(P.D().step,1,'idle beginner should not advance');assert.equal(P.D().done,0);assert(P.D().miss>=3,'fixture should miss 3 feeds');assert(S.lvl.auto,'footwork assist did not enable');
while(P.inMatch()&&frames<60*240){
 const d=P.D();move();const a=['move','hit','aim','lob','glass'][d.step],h=S.hc;
 if(a&&a!=='move'&&S.phase==='rally'&&S.rally.lastHit==='C'&&h&&h.ttc<.16&&swung!==d.ball&&(a!=='glass'||d.glassHit)){
  swung=d.ball;
  if(touch&&a==='lob')P.flick(0,80,110);
  else if(touch&&a==='aim')P.flick(d.side*85,-70,110);
  else P.swing(a==='lob'?{x:0,power:0,kind:'lob'}:a==='aim'?{x:d.side,power:.5,kind:'flick'}:{x:0,power:.4,kind:'auto'});
 }
 const before=d.step;P.stepFrame(1/60);if(d.step!==before)steps.push(d.step);frames++;
}
assert.equal(P.D().step,5,'not all steps completed');assert.equal(c.__testDOM.get('result').hidden,false,'results screen missing');assert.equal(P.D().score,36);
console.log(JSON.stringify({touch,step:P.D().step,steps,attempts:P.D().ball,score:P.D().score,activeSeconds:Math.round(frames/60),idleHelp:true}));
