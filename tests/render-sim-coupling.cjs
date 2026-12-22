// Finds the first frame where a match with authored strokes differs from ?strokes=off, and where strokes=off with draw()
// differs from strokes=off without draw() (render-to-simulation coupling). Headless. node tests/render-sim-coupling.cjs
const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),{loadRig}=require('./rig-assets.cjs');
async function run(search,draw=true){const c=load(read('web/index.html'),[1280,720],false,search);await rigs(c);const Q=c.__qa,P=c.__padel,S=P.S;
 for(const n of ['serve_procedural','ready_athletic']){const clip=(await loadRig('a_'+n)).animations[0];clip.tracks=clip.tracks.filter(t=>!/\.(position|scale)$/.test(t.name));Q.REAL.clips[n==='ready_athletic'?'idle':n]=clip;}
 Q.REAL.clips.idle.athleticReady=true;{let t=5*977;c.Math.random=()=>{t=(t+0x6D2B79F5)|0;let x=Math.imul(t^(t>>>15),1|t);x=(x+Math.imul(x^(x>>>7),61|x))^x;return((x^(x>>>14))>>>0)/4294967296;};}
 P.settings.players='real';P.settings.first='you';P.startMatch({mode:'quick',partner:P.career.partner,games:6,opp:P.makeOpp([.3,.3]),label:'QA',seed:5*7});P.setAuto(true);
 const names=Object.keys(P.players);names.forEach((n,i)=>{const p=P.players[n];p.mesh=Q.makeRealPlayer({body:['remy','josh','sophie'][i%3],shirt:'#f80',racket:'#dd0',hand:'R'},p.team==='P'?1:-1,null,0);});
 const log=[];for(let f=0;f<60*90;f++){if(S.phase==='serveWait'&&S.server==='Player')P.input.tap=true;P.stepFrame(1/60);if(draw)P.draw(1/60);
  log.push({f,ph:S.phase,ball:[P.ball.x,P.ball.y,P.ball.z].map(v=>+v.toFixed(5)).join(','),pl:names.map(n=>{const p=P.players[n];return [p.x,p.z,p.yaw||0,p.swing||0].map(v=>+(+v).toFixed(5)).join(',')}).join('|'),shot:S.lastKind});}
 return log;}
(async()=>{const a=await run(''),b=await run('?strokes=off');const i=a.findIndex((r,k)=>JSON.stringify(r)!==JSON.stringify(b[k]));console.log('first divergence frame',i);if(i>=0){console.log('ON ',JSON.stringify(a[i-1]),'\n   ',JSON.stringify(a[i]));console.log('OFF',JSON.stringify(b[i]));}
 const c2=await run('?strokes=off',false);const j=b.findIndex((r,k)=>JSON.stringify(r)!==JSON.stringify(c2[k]));console.log('strokes=off with vs without draw(): first divergence',j);if(j>=0){console.log('DRAW  ',JSON.stringify(b[j]));console.log('NODRAW',JSON.stringify(c2[j]));}})();
