// Production serve controls and diagonal-box geometry. VM, not physical phone/GPU.
const {load,read,THREE}=require('./headless-candidate.cjs'),assert=require('node:assert/strict');
const html=read('web/index.html');let passed=0,failed=0;
function test(n,f){try{f();console.log('PASS',n);passed++}catch(e){console.error('FAIL',n,e.stack);failed++}}
for(const [w,h,touch] of [[390,844,true],[844,390,true],[1280,720,false]]){
 const c=load(html,[w,h],touch),P=c.__padel,Q=c.__qa,S=P.S,stage=c.document.getElementById('stage');
 let time=performance.now()+1000;
 const click=id=>{for(const cb of c.document.getElementById(id).handlers.get('click')||[])cb({});};
 const key=k=>{for(const type of ['keydown','keyup'])for(const cb of c.__testWindowHandlers.get(type)||[])cb({key:k,repeat:false,preventDefault(){},target:{tagName:'BODY'}});};
 const point=(x,z)=>{Q.setCamera(true);Q.camera.updateMatrixWorld(true);const v=new THREE.Vector3(x,0,z).project(Q.camera);return [(v.x+1)*w/2,(1-v.y)*h/2];};
 const emit=(type,x,y,dt)=>{for(const cb of stage.handlers.get(type)||[])cb({type,clientX:x,clientY:y,timeStamp:time+dt,pointerId:1,target:stage,preventDefault(){}})};
 function init(sx,side='left',server='Player',auto=true){time+=1000;P.settings.controls='stick';P.settings.formation='standard';P.settings.side=side;P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed:42});P.setAuto(auto);Object.assign(P.GS(),{id:null,mode:null});Object.assign(P.input,{joyId:null,swId:null,mx:0,mz:0,steer:false,tap:false});Object.assign(S,{phase:'serveWait',server,serveX:sx,toss:null,serveStart:time-500,paused:false,autoServe:3.2});Q.placeForServe();P.ball.y=.8;}
 function toss(){S.toss={t:.78};P.ball.y=.8;}
 for(const sx of [-1,1]){
  const lbl=w+'x'+h+' side '+sx;
  test(lbl+' T/body/wide choose correct diagonal, centre line is legal',()=>{init(sx);for(const [k,m] of [['t',.55],['body',2.5],['wide',4.35]]){key({t:'1',body:'2',wide:'3'}[k]);assert.equal(S.serveAim.x,-sx*m);assert.equal(S.servePreset,k);assert(Q.inBox({x:S.serveAim.x,z:-5.6}));}assert(Q.inBox({x:0,z:-6.95}));assert(Q.inBox({x:sx*.024,z:-5}));assert(!Q.inBox({x:sx*.03,z:-5}));assert(!Q.inBox({x:0,z:-7.03}));});
  test(lbl+' selected T survives vertical swipe in either half including manual mode',()=>{for(const auto of [true,false])for(const wx of [-2,2]){init(sx,'left','Player',auto);key('1');toss();const [x,y]=point(wx,8);emit('pointerdown',x,y,0);emit('pointermove',x,y-45,50);assert.equal(S.phase,'serveWait');emit('pointerup',x,y-90,100);assert.equal(S.phase,'humanServe');assert.equal(S.serveAim.x,-sx*.55);}});
  test(lbl+' final free-swipe direction reaches middle and wide',()=>{for(const dir of [1,-1]){init(sx);toss();let [x,y]=point(0,8),dx=sx*dir*120;emit('pointerdown',x,y,0);emit('pointermove',x,y-35,30);assert.equal(S.phase,'serveWait');emit('pointermove',x+dx,y-65,75);emit('pointerup',x+dx,y-80,100);assert.equal(S.phase,'humanServe');assert(dir===1?Math.abs(S.serveAim.x)<.15:Math.abs(S.serveAim.x)>4.7);}});
  test(lbl+' coalesced swipe is accepted, cancelled swipe never serves',()=>{init(sx);toss();let [x,y]=point(0,8);emit('pointerdown',x,y,0);emit('pointerup',x,y-85,90);assert.equal(S.phase,'humanServe');init(sx);toss();[x,y]=point(0,8);emit('pointerdown',x,y,0);emit('pointermove',x,y-85,70);emit('pointercancel',x,y-85,90);assert.equal(S.phase,'serveWait');assert(S.toss);});
  for(const side of ['left','right'])for(const server of ['Player','Partner']){
   test(lbl+' '+side+' '+server+' Australian retains chosen side and legal server/receiver',()=>{init(sx,side,server);const receiver=['CPU Left','CPU Right'].map(k=>Array.from(P.players[k].target));const mate=P.players[server==='Player'?'Partner':'Player'],srv=P.players[server];click('serveFormationToggle');assert.equal(P.settings.formation,'australian');assert(Math.abs(mate.target[0]-mate.home[0])<.15,'net partner on his own side');/* integration: shared formation engine keeps the normal net spot (2.4) when no crossover is needed */assert.equal(mate.target[1],3.6);assert.equal(srv.target[0],sx*(Math.sign(srv.home[0])!==sx?.85:2.4));assert.equal(srv.target[1],7.6);assert.deepEqual(['CPU Left','CPU Right'].map(k=>Array.from(P.players[k].target)),receiver);click('serveFormationToggle');assert.equal(mate.target[0],-sx*2.4);assert.equal(srv.target[0],sx*2.4);});
  }
 }
 test(w+'x'+h+' partner crossover runs into position before tossing (no position snap)',()=>{init(-1,'left','Partner');const srv=P.players.Partner;srv.x=3.5;srv.z=5;click('serveFormationToggle');P.input.tap=true;let prior={x:srv.x,z:srv.z},tossed=false;for(let i=0;i<240;i++){P.advance(1/60);assert(Math.hypot(srv.x-prior.x,srv.z-prior.z)<.22);prior={x:srv.x,z:srv.z};if(S.toss){assert(Math.hypot(srv.x+.85,srv.z-7.6)<.3);tossed=true;break;}}assert(tossed);});
}
const c=load(html),P=c.__padel,Q=c.__qa,S=P.S;
P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed:42});
for(const sx of [-1,1]){
 let med={};
 for(const [key,m] of [['t',.55],['body',2.5],['wide',4.35]]){
  const xs=[];let good=0,first=0;
  for(let n=0;n<100;n++){Q.RNG.seed(500+n);Object.assign(S,{server:'Player',serveX:sx,phase:'serveWait',tossY:.82,faults:0});Q.placeForServe();Object.assign(P.players.Player,{x:sx*2.4,z:7.6});S.serveAim.x=-sx*m;S.serveAim.z=-5.6;P.input.aim={power:.35};Q.doServe();let b={...P.ball};for(let f=0;f<500;f++){let ev=[];Q.stepBall(b,1/120,ev);if(ev.some(e=>e.t==='floor')){first++;xs.push(-sx*b.x);if(b.z<0&&Q.inBox(b))good++;break;}}}
  xs.sort((a,b)=>a-b);med[key]=xs[Math.floor(xs.length/2)];console.log('BOUNCE',sx,key,'sample',first,'in diagonal box',good,'median x',med[key]?.toFixed(2));
 }
 test('sample '+sx+' T closer to centre than body or wide',()=>{assert(med.t<1.1&&med.t>0);assert(med.body>med.t+1.2);assert(med.wide>med.body+1.2);});
}
console.log(passed+' passed; '+failed+' failed');process.exitCode=failed?1:0;
