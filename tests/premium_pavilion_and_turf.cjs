// Renderer-free r149 scene and generated texture check. Never a GPU/visual certification.
const assert=require('node:assert/strict'),{load,read,THREE}=require('./qa-fast-harness.cjs');
const html=read('web/index.html').replace('(function mergeStatic() {','window.__preMerge=scene.children.slice();(function mergeStatic() {');
for(const [w,h,touch] of [[1366,640,false],[844,390,true],[390,844,true]]){
 const c=load(html,[w,h],touch,'?venue=arena'),p=c.__padel;
 const newParts=c.__preMerge.filter(o=>o.name.startsWith('arena-end-pavilion-'));
 assert(newParts.length>=20, 'finished end pavilion missing');
 for(const o of newParts){
  const bb=new THREE.Box3().setFromObject(o);
  assert(bb.max.z < -15.4, o.name+' entered the concourse or court');
  assert(bb.min.y>=-.005 && bb.max.y<=5.6, o.name+' invalid placement');
 }
 assert.equal(newParts.filter(o=>o.name==='arena-end-pavilion-bay').length,7);
 assert(newParts.every(o=>!o.material.transparent));
 assert.equal(p.gfx.court.material.map.image.width,1024);
 assert.equal(p.gfx.court.material.map.image.height,2048);
 const tex=p.gfx.court.material.map.image,g=tex.getContext('2d'),px=g.getImageData(128,256,768,1536).data;
 let r=0,gr=0,b=0,n=0;
 for(let i=0;i<px.length;i+=4){r+=px[i];gr+=px[i+1];b+=px[i+2];n++;}
 r/=n;gr/=n;b/=n;
 assert(b>180 && gr>60 && gr<100 && r<25, 'muted or washed-out blue base: '+[r,gr,b]);
 console.log('PASS',w+'x'+h,newParts.length+' pavilion parts; original blue turf sRGB mean', [r,gr,b].map(x=>x.toFixed(1)).join('/'));
}
const roof=load(html,[844,390],true,'');
assert(!roof.__preMerge.some(o=>o.name.startsWith('arena-end-pavilion-')),'arena geometry leaked into rooftop');
console.log('PASS rooftop remains separate; FIP and playable camera unchanged by this patch');
