// Native M13 alternate: reuse the original four-wheel rig and real authored road.
// This is a bounded arcade track (not a free-roaming car simulator), with manual
// throttle/braking/lateral steering/drift and physical checkpoint validation.
import * as T from 'three';
import {bindVehicleVisuals,applyVehicleVisuals} from './prototypes/gravcar/vehicle-visual.mjs';
import {MODES} from './prototypes/gravcar/vehicle-controls.mjs';
import {MISSIONS} from './story.js';
const receipts=new WeakMap(),consumed=new WeakSet(),raceAuthorities=new WeakMap();
const SCOUTS=Object.freeze([
 Object.freeze({name:'VEX',start:10,lane:-1.85,top:16.4,accel:6.3,tint:0xe4a264}),
 Object.freeze({name:'KAI',start:17,lane:1.85,top:18.2,accel:6.9,tint:0x77b9d6}),
 Object.freeze({name:'NYX',start:27,lane:-1.85,top:20,accel:7.1,tint:0xc99ce9})
]);
const cfg=MODES.car;
const distance=(p,t)=>{const a=Math.min(t,p.top/p.accel);return p.start+.5*p.accel*a*a+p.top*Math.max(0,t-a);};
const speed=(p,t)=>Math.min(p.top,p.accel*t);
export function nativeCarRaceEnabled(search){const q=new URLSearchParams(search);return q.get('gravCarRoute')==='1'&&q.get('m13NativeCarRace')==='1';}
export function makeNativeScoutRace({group,car,kit,track,support}){
 const bounds=new T.Box3().setFromObject(car,true),size=bounds.getSize(new T.Vector3());
 if(!Number.isFinite(size.z)||size.z<2||size.z>10)throw Error('M13 authored car collision extent unavailable');
 // Original geometry/texture objects are borrowed from the player asset. Only
 // tint material instances are cloned; the adapter's deduped disposal owns all.
 // Publish each cloned material immediately to a non-rendering ownership
 // node; adapter disposal deduplicates it against attached scout/lantern
 // meshes even when cloning the next material throws before publication.
 const owner=new T.Object3D();owner.name='M13 Scout Material Ownership';owner.visible=false;owner.material=[];group.add(owner);
 const ownedClone=m=>{const n=m.clone();owner.material.push(n);return n;};
 const scouts=SCOUTS.map(spec=>{
  const root=new T.Group(),model=car.clone(true),materials=new Map();
  root.name='M13 Scout '+spec.name;
  model.traverse(o=>{if(!o.material)return;const clone=m=>{if(!materials.has(m)){const n=ownedClone(m);n.color?.lerp(new T.Color(spec.tint),.4);materials.set(m,n);}return materials.get(m);};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);});
  root.add(model);group.add(root);return{spec,root,model,pivots:bindVehicleVisuals(model,'car'),progress:spec.start,speed:0,finished:false};
 });
 // Existing kit lanterns act as physical visual gate landmarks, just outside
 // the traversable road and not masquerading as collisions or a new route.
 const gateLights=track.checkpoints.map((checkpoint,index)=>{
  const pair=[];
  for(const side of [-1,1]){const original=kit.getObjectByName('P_MeridianLantern');if(!original)throw Error('M13 checkpoint landmark missing');
   const lamp=original.clone(true),p=track.pose(checkpoint.s,side*4.7),mats=new Map();lamp.name='M13 Gate '+checkpoint.id+' '+side;lamp.position.set(p.x,p.y-.36,p.z);lamp.rotation.y=-p.heading;
   lamp.traverse(o=>{if(!o.material)return;const clone=m=>{if(!mats.has(m)){const n=ownedClone(m);mats.set(m,n);}return mats.get(m);};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);});
   group.add(lamp);pair.push({lamp,materials:[...mats.values()]});
  }
  return {index,pair,passed:false};
 });
 let prior=null,collisions=0,lastContactSample=-1,contacts=0,lastRank=4,closed=false;
 function sample(s,t,checkContact){
  const p=track.pose(s.progress,s.spec.lane);s.root.position.set(p.x,p.y+cfg.groundY,p.z);s.root.rotation.y=-p.heading;
  applyVehicleVisuals(s.model,s.pivots,{wheel:(s.progress-s.spec.start)/cfg.wheelRadius,slip:0,lean:0,steerVisual:0});
  s.root.visible=!s.finished;
  if(checkContact&&!s.finished){s.root.updateWorldMatrix(true,true);for(const wheel of s.pivots.spin){
   const w=wheel.getWorldPosition(new T.Vector3()),y=support(w.x,w.z);
   if(y===null||Math.abs(w.y-cfg.wheelRadius-y)>.16)throw Error('M13 scout unsupported '+s.spec.name);
   contacts++;
  }}
 }
 function update(player){
  if(closed)throw Error('M13 closed scout race');
  const t=player.elapsed,check=t-lastContactSample>=.2||lastContactSample<0;
  // Use simulation elapsed time so pause/recovery cannot create wall-clock progress.
  for(const s of scouts){s.previous=s.progress;s.progress=Math.min(track.length,distance(s.spec,t));s.speed=speed(s.spec,t);s.finished=s.progress>=track.length;sample(s,t,check);}
  if(check)lastContactSample=t;
  for(const g of gateLights){const passed=player.checkpoint>g.index;if(g.passed===passed)continue;g.passed=passed;for(const {materials} of g.pair)for(const m of materials)if(m.emissive&&m.emissiveIntensity>0)m.emissive.setHex(passed?0x66cba7:0xffcf86);}

  let blocked=false;
  // Swept lane/arc overlap against the model's measured longitudinal length.
  // Recovery is to the last real gate; opponents retain elapsed race progress.
  if(prior&&player.state==='running'&&prior.state==='running'&&player.progress>=prior.progress)
   for(const s of scouts){if(s.finished)continue;
    const d0=prior.progress-s.previous,d1=player.progress-s.progress;
    const minLong=Math.min(Math.abs(d0),Math.abs(d1),d0*d1<=0?0:Infinity);
    const a=prior.lateral-s.spec.lane,b=player.lateral-s.spec.lane;
    const minLat=Math.min(Math.abs(a),Math.abs(b),a*b<=0?0:Infinity);
    if(minLong<size.z*.90&&minLat<cfg.width*.94){blocked=true;break;}
   }
  if(blocked)collisions++;
  lastRank=1+scouts.filter(s=>s.finished||s.progress>player.progress+1e-6).length;
  // At the exact finish, only scouts that actually finished before the player count.
  if(player.state==='complete')lastRank=1+scouts.filter(s=>s.finished).length;
  prior={progress:player.progress,lateral:player.lateral,state:blocked?'recovering':player.state};
  return {blocked,place:lastRank,scouts:scouts.map(s=>({name:s.spec.name,progress:s.progress,speed:s.speed,lane:s.spec.lane,finished:s.finished})),collisions,scoutWheelSamples:contacts,gateLandmarks:gateLights.length*2,physicalFinish:player.state==='complete'&&player.checkpoint===track.checkpoints.length&&player.progress>=track.length-1e-6&&['left','right'].includes(player.branchPassed)};
 }
 const initial={elapsed:0,progress:0,lateral:0,state:'running',checkpoint:0};
 let snapshot=update(initial);
 const authority={step(player){snapshot=update(player);return snapshot;},snapshot(){return snapshot;},invalidate(){closed=true;raceAuthorities.delete(authority);}};raceAuthorities.set(authority,()=>snapshot);return authority;
}
export function issueNativeCarReceipt(adapter,token,phase,runId){
 const s=adapter.snapshot(),ticket=adapter.peekHandoff(),race=s?.race,car=s?.car;
 if(phase!==MISSIONS[12].phases[0]||raceAuthorities.get(adapter.nativeRace)?.()!==race||!raceAuthorities.has(adapter.nativeRace)||!adapter.active||!Number.isInteger(token)||runId!=='m13-campaign-'+token||adapter.runId!==runId||!ticket||ticket.source?.label!==phase?.label||phase?.type!=='crossing'||phase?.mode!=='race'||!race?.physicalFinish||car?.state!=='complete'||car.checkpoint!==4||s.wheelContact?.length!==4||s.wheelContact.some(c=>!Number.isFinite(c.error)||Math.abs(c.error)>.16)||!Number.isFinite(car.elapsed)||car.elapsed<0||!Number.isInteger(race.place)||race.place<1||race.place>4||!adapter.acknowledge(ticket.id))return null;
 const receipt=Object.freeze({phase,token,runId,place:race.place,elapsed:car.elapsed,score:Math.max(0,(5-race.place)*200),currencyDelta:0});
 receipts.set(receipt,adapter);return receipt;
}
export function consumeNativeCarReceipt(receipt,adapter,phase,token){
 if(!receipt||receipts.get(receipt)!==adapter||consumed.has(receipt)||receipt.token!==token||receipt.phase!==phase||receipt.runId!=='m13-campaign-'+token||receipt.currencyDelta!==0)return false;
 consumed.add(receipt);return true;
}
