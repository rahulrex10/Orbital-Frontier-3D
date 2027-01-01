// Grid Overdrive: opt-in open-world district with a neon circuit race, a combat
// arena and side missions in one shared world. The control scheme, joystick
// behaviour, touch labels and HUD swap automatically with the active zone.
// Pure logic and view builder are separate; game.js only starts/clears/ticks.
import * as T from 'three';

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const clean=(x,l,h)=>(typeof x==='number'&&Number.isFinite(x))?clamp(x,l,h):0;
const dist2=(ax,az,bx,bz)=>{const dx=ax-bx,dz=az-bz;return dx*dx+dz*dz;};
export function mulberry32(seed){let a=seed>>>0;return()=>{a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}

// --- Mode-aware control schemes -------------------------------------------------
// stick.mode 'move' = analog walk (strafe/forward), 'steer' = x steers, y throttles.
export const GRID_SCHEMES=Object.freeze({
 explore:Object.freeze({zone:'explore',label:'FREE ROAM',hint:'Explore the district · scan data shards · USE at terminals',
  stick:Object.freeze({mode:'move',label:'MOVE',hint:'walk / strafe'}),
  buttons:Object.freeze({fire:'SCAN',aim:'AIM',jump:'JET',dash:'BOOST',lock:'TARGETS',melee:'USE',heavy:'HORN',swap:'SWAP'}),
  hud:Object.freeze(['objective','shards','zoneHint']),accent:0x00e5ff,speed:10,faceStick:true}),
 race:Object.freeze({zone:'race',label:'CIRCUIT RACE',hint:'Stick steers · push up to throttle · pass every gate for the lap',
  stick:Object.freeze({mode:'steer',label:'STEER',hint:'x steer · y throttle'}),
  buttons:Object.freeze({fire:'BOOST',aim:'BRAKE',jump:'AIR',dash:'DRIFT',lock:'CAMERA',melee:'RESET',heavy:'LOOK BACK',swap:'QUIT RACE'}),
  hud:Object.freeze(['lap','checkpoint','time','speed']),accent:0x00e5ff,speed:34,faceTrack:true}),
 combat:Object.freeze({zone:'combat',label:'COMBAT ARENA',hint:'Strafe and shoot · CUT closes in · PULSE breaks shields',
  stick:Object.freeze({mode:'move',label:'STRAFE',hint:'move while aiming'}),
  buttons:Object.freeze({fire:'FIRE',aim:'AIM',jump:'JET',dash:'DASH',lock:'LOCK',melee:'CUT',heavy:'PULSE',swap:'WITHDRAW'}),
  hud:Object.freeze(['wave','health','score']),accent:0xff4d6d,speed:12,faceLock:true}),
 side:Object.freeze({zone:'side',label:'SIDE MISSION',hint:'Carry the cargo to the marked drop before the timer ends',
  stick:Object.freeze({mode:'move',label:'CARRY',hint:'walk with cargo'}),
  buttons:Object.freeze({fire:'SCAN',aim:'AIM',jump:'JET',dash:'SPRINT',lock:'ROUTE',melee:'DROP',heavy:'HORN',swap:'ABANDON'}),
  hud:Object.freeze(['timer','cargo','dropoff']),accent:0xffd166,speed:13,faceStick:true}),
});
export function schemeForZone(zone){return GRID_SCHEMES[zone]||GRID_SCHEMES.explore;}
export const GRID_ZONES=Object.freeze(['explore','race','combat','side']);

// --- Deterministic neon circuit -------------------------------------------------
export function makeCircuit(opts={}){
 const R0=opts.radius??120,wobbleA=opts.wobbleA??0.16,wobbleB=opts.wobbleB??0.07,samples=opts.samples??240;
 const pts=[],segs=[];let length=0;
 for(let i=0;i<samples;i++){
  const t=i/samples*Math.PI*2;
  const r=R0*(1+wobbleA*Math.sin(3*t+0.7)+wobbleB*Math.sin(7*t));
  pts.push({x:Math.cos(t)*r,z:Math.sin(t)*r});
  if(i>0){const a=pts[i-1],b=pts[i];length+=Math.hypot(b.x-a.x,b.z-a.z);segs.push(length);}
 }
 // Close the last segment back to pts[0] so wrap-around has no teleport jump.
 if(samples>1){const a=pts[samples-1],b=pts[0];length+=Math.hypot(b.x-a.x,b.z-a.z);segs.push(length);}
 const pose=(s,lateral=0)=>{
  const ss=((s%length)+length)%length;let i=segs.findIndex((v)=>ss<=v);if(i<0)i=segs.length-1;
  const a=pts[i],b=pts[(i+1)%samples],prev=segs[i-1]??0,seg=segs[i]-prev,u=seg>0?(ss-prev)/seg:0;
  const heading=Math.atan2(b.x-a.x,b.z-a.z);
  return {x:a.x+(b.x-a.x)*u+Math.cos(heading)*lateral,z:a.z+(b.z-a.z)*u-Math.sin(heading)*lateral,heading,y:0.3};
 };
 const checkpoints=[0.25,0.5,0.75,1].map((f,i)=>({id:'G'+(i+1),s:f*length,lateral:0}));
 return {points:pts,length,pose,checkpoints,width:12};
}

// --- Deterministic district layout ----------------------------------------------
export const GRID_DISTRICT_RADIUS=190;
export function makeDistrict(seed=20270101){
 const rnd=mulberry32(seed),blocks=[],shards=[],terminals=[],drops=[];
 const grid=6,cell=52;
 for(let gx=0;gx<grid;gx++)for(let gz=0;gz<grid;gz++){
  const x=(gx-(grid-1)/2)*cell,z=(gz-(grid-1)/2)*cell;
  if(Math.hypot(x,z)>GRID_DISTRICT_RADIUS-30)continue;
  if(dist2(x,z,0,0)<70*70&&rnd()<0.55)continue; // keep the arena approaches open
  blocks.push({x,z,w:14+rnd()*16,d:14+rnd()*16,h:8+rnd()*30,accent:rnd()<0.5?0x00e5ff:(rnd()<0.5?0xff4d6d:0xffd166)});
 }
 const ring=GRID_DISTRICT_RADIUS*0.62;
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2;shards.push({x:Math.cos(a)*ring*(0.6+((i%3)+1)/4.2),z:Math.sin(a)*ring*(0.6+((i%4)+1)/5.1)});}
 for(let i=0;i<3;i++){const a=(i/3)*Math.PI*2+0.5;terminals.push({x:Math.cos(a)*(GRID_DISTRICT_RADIUS*0.45),z:Math.sin(a)*(GRID_DISTRICT_RADIUS*0.45),kind:['cargo','scan','relay'][i]});}
 for(let i=0;i<3;i++){const a=(i/3)*Math.PI*2+2.2;drops.push({x:Math.cos(a)*(GRID_DISTRICT_RADIUS*0.78),z:Math.sin(a)*(GRID_DISTRICT_RADIUS*0.78)});}
 // Nudge interactive points and shards out of building footprints and clamp inside radius.
 const clearOf=(p,pad=8)=>{
  for(let step=0;step<80;step++){
   const hit=blocks.some((b)=>Math.abs(p.x-b.x)<b.w/2+pad&&Math.abs(p.z-b.z)<b.d/2+pad);
   if(!hit)break;
   const d=Math.hypot(p.x,p.z)||1;p.x+=p.x/d*4;p.z+=p.z/d*4;
  }
  const r=Math.hypot(p.x,p.z);if(r>GRID_DISTRICT_RADIUS-8){const k=(GRID_DISTRICT_RADIUS-8)/r;p.x*=k;p.z*=k;}
 };
 terminals.forEach((t)=>{t.delivered=0;clearOf(t);});
 drops.forEach((d)=>clearOf(d));
 shards.forEach((sh)=>clearOf(sh,5));
 return {blocks,shards,terminals,drops,arena:{x:0,z:0,r:26},raceEntry:{x:GRID_DISTRICT_RADIUS*0.5,z:-GRID_DISTRICT_RADIUS*0.5},radius:GRID_DISTRICT_RADIUS};
}

// --- Session (pure state machine, fixed-step) -----------------------------------
export const GRID_FIXED_STEP=1/120;
const SHARD_RADIUS=4.5,INTERACT_RADIUS=6,ARENA_ENTER_RADIUS=22,RACE_ENTER_RADIUS=14;
export class GridSession{
 constructor(opts={}){
  this.layout=opts.layout??makeDistrict(opts.seed);
  this.track=opts.track??makeCircuit();
  this.laps=opts.laps??2;this.reducedMotion=!!opts.reducedMotion;
  this.reset();
 }
 reset(){
  this.zone='explore';this.px=this.layout.raceEntry.x;this.pz=this.layout.raceEntry.z+18;this.heading=0;
  this.speed=0;this.s=0;this.lateral=0;this.lap=1;this.nextGate=0;this.raceTime=0;
  this.hp=100;this.wave=0;this.enemies=[];this.waveTimer=0;this.fireCooldown=0;this.cutCooldown=0;this.pulseCooldown=0;this.invuln=0;
  this.shardsLeft=this.layout.shards.length;this.sideActive=false;this.cargo=null;this.sideTimer=0;this.dropTargetIdx=0;
  this.score=0;this.time=0;this.state='running';this.prompt='';this.acc=0;this.events=[];
  this.zoneCooldown=0;
  this.input={steer:0,throttle:0,forward:0,strafe:0,fire:false,use:false,heavy:false,boost:false,drift:false,drop:false};
  this.layout.shards.forEach((sh)=>{sh.taken=false;});
  this.layout.terminals.forEach((t)=>{t.delivered=0;});
  this.faceDir=0;this._useLatch=false;this._dropLatch=false;this.raceDone=false;this.sideDone=false;
  // keep the circuit clear of buildings (and their collision) end to end
  this.layout.blocks=this.layout.blocks.filter((b)=>!this.track.points.some((p)=>dist2(p.x,p.z,b.x,b.z)<(this.track.width/2+12)**2));
 }
 event(type,data={}){this.events.push({type,time:this.time,zone:this.zone,...data});if(this.events.length>160)this.events.shift();}
 takeEvents(){const e=this.events.slice();this.events.length=0;return e;}
 clearInput(){this.input={steer:0,throttle:0,forward:0,strafe:0,fire:false,use:false,heavy:false,boost:false,drift:false,drop:false};}
 // Map raw controls through the active scheme so the same stick and buttons
 // mean different things per zone (the mode-aware joystick contract).
 sample(raw={}){
  const scheme=schemeForZone(this.zone),st=scheme.stick.mode;
  const moveX=clean(raw.moveX,-1,1),moveY=clean(raw.moveY,-1,1);
  const b=raw.actions instanceof Set?raw.actions:new Set();
  const i={fire:b.has('fire'),use:b.has('melee'),heavy:b.has('heavy'),boost:b.has('dash')||b.has('jump'),drift:b.has('dash'),drop:b.has('swap'),lock:b.has('lock')};
  if(st==='steer'){i.steer=moveX;i.throttle=Math.max(0,moveY);i.forward=0;i.strafe=0;}
  else{i.forward=moveY;i.strafe=moveX;i.steer=0;i.throttle=0;}
  if(this.state!=='running')return {...i,steer:0,throttle:0,forward:0,strafe:0,fire:false,use:false,heavy:false,boost:false,drift:false,drop:false};
  return i;
 }
 activeDrop(){
  const drops=this.layout.drops;
  return drops[(this.dropTargetIdx||0)%drops.length];
 }
 enterZone(zone,reason){
  if(this.zone===zone||!GRID_SCHEMES[zone])return;
  const from=this.zone;this.zone=zone;
  this.sideActive=(zone==='side');
  if(zone==='race'){this.s=0;this.lateral=0;this.lap=1;this.nextGate=0;this.raceTime=0;this.speed=0;}
  if(zone==='combat'){const a=this.layout.arena;this.px=a.x;this.pz=a.z;this.wave=0;this.waveTimer=0.8;this.enemies=[];}
  if(from==='race'&&zone!=='race')this.speed=0;
  this.clearInput();this.event('zone',{from,to:zone,reason});
 }
 startRace(){if(this.zone!=='race')this.enterZone('race','entry');}
 startCombat(){if(this.zone!=='combat')this.enterZone('combat','entry');}
 startSide(terminal){
  if(this.zone==='side')return;
  this.enterZone('side','terminal');this.cargo=terminal;this.cargo.delivered=0;this.dropTargetIdx=0;this.sideTimer=90;
  this.event('side-start',{terminal:terminal.kind});
 }
 exitZone(reason){
  const from=this.zone;
  this.zoneCooldown=2.5;
  // Place player safely outside entry triggers so exiting doesn't immediately re-enter.
  if(from==='combat'){const a=this.layout.arena;this.px=a.x;this.pz=a.z+a.r+8;}
  else if(from==='race'){const re=this.layout.raceEntry;this.px=re.x;this.pz=re.z+RACE_ENTER_RADIUS+6;}
  this.enterZone('explore',reason||'exit');
 }
 // Circle vs AABB push-out keeps the walk zone honest without a physics engine.
 collideBlocks(x,z,r=1.4){
  for(const b of this.layout.blocks){
   const hx=b.w/2+r,hz=b.d/2+r;
   if(Math.abs(x-b.x)<hx&&Math.abs(z-b.z)<hz){
    const px=hx-Math.abs(x-b.x),pz=hz-Math.abs(z-b.z);
    if(px<pz)x=b.x+Math.sign(x-b.x||1)*hx;else z=b.z+Math.sign(z-b.z||1)*hz;
   }
  }
  const d=Math.hypot(x,z);if(d>GRID_DISTRICT_RADIUS){x*=GRID_DISTRICT_RADIUS/d;z*=GRID_DISTRICT_RADIUS/d;}
  return [x,z];
 }
 _moveWorld(dt,i,speed){
  const mf=Math.hypot(i.forward,i.strafe);
  if(mf<=0.06)return;
  const nx=i.strafe/Math.max(1,mf),nz=i.forward/Math.max(1,mf);
  if(!this.reducedMotion)this.faceDir=Math.atan2(nx,nz);
  [this.px,this.pz]=this.collideBlocks(this.px+nx*speed*dt,this.pz+nz*speed*dt);
 }
 stepExplore(dt,i){
  if(this.zoneCooldown>0)this.zoneCooldown=Math.max(0,this.zoneCooldown-dt);
  this._moveWorld(dt,i,GRID_SCHEMES.explore.speed*(i.boost?1.7:1));
  this.prompt='';
  // shard pickup
  for(const sh of this.layout.shards){
   if(sh.taken)continue;
   if(dist2(this.px,this.pz,sh.x,sh.z)<SHARD_RADIUS*SHARD_RADIUS){sh.taken=true;this.shardsLeft--;this.score+=50;this.event('shard',{left:this.shardsLeft});}
  }
  // terminals -> side missions / arena entrance
  for(const t of this.layout.terminals){
   if(dist2(this.px,this.pz,t.x,t.z)<INTERACT_RADIUS*INTERACT_RADIUS){
    this.prompt=t.kind==='cargo'?'USE — pick up delivery cargo':'USE — sync district terminal';
    if(i.use&&!this._useLatch){this._useLatch=true;t.kind==='cargo'?this.startSide(t):this.event('terminal',{kind:t.kind});}
   }
  }
  if(!i.use)this._useLatch=false;
  if(this.zoneCooldown<=0){
   const a=this.layout.arena;
   if(dist2(this.px,this.pz,a.x,a.z)<ARENA_ENTER_RADIUS*ARENA_ENTER_RADIUS){this.prompt='Entering combat arena…';this.startCombat();return;}
   const re=this.layout.raceEntry;
   if(dist2(this.px,this.pz,re.x,re.z)<RACE_ENTER_RADIUS*RACE_ENTER_RADIUS){this.prompt='Joining circuit race…';this.startRace();return;}
  }
  if(this.shardsLeft===0&&this.raceDone&&this.sideDone){this.state='complete';this.clearInput();this.event('complete',{score:this.score});}
 }
 stepRace(dt,i){
  const cfg=GRID_SCHEMES.race;this.raceTime+=dt;
  const a=i.throttle>0.02?cfg.speed*i.throttle:i.boost?cfg.speed*1.25:-10;
  this.speed=clamp(this.speed+a*dt,0,cfg.speed*1.35);
  const latRate=8*(i.drift?1.5:1);
  this.lateral+=i.steer*latRate*clamp(this.speed/12,0,1)*dt;
  const limit=this.track.width/2-1.5;
  if(Math.abs(this.lateral)>limit+2){this.lateral=clamp(this.lateral,-limit-2,limit+2);this.speed*=0.985;}
  this.s+=this.speed*dt;
  const cps=this.track.checkpoints;
  while(this.nextGate<cps.length&&this.s>=cps[this.nextGate].s){
   this.nextGate++;this.score+=100;this.event('gate',{gate:this.nextGate});
   if(this.nextGate>=cps.length){
    if(this.lap>=this.laps){
     this.score+=500;this.raceDone=true;this.event('race-complete',{time:this.raceTime,score:this.score});this.exitZone('race-complete');return;
    }
    this.lap++;this.nextGate=0;this.event('lap',{lap:this.lap});
   }
  }
  const p=this.track.pose(this.s,this.lateral);this.px=p.x;this.pz=p.z;this.heading=p.heading;
  if(i.use){this.event('race-reset');const p0=this.track.pose(this.s,0);this.lateral=0;this.px=p0.x;this.pz=p0.z;}
  if(i.drop&&!this._dropLatch){this._dropLatch=true;this.exitZone('quit-race');return;}
  if(!i.drop)this._dropLatch=false;
 }
 spawnWave(){
  this.wave++;const n=2+this.wave;this.enemies=[];
  for(let k=0;k<n;k++){const a=k/n*Math.PI*2;this.enemies.push({x:this.px+Math.cos(a)*18,z:this.pz+Math.sin(a)*18,hp:2,flash:0});}
  this.event('wave',{wave:this.wave,enemies:n});
 }
 stepCombat(dt,i){
  if(i.drop&&!this._dropLatch){this._dropLatch=true;this.exitZone('withdraw');return;}
  if(!i.drop)this._dropLatch=false;
  const a=this.layout.arena;
  const sp=GRID_SCHEMES.combat.speed*(i.boost?1.6:1);
  const mf=Math.hypot(i.forward,i.strafe);
  if(mf>0.06){this.px+=i.strafe/Math.max(1,mf)*sp*dt;this.pz+=i.forward/Math.max(1,mf)*sp*dt;}
  if(dist2(this.px,this.pz,a.x,a.z)>(a.r+6)**2){const d=Math.hypot(this.px-a.x,this.pz-a.z);this.px=a.x+(this.px-a.x)/d*(a.r+6);this.pz=a.z+(this.pz-a.z)/d*(a.r+6);}
  if(this.invuln>0)this.invuln-=dt;
  if(this.fireCooldown>0)this.fireCooldown-=dt;
  if(this.cutCooldown>0)this.cutCooldown-=dt;
  if(this.pulseCooldown>0)this.pulseCooldown-=dt;
  // nearest enemy drives facing and lock
  let near=null,nd=Infinity;
  for(const e of this.enemies){const d=dist2(this.px,this.pz,e.x,e.z);if(d<nd){nd=d;near=e;}}
  if(near)this.faceDir=Math.atan2(near.x-this.px,near.z-this.pz);
  if(i.fire&&this.fireCooldown<=0&&near&&nd<45*45){
   this.fireCooldown=0.28;near.hp--;near.flash=0.15;this.score+=10;this.event('hit');
   if(near.hp<=0){this.enemies.splice(this.enemies.indexOf(near),1);this.score+=40;this.event('kill',{left:this.enemies.length});}
  }
  // CUT (melee): short-range cleave that knocks drones back and deals 2 damage.
  if(i.use&&this.cutCooldown<=0){
   this.cutCooldown=0.45;let hits=0;
   for(let k=this.enemies.length-1;k>=0;k--){
    const e=this.enemies[k],dx=e.x-this.px,dz=e.z-this.pz,d=Math.hypot(dx,dz);
    if(d<=12){hits++;e.hp-=2;e.flash=0.2;if(d>0.1){e.x+=dx/d*6;e.z+=dz/d*6;}this.score+=15;if(e.hp<=0){this.enemies.splice(k,1);this.score+=40;this.event('kill',{left:this.enemies.length});}}
   }
   if(hits)this.event('cut',{hits});
  }
  // PULSE (heavy): radial shockwave pushing back drones within 16 u.
  if(i.heavy&&this.pulseCooldown<=0){
   this.pulseCooldown=2.5;let hits=0;
   for(let k=this.enemies.length-1;k>=0;k--){
    const e=this.enemies[k],dx=e.x-this.px,dz=e.z-this.pz,d=Math.hypot(dx,dz);
    if(d<=16){hits++;e.hp-=1;e.flash=0.25;if(d>0.1){e.x+=dx/d*10;e.z+=dz/d*10;}if(e.hp<=0){this.enemies.splice(k,1);this.score+=40;this.event('kill',{left:this.enemies.length});}}
   }
   this.event('pulse',{hits});
  }
  for(const e of this.enemies){
   if(e.flash>0)e.flash-=dt;
   const d=Math.hypot(this.px-e.x,this.pz-e.z);
   if(d>7){e.x+=(this.px-e.x)/d*7*dt;e.z+=(this.pz-e.z)/d*7*dt;}
   else if(this.invuln<=0){this.hp-=8*dt*3;this.invuln=0.4;this.event('hurt',{hp:this.hp});}
  }
  if(this.hp<=0){this.state='failed';this.clearInput();this.event('failed',{zone:'combat'});return;}
  if(!this.enemies.length){
   if(this.wave>=3){this.score+=300;this.event('combat-clear',{score:this.score});this.exitZone('combat-clear');return;}
   this.waveTimer-=dt;if(this.waveTimer<=0)this.spawnWave();
  }
 }
 stepSide(dt,i){
  this.sideTimer-=dt;
  this._moveWorld(dt,i,GRID_SCHEMES.side.speed*(i.boost?1.6:1));
  const drop=this.activeDrop();
  this.prompt=dist2(this.px,this.pz,drop.x,drop.z)<INTERACT_RADIUS*INTERACT_RADIUS?'Deliver the cargo here':'Carry the cargo to the marked drop';
  if(i.drop&&!this._dropLatch){this._dropLatch=true;this.exitZone('side-abandoned');return;}
  if(!i.drop)this._dropLatch=false;
  if(this.sideTimer<=0){this.state='failed';this.clearInput();this.event('failed',{zone:'side'});return;}
  if(dist2(this.px,this.pz,drop.x,drop.z)<INTERACT_RADIUS*INTERACT_RADIUS){
   this.score+=200;this.cargo.delivered=(this.cargo.delivered||0)+1;this.event('side-delivered',{score:this.score,delivered:this.cargo.delivered});
   if(this.cargo.delivered>=2){this.sideDone=true;this.event('side-complete');this.exitZone('side-complete');}
   else{this.dropTargetIdx=(this.dropTargetIdx+1)%this.layout.drops.length;this.sideTimer=90;}
  }
 }
 step(dt,raw){
  if(this.state!=='running')return this.snapshot();
  this.acc+=Math.min(Math.max(dt,0),0.1);
  while(this.acc+1e-12>=GRID_FIXED_STEP){
   this.acc=Math.max(0,this.acc-GRID_FIXED_STEP);this.time+=GRID_FIXED_STEP;
   const i=typeof raw==='object'&&raw!==null&&!(raw instanceof Set)&&'moveX' in raw?this.sample(raw):{...this.input};
   if('moveX' in (raw??{}))this.input=i;
   const zone=this.zone;
   if(zone==='explore')this.stepExplore(GRID_FIXED_STEP,i);
   else if(zone==='race')this.stepRace(GRID_FIXED_STEP,i);
   else if(zone==='combat')this.stepCombat(GRID_FIXED_STEP,i);
   else if(zone==='side')this.stepSide(GRID_FIXED_STEP,i);
   if(this.state!=='running'||this.zone!==zone)break;
  }
  return this.snapshot();
 }
 restart(){this.reset();}
 snapshot(){
  const scheme=schemeForZone(this.zone);
  return {
   zone:this.zone,state:this.state,label:scheme.label,hint:scheme.hint,scheme,
   x:this.px,z:this.pz,heading:this.zone==='race'?this.heading:this.faceDir,speed:this.zone==='race'?this.speed:0,
   lap:this.lap,gate:this.nextGate,raceTime:this.raceTime,trackLength:this.track.length,
   hp:this.hp,wave:this.wave,enemies:this.enemies.length,shardsLeft:this.shardsLeft,
   sideTimer:this.sideTimer,sideActive:this.zone==='side',dropTargetIdx:this.dropTargetIdx,
   prompt:this.prompt,score:this.score,time:this.time,accent:scheme.accent,reducedMotion:this.reducedMotion,
  };
 }
}

// --- View (self-contained scene, follows the session) ----------------------------
function gridTexture(accent='#00e5ff'){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
 g.fillStyle='#05060f';g.fillRect(0,0,256,256);
 g.strokeStyle=accent;g.globalAlpha=0.28;g.lineWidth=2;
 for(let i=0;i<=256;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,256);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(256,i);g.stroke();}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(40,40);return t;
}
function pixelVehicle(kind,accent=0x00e5ff){
 const g=new T.Group(),mat=(hex)=>new T.MeshBasicMaterial({color:hex});
 const body=new T.Mesh(new T.BoxGeometry(kind==='bike'?1.2:2.4,0.9,kind==='bike'?2.6:4.6),mat(accent));
 body.position.y=0.85;g.add(body);
 const cabin=new T.Mesh(new T.BoxGeometry(kind==='bike'?0.8:1.6,0.7,kind==='bike'?1:1.8),mat(0x05060f));
 cabin.position.set(0,1.6,kind==='bike'?-0.2:-0.4);g.add(cabin);
 const wheels=kind==='bike'?[[0,0.5,-0.9],[0,0.5,0.9]]:[[1.15,0.5,-1.5],[-1.15,0.5,-1.5],[1.15,0.5,1.5],[-1.15,0.5,1.5]];
 for(const [x,y,z] of wheels){const w=new T.Mesh(new T.BoxGeometry(kind==='bike'?0.5:0.7,0.7,0.7),mat(0x05061a));w.position.set(x,y,z);g.add(w);}
 const tail=new T.Mesh(new T.BoxGeometry(kind==='bike'?0.9:2,0.2,0.25),mat(0xff4d6d));
 tail.position.set(0,0.9,kind==='bike'?1.3:2.3);g.add(tail);
 return g;
}
export function buildGridWorld(session,opts={}){
 const scene=new T.Scene();
 const camera=new T.PerspectiveCamera(64,opts.aspect??1,0.1,900);
 scene.background=new T.Color(0x05060f);
 scene.fog=new T.FogExp2(0x05060f,0.0058);
 const accent=opts.accent??0x00e5ff;
 const root=new T.Group();scene.add(root);
 const handle={root,meshes:[],droneMeshes:[],pickupMeshes:new Map(),terminalMeshes:new Map(),
  markerMesh:null,dropMesh:null,car:pixelVehicle('car',accent),bike:pixelVehicle('bike',0xffd166),
  lastZone:null,
  dispose(){
   const geos=new Set(),mats=new Set(),texs=new Set();
   root.traverse((o)=>{
    if(o.geometry)geos.add(o.geometry);
    if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);if(m.map)texs.add(m.map);}}
   });
   geos.forEach((g)=>g.dispose?.());texs.forEach((t)=>t.dispose?.());mats.forEach((m)=>m.dispose?.());
   root.removeFromParent();this.meshes.length=0;this.droneMeshes.length=0;this.pickupMeshes.clear();this.terminalMeshes.clear();
  }};
 // ground
 const ground=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshBasicMaterial({map:gridTexture('#00e5ff')}));
 ground.rotation.x=-Math.PI/2;root.add(ground);
 // buildings with neon edge lines
 for(const b of session.layout.blocks){
  const geo=new T.BoxGeometry(b.w,b.h,b.d);
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x0a0f22}));
  m.position.set(b.x,b.h/2,b.z);root.add(m);handle.meshes.push(m);
  const edges=new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color:b.accent}));
  edges.position.copy(m.position);root.add(edges);
 }
 // circuit ribbon + gates
 const pts=session.track.points,width=session.track.width/2;
 const verts=[],idx=[];
 for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length],h=Math.atan2(b.x-a.x,b.z-a.z);
  const lx=Math.cos(h)*width,lz=-Math.sin(h)*width;
  verts.push(a.x-lx,0.3,a.z-lz,a.x+lx,0.3,a.z+lz);
  const i0=i*2,i1=((i+1)%pts.length)*2;idx.push(i0,i1,i0+1,i0+1,i1,i1+1);
 }
 const tg=new T.BufferGeometry();
 tg.setAttribute('position',new T.Float32BufferAttribute(verts,3));tg.setIndex(idx);tg.computeVertexNormals();
 const ribbon=new T.Mesh(tg,new T.MeshBasicMaterial({color:0x00e5ff,transparent:true,opacity:0.22,side:T.DoubleSide}));
 root.add(ribbon);handle.meshes.push(ribbon);
 for(const cp of session.track.checkpoints){
  const p=session.track.pose(cp.s,0);
  const gate=new T.Mesh(new T.TorusGeometry(width,0.5,8,24),new T.MeshBasicMaterial({color:0xffd166}));
  gate.position.set(p.x,0.6,p.z);gate.rotation.y=p.heading;root.add(gate);
 }
 // arena: floor ring + pillars
 const a=session.layout.arena;
 const ring=new T.Mesh(new T.TorusGeometry(a.r,0.5,8,48),new T.MeshBasicMaterial({color:0xff4d6d}));
 ring.rotation.x=Math.PI/2;ring.position.set(a.x,0.4,a.z);root.add(ring);
 for(let i=0;i<10;i++){const ang=i/10*Math.PI*2;const pil=new T.Mesh(new T.BoxGeometry(2,12,2),new T.MeshBasicMaterial({color:0xff4d6d}));
  pil.position.set(a.x+Math.cos(ang)*(a.r+4),6,a.z+Math.sin(ang)*(a.r+4));root.add(pil);}
 // shard pickups
 for(const sh of session.layout.shards){
  const m=new T.Mesh(new T.OctahedronGeometry(1.2),new T.MeshBasicMaterial({color:0x00e5ff}));
  m.position.set(sh.x,2.2,sh.z);root.add(m);handle.pickupMeshes.set(sh,m);
 }
 // terminals and drops
 for(const t of session.layout.terminals){
  const m=new T.Mesh(new T.ConeGeometry(1.6,3.4,6),new T.MeshBasicMaterial({color:0xffd166}));
  m.position.set(t.x,1.7,t.z);root.add(m);handle.terminalMeshes.set(t,m);
 }
 handle.dropMesh=new T.Mesh(new T.CylinderGeometry(2,2,0.4,16),new T.MeshBasicMaterial({color:0xffd166}));
 const d0=session.activeDrop();handle.dropMesh.position.set(d0.x,0.4,d0.z);root.add(handle.dropMesh);
 // marker for objectives
 handle.markerMesh=new T.Mesh(new T.ConeGeometry(1.4,2.4,4),new T.MeshBasicMaterial({color:0x00e5ff}));
 handle.markerMesh.rotation.x=Math.PI;root.add(handle.markerMesh);
 // drones (pooled)
 for(let i=0;i<14;i++){
  const dr=new T.Mesh(new T.BoxGeometry(1.6,1,1.6),new T.MeshBasicMaterial({color:0xff4d6d}));
  dr.visible=false;root.add(dr);handle.droneMeshes.push(dr);
 }
 handle.root.add(handle.car);handle.root.add(handle.bike);handle.bike.visible=false;
 handle.scene=scene;handle.camera=camera;
 handle.sync=(snap,dt=1/60)=>{
  handle.car.visible=snap.zone!=='race'&&snap.zone!=='side';
  handle.bike.visible=snap.zone==='race'||snap.zone==='side';
  const v=snap.zone==='race'||snap.zone==='side'?handle.bike:handle.car;
  v.position.set(snap.x,snap.zone==='race'?0.55:0.4,snap.z);
  v.rotation.y=snap.heading;
  const drop=session.activeDrop();
  if(drop)handle.dropMesh.position.set(drop.x,0.4,drop.z);
  handle.dropMesh.material.color.setHex(snap.zone==='side'?0x00e5ff:0xffd166);
  const spin=snap.reducedMotion?0:dt*1.8;
  for(const [sh,m] of handle.pickupMeshes){m.visible=!sh.taken;if(spin>0)m.rotation.y+=spin;}
  let di=0;
  for(const e of session.enemies){const m=handle.droneMeshes[di++];if(!m)break;m.visible=true;m.position.set(e.x,2,e.z);m.material.color.setHex(e.flash>0?0xffffff:0xff4d6d);}
  for(;di<handle.droneMeshes.length;di++)handle.droneMeshes[di].visible=false;
  // objective marker
  let mk=null;
  if(snap.zone==='side')mk=drop;
  else if(snap.zone==='combat'&&snap.enemies>0)mk=session.enemies[0];
  else{mk=session.layout.shards.find((s)=>!s.taken)||null;}
  if(mk)handle.markerMesh.position.set(mk.x,7,mk.z);
  handle.markerMesh.visible=!!mk&&snap.zone!=='race'&&snap.zone!=='combat';
 };
 handle.applyZone=(zone)=>{
  if(handle.lastZone===zone)return;
  handle.lastZone=zone;
  scene.fog.color.setHex(zone==='combat'?0x12060a:0x05060f);
  scene.background.setHex(zone==='combat'?0x12060a:0x05060f);
  scene.fog.density=zone==='race'?0.0042:0.0058;
 };
 handle.frame=(snap)=>{
  const back=snap.zone==='race'?11:9,height=snap.zone==='race'?5.2:4.6;
  const hx=Math.sin(snap.heading),hz=Math.cos(snap.heading);
  const target=new T.Vector3(snap.x-hx*back,height,snap.z-hz*back);
  if(snap.reducedMotion)camera.position.copy(target);else camera.position.lerp(target,0.16);
  camera.lookAt(snap.x+hx*8,1.6,snap.z+hz*8);
 };
 return handle;
}
