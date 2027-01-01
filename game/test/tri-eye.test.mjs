import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,PerspectiveCamera,Vector3,MathUtils} from 'three';
import {Resonance} from '../src/resonance.js';
import {makeResonanceView} from '../src/resonanceView.js';
import {RADIUS} from '../src/triEye.js';
import {cover} from '../src/combat.js';

const V=(...a)=>new Vector3(...a);
const source=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const host=source.slice(source.indexOf('function updateEnemy('),source.indexOf('// ---------------- lock-on & auto-detect'));
function duel(hz=60){
  const dt=1/hz,s=new Resonance(),hits=[],events=[];
  const hero={pos:V(0,0,4),vel:V(),yaw:Math.PI,deadT:-1,dashT:0,iframesT:0,resonance:s,meleeT:-1};
  const boss={pos:V(),vel:V(),yaw:0,kind:'boss',centerY:2.2,state:'chase',height:4.2,radius:2,
    fireCd:0,attackCd:0,touchCd:0,hurtT:0,flashT:0,mats:[],dmgMul:1,animState:{},
    model:{group:{position:V(),rotation:{}},parts:{}}};
  const world={boxes:[],circles:[],groundHeight:()=>0,resolveXZ(){}};
  const damageHero=(amount,pos,attacker)=>{
    if(hero.iframesT>0)return;
    const result=s.block(pos,hero,amount)||'hurt';
    hits.push([amount,result,attacker]);
    return result;
  };
  const ctx={h:hero,world,beam:(d,b)=>damageHero(d,b.pos,b),emit:(...a)=>events.push(a)};
  const env={hero,world,run:{spawnGraceT:0,bossRef:boss},runToken:1,damageHero,cover,V,
    enemyCenter:e=>e.pos.clone().setY(e.centerY),enemies:[boss],react(){},faceToward(){},
    effects:{shockwave(){},burst(){},spawnParticle(){}},audio:{sfx(){}},threatNow:{aggression:1},
    navSteerDir(){},shakeMag:0,randRange:()=>3,toast(){},damp:MathUtils.damp,clamp:MathUtils.clamp};
  const update=Function(...Object.keys(env),host+';return updateEnemy')(...Object.values(env));
  const step=seconds=>{for(let i=0;i<Math.round(seconds*hz);i++)s.triEye(dt,boss,ctx);};
  return {step,tick:()=>update(boss,dt),s,boss,hero,world,hits,events,ctx};
}

test('a stunned boss cannot finish a beam or resume mid-warning',()=>{
  const a=duel();
  a.step(3.15);a.boss.state='stunned';a.step(.6);
  assert.equal(a.hits.length,0);
  assert.ok(a.s.eye.t<0);
  a.boss.state='chase';a.step(1.32);
  assert.equal(a.hits.length,0);
});

test('an active Tri-Eye warning prevents simultaneous slam windup',()=>{
  const a=duel();
  a.step(2.1);a.tick();
  assert.equal(a.boss.state,'chase');
});

test('a successful block and invulnerability both suppress slam launch',()=>{
  for(const mode of ['block','immune','hit']){
    const a=duel();
    Object.assign(a.boss,{state:'slam',stateT:.34,attackCd:1});
    if(mode==='block'){a.s.guarding=true;a.s.held=.35;}
    if(mode==='immune')a.hero.iframesT=.2;
    a.tick();
    if(mode==='hit')assert.equal(a.hero.vel.y,7);
    else assert.equal(a.hero.vel.length(),0,mode);
  }
});

test('emitter positions stay fixed from lock until discharge',()=>{
  const a=duel();
  a.step(3.10);
  const points=a.s.eye.origins.map(p=>p.clone());
  a.boss.pos.x+=3;a.boss.yaw+=1;a.step(.35);
  assert.deepEqual(a.s.eye.origins,points);
});

for(const hz of [30,60,120])test('volley settles once with one ward debit at '+hz+' Hz',()=>{
  for(const kind of ['hurt','block','parry']){
    const a=duel(hz);
    if(kind!=='hurt'){a.s.guarding=true;a.s.held=kind==='parry'?.1:.55;}
    a.step(3.5);
    assert.deepEqual(a.hits,[[30,kind,a.boss]]);
    assert.equal(a.s.eye.outcome,kind);
    assert.equal(a.s.ward,{hurt:60,block:30,parry:49.5}[kind]);
    if(kind==='parry'){
      assert.equal(a.boss.state,'stunned');
      assert.equal(a.boss.stateT,1.4);
      assert.match(a.s.eye.cue,/CORE OPEN/);
    }else assert.equal(a.boss.state,'chase');
    a.step(2);
    assert.equal(a.hits.length,1);
    assert.equal(a.events.filter(e=>e[0]==='eclipse').length,1);
  }
});

test('each ray checks cover and a closed return path prevents a core stun',()=>{
  for(const guard of [true,false]){
    const a=duel();
    a.world.boxes.push({minX:-.35,maxX:.35,minZ:1,maxZ:1.25,top:10});
    a.s.guarding=guard;a.s.held=.1;
    a.step(2.8);
    assert.equal(a.s.eye.clear,2);
    assert.match(a.s.eye.cue,/2\/3/);
    a.step(.65);
    assert.equal(a.s.eye.ends[0].z,1);
    assert.deepEqual(a.hits,[[20,guard?'parry':'hurt',a.boss]]);
    assert.equal(a.s.eye.outcome,guard?'deflect':'hurt');
    assert.equal(a.boss.state,'chase');
  }
});

test('closing or opening a barrier after lock updates the sights and the hit',()=>{
  const wall={minX:-5,maxX:5,minZ:2,maxZ:2.5,top:8};
  for(const closing of [true,false]){
    const a=duel();
    if(!closing)a.world.boxes.push(wall);
    a.step(3.1);
    assert.equal(a.s.eye.cue,closing?'LOCKED · MOVE':'IN COVER');
    if(closing)a.world.boxes.push(wall);else a.world.boxes.pop();
    a.step(.15);
    assert.equal(a.s.eye.cue,closing?'IN COVER':'LOCKED · MOVE');
    const points=a.s.eye.preview.map(p=>p.clone());
    a.step(.2);
    assert.deepEqual(a.s.eye.ends,points);
    assert.equal(a.hits.length,closing?0:1);
    assert.equal(a.s.eye.outcome,closing?'cover':'hurt');
  }
});

test('pause holds lock, dash, immunity and leaving the mark each avoid the impact',()=>{
  for(const way of ['dashT','iframesT','move']){
    const a=duel();a.step(3.1);
    const t=a.s.eye.t,mark=a.s.eye.target.clone();
    if(way==='move')a.hero.pos.x+=1;else a.hero[way]=.4;
    a.s.triEye(0,a.boss,a.ctx);
    assert.equal(a.s.eye.t,t);
    a.step(.35);
    assert.deepEqual(a.s.eye.target,mark);
    assert.equal(a.hits.length,0);
    assert.equal(a.s.eye.outcome,'dodge');
  }
});

test('stagger, shield, competing attacks, duel and death interrupt a locked shot',()=>{
  for(const mode of ['stagger','shieldT','slam','duel','dead','pilot']){
    const a=duel();a.step(3.1);
    if(mode==='duel')a.hero.duel={enemy:a.boss};
    else if(mode==='slam')a.boss.state='slam';
    else if(mode==='pilot')a.hero.deadT=0;
    else a.boss[mode]=1;
    a.step(.5);
    assert.equal(a.hits.length,0);
    if(['dead','pilot'].includes(mode))assert.equal(a.s.eye,null);
    else assert.equal(a.s.eye.locked,false);
  }
});

test('the projected impact radius stays at the lock point and leaves with the fight',()=>{
  const a=duel(),scene=new Scene(),view=makeResonanceView(scene),camera=new PerspectiveCamera();
  const draw=reduced=>view.draw(a.s,a.hero,{},camera,a.world,1/60,reduced);
  a.step(3.1);draw(false);
  const ring=view.root.children.find(g=>g.children[0]?.geometry?.parameters.radius===RADIUS);
  assert.ok(ring.visible);
  assert.equal(ring.children[0].geometry.parameters.radius,RADIUS);
  const p=ring.position.clone();
  a.hero.pos.x+=4;a.step(.1);draw(true);
  assert.deepEqual(ring.position,p);
  assert.equal(ring.children[1].visible,false);
  a.step(.25);draw(true);
  assert.equal(ring.visible,false);
  a.s.triEye(.01,null,a.ctx);draw(false);
  assert.equal(ring.visible,false);
  view.dispose();assert.equal(scene.children.length,0);
});
