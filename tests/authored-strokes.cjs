const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),{loadRig}=require('./rig-assets.cjs'),assert=require('node:assert/strict');
(async()=>{
 const c=load(read('web/index.html'));await rigs(c);const Q=c.__qa,P=c.__padel,S=P.S;
 for(const n of ['serve_procedural','ready_athletic']){const clip=(await loadRig('a_'+n)).animations[0];clip.tracks=clip.tracks.filter(t=>! /\.(position|scale)$/.test(t.name));Q.REAL.clips[n==='ready_athletic'?'idle':n]=clip;}
 Q.REAL.clips.idle.athleticReady=true;
 P.settings.players='real';P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed:22});
 const cases=[['fore','fore','drive',false],['back','back','drive',false],['smash','over','smash',false],['back_slice','back','slice',false],['fore_volley','fore','drive',true],['back_volley','back','drive',true],['bandeja','over','bandeja',true],['vibora','over','vibora',true],['rulo','over','rulo',true]];
 let count=0,max=0,legacyFallbacks=0,legacyMax=0,serveCount=0,serveMax=0;
 for(const body of ['remy','josh','sophie'])for(const hand of ['R','L']){
  const p=P.players.Player;p.mesh=Q.makeRealPlayer({body,shirt:'#ff8a3d',racket:'#d8f23a',hand},1,null,0);const J=p.mesh.J;
  assert(J.padBank,'authored bank missing '+body);assert.equal(Object.keys(J.padBank.tracks).length,10);
  for(const [k,clip] of Object.entries(J.padBank.tracks)){assert(clip.validate());assert(clip.tracks.every(t=>t.name.endsWith('.quaternion')||t.name==='mixamorigHips.position'));assert(clip.duration>.5 && clip.duration<1.1);assert(J.padBank.arcs[k].length>=7);}
  const mir=hand==='L'?-1:1,yaw=Math.PI-.12;
  for(const [name,type,shotKind,isVolley] of cases)for(const legacy of [false,true]){
   const k='pad_'+name,A=(legacy?Q.VISUAL_CONTACT_ARCS[body][type]:J.padBank.arcs[k]).find(x=>Math.abs(x[0])<.0001);
   assert(A);p.x=.2;p.z=5;p.yaw=yaw;p.vx=p.vz=p.split=p.celebrate=0;p.prep=null;p.holdBall=false;p.swing=.17;p.cool=.35;p.swingType=type;p.visualServe=null;
   const bx=p.x+A[1]*mir*Math.cos(yaw)+A[3]*Math.sin(yaw),bz=p.z-A[1]*mir*Math.sin(yaw)+A[3]*Math.cos(yaw),by=A[2];
   S.phase='rally';S.rally.hitter='Player';S.rally.shots=2;S.simT+=1;S.lastKind=shotKind;
   p.visualHit={type,shotKind,isVolley,x:bx,y:by,z:bz,t:0,dyaw:0,lift:0,px:p.x,pz:p.z,yaw,simT:S.simT};Object.assign(P.ball,{x:bx,y:by,z:bz,out:false});
   const logic=[p.x,p.z,p.yaw,P.ball.x,P.ball.y,P.ball.z];P.draw(1/60);
   const e=J.racket.localToWorld(new THREE.Vector3(0,-.287,0)).distanceTo(Q.ballMesh.position);
   if(!legacy){assert.equal(J.cur,k,body+' '+hand+' '+name);assert(e<.075,body+' '+hand+' '+name+' centre gap '+e);count++;max=Math.max(max,e);}
   else {legacyFallbacks+=J.cur!==k;legacyMax=Math.max(legacyMax,e);assert(e<.13,body+' '+hand+' '+name+' shared arc gap '+e);}
   assert.deepEqual([p.x,p.z,p.yaw,P.ball.x,P.ball.y,P.ball.z],logic);
   // Next render must continue the selected strike rather than switch to predicted groundstroke.
   const kind=J.cur;Q.animateReal(p,1/60);assert.equal(J.cur,kind,'lost follow-through '+name);
  }
  const k='pad_serve',A=J.padBank.arcs[k].find(x=>Math.abs(x[0])<.0001);
  p.x=.2;p.z=8;p.yaw=yaw;p.swing=.32;p.cool=0;p.swingType='serve';p.visualHit=null;S.simT+=1;S.lastKind='serve';S.rally.shots=0;
  const x=p.x+A[1]*mir*Math.cos(yaw)+A[3]*Math.sin(yaw),z=p.z-A[1]*mir*Math.sin(yaw)+A[3]*Math.cos(yaw),y=A[2];p.visualServe={x,y,z,px:p.x,pz:p.z,yaw,simT:S.simT};Object.assign(P.ball,{x,y,z,out:false});
  P.draw(1/60);assert.equal(J.cur,k);const e=J.racket.localToWorld(new THREE.Vector3(0,-.287,0)).distanceTo(Q.ballMesh.position);assert(e<.075,'serve centre gap '+e);count++;max=Math.max(max,e);
  for(const toss of [.65,.75,.81855]){
   S.server='Player';S.phase='serveWait';S.tossY=toss;S.simT+=1;S.serveX=1;Q.placeForServe();S.tossY=toss;Q.doServe();
   P.draw(1/60);const e2=J.racket.localToWorld(new THREE.Vector3(0,-.287,0)).distanceTo(Q.ballMesh.position);
   assert(e2<.13,body+' '+hand+' actual serve gap '+e2);assert.equal(J.cur,k);serveMax=Math.max(serveMax,e2);serveCount++;
  }

 }
 assert.equal(legacyFallbacks,0,'reference contact targets must retain authored clips');
 console.log('PASS',count,'authored stroke/body/hand contacts; max gap',max.toFixed(4),'m; shared legacy contact targets max gap',legacyMax.toFixed(4),'m; actual serves',serveCount,'max gap',serveMax.toFixed(4),'m; legacy fallback',legacyFallbacks,'of',54,'; game state unmodified');
})().catch(e=>{console.error(e);process.exitCode=1});
