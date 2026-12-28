// Play now at each level (3 games, opponents from the quick-match band, shifted by the level), 8 seeded matches per
// level against the human model (tests/human-model.cjs). Reports matches won, games and 3-0 wins. Headless, no GPU.
// node tests/playnow_levels.cjs [html] [levels comma list]
const {load,read}=require('./headless-candidate.cjs');const {makeHuman}=require('./human-model.cjs');const {makeSkilled}=require('./skilled-human.cjs');const fs=require('fs');
const html=process.argv[2]&&process.argv[2]!=='-'?fs.readFileSync(process.argv[2],'utf8'):read('web/index.html');
const levels=(process.argv[3]||'beginner,intermediate,professional,worldclass').split(',');
for(const diff of levels){let won=0,gF=0,gA=0,clean=0;const sc=[];
 for(let s=1;s<=8;s++){const c=load(html,[390,844],true,'');const P=c.__padel,S=P.S;P.settings.controls='stick';P.settings.diff=diff;
  c.Math.random=(()=>{let r=s*48271;return()=>(r=r*16807%2147483647)/2147483647})();
  const opp=P.makeOpp([.35,.55]);P.settings.start=s%2?'serve':'receive';
  P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp,label:'QA',seed:s*13});P.setAuto(true);
  const h=(process.env.SKILLED?makeSkilled:makeHuman)(s*7+diff.length);for(let f=0;f<60*60*20&&!S.settled;f++){h(P);P.stepFrame(1/60);}
  if(S.gP>S.gC)won++;if(S.gP>S.gC&&S.gC===0)clean++;gF+=S.gP;gA+=S.gC;sc.push(S.gP+'-'+S.gC);}
 console.log(diff.padEnd(13),'won',won+'/8','3-0 wins',clean,'games',gF+'-'+gA,sc.join(' '));}
