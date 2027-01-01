// Opening page (owner 1 Jan): poster fills one screen, greeting, Play button enables when the game has loaded, Play reveals the home screen.
const {chromium}=require('/opt/npm-tools/node_modules/playwright');const assert=require('node:assert/strict');const PORT=process.env.PORT||8765;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const out={};
for(const [w,h,tag] of [[390,844,'portrait'],[844,390,'landscape']]){const p=await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('padel3d.career',JSON.stringify({name:'Mo'}));});
 await p.goto(`http://127.0.0.1:${PORT}/index.html?splash=1`);await p.waitForSelector('#splash:not([hidden])');
 assert.match(await p.textContent('#spHi'),/Welcome back, Mo/);
 await p.waitForFunction(()=>!document.getElementById('spPlay').disabled,{timeout:60000});
 const r=await p.evaluate(()=>{const i=document.querySelector('#splash .sp-art');const f=document.querySelector('#splash .sp-foot').getBoundingClientRect();return {loaded:i.complete&&i.naturalWidth>0,scroll:document.documentElement.scrollHeight<=innerHeight+1,footBottom:f.bottom<=innerHeight+1}});
 assert.ok(r.loaded,'poster loads');assert.ok(r.footBottom,'Play fits on screen');
 await p.waitForTimeout(1200);await p.screenshot({path:`/tmp/poster/splash-${tag}.png`});
 await p.click('#spPlay',{force:true});await p.waitForFunction(()=>!document.getElementById('splash'));
 assert.ok(await p.isVisible('#home'),'home shows after Play');assert.deepEqual(errs,[]);out[tag]=r;await p.context().close();}
const p2=await (await b.newContext()).newPage();await p2.goto(`http://127.0.0.1:${PORT}/index.html`,{waitUntil:'domcontentloaded'});assert.equal(await p2.$('#splash'),null,'skipped for automated tests');
console.log(JSON.stringify(out));console.log('PASS splash');await b.close();})().catch(e=>{console.error(e);process.exit(1)});
