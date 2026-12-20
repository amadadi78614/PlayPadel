// Headless actual production stepBall + launchTo + rules + contact solver.
// The trajectory window is a proxy, not a claim about percentage of human returns.
const assert=require('node:assert/strict');
const {load,read}=require('./qa-fast-harness.cjs');
const cases=[{name:'drive',spin:null,speed:12,y:1.2},{name:'bandeja',spin:'slice',speed:12.5,y:2},{name:'vibora',spin:'vibora',speed:15,y:2},{name:'power',spin:'top',speed:16,y:1.1},{name:'lob',spin:null,speed:7,y:2.3}];
function run(file){
 const c=load(read(file)),q=c.__qa,P=c.__padel,out={};
 for(const spec of cases){
  let rows=[];
  for(const sz of [-3,-5,-8])for(const tz of [7,7.5,8,8.5,9,9.4])for(const x of [0,2]){
   Object.assign(P.ball,{x,y:spec.y,z:sz,vx:0,vy:0,vz:0,out:false,spin:spec.spin,spinUsed:false});
   q.launchTo(x,tz,(tz-sz)/spec.speed,false);
   const b={...P.ball};let floor=0,wall=false,wx=0,window=0,dist=0;
   for(let i=0;i<1000;i++){
    const es=[];q.stepBall(b,1/120,es);
    for(const e of es){if(e.t==='floor')floor++;if(e.t==='wall'&&e.axis==='z'&&e.kind==='glass'&&floor===1&&b.z>0){wall=true;wx=b.z;assert(b.vz<0,'reflection must reverse z');}}
    if(b.out||floor>=2||wall&&b.z<=0)break;
    if(wall){dist=Math.max(dist,wx-b.z);if(b.y>.28&&b.y<2.1&&wx-b.z>.2)window+=1/120;}
   }
   if(wall)rows.push({window,dist});
  }
  assert.equal(rows.length,36);
  const times=rows.map(a=>a.window).sort((a,b)=>a-b);
  out[spec.name]={n:rows.length,medianWindow:+((times[17]+times[18])/2).toFixed(3),dead:rows.filter(a=>a.window<.15).length,meanDist:+(rows.reduce((sum,a)=>sum+a.dist,0)/rows.length).toFixed(3)};
 }
 // Actual returns with human in an existing legal position. Script submits
 // a timed swing as the ball returns off glass; no teleports after launch.
 const hit=[];
 for(const spec of cases.slice(0,4))for(const z of [8.5,9,9.4]){
  P.settings.controls='stick';P.settings.auto='0';P.settings.first='you';P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'',seed:11});
  const p=P.players.Player;for(const a of Object.values(P.players))a.cool=20;
  Object.assign(p,{x:-.6,z,vx:0,vz:0,yaw:Math.PI,prep:null,cool:0});
  P.S.phase='rally';P.S.lvl.auto=false;Object.assign(P.S.rally,{active:true,lastHit:'C',hitter:'CPU Left',bounces:0,serveState:0,shots:1});P.S.lastKind=spec.name;
  Object.assign(P.ball,{x:0,y:spec.y,z:-5,vx:0,vy:0,vz:0,out:false,spin:spec.spin,spinUsed:false});
  q.launchTo(0,8.5,13.5/spec.speed,false);
  let wall=false,success=false;
  for(let i=0;i<500&&P.S.rally.active;i++){
   const es=[];P.S.simT+=1/120;q.stepBall(P.ball,1/120,es);
   if(es.some(e=>e.t==='wall'&&e.kind==='glass'&&e.axis==='z'&&P.S.rally.bounces===1&&P.ball.z>0))wall=true;
   q.rules(es);if(!P.S.rally.active)break;
   q.movePlayers(1/120);
   if(wall){P.input.swingT=.15;P.input.quality='good';P.input.aim={kind:'tap',x:0,power:.3};q.tryHits();
    if(P.S.rally.lastHit==='P'){success=true;break;}
   }
  }
  hit.push({shot:spec.name,z,wall,success});
 }
 const contra={hits:0,landed:0};
 for(let k=0;k<12;k++){
  P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.4,.5]),label:'',seed:40+k});P.setAuto(false);
  const p=P.players.Player;Object.assign(p,{x:-1.2+(k%3)*.3,z:7.4,vx:0,vz:0,yaw:Math.PI,target:null});
  Object.assign(P.S.rally,{active:true,lastHit:'C',hitter:'CPU Left',bounces:1,bounceT:-1,serveState:0,shots:4});P.S.phase='rally';P.S.simT=1;
  Object.assign(P.ball,{x:p.x-.55,y:1.15,z:8.3,vx:0,vy:-.4,vz:3.2,out:false,spin:null,spinUsed:true});
  P.input.swingT=P.input.contraT=1.5;P.input.aim={x:0,power:.4,kind:'auto'};q.tryHits();
  if(P.S.rally.lastHit!=='P'||P.S.lastKind!=='contrapared')continue;contra.hits++;
  for(let i=0;i<500;i++){const es=[];q.stepBall(P.ball,1/120,es);q.rules(es);
   if(es.some(e=>e.t==='floor')){if(P.ball.z<0&&Math.abs(P.ball.x)<5&&Math.abs(P.ball.z)<10)contra.landed++;break;}
   if(!P.S.rally.active)break;
  }
 }
 return {out,hit,contra};
}
const results=run('web/index.html');console.log(JSON.stringify(results,null,2));
assert(results.out.bandeja.medianWindow>=.48&&results.out.bandeja.dead===0,'slice defence window');
assert(results.out.vibora.medianWindow>=.49&&results.out.vibora.dead===0,'vibora defence window');
assert(results.hit.some(h=>h.success&&h.shot==='bandeja'),'must actually return a slice from glass');
assert(results.hit.some(h=>h.success&&h.shot==='vibora'),'must actually return a vibora from glass');
assert.equal(results.contra.hits,12);assert(results.contra.landed>=11,'contrapared must retain baseline accuracy');
if(process.env.BASELINE){const b=run(process.env.BASELINE);console.log('BASELINE',JSON.stringify(b,null,2));}
console.log('PASS legal glass flight windows and actual scripted contact opportunities');
