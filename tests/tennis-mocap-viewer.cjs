// Renderer-free UI smoke test. Actual GLBs are parsed by the game loader; WebGL
// output is stubbed, so this does NOT establish visual quality or GPU support.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict');
const {THREE}=require('./headless-candidate.cjs'),{loadRig}=require('./rig-assets.cjs'),{createCanvas}=require('@napi-rs/canvas');
const els={},frames=[];let draws=0,lastScene=null;
function el(id){
 if(!els[id])els[id]={id,value:{stroke:'fore',body:'remy',mode:'capture',hand:'R',angle:'front',speed:'1'}[id]||'',checked:false,textContent:'',innerHTML:'',clientWidth:800,clientHeight:450,width:800,height:450,handlers:{},addEventListener(n,f){this.handlers[n]=f},setPointerCapture(){}};
 return els[id];
}
const C={console,performance,devicePixelRatio:1,requestAnimationFrame:f=>frames.push(f),document:{getElementById:el,createElement:()=>createCanvas(10,10)}};
C.THREE={...THREE,GLTFLoader:class{load(p,resolve,progress,reject){loadRig(p.replace(/^models\//,'').replace(/\.glb$/,'')).then(resolve,reject)}},WebGLRenderer:class{
 setPixelRatio(r){this.r=r}getPixelRatio(){return this.r}setSize(w,h){el('viewer').width=w;el('viewer').height=h}setScissorTest(){}setScissor(){}setViewport(){}render(s,c){assert(s instanceof THREE.Scene);assert(c instanceof THREE.Camera);lastScene=s;draws++;}
}};
vm.createContext(C);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/motion-lab.js'),'utf8'),C);
async function ready(){for(let i=0;i<300;i++){if(!el('status').textContent)return;await new Promise(r=>setTimeout(r,20))}throw Error(el('status').textContent)}
function step(){assert(frames.length);frames.shift()(performance.now())}
(async()=>{
 await ready();step();assert.equal(draws,1);assert(lastScene.children.length>5);
 el('mode').value='compare';el('mode').handlers.change();await ready();step();assert.equal(draws,3);
 el('stroke').value='backvolley';el('stroke').handlers.change();await ready();step();assert.match(el('labels').innerHTML,/One-handed backhand volley/);
 assert.match(el('labels').innerHTML,/Current groundstroke/);
 el('body').value='sophie';el('body').handlers.change();await ready();step();
 el('hand').value='L';el('bones').checked=true;el('angle').value='side';el('angle').handlers.change();
 el('timeline').handlers.input({target:{value:'900'}});step();assert.equal(el('time').textContent,'0.90 s');assert.equal(el('play').textContent,'Play');
 el('play').handlers.click();step();assert.equal(el('play').textContent,'Pause');
 console.log('PASS motion lab loading, compare, stroke, body, mirrored hand, angle, scrub and playback controls; real GLB parsing, renderer stub.');
})().catch(e=>{console.error(e);process.exitCode=1});
