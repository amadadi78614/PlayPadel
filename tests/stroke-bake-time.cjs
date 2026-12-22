// One-time authored stroke bank build cost per character, strokes on vs off. Headless CPU timing only.
const {load,read}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs');
(async()=>{for(const search of ['','?strokes=off']){const c=load(read('web/index.html'),[1280,720],false,search);await rigs(c);const Q=c.__qa;
 const out=[];for(const body of ['remy','josh','sophie']){const t=performance.now();Q.makeRealPlayer({body,shirt:'#f80',racket:'#dd0',hand:'R'},1,null,0);const t1=performance.now();Q.makeRealPlayer({body,shirt:'#f80',racket:'#dd0',hand:'L'},1,null,0);out.push(body+' first '+(t1-t).toFixed(0)+'ms, second '+(performance.now()-t1).toFixed(0)+'ms');}
 console.log(search||'strokes on',out.join(' | '));}})();
