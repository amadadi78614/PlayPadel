// Real r149 GLBs with actual game update/draw and stage handler wiring in the
// renderer-free harness. Not a physical phone or a real browser pointer test.
const {load,read,THREE}=require('./headless-candidate.cjs');
const {rigs}=require('./candidate-rig.cjs');
const {loadRig}=require('./rig-assets.cjs');
const assert=require('node:assert/strict');
(async()=>{
  const c=load(read(process.env.TEST_HTML||'web/index.html'),[393,851],true,'');
  await rigs(c);
  for(const n of ['ready_athletic','shuffle_pos','shuffle_neg','backpedal','serve_procedural']){
    const clip=(await loadRig('a_'+n)).animations[0];clip.tracks=clip.tracks.filter(t=>!/\.(position|scale)$/.test(t.name));c.__qa.REAL.clips[n]=clip;
  }
  c.__qa.REAL.clips.idle=c.__qa.REAL.clips.ready_athletic;c.__qa.REAL.clips.idle.athleticReady=true;
  const P=c.__padel,stage=c.__testDOM.get('stage');
  let capture=null;
  stage.setPointerCapture=id=>{capture=id;};stage.hasPointerCapture=id=>capture===id;stage.releasePointerCapture=id=>{if(capture===id)capture=null;};
  function fire(type,id,x,y,primary=true) {
    const e={type,pointerId:id,pointerType:'touch',isPrimary:primary,clientX:x,clientY:y,timeStamp:performance.now(),button:0,preventDefault(){}};
    for(const h of stage.handlers.get(type)||[])h(e);
  }
  const start=()=>{P.settings.first='you';P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'',seed:11});};
  P.settings.players='real';
  for(const legacy of [false,true]){
    P.settings.controls=legacy?'pro':'stick'; P.settings.auto=legacy?'1':'0';
    // All three bodies and handedness combinations, plus a fresh-vs-legacy control state.
    for(const body of ['remy','josh','sophie'])for(const hand of ['R','L']){
      P.career.look.body=body;P.career.look.hand=hand;start();
      const p=P.players.Player,J=p.mesh.J;assert(J.real&&J.body===body);
      p.vx=p.vz=0;p.prep=null;p.split=p.swing=p.celebrate=0;p.holdBall=false;
      for(let i=0;i<20;i++)P.draw(1/60);
      assert(J.readyGroundApplied,body+' must start grounded');
      P.input.mx=.001;P.draw(1/60);
      assert(!J.readyGroundApplied&&!J.settledReady,'input before physics tick must release ready');
      P.input.mx=0;p.vz=.001;P.draw(1/60);
      assert(!J.readyGroundApplied&&!J.settledReady,'even low velocity must release ready');
      p.vz=0;
      // Before striking the serve the actual skinned player must obey a held drag.
      assert.equal(P.S.server,'Player');
      const sx=P.S.serveX,spx=sx*2.4;
      Object.assign(p,{x:spx,z:7.6,vx:0,vz:0,target:[spx,7.6]});
      P.draw(1/60);
      fire('pointerdown',21,100,500);fire('pointermove',21,100-sx*34,500);
      for(let i=0;i<18;i++){P.stepFrame(1/60);P.draw(1/60);}
      assert((spx-p.x)*sx>.6&&Math.abs(p.mesh.g.position.x-p.x)<1e-6,'pre-serve visual movement');
      assert.equal(P.S.phase,'serveWait');assert(!P.S.toss);
      fire('pointerup',21,100-sx*34,500);assert(!P.input.steer&&P.input.mx===0);
      // Serve using the actual game path, then hold a drag during a real rally.
      for(let i=0;i<240&&P.S.phase!=='rally';i++){if(P.S.phase==='serveWait'&&P.S.server==='Player')P.input.tap=true;P.advance(1/60);}
      assert.equal(P.S.phase,'rally','must serve before testing movement: '+JSON.stringify({phase:P.S.phase,server:P.S.server,x:p.x,z:p.z,serveX:P.S.serveX}));
      P.draw(1/60);P.draw(1/60); // consume the one-frame serve snapshot before sampling the visible rig
      const x=p.x,z=p.z,dir=x>0?-1:1;
      p.mesh.g.updateMatrixWorld(true);const hip=J.motion.legs[0].hip.getWorldPosition(new THREE.Vector3());
      // An old primary ID was stranded by missing terminal events.
      fire('pointerdown',31,100,500);fire('pointermove',31,100+dir*40,500);
      assert(P.input.steer);
      fire('pointerdown',32,100,500);fire('pointermove',32,100+dir*50,500);
      assert.equal(P.input.joyId,32,'new primary touch must replace stale ID');
      assert(P.input.mx*dir>.3);
      for(let i=0;i<18;i++){P.stepFrame(1/60);P.draw(1/60);}
      assert.equal(P.S.phase,'rally');assert((p.x-x)*dir>.10,'simulation drag not accepted');
      assert((p.mesh.g.position.x-x)*dir>.10,'visible body did not move');
      p.mesh.g.updateMatrixWorld(true);const hip2=J.motion.legs[0].hip.getWorldPosition(new THREE.Vector3());assert((hip2.x-hip.x)*dir>.06,'skinned hip did not move: '+JSON.stringify({before:hip.toArray(),after:hip2.toArray(),x,now:p.x,dir}));
      assert(!J.settledReady&&!J.readyGroundApplied);
      capture=null;fire('lostpointercapture',32,100,500);
      assert.equal(P.input.joyId,null);assert.equal(P.input.mx,0);assert(!P.input.steer);
      fire('pointerdown',33,100,500);fire('pointermove',33,100-dir*50,500);
      assert(P.input.mx*dir<-.3,'next drag after capture loss ignored');
      fire('pointercancel',33,100,500);assert.equal(P.input.joyId,null);assert(!P.input.steer);
      // Fast touch on the right previously became a shot and never moved in manual mode.
      if(!legacy){fire('pointerdown',34,290,500);fire('pointermove',34,290+dir*45,500);assert(P.input.steer&&P.input.mx*dir>.3,'right-side fast drag must steer, not flick');assert.equal(P.GS().mode,'move');fire('pointercancel',34,290,500);assert(!P.input.steer);}
      console.log('PASS',legacy?'legacy pro/auto':'default stick/manual',body,hand,'move',Math.hypot(p.x-x,p.z-z).toFixed(3),'m');
    }
  }
  console.log('PASS 12 real-rig input/settled/capture recovery cases');
})().catch(e=>{console.error(e);process.exitCode=1;});
