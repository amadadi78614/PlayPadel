// Actual browser, deliberately delayed GLB downloads, saved low/real settings.
// Run against a locally served web directory. Also emits a match screenshot.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const base=process.env.BASE||'http://127.0.0.1:8765';
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 try{
  for(const level of ['low','medium']){
   const ctx=await b.newContext({viewport:{width:780,height:390},deviceScaleFactor:2.625,isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   let release;const wait=new Promise(r=>release=r);
   await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==new URL(base).origin)return r.abort();if(u.pathname.endsWith('.glb'))await wait;return r.continue();});
   await p.addInitScript(level=>{localStorage.setItem('padel3d.players','real');localStorage.setItem('padel3d.quality',level);localStorage.setItem('padel3d.sound','0');},level);
   await p.goto(base+'/index.html?debug=input',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.__padel);
   await p.evaluate(()=>{const P=__padel;P.settings.first='you';P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'',seed:11});});
   await p.waitForSelector('#rigLoadGate');assert.equal(await p.evaluate(()=>__padel.S.phase),'menu');
   release();await p.waitForFunction(()=>__padel.S.phase==='serveWait'&&__padel.REAL().ready,null,{timeout:60000});
   const result=await p.evaluate(()=>{const P=__padel;return {bodies:Object.values(P.players).map(p=>p.mesh.J.real&&p.mesh.J.body),ratio:P.renderer.getPixelRatio(),texture:[P.gfx.court.material.map.image.width,P.gfx.court.material.map.image.height],error:__padelInputDebug.snapshot().error};});
   assert(result.bodies.every(Boolean));assert.deepEqual(result.texture,[1024,2048]);assert(result.ratio>=(level==='low'?1.49:1.99));assert.deepEqual(errors,[]);assert.equal(result.error,'');
   await p.screenshot({path:'/tmp/playpadel-mobile-'+level+'.png'});console.log(level,result);await ctx.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
