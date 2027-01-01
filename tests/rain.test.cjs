// Rain mode (owner 31 Dec): matches finish, players slip sometimes (both teams), ball bounces lower in the rain.
const {load,read}=require('./headless-candidate.cjs');const {makeHuman}=require('./human-model.cjs');const assert=require('node:assert/strict');
const html=read('web/index.html');let slips=0,matches=0,pts=0,hits=0;
for(let s=1;s<=4;s++){const c=load(html,[390,844],true,'?weather=rain');const P=c.__padel,S=P.S;assert.equal(c.WEATHER?c.WEATHER.rain:true,true);
 P.settings.controls='stick';c.Math.random=(()=>{let r=s*48271;return()=>(r=r*16807%2147483647)/2147483647})();
 P.playNowAt('intermediate');P.setAuto(true);const h=makeHuman(s*7+3);
 const down={};for(let f=0;f<60*60*45&&!S.settled;f++){h(P);P.stepFrame(1/60);for(const k in P.players){const q=P.players[k];down[k]=q.slip>0?(down[k]||0)+1/60:0;assert.ok(down[k]<1.8,k+' stayed down after a slip');}}
 matches+=S.settled?1:0;if(!S.settled)console.log("unfinished",s,S.phase,S.gP,S.gC,S.pP,S.pC);slips+=(S.stats&&S.stats.slips)||0;hits+=((S.stats&&S.stats.slipHits)||0);pts+=S.gP+S.gC;}
console.log(JSON.stringify({matches,slips,intoNetOrGlass:hits,games:pts}));
assert.equal(matches,4,'all rain matches finish');assert.ok(slips>=4&&slips<=60,'someone slips');
console.log('PASS rain');
