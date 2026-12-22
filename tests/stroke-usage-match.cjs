// Real full matches with authored strokes: which visual stroke each actual hit uses, racket-to-ball gap on the contact
// frame, legacy fallbacks, and that the game outcome is identical with ?strokes=off. Headless (no GPU), all bodies,
// both hands, beginner and expert opponents. node tests/stroke-usage-match.cjs
const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),{loadRig}=require('./rig-assets.cjs');
// Opponents come from a fixed fixture: makeOpp draws from RNG.game, which is seeded randomly at page load, so building
// the opponent inside each run made paired runs face different opponents (this, not rendering, caused the earlier
// 'outcomes differ' result).
const OPPS=JSON.parse(require('fs').readFileSync(__dirname+'/fixtures/qa-opps.json','utf8'));
async function run(search,body,hand,lvl,seed,points){
 const c=load(process.env.STROKE_TEST_HTML?require('fs').readFileSync(process.env.STROKE_TEST_HTML,'utf8'):read('web/index.html'),[1280,720],false,search);await rigs(c);const Q=c.__qa,P=c.__padel,S=P.S;
 for(const n of ['serve_procedural','ready_athletic']){const clip=(await loadRig('a_'+n)).animations[0];clip.tracks=clip.tracks.filter(t=>!/\.(position|scale)$/.test(t.name));Q.REAL.clips[n==='ready_athletic'?'idle':n]=clip;}
 Q.REAL.clips.idle.athleticReady=true;{let t=seed*977;c.Math.random=()=>{t=(t+0x6D2B79F5)|0;let x=Math.imul(t^(t>>>15),1|t);x=(x+Math.imul(x^(x>>>7),61|x))^x;return((x^(x>>>14))>>>0)/4294967296;};}P.settings.players='real';P.settings.first='you';
 P.startMatch({mode:'quick',partner:P.career.partner,games:6,opp:JSON.parse(JSON.stringify(lvl<.4?OPPS.beginner:lvl>.7?OPPS.expert:OPPS.mid)),label:'QA',seed});P.setAuto(true);
 const bodies=['remy','josh','sophie'],names=Object.keys(P.players);
 names.forEach((n,i)=>{const p=P.players[n];p.mesh=Q.makeRealPlayer({body:i===0?body:bodies[(i+1)%3],shirt:'#ff8a3d',racket:'#d8f23a',hand:i===0?hand:(i%2?'L':'R')},p.team==='P'?1:-1,null,0);});
 const seen=new Map(),rows=[],kinds={},outcomes=[],trace=[];let lastShots=0,prev=S.phase;
 for(let f=0;f<60*60*8&&outcomes.length<points;f++){
  if(S.phase==='serveWait'&&S.server==='Player')P.input.tap=true;
  P.stepFrame(1/60);P.draw(1/60);
  for(const n of names){const p=P.players[n],v=p.visualHit;if(v&&seen.get(n)!==v){seen.set(n,v);const J=p.mesh.J;
    const gap=J.racket.localToWorld(new THREE.Vector3(0,-.287,0)).distanceTo(Q.ballMesh.position);
    const k=`${v.shotKind}${v.isVolley?'(volley)':''}/${v.type} -> ${J.cur}`;kinds[k]=(kinds[k]||0)+1;rows.push(gap);if(process.env.STROKE_TRACE)trace.push({body:J.body,hand:p.mesh.lefty?'L':'R',name:n,kind:J.cur,gap,impactGap:J.racket.localToWorld(new THREE.Vector3(0,-.287,0)).distanceTo(new THREE.Vector3(v.x,v.y,v.z)),v:{...v}});}}
  if(prev!=='after'&&S.phase==='after')outcomes.push((S.outcome&&S.outcome.winner)+':'+(S.outcome&&S.outcome.reason));prev=S.phase;}
 const fb=names.reduce((a,n)=>a+(P.players[n].mesh.J.padFallbacks||0),0);rows.sort((a,b)=>a-b);
 return {trace,kinds,hits:rows.length,gapMedian:rows[rows.length>>1],gapP95:rows[Math.floor(rows.length*.95)],gapMax:rows.at(-1),fallbacks:fb,outcomes};}
module.exports={run};
if(require.main===module)(async()=>{{const a=await run('?strokes=off','remy','R',.5,5,8),b=await run('?strokes=off','remy','R',.5,5,8);console.log('CONTROL strokes=off twice identical:',JSON.stringify(a.outcomes)===JSON.stringify(b.outcomes));}
 const all={},sum={hits:0,fb:0,max:0,p95:[]};let same=0,tot=0;
 for(const body of ['remy','josh','sophie'])for(const hand of ['R','L'])for(const [lvl,tag] of [[.3,'beginner'],[.85,'expert']]){
  const seed=body.length*7+(hand==='L'?3:0)+(lvl>.5?11:0),r=await run('',body,hand,lvl,seed,10),o=await run('?strokes=off',body,hand,lvl,seed,10);
  for(const [k,v] of Object.entries(r.kinds))all[k]=(all[k]||0)+v;sum.hits+=r.hits;sum.fb+=r.fallbacks;sum.max=Math.max(sum.max,r.gapMax);sum.p95.push(r.gapP95);
  const eq=JSON.stringify(r.outcomes)===JSON.stringify(o.outcomes);same+=eq;tot++;
  console.log(body,hand,tag,'hits',r.hits,'gap med/p95/max',[r.gapMedian,r.gapP95,r.gapMax].map(x=>x.toFixed(3)).join('/'),'fallbacks',r.fallbacks,'outcomes same as strokes=off:',eq);}
 console.log('VISUAL STROKES CHOSEN IN REAL PLAY:');for(const [k,v] of Object.entries(all).sort((a,b)=>b[1]-a[1]))console.log('  ',v,k);
 console.log('TOTAL hits',sum.hits,'fallbacks',sum.fb,'worst gap',sum.max.toFixed(3),'outcomes identical',same+'/'+tot);})().catch(e=>{console.error(e);process.exitCode=1});
