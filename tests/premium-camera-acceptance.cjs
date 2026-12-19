// Compare production camera geometry and scene against the preceding build.
// Geometric projections only, not a GPU screenshot, device benchmark, or aesthetic rating.
const {load,read,THREE}=require('./headless-candidate.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const original=load(fs.readFileSync(process.argv[2],'utf8')),after=load(read('web/index.html'));
function measure(c){
 const Q=c.__qa,P=c.__padel,scene=Q.scene;scene.updateMatrixWorld(true);
 const meshes=scene.children.filter(o=>o.isMesh&&o.visible&&!o.isInstancedMesh&&!o.material.transparent&&!Array.isArray(o.material));
 const ray=new THREE.Raycaster(),dir=new THREE.Vector3(),v=new THREE.Vector3(),pos=new THREE.Vector3(),look=new THREE.Vector3();
 let rays=0,blocked=0,portrait=[],near=[],far=[],all=[];
 for(const [w,h] of [[320,568],[360,800],[390,844],[414,896],[768,1024],[844,390],[1280,720],[1920,1080]]){
  for(const mode of ['behind','tv','high']){
   const fov=Q.courtCamera(pos,look,w/h,mode,0);
   const cam=new THREE.PerspectiveCamera(fov,w/h,.1,200);cam.position.copy(pos);cam.lookAt(look);cam.updateMatrixWorld(true);
   for(let x=-4;x<=4;x++)for(let z=-9;z<=9;z+=1.5){
    const foot=v.set(x,0,z).project(cam).y,head=v.set(x,1.8,z).project(cam).y;
    const pixels=Math.abs(head-foot)*h*.5;all.push(pixels);
    if(w<h){portrait.push(pixels);if(mode==='behind'&&w===390){if(z>=3)near.push(pixels);if(z<=-3)far.push(pixels);}}
    for(const y of [.2,1.2,1.8]){v.set(x,y,z);dir.copy(v).sub(pos);const d=dir.length();dir.normalize();ray.set(pos,dir);ray.near=.1;ray.far=d-.04;
      rays++;if(ray.intersectObjects(meshes,false).length)blocked++;}
   }
  }
 }
 const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
 const stats={rays,blocked,portraitMean:+avg(portrait).toFixed(2),near390:+avg(near).toFixed(2),far390:+avg(far).toFixed(2)};
 // Draw the real production timing indicator at multiple times to contact.
 P.startMatch({mode:'quick',partner:'sipho',games:3,opp:P.makeOpp([.3,.5]),label:'QA',seed:42});P.S.phase='rally';
 const indicator=scene.children.find(o=>o.geometry?.type==='RingGeometry'&&o.geometry.parameters.innerRadius===.92);assert(indicator);
 let maxScale=0;
 for(const ttc of [.05,.12,.2,.4,.8,1.09]){P.S.hc={ttc};P.draw(1/60);assert(indicator.visible);maxScale=Math.max(maxScale,indicator.scale.x);}
 stats.maxTimingDiameter=+(2*maxScale).toFixed(2);
 return stats;
}
const before=measure(original),actual=measure(after);
console.log(JSON.stringify({before,after:actual},null,2));
assert(actual.blocked===0,'opaque scenery blocks playing volume');
assert(actual.portraitMean>=before.portraitMean*1.18,'portrait silhouettes did not improve enough');
assert(actual.near390>=before.near390*1.35,'near player is not sufficiently larger');
assert(actual.far390>=before.far390*1.1,'opponent silhouette did not improve');
assert(actual.maxTimingDiameter<=2.31,'timing circle obscures the court');
