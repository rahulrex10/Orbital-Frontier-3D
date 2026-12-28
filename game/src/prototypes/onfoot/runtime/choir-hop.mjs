// Optional noncombat M14 upper route hop; not a free jumping/vault or ladder system.
import * as T from 'three';
import {GAIT_TABLES,GAIT_SHA} from './locomotion-contact-tables.mjs';
export const HOP=Object.freeze({distance:.8,height:.24,duration:.48,clearance:2.12,landSpeed:1.65,radius:.45});
export const ACTOR_HASH='cf5f2a05f9d28d4a6a02eb7155d5d9b85cbea388c8763d3fb5b51efe06f65b0f';
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
export function hopPlan(world,core){if(core.state!=='walk'||core.routeChoice!=='upper'||core.paused)return null;const start=core.s,end=start+HOP.distance;const stops=[core.workerHelped?Infinity:world.gates.worker,core.gatePassed?Infinity:world.gates.sentinel,world.gates.exit];if(end>Math.min(...stops)-.12||end>world.line.length-.15)return null;const p=world.line.pose(start),q=world.line.pose(end);if(Math.abs(p.y-q.y)>.01||Math.abs(p.x-q.x)>.01)return null;return{start,end,floor:p.y,t:0};}
export function hopPosition(world,plan,t){const u=clamp(t/HOP.duration,0,1),s=plan.start+(plan.end-plan.start)*u,p=world.line.pose(s);return{...p,y:p.y+HOP.height*4*u*(1-u),groundY:p.y,s,u};}
export function checkHopSample(sampler,p,landing=false,front=.55){
 // The measured rig silhouette is 0.77m wide, <1.94m high, mantle aft about 1.12m.
 // Probe actual upper walkway at foot footprint and conservative vertical envelope.
 const silhouette=[[0,0],[.45,0],[-.45,0],[0,1.12],[0,-front]];const offsets=landing?[...silhouette,[.20,.16],[-.20,.16],[.20,-.16],[-.20,-.16]]:silhouette;
 for(const [dx,dz] of offsets){const q={x:p.x+dx,y:p.groundY,z:p.z+dz};const f=sampler.floor(q,.30);if(!f||f.edgeFallback||Math.abs(f.y-p.groundY)>.026||!f.node.startsWith('COL_Choir_Walk_'))return false;if(!sampler.bodyClear({...q,y:p.y},HOP.clearance))return false;}
 return true;
}
export function verifyHop(sampler,world,plan,front=.55){for(let i=0;i<=8;i++){const p=hopPosition(world,plan,HOP.duration*i/8);if(!checkHopSample(sampler,p,i===0||i===8,front))return false;}return true;}
function skinBounds(scene){const b=new T.Box3();scene.traverse(o=>{if(o.isSkinnedMesh)b.union(new T.Box3().setFromObject(o,true));});return b;}
export function bindHopActor(gltf,movementEnabled=false,bakeContactTables=false,verifiedGaitTables=GAIT_TABLES){
 const scene=gltf.scene;let bones=0,skins=0;const hidden=[],bonesByName={};scene.traverse(o=>{if(o.isBone){bones++;bonesByName[o.name]=o;}if(o.isSkinnedMesh)skins++;if(o.isMesh&&/^Sabre_/.test(o.name)){o.visible=false;hidden.push(o.name);}});if(bones!==59||skins!==30)throw Error('Verrin rig mismatch');
 const soles={L:[],R:[]};if(movementEnabled&&bakeContactTables){scene.updateMatrixWorld(true);scene.traverse(o=>{if(!o.isSkinnedMesh)return;for(let k=0;k<o.geometry.attributes.position.count;k++){const p=o.localToWorld(o.getVertexPosition(k,new T.Vector3()));if(p.y<.018&&Math.abs(p.x)>.035&&Math.abs(p.x)<.25)soles[p.x<0?'L':'R'].push({o,k});}});if(soles.L.length<20||soles.R.length<20)throw Error('missing gait sole reference');}
 const clips=Object.fromEntries(['Idle','Walk','HopAir','LandContact',...(movementEnabled?['Run','WalkForward','Backpedal','Turn']:[])].map(n=>{const c=gltf.animations.find(x=>x.name===n);if(!c)throw Error('missing actual '+n);return[n,c];})),mixer=new T.AnimationMixer(scene),land=clips.LandContact;
 // Authored clip root correction sampled from actual skin geometry at 60Hz. Prevent boot clipping; no generated takeoff animation.
 const action=mixer.clipAction(land);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
 const table=[];const n=Math.ceil(land.duration*60);for(let i=0;i<=n;i++){const t=land.duration*i/n;mixer.setTime(t);scene.updateMatrixWorld(true);const b=skinBounds(scene);table.push({t,offset:-b.min.y,height:b.max.y-b.min.y});}
 mixer.stopAllAction();mixer.setTime(0);
 const gaitTables=movementEnabled&&!bakeContactTables?verifiedGaitTables:{};const gait=i=>['Run','WalkForward','Backpedal'].includes(i),qx=new T.Quaternion(),xAxis=new T.Vector3(1,0,0);
 const soleY=side=>{let y=Infinity;scene.updateMatrixWorld(true);for(const {o,k} of soles[side])y=Math.min(y,o.localToWorld(o.getVertexPosition(k,new T.Vector3())).y);return y;};
 if(movementEnabled&&bakeContactTables)for(const name of ['Run','WalkForward','Backpedal']){const c=clips[name],a=mixer.clipAction(c),N=Math.ceil(c.duration*60),vals=[];a.reset();a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();
  for(let i=0;i<=N;i++){const t=c.duration*i/N;mixer.setTime(t);scene.updateMatrixWorld(true);const p=t/c.duration,stance=name==='Run'?.22/.60:.40/.96;const planted={L:(p%1)<stance,R:((p+.5)%1)<stance};const pitches={L:0,R:0};
   // Measured boot sole may sit above lower shin armor in flexion. A bounded toe-down roll (<=20deg)
   // brings the actual foot sole into the contact plane without altering rest, joint translations or physics.
   for(const side of ['L','R'])if(planted[side]){
    const foot=bonesByName['Foot'+side],rest=foot.quaternion.clone(),target=skinBounds(scene).min.y+.002;
    if(soleY(side)>target){let lo=0,hi=.35;for(let j=0;j<8;j++){const ang=(lo+hi)/2;foot.quaternion.copy(rest).multiply(qx.setFromAxisAngle(xAxis,-ang));const y=soleY(side);if(y>target)lo=ang;else hi=ang;}pitches[side]=-(lo+hi)/2;foot.quaternion.copy(rest).multiply(qx.setFromAxisAngle(xAxis,pitches[side]));}
   }
   scene.updateMatrixWorld(true);const bb=skinBounds(scene),grounded=planted.L||planted.R;vals.push({offset:grounded?-bb.min.y:Math.max(0,-bb.min.y),...pitches});
  }gaitTables[name]=vals;mixer.stopAllAction();mixer.setTime(0);
 }
 function gaitSample(a){const vals=gaitTables[a?.getClip().name];if(!vals)return{offset:0,L:0,R:0};const u=clamp(a.time/a.getClip().duration,0,1)*(vals.length-1),i=Math.min(vals.length-2,Math.floor(u)),f=u-i;return Object.fromEntries(['offset','L','R'].map(k=>[k,vals[i][k]+(vals[i+1][k]-vals[i][k])*f]));}
 function gaitOffset(a){return gaitSample(a).offset;}
 function applyGaitRoll(){if(!movementEnabled)return;const t=previous?clamp(blendRemaining/(current==='HopAir'?.08:.10),0,1):0,one=gaitSample(active),two=gaitSample(previous);for(const side of ['L','R']){const angle=one[side]*(1-t)+two[side]*t;if(Math.abs(angle)>.0001)bonesByName['Foot'+side].quaternion.multiply(qx.setFromAxisAngle(xAxis,angle));}}
 const started=[];let current=null,active=null,previous=null,blendRemaining=0;
 function play(name,rate=1){if(current===name){if(gait(name))active.timeScale=clamp(rate,.15,1.6);return false;}previous?.stop();previous=null;blendRemaining=0;const old=active;const oneShot=name==='HopAir'||name==='LandContact'||name==='Turn';active=mixer.clipAction(clips[name]);active.reset();active.setLoop(oneShot?T.LoopOnce:T.LoopRepeat,oneShot?1:Infinity);active.clampWhenFinished=oneShot;active.timeScale=name==='LandContact'?HOP.landSpeed:gait(name)?clamp(rate,.15,1.6):1;if(gait(name)&&gait(current)&&old)active.time=(old.time/old.getClip().duration)*active.getClip().duration;active.play();const fade=name==='HopAir'&&old?.getClip().name!=='LandContact'?.08:movementEnabled&&name!=='LandContact'&&current!=='LandContact'&&old?.getClip().name!=='HopAir'?.10:0;if(old&&fade){previous=old;blendRemaining=fade;old.fadeOut(fade);active.fadeIn(fade);}else old?.stop();current=name;started.push(name);return true;}
 function offset(){if(current==='HopAir'){const u=clamp(active.time/clips.HopAir.duration,0,1);const prev=previous?.getClip().name;const lift=(gait(prev)?.036:prev==='Walk'?.020:0)*clamp(blendRemaining/.08,0,1);return table[0].offset*Math.max(0,(u-.7)/.3)+lift;}if(current!=='LandContact'){if(!movementEnabled)return 0;const t=previous?clamp(blendRemaining/.10,0,1):0;return gaitOffset(active)*(1-t)+gaitOffset(previous)*t;}const x=clamp(active.time/land.duration,0,1)*(table.length-1),i=Math.min(table.length-2,Math.floor(x)),u=x-i;return table[i].offset*(1-u)+table[i+1].offset*u;}
 return{scene,bones,skins,bonesByName,hidden,table,started,gaitTables,get current(){return current;},landDuration:land.duration/HOP.landSpeed,play,pose(hero,dt){mixer.update(Math.max(0,dt));if(dt>0){if(previous){blendRemaining-=dt;if(blendRemaining<=0){previous.stop();previous=null;}}}applyGaitRoll();scene.position.copy(hero.pos);scene.position.y+=offset();scene.rotation.y=hero.yaw+Math.PI;scene.updateMatrixWorld(true);},clear(){mixer.stopAllAction();current=null;active=null;previous=null;blendRemaining=0;started.length=0;},skinBounds:()=>skinBounds(scene)};
}
