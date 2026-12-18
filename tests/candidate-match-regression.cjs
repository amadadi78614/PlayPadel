// Paired seeded full-match simulation with production logic; no GPU or real input latency.
const {load,read}=require('./headless-candidate.cjs');
const assert=require('node:assert/strict'),fs=require('fs');
const base=load(fs.readFileSync(process.argv[2],'utf8')), after=load(read('web/index.html'));
const bands={club:[.12,.38],regional:[.3,.58],pro:[.7,.95]};
function run(c,level,policy,auto,seed,fps) {
  const P=c.__padel,Q=c.__qa,S=P.S; Q.RNG.seed(seed);
  // Identical opponent roster and player progression for each run.
  const opp=P.makeOpp(bands[level]);opp.ratings=[(bands[level][0]+bands[level][1])/2,(bands[level][0]+bands[level][1])/2];
  opp.styles=['allround','defender'];opp.name='QA';opp.looks.forEach(k=>k.hand='R');
  P.startMatch({mode:'quick',partner:'sipho',games:3,opp,label:'QA',seed});P.setAuto(auto);
  let t=0, next=0, last='',aim=0;
  P.setStepHook(()=>{t+=1/120;if(S.phase==='serveWait'&&S.server==='Player')P.input.tap=true;
    if(S.phase!=='rally') {P.input.mx=P.input.mz=0;return}
    const h=S.hc, me=P.players.Player;
    if(!auto){const tx=h?h.x-.35:me.home[0],tz=h?h.z+.25:7.5,dx=tx-me.x,dz=tz-me.z,d=Math.hypot(dx,dz);P.input.mx=d>.15?dx/Math.max(d,.6):0;P.input.mz=d>.15?dz/Math.max(d,.6):0;}
    const key=S.rally.shots+':'+S.rally.lastHit;
    if(policy==='spammer' && t>=next){next=t+.25;P.swing({x:0,power:.45,kind:'auto'})}
    if(policy!=='spammer' && h && S.rally.lastHit==='C' && last!==key && h.ttc<= (policy==='beginner'?.19:policy==='intermediate'?.14:.1)){last=key;aim=(seed%5-2)*.15;P.swing({x:aim,power:.45,kind:'auto'})}
    if(S.rally.lastHit==='P')last='';
  });
  let sim=0;while(P.inMatch() && sim<1800){P.stepFrame(1/fps);sim+=1/fps;
    assert([P.ball.x,P.ball.y,P.ball.z,...Object.values(P.players).flatMap(p=>[p.x,p.z])].every(Number.isFinite),'nonfinite game state');}
  P.setStepHook(null);assert(S.settled && ['menu','done'].includes(S.phase),'match stalled');
  const seq=S.pointLog.map(p=>[p.winner,p.reason,p.shots,p.ending]);
  return {score:[S.gP,S.gC],seq,points:S.stats.ptsWon+S.stats.ptsLost};
}
let n=0,pts=0;for(const level of Object.keys(bands))for(const policy of ['spammer','beginner','intermediate','expert'])for(const auto of [false,true])for(let i=0;i<Number(process.env.PAIR_SEEDS||1);i++){
 const seed=805+i, fps=i?30:60;const a=run(base,level,policy,auto,seed,fps),b=run(after,level,policy,auto,seed,fps);
 assert.equal(JSON.stringify(a),JSON.stringify(b),`outcome regression ${level} ${policy} ${auto} ${seed}`);n++;pts+=a.points;
 console.log(level,policy,auto?'auto':'manual',seed,b.score.join('-'),b.points,'matched');
}
console.log('PASS',n,'paired matches;',pts,'identical point outcomes (',pts*2,'total points simulated)');
