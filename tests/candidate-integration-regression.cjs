// Paired simulation replay against the exact integrated commit HTML (CLI argument).
// Does not draw or measure GPU. Tests GAME outcomes, including deliberate misses.
const {load,read}=require('./headless-candidate.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const a=load(fs.readFileSync(process.argv[2],'utf8')), b=load(read('web/index.html'));
function run(c,seed,band,auto,pattern,policy){
 const P=c.__padel,S=P.S,Q=c.__qa;Q.RNG.seed(seed);
 const opp=P.makeOpp(band);opp.looks.forEach((x,i)=>x.hand=i===0?'L':'R');opp.styles=['allround','defender'];
 P.startMatch({mode:'quick',partner:'sipho',games:3,opp,label:'QA',seed});P.setAuto(auto);
 let t=0,last='',frames=0;
 P.setStepHook(()=>{t+=1/120;if(S.phase==='serveWait')P.input.tap=true;
  if(S.phase!=='rally')return;
  const h=S.hc,p=P.players.Player;
  if(!auto){const dx=(h?h.x-.3:p.home[0])-p.x,dz=(h?h.z+.3:7.5)-p.z,d=Math.hypot(dx,dz);P.input.mx=d>.15?dx/Math.max(d,.6):0;P.input.mz=d>.15?dz/Math.max(d,.6):0;}
  const k=S.rally.shots+':'+S.rally.lastHit;
  if(policy==='spam'&&frames%8===0)P.swing({x:0,power:.4,kind:'auto'});
  else if(h&&h.ttc<=(policy==='beginner'?.21:.11)&&last!==k&&S.rally.lastHit==='C'){last=k;P.swing({x:seed%2?.8:0,power:.4,kind:'auto'});}
  if(S.rally.lastHit==='P')last='';
 });
 let duration=0;while(P.inMatch()&&S.pointLog.length<8&&duration<220){const dt=pattern[frames++%pattern.length];P.stepFrame(dt);duration+=dt;assert([P.ball.x,P.ball.y,P.ball.z,...Object.values(P.players).flatMap(p=>[p.x,p.z,p.yaw??0])].every(Number.isFinite));}
 P.setStepHook(null);assert(S.pointLog.length>=8||S.settled,'no progress within test budget');
 return JSON.stringify(S.pointLog.map(p=>[p.winner,p.reason,p.shots,p.ending]));
}
let cases=0,points=0;
for(const [seed,band,auto,pattern,policy] of [
 [21,[.12,.38],true,[1/60],'beginner'],[805,[.30,.58],false,[1/30],'expert'],
 [83,[.70,.95],true,[1/120],'expert'],[91,[.30,.58],true,[1/60,1/30,1/144],'spam']]){
 const x=run(a,seed,band,auto,pattern,policy),y=run(b,seed,band,auto,pattern,policy);assert.equal(x,y);cases++;points+=JSON.parse(x).length;
 console.log('PASS',seed,policy,auto?'assisted':'manual',JSON.parse(x).length,'points');
}
console.log(cases,'paired scenarios;',points,'identical point outcomes');
