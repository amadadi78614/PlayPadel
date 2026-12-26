// Rally flow on production game code (headless, no GPU): 8 seeded matches against the fixed fixture opponents, a
// human-like player in swipe play (tests/human-model.cjs). Reports shots per point and how points end.
// Baseline before the rally-feel round (a7eb1fa): mean 4.99 shots, 38% of points over in 2 shots or fewer,
// 36% of points your outright winners the opponents never reached. node tests/rally_feel.cjs [html]
const {load,read}=require('./headless-candidate.cjs');const {makeHuman}=require('./human-model.cjs');const fs=require('fs');
const OPPS=JSON.parse(fs.readFileSync(__dirname+'/fixtures/qa-opps.json','utf8'));
const html=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):read('web/index.html');
const R={};let pts=0,len=[],won=0;const games=[];
for(const [l,s] of [['beginner',3],['beginner',21],['mid',5],['mid',11],['mid',17],['expert',8],['expert',23],['mid',29]]){const c=load(html,[390,844],true,'');const P=c.__padel,S=P.S;
 P.settings.controls='stick';P.startMatch({mode:'quick',partner:P.career.partner,games:6,opp:JSON.parse(JSON.stringify(OPPS[l])),label:'QA',seed:s});P.setAuto(true);
 const h=makeHuman(s);for(let f=0;f<60*60*30&&!S.settled;f++){h(P);P.stepFrame(1/60);}
 games.push(l+' '+S.gP+'-'+S.gC);
 for(const r of S.pointLog){pts++;len.push(r.shots);if(r.winner==='P')won++;const k=r.ending.replace(/CPU (Left|Right)/,'CPU')+' · '+r.reason.replace(/ · .*/,'');R[k]=(R[k]||0)+1;}}
const q=p=>len.slice().sort((a,b)=>a-b)[Math.floor(p*(len.length-1))];
console.log(games.join(' | '));
console.log('points',pts,'won',Math.round(100*won/pts)+'%','mean shots',(len.reduce((a,b)=>a+b,0)/pts).toFixed(2),'median',q(.5),'p90',q(.9),'≤2 shots',Math.round(100*len.filter(x=>x<=2).length/pts)+'%','≥6 shots',Math.round(100*len.filter(x=>x>=6).length/pts)+'%');
const mean=len.reduce((a,b)=>a+b,0)/pts, youWinners=(R['winner by Player · Double bounce']||0)/pts;
for(const [k,v] of Object.entries(R).sort((a,b)=>b[1]-a[1]).slice(0,10))console.log(String(v).padStart(4),Math.round(100*v/pts)+'%',k);

const ok=mean>=5.5&&youWinners<=.30;console.log(ok?'PASS rally flow':'FAIL rally flow (mean '+mean.toFixed(2)+', your untouched winners '+Math.round(100*youWinners)+'%)');process.exitCode=ok?0:1;
