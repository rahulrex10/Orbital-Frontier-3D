// M03 native canyon convoy ground consequence. Explicit QA or production with a genuine C01 source receipt.
// Source choice/reward/phase owner stays in game.js; no campaign store writes.
import * as T from 'three';
import {clone as skeletonClone} from 'three/addons/utils/SkeletonUtils.js';
import {GridNav} from './nav.js';
import {MISSIONS} from './story.js';
import {enabledRuntimeFlag,productionCampaignEnabled} from './prototypeRegistry.js';
import {restoredM03Choice} from './m03ChapterWorld.js';
export const M03_GROUND_FLAG='m03GroundOperations';
const pins={
 shuttle:['m05_shuttle.glb','74f21c1ff5e12622f9761653f22f077eaa46a9c5d3d8bd0e31de208a21c80dcf'],
 atlas:['m05_freighter.glb','3386aec9464eaff72f1f1ad84c3c309430ae658aa949024554f03da9d0061549'],
 crewA:['Basin_Civilian_Preview.glb','3c48be73537958eebd46647ab43a8e3b45b6599e97f368242ce7d9bb2e518efc'],
 crewB:['Sky_Civilian_Preview.glb','e35f65ea6bf7cd9bbabbfe590139571a2499f4a5330db94857c719e4c807b861']
};
const exactPhase=MISSIONS[2].phases[1],choice=MISSIONS[2].choice;
const crossingPhase=MISSIONS[2].phases[0],crossingReceipts=new WeakSet();
export function recordM03GroundCrossing(mi,pi,ph,token){if(mi!==2||pi!==0||ph!==crossingPhase||!Number.isSafeInteger(token)||token<0)return null;const r=Object.freeze({phase:ph,token});crossingReceipts.add(r);return r;}
const currentCrossing=(receipt,token)=>!!receipt&&crossingReceipts.has(receipt)&&receipt.phase===crossingPhase&&receipt.token===token;
export function carryM03GroundCrossingOnRetry(receipt,mi,pi,phase,oldToken,newToken){if(mi!==2||pi!==1||phase!==exactPhase||newToken!==oldToken+1||!currentCrossing(receipt,oldToken))return null;crossingReceipts.delete(receipt);return recordM03GroundCrossing(2,0,crossingPhase,newToken);}
export const M03_GROUND_ROUTES=Object.freeze({
 A:Object.freeze({start:[-16,-9],waypoints:[[-14,-17],[3,-5],[4,15]],finish:[11.5,18],speed:2.2,scale:.58,label:'SHUTTLE RESCUE'}),
 B:Object.freeze({start:[16,-8],waypoints:[[24,10],[14,15]],finish:[11.5,18],speed:1.8,scale:.54,label:'ATLAS RELAY ASSIST'})
});
const safe=f=>{try{f()}catch{}};
const resources=root=>{const set=new Set();root?.traverse(o=>{if(o.geometry)set.add(o.geometry);if(o.skeleton)set.add(o.skeleton);for(const m of [o.material].flat())if(m){set.add(m);for(const x of Object.values(m))if(x?.isTexture)set.add(x);}});return set;};
const release=rs=>{for(const r of rs)safe(()=>r.dispose?.());};
export async function loadM03GroundAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[],assets={};try{
  for(const [id,[name,sha]]of Object.entries(pins)){if(!subtle||signal?.aborted)throw Error('M03 ground SHA/cancellation');const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   if(Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')!==sha||signal?.aborted)throw Error('M03 ground SHA/abort '+name);
   const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene)throw Error('M03 ground scene absent');roots.push(g.scene);if(signal?.aborted)throw Error('M03 ground cancelled');
   if(id.startsWith('crew')&&(!g.animations?.find(a=>a.name==='Idle')||!g.animations?.find(a=>a.name==='Walk')))throw Error('M03 crew actual rig clips absent '+id);
   assets[id]=g;
  }
  const owned=new Set(roots.flatMap(r=>[...resources(r)]));let closed=false;return{assets,dispose(){if(closed)return;closed=true;release(owned);}};
 }catch(e){release(new Set(roots.flatMap(r=>[...resources(r)])));throw e;}
}
export function m03GroundGate(search,missionIdx,pi,phase,world,bundle,token,finished=false,group=0,qa=false,receipt=null){
 const isQa=qa&&new URLSearchParams(search).get('qaMissionSelect')==='1';
 return enabledRuntimeFlag(M03_GROUND_FLAG,search)&&(isQa||(!qa&&productionCampaignEnabled(search)&&currentCrossing(receipt,token)))&&missionIdx===2&&pi===1&&phase===exactPhase&&world?.chapterId==='M03.canyonDepot'&&world.relay&&bundle?.assets?.shuttle&&bundle.assets.atlas&&bundle.assets.crewA&&bundle.assets.crewB&&Number.isSafeInteger(token)&&token>=0&&!finished&&group===0?Object.freeze({token,phase}):null;
}
const v=(x,y,z)=>new T.Vector3(x,y,z);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// A path is not accepted just because A* returned it. Sample the complete
// swept vehicle footprint against exact native collision, including corners.
function checkedPath(nav,start,goal,r){
 const path=nav.findPath(...start,...goal,r+.06);if(!path||path.length<2)throw Error('M03 ground no route '+start+' to '+goal);
 if(Math.hypot(path[0].x-start[0],path[0].z-start[1])>.01||Math.hypot(path.at(-1).x-goal[0],path.at(-1).z-goal[1])>.01)throw Error('M03 route substituted endpoint');
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],len=dist(a,b),steps=Math.max(1,Math.ceil(len/.1));for(let j=0;j<=steps;j++){const t=j/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(nav.clearance(x,z)<r-.005)throw Error('M03 route physical footprint collision '+x+','+z);}}
 return path.slice(1).map(p=>({x:p.x,z:p.z}));
}
function advanceAlong(p,path,index,speed,h,nav,r,blocker=null){
 let left=speed*h,moved=0,yaw=null,blocked=false;while(left>1e-9&&index<path.length){const goal=path[index],dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);if(d<1e-6){index++;continue;}const step=Math.min(d,left),x=p.x+dx/d*step,z=p.z+dz/d*step;
  if(nav.clearance(x,z)<r-.005)throw Error('M03 route lost physical footprint');if(blocker&&Math.hypot(x-blocker.x,z-blocker.z)<r+.52){blocked=true;break;}
  p.x=x;p.z=z;left-=step;moved+=step;yaw=Math.atan2(-dz,dx);if(step>=d-1e-7)index++;
 }return{index,moved,yaw,blocked,finished:index>=path.length};
}
export function createM03GroundOperation(world,bundle,gate){
 if(!gate||gate.phase!==exactPhase||!Number.isSafeInteger(gate.token)||world?.chapterId!=='M03.canyonDepot'||!world.relay)throw Error('M03 ground exact source authority required');
 const root=new T.Group();root.name='M03_Native_Convoy_Choice_Consequences';const owned=new Set(),colliders=[],crew=[],vehicles={};let closed=false,selected=null,stage='choose',integrity=100,away=0,elapsed=0,acc=0,used=false,terminal=false,eventQueue=[],distanceTravelled=0,stops=0,laneBlocked=false;
 const emit=(speaker,line)=>eventQueue.push({speaker,line});
 const releaseOperation=()=>{if(closed)return;closed=true;for(const c of colliders){const i=world.circles.indexOf(c);if(i>=0)world.circles.splice(i,1);}safe(()=>world.nav.invalidate());for(const c of crew){safe(()=>c.mixer.stopAllAction());safe(()=>c.mixer.uncacheRoot(c.actor));}safe(()=>root.removeFromParent());release(owned);safe(()=>root.clear());};
 try{
  const a=bundle.assets,baseCircles=world.circles.slice(),navFor=other=>new GridNav({boxes:world.boxes,circles:[...baseCircles,...(other?[other]:[])],bounds:40,cell:1});
  function vehicle(id,key){const config=M03_GROUND_ROUTES[key],model=a[id].scene.clone(true),g=new T.Group();g.name=key==='A'?'M03_Actual_Civilian_Shuttle':'M03_Actual_Atlas_Freighter';g.add(model);model.scale.setScalar(config.scale);model.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(model,true),size=b.getSize(v(0,0,0)),center=b.getCenter(v(0,0,0));model.position.x-=center.x;model.position.z-=center.z;model.position.y-=b.min.y;g.position.set(config.start[0],world.groundHeight(...config.start)+.32,config.start[1]);root.add(g);
   const c={x:g.position.x,z:g.position.z,r:Math.hypot(size.x,size.z)/2+.08,topY:g.position.y+size.y,operationVehicle:true};g.rotation.y=key==='A'?Math.PI/2:-Math.PI/2;
   return {key,g,model,c,config,path:[],segment:0,index:0,nav:null};}
  vehicles.A=vehicle('shuttle','A');vehicles.B=vehicle('atlas','B');
  for(const key of ['A','B']){const veh=vehicles[key],other=vehicles[key==='A'?'B':'A'];veh.nav=navFor(other.c);let start=veh.config.start;for(const target of veh.config.waypoints){veh.path.push(checkedPath(veh.nav,start,target,veh.c.r));start=target;}
   if(veh.nav.clearance(veh.c.x,veh.c.z)<veh.c.r)throw Error('M03 ground vehicle staging blocked');}
  const navCrew=new GridNav({boxes:world.boxes,circles:[...baseCircles,vehicles.A.c,vehicles.B.c],bounds:40,cell:1});
  function person(id,start,board){const src=a[id],actor=skeletonClone(src.scene),g=new T.Group();actor.traverse(o=>{if(o.skeleton)owned.add(o.skeleton);});g.name='M03_Actual_'+id;g.add(actor);root.add(g);g.position.set(start[0],world.groundHeight(...start),start[1]);const mixer=new T.AnimationMixer(actor),idle=mixer.clipAction(src.animations.find(x=>x.name==='Idle')),walk=mixer.clipAction(src.animations.find(x=>x.name==='Walk'));idle.play();walk.play();walk.setEffectiveWeight(0);const path=checkedPath(navCrew,start,board,.42);const c={x:g.position.x,z:g.position.z,r:.42,topY:g.position.y+1.88,operationCrew:true};return{g,actor,mixer,idle,walk,path,index:0,boarded:false,c};}
  crew.push(person('crewA',[-19,-11],[-18.5,-9.9]),person('crewB',[-19,-6],[-18.5,-8.1]));
  for(const item of [...Object.values(vehicles),...crew]){world.circles.push(item.c);colliders.push(item.c);}world.nav.invalidate();
  // Original manifest deck terminal is already in native canyon. Verify a
  // distinct standing point outside its collision and each final ship radius.
  const stand=M03_GROUND_ROUTES.A.finish;if(world.nav.clearance(...stand)<.7||Object.values(vehicles).some(o=>Math.hypot(o.config.waypoints.at(-1)[0]-stand[0],o.config.waypoints.at(-1)[1]-stand[1])<o.c.r+.65))throw Error('M03 manifest stand blocked');
  const cueMaterial=new T.MeshBasicMaterial({color:0x57eff0,transparent:true,opacity:.86}),cueGeometry=new T.TorusGeometry(.85,.055,6,28);owned.add(cueMaterial);owned.add(cueGeometry);const cue=new T.Mesh(cueGeometry,cueMaterial);cue.rotation.x=-Math.PI/2;cue.visible=false;root.add(cue);
  world.group.add(root);
  function select(outcome,saved){if(closed||selected||!restoredM03Choice(world,2,1,choice,outcome,saved))return false;selected=outcome.flag===choice.flagA?'A':'B';stage='approach';emit('LIRA / RADIO',selected==='A'?'Two aboard the shuttle. Meet the crew and open the west lane.':'Atlas needs the relay capacitor. Local recovery dispatched to the shuttle.');return true;}
  function target(){if(!selected)return null;const veh=vehicles[selected];return (stage==='manifest'||stage==='manifestRead')?{x:stand[0],z:stand[1]}:{x:veh.c.x,z:veh.c.z};}
  function near(hero,range,grounded=true){const t=target();return finite(hero?.pos)&&(!grounded||hero.grounded===true&&!hero.flight)&&t&&dist(hero.pos,t)<=range;}
  function prompt(hero){
   if(stage==='choose')return'Choose the stranded shuttle or Atlas freighter.';
   if(stage==='approach')return near(hero,vehicles[selected].c.r+1.7)?(selected==='A'?'ACT · BOARD THE SHUTTLE':'ACT · CONNECT ATLAS CAPACITOR'):'Walk to '+(selected==='A'?'the west shuttle':'Atlas on the east spur');
   if(stage==='boarding')return'Crew boarding · stay beside the shuttle.';
   if(stage==='escort')return laneBlocked&&near(hero,7.5)?'Step aside · clear the transport lane.':(near(hero,7.5)?'Escort in range':'Return to the transport')+' · keep the lane open.';
   if(stage==='relink')return near(hero,vehicles.B.c.r+1.7)?'ACT · RE-LINK ATLAS AT THE EAST BUOY':'Approach Atlas at the east buoy.';
   if(stage==='manifest')return near(hero,1.9)?'ACT · INSPECT THE MANIFEST':'Walk to the original relay manifest terminal.';
   if(stage==='manifestRead')return near(hero,1.9)?'Extra name in the manifest. Is the person extra, or the form wrong? ACT · KEEP THE NAME':'Return to the manifest terminal.';
   return stage==='failed'?'Link lost · retry from the source checkpoint.':'Manifest confirmed.';
  }
  function action(hero){
   if(closed||terminal||!selected||!finite(hero?.pos)||hero.grounded!==true||hero.flight)return false;const veh=vehicles[selected];
   if(stage==='approach'&&near(hero,veh.c.r+1.7)){stage=selected==='A'?'boarding':'escort';emit('VERRIN',selected==='A'?'I can get both of you out. Keep the lane open.':'Bring Atlas clear first. Relay the shuttle coordinates.');return true;}
   if(stage==='relink'&&near(hero,veh.c.r+1.7)){stage='escort';stops++;integrity=100;emit('LIRA / RADIO','East buoy capacitor linked. Bring Atlas to the relay.');return true;}
   if(stage==='manifest'&&near(hero,1.9)){if(selected==='A'&&!crew.every(c=>c.boarded)||selected==='B'&&stops!==1)return false;stage='manifestRead';emit('TARO','Should I erase the extra name?');emit('VERRIN','Is the person extra, or is the form wrong?');return true;}
   if(stage==='manifestRead'&&near(hero,1.9)){stage='done';terminal=true;emit('TARO','I’ll keep the name.');return true;}
   return false;
  }
  function step(dt,hero,token){
   if(closed||terminal||!selected||token!==gate.token||!finite(hero?.pos)||!Number.isFinite(dt)||dt<=0)return;
   acc+=Math.min(dt,.1);let n=0;
   while(acc>=1/120-1e-9&&n++<12){const h=1/120;acc-=h;elapsed+=h;const veh=vehicles[selected],inRange=near(hero,7.5);
    if(stage==='boarding'||stage==='escort'||stage==='relink'){
     if(inRange){away=0;integrity=Math.min(100,integrity+h*5);}else{away+=h;if(away>6)integrity=Math.max(0,integrity-h*12);}
     if(integrity<=0){stage='failed';terminal=true;emit('LIRA / RADIO','We lost the local link. Restart at the last convoy checkpoint.');break;}
    }
    if(stage==='boarding'&&inRange){for(const c of crew){if(c.boarded)continue;const p=c.g.position,m=advanceAlong(p,c.path,c.index,1.45,h,navCrew,.42,hero.pos);c.index=m.index;p.y=world.groundHeight(p.x,p.z);if(m.yaw!==null)c.g.rotation.y=m.yaw+Math.PI/2;c.walk.setEffectiveWeight(m.moved>0?1:0);c.idle.setEffectiveWeight(m.moved>0?0:1);c.mixer.update(h);
      c.c.x=p.x;c.c.z=p.z;if(m.finished){c.boarded=true;c.g.visible=false;const i=world.circles.indexOf(c.c);if(i>=0)world.circles.splice(i,1);world.nav.invalidate();}}
     if(crew.every(c=>c.boarded)){stage='escort';emit('LIRA / RADIO','Both aboard. Stay with the shuttle through the west bend.');}}
    if(stage==='escort'&&inRange){const p=veh.g.position,m=advanceAlong(p,veh.path[veh.segment],veh.index,veh.config.speed,h,veh.nav,veh.c.r,hero.pos);veh.index=m.index;laneBlocked=m.blocked;distanceTravelled+=m.moved;p.y=world.groundHeight(p.x,p.z)+.32;if(m.yaw!==null)veh.g.rotation.y=m.yaw;veh.c.x=p.x;veh.c.z=p.z;
     if(m.finished){veh.segment++;veh.index=0;if(veh.segment>=veh.path.length){stage='manifest';integrity=100;emit('LIRA / RADIO',selected==='A'?'Shuttle secured at the relay. Inspect the manifest.':'Atlas capacitor connected. Inspect the manifest.');}else if(selected==='B'&&veh.segment===1){stage='relink';emit('LIRA / RADIO','The east buoy needs a manual re-link.');}}}
    for(const c of crew)if(!c.boarded&&stage!=='boarding'){c.walk.setEffectiveWeight(0);c.idle.setEffectiveWeight(1);c.mixer.update(h);}
   }
   const t=target();cue.visible=!!t&&stage!=='done'&&stage!=='failed';if(t)cue.position.set(t.x,world.groundHeight(t.x,t.z)+.08,t.z);
  }
  function snapshot(hero){const veh=selected?vehicles[selected]:null,t=target();return{stage,selected,integrity,elapsed,distanceTravelled,stops,laneBlocked,boarded:crew.filter(c=>c.boarded).length,vehicle:veh?[veh.c.x,veh.g.position.y,veh.c.z]:null,target:t?[t.x,world.groundHeight(t.x,t.z),t.z]:null,prompt:prompt(hero),crew:crew.map(c=>({visible:c.g.visible,position:c.g.position.toArray(),boarded:c.boarded})),token:gate.token};}
  function claim(token,phase,outcome,saved){if(closed||used||stage!=='done'||token!==gate.token||phase!==gate.phase||!restoredM03Choice(world,2,1,choice,outcome,saved)||selected!==(outcome.flag===choice.flagA?'A':'B'))return null;used=true;return Object.freeze({phase,token,branch:outcome.flag,boarded:crew.filter(c=>c.boarded).length,stops,distanceTravelled,currencyDelta:0,completeSourcePhase:true});}
  return{select,action,step,snapshot,claim,drainEvents:()=>eventQueue.splice(0),dispose:releaseOperation,root,vehicles,crew};
 }catch(e){releaseOperation();throw e;}
}
export function takeM03GroundAction(input){const pressed=input?.pressed;if(!pressed)return false;const action=pressed.has('melee')||pressed.has('confirm');if(action){pressed.delete('melee');pressed.delete('confirm');}return action;}
