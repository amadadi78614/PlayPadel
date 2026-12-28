// A skilled human for difficulty checks (owner 28 Dec: "World Class is weak"): tighter timing (sd 0.04 s), 2% missed chances,
// aims for the corners with pace, lobs when both opponents are at the net, drops short when both are deep.
function makeSkilled(seed){let rs=(seed*7919)%2147483647||1;const rnd=()=>(rs=rs*16807%2147483647)/2147483647;
 const gauss=()=>{let u=0;for(let i=0;i<6;i++)u+=rnd();return (u-3)/1.41;};let plan=null;
 return function step(P){const S=P.S,I=P.input;
  if((S.phase==='serveWait'||S.phase==='humanServe')&&S.server==='Player')I.tap=true;
  if(S.phase!=='rally'||!S.hc){if(plan&&plan.done&&!(I.swingT>0))plan=null;return;}
  if(I.swingT>0)return;
  if(!plan||plan.n!==S.rally.shots||(plan.done&&S.hc.ttc>.3))plan={n:S.rally.shots,at:.10+gauss()*.04,skip:rnd()<.02,done:false};
  if(plan.done)return;
  if(S.hc.ttc<=Math.max(.02,plan.at)){plan.done=true;if(plan.skip)return;
   const opp=[P.players['CPU Left'],P.players['CPU Right']],atNet=opp.every(q=>q.z>-4.2),deep=opp.every(q=>q.z<-7.5),side=rnd()<.5?-1:1;
   I.quality='good';I.swingT=S.hc.ttc+.15;
   I.aim=atNet&&rnd()<.55?{x:side*.5,power:0,kind:'lob'}:deep&&rnd()<.25?{x:side*.8,power:.3,kind:'flick',touch:true}:{x:side*(.7+.3*rnd()),power:.75+.2*rnd(),kind:'flick',touch:false};}};}
module.exports={makeSkilled};
