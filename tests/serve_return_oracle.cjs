// Serve returns with a never-mistimed swing: standing at the receiving spot (still) vs running to the contact point (track).
// Fixed fixture opponents. node tests/serve_return_oracle.cjs
const {load,read}=require('./headless-candidate.cjs');const OPPS=JSON.parse(require('fs').readFileSync(__dirname+'/fixtures/qa-opps.json','utf8'));
// Serve-return oracle: you receive and never mistime. 'still' = stand and swing; 'track' = run to the contact point and swing.
function run(mode,lvl,seed,html){const c=load(html||read('web/index.html'),[390,844],true,'');const P=c.__padel,S=P.S,I=P.input,me=P.players?null:null;
 P.settings.controls='stick';P.startMatch({mode:'quick',partner:P.career.partner,games:6,opp:JSON.parse(JSON.stringify(OPPS[lvl])),label:'QA',seed});P.setAuto(false);
 const pl=P.players.Player;let mine=0,ret=0,prev=S.phase,rcv=null,hit=false,why={},dist=[];
 for(let f=0;f<60*60*15&&mine<24;f++){
  if(S.phase==='serveWait'&&S.server==='Player')I.tap=true;
  I.steer=false;I.mx=0;I.mz=0;
  if(rcv==='Player'&&S.phase==='rally'&&!hit&&S.rally.lastHit==='C'){
   if(mode==='track'&&S.hc){const dx=S.hc.tx-pl.x,dz=S.hc.tz-pl.z,d=Math.hypot(dx,dz);if(d>.1){I.steer=true;I.mx=dx/Math.max(d,.4);I.mz=dz/Math.max(d,.4);}}
   else if(mode==='track'){const b=P.ball,dx=b.x-pl.x;if(Math.abs(dx)>.3){I.steer=true;I.mx=Math.sign(dx);}}
   if(S.hc&&S.hc.ttc<=.12&&!(I.swingT>0)){I.quality='good';I.swingT=S.hc.ttc+.15;I.aim={x:0,power:.45,kind:'tap'};}}
  P.stepFrame(1/60);
  if(S.phase==='rally'&&prev!=='rally'){rcv=P.receiverName();hit=false;}
  if(rcv==='Player'&&S.rally.lastHit==='P')hit=true;
  if(prev==="rally"&&S.phase!=="rally"){if(rcv==='Player'&&!(S.outcome&&S.outcome.fault)){mine++;if(hit)ret++;else why[S.outcome.reason]=(why[S.outcome.reason]||0)+1;}rcv=null;}
  prev=S.phase;}
 return {mine,ret,why};}
module.exports={run};
if(require.main===module){for(const m of ['still','track'])for(const l of ['beginner','expert']){const r=run(m,l,7);console.log(m,l,'serves to you',r.mine,'returned',r.ret,JSON.stringify(r.why));}}
