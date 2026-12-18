// Geometry validation, distinct from timing validation. Measures ball centre to actual racket face.
const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),assert=require('node:assert/strict');
const STR={fore:.90,back:1.10,smash:.76};
(async()=>{
 const c=load(read('web/index.html'));await rigs(c);const Q=c.__qa,P=c.__padel;
 let count=0;for(const body of ['remy','josh','sophie'])for(const hand of ['R','L']){
  const mesh=Q.makeRealPlayer({body,shirt:'#ff8a3d',racket:'#d8f23a',hand},1,null,0);
  const p={mesh,x:0,z:0,vx:0,vz:0,swing:0,cool:0,prep:null,split:0};
  for(const type of ['fore','back','over']){
   // A collision arrives without preparatory animation; even this must sample the right contact frame.
   p.visualHit={type,x:type==='fore'?-.65*(hand==='R'?1:-1):type==='back'?.65*(hand==='R'?1:-1):0,y:type==='over'?1.9:1.25,z:.55};p.swingType=type;p.swing=.17;p.cool=.35;
   Q.animateReal(p,1/60);mesh.g.updateMatrixWorld(true);
   const k=type==='over'?'smash':type;
   assert.equal(mesh.J.cur,k);assert(Math.abs(mesh.J.act[k].time-STR[k])<1e-8);
   const v=mesh.J.racket.localToWorld(new THREE.Vector3(0,-.287,0));
   assert(v.z>.25,body+' '+type+' must contact in front');
   if(type==='fore')assert(v.x*(hand==='R'?1:-1)<-.2);
   if(type==='back')assert(v.x*(hand==='R'?1:-1)>.2);
   if(type==='over')assert(v.y>1.80);
   count++;
  }
 }
 console.log('Strike sampling:',count,'body/hand/stroke combinations in front and correct side/height');
 // Recreate actual simulated hits across levels. Racket geometry is not a collision detector in
 // this game; report separation rather than claiming exact contact.
 P.settings.players='real';P.settings.auto='1';let n=0;
 const distances=[],before=[],by={},beforeBy={};
 const ellipseError=(M,hit)=>{M.g.updateMatrixWorld(true);const v=M.racket.worldToLocal(new THREE.Vector3(hit.x,hit.y,hit.z)),fy=v.y+.287,f=Math.max(1,Math.hypot(v.x/.13,fy/.135));return Math.hypot(v.x-v.x/f,fy-fy/f,Math.max(0,Math.abs(v.z)-.015))*Math.abs(M.racket.getWorldScale(new THREE.Vector3()).x);};
 c.__contactObserver=(M,hit,stage)=>{const error=ellipseError(M,hit);assert(Number.isFinite(error));if(stage==='before'){before.push(error);(beforeBy[hit.type]??=[]).push(error);}else{distances.push(error);(by[hit.type]??=[]).push(error);}};
 for(const [level,band] of [['club',[.12,.38]],['regional',[.30,.58]],['pro',[.70,.95]]]){
   Q.RNG.seed(21);const opp=P.makeOpp(band);opp.looks.forEach(x=>x.hand='R');opp.styles=['allround','defender'];P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp,label:level,seed:21});P.setAuto(true);
   let clock=0,next=0;P.setStepHook(()=>{clock+=1/120;if(P.S.phase==='serveWait'&&P.S.server==='Player')P.input.tap=true;
    const h=P.S.hc;if(P.S.phase==='rally'&&h&&h.ttc<=.12&&h.ttc>.065&&clock>=next){next=clock+.6;P.swing({x:0,power:.5,kind:'auto'});}});
   const seen=new Map();
   for(let i=0;i<60*100 && P.inMatch();i++){
     P.stepFrame(1/60);
     let changed=false;for(const p of Object.values(P.players))if(p.visualHit&&seen.get(p)!==p.visualHit)changed=true;
     if(!changed)continue;
     P.draw(1/60);
     for(const p of Object.values(P.players)) if(p.visualHit&&seen.get(p)!==p.visualHit){
      seen.set(p,p.visualHit); const hit=p.visualHit,J=p.mesh.J;if(!J.real)continue;
      n++;
     }
   }
   P.setStepHook(null);
 }
 const stat=a=>{a.sort((x,y)=>x-y);return{n:a.length,withinVisualBallRadius:a.filter(x=>x<=.11).length,median:+a[Math.floor(a.length/2)].toFixed(3),p95:+a[Math.floor(a.length*.95)].toFixed(3),max:+a.at(-1).toFixed(3)}};
 assert(n>10);assert.equal(before.length,distances.length);assert.equal(n,distances.length);
 console.log('Paired geometric contact error (metres), approximate racket ellipse:',JSON.stringify({before:{all:stat(before),...Object.fromEntries(Object.entries(beforeBy).map(([k,v])=>[k,stat(v)]))},after:{all:stat(distances),...Object.fromEntries(Object.entries(by).map(([k,v])=>[k,stat(v)]))}}));
})().catch(e=>{console.error(e);process.exitCode=1});
