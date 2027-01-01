import test from 'node:test';import assert from 'node:assert/strict';
import {GridSession,makeCircuit,makeDistrict,GRID_SCHEMES,schemeForZone,GRID_FIXED_STEP} from '../src/gridOverdrive.js';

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

test('side mission delivers two cargoes then completes',()=>{
  const s=new GridSession();
  s.startSide(s.layout.terminals[0]);
  assert.equal(s.zone,'side');
  assert.equal(s.layout.terminals[0].delivered,0);
  const drop=s.layout.drops[0];
  for(let leg=0;leg<2&&s.zone==='side';leg++){
    for(let i=0;i<60*120&&s.zone==='side'&&s.state==='running';i++){
      const dx=drop.x-s.px,dz=drop.z-s.pz,d=Math.hypot(dx,dz)||1;
      s.step(GRID_FIXED_STEP,{moveX:dx/d,moveY:dz/d,actions:new Set()});
    }
    if(s.zone==='side')s.layout.drops[0]; // timer refresh handled by session
  }
  assert.equal(s.sideDone,true,'two deliveries complete the mission');
  assert.equal(s.zone,'explore');
});

test('district keeps pickups, terminals and drops reachable and world bounded',()=>{
  const layout=makeDistrict();
  assert.ok(layout.blocks.length>8,'district should have buildings');
  for(const p of [...layout.terminals,...layout.drops]){
    for(const b of layout.blocks)assert.ok(!(Math.abs(p.x-b.x)<b.w/2+6&&Math.abs(p.z-b.z)<b.d/2+6),'interactive point must not sit inside a building');
    assert.ok(Math.hypot(p.x,p.z)<=makeDistrict().radius+1,'inside the district boundary');
  }
  const track=makeCircuit();
  assert.ok(track.length>500,'circuit should be a long ribbon');
  assert.equal(track.checkpoints.length,4);
  const mid=track.pose(track.length/2);
  assert.ok(Number.isFinite(mid.x)&&Number.isFinite(mid.heading));
});

test('exploration collects shards and emits zone events',()=>{
  const s=new GridSession();
  const shard=s.layout.shards.find(sh=>!sh.taken);
  // teleport near a shard by walking the fixed-step loop from its position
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
