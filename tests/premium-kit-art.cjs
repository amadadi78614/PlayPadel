const {load,read,THREE}=require('./headless-candidate.cjs'),{rigs}=require('./candidate-rig.cjs'),assert=require('node:assert/strict');
const crypto=require('node:crypto');
const html=read('web/index.html').replace('window.__padel = {','window.__kitQA={kitProjection,makeJerseyTexture,kitName,kitInk,disposeModel};window.__padel = {');
const sha=t=>crypto.createHash('sha256').update(t.image.getContext('2d').getImageData(0,0,512,512).data).digest('hex');
(async()=>{
 const c=load(html,[844,390],true),Q=c.__kitQA,P=c.__padel; await rigs(c); P.settings.players='real';
 assert.equal(Q.kitName('Amani'),'AMANI');assert.equal(Q.kitInk('#ffffff'),'#091d3c');assert.equal(Q.kitInk('#073ba0'),'#f8faff');
 for(const body of ['remy','josh','sophie']){
  const src=P.REAL().chars[body];let source;src.scene.traverse(o=>{if(/^(Tops|Ch23_Suit|Ch22_Shirt)$/.test(o.name))source=o;});
  assert(source);const geometry=source.geometry,uv=geometry.attributes.uv.array.slice(),weights=geometry.attributes.skinWeight.array.slice();
  const lookup=Q.kitProjection(source);assert.equal(lookup.length,512*512);assert.equal(Q.kitProjection(source),lookup);
  const front=lookup.filter(x=>x>=0&&x<65536).length,back=lookup.filter(x=>x>=65536).length;
  assert(front>1000&&back>1000,body+' needs front and back artwork coverage');
  const look={body,shirt:'#ff8a3d',shorts:'#1b2333',racket:'#ffffff',hand:'R'};
  const a=Q.makeJerseyTexture(source,look,18,'AMANI'),b=Q.makeJerseyTexture(source,look,18,'ADAM'),n=Q.makeJerseyTexture(source,look,10,'AMANI'),l=Q.makeJerseyTexture(source,{...look,hand:'L'},18,'AMANI');
  assert.equal(a.flipY,false);assert.equal(a.image.width,512);assert.notEqual(sha(a),sha(b));assert.notEqual(sha(a),sha(n));assert.notEqual(sha(a),sha(l));
  assert.deepEqual(geometry.attributes.uv.array,uv);assert.deepEqual(geometry.attributes.skinWeight.array,weights);
  for(const t of [a,b,n,l])t.dispose();
  const player=c.__qa.makeRealPlayer(look,18,null,0,'AMANI');
  let garment;player.g.traverse(o=>{if(/^(Tops|Ch23_Suit|Ch22_Shirt)$/.test(o.name))garment=o;});
  assert(garment.material.map.image.width===512);assert.equal(garment.geometry,geometry);
  let disposed=0;garment.material.map.addEventListener('dispose',()=>disposed++);Q.disposeModel(player);assert.equal(disposed,1);
  console.log(body,'front/back atlas pixels',front,back,'name/number variation, mirror and owned texture disposal PASS');
 }
 console.log('PASS all three original rigs; name/number, contrasting ink, left-handed kit, source UVs and skin weights unchanged.');
})().catch(e=>{console.error(e);process.exitCode=1});
