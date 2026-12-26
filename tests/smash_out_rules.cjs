// Rules: your smash bounces in on the opponents' side, nobody touches it, and it leaves the court five different ways
// (over the side glass, out the side opening, back across into your half, back over the net line outside the post,
// over their back glass). Every one must be your point. Headless, opponents moved out of play.
// Your smash bounces in on the opponents' side and kicks out of the court. Several exits: over the side fence on their
// half, out through the side opening, and diagonally back into your half before leaving. All must be your point.
const {load,read}=require('./headless-candidate.cjs');const fs=require('fs');
const html=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):read('web/index.html');
const cases=[['kicks over the side glass on their half',[1.5,2.6,1.2],[2.6,-6,-9]],['kicks out the side opening',[2.0,2.6,1.0],[5.5,-5.5,-4.2]],['kicks back across into your half and out',[2.5,2.4,-0.6],[5.0,-5.0,-0.4]],['bounces near the net, kicks back over the net line outside the post',[3.0,2.0,-1.2],[3.0,-4.0,1.6]],['high bounce over their back glass',[0,2.8,2.0],[0,-4,-16]]];
for(const [name,pos,vel] of cases){const c=load(html,[390,844],true,'');const P=c.__padel,S=P.S;
 P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.4,.5]),label:'QA',seed:3});
 let f=0;while(S.phase!=='rally'&&f++<2000){if(S.server==='Player')P.input.tap=true;P.stepFrame(1/60);} 
 // freeze the other players far away so nobody touches it
 for(const k of Object.keys(P.players)){const p=P.players[k];p.x=k.startsWith('CPU')?(k.includes('Left')?-4.5:4.5):p.x;p.z=k.startsWith('CPU')?-9.5:p.z;}
 const b=P.ball;Object.assign(b,{x:pos[0],y:pos[1],z:pos[2],vx:vel[0],vy:vel[1],vz:vel[2],spin:0});S.rally.lastHit='P';S.rally.hitter='Player';S.rally.bounces=0;S.rally.serveState=0;S.lastKind='smash';S.rally.shots=(S.rally.shots||0)+1;
 const pts=S.pointLog.length;const tr=[];for(let i=0;i<600&&S.pointLog.length===pts;i++){for(const k of ['CPU Left','CPU Right']){const p=P.players[k];p.x=(k.includes('Left')?-30:30);p.z=-30;p.target=null;}P.stepFrame(1/60);if(i%6===0)tr.push(b.x.toFixed(1)+','+b.y.toFixed(1)+','+b.z.toFixed(1));}
 const r=S.pointLog[S.pointLog.length-1];if(!(r&&r.winner==='P'))process.exitCode=1;console.log((r&&r.winner==='P'?'OK  ':'BAD ')+name+' -> winner '+(r&&r.winner)+' · '+(r&&r.reason)+'\n    '+tr.slice(0,14).join(' '));}
process.on('exit',()=>{});
