// Direct simulation of serves with receivers disabled (fault/velocity only, NOT ace rates).
const {load,read}=require('./headless-candidate.cjs'),assert=require('node:assert/strict');
const c=load(read('web/index.html')),P=c.__padel,Q=c.__qa,S=P.S;
for(const [level,band] of [['club',[.12,.38]],['regional',[.30,.58]],['pro',[.70,.95]]]){
 let velocities=[],fa=0,why={},maxY=0;
 for(let n=0;n<20;n++){
  Q.RNG.seed(4700+n);P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp(band),label:level,seed:4700+n});
  for(let i=0;i<30;i++){
   S.server=i%2?'CPU Left':'CPU Right'; S.serveX=i%4<2?1:-1; S.tossY=.81855; S.faults=0; S.phase='serveWait';
   Q.placeForServe(); Q.doServe();let B=P.ball;velocities.push(Math.hypot(B.vx,B.vy,B.vz)*3.6);maxY=Math.max(maxY,B.y);
   for(let f=0;f<720&&S.rally.active;f++){const ev=[];Q.stepBall(B,1/120,ev);if(ev.length)Q.rules(ev);}
   assert(!S.rally.active,'serve never terminated');
   if(S.outcome.fault){fa++;why[S.outcome.reason]=(why[S.outcome.reason]||0)+1;}
  }
 }
 velocities.sort((a,b)=>a-b);let pct=q=>+velocities[Math.floor(q*(velocities.length-1))].toFixed(1);
 console.log(JSON.stringify({level,serves:velocities.length,velocity:[pct(.1),pct(.5),pct(.9)],maxY,faults:fa,faultRate:+(100*fa/velocities.length).toFixed(1),why}));
}
