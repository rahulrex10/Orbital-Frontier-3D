import './nodeImageShim.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFile} from 'node:fs/promises';
import {PALETTES} from '../src/world.js';
import {MISSIONS} from '../src/story.js';
import {arrival,openingPatrol} from '../src/openingSectors.js';
import {chapterWorldReview} from '../src/chapterWorld.js';
import {Crossing} from '../src/crossing.js';
import {flightArchitecture} from '../src/flightArchitecture.js';

test('bare campaign geography and explicit opt-out are independent of story flags',()=>{
  for(let i=0;i<18;i++){
    assert.equal(chapterWorldReview('',i,true),true);
    assert.equal(chapterWorldReview('?chapterWorlds=0',i,true),false);
  }
  assert.equal(chapterWorldReview('?shatteredOrbitPreview=1',11,true),false);
  assert.equal(chapterWorldReview('?qaMissionSelect=1',11,true),false);
  for(const invalid of [-1,18,1.25])assert.equal(chapterWorldReview('',invalid,true),false);
  assert.equal(arrival({}),null);
  assert.equal(new Crossing(6,{mode:'race',campaign:true}).sector,undefined);
});

// Exercise the game's restart path, stubbing UI, effects and the next phase dispatch.
const source=await readFile(new URL('../src/game.js',import.meta.url),'utf8');
const restart=source.slice(source.indexOf('function restartPhase('),source.indexOf('// ---------------- mission flow'));
function retry(world,a,missionIdx,phaseIdx){
  const noop=()=>{};
  let phase=null, resets=0;
  const ctx={world,missionIdx,runToken:1,missionLab:null,enemies:[],pendingBooms:[],lockedTarget:null,
    resetCombat:noop,clearHitArcs:noop,clearRadio:noop,hideChoiceUI:noop,clearPickups:noop,
    effects:{clearBolts:noop,clearTrail:noop},hero:{pos:new T.Vector3(0,10,0),vel:new T.Vector3(),stats:{}},
    run:{phaseIdx,phaseStartPos:new T.Vector3(a.x,a.y,a.z),phaseStartYaw:a.yaw,qaGroup:0},
    camYaw:0,camPitch:0,boom:{reset(){resets++;}},m09QuietTrial:null,show:noop,$:noop,
    startPhase(idx,group){phase=[idx,group];}};
  Function('ctx','with(ctx){'+restart+';restartPhase(true);}')(ctx);
  assert.deepEqual(phase,[phaseIdx,0]);
  assert.deepEqual(ctx.hero.pos.toArray(),[a.x,a.y,a.z]);
  assert.equal(ctx.hero.yaw,a.yaw);
  assert.equal(ctx.camYaw,a.yaw);
  assert.equal(resets,1);
}

const starts=new Set();
for (const i of [0,1,2,3,4,5,6,8,10,11,12,13,16]){
  const m=MISSIONS[i], id='M'+String(i+1).padStart(2,'0');
  test(id+' native start and first encounter',async()=>{
    const mod=await import(i===11?'../src/chapterWorld.js':'../src/'+id.toLowerCase()+'ChapterWorld.js');
    const make=Object.keys(mod).find(k=>k.startsWith('create'+id));
    const load=i===11?'loadChapterWorldAssets':Object.keys(mod).find(k=>k.startsWith('load'+id));
    const asset=await mod[load]({loader:new GLTFLoader(),fetchAsset:n=>readFile(new URL('../../web/'+n,import.meta.url)),signal:new AbortController().signal});
    const world=mod[make](new T.Scene(),asset,PALETTES[m.district%3]);
    try {
      const a=world.approach=arrival(world);
      assert.ok(a);
      assert.ok(!starts.has(a.start.join()));
      starts.add(a.start.join());
      assert.deepEqual(arrival(world),a);
      const goals=[...m.gravPads,...(m.choice?[m.choice.zoneA,m.choice.zoneB]:[])];
      for(const [x,z] of goals){
        assert.ok(Math.hypot(a.x-x,a.z-z)>4);
        assert.ok(world.nav.findPath(a.x,a.z,x,z,.65),'route to '+[x,z]);
      }
      if(i===13)assert.equal(a.y,4.17);
      const wave=m.phases.find(p=>p.groups)??m.phases[0];
      retry(world,a,i,m.phases.indexOf(wave));
      const defaults=!wave.groups?[]:wave.openingGuard?[wave.openingGuard]:world.spawnPoints(wave.groups[0][1],18,46,[[a.x,a.z]]);
      const patrol=openingPatrol(world,m,a,defaults);
      console.log(id,a.name,a.start,patrol);
      if(!a.front.length)assert.equal(patrol,defaults);
      else assert.notEqual(patrol,defaults);
      assert.deepEqual(openingPatrol(world,m,a,defaults),patrol);
      for(const [x,z] of patrol)assert.ok(world.nav.findPath(a.x,a.z,x,z,.65));
      const ph=m.phases.find(p=>p.type==='crossing');
      if(!ph)return;
      const sim=new Crossing(i,{...ph,campaign:true});
      const parts=flightArchitecture(sim,asset.nodes);
      console.log(id,parts.length,'landmarks');
      assert.ok(parts.length>=30);
      assert.deepEqual(flightArchitecture(sim,null),[]);
      for(const part of parts){
        const box=new T.Box3().setFromObject(part);
        assert.ok(box.min.x>sim.boundX||box.max.x<-sim.boundX||
          box.min.y>sim.boundY||box.max.y<-sim.boundY,part.name);
      }
    } finally {world.dispose();asset.dispose();}
  });
  const ph=m.phases.find(p=>p.type==='crossing');
  if(!ph)continue;
  for(const fps of [30,60])test(id+' steering and firing at '+fps+' Hz',()=>{
    const sim=new Crossing(i,{...ph,campaign:true,escortRelay:true});
    const training=new Crossing(i,ph);
    assert.ok(sim.sector);
    assert.equal(training.sector,undefined);
    assert.notDeepEqual(sim.gates,training.gates);
    assert.deepEqual(sim.gates.map(g=>g.s),training.gates.map(g=>g.s));
    if(i===8){
      assert.equal(sim.raiders.length+sim.mines.length,0);
      assert.ok(training.raiders.length&&training.mines.length);
      const missed=new Crossing(i,{...ph,campaign:true});
      while(!missed.done&&missed.t<40)missed.advance(1/fps,1,1,false,false,false);
      assert.ok(missed.done&&!missed.won);
    }
    const axis=(delta,v)=>Math.max(-1,Math.min(1,.42*delta-.075*v));
    for(let frame=0;frame<fps*70&&!sim.done;frame++){
      const gate=sim.gates.find(g=>g.s>sim.s)??sim.gates.at(-1);
      sim.advance(1/fps,axis(gate.x-sim.x,sim.vx),axis(gate.y-sim.y,sim.vy),i!==8,false,i!==8&&frame%fps===0);
    }
    console.log(sim.sector.name,fps,'rings',sim.captured,'kills',sim.kills,'hull',sim.hull);
    assert.ok(sim.won);
    if(i===2)assert.equal(sim.escortRelay?.status,'secured');
  });
}

test('only the campaign lunar passage suppresses held weapons, while boost remains usable',()=>{
  const ph=MISSIONS[8].phases.find(p=>p.type==='crossing');
  const lunar=new Crossing(8,{...ph,campaign:true});
  const training=new Crossing(8,ph);
  const transit=new Crossing(0,{...ph,campaign:true});
  for(const sim of [lunar,training,transit]){
    sim.advance(1/30,0,0,true,true,true);
    assert.ok(sim.boost>0 && sim.s>0);
    if(sim===lunar){
      assert.equal(sim.bolts.length,0);
      assert.ok(sim.missileCd<=0 && sim.fire<=0);
      assert.ok(!sim.events.includes("missile"));
    }else assert.ok(sim.bolts.length>0);
  }
});
