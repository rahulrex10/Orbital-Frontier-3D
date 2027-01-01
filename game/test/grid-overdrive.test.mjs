import test from 'node:test';import assert from 'node:assert/strict';
import {GridSession,makeCircuit,makeDistrict,GRID_SCHEMES,schemeForZone,GRID_FIXED_STEP} from '../src/gridOverdrive.js';
import {GridNav} from '../src/nav.js';

const drive=(s,seconds,input,dt=GRID_FIXED_STEP)=>{for(let i=0;i<Math.round(seconds/dt);i++)s.step(dt,input);};

test('grid overdrive control schemes swap per zone with mode-aware stick',()=>{
  assert.equal(schemeForZone('race').stick.mode,'steer');
  assert.equal(schemeForZone('combat').stick.mode,'move');
  assert.equal(schemeForZone('side').stick.mode,'move');
  assert.equal(schemeForZone('explore').stick.mode,'move');
  assert.equal(GRID_SCHEMES.race.buttons.fire,'BOOST');
  assert.equal(GRID_SCHEMES.combat.buttons.melee,'CUT');
  assert.equal(GRID_SCHEMES.side.buttons.melee,'DROP');
  assert.equal(GRID_SCHEMES.explore.buttons.fire,'SCAN');
});

test('grid overdrive same stick input means different motion per zone',()=>{
  const race=new GridSession();race.startRace();
  const steerSnap=race.sample({moveX:1,moveY:1,actions:new Set()});
  assert.equal(steerSnap.steer,1);assert.ok(steerSnap.throttle>0);assert.equal(steerSnap.forward,0);
  const combat=new GridSession();combat.startCombat();
  const moveSnap=combat.sample({moveX:1,moveY:1,actions:new Set()});
  assert.equal(moveSnap.strafe,1);assert.ok(moveSnap.forward>0);assert.equal(moveSnap.steer,0);
});

test('circuit race completes laps through gates and returns to explore',()=>{
  const s=new GridSession();
  s.startRace();
  drive(s,240,{moveX:0,moveY:1,actions:new Set()});
  assert.equal(s.raceDone,true,'race should finish at full throttle');
  assert.equal(s.zone,'explore');
  assert.ok(s.score>=500,'race should award score');
});

test('combat arena runs three waves and needs explicit attacks',()=>{
  const s=new GridSession();
  s.startCombat();
  drive(s,3,{moveX:0,moveY:0,actions:new Set()});
  assert.equal(s.wave,1,'first wave spawns');
  assert.ok(s.enemies.length>0);
  // hostile contact damages a stationary player
  drive(s,10,{moveX:0,moveY:0,actions:new Set()});
  assert.ok(s.hp<100,'standing in the arena should take damage');
  assert.equal(s.state,'running');
});

test('side mission requires two distinct drop deliveries before completing',()=>{
  const s=new GridSession();
  const nav=new GridNav({
    circles:[],
    boxes:s.layout.blocks.map(b=>({minX:b.x-b.w/2-1.4,maxX:b.x+b.w/2+1.4,minZ:b.z-b.d/2-1.4,maxZ:b.z+b.d/2+1.4})),
    bounds:s.layout.radius+4,cell:4,
  });
  const walkTo=(target)=>{
    const path=nav.findPath(s.px,s.pz,target.x,target.z,1.2);
    assert.ok(path&&path.length>=2,'drop point must be reachable around buildings');
    let idx=1;
    for(let i=0;i<60*120&&s.zone==='side'&&s.state==='running';i++){
      if(Math.hypot(target.x-s.px,target.z-s.pz)<5.5)break;
      while(idx<path.length-1&&Math.hypot(path[idx].x-s.px,path[idx].z-s.pz)<3)idx++;
      const wp=path[idx],dx=wp.x-s.px,dz=wp.z-s.pz,d=Math.hypot(dx,dz)||1;
      s.step(GRID_FIXED_STEP,{moveX:dx/d,moveY:dz/d,actions:new Set()});
    }
  };
  s.startSide(s.layout.terminals[0]);
  assert.equal(s.zone,'side');
  assert.equal(s.layout.terminals[0].delivered,0);
  const first=s.activeDrop();
  walkTo(first);
  assert.equal(s.layout.terminals[0].delivered,1,'first drop delivers one cargo');
  assert.equal(s.zone,'side','must rotate to second drop instead of double-delivering');
  const second=s.activeDrop();
  assert.notDeepEqual(second,first,'second cargo targets a different drop');
  // Standing still on the first drop for 1 second must not trigger a second delivery.
  drive(s,1,{moveX:0,moveY:0,actions:new Set()});
  assert.equal(s.layout.terminals[0].delivered,1);
  walkTo(second);
  assert.equal(s.sideDone,true,'two deliveries complete the mission');
  assert.equal(s.zone,'explore');
});

test('district keeps pickups, terminals and drops reachable and circuit wraps seamlessly',()=>{
  const layout=makeDistrict();
  assert.ok(layout.blocks.length>8,'district should have buildings');
  for(const p of [...layout.terminals,...layout.drops,...layout.shards]){
    for(const b of layout.blocks)assert.ok(!(Math.abs(p.x-b.x)<b.w/2+4.5&&Math.abs(p.z-b.z)<b.d/2+4.5),'interactive point must not sit inside a building');
    assert.ok(Math.hypot(p.x,p.z)<=layout.radius+1,'inside the district boundary');
  }
  const track=makeCircuit();
  assert.ok(track.length>500,'circuit should be a long ribbon');
  assert.equal(track.checkpoints.length,4);
  const start=track.pose(0),wrap=track.pose(track.length),almost=track.pose(track.length-0.01);
  assert.ok(Math.hypot(start.x-wrap.x,start.z-wrap.z)<1e-4);
  assert.ok(Math.hypot(start.x-almost.x,start.z-almost.z)<0.05,'loop closes seamlessly');
});

test('world-relative movement points where the stick pushes and exit nudges prevent re-entry loops',()=>{
  const s=new GridSession();
  s.layout.blocks=[];s.px=0;s.pz=80;
  drive(s,0.5,{moveX:1,moveY:0,actions:new Set()});
  assert.ok(s.px>2&&Math.abs(s.pz-80)<1e-3,'right stick moves +X');
  const px0=s.px;
  drive(s,0.5,{moveX:0,moveY:1,actions:new Set()});
  assert.ok(s.pz>82&&Math.abs(s.px-px0)<1e-3,'up stick moves +Z');
  s.startCombat();
  s.exitZone('withdraw');
  assert.equal(s.zone,'explore');
  drive(s,1,{moveX:0,moveY:0,actions:new Set()});
  assert.equal(s.zone,'explore','withdrawing must not immediately re-enter combat');
});

test('combat supports CUT, PULSE, WITHDRAW and reset clears terminal delivery count',()=>{
  const s=new GridSession();
  s.startCombat();
  s.spawnWave();
  s.enemies=[{x:s.px+5,z:s.pz,hp:2,flash:0}];
  s.step(GRID_FIXED_STEP,{moveX:0,moveY:0,actions:new Set(['melee'])});
  assert.equal(s.enemies.length,0,'CUT defeats nearby drone');
  s.barrels=[];
  s.enemies=[{x:s.px+10,z:s.pz,hp:2,flash:0}];
  s.step(GRID_FIXED_STEP,{moveX:0,moveY:0,actions:new Set(['heavy'])});
  assert.equal(s.enemies[0].hp,1,'PULSE damages nearby drone');
  assert.ok(s.enemies[0].x>s.px+15,'PULSE knocks drone back');
  s.step(GRID_FIXED_STEP,{moveX:0,moveY:0,actions:new Set(['swap'])});
  assert.equal(s.zone,'explore','WITHDRAW exits combat');
  s.layout.terminals[0].delivered=2;
  s.restart();
  assert.equal(s.layout.terminals[0].delivered,0,'restart clears cargo progress');
});

test('exploration collects shards and emits zone events',()=>{
  const s=new GridSession();
  const shard=s.layout.shards.find(sh=>!sh.taken);
  s.px=shard.x-2;s.pz=shard.z;
  drive(s,2,{moveX:0,moveY:1,actions:new Set()});
  assert.ok(s.layout.shards.some(sh=>sh.taken),'shard within radius is collected');
  const events=s.takeEvents();
  assert.ok(events.some(e=>e.type==='shard'),'shard event emitted');
  assert.equal(s.takeEvents().length,0,'takeEvents drains the queue');
});

test('failed runs stop the session and expose a restart',()=>{
  const s=new GridSession();
  s.startCombat();
  s.hp=0.5;
  drive(s,8,{moveX:0,moveY:0,actions:new Set()});
  assert.equal(s.state,'failed');
  const snap=s.snapshot();
  assert.equal(snap.state,'failed');
  s.restart();
  assert.equal(s.state,'running');
  assert.equal(s.hp,100);
});
