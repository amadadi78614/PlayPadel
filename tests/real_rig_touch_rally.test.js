// Actual Chromium CDP touch events, rendered real GLBs, not classic figures.
// Run: python -m http.server 8765 --directory web &
// BASE=http://127.0.0.1:8765 node tests/real_rig_touch_rally.test.js
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const BASE=process.env.BASE||'http://127.0.0.1:8765';
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  try {
    for(const legacy of [false,true]){
      const context=await browser.newContext({viewport:{width:393,height:851},deviceScaleFactor:2.625,isMobile:true,hasTouch:true,serviceWorkers:'block'});
      try {
        const page=await context.newPage(),errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.route(u=>u.origin!==new URL(BASE).origin,r=>r.abort());
        await page.addInitScript(legacy=>{
          localStorage.setItem('padel3d.players','real');
          localStorage.setItem('padel3d.auto_reset_v10','1');localStorage.setItem('padel3d.auto','0');   // joystick mode under test
          localStorage.setItem('padel3d.quality','medium');
          localStorage.setItem('padel3d.sound','0');
          localStorage.setItem('padel3d.voice','0');
          if(legacy){
            localStorage.setItem('padel3d.controls_v3','pro');
            localStorage.setItem('padel3d.auto','1');
            localStorage.setItem('padel3d.auto_reset_v9','1');
          }
        },legacy);
        await page.goto(BASE+'/index.html?debug=input');
        await page.waitForFunction(()=>window.__padel?.REAL().ready,{},{timeout:45000});
        const cdp=await context.newCDPSession(page);
        const snapshot=()=>page.evaluate(()=>{
          const P=__padel,p=P.players.Player,J=p.mesh.J,g=p.mesh.g;
          g.updateMatrixWorld(true);
          const hip=J.motion.legs[0].hip.getWorldPosition(new THREE.Vector3());
          let skin=false;g.traverse(o=>{if(o.isSkinnedMesh&&o.visible)skin=true;});
          return {...__padelInputDebug.snapshot(),skin,hipX:hip.x,hipZ:hip.z};
        });
        await page.evaluate(()=>{
          const P=__padel; P.settings.first='you';
          P.startMatch({mode:'quick',partner:P.career.partner,games:3,opp:P.makeOpp([.5,.6]),label:'',seed:11});
        });
        await page.waitForFunction(()=>__padel.S.phase==='serveWait'&&__padel.S.server==='Player');
        const a=await snapshot();
        assert(a.real&&a.skin,'must actually bind the skinned real GLB');
        assert.equal(a.controls,legacy?'pro':'stick');
        assert.equal(a.help,legacy?'1':'0');
        assert.equal(a.auto,legacy);
        // Use the actual highlighted target projected by the match camera,
        // not input.tap or a forced rally state.
        const target=await page.evaluate(()=>{
          const P=__padel,c=P.camera,s=P.S.serveAim;
          c.updateMatrixWorld(true);
          const v=new THREE.Vector3(s.x,.012,s.z).project(c);
          const r=document.getElementById('stage').getBoundingClientRect();
          return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};
        });
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[target]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await page.waitForFunction(()=>__padel.S.phase==='rally',{},{timeout:12000});
        // Drag immediately after the serve, on the open half of the court.
        // In Pro mode use the right of the stage, away from shot buttons.
        const start=await snapshot(),x=265,y=470,dx=start.x>0?-52:52;
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y}]});
        await page.waitForFunction(()=>__padel.input.steer&&Math.abs(__padel.input.mx)>.3,{},{timeout:4000});
        await page.waitForFunction(({x,dir})=>(__padel.players.Player.x-x)*dir>.16,{x:start.x,dir:Math.sign(dx)},{timeout:4000});
        const moving=await snapshot();
        assert.equal(moving.phase,'rally','must prove movement DURING a rally');
        assert(!moving.settled&&!moving.grounded,'settled pose must release during steering');
        assert((moving.x-start.x)*Math.sign(dx)>.16,'simulation must move with drag');
        assert((moving.visibleX-start.visibleX)*Math.sign(dx)>.12,'rendered root must move');
        assert((moving.hipX-start.hipX)*Math.sign(dx)>.06,'actual skinned skeleton must move');
        assert(Math.hypot(moving.visibleX-moving.x,moving.visibleZ-moving.z)<.3,'visual and simulation roots diverged');
        await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
        await page.waitForFunction(()=>!__padel.input.steer&&__padel.input.joyId===null&&__padel.GS().id===null);
        assert.deepEqual(errors,[]);
        assert.equal((await snapshot()).error,'');
        console.log(JSON.stringify({legacy,real:moving.real,body:moving.body,simDx:moving.x-start.x,visualDx:moving.visibleX-start.visibleX,hipDx:moving.hipX-start.hipX,events:moving.counts}));
      }finally{await context.close();}
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
