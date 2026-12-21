// Actual Three.js scene graph; structural acceptance only, not a GPU screenshot.
const assert=require('node:assert/strict');
const {load,read,THREE}=require('./qa-fast-harness.cjs');
const html=read('web/index.html').replace('(function mergeStatic() {','window.__beforeMerge=scene.children.slice();(function mergeStatic() {').replace('window.__padel = {','window.__venueQA={VENUE,CROWD,ground};window.__padel = {');
const c=load(html,[1366,640],false,'?venue=arena'),v=c.__venueQA;
assert.equal(v.VENUE,'arena');assert(v.ground.visible);
const objects=c.__beforeMerge.filter(o=>o.name.startsWith('arena-'));
for(const name of ['arena-tier','arena-plinth','arena-front-handrail','arena-end-retaining-wall','arena-end-wall','arena-championship-brand','arena-seat-backs','arena-seat-cushions','arena-aisle-tread','arena-seated-spectators'])assert(objects.some(o=>o.name===name),name);
assert.equal(objects.filter(o=>o.name==='arena-tier').length,12);
for(const o of objects.filter(o=> !o.name.startsWith('arena-end')&&!o.name.includes('brand')&&!o.isInstancedMesh)){
 const b=new THREE.Box3().setFromObject(o);assert(b.min.x>=9||b.max.x<=-9,o.name+' obstructs outside play');
}
const seats=objects.find(o=>o.name==='arena-seat-cushions'), backs=objects.find(o=>o.name==='arena-seat-backs');
assert.equal(seats.count,432);assert.equal(backs.count,seats.count);
assert(v.CROWD.n>300&&v.CROWD.n<seats.count);
assert(v.CROWD.seeds.every(q=>Math.abs(q.x)>9));
const oldPole=c.__beforeMerge.filter(o=>o.position.y===4&&Math.abs(o.position.z)===11.5&&Math.abs(o.position.x)===7.5);
assert.equal(oldPole.length,0,'legacy floodlights obstruct view');
const oldGlow=c.__beforeMerge.filter(o=>o.isSprite&&o.position.y===8);assert.equal(oldGlow.length,0);
const roof=load(html,[1366,640],false,'');assert.equal(roof.__venueQA.VENUE,'rooftop');assert(!roof.__venueQA.ground.visible);assert(!roof.__beforeMerge.some(o=>o.name.startsWith('arena-')));
console.log('PASS championship structure, 432 seats, '+v.CROWD.n+' spectators, clear runoff, old floodlights removed; rooftop isolated');
