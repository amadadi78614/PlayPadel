// Full single matches using production fixed-step simulation, synthetic input.
const {load,read}=require('./headless-candidate.cjs'),assert=require('node:assert/strict');
const profiles=[
 ['beginner','club',[.12,.38],true,.20,[1/30],false],
 ['intermediate','regional',[.30,.58],false,.15,[1/60,1/30,1/120],true],
 ['expert','pro',[.70,.95],true,.10,[1/120],true]
];
const [name,level,band,auto,timing,pattern,touch]=profiles[+process.argv[2]||0];
const c=load(read('web/index.html'),touch?[844,390]:[1280,720],touch),P=c.__padel,S=P.S,Q=c.__qa;
const seed=2931;Q.RNG.seed(seed);const opp=P.makeOpp(band);P.startMatch({mode:'quick',partner:'sipho',games:3,opp,label:level,seed});P.setAuto(auto);
let frames=0,time=0,next=0,key='',lastPoint=-1,lastProgress=0,maxRally=0;
P.setStepHook(()=>{
 if(S.phase==='serveWait')P.input.tap=true;
 if(S.phase!=='rally'){P.input.mx=P.input.mz=0;return;}
 const h=S.hc,p=P.players.Player;
 if(!auto){const dx=(h?h.tx:p.home[0])-p.x,dz=(h?h.tz:7.5)-p.z,d=Math.hypot(dx,dz);P.input.mx=d>.15?dx/Math.max(d,.6):0;P.input.mz=d>.15?dz/Math.max(d,.6):0;}
 if(S.rally.lastHit==='P')key='';
 const k=S.rally.shots+':'+S.rally.lastHit;
 if(h&&S.rally.lastHit==='C'&&h.ttc<=timing&&key!==k&&time>=next){key=k;next=time+.5;const a={x:(S.rally.shots%3-1)*.8,power:.45,kind:'auto'};P.swing(a);}
});
while(P.inMatch()&&time<1200){
 const dt=pattern[frames++%pattern.length];P.stepFrame(dt);time+=dt;
 assert([P.ball.x,P.ball.y,P.ball.z,...Object.values(P.players).flatMap(p=>[p.x,p.z,p.yaw||0])].every(Number.isFinite),'non-finite state');
 if(S.pointLog.length!==lastPoint){lastPoint=S.pointLog.length;lastProgress=time;}
 assert(time-lastProgress<70,'no point progress for 70s');maxRally=Math.max(maxRally,S.rally.shots||0);
}
assert(S.settled,'match did not complete');
console.log(JSON.stringify({name,level,touch,auto,end:S.phase,games:[S.gP,S.gC],points:S.pointLog.length,seconds:Math.round(time),frames,maxRally,shots:S.stats.rallyShots,rallies:S.stats.ralliesPlayed,avgRally: +(S.stats.rallyShots/Math.max(1,S.stats.ralliesPlayed)).toFixed(2)}));
