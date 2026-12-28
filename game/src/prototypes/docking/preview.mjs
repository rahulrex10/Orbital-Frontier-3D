import * as T from 'three';
import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {createDocking,dispatch,getIndicators,SOURCE,save,load} from './docking_state.mjs';
const $=id=>document.getElementById(id),keys=new Set();
let s=createDocking('browser-demo-1'),serial=1,manual=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer,scene,camera,collarGroup,shipGroup,shipNose,lightKey,lightFill;
let lastTime=0,assetInfo={};
const center=new T.Vector3(-22,6.5,3);
function action(type,extra={}){s=dispatch(s,{type,...extra});}
function startDemo(){
 if(s.stage==='source-wait'){for(const id of SOURCE.phases.slice(0,2))action('SOURCE_PHASE_DONE',{id});}
 else action(s.paused?'RESUME':'PAUSE');
 keys.clear();render();
}
function resetDemo(){s=createDocking('browser-demo-'+(++serial));keys.clear();render();}
const entries={start:startDemo,assist:()=>action('ASSIST',{enabled:!s.assist}),recover:()=>action(s.stage==='recover'?'RECOVER':'FAIL_RETRY'),latch:()=>action('CONFIRM_LATCH'),memory:()=>action('SHOW_MEMORY'),skip:()=>action('SKIP_MEMORY'),return:()=>action('END_MEMORY'),depart:()=>action('UNLATCH_AND_DEPART'),sourceDone:()=>action('SOURCE_PHASE_DONE',{id:SOURCE.phases[2]}),reset:resetDemo,motion:()=>{reduced=!reduced;}};
for(const [id,fn]of Object.entries(entries))$(id).onclick=()=>{fn();render();};
for(const b of document.querySelectorAll('[data-key]')){
 const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);b.classList.add('active');});
 const up=()=>{keys.delete(k);b.classList.remove('active');};for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,up);
}
const valid=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','KeyZ','KeyX','Space','KeyP','KeyR']);
addEventListener('keydown',e=>{if(!valid.has(e.code))return;e.preventDefault();if(e.code==='KeyP'&&!e.repeat)startDemo();else if(e.code==='KeyR'&&!e.repeat){action('FAIL_RETRY');render();}else keys.add(e.code);});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();if(s.stage!=='source-wait'&&s.stage!=='complete')action('PAUSE');render();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();if(s.stage!=='source-wait')action('PAUSE');render();}});
function axes(){const v=k=>keys.has(k)?1:0;return{horizontal:v('ArrowRight')-v('ArrowLeft'),vertical:v('ArrowUp')-v('ArrowDown'),roll:v('KeyE')-v('KeyQ'),advance:v('Space'),match:v('KeyX')-v('KeyZ')};}
function info(g){let nodes=0,primitives=0,triangles=0;g.traverse(o=>{nodes++;if(o.isMesh){primitives++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}});return{nodes,primitives,triangles};}
function updateHud(){
 const h=getIndicators(s);$('caption').textContent=h.caption;$('objective').textContent=h.objective;for(const n of ['horizontal','vertical','rotation'])$(n).textContent=h[n].aligned?'ALIGNED':h[n].errorMarks>0?'− '+Math.abs(h[n].errorMarks):'+ '+Math.abs(h[n].errorMarks);
 $('match').textContent=h.movement.aligned?'MATCHED':h.movement.errorMarks>0?'− '+Math.abs(h.movement.errorMarks):'+ '+Math.abs(h.movement.errorMarks);
 $('stage').textContent=s.stage.toUpperCase().replaceAll('-',' ');$('approach').textContent=s.approachMark+'%';$('source').textContent='Source phases: '+s.sourceCompleted.length+' / 3';
 $('start').textContent=s.stage==='source-wait'?'START DEMO':s.paused?'RESUME':'PAUSE';$('assist').textContent='Assist: '+(s.assist?'On':'Off');$('motion').textContent='Reduced motion: '+(reduced?'On':'Off');
 $('recover').textContent=s.stage==='recover'?'RECOVER':'Retry';$('recover').disabled=['source-wait','complete','source-transit'].includes(s.stage);
 for(const [id,st]of Object.entries({latch:'latch',memory:'memory-optional',skip:'memory-optional',return:'memory',depart:'depart-ready',sourceDone:'source-transit'})){$(id).hidden=s.stage!==st;$(id).disabled=s.paused;}
 $('notice').textContent=s.stage==='memory'?'ARCHIVE — Jora: “You brought the courier in without scraping a single plate.” Earlier training, not current escape.':s.stage==='depart-ready'?'PRESENT — Lira: “Clear. Don’t follow the old flight plan.”':s.stage==='source-transit'?'Prototype complete. Existing three-ring source transit is not implemented here.':s.stage==='complete'?'Source completion simulated. New reward awarded: 0.':s.stage==='recover'?'Reach the visible approach gate again. Safe automatic recovery.':s.stage==='source-wait'?'Start demo after simulated source ground phases. Arrow keys, Q/E roll, Space advance, Z/X match.':s.paused?'Paused — inputs and state stopped.':s.stage==='latch'?'Capture marks steady. Confirm latch when ready.':'Read the signed marks; assist is optional.';
}
function pose(){
 if(!renderer)return;
 // Fictional artwork-only position mapping, not actual orbital motion.
 collarGroup.rotation.z=reduced?0:s.collarMark*Math.PI/180;
 let z=19-10*s.approachMark/100;
 if(['match','latch','memory-optional','memory','depart-ready'].includes(s.stage))z=8.3;
 if(['source-transit','complete'].includes(s.stage))z=17;
 shipGroup.position.copy(center).add(new T.Vector3(s.xMark*.025,s.yMark*.025,z-3));
 if(s.stage==='source-wait')shipGroup.position.copy(center).add(new T.Vector3(1.2,-.9,16));
 if(s.stage==='match')shipGroup.position.z+=s.matchMark*.014;
 shipGroup.rotation.z=reduced?0:s.rollMark*Math.PI/180;
 const memory=s.stage==='memory';lightKey.color.set(memory?0xffcb83:0xc3dbef);lightFill.color.set(memory?0xffd9ac:0x8bb9de);
 camera.position.copy(center).add(new T.Vector3(13,7,27));camera.lookAt(center.x,center.y+.4,center.z+6);
 renderer.render(scene,camera);
}
function render(){updateHud();pose();}
function loop(t){requestAnimationFrame(loop);if(!manual&&renderer){const dt=Math.min(100,Math.max(0,Math.round(t-(lastTime||t))));action('INPUT',{axes:axes()});if(dt)action('TICK',{ms:dt});render();}lastTime=t;}
function resize(){if(!renderer)return;const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render();}
addEventListener('resize',resize);
window.__dockSmoke={ready:false,revision:T.REVISION,snapshot:()=>JSON.parse(save(s)),manual:v=>{manual=!!v;},advance:(ms)=>{action('TICK',{ms});render();return JSON.parse(save(s));},setInput:v=>{action('INPUT',{axes:v});render();},stateAction:(type,extra={})=>{action(type,extra);render();return JSON.parse(save(s));},renderStats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),assetInfo:()=>assetInfo};
async function init(){
 renderer=new T.WebGLRenderer({antialias:false,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setClearColor(0x152632);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;$('world').appendChild(renderer.domElement);
 scene=new T.Scene();scene.background=new T.Color(0x172833);scene.fog=new T.FogExp2(0x172833,.012);
 camera=new T.PerspectiveCamera(50,innerWidth/innerHeight,.1,250);
 scene.add(new T.HemisphereLight(0xc9e1ee,0x483e36,2.1));
 lightKey=new T.DirectionalLight(0xc3dbef,2.7);lightKey.position.set(-10,26,24);scene.add(lightKey);
 lightFill=new T.DirectionalLight(0x8bb9de,1.4);lightFill.position.set(-45,7,-14);scene.add(lightFill);
 const loader=new GLTFLoader();const [station,ship]=await Promise.all([loader.loadAsync('./assets/meridian_assembled_scene.glb'),loader.loadAsync('./assets/Kestrel_base_v001.glb')]);
 assetInfo={station:info(station.scene),kestrel:info(ship.scene)};
 scene.add(station.scene);station.scene.updateMatrixWorld(true);
 // actual collar and six latches reparented about actual aperture center; preserves original rest transforms
 collarGroup=new T.Group();collarGroup.position.copy(center);scene.add(collarGroup);scene.updateMatrixWorld(true);
 for(const name of ['DockCollar_120',...Array.from({length:6},(_,i)=>'P_MeridianDockLatch_'+(121+i))]){
  const o=station.scene.getObjectByName(name);if(!o)throw Error('missing '+name);collarGroup.attach(o);
 }
 shipGroup=new T.Group();shipNose=new T.Group();shipNose.rotation.y=Math.PI/2;shipNose.add(ship.scene);shipGroup.add(shipNose);scene.add(shipGroup);
 // Simple visible arcade guidance rings and centre crosshair, no physical trajectory.
 const line=new T.LineSegments(new T.BufferGeometry().setFromPoints([new T.Vector3(-.5,0,0),new T.Vector3(.5,0,0),new T.Vector3(0,-.5,0),new T.Vector3(0,.5,0)]),new T.LineBasicMaterial({color:0xe0c28b}));line.position.copy(center).add(new T.Vector3(0,0,2.4));scene.add(line);
 resize();window.__dockSmoke.ready=true;requestAnimationFrame(loop);
}
init().catch(e=>{window.__dockSmoke.error=e.message;$('error').style.display='block';$('error').textContent=e.message;});
