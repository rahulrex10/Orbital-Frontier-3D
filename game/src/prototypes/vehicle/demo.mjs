import * as T from 'three';import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {ArcadeVehicle,InputLatch,MODES,MERIDIAN,makeTrack} from './vehicle-controls.mjs';
import {bindVehicleVisuals,applyVehicleVisuals} from './vehicle-visual.mjs';
const track=makeTrack(),latch=new InputLatch(),loader=new GLTFLoader();let sim=new ArcadeVehicle('bike',track),car=null,pivots={},loading=false,ready=false,testHold=false,padGate=false,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=new T.Scene();scene.background=new T.Color('#1f303e');scene.fog=new T.Fog('#1f303e',42,150);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;document.body.prepend(renderer.domElement);
const cam=new T.PerspectiveCamera(60,innerWidth/innerHeight,.12,230);
scene.add(new T.HemisphereLight(0xe4dbc8,0x2c3c49,2.25));
const sun=new T.DirectionalLight(0xffe8cc,2.6);sun.position.set(-12,15,7);scene.add(sun);
const trackGroup=new T.Group();trackGroup.name='PrototypeDeck7.2m';scene.add(trackGroup);
function strip(offsetA,offsetB,top,mat){
 const steps=Math.ceil(track.length/.8),verts=[],idx=[];
 for(let i=0;i<=steps;i++){const s=track.length*i/steps;for(const u of [offsetA,offsetB]){const p=track.pose(s,u);verts.push(p.x,top,p.z);}}
 for(let i=0;i<steps;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();
 const o=new T.Mesh(g,mat);trackGroup.add(o);return o;
}
const steel=new T.MeshStandardMaterial({color:0x56636b,roughness:.94,side:T.DoubleSide}),metal=new T.MeshStandardMaterial({color:0x87765e,roughness:.9,side:T.DoubleSide}),lane=new T.MeshStandardMaterial({color:0x81b9ba,emissive:0x254447,roughness:.9,side:T.DoubleSide});
strip(-3.6,3.6,MERIDIAN.deckHeight,steel);strip(-3.55,-3.36,MERIDIAN.deckHeight+.018,metal);strip(3.36,3.55,MERIDIAN.deckHeight+.018,metal);strip(-.047,.047,MERIDIAN.deckHeight+.025,lane);
for(const s of [-2.9,2.9])strip(s-.045,s+.045,MERIDIAN.deckHeight+.015,lane);
// Real dimensions; this is original lightweight demo deck geometry, not the actual Meridian modular level.
const beamMat=new T.MeshStandardMaterial({color:0x665c4c,roughness:.92});
for(let s=0;s<track.length;s+=8){for(const side of [-1,1]){const p=track.pose(s,side*3.53);const o=new T.Mesh(new T.BoxGeometry(.13,.52,.13),beamMat);o.position.set(p.x,p.y+.26,p.z);trackGroup.add(o);}}
for(const cp of track.checkpoints){const p=track.pose(cp.s);const g=new T.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=-p.heading;
 const m=new T.MeshStandardMaterial({color:cp.branch?0xcaa572:0x9ebbb7,emissive:cp.branch?0x382719:0x1f4544,roughness:.9});
 for(const side of [-1,1]){const o=new T.Mesh(new T.BoxGeometry(.18,2.7,.20),m);o.position.set(side*3.49,1.35,0);g.add(o);}
 const bar=new T.Mesh(new T.BoxGeometry(7.14,.18,.20),m);bar.position.set(0,2.70,0);g.add(bar);trackGroup.add(g);}
const stars=new T.BufferGeometry();const ar=[];let seed=17;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}for(let i=0;i<900;i++)ar.push((rand()-.5)*240,rand()*110+8,(rand()-.5)*260-54);stars.setAttribute('position',new T.Float32BufferAttribute(ar,3));scene.add(new T.Points(stars,new T.PointsMaterial({color:0xaebaba,size:.12,transparent:true,opacity:.65})));
const vehicleGroup=new T.Group();scene.add(vehicleGroup);
async function select(mode){
 if(loading)return;loading=true;clear();if(car){vehicleGroup.remove(car);car=null;}
 sim=new ArcadeVehicle(mode,track,{reducedMotion:reduce});ready=false;
 try{const gltf=await loader.loadAsync('./assets/'+MODES[mode].file);car=gltf.scene;vehicleGroup.add(car);
 pivots=bindVehicleVisuals(car,mode);
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
 document.querySelectorAll('[data-branch]').forEach(b=>b.classList.toggle('active',b.dataset.branch==='auto'));
 document.querySelector('#mission').textContent=MODES[mode].mission+' · '+MODES[mode].name;
 ready=true;render();return true;
 }catch(e){window.__vehicleSmoke.error=e.message;throw e;}finally{loading=false;}
}
let messageTimer=0;
function show(txt){const e=document.querySelector('#message');e.textContent=txt;e.style.opacity=1;messageTimer=2;}
function consume(events){
 for(const e of events){if(e.type==='recovering'){latch.clear();show(e.reason==='missed-branch'?'Missed branch: returning to checkpoint':'Returning to last checkpoint');}
 if(e.type==='recovered'){latch.clear();show('Recovered — press accelerate to continue');}
 if(e.type==='checkpoint')show(e.id+' cleared +100');
 if(e.type==='branch')show('Branch '+e.chosen+' selected');
 if(e.type==='rescue')show('Rescue approach reward +150');
 if(e.type==='complete'){latch.clear();show('Route complete');}}
}
function render(dt=0){
 const st=sim.snapshot(),cfg=sim.config;
 vehicleGroup.position.set(st.x,st.y-cfg.groundY,st.z);vehicleGroup.rotation.set(0,-st.heading,0,'YXZ');
 if(car)applyVehicleVisuals(car,pivots,st);
 const forward=new T.Vector3(Math.sin(st.heading),0,-Math.cos(st.heading)),pos=new T.Vector3(st.x,st.y,st.z);
 // Chase cam stays upright; reduced motion already removes lean/slip. Position follows immediately for deterministic tests.
 cam.position.copy(pos).addScaledVector(forward,-7.2);cam.position.y+=3.8;const ahead=pos.clone().addScaledVector(forward,4.2);ahead.y+=.6;cam.lookAt(ahead);
 document.querySelector('#speed').innerHTML=Math.round(st.speed)+' <small>ARCADE m/s</small>';
 document.querySelector('#status').innerHTML='Checkpoint '+st.checkpoint+'/4<br>Score '+st.score+' · Recoveries '+st.recoveries+(st.paused?'<br>PAUSED':'');
 document.querySelector('#bar').style.width=(100*st.progress/st.trackLength)+'%';
 if(messageTimer>0){messageTimer-=dt;if(messageTimer<=0)document.querySelector('#message').style.opacity=0;}
 renderer.render(scene,cam);
}
const handled=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'];
window.addEventListener('keydown',e=>{if(handled.includes(e.code)){e.preventDefault();if(!e.repeat&&!sim.paused&&sim.state==='running')latch.key(e.code,true);}});
window.addEventListener('keyup',e=>{if(handled.includes(e.code)){e.preventDefault();latch.key(e.code,false);}});
function clear(){latch.clear();sim.clearInput();padGate=[...(navigator.getGamepads?.()||[])].some(x=>x?.connected);}
window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();sim.setPaused(true);document.querySelector('#pause').textContent='Resume';}});
for(const b of document.querySelectorAll('[data-action]')){
 b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture?.(e.pointerId);}catch{}if(!sim.paused&&sim.state==='running')latch.pointer(e.pointerId,b.dataset.action,true);});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>{e.preventDefault();latch.pointer(e.pointerId,b.dataset.action,false);});}
for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>select(b.dataset.mode));
for(const b of document.querySelectorAll('[data-branch]'))b.addEventListener('click',()=>{if(sim.selectBranch(b.dataset.branch))document.querySelectorAll('[data-branch]').forEach(x=>x.classList.toggle('active',x===b));});
document.querySelector('#pause').onclick=()=>{clear();sim.setPaused(!sim.paused);document.querySelector('#pause').textContent=sim.paused?'Resume':'Pause';};
document.querySelector('#reset').onclick=()=>{clear();sim.reset();sim.setReducedMotion(reduce);document.querySelector('#pause').textContent='Pause';document.querySelectorAll('[data-branch]').forEach(b=>b.classList.toggle('active',b.dataset.branch==='auto'));render();};
document.querySelector('#recover').onclick=()=>{clear();sim.requestRecovery();consume(sim.takeEvents());};
document.querySelector('#motion').onclick=()=>{reduce=!reduce;sim.setReducedMotion(reduce);document.querySelector('#motion').textContent=reduce?'Motion: reduced':'Motion: normal';};
window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();render();});
window.__vehicleSmoke={get ready(){return ready;},error:null,snapshot:()=>sim.snapshot(),input:()=>latch.sample(),select,
 stats:()=>({revision:T.REVISION,pivots:Object.fromEntries(Object.entries(pivots).map(([k,a])=>[k,a.map(x=>x.name)])),trackWidth:MERIDIAN.width,renderCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
 hold(v){testHold=!!v;clear();},advance(sec,fps,input){for(let i=0;i<Math.round(sec*fps);i++){sim.setInput(input);sim.advance(1/fps);}consume(sim.takeEvents());render();return sim.snapshot();},reset(){clear();sim.reset();sim.setReducedMotion(reduce);render();},recover(){sim.requestRecovery();consume(sim.takeEvents());render();return sim.snapshot();}};
let last=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;if(!ready)return;if(!testHold){
 // Controller disconnect and held triggers after pause/recovery cannot create a stuck accelerator: wait for neutral.
 const pads=navigator.getGamepads?.()||[];const pad=[...pads].find(x=>x?.connected);
 if(sim.paused||sim.state!=='running')padGate=!!pad;
 if(padGate&&pad){const neutral=(Math.abs(pad.axes?.[0]||0)<.14)&&!(pad.buttons?.[0]?.pressed||pad.buttons?.[1]?.pressed||pad.buttons?.[2]?.pressed||(pad.buttons?.[6]?.value||0)>.05||(pad.buttons?.[7]?.value||0)>.05);if(neutral)padGate=false;}
 if(!pad)padGate=false;
 latch.setGamepad(padGate?null:pad||null);sim.setInput(latch.sample());sim.advance(dt);consume(sim.takeEvents());}
 render(dt);}
requestAnimationFrame(frame);select('bike');
