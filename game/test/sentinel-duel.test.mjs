import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3,MathUtils} from 'three';
import {readFileSync} from 'node:fs';
import {sentinelDuel} from '../src/sentinelDuel.js';
import {sentinelSignal} from '../src/sentinelSignal.js';
import {Resonance} from '../src/resonance.js';
import {cover} from '../src/combat.js';

const relay='RELAY WARDEN',gate='GATE SENTINEL',choir='CHOIR WARDEN';
const V=(...args)=>new Vector3(...args);
function arena(name,distance=12,hz=60){
  const d=sentinelDuel(name),events=[],hits=[];
  const b={sentinelDuel:d,pos:V(),vel:V(),yaw:0,attackCd:0,centerY:2.31,
    height:4.2,radius:1.7,state:'chase',dmgMul:1,dead:false};
  const h={pos:V(0,0,distance),vel:V(),yaw:Math.PI,deadT:-1,dashT:0,iframesT:0,resonance:new Resonance()};
  const world={boxes:[],circles:[],groundHeight:()=>0,resolveXZ(){}};
  const fx={
    warn(){events.push('warn')},rush(){events.push('rush')},
    impact(p){events.push(p.toArray())},
    hit(n,actor){
      assert.equal(actor,b);
      if(h.iframesT>0)return;
      const result=h.resonance.block(actor.pos,h,n)||'hurt';
      hits.push([n,result]);return result;
    }
  };
  const dt=1/hz;
  function tick(){
    d.step(b,h,world,dt,false,fx);
    if(b.state==='charging')d.rush(b,h,world,dt,fx);
  }
  function until(predicate){
    for(let i=0;i<5*hz&&!predicate();i++)tick();
    assert.ok(predicate(),name+' '+JSON.stringify(events));
  }
  return {b,d,h,world,fx,hits,events,tick,until,finish:()=>until(()=>b.state==='stunned')};
}

test('only the named encounters get a fresh pattern and grace never arms it',()=>{
  for(const name of ['S-9 VAYAN','WARDEN PRIME','CHOIR CORE','constructor',null])assert.equal(sentinelDuel(name),null);
  for(const name of [relay,gate,choir]){
    const {d,b,h,world,fx}=arena(name,4.1);
    d.step(b,h,world,.05,true,fx);assert.equal(d.move,null);
    d.step(b,h,world,.05,false,fx);assert.equal(d.move.move,'slam');
    assert.equal(sentinelDuel(name).move,null);
  }
});

for(const hz of [30,60,120]){
  test('three distinct patterns and one recovery at '+hz+' Hz',()=>{
    for(const [name,expected] of [[relay,[19]],[gate,[20]],[choir,[10,10,10]]]){
      const a=arena(name,12,hz);a.finish();
      assert.deepEqual(a.hits.map(([n])=>n),expected);
      assert.equal(a.events.filter(e=>e==='warn').length,expected.length);
      assert.equal(a.d.move,null);
      a.until(()=>a.b.state==='chase');assert.ok(a.b.attackCd>0);
      assert.equal(a.d.label,name);
    }
  });

  test('fixed marks can be dodged and later Choir notes sample fresh positions at '+hz+' Hz',()=>{
    const a=arena(choir,12,hz);a.tick();a.h.pos.x=5;
    assert.equal(a.d.mark.x,0);a.until(()=>a.d.wave===2);
    assert.equal(a.d.mark.x,5);a.h.pos.x=-4;a.until(()=>a.d.wave===3);
    assert.equal(a.d.mark.x,-4);a.h.pos.x=0;a.finish();
    assert.deepEqual(a.hits,[]);
    const g=arena(gate,14,hz);g.tick();g.h.pos.x=6;g.finish();
    assert.equal(g.b.pos.x,0);assert.ok(Math.abs(g.b.pos.z-16)<.001);assert.deepEqual(g.hits,[]);
  });
}

test('cover blocks initiation and late damage, a closed lane ends a rush',()=>{
  const a=arena(relay);
  const wall={minX:-5,maxX:5,minZ:5,maxZ:6,topY:8};
  a.world.boxes.push(wall);a.tick();assert.equal(a.d.move,null);
  a.world.boxes.length=0;a.tick();a.world.boxes.push(wall);a.finish();
  assert.deepEqual(a.hits,[]);
  const g=arena(gate);
  g.world.resolveXZ=p=>{p.z=Math.min(5,p.z)};
  g.finish();assert.ok(g.b.pos.z<=5);assert.deepEqual(g.hits,[]);
});

test('front block prevents slam launch, parry interrupts further echoes and opens the core longer',()=>{
  const a=arena(relay,3);a.h.resonance.guarding=true;a.h.resonance.held=.3;
  a.finish();assert.deepEqual(a.hits,[[24,'block']]);assert.equal(a.h.vel.length(),0);
  const p=arena(choir);p.h.resonance.guarding=true;p.h.resonance.held=.1;
  p.finish();assert.deepEqual(p.hits,[[10,'parry']]);assert.ok(p.b.stateT>a.b.stateT);
  const back=arena(relay,3);back.h.yaw=0;back.h.resonance.guarding=true;
  back.finish();assert.equal(back.h.vel.y,7);
  for(const key of ['dashT','iframesT']){
    const safe=arena(gate,3);safe.h[key]=1;safe.finish();assert.equal(safe.h.vel.length(),0);
  }
});

test('reduced motion retains static boundaries and a removed fight disposes each cue once',()=>{
  for(const name of [relay,gate,choir]){
    const a=arena(name),scene=new Scene(),signal=sentinelSignal(scene);
    const root=scene.children[0];let freed=0;
    for(const obj of root.children)for(const resource of [obj.geometry,obj.material])resource.addEventListener('dispose',()=>freed++);
    a.tick();signal.draw(a.b,false);assert.ok(root.visible);
    const n=root.children.filter(x=>x.visible).length;
    signal.draw(a.b,true);assert.equal(root.children.filter(x=>x.visible).length,n-1);
    a.finish();signal.draw(a.b,false);assert.equal(root.visible,false);
    signal.dispose();signal.dispose();assert.equal(freed,root.children.length*2);
    assert.equal(scene.children.length,0);
  }
});

// Exercise the real enemy update, including contact handling after movement.
const src=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const body=src.slice(src.indexOf('function updateEnemy('),src.indexOf('// ---------------- lock-on & auto-detect'));
test('host applies exactly one shield hit during a Gate rush and clears the HUD warning',()=>{
  const a=arena(gate),e=a.b,caption={classList:{toggle(){}}};
  Object.assign(e,{mats:[],kind:'brute',touchCd:0,strafeT:10,fireCd:0,hurtT:0,flashT:0,animState:{},
    signal:{draw(){}},model:{group:{position:V(),rotation:{}},parts:{}}});
  const ctx={run:{spawnGraceT:0},runToken:1,world:a.world,hero:a.h,enemies:[e],sentinelFx:a.fx,
    enemyCenter:b=>b.pos.clone().setY(b.centerY),cover,V,react(){},motionReduced:()=>false,
    damp:MathUtils.damp,clamp:MathUtils.clamp,$:()=>caption,faceToward(){},
    damageHero(){assert.fail('duplicate generic rush contact')}};
  const tick=Function(...Object.keys(ctx),body+';return updateEnemy')(...Object.values(ctx));
  a.h.resonance.guarding=true;a.h.resonance.held=.3;
  for(let i=0;i<150&&e.state!=='stunned';i++)tick(e,1/60);
  assert.deepEqual(a.hits,[[20,'block']]);assert.equal(caption.textContent,'CORE OPEN');
});
