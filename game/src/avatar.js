// Optional local avatars. The stock pilot remains the physical reference for
// foot placement, weapon sockets and the combat pose if a clip is missing.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {applyCelToTree,addInkOutlines,toonGradient} from './toon.js';

const names={
  Idle:['Guard','PistolIdle'], RunForward:['JogFront','Running','Run'],
  RunBack:['JogBack','Backpedal'], StrafeLeft:['JogLeft'], StrafeRight:['JogRight'],
  JogFrontLeft:[],JogFrontRight:[],JogBackLeft:[],JogBackRight:[],
  Walk:['Walking'], Sprint:[], AimFire:['BraceAndFire','PistolAim'],
  MeleeCombo1:['DrawCut'],MeleeCombo2:['ReturnCut'],MeleeCombo3:['OrbitCut'],
  Dash:['Roll','Dodge'], JetHover:['JetBoots','Hover','Jump'],HitReact:['Stagger'],
  Fall:['Death'], RisingKick:[]
};
const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^mixamorig[0-9]*/,'');
const aliases={Hips:'hips',Spine:'spine',Spine1:'chest',Chest:'upperChest',Neck:'neck',Head:'head'};
for(const side of ['L','R']){
  const prefix=side==='L'?'left':'right';
  for(const [name,role] of Object.entries({Clavicle:'Shoulder',UpperArm:'UpperArm',Forearm:'LowerArm',
    Hand:'Hand',Thigh:'UpperLeg',Shin:'LowerLeg',Foot:'Foot',Toe:'Toes'}))aliases[name+side]=prefix+role;
}
const mixamo={upperarm:'arm',lowerarm:'forearm',upperleg:'upleg',lowerleg:'leg',toes:'toebase'};
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion();
function humanoid(gltf){
  const raw=gltf.parser.json,ext=raw.extensions||{};
  const roles=ext.VRMC_vrm?.humanoid?.humanBones||
    Object.fromEntries((ext.VRM?.humanoid?.humanBones||[]).map(x=>[x.bone,x]));
  const byIndex=new Map(),byName=new Map(),bones={};
  let skinned=false;
  gltf.scene.traverse(o=>{
    if(o.isSkinnedMesh){skinned=true;o.frustumCulled=false;}
    if(o.isMesh)o.castShadow=true;
    if(o.isBone){
      byIndex.set(gltf.parser.associations.get(o)?.nodes,o);
      byName.set(clean(o.name),o);
    }
  });
  for(const [key,role] of Object.entries(aliases)){
    const name=clean(role);
    const alt=name.replace(/upperarm|lowerarm|upperleg|lowerleg|toes/,s=>mixamo[s]);
    const bone=byIndex.get(roles[role]?.node) || byName.get(clean(key)) ||
      byName.get(name)||byName.get(alt)||(key==='Chest'&&byName.get('spine2'));
    if(bone?.isBone)bones[key]=bone;
  }
  if(!skinned||['Hips','Head','HandR','HandL','FootL','FootR'].some(k=>!bones[k]))
    throw Error('Choose a skinned humanoid with hips, head, hands and feet.');
  return bones;
}

function travel(s){
  if(s.dashing)return 'Dash';
  if(!s.grounded)return 'JetHover';
  if(s.speed<.25)return 'Idle';
  const lateral=s.sideways<0?'Right':'Left';
  if(Math.abs(s.sideways)>.924)return 'Strafe'+lateral;
  if(Math.abs(s.sideways)>.383)return (s.forward<0?'JogBack':'JogFront')+lateral;
  if(s.forward<0)return 'RunBack';
  return s.speed<3.2?'Walk':s.speed>6.8?'Sprint':'RunForward';
}

export function motion(s){
  if(s.deadT>=0)return 'Fall';
  if(s.finish>0)return 'RisingKick';
  if(s.meleeT>=0)return 'MeleeCombo'+(1+(s.combo||0));
  if(s.hurtT>.1)return 'HitReact';
  return s.aiming?'AimFire':travel(s);
}

const locomotion=/^(Walk|Run|Sprint|Jog|Strafe)/;
function poseLayer(){
  let current,previous,remaining=0;
  return (next,dt,speed)=>{
    if(next!==current){
      previous?.stop();
      previous=current;
      current=next;
      remaining=.15;
      if(current){
        current.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
        if(previous){
          const from=previous.getClip(),to=current.getClip();
          const warp=locomotion.test(from.name)&&locomotion.test(to.name);
          if(warp)current.time=previous.time/from.duration*to.duration;
          previous.crossFadeTo(current,remaining,warp);
        }else current.fadeIn(remaining);
      }else previous?.fadeOut(remaining);
    }
    remaining-=dt;
    if(previous&&remaining<=0){previous.stop();previous=null;}
    if(current&&locomotion.test(current.getClip().name)){
      const clip=current.getClip();
      const stride=clip.name==='Walk'?1.49:clip.name==='Sprint'?3.66:2.82;
      // setEffectiveTimeScale cancels Three's warp interpolant, so only
      // adjust the base scale while a phase-matched fade is running.
      current.timeScale=T.MathUtils.clamp(speed*clip.duration/stride,.75,1.35);
    }
  };
}

export function installAvatar(model,gltf,bundled=false){
  const bones=humanoid(gltf),source=model.bones;
  const root=new T.Group(),scene=gltf.scene;
  root.add(scene);
  // Imported rigs may face either Z direction, use the anatomical right hand.
  const pos=o=>o.getWorldPosition(vec());
  const across=pos(bones.HandR).sub(pos(bones.HandL));
  if(across.length()<.001)throw Error('Invalid hand spacing');
  root.rotation.y=Math.atan2(across.z,across.x)+Math.PI;
  const height=pos(bones.Head).y-(pos(bones.FootL).y+pos(bones.FootR).y)*.5;
  if(!(height>.001))throw Error('Use a standing Y-up humanoid');
  root.scale.setScalar(1.55/height);
  const base=pos(bones.Hips),hipsY=bones.Hips.position.y;
  root.position.set(-base.x,.939-base.y,-base.z);
  const mixer=new T.AnimationMixer(scene),actions={};
  const upperBones=new Set();
  (bones.Spine||bones.Spine1||bones.Chest)?.traverse(b=>upperBones.add(b.name));
  for(const [name,other] of Object.entries(names)){
    const clip=gltf.animations.find(c=>[name,...other].some(a=>clean(c.name)===clean(a)));
    if(!clip)continue;
    // Discard root travel. In-place clips may still bob vertically.
    const local=clip.clone();
    local.tracks=local.tracks.filter(t=>!t.name.endsWith('.position')||t.name===bones.Hips.name+'.position');
    for(const t of local.tracks)if(t.name.endsWith('.position')){
      for(let i=0;i<t.values.length;i+=3){
        t.values[i]=bones.Hips.position.x;t.values[i+2]=bones.Hips.position.z;
      }
    }
    const layers={};
    for(const layer of ['upper','lower']){
      const tracks=local.tracks.filter(t=>upperBones.has(t.name.split('.')[0])===(layer==='upper'));
      if(!tracks.length)continue;
      const action=mixer.clipAction(new T.AnimationClip(name,local.duration,tracks));
      if(/Melee|Fall|HitReact|Dash|RisingKick/.test(name)){
        action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;
      }
      layers[layer]=action;
    }
    actions[name]=layers;
  }
  // A T-pose VRM may have no clips. Aim each long bone at the matching
  // reference segment, accounting for arbitrary local joint axes and roll.
  const pairs=[];
  for(const side of ['L','R']){
    for(const chain of [['Thigh','Shin','Foot'],['UpperArm','Forearm','Hand']]){
      for(let i=0;i<2;i++){
        const a=chain[i]+side,b=chain[i+1]+side;
        // The fallback pilot supplies only the core bones; skip IK pairs it lacks.
        if(bones[a]&&bones[b]&&source[a]&&source[b])pairs.push({a,b,rest:bones[a].quaternion.clone()});
      }
    }
  }
  // Only the shipped Verrin shares the pilot's bind axes and proportions.
  // Store mixer output separately so a combat override never leaks into a
  // sparse clip (Three may skip writing an unchanged track next frame).
  const joints=[];
  if(bundled&&model.pilotRoot){
    scene.traverse(b=>{
      if(b.isBone&&source[b.name]?.isBone)joints.push({
        bone:b,reference:source[b.name],rotation:b.quaternion.clone(),
        finger:/^(Index|Middle|Ring|Little)/.test(b.name)
      });
    });
  }
  const shared=joints.length>0&&joints.length===Object.values(source).filter(o=>o.isBone).length;
  const hipsRest=bones.Hips.position.clone();
  let influence=0;
  model.removeSkin?.();
  // Like the default pilot, the bundled rig uses its authored PBR materials.
  if(!shared){
    applyCelToTree(scene,{preservePbrMapsIfPresent:true,rimColor:0x7ce6ff,rimStrength:.32});
    addInkOutlines(scene,.018,0x0b0d14);
  }
  model.group.add(root);
  // Optional game-feel candidate reads the rendered contact joint; stock pose and rig unchanged.
  model.avatarContactFoot=bones.ToeL||bones.FootL;
  model.avatarHands=bones;
  const mounts=[];
  for(const name of ['Sabre','Sidearm','Offhand']){
    const key=name==='Sidearm'?'HandR':'HandL';
    const item=source[name];
    if(!item||!bones[key])continue; // fallback pilot has its own gun, no stock Sabre to mount
    const parent=item.parent;
    const anchor=new T.Group();
    bones[key].add(anchor);anchor.add(item);
    mounts.push({anchor,parent,item,key});
    const embedded=scene.getObjectByName(name);
    if(embedded)embedded.visible=false;
  }
  const stock=['FlightSuit','Mantle','Sunbreak','Unmasked','Helmet','Crown'];
  const upper=poseLayer(),lower=poseLayer();
  const headRest=bones.Head.quaternion.clone();
  model.skinUpdate=(dt,s)=>{
    for(const name of stock)if(source[name])source[name].visible=false;
    const state=motion(s);
    const movement=travel(s);
    const fallback=movement.startsWith('JogBack')?'RunBack':'RunForward';
    const base=actions[movement]||(locomotion.test(movement)?actions[fallback]||actions.RunForward:null);
    const fullBody=state==='Fall'||state==='RisingKick';
    const legs=fullBody?actions[state]?.lower:base?.lower;
    const torso=actions[state]?.upper||base?.upper;
    lower(legs,dt,s.speed);
    upper(torso,dt,s.speed);
    if(shared){
      bones.Hips.position.copy(hipsRest);
      for(const j of joints)j.bone.quaternion.copy(j.rotation);
    }
    mixer.update(dt);
    if(shared){
      const combat=s.special||s.blocking||s.aiming||s.fireNow||s.charging||
        s.meleeT>=0||s.weapon===2||s.finish>0||s.showcase;
      influence=combat?1:Math.max(0,influence-dt*9);
      root.scale.copy(model.pilotRoot.scale);
      root.position.copy(model.pilotRoot.position);
      root.quaternion.copy(model.pilotRoot.quaternion);
      hipsRest.copy(bones.Hips.position);
      bones.Hips.position.lerp(source.Hips.position,influence);
      for(const j of joints){
        j.rotation.copy(j.bone.quaternion);
        j.bone.quaternion.slerp(j.reference.quaternion,j.finger?1:influence);
      }
      // Mounted props inherit the visible palm's rotation even in locomotion.
      return;
    }
    if(!torso)bones.Head.quaternion.copy(headRest).multiply(source.Head.quaternion);
    if(!legs){
      bones.Hips.position.y=hipsY+(source.Hips.position.y-.939)/root.scale.x;
    }
    for(const {a,b,rest} of pairs){
      const arm=a.startsWith('UpperArm')||a.startsWith('Forearm');
      const influence=arm ? !torso || (s.aiming&&s.meleeT<0&&!fullBody) : !legs;
      if(!influence)continue;
      const bone=bones[a];
      bone.quaternion.copy(rest);
      const before=pos(bones[b]).sub(pos(bone)).normalize();
      const after=pos(source[b]).sub(pos(source[a])).normalize();
      const parent=bone.parent.getWorldQuaternion(quat());
      const delta=quat().setFromUnitVectors(before,after);
      bone.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));
    }
    for(const {anchor,key} of mounts){
      const hand=bones[key];
      anchor.scale.setScalar(1/hand.getWorldScale(vec()).x);
      anchor.quaternion.copy(hand.getWorldQuaternion(quat()).invert()).multiply(source[key].getWorldQuaternion(quat()));
    }
  };
  model.removeSkin=()=>{
    mixer.stopAllAction();mixer.uncacheRoot(scene);
    for(const {item,parent} of mounts)parent.add(item);
    root.removeFromParent();
    dispose(scene);
    for(const n of stock)if(source[n])source[n].visible=true;
    model.avatarContactFoot=model.avatarHands=null;
    model.removeSkin=model.skinUpdate=null;
  };
  return Object.keys(actions).length;
}
function dispose(scene){
  const grad=toonGradient();
  scene.traverse(o=>{
    if(!o.isMesh||o.userData?.isOutline)return;
    o.geometry.dispose();
    o.skeleton?.dispose();
    for(const m of [o.material].flat()){
      if(m.userData?.isOutline)continue;
      for(const t of Object.values(m))if(t?.isTexture&&t!==grad)t.dispose();
      m.dispose();
    }
  });
}

export function bindAvatar(model){
  const file=document.getElementById('avatarFile'),label=document.getElementById('avatarStatus');
  const helmet=document.getElementById('setHelmet');
  let request=0;
  async function load(data,name,id,bundled=false){
    if(data.byteLength>64*1024*1024)throw Error('Choose a file under 64 MB');
    const view=new DataView(data);
    if(view.getUint32(0,true)!==0x46546c67)throw Error('Choose a binary GLB or VRM');
    const json=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,view.getUint32(12,true))));
    if([...(json.buffers||[]),...(json.images||[])].some(o=>o.uri&&!o.uri.startsWith('data:')))
      throw Error('Embed textures and buffers in the file');
    const draco=new DRACOLoader().setDecoderPath('./');
    try{
      const loader=new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
      const gltf=await loader.parseAsync(data,'');
      if(id!==request){dispose(gltf.scene);return;}
      let count;
      try{count=installAvatar(model,gltf,bundled);}catch(e){dispose(gltf.scene);throw e;}
      label.textContent=name+' · '+count+' matched clips';
      helmet.disabled=true;
    }finally{draco.dispose();}
  }
  document.getElementById('loadAvatar').onclick=()=>file.click();
  document.getElementById('resetAvatar').onclick=()=>{
    request++;model.removeSkin?.();helmet.disabled=false;label.textContent='Verrin';
  };
  file.onchange=async()=>{
    const selected=file.files[0];
    if(!selected)return;
    const id=++request;file.value='';label.textContent='Reading model…';
    try{
      if(selected.size>64*1024*1024)throw Error('Choose a file under 64 MB');
      await load(await selected.arrayBuffer(),selected.name,id);
    }catch(e){if(id===request)label.textContent=e.message;}
  };
  if(document.querySelector('meta[name="verrin"]')){
    const id=++request;
    return fetch('verrin.glb').then(r=>r.arrayBuffer()).then(data=>load(data,'verrin.glb',id,true))
      .catch(e=>{if(id===request)label.textContent=e.message;});
  }
  // Bundled animated Verrin (assets/characters/Verrin-Draco.glb shipped as
  // verrin.glb by tools/build-game.mjs): one tap in Settings, no file picker.
  // Loaded only on demand so the stock pilot + helmet toggle stay the default.
  const bundledBtn=document.getElementById('loadBundledAvatar');
  if(bundledBtn&&document.querySelector('meta[name="verrin-available"]')){
    bundledBtn.classList.remove('hidden');
    bundledBtn.onclick=async()=>{
      const id=++request;label.textContent='Loading animated Verrin…';
      bundledBtn.disabled=true;
      try{
        const res=await fetch('verrin.glb');
        if(!res.ok)throw Error('Bundled pilot unavailable ('+res.status+')');
        await load(await res.arrayBuffer(),'verrin.glb',id,true);
      }catch(e){if(id===request)label.textContent=e.message;}
      finally{bundledBtn.disabled=false;}
    };
  }
}
