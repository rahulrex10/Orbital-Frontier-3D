// Optional noncombat M14 upper route hop; not a free jumping/vault or ladder system.
import * as T from './vendor/package/build/three.module.js';
export const HOP=Object.freeze({distance:.8,height:.24,duration:.48,clearance:2.12,landSpeed:1.65,radius:.45});
export const ACTOR_HASH='cf5f2a05f9d28d4a6a02eb7155d5d9b85cbea388c8763d3fb5b51efe06f65b0f';
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
export function hopPlan(world,core){if(core.state!=='walk'||core.routeChoice!=='upper'||core.paused)return null;const start=core.s,end=start+HOP.distance;const stops=[core.workerHelped?Infinity:world.gates.worker,core.gatePassed?Infinity:world.gates.sentinel,world.gates.exit];if(end>Math.min(...stops)-.12||end>world.line.length-.15)return null;const p=world.line.pose(start),q=world.line.pose(end);if(Math.abs(p.y-q.y)>.01||Math.abs(p.x-q.x)>.01)return null;return{start,end,floor:p.y,t:0};}
export function hopPosition(world,plan,t){const u=clamp(t/HOP.duration,0,1),s=plan.start+(plan.end-plan.start)*u,p=world.line.pose(s);return{...p,y:p.y+HOP.height*4*u*(1-u),groundY:p.y,s,u};}
export function checkHopSample(sampler,p,landing=false){
 // The measured rig silhouette is 0.77m wide, <1.94m high, mantle aft about 1.12m.
 // Probe actual upper walkway at foot footprint and conservative vertical envelope.
 const silhouette=[[0,0],[.45,0],[-.45,0],[0,1.12],[0,-.55]];const offsets=landing?[...silhouette,[.20,.16],[-.20,.16],[.20,-.16],[-.20,-.16]]:silhouette;
 for(const [dx,dz] of offsets){const q={x:p.x+dx,y:p.groundY,z:p.z+dz};const f=sampler.floor(q,.30);if(!f||f.edgeFallback||Math.abs(f.y-p.groundY)>.026||!f.node.startsWith('COL_Choir_Walk_'))return false;if(!sampler.bodyClear({...q,y:p.y},HOP.clearance))return false;}
 return true;
}
export function verifyHop(sampler,world,plan){for(let i=0;i<=8;i++){const p=hopPosition(world,plan,HOP.duration*i/8);if(!checkHopSample(sampler,p,i===0||i===8))return false;}return true;}
function skinBounds(scene){const b=new T.Box3();scene.traverse(o=>{if(o.isSkinnedMesh)b.union(new T.Box3().setFromObject(o,true));});return b;}
export function bindHopActor(gltf){
 const scene=gltf.scene;let bones=0,skins=0;const hidden=[];scene.traverse(o=>{if(o.isBone)bones++;if(o.isSkinnedMesh)skins++;if(o.isMesh&&/^Sabre_/.test(o.name)){o.visible=false;hidden.push(o.name);}});if(bones!==59||skins!==30)throw Error('Verrin rig mismatch');
 const clips=Object.fromEntries(['Idle','Walk','HopAir','LandContact'].map(n=>{const c=gltf.animations.find(x=>x.name===n);if(!c)throw Error('missing actual '+n);return[n,c];})),mixer=new T.AnimationMixer(scene),land=clips.LandContact;
 // Authored clip root correction sampled from actual skin geometry at 60Hz. Prevent boot clipping; no generated takeoff animation.
 const action=mixer.clipAction(land);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
 const table=[];const n=Math.ceil(land.duration*60);for(let i=0;i<=n;i++){const t=land.duration*i/n;mixer.setTime(t);scene.updateMatrixWorld(true);const b=skinBounds(scene);table.push({t,offset:-b.min.y,height:b.max.y-b.min.y});}
 mixer.stopAllAction();mixer.setTime(0);const started=[];let current=null,active=null,previous=null,blendRemaining=0;
 function play(name){if(current===name)return false;previous?.stop();previous=null;blendRemaining=0;const old=active;const oneShot=name==='HopAir'||name==='LandContact';active=mixer.clipAction(clips[name]);active.reset();active.setLoop(oneShot?T.LoopOnce:T.LoopRepeat,oneShot?1:Infinity);active.clampWhenFinished=oneShot;active.timeScale=name==='LandContact'?HOP.landSpeed:1;active.play();if(name==='HopAir'&&old){previous=old;blendRemaining=.08;old.fadeOut(.08);active.fadeIn(.08);}else old?.stop();current=name;started.push(name);return true;}
 function offset(){if(current==='HopAir'){const u=clamp(active.time/clips.HopAir.duration,0,1);const lift=previous?.getClip().name==='Walk'?.020*clamp(blendRemaining/.08,0,1):0;return table[0].offset*Math.max(0,(u-.7)/.3)+lift;}if(current!=='LandContact')return 0;const x=clamp(active.time/land.duration,0,1)*(table.length-1),i=Math.min(table.length-2,Math.floor(x)),u=x-i;return table[i].offset*(1-u)+table[i+1].offset*u;}
 return{scene,bones,skins,hidden,table,started,get current(){return current;},landDuration:land.duration/HOP.landSpeed,play,pose(hero,dt){if(dt>0){mixer.update(dt);if(previous){blendRemaining-=dt;if(blendRemaining<=0){previous.stop();previous=null;}}}scene.position.copy(hero.pos);scene.position.y+=offset();scene.rotation.y=hero.yaw+Math.PI;scene.updateMatrixWorld(true);},clear(){mixer.stopAllAction();current=null;active=null;previous=null;blendRemaining=0;started.length=0;},skinBounds:()=>skinBounds(scene)};
}
