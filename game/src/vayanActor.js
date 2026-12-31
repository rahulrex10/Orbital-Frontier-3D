// Authored S-9 Vayan — The Skyshackle rig (M17 P4).
// Keeps the original boss controller, Skyshackle polarity/pull mechanics,
// collision capsule, rewards, and graceful fallback to buildBrute(true).
import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

export const VAYAN_FILE='S9_Vayan_Skyshackle_Base.glb';
const REQUIRED_BONES=[
  'Root','Hips','Torso','Head','Core',
  'ArmL_Sh','ArmL_El','ArmR_Sh','ArmR_El',
  'LegL_Hip','LegL_Knee','LegR_Hip','LegR_Knee',
  'MagRing_A','MagRing_B'
];

export async function loadVayan(loader,read=fetch){
  const cancel=new AbortController();
  const timeout=setTimeout(()=>cancel.abort(),6000);
  try{
    const response=await read(VAYAN_FILE,{signal:cancel.signal});
    if(!response.ok)throw Error('HTTP '+response.status);
    const pack=await loader.parseAsync(await response.arrayBuffer(),'');
    if(!REQUIRED_BONES.every(key=>pack.scene.getObjectByName(key)?.isBone)||
       !pack.animations.some(c=>c.name==='Vayan_Idle_Base_2s'&&c.duration>0))
      throw Error('Incomplete Vayan rig');
    return pack;
  }catch(error){
    console.warn('Using procedural fallback for S-9 Vayan',error.message);
    return null;
  }finally{clearTimeout(timeout);}
}

export function buildVayan(pack){
  if(!pack)return null;
  const group=new T.Group(),body=new T.Group(),rig=clone(pack.scene);
  group.name='Boss:S-9 Vayan';
  group.add(body);body.add(rig);
  const joint=key=>rig.getObjectByName(key);
  const coreBone=joint('Core');
  // Core bone sits on the forward (+Z) chest in glTF space; anchor muzzle/target at its center.
  const core=new T.Object3D();
  coreBone.add(core);
  const ringA=joint('MagRing_A'),ringB=joint('MagRing_B');
  const skins=new Set();
  rig.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    // Clone geometry per instance so disposal never corrupts the boot template.
    o.geometry=o.geometry.clone();
    o.frustumCulled=false;
    o.castShadow=true;
    skins.add(o.skeleton);
  });
  const mixer=new T.AnimationMixer(rig);
  const idle=mixer.clipAction(pack.animations.find(c=>c.name==='Vayan_Idle_Base_2s')).play();
  const legs=['L','R'].map((side,i)=>{
    const hip=joint('Leg'+side+'_Hip'),knee=joint('Leg'+side+'_Knee');
    return {hip,knee,sign:i?1:-1,rest:hip.quaternion.clone(),bend:knee.quaternion.clone()};
  });
  const arms=['L','R'].map((side,i)=>{
    const sh=joint('Arm'+side+'_Sh'),el=joint('Arm'+side+'_El');
    return {sh,el,sign:i?1:-1,rest:sh.quaternion.clone(),bend:el.quaternion.clone()};
  });
  const ringRestA=ringA.quaternion.clone(),ringRestB=ringB.quaternion.clone();
  let phase=0,ringT=0,cast=0;
  function animate(dt,s){
    const dead=s.deadT>=0;
    const casting=!dead&&(s.attack==='charge'||s.attack==='slam'||s.attack==='shoot');
    cast=T.MathUtils.damp(cast,casting?1:s.stunned?-0.5:0,casting?8:10,dt);
    for(const leg of legs){leg.hip.quaternion.copy(leg.rest);leg.knee.quaternion.copy(leg.bend);}
    for(const arm of arms){arm.sh.quaternion.copy(arm.rest);arm.el.quaternion.copy(arm.bend);}
    ringA.quaternion.copy(ringRestA);ringB.quaternion.copy(ringRestB);
    idle.setEffectiveWeight(dead?0.15:1);
    mixer.update(dt);
    const speed=dead?0:Math.min(s.speed||0,6);
    const stride=Math.min(1,speed/2.6)*(1-Math.abs(cast)*0.7);
    phase+=dt*speed*2.4;
    for(const {hip,knee,sign} of legs){
      const swing=Math.sin(phase)*sign*stride;
      const bend=Math.max(0,Math.cos(phase)*sign)*stride;
      hip.rotateX(0.32*swing+0.16*bend);
      knee.rotateX(-0.42*bend);
    }
    for(const {sh,el,sign} of arms){
      const swing=-Math.sin(phase)*sign*stride*0.28;
      sh.rotateX(swing-Math.max(0,cast)*1.05+Math.max(0,-cast)*0.45);
      sh.rotateZ(sign*Math.max(0,cast)*0.22);
      el.rotateX(-Math.max(0,cast)*0.55);
    }
    if(!dead){
      const spin=casting?2.8:s.enraged?1.9:1.1;
      ringT+=dt*spin;
      ringA.rotateZ(ringT*0.95);
      ringB.rotateY(ringT*1.3);
      ringB.rotateX(Math.sin(ringT*0.7)*0.45);
    }
    body.position.y=dead?-Math.min(1,s.deadT)*0.6:0.03*stride*Math.abs(Math.sin(phase));
    body.rotation.x=dead?1.45*T.MathUtils.smoothstep(s.deadT,0,0.88):
      s.stunned?0.24:Math.max(0,cast)*0.16;
  }
  function dispose(){
    mixer.stopAllAction();mixer.uncacheRoot(rig);
    for(const skin of skins)skin.dispose();
  }
  return {group,parts:{body,core,muzzle:core},animate,dispose,vayan:true};
}
