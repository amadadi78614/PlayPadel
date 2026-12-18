// Raycast the actual scene mesh geometry from each camera; excludes transparent glass/net
// and dynamic player meshes. This measures opaque obstructions, not rendered pixels.
const {load,read,THREE}=require('./headless-candidate.cjs'),assert=require('node:assert/strict'),fs=require('fs');
const v=new THREE.Vector3(),pos=new THREE.Vector3(),look=new THREE.Vector3(),ray=new THREE.Raycaster(),dir=new THREE.Vector3();
function audit(html){
 const c=load(html),Q=c.__qa,scene=Q.scene;
 scene.updateMatrixWorld(true);
 const meshes=scene.children.filter(o=>o.isMesh&&o.visible&&!o.isInstancedMesh&&!o.material.transparent&&!Array.isArray(o.material));
 let tested=0,occluded=0,examples=[];
 for(const aspect of [390/844,844/390,1280/720,1920/1080,768/1024]){
  for(const mode of ['behind','tv','high']){
   Q.courtCamera(pos,look,aspect,mode,0);
   for(let x=-4;x<=4;x+=1)for(let z=-9;z<=9;z+=1.5)for(let y of [.2,1.2,1.8]){
    v.set(x,y,z);dir.copy(v).sub(pos);const d=dir.length();dir.normalize();ray.set(pos,dir);ray.near=.1;ray.far=d-.04;
    const hit=ray.intersectObjects(meshes,false)[0];tested++;
    if(hit){occluded++;if(examples.length<4)examples.push({mode,aspect,x,y,z,object:hit.object.name,point:hit.point.toArray()})}
   }
  }
 }
 return{tested,occluded,examples};
}
const before=audit(fs.readFileSync(process.argv[2],'utf8')),after=audit(read('web/index.html'));
console.log(JSON.stringify({before,after},null,2));
assert(after.occluded < before.occluded*.5,'opaque obstruction reduction below 50%');
