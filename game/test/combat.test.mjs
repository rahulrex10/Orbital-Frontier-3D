import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {acquire,cover,cylinder,lead,prime,Recoil,sphere,vent} from '../src/combat.js';
import {Crossing} from '../src/crossing.js';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y);
const a=new V(0,1,0),b=new V(0,1,20);
near(sphere(a,b,new V(0,1,10),2),.4);
near(sphere(a,b,a,2),0);
assert.equal(sphere(a,a,b,1),Infinity);
assert.equal(sphere(a,b,new V(0,1,22),1),Infinity);
near(cylinder(new V(0,6,0),new V(0,-2,0),a,.4,4),.25);
const crate={alive:true};
const scene={circles:[{x:0,z:4,r:.55,topY:1.21,breakRef:crate}],
  boxes:[{minX:-1,maxX:1,minZ:5,maxZ:6,top:2}]};
near(cover(a,b,scene).t,3.45/20);
assert.equal(cover(a,b,scene).object.breakRef,crate);
crate.alive=false;
near(cover(a,b,scene).t,.25);
near(cover(new V(0,2,0),new V(0,0,0),scene).t,.915);
const enemy=(x,z)=>({pos:new V(x,0,z),centerY:1,hitR:.6});
const off=enemy(2,10),on=enemy(.55,14),alt=enemy(.52,14);
const dir=new V(0,0,1);
assert.equal(acquire(a,dir,a,[on],scene,.07),null);
scene.boxes=[];
assert.equal(acquire(a,dir,a,[off],scene,.07),null);
assert.equal(acquire(a,dir,a,[off,on,alt],scene,.07),alt);
assert.equal(acquire(a,dir,a,[off,on,alt],scene,.07,on),on);
assert.equal(acquire(a,dir,a,[enemy(0,-2),enemy(0,61)],scene,.2),null);
const predicted=lead(a,b,new V(7,0,0),80);
near(predicted.x/7,a.distanceTo(predicted)/80);
const ads=new Recoil(),hip=new Recoil();
ads.fire(true,false);hip.fire(false,false);
assert.ok(ads.y<hip.y && ads.bloom<hip.bloom);
for(let i=0;i<120;i++)ads.step(1/120);
assert.ok(ads.y<.0001&&ads.x<.0001);
const h={heat:100,overheated:true};
for(let i=0;i<120;i++)vent(h,1/60,i/60);
assert.ok(!h.overheated&&h.heat<30);
const queue=[],m={alive:true};
prime(queue,m,.03);prime(queue,m,.11);
assert.equal(queue.length,1);assert.equal(m.alive,true);
for(const fps of [30,60,120]){
  const c=new Crossing();
  c.s=141;c.x=-18;c.y=2;
  for(let i=0;i<fps*.6;i++){
    c.advance(1/fps,0,0,false,false);
    assert.ok(Math.hypot(c.x+18,c.y-2,c.s-148)>=5.89999);
  }
  assert.equal(c.hull,77);
}
const flight=new Crossing();
flight.s=118;
flight.bolts.push({x:-18,y:2,s:142.6,dx:0,dy:0,ds:127});
flight.tick(0,0,false);
assert.equal(flight.bolts.filter(o=>o.ds>0).length,0);
near(flight.bursts[0].s,143);
const swarm=new Crossing();
swarm.bolts.push({x:-12,y:1,s:51.5,dx:0,dy:0,ds:127});
swarm.tick(0,0,false);
assert.equal(swarm.mines.filter(o=>!o.alive).length,2);
swarm.advance(.7,0,0,false,false);
assert.equal(swarm.bursts.length,0);
console.log('Cover, aim, lead, heat, recoil, barrel, moon and mine tests passed');

// Load the same rig as the app, without a renderer or test-only joint stubs.
import {readFileSync} from 'node:fs';
import {Group} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {equipPilot} from '../src/wayfinder.js';
globalThis.self=globalThis;
// Node only exercises the transforms. Chromium decodes the embedded PNGs.
globalThis.createImageBitmap=async()=>({width:512,height:512});
const bytes=readFileSync(new URL('../../web/vanguard.glb',import.meta.url));
const pack=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
const pilot={group:new Group(),parts:{}};
const rig=pack.scene;
equipPilot(pilot,rig);
const pose={grounded:true,speed:0,meleeT:-1,deadT:-1,aiming:true,aimPitch:.32,fireNow:true};
pilot.animate(1/60,pose);
const gun=rig.getObjectByName('Sidearm');
const axis=gun.localToWorld(new V(0,-1,0)).sub(gun.getWorldPosition(new V())).normalize();
near(axis.y,Math.sin(pose.aimPitch));
near(axis.z,Math.cos(pose.aimPitch));
const atRest=pilot.parts.muzzle.getWorldPosition(new V());
assert.ok(atRest.z>.6&&atRest.y>1.5);
for(let combo=0;combo<3;combo++){
  let min=Infinity,max=-Infinity;
  for(let frame=0;frame<=24;frame++){
    pilot.animate(1/60,{...pose,aiming:false,fireNow:false,meleeT:frame/24,combo});
    const tip=pilot.parts.tip.getWorldPosition(new V());
    if(frame===10&&combo<2)assert.ok(tip.z>1.7,'blade reaches forward through centre');
    const base=pilot.parts.guard.getWorldPosition(new V());
    assert.ok(tip.distanceTo(base)>1);
    min=Math.min(min,tip.x);max=Math.max(max,tip.x);
  }
  assert.ok(max>1&&min< -1,'blade crosses both sides of pilot');
}
for(const [speed,grounded] of [[2,true],[7.4,true],[12,false],[0,true]]){
  for(let i=0;i<60;i++){
    pilot.animate(1/60,{speed,grounded,distance:speed/60,jetting:!grounded,deadT:-1,meleeT:-1});
    pilot.group.updateMatrixWorld(true);
    pilot.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name));
  }
}
console.log('Live Blender rig, pistol, three sword sweeps and locomotion transforms passed');
const second=rig.getObjectByName('Offhand'),sabre=rig.getObjectByName('Sabre');
for(const weapon of [0,1,2,0]){
  pilot.animate(1/60,{...pose,weapon});
  assert.equal(second.visible,weapon===1);
  assert.equal(gun.visible,weapon!==2);
  assert.equal(sabre.visible,weapon===2);
  if(weapon===1){
    const left=pilot.parts.leftMuzzle.getWorldPosition(new V());
    const right=pilot.parts.muzzle.getWorldPosition(new V());
    assert.ok(left.x*right.x<0&&Math.abs(left.x-right.x)>.26);
    assert.ok(left.z>.6&&right.z>.6);
  }
}

// Detect sleeve or hip vertices accidentally following an unrelated bone.
const suit=rig.getObjectByName('FlightSuit');
assert.equal(suit.skeleton.bones.length,59);
assert.ok(suit.material.normalMap&&suit.material.roughnessMap&&suit.material.aoMap);
const pos=suit.geometry.attributes.position,indices=suit.geometry.index.array;
const rest=Array.from({length:pos.count},(_,i)=>new V().fromBufferAttribute(pos,i));
function checkPose(sample){
  for(let i=0;i<24;i++)pilot.animate(1/60,sample);
  pilot.group.updateMatrixWorld(true);
  const vertices=rest.map((p,i)=>suit.applyBoneTransform(i,p.clone()));
  for(let i=0;i<indices.length;i++){
    const a=indices[i],b=indices[i%3===2?i-2:i+1];
    const length=vertices[a].distanceTo(vertices[b]);
    assert.ok(length<=rest[a].distanceTo(rest[b])*5+.002,'skin stretched across adjacent joints');
  }
}
checkPose({...pose,weapon:1});
checkPose({...pose,weapon:0,ads:true});
const at=name=>rig.getObjectByName(name).getWorldPosition(new V());
assert.ok(at('HandL').distanceTo(at('HandR'))<.18);
checkPose({...pose,weapon:2,meleeT:.32});
checkPose({...pose,weapon:2,meleeT:.56});
pilot.helmet=true;
for(let i=0;i<60;i++)pilot.animate(1/60,{...pose,weapon:0,floor:x=>x>0?.17:0});
assert.ok(rig.getObjectByName('Helmet').visible&&!rig.getObjectByName('Crown').visible);
assert.ok(Math.abs(at('FootL').y-at('FootR').y-.17)<.015,'boots planted on two levels');
console.log('Weighted pilot, material maps, grip, helmet switch and foot IK passed');

import {buildDrone,buildWalker,buildTurret,buildBrute} from '../src/enemies.js';
import {dressEnemy,react} from '../src/sentinels.js';
import {toonGradient,toCelMaterial,addInkOutline} from '../src/toon.js';
import {styleCast} from '../src/wayfinder.js';
import {Mesh,MeshStandardMaterial,BoxGeometry,DataTexture,BackSide,NearestFilter,Group as TGroup,RGBAFormat,UnsignedByteType} from 'three';
for(const [kind,build] of Object.entries({drone:buildDrone,hunter:buildDrone,walker:buildWalker,
  siege:buildWalker,turret:buildTurret,brute:buildBrute,boss:()=>buildBrute(true)})){
  const model=build();
  dressEnemy(model,kind);
  assert.ok(model.group.getObjectByName(kind+'Plating'));
  const e={model,impulse:{x:.29,z:-.3,t:0,duration:.4},yaw:.67,
    animState:{deadT:-1,attack:'idle',attackT:-1,speed:3,vy:0}};
  for(let i=0;i<60;i++)react(e,1/60);
  assert.equal(e.impulse,null);
  model.group.updateMatrixWorld(true);
  model.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),kind));
}
console.log('Seven enemy variants, armor batching and directional hit recovery passed');

for(const distance of [2.5,14,55]){
  const aimPoint=new V(.55,2.28,distance);
  pilot.animate(1/60,{...pose,weapon:1,aimPoint});
  for(const socket of [pilot.parts.muzzle,pilot.parts.leftMuzzle]){
    const barrel=socket.parent;
    const direction=barrel.localToWorld(new V(0,-1,0)).sub(barrel.getWorldPosition(new V())).normalize();
    const shot=aimPoint.clone().sub(socket.getWorldPosition(new V())).normalize();
    assert.ok(shot.angleTo(direction)<.002,'pistols converge at reticle depth');
  }
}
for(const hz of [30,60,120]){
  let steps=0;
  for(let i=0;i<3*hz;i++)pilot.animate(1/hz,{grounded:true,speed:1.49,distance:1.49/hz,forward:1,footfall:()=>steps++});
  assert.equal(steps,6);
}
console.log('Both muzzles and distance-driven footfalls passed at 30, 60 and 120 Hz');

// ---- M7: toon.js cel-ramp/outlines, holstered & locomotion, styleCast, and boss outlines ----
{
  const grad=toonGradient();
  assert.equal(grad,toonGradient(),'toonGradient returns cached singleton');
  assert.equal(grad.minFilter,NearestFilter);
  assert.equal(grad.magFilter,NearestFilter);
  assert.equal(grad.generateMipmaps,false);

  // FlightSuit keeps normalMap, roughnessMap, aoMap under cel patching
  assert.ok(suit.material.isMeshStandardMaterial&&suit.material.normalMap&&suit.material.roughnessMap&&suit.material.aoMap);
  const dummyTex=()=>new DataTexture(new Uint8Array([255,255,255,255]),1,1,RGBAFormat,UnsignedByteType);
  const pbrMat=new MeshStandardMaterial({normalMap:dummyTex(),roughnessMap:dummyTex(),aoMap:dummyTex()});
  const celStd=toCelMaterial(pbrMat,{preservePbrMaps:true});
  assert.ok(celStd.isMeshStandardMaterial&&celStd.normalMap&&celStd.roughnessMap&&celStd.aoMap,'preservePbrMaps keeps PBR maps');
  const celToon=toCelMaterial(new MeshStandardMaterial({color:0x4488cc}));
  assert.ok(celToon.isMeshToonMaterial&&celToon.gradientMap===grad,'toCelMaterial converts non-PBR standard to MeshToonMaterial');

  const boxMesh=new Mesh(new BoxGeometry(1,1,1),celToon);
  const outline=addInkOutline(boxMesh,.024);
  assert.ok(outline&&outline.userData.isOutline===true&&outline.material.side===BackSide,'addInkOutline tags BackSide outline');
  assert.equal(addInkOutline(boxMesh,.024),null,'addInkOutline skips duplicate');

  // Holstered cutscene suppresses Sabre even when weapon is undefined / showcase is true
  pilot.animate(1/60,{...pose,weapon:undefined,showcase:true,holstered:true});
  assert.equal(sabre.visible,false,'holstered hides Sabre in cutscenes');
  pilot.animate(1/60,{...pose,weapon:2,holstered:false});
  assert.equal(sabre.visible,true,'Sabre visible again when unholstered on weapon 2');

  // Sample the whole travel cycle, including diagonal and pure strafe.
  for(const [speed,sideways] of [[.26,1],[1.49,0],[4,.707],[6.8,-1],[9,0]]){
    const forward=Math.sqrt(1-sideways**2);
    for(let i=0;i<120;i++){
      pilot.group.position.x-=sideways*speed/60;
      pilot.group.position.z+=forward*speed/60;
      pilot.animate(1/60,{...pose,speed,distance:speed/60,forward,sideways});
      const hips=at('Hips');
      assert.ok(hips.y>=.815&&hips.y<=.94,'hip height bounded while moving');
      for(const side of ['L','R'])assert.ok(Math.abs(at('Foot'+side).x-hips.x)<.36,'no splayed stance');
    }
  }
  pilot.group.position.set(0,0,0);
  for(let i=0;i<90;i++)pilot.animate(1/60,pose);
  assert.ok(at('Silk0').y-at('Silk4').y>.56,'scarf drapes down when still');
  pilot.fadeNearCamera(.5,1/60);
  assert.ok(suit.material.transparent && suit.material.opacity<.3);
  for(let i=0;i<40;i++)pilot.fadeNearCamera(3,1/60);
  assert.ok(!suit.material.transparent && suit.material.opacity===1,'restore opaque armor');
  pilot.animate(1/60,{...pose,aiming:false,fireNow:false,meleeT:10/24,combo:0});
  assert.ok(pilot.parts.tip.getWorldPosition(new V()).z>1.7,'melee reach after movement');

  // Human styleCast preserves smooth PBR while retaining idempotent styling; enemy toon checks still apply.
  const jora=new TGroup();jora.name='Jora';
  const jHead=new TGroup();jHead.name='JoraHead';jora.add(jHead);
  const jBody=new Mesh(new BoxGeometry(.4,1,.3),new MeshStandardMaterial({color:0x443366}));jora.add(jBody);
  styleCast({JORA:jora});
  let joraOutlines=0;
  jora.traverse(o=>{if(o.userData?.isOutline)joraOutlines++;});
  assert.ok(jora.userData.celStyled&&joraOutlines===0&&!jBody.material.userData?.celPatched&&jBody.material.isMeshStandardMaterial,'styleCast uses smooth human material without ink; styled marker remains');

  // buildBrute(true) + dressEnemy('boss') produces cel materials and outline-tagged children
  const boss=buildBrute(true);
  dressEnemy(boss,'boss');
  let bossOutlines=0,bossToon=0;
  boss.group.traverse(o=>{
    if(o.userData?.isOutline===true)bossOutlines++;
    else if(o.isMesh&&o.material?.isMeshToonMaterial)bossToon++;
  });
  assert.ok(bossToon>=1,'buildBrute(true) uses MeshToonMaterial');
  assert.ok(bossOutlines>=1,'buildBrute(true) + dressEnemy tags outlines with userData.isOutline');
}
console.log('M7 toon cel/outline, holstered/locomotion, styleCast & boss outline tests passed');
