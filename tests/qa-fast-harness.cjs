// Fast local QA harness: compile the trusted repository HTML in the same JS realm
// with the same renderer/DOM stubs. Use ONLY local trusted repository builds.
// This is NOT a browser/GPU benchmark. For normal VM checks use headless-candidate.cjs.
// Used by the seeded difficulty cohort; no production code changes. Requires Three.js vendored in web;
// @napi-rs/canvas is used only to construct the game's procedural textures.
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('node:assert/strict');
const THREE = require('../web/three.min.js');
const { createCanvas } = require('@napi-rs/canvas');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
function load(html, viewport = [1280, 720], touch = false, search = '') {
  const winHandlers = new Map();
  const ctx = ({ console, performance, Math: Object.create(Math), Date, URLSearchParams, URL, TextDecoder,
    innerWidth: viewport[0], innerHeight: viewport[1], devicePixelRatio: 1, navigator: { maxTouchPoints: touch ? 1 : 0 },
    location: { hostname: 'localhost', search, href: 'http://localhost/index.html' }, matchMedia: () => ({ matches: touch }),
    localStorage: { getItem: k => ({ 'padel3d.players': 'classic', 'padel3d.quality': 'medium', 'padel3d.sound': '0', 'padel3d.roster': 'fictional' }[k] ?? null), setItem() {} },
    addEventListener(type,fn) {const l=winHandlers.get(type)||[];l.push(fn);winHandlers.set(type,l);}, removeEventListener() {}, requestAnimationFrame() {}, setTimeout() {}, clearTimeout() {},
    fetch() { throw Error('Network prohibited in headless test'); },
    THREE: { ...THREE, TextureLoader: class { load() { return new THREE.Texture(); } }, WebGLRenderer: class {
      constructor() { this.domElement = elem(); this.shadowMap = {}; this.info = { programs: [], render: {}, memory: {} }; }
      setSize() {} setPixelRatio() {} compile() {} render() {} setRenderTarget() {} getContext() { return { getExtension: () => null }; } dispose() {} setClearColor() {}
    } }
  });
  function elem() { return { handlers: new Map(), style: {}, dataset: {}, hidden: true, value: '', textContent: '', innerHTML: '', children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener(type, cb) { const handlers = this.handlers.get(type) || []; handlers.push(cb); this.handlers.set(type, handlers); }, removeEventListener() {}, appendChild(x) { this.children.push(x); return x; }, append(...x) { this.children.push(...x); }, remove() {},
    querySelectorAll() { return []; }, querySelector() { return elem(); }, setAttribute() {}, getAttribute() { return null; },
    getContext() { return fakeContext; }, getBoundingClientRect() { return { x:0,y:0,left:0,top:0,width:viewport[0],height:viewport[1] }; } }; }
  const elements = new Map(), fakeContext = createCanvas(1,1).getContext("2d");
  ctx.document = { createElement(tag) { if (tag === 'canvas') return createCanvas(1, 1); return elem(); },
    getElementById(id) { if (!elements.has(id)) elements.set(id, elem()); return elements.get(id); },
    body: elem(), documentElement: elem(), addEventListener() {}, querySelectorAll() { return []; }, querySelector() { return elem(); } };
  ctx.window = ctx; ctx.self = ctx; ctx.__testDOM = elements; ctx.__testWindowHandlers = winHandlers;
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(s=>s.includes('const COURT_X'));
  assert(script);
  // Export private functions only inside the test VM, not in the shipped page.
  const extra = (script.includes('function solveContactArm(') ? '\nwindow.__contactObserver=null;const _solve=solveContactArm;solveContactArm=function(m,h,d){if(h&&window.__contactObserver)window.__contactObserver(m,h,"before");_solve(m,h,d);if(h&&window.__contactObserver)window.__contactObserver(m,h,"after");};\n' : '') + '\nwindow.__qa={scene,camera,stepBall,SCORING,rand,RNG,ballMesh,FX,glassFlash,fxTick,camPos,camLook,setCamera,makeRealPlayer,animateReal,normaliseRig,REAL,markShared,' +
    (script.includes('function courtCamera(') ? 'courtCamera,deformBall,ballImpactEvents,resetBallFX,doServe,placeForServe,rules,inBox,launchTo,replan,' : '') + (script.includes('const VISUAL_CONTACT_ARCS') ? 'VISUAL_CONTACT_ARCS,contactFit,' : '') + (script.includes('function moveThroughGate(') ? 'gateWaypoint,moveThroughGate,gateDistance,gateBall,gateBody,OUTSIDE_PLAY,legal,plan,movePlayers,tryHits,interceptFor,contraFit,' : '') + '};\n';
  const keys=Object.keys(ctx);new Function(...keys, script.replace(/\}\)\(\);\s*$/, extra+'})();'))(...keys.map(k=>ctx[k]));
  return ctx;
}
module.exports = { load, read, THREE };
if(require.main === module) { const c = load(read('web/index.html')); console.log('loaded', !!c.__padel); }
