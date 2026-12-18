// Loads the real GLB skeletons, meshes and animations without GPU texture decoding.
// Texture references are removed from the *test copy* only; production assets are untouched.
const fs=require('fs'),vm=require('vm'),path=require('path');
const {THREE}=require('./headless-candidate.cjs');
const root=path.join(__dirname,'../web');
const ctx=vm.createContext({THREE,console,TextDecoder,TextEncoder,ArrayBuffer,Uint8Array,Float32Array,Uint16Array,Uint32Array,Int8Array,Int16Array,DataView,Blob,URL,setTimeout,clearTimeout});
ctx.self=ctx;ctx.window=ctx;
for(const name of ['GLTFLoader.js','SkeletonUtils.js']) vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),ctx,{filename:name});
function withoutTextures(buf) {
 const n=buf.readUInt32LE(12),json=JSON.parse(buf.toString('utf8',20,20+n));
 delete json.images;delete json.textures;delete json.samplers;
 for(const m of json.materials||[]){delete m.normalTexture;delete m.occlusionTexture;delete m.emissiveTexture;if(m.pbrMetallicRoughness){delete m.pbrMetallicRoughness.baseColorTexture;delete m.pbrMetallicRoughness.metallicRoughnessTexture;}}
 const raw=Buffer.from(JSON.stringify(json)),padded=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]);
 const h=Buffer.from(buf.subarray(0,20)),tail=buf.subarray(20+n);
 h.writeUInt32LE(20+padded.length+tail.length,8);h.writeUInt32LE(padded.length,12);
 const out=Buffer.concat([h,padded,tail]);return out.buffer.slice(out.byteOffset,out.byteOffset+out.byteLength);
}
async function loadRig(name) {
 const buf=fs.readFileSync(path.join(root,'models',name+'.glb'));
 return new Promise((r,j)=>new THREE.GLTFLoader().parse(withoutTextures(buf),'',r,j));
}
module.exports={loadRig};
if(require.main===module)(async()=>{for(const name of ['remy','josh','sophie','a_idle','a_jog','a_side','a_fore','a_back','a_smash','a_win','a_cheer']){let g=await loadRig(name); console.log(name,g.animations.map(a=>[a.duration,a.tracks.length]));}})().catch(e=>{console.error(e);process.exitCode=1});
