import * as T from 'three';
// Used by shared actual GLB preview and independent Node proof. No browser-only dependencies.
export function bindOrbitalScene(gltf,route){
 const visibleLedges=route.ledges.map(l=>gltf.scene.getObjectByName(l.visual));if(visibleLedges.some(x=>!x))throw Error('Missing authored visual ledge');
 const hiddenBridges=[],hiddenDecor=[];gltf.scene.traverse(o=>{if(/^Traverse_Bridge_\d+$/.test(o.name)){o.visible=false;hiddenBridges.push(o.name);return;}
 // Only a fixed subset of distant decorative meshes is shown in this isolated prototype.
 const debris=/^Debris_(\d+)$/.exec(o.name);if((debris&&Number(debris[1])%4!==0)||/^(OrbitalTrack_|TrackSupport_|DistantLanding_)/.test(o.name)){o.visible=false;hiddenDecor.push(o.name);}});
 if(hiddenBridges.length!==3)throw Error('Expected three source bridge instances');
 return {scene:gltf.scene,visibleLedges,hiddenBridges,hiddenDecor};
}
export function bindActor(gltf,required){
 const mixer=new T.AnimationMixer(gltf.scene),clips={};
 for(const name of required){const c=gltf.animations.find(x=>x.name===name);if(!c)throw Error('Missing required animation '+name);clips[name]=c;}
 let action=null,current=null;const started=[];
 const actor={scene:gltf.scene,mixer,clips,started,get current(){return current;},
  play(name,loop=true){if(name===current&&loop)return false;const c=clips[name];if(!c)return false;if(action){if(name===current)action.stop();else action.fadeOut(.14);}action=mixer.clipAction(c);action.reset();action.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);action.clampWhenFinished=!loop;action.fadeIn(.10);action.play();current=name;started.push(name);return true;},
  update(dt){mixer.update(Math.max(0,dt));gltf.scene.updateMatrixWorld(true);},
  reset(){mixer.stopAllAction();action=null;current=null;started.length=0;}
 };
 mixer.addEventListener('finished',e=>{if(e.action===action&&current!=='Idle')actor.play('Idle');});
 return actor;
}
export function applyActorPosition(player,guardian,state,route){
 player.scene.position.set(state.position.x,state.position.y,state.position.z);
 const dest=route.ledges[state.flight?.to??state.selected]??route.ledges[3];const dx=dest.x-state.position.x,dz=dest.z-state.position.z;
 if(Math.hypot(dx,dz)>.05)player.scene.rotation.y=Math.atan2(-dx,-dz);
 // Guardian faces toward approach from +Z; fixed safe contact plane, no fictional collision with player.
 guardian.scene.position.set(route.guardian.x,route.guardian.y,route.guardian.z);guardian.scene.rotation.y=Math.PI;
}
export function respondToEvents(player,guardian,events){
 for(const e of events){
  if(e.type==='hop-start')player.play('Idle');
  if(e.type==='landed')player.play('LandContact',false);
  if(e.type==='recovered')player.play('Idle');
  if(['anchor-activated','anchor-scanned','field-window-closed','guardian-dialogue'].includes(e.type))guardian.play('FieldGesture',false);
  if(e.type==='resonance-resolved'){guardian.play('Idle');player.play('Idle');}
 }
}
