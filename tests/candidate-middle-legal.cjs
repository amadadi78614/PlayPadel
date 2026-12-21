// Same 30 legal incoming feeds, old vs new. A contact is not a successful return:
// the opponent return must bounce legally in our court.
const {load,read}=require('./headless-candidate.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
function run(html){
 const c=load(html),P=c.__padel,Q=c.__qa,S=P.S;
 let stats={attempted:0,validFeed:0,contact:0,legalReturn:0,doubleSwing:0,noContact:0,returnErrors:0,invalidFeed:0};
 for(let k=0;k<30;k++){
  Q.RNG.seed(8100+k);let opp=P.makeOpp([.6,.6]);opp.ratings=[.6,.6];opp.looks.forEach(l=>l.hand='R');opp.styles=['allround','defender'];
  P.startMatch({mode:'quick',partner:'sipho',games:3,opp,label:'middle legal',seed:8100+k});P.setAuto(true);
  const l=P.players['CPU Left'],r=P.players['CPU Right'];Object.assign(l,{x:-2.4,z:-3-(k%3)*2,react:0});Object.assign(r,{x:2.4,z:l.z,react:0});
  for(const n of ['Player','Partner']){P.players[n].cool=20;}
  Object.assign(S.rally,{active:true,lastHit:'P',hitter:'Partner',bounces:0,serveState:0,shots:1});S.phase='rally';S.lastKind='drive';
  Object.assign(P.ball,{x:(k%5-2)*.4,y:1,z:7.8,vx:0,vy:0,vz:0,out:false,spin:null,spinUsed:true,px:null});
  Q.launchTo((k%5-2)*.17,-4.5-(k%3)*1.8,1.05,false);Q.replan();
  let swingers=new Set(),contact=false,legal=false,valid=false;stats.attempted++;
  for(let f=0;f<600;f++){
   P.stepFrame(1/60);
   for(const q of [l,r])if(q.swing>0)swingers.add(q);
   if(S.rally.lastHit==='C'){contact=true;valid=true;if(S.rally.bounces>=1&&P.ball.z>0){legal=true;break;}}
   else if(S.rally.bounces>=1&&P.ball.z<0) valid=true;
   if(S.phase!=='rally')break;
  }
  if(!valid){stats.invalidFeed++;continue;}
  stats.validFeed++;if(contact)stats.contact++;else stats.noContact++;
  if(legal)stats.legalReturn++;else if(contact)stats.returnErrors++;
  if(swingers.size>1)stats.doubleSwing++;
 }
 return stats;
}
// Pass a saved, hash-verified baseline HTML as argv[2] to compare it.
if(process.argv[2])console.log('baseline',JSON.stringify(run(fs.readFileSync(process.argv[2],'utf8'))));
console.log('latest',JSON.stringify(run(read('web/index.html'))));
