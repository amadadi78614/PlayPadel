const {load}=require('./qa-fast-harness.cjs'),fs=require('fs');
const [file,lvl,s0,s1,touch]=process.argv.slice(2);const band={club:[.12,.38],regional:[.30,.58],pro:[.70,.95]}[lvl];
const c=load(fs.readFileSync(file,'utf8'),touch==='1'?[844,390]:[1280,720],touch==='1'),P=c.__padel,S=P.S,Q=c.__qa;
const agg={rallies:0,noMe:0,me:0,mate:0,len:0,shortRallies:0,meServeRet:0,mateServeRet:0,ownerMeMissed:0};
for(let seed=+s0;seed<+s1;seed++){let rs=seed+12345;const rnd=()=> (rs=rs*16807%2147483647)/2147483647;const gauss=()=>Math.sqrt(-2*Math.log(Math.max(rnd(),1e-9)))*Math.cos(2*Math.PI*rnd());
 Q.RNG.seed(seed);const opp=P.makeOpp(band);
 Object.assign(P.settings,{formation:'standard',controls:'stick',assist:'1',auto:'1',side:seed%2?'left':'right'});
 P.startMatch({mode:'quick',games:3,partner:'sipho',opp,label:lvl,seed});P.setAuto(true);
 let shotKey='',pressed=false,seen=0,err=0,t=0,cur=null,lastShots=0;
 P.setStepHook(()=>{ if(S.phase==='serveWait'&&S.server==='Player')P.input.tap=true;
  if(S.phase==='rally'){ if(!cur)cur={me:0,mate:0,n:0};
    if(S.rally.shots>lastShots){const h=S.rally.hitter;if(S.rally.shots>1||P.players[h].team==='P'){} if(P.players[h].team==='C'){const toMe=Math.sign(P.ball.vx*0+0)};if(h==='Player')cur.me++;if(h==='Partner')cur.mate++;cur.n=S.rally.shots;}
    lastShots=S.rally.shots;}
  else if(cur){ if(cur.n>=1){agg.rallies++;agg.len+=cur.n;agg.me+=cur.me;agg.mate+=cur.mate;if(cur.me===0){agg.noMe++;const k=Math.min(cur.mate,4);agg['noMe_mate'+k]=(agg['noMe_mate'+k]||0)+1;}} cur=null;lastShots=0;}
  if(S.phase!=='rally'){shotKey='';return;} const key=S.rally.shots+':'+S.rally.lastHit;
  if(key!==shotKey){shotKey=key;seen=S.simT;pressed=false;err=gauss()*.06;}
  const h=S.hc;if(S.rally.lastHit==='C'&&h&&S.simT-seen>.2&&h.ttc<=.10+err&&!pressed){pressed=true;P.swing({x:0,power:.45,kind:'auto'});}});
 while(P.inMatch()&&t<900){P.stepFrame(1/30);t+=1/30;} P.setStepHook(null);}
console.log(JSON.stringify({...agg,noMePct:+(100*agg.noMe/agg.rallies).toFixed(1),myShare:+(100*agg.me/(agg.me+agg.mate)).toFixed(1),avgLen:+(agg.len/agg.rallies).toFixed(1)}));
