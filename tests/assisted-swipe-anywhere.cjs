// Run production pointer handlers in both phone orientations. This is a VM input
// test, not touchscreen latency, GPU rendering or human enjoyment certification.
const {load,read}=require('./headless-candidate.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),html=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):read('web/index.html');
let passed=0,failed=0;
for(const [w,h] of [[390,844],[844,390]]){
 const c=load(html,[w,h],true),P=c.__padel,S=P.S,stage=c.__testDOM.get('stage'),joy=c.document.getElementById('joy');
 const classes=new Set();joy.classList.add=x=>classes.add(x);joy.classList.remove=x=>classes.delete(x);
 let time=performance.now()+1000,arr=[],canvasReads=0;
 const swipeCanvas=c.document.getElementById('swipeFx'),getContext=swipeCanvas.getContext;swipeCanvas.getContext=function(...args){canvasReads++;return getContext.apply(this,args)};
 const emit=(type,x,y,dt,id=1)=>{for(const cb of stage.handlers.get(type)||[])cb({type,clientX:x,clientY:y,timeStamp:time+dt,pointerId:id,preventDefault(){},target:stage});};
 function init(auto=true){time+=1000;Object.assign(P.GS(),{id:null,mode:null});Object.assign(P.input,{joyId:null,swId:null,mx:0,mz:0,steer:false});P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed:42});P.setAuto(auto);S.phase='rally';S.rally.swings=0;P.input.swingT=0;S.hc=null;P.players.Player.swing=0;P.settings.controls='stick';classes.clear();}
 function test(label,fn){try{fn();console.log('PASS',w+'x'+h,label);passed++}catch(e){console.error('FAIL',w+'x'+h,label,e.message);failed++}}
 const sy=h*.55;
 for(const x of [w*.2,w*.75]){
  const side=x<w*.45?'left':'right';
  test(side+' fast upward swipe aims rather than steers',()=>{init();emit('pointerdown',x,sy,0);emit('pointermove',x+35,sy-80,80);emit('pointerup',x+35,sy-80,100);assert.equal(P.input.aim.kind,'flick');assert(P.input.aim.x>0);assert.equal(S.rally.swings,1);assert(!P.input.steer);assert(!classes.has('active'));arr.push(P.input.aim.x);});
  test(side+' downward swipe lobs',()=>{init();emit('pointerdown',x,sy,0);emit('pointermove',x,sy+80,90);emit('pointerup',x,sy+80,110);assert.equal(P.input.aim.kind,'lob');assert.equal(S.rally.swings,1);assert(!classes.has('active'))});
  test(side+' short tap hits without movement',()=>{init();emit('pointerdown',x,sy,0);emit('pointerup',x,sy,90);assert.equal(S.rally.swings,1);assert(!P.input.steer);assert(!classes.has('active'))});
  // Left half: since d239de8 (owner asked for left-thumb movement in swipe play) the left thumb is a visible stick
  // that steers at once; flicks and taps there are still shots (checked above). Right half: hidden hold-then-drag.
  if(side==='left') test(side+' hold then drag steers with the visible left stick',()=>{init();emit('pointerdown',x,sy,0);assert(classes.has('active'));emit('pointermove',x+55,sy,360);assert(P.input.mx>.9);assert(P.input.steer);emit('pointerup',x+55,sy,440);assert.equal(P.input.mx,0);assert(!P.input.steer);assert(!classes.has('active'));assert.equal(S.rally.swings,0)});
  else test(side+' hold then drag steers without joystick drawing',()=>{init();emit('pointerdown',x,sy,0);assert(!P.input.steer);emit('pointermove',x+55,sy,360);assert(P.input.mx>.9);assert(P.input.steer);assert(!classes.has('active'));emit('pointerup',x+55,sy,440);assert.equal(P.input.mx,0);assert(!P.input.steer);assert.equal(S.rally.swings,0)});
  test(side+' coalesced swipe with no move event is still a shot',()=>{init();emit('pointerdown',x,sy,0);emit('pointerup',x,sy-85,90);assert.equal(P.input.aim.kind,'flick');assert.equal(S.rally.swings,1)});
  test(side+' cancelled tap cannot swing',()=>{init();emit('pointerdown',x,sy,0);emit('pointercancel',x,sy,80);assert.equal(S.rally.swings,0);assert(!P.input.steer)});
 }
 test('assisted swipes do not draw the full-screen touch canvas',()=>{init();canvasReads=0;emit('pointerdown',w*.75,sy,0);emit('pointermove',w*.75,sy-80,90);P.advance(1/60);emit('pointerup',w*.75,sy-80,110);assert.equal(canvasReads,0)});
 test('same flick direction from either half',()=>assert.equal(arr[0],arr[1]));
 test('manual mode keeps its left drag and visible stick',()=>{init(false);emit('pointerdown',w*.2,sy,0);emit('pointermove',w*.2+55,sy,90);assert(P.input.mx>.9);assert(classes.has('active'));emit('pointerup',w*.2+55,sy,110);assert(!classes.has('active'));assert.equal(S.rally.swings,0);});
}
console.log(`${passed} passed; ${failed} failed`);process.exitCode=failed?1:0;
