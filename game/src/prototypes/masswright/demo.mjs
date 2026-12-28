import * as T from 'three';import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {makeRoute,MasswrightTraversal,TraversalInput} from './masswright-traversal.mjs';
import {bindOrbitalScene,bindActor,applyActorPosition,respondToEvents} from './masswright-visual.mjs';
const loader=new GLTFLoader(),latch=new TraversalInput(),scene=new T.Scene();scene.background=new T.Color('#152535');scene.fog=new T.Fog('#152535',64,175);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;document.body.prepend(renderer.domElement);
const cam=new T.PerspectiveCamera(59,innerWidth/innerHeight,.09,220);
scene.add(new T.HemisphereLight(0xdce7e6,0x37414c,2.7));const sun=new T.DirectionalLight(0xffe3c1,2.8);sun.position.set(-12,18,8);scene.add(sun);
let route,sim,world,player,guardian,stones,ready=false,padGate=false,padButtons=[],hold=false;let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let messageTimer=0;const position=new T.Vector3(),look=new T.Vector3(),targetLook=new T.Vector3();
const starGeo=new T.BufferGeometry(),starV=[];let seed=612;const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<1200;i++)starV.push((rng()-.5)*170,rng()*75+5,(rng()-.5)*200);starGeo.setAttribute('position',new T.Float32BufferAttribute(starV,3));scene.add(new T.Points(starGeo,new T.PointsMaterial({color:0xa8b9c6,size:.105,transparent:true,opacity:.68})));
const rings=[],anchorMarks=[];
const stableMat=new T.MeshBasicMaterial({color:0xe5b77d,side:T.DoubleSide,transparent:true,opacity:.9});const dimMat=new T.MeshBasicMaterial({color:0x78a7a9,side:T.DoubleSide,transparent:true,opacity:.45});
function marker(l){const o=new T.Mesh(new T.RingGeometry(.86,1.0,36),dimMat);o.rotation.x=-Math.PI/2;o.position.set(l.x,l.y+.032,l.z);scene.add(o);return o;}
function show(t,seconds=2.5){const e=document.querySelector('#cue');e.textContent=t;e.style.opacity=1;document.querySelector('#live').textContent=t;messageTimer=seconds;}
function clear(){latch.clear();sim?.clearInput();padGate=[...(navigator.getGamepads?.()||[])].some(p=>p?.connected);}
function handleEvents(){
 const es=sim.takeEvents();respondToEvents(player,guardian,es);
 for(const e of es){
  if(e.type==='recovering'){clear();show('Returning to last safe ledge');}
  else if(e.type==='recovered'){clear();show('Safe anchor recovered');}
  else if(e.type==='landed'){clear();show('Stable contact — '+(sim.current===1||sim.current===2?'activate relay anchor':sim.current===3?'approach the guardian':'choose next ledge'));}
  else if(e.type==='anchor-activated'){show('Relay '+sim.activated.size+'/2 released · +100');}
  else if(e.type==='interaction-needed')show('Activate this relay before crossing');
  else if(e.type==='anchor-already-active')show('Relay already released');
  else if(e.type==='jet-correction')show('Jet correction used');
  else if(e.type==='anchors-needed')show('Release both relay anchors first');
  else if(e.type==='approach-guardian')show('Move closer to the guardian');
  else if(e.type==='resonance-resolved'){clear();show('Masswright stands down. The relay opens. +250',8);}
 }
}
function render(dt=0,snap=false){
 if(!ready)return;const st=sim.snapshot();applyActorPosition(player,guardian,st,route);
 for(let i=0;i<rings.length;i++){const r=rings[i];r.material=i===st.selected?stableMat:dimMat;r.visible=i!==st.current||st.state==='airborne';}
 for(let i=0;i<anchorMarks.length;i++){const m=anchorMarks[i];m.material.color.set(st.activated.includes(i+1)?0x9bbf9b:0x81a8aa);}
 if(stones){stones.position.set(route.guardian.x,route.guardian.y+.10,route.guardian.z);stones.rotation.y=st.reducedMotion?0:.25*Math.sin(st.fieldPhase*Math.PI*2);stones.visible=true;}
 // Fixed world-up camera, follow behind player in world orientation. Smooth translation only, no involuntary roll/rotation.
 position.set(st.position.x+2.5,st.position.y+3.4,st.position.z+6.4);
 targetLook.set(st.position.x,st.position.y+1.1,st.position.z-3.0);
 if(snap||st.reducedMotion||dt<=0){cam.position.copy(position);look.copy(targetLook);}else{
  const k=1-Math.exp(-9*dt);cam.position.lerp(position,k);look.lerp(targetLook,k);
 }
 cam.up.set(0,1,0);cam.lookAt(look);
 document.querySelector('#landing').textContent='Stable ledge '+(st.selected+1);
 document.querySelector('#state').textContent=st.paused?'Paused':st.state==='airborne'?'Jet-hop':st.state==='resolved'?'Relay open':st.state==='recovering'?'Recovering':'Grounded';
 document.querySelector('#anchors').textContent='Anchors '+st.activated.length+' / 2';document.querySelector('#score').textContent='Score '+st.score+' · Recovery '+st.recoveries;
 document.querySelector('#field').textContent=st.fieldTelegraph?'Field: cue':'Field: steady';
 document.querySelector('#hop').disabled=st.paused||st.state!=='grounded';document.querySelector('#jet').disabled=st.paused||st.state!=='airborne'||!!st.flight?.jetUsed;
 document.querySelector('#interact').disabled=st.paused||st.state!=='grounded';
 document.querySelector('#back').disabled=st.paused||st.state!=='grounded'||st.current===0;
 document.querySelector('#next').disabled=st.paused||st.state!=='grounded'||st.current===3;
 if(messageTimer>0){messageTimer-=dt;if(messageTimer<=0)document.querySelector('#cue').style.opacity=0;}
 renderer.render(scene,cam);
}
function reset(){clear();sim.reset();sim.setReducedMotion(reduced);player.reset();guardian.reset();player.play('Idle');guardian.play('Idle');document.querySelector('#pause').textContent='Pause';render(0,true);}
const act={
 back:()=>sim.select(sim.current-1),next:()=>sim.select(sim.current+1),hop:()=>sim.startHop(),jet:()=>sim.jetHop(),interact:()=>sim.interact(),recover:()=>{clear();sim.requestRecovery();},
 pause:()=>{clear();sim.setPaused(!sim.paused);document.querySelector('#pause').textContent=sim.paused?'Resume':'Pause';},
 reset,assist:()=>{sim.setAssist(!sim.assist);document.querySelector('#assist').textContent=sim.assist?'Assist: on':'Assist: off';},
 motion:()=>{reduced=!reduced;sim.setReducedMotion(reduced);document.querySelector('#motion').textContent=reduced?'Motion: reduced':'Motion: normal';}
};
for(const [id,fn] of Object.entries(act))document.querySelector('#'+id).onclick=()=>{if(ready){fn();handleEvents();render();}};
const moves=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
const presses={Space:'hop',ShiftLeft:'jet',ShiftRight:'jet',KeyE:'interact',KeyQ:'back',KeyR:'next',Escape:'pause'};
window.addEventListener('keydown',e=>{if(!ready)return;if(moves.includes(e.code)||presses[e.code]){e.preventDefault();if(e.repeat)return;if(moves.includes(e.code)){if(!sim.paused&&sim.state!=='recovering')latch.key(e.code,true);}else{act[presses[e.code]]();handleEvents();}}});
window.addEventListener('keyup',e=>{if(moves.includes(e.code)){e.preventDefault();latch.key(e.code,false);}});
window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(ready&&document.hidden){clear();sim.setPaused(true);document.querySelector('#pause').textContent='Resume';}});
document.querySelectorAll('[data-dir]').forEach(b=>{
 b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}if(ready&&!sim.paused&&sim.state!=='recovering')latch.pointer(e.pointerId,b.dataset.dir,true);});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>{e.preventDefault();latch.pointer(e.pointerId,b.dataset.dir,false);});
});
window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();render(0,true);});
window.__m11Smoke={get ready(){return ready},error:null,state:()=>sim?.snapshot(),stats:()=>({revision:T.REVISION,hiddenBridges:world?.hiddenBridges,hiddenDecorCount:world?.hiddenDecor.length,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,playerClips:Object.keys(player?.clips||{}),guardianClips:Object.keys(guardian?.clips||{})}),hold(v){hold=!!v;clear();},advance(seconds,fps,xy=[0,0]){for(let i=0;i<Math.round(seconds*fps);i++){sim.setInput(...xy);sim.advance(1/fps);handleEvents();player.update(1/fps);guardian.update(1/fps);}render(0,true);return sim.snapshot();},reset,hop:()=>{const x=sim.startHop();handleEvents();return x;},interact:()=>{const x=sim.interact();handleEvents();return x;},select:i=>sim.select(i)};
async function boot(){
 const man=await fetch('./assets/orbital_asset_manifest.json').then(r=>{if(!r.ok)throw Error('Manifest missing');return r.json()});route=makeRoute(man);sim=new MasswrightTraversal(route,{reducedMotion:reduced});
 const [vis,v,g,s]=await Promise.all(['orbital_sample_scene.glb','Verrin_v002_PosePreview.glb','masswright_character_base.glb','masswright_orbit_stones.glb'].map(n=>loader.loadAsync('./assets/'+n)));
 world=bindOrbitalScene(vis,route);scene.add(world.scene);player=bindActor(v,['Idle','LandContact','Walk','Turn']);guardian=bindActor(g,['Idle','FieldGesture']);scene.add(player.scene,guardian.scene);stones=s.scene;scene.add(stones);
 for(const l of route.ledges)rings.push(marker(l));
 for(const l of route.ledges.filter(x=>x.anchor)){const o=new T.Mesh(new T.BoxGeometry(.19,.19,.19),new T.MeshBasicMaterial({color:0x81a8aa}));o.position.set(l.x,l.y+.14,l.z+.48);scene.add(o);anchorMarks.push(o);}
 player.play('Idle');guardian.play('Idle');ready=true;show('Choose a stable ledge. Hop across the gap.');render(0,true);
}
let last=performance.now();function loop(now){requestAnimationFrame(loop);const dt=Math.min(.1,(now-last)/1000);last=now;if(!ready)return;
 if(!hold){const pad=[...(navigator.getGamepads?.()||[])].find(p=>p?.connected);
  if(sim.paused||sim.state==='recovering'){padGate=!!pad;padButtons=[];}
  if(padGate&&pad){if((pad.axes||[]).every(a=>Math.abs(a)<.15)&&!(pad.buttons||[]).some(b=>b.pressed))padGate=false;}
  if(!pad){padGate=false;padButtons=[];}
  const pp=padGate?null:pad;latch.setGamepad(pp);
  if(pp){const pressed=(pp.buttons||[]).map(b=>b.pressed);for(const [i,key] of [[0,'hop'],[1,'jet'],[2,'interact'],[4,'back'],[5,'next']])if(pressed[i]&&!padButtons[i])act[key]();padButtons=pressed;}
  const input=latch.sample();sim.setInput(input.x,input.z);sim.advance(dt);handleEvents();
  if(!sim.paused){if(sim.state==='grounded'&&player.current!=='LandContact'){player.play(Math.hypot(input.x,input.z)>.05?'Walk':'Idle');}player.update(dt);guardian.update(dt);}
 }
 render(dt);
}
requestAnimationFrame(loop);boot().catch(e=>{window.__m11Smoke.error=e.message;show('Asset load error: '+e.message,30);});
