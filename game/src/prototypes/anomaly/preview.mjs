import * as T from 'three';
import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {RelayAnomalyFlight,CFG,clamp} from './anomaly-flight.mjs';
const $=id=>document.getElementById(id),keys=new Set();
let sim=new RelayAnomalyFlight({runId:'M05-preview-1',reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});sim.setPaused(true);let serial=1,manual=false;
let renderer,scene,camera,player,convoy,shuttle,mixer,geometryStats={};
const markerGroups={};
function input(){const any=(...s)=>s.some(k=>keys.has(k));return {x:(any('ArrowRight','KeyD')?1:0)-(any('ArrowLeft','KeyA')?1:0),y:(any('ArrowUp','KeyW')?1:0)-(any('ArrowDown','KeyS')?1:0),throttle:any('ShiftLeft','ShiftRight')?.12:any('Space')?1:.55}}
function choose(lane){sim.chooseLane(lane);renderHud()}
for(const [key,n] of [['left','left'],['right','right']])$(key).onclick=()=>choose(n);
function togglePause(){if(sim.state.done)return;sim.setPaused(!sim.paused);keys.clear();renderHud()}
$('start').onclick=togglePause;$('motion').onclick=()=>{sim.setReducedMotion(!sim.reducedMotion);renderHud()};$('reset').onclick=()=>{reset();renderHud()}
function reset(){const motion=sim.reducedMotion;sim=new RelayAnomalyFlight({runId:'M05-preview-'+(++serial),reducedMotion:motion});sim.setPaused(true);keys.clear();if(mixer)mixer.setTime(0)}
for(const b of document.querySelectorAll('[data-key]')){let k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);b.classList.add('active')});const up=e=>{keys.delete(k);b.classList.remove('active')};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)}
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','ShiftLeft','ShiftRight','KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyP'].includes(e.code)){e.preventDefault();if(e.code==='KeyQ'&&!e.repeat)choose('left');else if(e.code==='KeyE'&&!e.repeat)choose('right');else if(e.code==='KeyP'&&!e.repeat)togglePause();else keys.add(e.code)}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();sim.setPaused(true);renderHud()});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();sim.setPaused(true);renderHud()}});
function stats(g){let p=0,n=0,tri=0;g.traverse(o=>{n++;if(o.isMesh){p++;tri+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;}});return {nodes:n,primitives:p,triangles:tri}}
function shipGroup(g,radius){let box=new T.Box3().setFromObject(g,true),size=box.getSize(new T.Vector3());let outer=new T.Group();const content=new T.Group();content.add(g);content.rotation.y=Math.PI/2;content.scale.setScalar(radius*2/size.length());outer.add(content);scene.add(outer);return outer}
function setPos(o,p){o.position.set(p.x,p.y,-p.s)}
function ring(x,s,r,color){let g=new T.Mesh(new T.TorusGeometry(r,.085,5,44),new T.MeshBasicMaterial({color,transparent:true,opacity:.80}));g.position.set(x,0,-s);scene.add(g);return g}
function route(lane,color){let side=lane==='left'?-1:1,g=[];for(const s of [55,78,111,145,174,199])g.push(ring(side*CFG.laneX,s,s===199?8:4.0,color));markerGroups[lane]=g;
 let pts=[55,78,111,145,174,199].map(s=>new T.Vector3(side*CFG.laneX,-.2,-s)),line=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineDashedMaterial({color,dashSize:2.4,gapSize:3.3,transparent:true,opacity:.3}));line.computeLineDistances();scene.add(line);g.push(line);
}
function drawMap(s){const c=$('map'),ctx=c.getContext('2d');const w=c.width,h=c.height;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#11202d';ctx.fillRect(0,0,w,h);
 let scale=1.38,cx=w*.5,y0=h*.84-(CFG.centerS-s.s)*.62,cy=(x,d)=>[cx+x*scale,h*.84-(d-s.s)*.62];
 ctx.save();ctx.beginPath();ctx.rect(2,2,w-4,h-4);ctx.clip();
 for(const [r,col] of [[CFG.cautionR,'#b69a64'],[CFG.forbiddenR,'#ae6e59']]){ctx.strokeStyle=col;ctx.beginPath();ctx.ellipse(cx,y0,r*scale,r*.62,0,0,Math.PI*2);ctx.stroke()}
 for(const k of [-1,1]){let [x,a]=cy(k*CFG.laneX,55),[,b]=cy(k*CFG.laneX,199);ctx.strokeStyle=k<0?'#83d3c2':'#d3b77c';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(x,a);ctx.lineTo(x,b);ctx.stroke();ctx.setLineDash([])}
 const dot=(p,color,r)=>{const [x,y]=cy(p.x,p.s);ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()};
 dot(s.convoy,'#f1d0a0',4);if(s.shuttleStatus==='awaiting')dot(s.shuttle,'#8ac9d1',4);dot(s,'#eaf0ec',5);ctx.restore();
 ctx.fillStyle='#b3c9cf';ctx.font='10px system-ui';ctx.fillText('RELAY ROUTE',8,14);ctx.fillText('L',12,h-7);ctx.fillText('R',w-16,h-7)
}
function renderHud(){
 const s=sim.snapshot();if(s.done)sim.claimReward();$('progress').textContent=Math.min(100,Math.floor(s.s/CFG.finishS*100))+'%';$('speed').textContent=s.speed.toFixed(1);$('rescue').textContent=s.shuttleStatus==='secured'?'SECURED':s.shuttleStatus==='missed'?'Bypassed':'Awaiting';$('escort').textContent=s.escortStatus.replace('_',' ');
 $('warning').dataset.state=s.warning;
 $('warning').textContent=s.warning==='DANGER'?'CAUTION · Keep outward!':s.warning==='DRIFT'?'DRIFT · Correct toward the lane.':'CLEAR · Keep to a marked lane.';
 $('left').disabled=$('right').disabled=s.locked||s.done;$('left').classList.toggle('chosen',s.lane==='left');$('right').classList.toggle('chosen',s.lane==='right');
 $('start').textContent=s.done?'COMPLETE':s.paused?'START / RESUME':'PAUSE';$('start').disabled=s.done;$('motion').textContent=s.reducedMotion?'Motion: Reduced':'Motion: Full';
 let note=s.done?'PASSAGE COMPLETE · Salvage '+s.result.salvage+' · '+(s.rescueCount?'Shuttle rescued':'Convoy clear'):s.paused?'Paused. Select a lane before lock; resume to fly.':s.t<=s.noticeUntil?s.notice:s.phase==='approach'?'Move toward '+s.lane+' lane before the relay.':s.phase==='exit'?'Line up with the '+s.lane+' exit gate.':(s.lane==='left'&&s.shuttleStatus==='awaiting'?'Slow beside shuttle in left lane.':'Stay in the marked lane outside the anomaly.');
 $('notice').textContent=note;drawMap(s);return s
}
function draw(){
 if(!renderer)return;let s=renderHud();
 setPos(player,s);setPos(convoy,s.convoy);setPos(shuttle,s.shuttle);shuttle.visible=s.shuttleStatus!=='missed';
 player.rotation.z=s.reducedMotion?0:-s.vx*.025;player.rotation.x=s.reducedMotion?0:-s.vy*.018;
 for(const lane of ['left','right'])for(const o of markerGroups[lane]){if(o.material)o.material.opacity=s.lane===lane?(o.isLine?.40:.85):(o.isLine?.13:.24)}
 if(mixer&&!s.reducedMotion)mixer.setTime(s.t*.08);
 camera.position.set(s.x*.75,s.y+9,-s.s+19);camera.lookAt(s.x*.62,s.y,-s.s-44);
 renderer.render(scene,camera)
}
function frame(ts){const dt=last?Math.min((ts-last)/1000,.25):0;last=ts;if(!manual)sim.advance(dt,input());draw();requestAnimationFrame(frame)}
let last=0;
async function start(){
 scene=new T.Scene();scene.background=new T.Color('#0c1622');camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.1,380);
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;$('world').append(renderer.domElement);
 scene.add(new T.HemisphereLight(0xdde6ee,0x293a47,2.2));let sun=new T.DirectionalLight(0xffd9a9,2.9);sun.position.set(30,40,18);scene.add(sun);
 let fill=new T.DirectionalLight(0x9dbbd9,1.05);fill.position.set(-20,8,-56);scene.add(fill);
 const gl=new GLTFLoader(),files=['relay_anomaly_visual.glb','anomaly_safe_boundary_markers.glb','Kestrel_base_v001.glb','Freighter_ArtBase_v001.glb','Shuttle_ArtBase_v001.glb'];
 const [a,b,p,c,sh]=await Promise.all(files.map(f=>gl.loadAsync('./assets/'+f)));for(const [i,g] of [a,b,p,c,sh].entries())geometryStats[files[i]]=stats(g.scene);
 a.scene.position.set(0,0,-CFG.centerS);b.scene.position.copy(a.scene.position);scene.add(a.scene,b.scene);mixer=new T.AnimationMixer(a.scene);for(const clip of a.animations)mixer.clipAction(clip).play();
 player=shipGroup(p.scene,CFG.shipR);convoy=shipGroup(c.scene,2.5);shuttle=shipGroup(sh.scene,1.6);
 // Sparse deterministic star field, original points, no external imagery.
 const stars=[];let seed=471;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<520;i++)stars.push((rand()-.5)*280,(rand()-.5)*145,-rand()*380);
 const st=new T.BufferGeometry();st.setAttribute('position',new T.Float32BufferAttribute(stars,3));scene.add(new T.Points(st,new T.PointsMaterial({color:0x8399ad,size:.18,transparent:true,opacity:.7})));
 route('left',0x7eb7ad);route('right',0xc5a776);
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 draw();window.__anomalySmoke={
  ready:true,revision:T.REVISION,geometryStats,
  snapshot:()=>sim.snapshot(),
  manual:w=>{manual=w},
  reset:()=>{reset();sim.setPaused(false);draw()},
  // Deterministic test-only adapter; no auto-pilot in player controls.
  advance:(seconds,fps,lane,slow)=>{
   const side=lane==='left'?-1:1;for(let i=0;i<Math.round(seconds*fps)&&!sim.state.done;i++)sim.advance(1/fps,s=>({x:clamp((side*26-s.x)*.17-s.vx*.04,-1,1),y:clamp((1-s.y)*.20-s.vy*.04,-1,1),throttle:slow&&s.s>76&&s.s<101?.12:.68,lane}));
   draw();return sim.snapshot()
  },
  renderStats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})
 };
 requestAnimationFrame(frame)
}
start().catch(e=>{$('error').style.display='block';$('error').textContent='WebGL preview unavailable: '+e.message;window.__anomalySmoke={error:e.message};console.error(e)});
