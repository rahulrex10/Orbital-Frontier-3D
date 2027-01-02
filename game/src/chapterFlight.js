/* Native chapter-specific flight routing. Scene state is local to the source phase;
 * only the existing host owns phase completion, campaign decisions, rewards, and saves. */
import * as T from 'three';
import {makeFlightGuide} from './flightGuide.js';
import {clamp} from './tuning.js';
const stepSize=1/120;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.s-b.s);
const point=(name,x,y,s)=>Object.freeze({name,x,y,s});
const route=(...points)=>Object.freeze(points);
const cold=point('COLD MOON',-22,4,68),warm=point('WARM MOON',22,-4,126);
export const BINARY_ROUTE=Object.freeze({
 id:'M13.C03',launch:point('CHART DOCK',0,0,0),fork:18,
 moons:Object.freeze([{...cold,key:'cold',radius:7,assist:17},{...warm,key:'warm',radius:9,assist:19}]),
 close:route(point('COLD MOON ARC',-10,4,68),point('WARM MOON ARC',9,-4,126),point('CHOIR LISTENING RELAY',0,0,183)),
 safe:route(point('OUTER COLD RECEIVER',29,7,68),point('OUTER WARM RECEIVER',-29,-5,126),point('CHOIR LISTENING RELAY',0,0,183)),
});
export function recordChartReach(mi,pi,ph,token,race,inspected=false){return inspected===true&&mi===12&&pi===1&&ph?.type==='reach'&&ph.marker==='Observatory'&&race?.token===token&&race.evidence==='M13/P0/crossing:CRYSTAL GRAND PRIX'&&Number.isInteger(token)?Object.freeze({token,phase:'M13.C02'}):null;}
export function binarySurveyEligible(search,mi,pi,ph,token,receipt,assets,finished=false){const q=new URLSearchParams(search);return !finished&&q.get('m13Chart')==='1'&&q.get('m13BinarySurvey')==='1'&&mi===12&&pi===2&&ph?.type==='wave'&&ph.text==='Hold the spur while the chart uploads'&&receipt?.token===token&&receipt.phase==='M13.C02'&&assets?.cold?.isObject3D&&assets?.warm?.isObject3D;}
// No timed progression: fly to the branch, physically rendezvous with each receiver,
// release thrust to stop, then hold SCAN nearby. Collision/missed receiver returns to
// the previous real receiver (or chart dock); both routes yield the same native result.
export class ChapterFlight {
 constructor(spec=BINARY_ROUTE){this.spec=spec;this.mode='binarySurvey';this.label='BINARY MOON SURVEY';this.courseLen=spec.close.at(-1).s;this.x=0;this.y=0;this.s=0;this.vx=0;this.vy=0;this.speed=0;this.t=0;this.accum=0;this.path=null;this.index=0;this.dwell=0;this.done=false;this.won=false;this.hull=100;this.cells=100;this.slingshotTimer=0;this.slingshotChain=0;this.slingshotSpeed=0;this.kills=0;this.captured=0;this.missileCd=0;this.boost=0;this.hurt=0;this.events=[];this.recoveries=0;this.lastError='';this.awaitNeutral=false;this.gates=[];this.scans=[];this.assists=new Set();this.checkpoint={...spec.launch};}
 get target(){return this.path?this.spec[this.path][this.index]??null:null;}
 get hint(){if(this.done)return 'CHOIR SIGNAL RECORDED';if(this.awaitNeutral)return (this.lastError?this.lastError+' · ':'')+'Release flight controls to resume';if(!this.path)return 'Steer LEFT for twin arcs or RIGHT for safe outer receivers';if(this.lastError)return this.lastError;const p=this.target;const dir=(Math.abs(p.x-this.x)>3?(p.x>this.x?' RIGHT':' LEFT'):'')+(Math.abs(p.y-this.y)>3?(p.y>this.y?' UP':' DOWN'):'');return `${p.name} · ${Math.round(distance(this,p))}m${dir} · ${this.dwell>0?'RECORDING '+Math.round(this.dwell/1.2*100)+'%':'Stop nearby; hold SCAN'}`;}
 recover(reason){if(this.done)return;Object.assign(this,{x:this.checkpoint.x,y:this.checkpoint.y,s:this.checkpoint.s,vx:0,vy:0,speed:0,dwell:0,boost:0,slingshotTimer:0,slingshotSpeed:0,lastError:reason,awaitNeutral:true,accum:0});this.recoveries++;this.hurt=.8;this.events.push('hit');}
 advance(dt,x=0,y=0,thrust=false,brake=false,scan=false){if(this.done||!Number.isFinite(dt)||dt<0)return;if(this.awaitNeutral){const neutral=(!Number.isFinite(x)||Math.abs(x)<=.05)&&(!Number.isFinite(y)||Math.abs(y)<=.05)&&!thrust&&!brake&&!scan;if(neutral){this.awaitNeutral=false;this.lastError='';}return;}this.accum+=Math.min(.1,dt);while(this.accum+1e-10>=stepSize&&!this.done){this.accum-=stepSize;this.step(stepSize,clamp(Number.isFinite(x)?x:0,-1,1),clamp(Number.isFinite(y)?y:0,-1,1),!!thrust,!!brake,!!scan);}}
 step(h,x,y,thrust,brake,scan){this.t+=h;this.hurt=Math.max(0,this.hurt-h);if(this.hurt===0)this.lastError='';this.slingshotTimer=Math.max(0,this.slingshotTimer-h);const near=this.path==='close'?this.spec.moons.find(m=>distance(this,m)<m.assist&&distance(this,m)>m.radius+2):null;
 if(near&&thrust&&!scan&&!this.assists.has(near.key)){this.assists.add(near.key);this.slingshotChain=this.assists.size;this.slingshotTimer=2;this.slingshotSpeed=8;this.events.push('slingshot');}
 const speedTarget=brake||scan||!thrust?0:18+(this.slingshotTimer>0?8:0);const approach=(v,target,r)=>v+clamp(target-v,-r*h,r*h);
 this.speed=approach(this.speed,speedTarget, speedTarget===0?25:10);this.vx=approach(this.vx,x*13,35);this.vy=approach(this.vy,y*10,30);this.x=clamp(this.x+this.vx*h,-37,37);this.y=clamp(this.y+this.vy*h,-13,13);this.s+=this.speed*h;
 if(!this.path&&this.s>=this.spec.fork){if(Math.abs(this.x)>=7){this.path=this.x<0?'close':'safe';this.events.push('gate');}else{this.s=this.spec.fork;this.speed=0;}}
 if(this.path){for(const m of this.spec.moons)if(distance(this,m)<m.radius+1.2){this.recover('Moon exclusion zone · retry from receiver');return;}
 const p=this.target;if(this.s>p.s+10){this.recover('Receiver missed · release thrust sooner');return;}
 if(distance(this,p)<3.5&&Math.hypot(this.vx,this.vy,this.speed)<2.2&&scan&&(this.path!=='close'||this.index===2||this.assists.has(this.spec.moons[this.index].key))){this.dwell+=h;if(this.dwell+1e-8>=1.2){this.scans.push(p.name);this.checkpoint={...p};this.index++;this.dwell=0;this.events.push('gate');if(this.index===this.spec[this.path].length){this.done=true;this.won=true;this.speed=0;}}}else this.dwell=0;}
 }
 get snapshot(){return {route:this.path,scans:[...this.scans],assists:[...this.assists],x:this.x,y:this.y,s:this.s,speed:this.speed,dwell:this.dwell,done:this.done,won:this.won,retries:this.recoveries,awaitNeutral:this.awaitNeutral};}
}
// The chart GLB's two independently authored moon nodes and current source Kestrel
// are session-owned. All new route markers/materials are scene-owned and disposed.
export function makeBinarySurveyCourse(templates,env,moons){const sim=new ChapterFlight(),scene=new T.Scene(),camera=new T.PerspectiveCamera(64,16/9,.1,650),owned=[];let closed=false;
 const safe=f=>{try{f();}catch{}},releaseOwned=()=>{for(const child of [...scene.children])safe(()=>scene.remove(child));for(const r of new Set(owned))safe(()=>r.dispose?.());owned.length=0;};
 const keep=r=>(owned.push(r),r),markerMat=keep(new T.MeshStandardMaterial({color:0x75ebdb,emissive:0x28b4a9,emissiveIntensity:1.4})),safeMat=keep(new T.MeshStandardMaterial({color:0xffc677,emissive:0xc48c32,emissiveIntensity:1.3}));
 const place=(o,p)=>o.position.set(p.x,p.y,-p.s);const makeModel=(tpl,p,r)=>{if(!tpl?.isObject3D)throw Error('Binary survey named asset missing');const root=new T.Group(),o=tpl.clone(true);o.position.set(0,0,0);o.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(o);const size=bounds.getSize(new T.Vector3());const diam=Math.max(size.x,size.y,size.z);if(!Number.isFinite(diam)||diam<=0)throw Error('Binary survey invalid asset bounds');o.position.sub(bounds.getCenter(new T.Vector3()));root.add(o);root.scale.setScalar(r*2/diam);place(root,p);scene.add(root);return root;};
 try {scene.background=new T.Color(0x071a35);scene.environment=env;scene.add(new T.HemisphereLight(0x9edaff,0x30254d,2));const sun=new T.DirectionalLight(0xffdfc2,3);sun.position.set(-30,40,25);scene.add(sun);
 const stars=[];for(let i=0;i<500;i++){const f=i*2.39996323, a=(i*73%251)/250-.5;stars.push(240*Math.cos(f),a*260,-80-200*Math.sin(f));}scene.add(new T.Points(keep(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3))),keep(new T.PointsMaterial({color:0xcbd9f2,size:.65}))));
 const moonBodies=sim.spec.moons.map(m=>makeModel(moons[m.key],m,m.radius));const ship=makeModel(templates.Kestrel,{x:0,y:0,s:0},1.8);
 ship.name='M13_Survey_Kestrel';
 const receiveGeo=keep(new T.OctahedronGeometry(.85)),receivers=[];for(const key of ['close','safe'])for(const [i,p] of sim.spec[key].entries()){if(key==='safe'&&i===2)continue;const root=new T.Group();const core=new T.Mesh(receiveGeo,key==='safe'?safeMat:markerMat);root.add(core);const halo=new T.Mesh(keep(new T.TorusGeometry(3.5,.075,4,40)),key==='safe'?safeMat:markerMat);halo.name='ReceiverCaptureRange';root.add(halo);const panel=new T.Mesh(keep(new T.BoxGeometry(2.5,.28,1.5)),keep(new T.MeshStandardMaterial({color:0x35667a,metalness:.6,roughness:.3})));root.add(panel);panel.position.y=-1;place(root,p);scene.add(root);receivers.push({key,i,p,root});}
 const guides=['close','safe'].map(key=>{const guide=makeFlightGuide([sim.spec.launch,{x:key==='close'?-10:10,y:0,s:sim.spec.fork},...sim.spec[key]],{color:key==='close'?0x75ebdb:0xffc677,width:2.5,name:'M13_'+key+'_FlightRibbon'});owned.push(...guide.resources);scene.add(guide.root);return{key,root:guide.root};});
 const forkMarkers=[[-10,markerMat],[10,safeMat]].map(([x,mat])=>{const o=new T.Mesh(receiveGeo,mat);place(o,{x,y:0,s:18});scene.add(o);return o;});
 const platform=makeModel(templates.OrbitalGate,{x:0,y:-3,s:183},3);platform.name='ChoirListeningRelay';const dock=makeModel(templates.OrbitalGate,{x:0,y:-3,s:-5},4);dock.name='SpurDepartureDock';
 function draw(renderer,aspect){if(closed)return;place(ship,sim);ship.rotation.set(sim.vy*.03,Math.PI/2,-sim.vx*.035,'ZXY');camera.aspect=Math.max(.35,aspect);camera.fov=aspect<1?84:64;camera.updateProjectionMatrix();camera.position.set(sim.x*.9,sim.y+4,-sim.s+11);camera.lookAt(sim.x,sim.y,-sim.s-10);for(const guide of guides)guide.root.visible=!sim.done&&(!sim.path||guide.key===sim.path);for(const obj of forkMarkers)obj.visible=!sim.path;for(const r of receivers)r.root.visible=(!sim.path||r.key===sim.path||r.i===2)&&r.i>=sim.index;renderer.setRenderTarget(null);renderer.render(scene,camera);}
 return {sim,scene,moonBodies,receivers,biome:{name:'LUMEN BINARY MOONS'},draw,projectLocks(width,height){const p=sim.target;if(!p)return {locks:[],gate:null};const v=new T.Vector3(p.x,p.y,-p.s).project(camera);if(v.z>1||v.z< -1)return {locks:[],gate:null};return {locks:[],gate:{sx:(v.x+1)*width/2,sy:(1-v.y)*height/2,dist:Math.round(distance(sim,p)),kind:'receiver'}};},dispose(){if(closed)return;closed=true;releaseOwned();}};
 }catch(e){closed=true;releaseOwned();throw e;}
}
