// Tester report 26 Dec: after losing a point during a run-out you started the next point outside the court.
// Nobody serves now until every player is back on court and the receiver is at the receiving spot.
// You lose a point while outside the court (run-out): where are you when the next point starts?
const {load,read}=require('./headless-candidate.cjs');
const html=process.argv[2]?require('fs').readFileSync(process.argv[2],'utf8'):read('web/index.html');
for(const [auto,srvFirst] of [[true,'receive'],[false,'receive'],[true,'serve'],[false,'serve']]){const c=load(html,[390,844],true,'');const P=c.__padel,S=P.S;P.settings.start=srvFirst;
 P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.4,.5]),label:'QA',seed:4});P.setAuto(auto);
 let f=0;while(S.phase!=='rally'&&f++<3000){if(S.server==='Player'&&(S.phase==='serveWait'))P.input.tap=true;P.stepFrame(1/60);}
 const pl=P.players.Player;pl.x=7.0;pl.z=3.5;pl.vx=pl.vz=0;   // out through the side door chasing a ball
 const pts=S.pointLog.length;P.awardPoint&&0;
 // end the point against us
 c.__padel.S.rally.lastHit='C';let g=0;while(S.pointLog.length===pts&&g++<600){pl.x=Math.max(pl.x,6.8);P.stepFrame(1/60);}  // stay out until the point ends
 const tr=[];let start=null;for(let i=0;i<60*12;i++){P.stepFrame(1/60);if(i%30===0)tr.push(S.phase+':'+pl.x.toFixed(1)+','+pl.z.toFixed(1));if(S.phase==='rally'&&!start){start=[pl.x,pl.z];break;}
  if(S.server==='Player'&&S.phase==='serveWait'&&i>60)P.input.tap=true;}
 if(!start||Math.abs(start[0])>5)process.exitCode=1;console.log('auto',auto,'start',srvFirst,'| next point began with you at',start?start.map(v=>v.toFixed(1)).join(','):'(not started)','outside:',start?Math.abs(start[0])>5:null,'\n  '+tr.join(' '));}
