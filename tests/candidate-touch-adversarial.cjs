// Dispatch production pointer handlers in the renderer-independent VM.
// Not a physical touch/browser test; isolates game handler semantics.
const {load,read}=require('./headless-candidate.cjs'),assert=require('node:assert/strict');
const c=load(read('web/index.html'),[844,390],true),P=c.__padel,S=P.S;
const stage=c.__testDOM.get('stage'),emit=(type,x,y,t,id=1)=>{for(const cb of stage.handlers.get(type)||[])cb({type,clientX:x,clientY:y,timeStamp:t,pointerId:id,preventDefault(){},target:stage})};
let ok=0,fail=0;
function test(name,cb){try{cb();console.log('PASS',name);ok++}catch(e){console.log('FAIL',name,e.message);fail++;}}
function init(){P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp([.3,.5]),label:'touch QA',seed:66});S.phase='rally';S.rally.swings=0;P.input.swingT=0;S.hc=null;P.players.Player.swing=0;P.settings.controls='stick';}
const t=performance.now()+1000;
test('right tap fires one swing',()=>{init();emit('pointerdown',620,180,t);emit('pointerup',620,180,t+50);assert.equal(S.rally.swings,1)});
test('left tap fires one swing',()=>{init();emit('pointerdown',120,180,t+500);emit('pointerup',120,180,t+550);assert.equal(S.rally.swings,1)});
test('manual left drag moves and releases steering',()=>{init();P.setAuto(false);emit('pointerdown',120,180,t+1000);emit('pointermove',175,180,t+1100);assert(P.input.mx>.9);emit('pointerup',175,180,t+1110);assert.equal(P.input.mx,0);assert.equal(S.rally.swings,0)});
test('right downward swipe requests lob',()=>{init();emit('pointerdown',620,140,t+1500);emit('pointermove',620,220,t+1580);emit('pointerup',620,220,t+1600);assert.equal(P.input.aim.kind,'lob');assert.equal(S.rally.swings,1)});
test('cancelled right tap must not fire a swing',()=>{init();emit('pointerdown',620,180,t+2000);emit('pointercancel',620,180,t+2050);assert.equal(S.rally.swings,0,'cancelled gesture triggered a strike');});
test('cancelled manual left drag releases steering',()=>{init();P.setAuto(false);emit('pointerdown',120,180,t+2500);emit('pointermove',175,180,t+2580);emit('pointercancel',175,180,t+2610);assert.equal(P.input.mx,0);assert.equal(P.input.steer,false);assert.equal(S.rally.swings,0)});
test('cancelled right pre-serve tap must not start a toss',()=>{init();S.phase='serveWait';S.server='Player';S.serveStart=t+3000;S.toss=null;emit('pointerdown',620,180,t+3050);emit('pointercancel',620,180,t+3100);assert.equal(S.toss,null,'cancelled tap started a serve toss');});
console.log(ok+' passed; '+fail+' failed');process.exitCode=fail?1:0;
