// Independent, paired seeded synthetic-player difficulty diagnostic. Not human play.
 // Usage: node tests/qa-pro-tactical.cjs 3000 3008 pro standard web/index.html 0.03
 // Set TACTICAL=1 for position-aware shot selection, TRAINED=1 for six-point attributes.
 // Output JSONL: one complete synthetic match (or explicit stall) per seed.
 // Identical seed range, level, formation, skill profile and opponent configuration
 // allow a paired comparison between two locally checked-out HTML builds.
const {load,read}=require('./qa-fast-harness.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [startS,endS,level='pro',formation='standard',file='web/index.html',sigmaS='0.03']=process.argv.slice(2);
const band={club:[.12,.38],regional:[.30,.58],pro:[.70,.95]}[level],sigma=+sigmaS;
const tactical=process.env.TACTICAL==='1',trained=process.env.TRAINED==='1';
const c=load(fs.readFileSync(file,'utf8'),[844,390],true),P=c.__padel,S=P.S,Q=c.__qa;
for(let seed=+startS;seed<+endS;seed++){
 let rs=seed+12345;const rnd=()=> (rs=rs*16807%2147483647)/2147483647;
 const gauss=()=>Math.sqrt(-2*Math.log(Math.max(rnd(),1e-9)))*Math.cos(2*Math.PI*rnd());
 Q.RNG.seed(seed);const opp=P.makeOpp(band);opp.ratings=[band[0]+(band[1]-band[0])*((seed*.37)%1),band[0]+(band[1]-band[0])*((seed*.61+.3)%1)];
 opp.styles=[['attacker','defender','allround'][seed%3],['allround','attacker','defender'][seed%3]];opp.looks.forEach((l,i)=>l.hand=(seed+i)%5===0?'L':'R');
 Object.assign(P.settings,{formation,controls:'stick',assist:'1',auto:'1',side:seed%2?'left':'right',start:seed%2?'serve':'receive',first:seed%3?'you':'partner'});
 if(trained)Object.assign(P.career.attrs,{power:6,control:6,speed:6,reach:6,serve:6,smash:6});
 P.startMatch({mode:'quick',games:3,partner:'sipho',opp,label:level,seed});P.setAuto(true);
 let shotKey='',pressed=false,seen=0,err=0,presses=0,good=0,perfect=0,frames=0,time=0,lastPoint=0,lastProgress=0,stalled=false,ours=0,others=0,maxStep=0;
 P.setStepHook(()=>{
   if(S.phase==='serveWait'&&S.server==='Player')P.input.tap=true;
   if(S.phase!=='rally'){shotKey='';return;}
   const key=S.rally.shots+':'+S.rally.lastHit;
   if(key!==shotKey){shotKey=key;seen=S.simT;pressed=false;err=gauss()*sigma;}
   const h=S.hc;if(S.rally.lastHit==='C'&&h&&S.simT-seen>.20&&h.ttc<=.10+err&&!pressed){pressed=true;let a={x:0,power:.45,kind:'auto'};
     if(tactical){const cp=[P.players['CPU Left'],P.players['CPU Right']],me=P.players.Player;
      const gl=Math.min(...cp.map(q=>Math.abs(q.x+3))),gr=Math.min(...cp.map(q=>Math.abs(q.x-3)));
      const x=gl>gr?-.7:.7;
      if(h.type==='over')a={x,power:.60,kind:'flick'};
      else if(cp.every(q=>Math.abs(q.z)<5)&&Math.abs(me.z)>5.5)a={x:x*.7,power:.35,kind:'lob'};
      else if(cp.every(q=>Math.abs(q.z)>7)&&Math.abs(me.z)<5)a={x:x*.65,power:.15,kind:'drop'};
      else a={x,power:.53,kind:'auto'};
     }
     P.swing(a);presses++;if(P.input.quality==='perfect')perfect++;if(['perfect','good'].includes(P.input.quality))good++;}
 });
 while(P.inMatch()&&time<1200){const dt=1/30;P.stepFrame(dt);time+=dt;frames++;if(S.pointLog.length!==lastPoint){lastPoint=S.pointLog.length;lastProgress=time;}if(time-lastProgress>70){stalled=true;break;}assert([P.ball.x,P.ball.y,P.ball.z,...Object.values(P.players).flatMap(p=>[p.x,p.z])].every(Number.isFinite),'nonfinite');}
 P.setStepHook(null);
 if(!S.settled)stalled=true;
 const reasons={};for(const p of S.pointLog){const k=p.winner+':'+p.reason;reasons[k]=(reasons[k]||0)+1;}
 console.log(JSON.stringify({seed,level,formation,file,sigma,tactical,trained,win:S.gP>S.gC,game:[S.gP,S.gC],points:[S.stats.ptsWon,S.stats.ptsLost],shots:S.stats.yourShots,errors:S.stats.errors,presses,good,perfect,seconds:Math.round(time),stalled,reasons}));
}
