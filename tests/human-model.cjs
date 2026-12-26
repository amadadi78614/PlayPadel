// Human-like player for headless rally measurements (swipe play): the game runs you to the ball; you flick at contact
// with timing noise (sd 0.07 s) and miss 6% of chances. A new chance (after a missed or skipped swing) gets a new try.
function makeHuman(seed){let rs=(seed*7919)%2147483647||1;const rnd=()=>(rs=rs*16807%2147483647)/2147483647;
 const gauss=()=>{let u=0;for(let i=0;i<6;i++)u+=rnd();return (u-3)/1.41;};let plan=null;
 return function step(P){const S=P.S,I=P.input;
  if((S.phase==='serveWait'||S.phase==='humanServe')&&S.server==='Player')I.tap=true;
  if(S.phase!=='rally'||!S.hc){if(plan&&plan.done&&!(I.swingT>0))plan=null;return;}
  if(I.swingT>0)return;
  if(!plan||plan.n!==S.rally.shots||(plan.done&&S.hc.ttc>.3))plan={n:S.rally.shots,at:.10+gauss()*.07,skip:rnd()<.06,done:false};
  if(plan.done)return;
  if(S.hc.ttc<=Math.max(.02,plan.at)){plan.done=true;if(plan.skip)return;
   I.quality='good';I.swingT=S.hc.ttc+.15;I.aim={x:rnd()<.3?(rnd()<.5?-1:1):0,power:.5,kind:'flick',touch:false};}};}
module.exports={makeHuman};
