// Shard Claude's full match test without changing its simulation, seed or drawing.
// Run one configuration per process; the original unsharded matrix still works.
const {run}=require('./stroke-usage-match.cjs');
(async()=>{
 const [body,hand,tag]=process.argv.slice(2);
 if(body==='control'){const a=await run('?strokes=off','remy','R',.5,5,8),b=await run('?strokes=off','remy','R',.5,5,8);console.log(JSON.stringify({control:true,identical:JSON.stringify(a.outcomes)===JSON.stringify(b.outcomes)}));return;}
 const lvl=tag==='expert'?.85:.3,seed=body.length*7+(hand==='L'?3:0)+(lvl>.5?11:0);
 const on=await run('',body,hand,lvl,seed,10),off=await run('?strokes=off',body,hand,lvl,seed,10);
 console.log(JSON.stringify({body,hand,tag,on,off,identical:JSON.stringify(on.outcomes)===JSON.stringify(off.outcomes)}));
})().catch(e=>{console.error(e);process.exitCode=1});
