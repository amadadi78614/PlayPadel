// Renderer-free verification of material/geometry/quality configuration and
// real GLB assembly. Not a GPU performance or visual acceptance test.
const {load,read}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),assert=require('node:assert/strict');
(async()=>{
 const html=read('web/index.html').replace('window.__padel = {','window.__graphicsQA={courtMarkings,renderRatio,QUAL,applyQuality,realWanted};window.__padel = {');
 const c=load(html,[780,390],true),P=c.__padel,Q=c.__graphicsQA;
 assert.equal(P.gfx.court.material.map.image.width,1024);assert.equal(P.gfx.court.material.map.image.height,2048);
 assert.equal(Q.courtMarkings.length,3);
 assert.deepEqual(JSON.parse(JSON.stringify(Q.courtMarkings)).map(v=>({...v,d:+v.d.toFixed(3)})),[{w:10,d:.05,x:0,z:6.95},{w:10,d:.05,x:0,z:-6.95},{w:.05,d:14.35,x:0,z:0}]);
 const original=P.gfx.court.material.map;P.gfx.setCourtColour('blue');assert.equal(P.gfx.court.material.map,original,'same colour should not rebuild');
 P.gfx.setCourtColour('green');assert.notEqual(P.gfx.court.material.map,original);
 c.devicePixelRatio=2.625;assert.equal(Q.renderRatio(Q.QUAL.medium,780,390),2.625);assert.equal(Q.renderRatio(Q.QUAL.low,780,390),1.5);
 for(const q of Object.values(Q.QUAL)){const r=Q.renderRatio(q,1920,1080);assert(r*r*1920*1080<=q.pixels+.1);}
 await rigs(c);P.settings.players='real';P.settings.quality='low';Q.applyQuality('low');assert(Q.realWanted(),'low quality must not choose classic');
 P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'',seed:11});
 assert(Object.values(P.players).every(p=>p.mesh.J.real),'all 4 players must use actual GLB rigs even on low quality');
 // Deliberate legacy choice still works, not an automatic downgrade.
 P.settings.players='classic';P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'',seed:11});
 assert(Object.values(P.players).every(p=>!p.mesh.J.real));
 console.log('PASS 1024x2048 turf; exact FIP service line dimensions; resolution budgets; real rigs on low; explicit classic preserved');
})().catch(e=>{console.error(e);process.exitCode=1;});
