import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Scene,PerspectiveCamera} from 'three';
import {Resonance,skills} from '../src/resonance.js';
import {makeResonanceView} from '../src/resonanceView.js';

const v=(...a)=>new Vector3(...a);
const unit=(x,z)=>({pos:v(x,.17,z),centerY:1.1,hitR:.4,kind:'walker'});
const wall={minX:-3,maxX:3,minZ:2,maxZ:2.5,top:4};
const roof={minX:-2,maxX:2,minZ:3,maxZ:7,bottom:3,top:4};
function fight(id,enemies=[unit(0,5)],hz=60){
  const s=new Resonance(),hits=[],events=[],dt=1/hz;
  s.selected=skills.findIndex(x=>x.id===id);
  const h={pos:v(0,.17,0),yaw:0,energy:100,meleeT:-1,deadT:-1,dashT:0,resonance:s};
  const world={groundHeight:()=>.17,boxes:[],circles:[],overhead:[]};
  const ctx={h,world,enemies,yaw:0,level:{hp:0,heavy:0},hit:(e,power)=>hits.push([e,power]),emit:(...args)=>events.push(args)};
  function step(seconds){for(let i=0;i<Math.round(seconds*hz);i++){s.step(dt,ctx);s.resolve(ctx,dt);}}
  return {s,h,world,ctx,events,hits,step,cast(){s.request=true;step(.1);}};
}

for(const id of ['solar','ash']){
  test(id+' cannot place a fallback on the far side of a wall or spend a charge',()=>{
    const a=fight(id);a.world.boxes.push(wall);a.cast();a.step(3);
    assert.equal(a.hits.length,0);
    assert.equal(a.h.energy,100);
    assert.equal(a.s.cool[a.s.selected],0);
    assert.equal(a.events[0][0],'denied');
  });
  test(id+' checks the overhead path even with a clear horizontal lock',()=>{
    const a=fight(id);a.world.overhead.push(roof);a.ctx.focus=a.ctx.enemies[0];a.cast();
    assert.equal(a.s.action,null);assert.equal(a.h.energy,100);
  });
  test(id+' skips a roofed target in favor of an open target',()=>{
    const a=fight(id,[unit(0,5),unit(6,5)]);a.world.overhead.push(roof);a.cast();
    assert.ok(a.s.action.marks.every(p=>p.x===6));
  });
  test(id+' rejects missing floor and never emits NaN transforms',()=>{
    const a=fight(id);a.world.groundHeight=()=>NaN;a.cast();
    assert.equal(a.s.action,null);assert.equal(a.h.energy,100);
  });
}
test('Ashfall favors three separate aim points over stacking on a crowd',()=>{
  const a=fight('ash',[unit(0,4),unit(.5,4),unit(7,6),unit(-8,6)]);
  a.cast();assert.deepEqual(a.s.action.marks.map(p=>p.x),[0,7,-8]);
});
test('Cinder prefers a visible foe in front to a closer one behind',()=>{
  const a=fight('cleave',[unit(0,-1),unit(0,4)]);a.cast();a.step(.3);
  assert.deepEqual(a.hits,[[a.ctx.enemies[1],48]]);
});
test('the solar sight shows the full beat radius while charging',()=>{
  const a=fight('solar'),view=makeResonanceView(new Scene());
  a.cast();view.draw(a.s,a.h,{},new PerspectiveCamera(),a.world,1/60,false);
  const ring=view.root.getObjectByName('OrbitalBoundary0');
  assert.equal(ring?.scale.x,3.5);view.dispose();
});

test('a direct sight takes priority over an assisted target, but does not steer Polearm',()=>{
  for(const id of ['solar','ash','cleave','staff']){
    const near=unit(-1,3),aimed=unit(5,4),a=fight(id,[near,aimed]);
    a.ctx.focus=near;a.ctx.aimed=aimed;a.cast();
    const target=id==='staff'?near:aimed;
    assert.equal(a.s.action.yaw,Math.atan2(target.pos.x,target.pos.z));
    if(id==='ash'||id==='solar')assert.equal(a.s.action.marks[0].x,5);
  }
});

test('explicit out-of-range and obscured targets do not redirect or consume energy',()=>{
  for(const z of [6,26]){
    const aim=unit(0,z),a=fight('solar',[unit(6,0),aim]);
    a.ctx.aimed=aim;
    if(z===6)a.world.boxes.push(wall);
    a.cast();
    assert.deepEqual(a.events.map(e=>e[0]),['denied']);
    assert.equal(a.h.energy,100);
  }
});

test('the same pilot can cast immediately after a blocked attempt',()=>{
  const a=fight('solar');
  a.world.boxes.push(wall);a.cast();
  a.world.boxes.length=0;a.cast();a.step(1.5);
  assert.equal(a.h.energy,58);
  assert.equal(a.hits.length,1);
  assert.equal(a.hits[0][1],92);
});

test('open ground keeps manual placement and anchors the marks to the sampled floor',()=>{
  const a=fight('ash',[]);a.ctx.yaw=Math.PI/2;
  a.world.groundHeight=()=>.4;a.cast();
  assert.equal(a.s.action.marks.length,3);
  assert.equal(a.s.action.marks[0].x,5);
  assert.ok(a.s.action.marks.every(p=>Math.abs(p.y-.47)<.001));
  a.step(2.6);
  assert.equal(a.events.filter(e=>e[0]==='beat').length,3);
});

test('a target can leave a committed zone and another enemy can enter it',()=>{
  const a=fight('solar'),first=a.ctx.enemies[0];
  a.cast();first.pos.x=14;
  const inside=unit(3.8,5),outside=unit(4,5);
  a.ctx.enemies.push(inside,outside);
  a.step(1);
  assert.deepEqual(a.hits,[[inside,92]]);
  assert.equal(a.s.action.marks[0].x,0);
});

test('a moving roof intercepts one drop without cancelling subsequent Ashfall strikes',()=>{
  const a=fight('ash');a.cast();
  a.world.overhead.push(roof);a.step(.85);
  assert.equal(a.hits.length,0);
  assert.equal(a.s.action.intercepted[0],true);
  a.world.overhead.length=0;a.step(1.5);
  assert.deepEqual(a.events.filter(e=>e[0]==='beat').map(e=>e[1].i),[1,2]);
  assert.equal(a.hits.length,2);
});

test('cover between the impact and bystanders stops radial damage',()=>{
  const a=fight('solar');
  a.ctx.enemies.push(unit(0,7),unit(1,5));
  a.world.boxes.push({...wall,minZ:6,maxZ:6.25});
  a.cast();a.step(1);
  assert.deepEqual(a.hits.map(([e])=>e.pos.z),[5,5]);
});

for(const hz of [30,60,120])test('one debit and three fixed Ashfall hits at '+hz+' Hz',()=>{
  const a=fight('ash',[unit(0,5)],hz);a.cast();
  const marks=a.s.action.marks;
  assert.notEqual(marks[0],marks[1]);
  a.step(2.8);
  assert.equal(a.h.energy,45);
  assert.equal(a.s.action,null);
  assert.deepEqual(a.hits.map(([,dmg])=>dmg),[38,38,38]);
});

test('stacked Ashfall uses one active boundary, respects reduced motion and clears on reset',()=>{
  const a=fight('ash'),scene=new Scene(),view=makeResonanceView(scene),camera=new PerspectiveCamera();
  const draw=reduced=>view.draw(a.s,a.h,{},camera,a.world,1/60,reduced);
  const visible=()=>[0,1,2].filter(i=>{
    const m=view.root.getObjectByName('OrbitalBoundary'+i);
    return m.visible&&m.parent.visible;
  });
  a.cast();draw(false);
  assert.deepEqual(visible(),[0]);
  const g=view.root.getObjectByName('OrbitalBoundary0').parent;
  assert.equal(g.children[1].visible,true);
  draw(true);assert.equal(g.children[1].visible,false);
  a.step(.82);draw(false);assert.deepEqual(visible(),[1]);
  a.step(.6);draw(false);assert.deepEqual(visible(),[2]);
  a.s.reset();draw(false);assert.deepEqual(visible(),[]);
  view.dispose();assert.equal(scene.children.length,0);
});

test('the Cinder cue points forward, then gives way to the swing on contact',()=>{
  const a=fight('cleave',[unit(5,0)]),view=makeResonanceView(new Scene());
  const draw=()=>view.draw(a.s,a.h,{},new PerspectiveCamera(),a.world,1/60,false);
  a.cast();draw();
  const arc=view.root.getObjectByName('CinderBoundary');
  assert.ok(arc.visible);
  assert.equal(arc.scale.x,6);
  assert.equal(arc.geometry.parameters.arc,Math.PI);
  assert.ok(v(0,1,0).applyQuaternion(arc.quaternion).distanceTo(v(1,0,0))<.001);
  a.step(.12);draw();assert.equal(arc.visible,false);view.dispose();
});

test('Skills opens once on activation, never on touch-down or a cancelled touch',()=>{
  // At 320 x 568 the Overdrive choice occupies the old Skills coordinates.
  // Revealing it before the generated click lets the first tap buy a cast.
  const host=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
  const code=host.slice(host.indexOf('function bindSkills('),host.indexOf('function updateSkills('));
  const buttons=new Map();
  const get=id=>{
    if(!buttons.has(id))buttons.set(id,new EventTarget());
    return buttons.get(id);
  };
  let opens=0;
  const resonance={request:false,tapBlock(){this.block=true;}};
  const env={$:get,window:new EventTarget(),document:new EventTarget(),state:'playing',
    skillBar:{hidden:false},wardPointer:null,resonance,openSkillMenu:()=>opens++,releaseSkillInput(){}};
  Function(...Object.keys(env),code+';bindSkills()')(...Object.values(env));
  const tap=(id,event)=>get(id).dispatchEvent(new Event(event));
  tap('nextSkill','pointerdown');tap('nextSkill','pointercancel');
  tap('nextSkill','pointerdown');tap('nextSkill','pointerup');
  assert.equal(opens,0);
  tap('nextSkill','click');
  assert.equal(opens,1);assert.equal(resonance.request,false);
  tap('castSkill','pointerdown');assert.equal(resonance.request,true);
  get('ward').setPointerCapture=()=>{};
  tap('ward','pointerdown');assert.equal(resonance.block,true);
});
