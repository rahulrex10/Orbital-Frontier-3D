import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {equipPilot} from '../src/wayfinder.js';
import {installAvatar} from '../src/avatar.js';
import {Resonance,skills,poseAt,clearance} from '../src/resonance.js';
import {makeResonanceView} from '../src/resonanceView.js';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
function setup(){
  const s=new Resonance(),events=[],hits=[],beams=[];
  const h={pos:v(),yaw:0,meleeT:-1,deadT:-1,energy:100,iframesT:0,dashT:0};
  const enemy=z=>({pos:v(0,0,z),kind:'walker',centerY:1.1,radius:.4,hitR:.5,state:'chase',yaw:Math.PI});
  const ctx={enemies:[enemy(2),enemy(-2)],h,world:{boxes:[],circles:[],groundHeight:()=>0,resolveXZ(){}},
    level:{hp:0,heavy:0},yaw:0,hit:(...args)=>hits.push(args),beam:damage=>beams.push(damage),emit:(...args)=>events.push(args)};
  const step=(n,hz=60)=>{for(let i=0;i<n;i++){s.step(1/hz,ctx);s.resolve(ctx,1/hz);}};
  return {ctx,s,h,hits,beams,events,step};
}
test('guard direction, opening parry, dome, depletion and recovery',()=>{
  const {s,h,step}=setup();s.pressed=true;step(3);
  assert.equal(s.block(v(0,1,-1),h,10),null);
  assert.equal(s.block(v(0,1,1),h,10),'parry');
  step(30);assert.equal(s.block(v(0,1,-1),h,10),'block');
  s.block(v(0,1,-1),h,100);assert.equal(s.ward,0);
  step(170);assert.equal(s.ward,0);assert.equal(s.action,null);
  step(80);assert.ok(s.ward>0);
});
test('cancelling a fully charged guard cannot silently fire or spend energy',()=>{
  const {s,h,step}=setup();s.pressed=true;step(90);s.cancelInput();step(1);
  assert.equal(h.energy,100);assert.equal(s.action,null);
});
test('Cinder directional half-plane, cover, energy and cooldown',()=>{
  for(const wall of [false,true]){
    const {ctx,s,h,hits,step}=setup();
    if(wall)ctx.world.boxes.push({minX:-2,maxX:2,minZ:.6,maxZ:1,top:4});
    s.selected=1;s.request=true;step(60);assert.equal(h.energy,76);
    assert.equal(hits.length,1);assert.equal(hits[0][0],ctx.enemies[wall?1:0]);
    s.request=true;step(1);assert.equal(h.energy,76);
    step(185);h.energy=10;s.request=true;step(1);assert.equal(h.energy,10);assert.equal(s.action,null);
  }
});
test('cyclone pulls multiple enemies, excludes the relay and respects cover',()=>{
  const {ctx,s,h,step,hits}=setup();
  ctx.enemies[0].pos.z=6;ctx.enemies[1].pos.z=-6;
  ctx.enemies.push({...ctx.enemies[0],targetRelay:true,pos:v(4,0,0)});
  ctx.world.boxes.push({minX:-2,maxX:2,minZ:-3,maxZ:-2,top:6});
  s.pressed=true;step(65);s.pressed=false;step(140);
  assert.equal(s.action.skill.id,'storm');assert.equal(h.energy,55);
  assert.ok(ctx.enemies[0].pos.z<3);assert.equal(ctx.enemies[1].pos.z,-6);
  assert.equal(ctx.enemies[2].pos.x,4);
  assert.equal(new Set(hits.map(x=>x[0])).size,2);
});
for(const [i,skill] of skills.entries())test(skill.name+' contacts fire once per window at 30/60/120 Hz',()=>{
  for(const hz of [30,60,120]){
    const {ctx,s,h,step,events}=setup();ctx.level={hp:2,heavy:2};
    if(skill.id==='storm'){s.pressed=true;step(hz,hz);s.pressed=false;}
    else{s.selected=i;s.request=true;}
    step(hz*5,hz);
    assert.equal(s.capacity,76);assert.equal(h.energy,100-skill.cost);
    assert.deepEqual(events.filter(e=>e[0]==='beat').map(e=>e[1].i),skill.beats.map((_,j)=>j));
    assert.equal(s.pose,null);
  }
});
test('Tri-Eye telegraph locks before contact, one damage event, cover, dodge and sidestep',()=>{
  for(const mode of ['hit','cover','dash','move']){
    const {ctx,h,s,beams}=setup(),boss=ctx.enemies[0];boss.pos.z=10;
    if(mode==='cover')ctx.world.boxes.push({minX:-4,maxX:4,minZ:3,maxZ:5,top:12});
    for(let i=0;i<228;i++){
      if(i===190){if(mode==='dash')h.dashT=.2;if(mode==='move')h.pos.x=3;}
      s.triEye(1/60,boss,ctx);
    }
    assert.deepEqual(beams,mode==='hit'?[30]:[]);
    assert.equal(s.eye.ends.length,3);
    s.triEye(.01,null,ctx);assert.equal(s.eye,null);
  }
});
test('actual GLB arm and hand transforms stay finite with continuous grip and returning staff',async()=>{
  globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
  const raw=readFileSync(new URL('../../web/vanguard.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'');
  const actor={group:new T.Group(),parts:{}};equipPilot(actor,scene);
  const world=new T.Scene(),view=makeResonanceView(world),camera=new T.PerspectiveCamera();
  const {ctx,h,s}=setup();s.request=true;
  for(let i=0;i<230;i++){
    s.step(1/60,ctx);actor.animate(1/60,{grounded:true,deadT:-1,meleeT:-1,weapon:0,special:s.pose});
    view.draw(s,h,actor,camera,ctx.world,1/60,false);
    for(const name of ['HandL','HandR','ForearmL','ForearmR','Silk4']){
      const p=actor.bones[name].getWorldPosition(v());assert.ok(p.toArray().every(Number.isFinite));
    }
    if(s.pose)assert.equal(actor.bones.Sabre.visible,false);
  }
  assert.equal(poseAt('staff',2.36).throwT,0);assert.equal(s.pose,null);
  for(const weapon of [0,1,2]){
    const aimPoint=v(.22,1.5,-12);
    for(let i=0;i<80;i++){
      actor.animate(1/60,{grounded:true,speed:3,forward:1,distance:.05,deadT:-1,meleeT:-1,weapon,aimPoint,aiming:weapon!==2,ads:weapon===0,fireNow:weapon!==2});
      assert.equal(actor.bones.Sabre.visible,weapon===2);
      assert.equal(actor.bones.Sidearm.visible,weapon!==2);
      if(weapon===2){
        assert.ok(actor.parts.tip.getWorldPosition(v()).y>.04,'held blade should clear floor');
      }else if(i>50){
        const muzzle=actor.parts.muzzle.getWorldPosition(v());
        const grip=actor.bones.HandR.getWorldPosition(v());
        assert.ok(muzzle.sub(grip).normalize().dot(aimPoint.clone().sub(grip).normalize())>.94);
      }
    }
  }
  view.dispose();assert.equal(world.children.length,0);
});
test('Cyclone lifts both nearby walkers and guards only for its opening',()=>{
  const {ctx,s,step,h}=setup();s.pressed=true;step(65);s.pressed=false;step(95);
  assert.ok(ctx.enemies.every(e=>e.vortexLift>1));
  assert.equal(s.block(v(0,1,-1),h,12),'block');
  assert.equal(s.ward,48);
  step(20);assert.equal(s.block(v(0,1,-1),h,12),null);
  step(64);assert.ok(ctx.enemies.every(e=>e.vortexLift<.05));
});
test('a roof caps thruster clearance only inside its footprint',()=>{
  const roof={minX:-3,maxX:3,minZ:-2,maxZ:2,bottom:3};
  assert.equal(clearance({overhead:[roof]},v(),.55,2),1);
  assert.equal(clearance({overhead:[roof]},v(4,0,4),.55,2),Infinity);
});
test('same-side hand counters the boot through forward and reverse travel',async()=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:512,height:512});
  const bytes=readFileSync(new URL('../../web/vanguard.glb',import.meta.url));
  const pack=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  const model={group:new T.Group(),parts:{}};
  equipPilot(model,pack.scene);
  for(const [forward,sideways,speed] of [[1,0,1.49],[-1,0,1.49],[1,0,5],[0,1,3]]){
    const samples=[];
    for(let i=0;i<180;i++){
      model.animate(1/60,{speed,distance:speed/60,grounded:true,weapon:0,deadT:-1,meleeT:-1,forward,sideways});
      const values=['HandR','FootR','HandL','FootL'].map(name=>model.bones[name].getWorldPosition(new T.Vector3())[sideways?'x':'z']);
      assert.ok(values.every(Number.isFinite));
      if(i>=60)samples.push(values);
    }
    for(const j of [0,2]){
      const avg=k=>samples.reduce((s,r)=>s+r[k],0)/samples.length;
      const a=avg(j),b=avg(j+1);
      const cov=samples.reduce((v,r)=>v+(r[j]-a)*(r[j+1]-b),0)/samples.length;
      const swing=samples.map(r=>r[j]);
      console.log({forward,sideways,speed,j,cov,travel:Math.max(...swing)-Math.min(...swing)});
      assert.ok(Math.max(...swing)-Math.min(...swing)>.04);
      assert.ok(cov<0);
    }
  }
});

test('a tap between frames blocks immediately and expires without a Cyclone',()=>{
  for(const hz of [20,30,60,120]){
    const {s,h,step,events}=setup();
    s.tapBlock();step(1,hz);
    assert.equal(s.guarding,true);
    assert.equal(s.block(v(0,1,3),h,10),'parry');
    assert.equal(s.block(v(0,1,-3),h,10),null);
    step(hz,hz);
    assert.equal(s.guarding,false);
    assert.equal(events.length,0);
    assert.equal(h.energy,100);
  }
});
test('a cancelled tap, broken shield or occupied hands cannot queue a future block',()=>{
  const {s,h,step}=setup();
  s.tapBlock();s.cancelInput();step(1);assert.equal(s.guarding,false);
  h.meleeT=.3;s.tapBlock();step(1);h.meleeT=-1;step(1);
  assert.equal(s.guarding,false);
  s.tapBlock();step(1);s.block(v(0,1,3),h,300);s.tapBlock();step(200);
  assert.equal(s.guarding,false);assert.equal(h.energy,100);
});
test('a tap can yield to an explicit cast, while holding the shield rejects it',()=>{
  const {s,step,h,events}=setup();
  s.tapBlock();s.pressed=true;step(3);s.request=true;step(1);
  assert.equal(events[0][0],'denied');assert.equal(h.energy,100);
  s.pressed=false;s.request=true;step(1);
  assert.equal(s.guarding,false);assert.equal(s.action.skill.id,'staff');
  assert.equal(h.energy,68);
});
test('holding past the dome threshold releases one Cyclone and respects cooldown',()=>{
  const {s,h,events,step}=setup();
  s.pressed=true;s.tapBlock();step(29);assert.equal(s.dome,true);
  step(35);s.pressed=false;step(245);
  assert.equal(h.energy,55);
  s.tapBlock();s.pressed=true;step(60);s.pressed=false;step(2);
  assert.equal(events.filter(([kind])=>kind==='cast').length,1);
  assert.equal(events.at(-1)[0],'denied');assert.equal(h.energy,55);
});

async function pilotFixture(){
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1});
  const raw=readFileSync(new URL('../../web/vanguard.glb',import.meta.url));
  const load=()=>new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'');
  const model={group:new T.Group(),parts:{}};
  equipPilot(model,(await load()).scene);
  const pose=options=>model.animate(1/60,{grounded:true,speed:0,deadT:-1,meleeT:-1,weapon:0,...options});
  return {load,model,pose};
}

test('holster clears both hands, guard curls the fingers and only the firing index pulls',async()=>{
  const {model,pose}=await pilotFixture(),b=model.bones;
  for(const weapon of [0,1,2]){
    pose({weapon,holstered:true,showcase:true});
    for(const item of [b.Sidearm,b.Offhand,b.Sabre])assert.equal(item.visible,false);
  }
  const loose=b.Middle2L.rotation.z;
  pose({blocking:true});
  assert.ok(b.Middle2L.rotation.z>loose+.45);
  for(const offhand of [true,false]){
    pose({weapon:1,fireNow:true,offhand});
    assert.equal(b.Index2L.rotation.z>Math.abs(b.Index2R.rotation.z),offhand);
  }
  pose({special:poseAt('staff',1.87)});
  assert.ok(Math.abs(b.Middle2R.rotation.z)<.1);
  pose({special:poseAt('staff',2.36)});
  assert.ok(Math.abs(b.Middle2R.rotation.z)>.5);
});

test('sabre enters and exits the cut without snapping away from the carry pose',async()=>{
  const {model,pose}=await pilotFixture();
  for(const meleeT of [-1,0,1,-1]){
    const old=model.parts.tip.getWorldPosition(v());
    const drawn=model.bones.Sabre.visible;
    pose({weapon:2,meleeT});
    if(drawn&&meleeT>=0)assert.ok(model.parts.tip.getWorldPosition(v()).distanceTo(old)<.025);
  }
});

test('matching avatar tracks combat joints, resumes its clip and releases all sockets on reset',async()=>{
  const {model,pose,load}=await pilotFixture(),avatar=await load();
  const idle=new T.VectorKeyframeTrack('Hips.position',[0,1],[0,1.04,0,0,1.04,0]);
  avatar.animations=[new T.AnimationClip('Guard',1,[idle])];
  const bone=name=>avatar.scene.getObjectByName(name);
  const suit=bone('FlightSuit').material;
  installAvatar(model,avatar,true);
  assert.equal(bone('FlightSuit').material,suit);
  assert.ok(!suit.userData.celPatched);
  avatar.scene.traverse(o=>assert.ok(!o.userData.isOutline));
  for(const options of [{blocking:true},{aiming:true,aimPoint:v(0,1,10)},{weapon:2},{meleeT:.43},
    ...[.56,1.2,2.04,2.95,3.18].map(t=>({special:poseAt('staff',t)}))]){
    pose(options);
    for(const name of ['HandL','HandR','Hips','Middle2L']){
      const a=bone(name),b=model.bones[name];
      assert.ok(a.getWorldPosition(v()).distanceTo(b.getWorldPosition(v()))<1e-5,name);
      assert.ok(a.getWorldQuaternion(new T.Quaternion()).angleTo(b.getWorldQuaternion(new T.Quaternion()))<1e-5);
    }
  }
  for(let i=0;i<24;i++)pose({});
  assert.ok(Math.abs(bone('Hips').position.y-1.04)<1e-5);
  model.removeSkin();
  assert.equal(model.avatarContactFoot,null);
  assert.equal(model.avatarHands,null);
  assert.equal(model.bones.Sidearm.parent,model.bones.HandR);
  assert.equal(model.bones.Sabre.parent,model.bones.HandL);
});

test('polearm spans both palms, retracts only the obstructed end and restores its reach',()=>{
  const {ctx,h,s}=setup(),view=makeResonanceView(new T.Scene());
  const camera=new T.PerspectiveCamera(),world=ctx.world;
  const model={avatarHands:{HandL:new T.Group(),HandR:new T.Group()}};
  const {HandL,HandR}=model.avatarHands;
  h.pos.x=20;s.pose=poseAt('staff',0);
  const bounds=()=>{
    view.draw(s,h,model,camera,world,1/60,false);
    const shaft=view.root.getObjectByName('PlasmaPolearm');
    for(const hand of [HandL,HandR]){
      const palm=hand.localToWorld(v(0,-.067,0));
      const local=shaft.worldToLocal(palm);
      assert.ok(Math.hypot(local.x,local.z)<1e-5);
    }
    return new T.Box3().setFromObject(shaft,true);
  };
  HandL.position.set(19.7,.52,0);HandR.position.set(20.3,.52,0);
  const open=bounds();
  assert.ok(Math.abs(open.max.x-22.11)<1e-5);
  world.boxes.push({minX:21,maxX:22,minZ:-1,maxZ:1,top:4});
  const wall=bounds();
  assert.ok(wall.max.x<21&&wall.max.x>20.8);
  assert.ok(Math.abs(wall.min.x-open.min.x)<1e-5);
  world.boxes=[];
  world.groundHeight=x=>x<18.9?.5:0;
  const step=bounds();
  assert.ok(step.min.x>=18.9&&step.min.x<19.1);
  assert.ok(Math.abs(step.max.x-open.max.x)<1e-5);
  world.groundHeight=()=>0;
  assert.ok(bounds().min.distanceTo(open.min)<1e-5);
  HandL.position.set(20,.83,0);HandR.position.set(20,1.37,0);
  world.overhead=[{minX:18,maxX:22,minZ:-1,maxZ:1,bottom:2.3,top:3}];
  const tight=bounds();
  assert.ok(tight.min.y>=0&&tight.min.y<.3);
  assert.ok(tight.max.y<2.3&&tight.max.y>2);
});

test('a broken shield cannot charge an automatic Cyclone from a stale hold',()=>{
 const {s,h,step}=setup();
 s.pressed=true;step(30);s.block(v(0,1,1),h,200);
 assert.ok(s.lockout);
 s.pressed=true;step(260);
 assert.equal(s.guarding,false);
 s.pressed=false;step(3);assert.equal(s.action,null);
 s.pressed=true;step(2);assert.equal(s.guarding,true);
});
