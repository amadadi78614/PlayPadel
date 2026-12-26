// Tester report 26 Dec: switching control type left two sets of buttons on top of each other. Each control type
// must show only its own buttons: Simple = shot bar; Console = its pad; Classic = SWING/LOB/DROP.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await p.route(u=>!/127\.0\.0\.1/.test(u.host),r=>r.abort());
await p.addInitScript(()=>{if(!sessionStorage.i){localStorage.clear();localStorage.setItem('padel3d.players','classic');sessionStorage.i=1;}});
await p.goto('http://127.0.0.1:8765/index.html');await p.waitForFunction(()=>window.__padel);
let bad=0;const vis=()=>p.evaluate(()=>{const ids=['shotBar','joy','swing','stickZone','aimPad','btnSwing','proPad','moveStick'];const out={};for(const el of document.querySelectorAll('body *')){if(!el.id)continue;const cs=getComputedStyle(el);const r=el.getBoundingClientRect();if(r.width<20||r.height<20||cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05)continue;if(r.top>innerHeight*.45&&r.width<innerWidth*.9&&!/screen|overlay|hud$/.test(el.className))out[el.id]=[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];}return {cls:document.body.className,els:out}});
for(const [c,a] of [['stick','1'],['pro','1'],['classic','0'],['stick','0'],['pro','0'],['classic','1'],['stick','1']]){
 await p.evaluate(([c,a])=>{document.getElementById('goSettings').click();document.querySelector('#optControls button[data-v="'+c+'"]').click();document.querySelector('#optAuto button[data-v="'+a+'"]').click();},[c,a]);
 await p.evaluate(()=>{const P=__padel;P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.4,.5]),label:''});});
 await p.waitForTimeout(1500);const v=await vis();const e=v.els;const ok=c==='stick'?(e.shotBar&&!e.proPad&&!e.swing):c==='pro'?(e.proPad&&!e.shotBar):(e.swing&&!e.shotBar&&!e.proPad);if(!ok)bad++;console.log((ok?'OK  ':'BAD ')+c+' auto='+a+' '+Object.keys(e).join(','));
 await p.evaluate(()=>{document.getElementById('btnPause').click();document.getElementById('btnQuit').click();});await p.waitForTimeout(300);}
await b.close();console.log(bad?'FAIL control layouts':'PASS control layouts');process.exit(bad?1:0)})()
