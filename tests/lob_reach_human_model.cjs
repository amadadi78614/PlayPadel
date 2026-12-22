// Opponent lobs answered by your team, with a human-like player: 0.25 s reaction, steers to the predicted contact (or
// back under a high ball), swings at contact with an ordinary flick. Fixed fixture opponents, assist on (default).
// node tests/lob_reach_human_model.cjs [html]
const {load,read}=require('./headless-candidate.cjs');const OPPS=JSON.parse(require('fs').readFileSync(__dirname+'/fixtures/qa-opps.json','utf8'));
function run(html,lvl,seed){const c=load(html,[390,844],true,'');const P=c.__padel,S=P.S,I=P.input,pl=P.players.Player;
 P.settings.controls='stick';P.startMatch({mode:'quick',partner:P.career.partner,games:6,opp:JSON.parse(JSON.stringify(OPPS[lvl])),label:'QA',seed});P.setAuto(false);
 let lobs=0,answered=0,mine=0,mineAns=0,pend=null,lastShots=0,lagQ=[],volleys=0,drops=0,hits=0;
 for(let f=0;f<60*60*14&&lobs<40;f++){
  if(S.phase==='serveWait'&&S.server==='Player')I.tap=true;
  const b=P.ball;let want=null;
  if(S.phase==='rally'&&S.rally.lastHit==='C'){
   if(S.hc)want=[S.hc.tx,S.hc.tz];else if(b.vz>0&&b.y>2.2&&Math.abs(b.x-pl.x)<3.2)want=[b.x,Math.min(9.3,b.z+b.vz*.9)];}
  lagQ.push(want);const w=lagQ.length>15?lagQ.shift():null;
  I.steer=false;I.mx=0;I.mz=0;
  if(w){const dx=w[0]-pl.x,dz=w[1]-pl.z,d=Math.hypot(dx,dz);if(d>.15){I.steer=true;I.mx=dx/Math.max(d,.5);I.mz=dz/Math.max(d,.5);}}
  if(S.phase==='rally'&&S.hc&&S.hc.ttc<=.1&&!(I.swingT>0)){I.quality='good';I.swingT=S.hc.ttc+.15;I.aim={x:0,power:.5,kind:'flick',touch:false};}
  const sh=S.rally.shots||0;P.stepFrame(1/60);
  if((S.rally.shots||0)>sh){ if(pend&&S.rally.lastHit==='P'){answered++;if(pend.me)mineAns++;pend=null;}
   if(S.rally.lastHit==='C'&&S.lastKind==='lob'){lobs++;const me=Math.sign(P.ball.x+P.ball.vx*1.5)===Math.sign(pl.x);pend={me};if(me)mine++;} else if(S.rally.lastHit==='C')pend=null;}
  if(S.phase!=='rally'&&pend)pend=null;}
 I.steer=false;return {lobs,answered,mine,mineAns};}
if(require.main===module){const html=process.argv[2]?require('fs').readFileSync(process.argv[2],'utf8'):read('web/index.html');
 let t={lobs:0,answered:0,mine:0,mineAns:0};for(const [l,s] of [['beginner',3],['mid',5],['expert',8]]){const r=run(html,l,s);for(const k in t)t[k]+=r[k];console.log(l,JSON.stringify(r));}
 console.log('TOTAL lobs',t.lobs,'answered by your team',t.answered,'('+Math.round(100*t.answered/t.lobs)+'%)','lobs on your side',t.mine,'answered',t.mineAns);}
module.exports={run};
