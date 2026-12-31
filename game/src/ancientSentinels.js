// These are the three approved cast assignments. Other brutes and every
// named story boss keep their own controller and actor.
import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

export const sentinelFiles={
  'RELAY WARDEN':'guardian_base.glb',
  'GATE SENTINEL':'gate_sentinel_variant.glb',
  'CHOIR WARDEN':'choir_base.glb'
};

export async function loadSentinels(loader,read=fetch){
  const packs=new Map();
  await Promise.all(Object.entries(sentinelFiles).map(async ([name,url])=>{
    const cancel=new AbortController();
    const timeout=setTimeout(()=>cancel.abort(),6000);
    try{
      const response=await read(url,{signal:cancel.signal});
      if(!response.ok)throw Error('HTTP '+response.status);
      const pack=await loader.parseAsync(await response.arrayBuffer(),'');
      const joints=name==='CHOIR WARDEN'?['Core','Shutter0','Crown']:['Chest','HipL','HipR','KneeL','KneeR'];
      if(!joints.every(key=>pack.scene.getObjectByName(key)?.isBone)||
         !['Idle','Tell'].every(key=>pack.animations.some(c=>c.name===key&&c.duration>0)))
        throw Error('Incomplete sentinel rig');
      packs.set(name,pack);
    }catch(error){
      console.warn('Using procedural fallback for '+name,error.message);
    }finally{clearTimeout(timeout);}
  }));
  return packs;
}

export function buildSentinel(name,packs){
  const pack=packs?.get(name);
  if(!pack)return null;
  const choir=name==='CHOIR WARDEN',gate=name==='GATE SENTINEL';
  const group=new T.Group(),body=new T.Group(),rig=clone(pack.scene);
  group.name='Sentinel:'+name;
  group.add(body);body.add(rig);
  const joint=key=>rig.getObjectByName(key);
  const anchor=joint(choir?'Core':'Chest');
  // Locate the glowing amber center or chest seal in the exported rest pose,
  // before rotating Blender's -Z forward to the game's +Z.
  const core=new T.Object3D();
  core.position.copy(anchor.worldToLocal(new T.Vector3(0,choir?1.75:2.01,choir?0:-.47)));
  anchor.add(core);
  rig.rotation.y=Math.PI;
  rig.scale.setScalar(4.2/(choir?3.26:3.13));
  const skins=new Set();
  rig.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    // Each opponent is disposed independently. Keep the boot template intact.
    o.geometry=o.geometry.clone();
    o.frustumCulled=false;
    o.castShadow=true;
    skins.add(o.skeleton);
  });
  const mixer=new T.AnimationMixer(rig);
  const play=key=>mixer.clipAction(pack.animations.find(c=>c.name===key)).play();
  const idle=play('Idle'),tell=play('Tell');
  tell.paused=true;
  const legs=choir?[]:['L','R'].map((side,i)=>{
    const hip=joint('Hip'+side),knee=joint('Knee'+side);
    return {hip,knee,sign:i?1:-1,rest:hip.quaternion.clone(),bend:knee.quaternion.clone()};
  });
  let phase=0,time=0,weight=0;
  function animate(dt,s){
    const dead=s.deadT>=0;
    const windup=s.attack==='charge'||s.attack==='slam'&&s.attackT<.62;
    const target=dead?0:s.stunned?1:windup?1:0;
    weight=T.MathUtils.damp(weight,target,windup?7:11,dt);
    // The midpoint of Tell is the authored maximum opening. Hold this pose
    // through the rush and expose the core again during the stun window.
    tell.time=tell.getClip().duration*.49;
    tell.setEffectiveWeight(weight);
    idle.setEffectiveWeight(1-weight);
    for(const leg of legs){
      leg.hip.quaternion.copy(leg.rest);
      leg.knee.quaternion.copy(leg.bend);
    }
    mixer.update(dt);
    time+=dt;
    const speed=dead?0:Math.min(s.speed||0,5);
    const stride=Math.min(1,speed/2.4)*(1-weight*.85);
    phase+=dt*speed*(gate?3.25:2.8);
    for(const {hip,knee,sign} of legs){
      const swing=Math.sin(phase)*sign*stride;
      const bend=Math.max(0,Math.cos(phase)*sign)*stride;
      hip.rotateX(.35*swing+.21*bend);
      knee.rotateX(-.48*bend);
    }
    body.position.y=choir?.1+.065*Math.sin(time*2.7):.028*stride*Math.abs(Math.sin(phase));
    body.rotation.x=dead?1.47*T.MathUtils.smoothstep(s.deadT,0,.87):
      s.stunned?.26:weight*(gate?.23:.13);
    if(dead)body.position.y-=Math.min(1,s.deadT)*.55;
  }
  function dispose(){
    mixer.stopAllAction();mixer.uncacheRoot(rig);
    for(const skin of skins)skin.dispose();
  }
  return {group,parts:{body,core,muzzle:core},animate,dispose,sentinel:name};
}
