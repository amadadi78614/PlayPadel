// Owner (S22, 21 Dec): "when I move my finger the player only catches up afterwards". Measures, with real pointer events
// through the game's own handlers (no renderer), how long after the thumb changes direction your player is running the
// new way. Node harness, no GPU or physical device. node tests/stick_reversal_latency.cjs [html] [--baseline old.html]
const assert=require('node:assert/strict'),fs=require('fs');const {load,read}=require('./qa-fast-harness.cjs');
const args=process.argv.slice(2),bi=args.indexOf('--baseline'),base=bi>=0?args[bi+1]:null;const file=args.find((a,i)=>!a.startsWith('--')&&(bi<0||i!==bi+1));
function measure(html,w,h,side){const c=load(html,[w,h],true),P=c.__padel,S=P.S,stage=c.__testDOM.get('stage');let t=performance.now(),id=7;
 stage.setPointerCapture=()=>{};stage.hasPointerCapture=()=>true;stage.releasePointerCapture=()=>{};
 const fire=(type,x,y)=>{t=Math.max(t+8,performance.now());for(const f of stage.handlers.get(type)||[])f({type,clientX:x,clientY:y,pointerId:id,pointerType:'touch',isPrimary:true,timeStamp:t,button:0,preventDefault(){}});};
 P.settings.first='them';P.settings.controls='stick';P.settings.auto='0';P.settings.cam='behind';
 P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'',seed:5});
 const me=P.players.Player,b=P.ball;me.x=0;me.z=6;me.vx=me.vz=0;
 Object.assign(b,{x:0,y:14,z:-8,vx:0,vy:0,vz:0,out:false});S.phase='rally';S.rally.active=true;S.rally.lastHit='P';   // a ball high on their side: the point stays live
 const x0=side==='left'?w*.25:w*.75,y0=h*.6,step=n=>{for(let i=0;i<n;i++)P.stepFrame(1/60);};
 fire('pointerdown',x0,y0);for(let i=1;i<=8;i++){fire('pointermove',x0+i*6,y0);step(1);}step(18);                 // run right
 const vRight=me.vx;let frames=0;                                                                                    // now turn: thumb goes back left
 for(let i=1;i<=24&&me.vx>-.5*Math.abs(vRight);i++){fire('pointermove',x0+48-i*5,y0);step(1);frames++;}
 const back=frames;fire('pointerup',x0,y0);step(10);const stopV=Math.hypot(me.vx,me.vz);
 return {vRight:+vRight.toFixed(2),reverseMs:Math.round(back/60*1000),stopAfterLift:+stopV.toFixed(2),phase:S.phase};}
const run=html=>{const r={};for(const [w,h,tag] of [[844,390,'landscape'],[390,844,'portrait']])for(const side of ['left','right'])r[tag+' '+side]=measure(html,w,h,side);return r;};
const now=run(file?fs.readFileSync(file,'utf8'):read('web/index.html'));console.log('NOW',JSON.stringify(now));
if(base){const b=run(fs.readFileSync(base,'utf8'));console.log('BEFORE',JSON.stringify(b));}
for(const [k,v] of Object.entries(now)){assert.equal(v.phase,'rally',k+' rally ended during the test');assert(v.vRight>3,k+' did not run right: '+v.vRight);
 assert(v.reverseMs<=100,k+': running the other way took '+v.reverseMs+' ms');assert(v.stopAfterLift<.2,k+': still moving after the thumb lifted');}
console.log('PASS your player follows a change of thumb direction within 100 ms on both sides, both orientations, and stops when you lift');
