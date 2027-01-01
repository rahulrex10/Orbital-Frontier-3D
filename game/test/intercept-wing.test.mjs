import './nodeImageShim.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Crossing} from '../src/crossing.js';
import {interceptGuide} from '../src/interceptWing.js';
import {skyway} from '../src/skyway.js';

const fly=(route=4)=>new Crossing(route,{mode:'dogfight',campaign:true});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.s-b.s);
const point=e=>({x:e.x,y:e.y,s:e.s});

test('only standard Meridian and Prism dogfights deploy a wing',()=>{
  for(let route=0;route<18;route++){
    const standard=fly(route);
    assert.equal(!!standard.wing,[4,10].includes(route));
    assert.equal(new Crossing(route,{mode:'dogfight'}).wing,undefined);
  }
  for(const route of [4,10])for(const mode of ['transit','race','escort']){
    assert.equal(new Crossing(route,{mode,campaign:true}).wing,undefined);
  }
  const m=fly(),p=fly(10);
  assert.notDeepEqual(m.wells.map(point),p.wells.map(point));
  assert.notDeepEqual(m.mines.map(point),p.mines.map(point));
  assert.notDeepEqual(m.raiders.map(e=>e.s),p.raiders.map(e=>e.s));
  assert.equal(m.targetKills,7);
  assert.equal(p.targetKills,7);
  for(const sim of [m,p]){
    for(const e of sim.raiders)assert.ok(Math.abs(e.x)<sim.boundX&&Math.abs(e.y)<sim.boundY);
    for(const g of sim.gates)for(const w of sim.wells)assert.ok(gap(g,w)>w.r+3);
  }
});

for(const route of [4,10]){
  const city=route===4;
  test('route '+route+' freezes its firing position, warns before launch and misses a dodge',()=>{
    const s=fly(route),ship=s.raiders[0];
    while(!ship.windup&&s.t<.5)s.tick(0,0,false);
    assert.equal(ship.windup.vertical,city);
    assert.match(interceptGuide(s).text,city?/◀ ▶/:/▲ ▼/);
    const at=s.t;
    while(ship.volley===0&&s.t<2){
      assert.equal(ship.windup.x,0);
      assert.equal(ship.windup.y,0);
      assert.equal(s.bolts.length,0);
      s.tick(+city,+!city,false);
    }
    assert.ok(s.t-at>=.72&&s.t-at<.73);
    const b=s.bolts[0],travel=(b.s-s.s)/(s.speed-b.ds);
    assert.ok(Math.abs(b.x+b.dx*travel)<.1&&Math.abs(b.y+b.dy*travel)<.1);
    while(s.t<2)s.tick(0,0,false);
    assert.equal(s.hull,100);
    const waiting=fly(route);
    while(waiting.t<2)waiting.tick(0,0,false);
    assert.ok(waiting.hull<100);
  });

  test('route '+route+' heavy forks and alternating Ace salvos use the advertised dodge axis',()=>{
    for(const kind of ['heavy','ace']){
      const s=fly(route),e=s.raiders.find(r=>r.kind===kind);
      s.raiders=[e];s.wells=[];s.mines=[];e.s=90;
      const waves=kind==='ace'?2:1;
      for(let n=0;n<waves;n++){
        while(!e.windup&&s.t<6)s.tick(0,0,false);
        const vertical=kind==='ace'?n===0:city;
        assert.equal(e.windup.vertical,vertical);
        while(e.volley===n&&s.t<6)s.tick(0,0,false);
        const bolts=s.bolts.filter(b=>b.ds<0);
        assert.equal(bolts.length,kind==='ace'?3:2);
        assert.equal(bolts[0][vertical?'dx':'dy'],bolts[1][vertical?'dx':'dy']);
        assert.notEqual(bolts[0][vertical?'dy':'dx'],bolts[1][vertical?'dy':'dx']);
      }
    }
  });

  for(const fps of [30,60,120])test('route '+route+' steering, missiles, contact and Ace continuity at '+fps+' Hz',()=>{
    const s=fly(route),ace=s.raiders.at(-1);
    let armed=false,fired=false;
    const axis=(d,v)=>Math.max(-1,Math.min(1,.42*d-.075*v));
    for(let frame=0;frame<fps*50&&!s.done;frame++){
      const g=s.gates.find(o=>o.s>s.s)||s.gates.at(-1);
      const before=point(ace);
      s.advance(1/fps,axis(g.x-s.x,s.vx),axis(g.y-s.y,s.vy),true,false,frame%fps===0);
      assert.ok(gap(ace,before)<95/fps,'Ace must not teleport into its orbit');
      for(const e of s.lockedTargets)assert.ok(e.life>0||e.alive===true);
      armed||=s.raiders.some(r=>r.windup);
      fired||=s.events.includes('missile');
    }
    assert.ok(armed&&fired&&s.done&&s.won&&s.hull>0);
    assert.ok(s.kills>=7&&s.kills<=13);
    assert.equal(s.kills,s.raiders.filter(e=>e.life===0).length);
    assert.equal(ace.life,0);
    console.log(s.wing,fps,'Hz',s.kills,'ships',s.hull,'hull',s.captured,'rings');
  });
}

test('blind missiles cost nothing, while a genuine salvo debits once and cleans a destroyed lock',()=>{
  const s=fly(),e=s.raiders[0];
  s.raiders=[e];s.mines=[];e.x=20;e.y=0;e.s=32;
  assert.equal(s.fireSalvo(),false);
  assert.equal(s.cells,100);
  assert.equal(s.missileCd,0);
  e.x=e.baseX=e.baseY=0;
  assert.equal(s.fireSalvo(),true);
  assert.equal(s.fireSalvo(),false);
  assert.equal(s.cells,78);
  assert.equal(s.primaryLock,e);
  while(e.life>0&&s.t<1)s.tick(0,0,false);
  assert.equal(e.life,0);
  assert.equal(s.kills,1);
  assert.equal(s.primaryLock,null);
  assert.equal(s.lockedTargets.length,0);
});

test('unsteered fire fails both intercepts and a fresh retry restores all 13 ships',()=>{
  for(const route of [4,10]){
    const s=fly(route);
    while(!s.done&&s.t<48)s.advance(1/60,0,0,true,false);
    assert.ok(s.done&&!s.won&&s.kills<7);
    const again=fly(route);
    assert.equal(again.kills,0);
    assert.equal(again.hull,100);
    assert.equal(again.cells,100);
    assert.ok(again.raiders.every(e=>e.life===e.maxLife&&!e.windup&&!e.volley));
  }
});

test('original hulls load into separate formations and scene cleanup leaves source meshes reusable',async()=>{
  const assets={};
  for(const name of ['foundry','frontier-v2']){
    const bytes=await readFile(new URL('../../web/'+name+'.glb',import.meta.url));
    const root=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')).scene;
    for(const node of root.children)assets[node.name]=node;
  }
  const names=['Firewing','Nightjar','Dreadnought','Wisp','RiftShip','VXShip'];
  let freed=0;
  for(const name of names)assets[name].traverse(o=>o.geometry?.addEventListener('dispose',()=>freed++));
  for(const route of [4,10]){
    const c=skyway(assets,null,route,{campaign:true,mode:'dogfight'});
    try{
      let scene;
      c.sim.advance(.28,0,0,false,false);
      c.draw({render(s,cam){scene=s;cam.updateMatrixWorld();}},16/9);
      const expected=route===4?names.slice(0,3):names.slice(3);
      assert.deepEqual([...new Set(c.sim.raiders.map(e=>e.template))],expected);
      for(const e of c.sim.raiders){
        const ship=scene.getObjectByName('Wing / '+e.template+' / '+e.id);
        assert.ok(ship);
        const box=new T.Box3().setFromObject(ship);
        assert.ok(!box.isEmpty());
        assert.ok(box.getCenter(new T.Vector3()).distanceTo(ship.position)<1,'hit volume follows '+e.template);
      }
    }finally{c.dispose();}
  }
  assert.equal(freed,0);
});

const host=await readFile(new URL('../src/game.js',import.meta.url),'utf8');
const runFrame=Function('ctx','with(ctx){'+host.slice(host.indexOf('function fly(dt){'),host.indexOf('let world = null;'))+';fly(1/30);}');
function cockpit(route,steer){
  const sim=fly(route),noop=()=>{},els={},run={score:0,kills:0,slingshots:0};
  const input={poll:noop,pressed:new Set(),firing:true,heavyHeld:true,moveX:0,moveY:0};
  let exits=0,clears=0,handoffs=0,retries=0,guard=false;
  const ctx={
    course:{sim,draw:noop,projectLocks:()=>({locks:[],gate:null})},courseOpts:{mode:'dogfight'},
    flightInputGuard:null,groundHandoffGuard:false,training:false,state:'playing',input,run,
    save:{settings:{shake:false}},MISSIONS:{[route]:{district:1}},missionIdx:route,
    shakeMag:0,frameRealDt:1/30,renderer:{},camera:{aspect:1},interceptGuide,
    window:{innerWidth:480,innerHeight:270},show:noop,toast:noop,
    clamp:(v,l,h)=>Math.max(l,Math.min(h,v)),audio:{sfx:noop,setMood:noop,setEngine:noop},
    $:id=>els[id]??={style:{},dataset:{}},exitCourse(){exits++;ctx.course=null},
    clearDockInput(){clears++;input.firing=input.heavyHeld=false},
    completePhase(){handoffs++},launchCourse(free,opts,again,quarantine){retries++;guard=quarantine}
  };
  for(let n=0;n<1500&&ctx.course;n++){
    if(steer){
      const g=sim.gates.find(e=>e.s>sim.s)||sim.gates.at(-1);
      input.moveX=ctx.clamp(.42*(g.x-sim.x)-.075*sim.vx,-1,1);
      input.moveY=ctx.clamp(.42*(g.y-sim.y)-.075*sim.vy,-1,1);
    }
    runFrame(ctx);
  }
  return {sim,ctx,els,exits,clears,handoffs,retries,guard};
}

test('the flight host drops held weapons before handing off and awards earned score once',()=>{
  for(const route of [4,10]){
    const {sim,ctx,els,exits,clears,handoffs,retries}=cockpit(route,true);
    assert.ok(sim.won);
    assert.deepEqual([exits,handoffs,retries],[1,1,0]);
    assert.equal(ctx.run.score,sim.kills*95+sim.captured*120);
    assert.equal(ctx.run.kills,sim.kills);
    assert.equal(clears,1);
    assert.ok(!ctx.input.firing&&!ctx.input.heavyHeld&&ctx.groundHandoffGuard);
    assert.equal(els.routeCount.textContent,sim.kills+' KILLS · 100%');
  }
});

test('the flight host restarts a failed intercept with neutral controls and no reward',()=>{
  const {sim,ctx,exits,handoffs,retries,guard,clears}=cockpit(4,false);
  assert.ok(sim.done&&!sim.won);
  assert.deepEqual([exits,handoffs,retries],[1,0,1]);
  assert.equal(ctx.run.score+ctx.run.kills,0);
  assert.ok(guard&&clears===1);
});
