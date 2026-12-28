// World Padel Finals difficulty (owner 28 Dec: "must be competitive"). Plays the final of the World Finals with the
// player's own setting on Beginner (the old loophole) at career level 19, 8 seeded matches per human model.
// node tests/world_finals.cjs [html] [old]   old = reproduce the previous build's ctx (3 games, no tier floor)
const {load,read}=require('./headless-candidate.cjs');const {makeHuman}=require('./human-model.cjs');const {makeSkilled}=require('./skilled-human.cjs');const fs=require('fs');
const html=process.argv[2]&&process.argv[2]!=='-'?fs.readFileSync(process.argv[2],'utf8'):read('web/index.html');const old=process.argv[3]==='old';
for(const kind of (process.env.KINDS||'average,skilled').split(',')){let won=0,gF=0,gA=0;const sc=[];
 for(let s=1;s<=8;s++){const c=load(html,[390,844],true,'');const P=c.__padel,S=P.S;P.settings.controls='stick';P.settings.diff='beginner';P.career.level=19;
  c.Math.random=(()=>{let r=s*48271;return()=>(r=r*16807%2147483647)/2147483647})();
  const opp=P.makeOpp([.70,.95]);P.settings.start=s%2?'serve':'receive';
  const ctx=old?{mode:'career',partner:P.career.partner,games:3,opp,ramp:.2,label:'QA',seed:s*13}:{mode:'career',tier:'world',partner:P.career.partner,games:6,opp,ramp:+(process.env.RAMP||.292),label:'QA',seed:s*13};
  P.startMatch(ctx);P.setAuto(true);
  const h=(kind==='skilled'?makeSkilled:makeHuman)(s*7+5);for(let f=0;f<60*60*45&&!S.settled;f++){h(P);P.stepFrame(1/60);}
  if(S.gP>S.gC)won++;gF+=S.gP;gA+=S.gC;sc.push(S.gP+'-'+S.gC+(S.settled?'':'?'));}
 console.log((old?'OLD ':'NEW ')+kind.padEnd(8),'won',won+'/8','games',gF+'-'+gA,sc.join(' '));}
