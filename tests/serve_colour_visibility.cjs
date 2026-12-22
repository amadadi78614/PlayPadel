// Renderer-free source/texture and camera/UI contract. No GPU/display claims.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {load,read,THREE}=require('./qa-fast-harness.cjs');
const before=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):
 require('node:child_process').execFileSync('git',['show','c15ef1177f899e5c35ac1e0a2f2a145bcfa83549:web/index.html'],{encoding:'utf8',maxBuffer:4*1024*1024});
const after=read('web/index.html');
const viewports=[[1366,640,false],[1280,720,false],[844,390,true],[732,320,true],[667,300,true],[844,300,true],[390,844,true],[360,800,true]];
function open(html,w,h,touch) {
 const c=load(html,[w,h],touch),P=c.__padel,Q=c.__qa;
 P.settings.first='you';P.settings.start='serve';P.settings.cam='behind';P.settings.controls='stick';P.settings.auto='0';
 P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'QA',seed:11});
 assert.equal(P.S.server,'Player');Q.setCamera(true);
 return {c,P,Q};
}
function texMean(c,x=256,y=512,w=512,h=1024){
 const ctx=c.__padel.gfx.court.material.map.image.getContext('2d'),im=ctx.getImageData(x,y,w,h).data;
 const sum=[0,0,0];for(let j=0;j<im.length;j+=4)for(let k=0;k<3;k++)sum[k]+=im[j+k];
 return sum.map(x=>+(x/(im.length/4)).toFixed(1));
}
function project(P,w,h,x,z) {
 P.camera.updateMatrixWorld(true);const v=new THREE.Vector3(x,0,z).project(P.camera);
 return [(v.x+1)*w/2,(1-v.y)*h/2];
}
function depth(P,w,h){return Math.abs(project(P,w,h,0,-6.95)[1]-project(P,w,h,0,0)[1]);}
let checks=0;
for(const [w,h,touch] of viewports){
 const a=open(before,w,h,touch),b=open(after,w,h,touch),{c,P,Q}=b,oldDepth=depth(a.P,w,h),newDepth=depth(P,w,h);
 if(w>h)assert(newDepth/oldDepth>1.4,'landscape service target not enlarged');else assert(Math.abs(newDepth-oldDepth)<1e-5,'portrait framing must remain unchanged');
 assert.equal(P.gfx.court.material.type,'MeshBasicMaterial');
 assert.equal(P.gfx.court.material.toneMapped,false);assert.equal(P.gfx.court.material.fog,false);
 assert.equal(P.gfx.court.material.map.encoding,THREE.sRGBEncoding);
 const shadow=Q.scene.getObjectByName('Court shadow overlay');assert(shadow?.receiveShadow&&shadow.material.type==='ShadowMaterial');
 const pin=c.document.getElementById('serveAimPin');assert(pin);
 for(const side of [-1,1]){
   P.S.serveX=side;P.placeForServe();Q.setCamera(true);
   for(const x of [.22,2.4,4.7])for(const z of [-.92,-3.8,-6.7]){
     P.S.serveAim.x=-side*x;P.S.serveAim.z=z;P.draw(1/60);
     const [px,py]=project(P,w,h,-side*x,z);
     assert(!pin.hidden);assert(px>14&&px<w-14&&py>14&&py<h-14,'serve pin clipped');
     assert(Math.abs(parseFloat(pin.style.left)*w/100-px)<1e-4);
     assert(Math.abs(parseFloat(pin.style.top)*h/100-py)<1e-4);
     checks++;
   }
 }
 const beforeMean=texMean(a.c),afterMean=texMean(c);
 // The owner supplied a new measured court target #0B56F8–#0E5DF9.
 // Replace the earlier branch's darker-than-before colour target with that
 // explicit target, while retaining the original camera/aim invariants.
 assert.equal(P.gfx.COURT_COLOURS.blue[0],'#0d5af8');
 const centre=texMean(c,448,896,128,256),edge=texMean(c,8,896,128,256);
 assert(centre[0]>=11 && centre[0]<=16 && centre[1]>=86 && centre[1]<=94 && centre[2]>=243 && centre[2]<=250, 'centre outside calibrated cobalt target '+centre);
 assert(centre[2]-edge[2]>=20 && afterMean[2]>afterMean[1]*2.4&&afterMean[1]>afterMean[0]*2.2,'lost saturated depth');
 assert.equal(shadow.material.color.getHex(),new THREE.Color(0x6150a0).convertSRGBToLinear().getHex());
 P.S.phase='rally';P.draw(1/60);assert(pin.hidden);
 // Target camera returns to the exact baseline rally transform, not a new rally view.
 a.P.S.phase='rally';a.Q.setCamera(true);Q.setCamera(true);
 assert(P.camera.position.distanceTo(a.P.camera.position)<1e-6);assert.equal(P.camera.fov,a.P.camera.fov);
 console.log(w+'x'+h+' '+(touch?'touch':'desktop')+' service depth '+oldDepth.toFixed(1)+' -> '+newDepth.toFixed(1)+' px; texture mean '+beforeMean+' -> '+afterMean+'; exact pin and unchanged rally camera');
}
console.log('PASS '+checks+' two-sided aim projections, both orientations; calibrated colour path and unchanged rally camera');
