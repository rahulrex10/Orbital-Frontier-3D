// Standard campaign crossings only. The optional witness, prism tuning,
// mirror pursuit and free-flight trainers own their own encounters.
import {clamp} from './tuning.js';

// Gate index, metres past gate, offset from the ring's centre. Meridian
// interceptors cross in staggered pairs. Prism flights stack vertically.
const meridian = [
  [0,-7,3,1],[0,24,9,-2], [1,8,7,2],[1,42,-4,3],
  [3,4,7,1],[3,33,-4,-3], [5,-9,-6,1],[5,20,4,-3],
  [6,14,-7,0],[6,46,5,4], [7,8,5,0],[7,44,9,-5]
];
const prism = [
  [0,-7,-3,0],[0,21,-3,8],[0,49,-5,-7],
  [2,-5,-3,-5],[2,23,3,5],[2,54,3,-6],
  [4,3,2,5],[4,31,-3,-4],[4,64,6,2],
  [7,-13,-3,-4],[7,14,1,6],[7,50,-6,-5]
];
const wings = {
  4: {formation:meridian, models:['Firewing','Nightjar','Dreadnought'], names:['DART','LANCER','ACE'],
    wells:[[-17,-4,159],[18,5,377],[-18,4,566],[15,-6,807]]},
  10:{formation:prism, models:['Wisp','RiftShip','VXShip'], names:['WISP','RIFT','ACE'],
    wells:[[16,6,122],[-18,5,322],[18,-6,612],[-17,-6,850]]}
};

export function deployWing(sim){
  const wing=wings[sim.route];
  if(!sim.sector||!wing||sim.mode!=='dogfight')return;
  sim.wing=sim.route===4?'meridian':'prism';
  sim.wells.forEach((w,i)=>{[w.x,w.y,w.s]=wing.wells[i];});
  sim.raiders.forEach((e,i)=>{
    const ace=e.kind==='ace',role=ace?2:e.kind==='heavy'?1:0;
    const [gate,offset,x,y]=ace?[8,3,0,0]:wing.formation[i];
    const g=sim.gates[gate];
    e.s=g.s+offset;
    e.x=e.baseX=g.x+x;
    e.y=e.baseY=clamp(g.y+y,-10,10);
    e.template=wing.models[role];
    e.name=wing.names[role];
    e.side=i%2?-1:1;
    e.cool=.12+(i%3)*.15;
    e.volley=0;
    e.windup=null;
    e.bank=0;
  });
  // Leave the centre of each gate clear. Mines cover the alternative
  // outside line, with space between formations for missile recovery.
  sim.mines.forEach((m,i)=>{
    const g=sim.gates[i+1],side=i%2?-1:1;
    m.x=sim.route===4?g.x+side*10:g.x-side*3;
    m.y=sim.route===4?g.y*.6:clamp(g.y-side*10,-11,11);
    m.s=g.s-22;
  });
}

export function withinSight(sim,e,ds,lat){
  if(!sim.wing)return true;
  const radius=e.kind==='ace'?14:e.kind==='mine'?6:5+Math.min(3,ds*.028);
  return lat<=radius;
}

function steer(sim,e,dt){
  const gap=e.s-sim.s;
  if(gap>160||gap<0)return;
  const t=sim.t,ace=e.kind==='ace',city=sim.wing==='meridian';
  if(ace&&gap<92){
    // Match the pilot smoothly instead of snapping to a new point on the rail.
    sim.aceSpawned=true;
    const range=50+Math.sin(t*1.1)*6;
    e.s+=dt*Math.max(0,sim.speed+(range-gap)*1.5);
  }
  const gain=clamp((160-gap)/60,0,1);
  const swing=ace?Math.sin(t*1.18):Math.sin(t*1.6+e.phase)*e.side;
  const bob=Math.cos(t*1.26+e.phase);
  const x=ace?swing*(city?12:6):e.baseX+gain*swing*(city?3.8:1.4);
  const y=ace?bob*(city?3:8):e.baseY+gain*bob*(city?1.3:3.5);
  const lastX=e.x;
  e.x+=clamp(x-e.x,-dt*16,dt*16);
  e.y+=clamp(clamp(y,-11,11)-e.y,-dt*12,dt*12);
  e.bank+= (clamp((lastX-e.x)/dt*.065,-.58,.58)-e.bank)*(1-Math.exp(-8*dt));
}

function arm(sim,e){
  const ace=e.kind==='ace',heavy=e.kind==='heavy';
  const city=sim.wing==='meridian';
  const vertical=ace?e.volley%2===0:city;
  // A vertical line of shots is escaped horizontally and vice versa.
  const pattern=ace?[-4,0,4]:heavy?[-2.65,2.65]:[0];
  const duration=ace?.92:heavy?.84:.72;
  e.windup={x:sim.x,y:sim.y,vertical,pattern,duration,left:duration};
}

function discharge(sim,e){
  const a=e.windup,ace=e.kind==='ace',speed=sim.wing==='meridian'?34:26;
  const travel=(e.s-sim.s)/(sim.speed+speed);
  for(const offset of a.pattern){
    sim.bolts.push({x:e.x,y:e.y,s:e.s,ds:-speed,dmg:ace?12:11,
      dx:(a.x-e.x+(a.vertical?0:offset))/travel,
      dy:(a.y-e.y+(a.vertical?offset:0))/travel});
  }
  e.volley++;
  e.windup=null;
  e.cool=ace?.75:1.25;
}

export function advanceWing(sim,dt){
  for(const e of sim.raiders){
    if(e.life<=0)continue;
    steer(sim,e,dt);
    const ds=e.s-sim.s;
    if(ds<2&&ds>=0&&Math.hypot(e.x-sim.x,e.y-sim.y)<2.7)sim.damage(15);
    if(ds<14){e.windup=null;continue;}
    if(ds>92)continue;
    if(e.windup){
      e.windup.left-=dt;
      if(e.windup.left<=1e-9)discharge(sim,e);
    }else if((e.cool-=dt)<=0&&ds>=38)arm(sim,e);
  }
}

export function interceptGuide(sim){
  let threat=null;
  for(const e of sim.raiders){
    if(e.life>0&&e.windup&&(!threat||e.windup.left<threat.windup.left))threat=e;
  }
  if(threat){
    const a=threat.windup;
    return {type:'attack',text:threat.name+' · '+(a.vertical?'MOVE ◀ ▶':'MOVE ▲ ▼')+' '+a.left.toFixed(1)+'s'};
  }
  const target=sim.primaryLock;
  if(target&&target.life>0)return {type:'lock',text:target.name+' · '+target.life+'/'+target.maxLife+' HP'};
  const next=sim.raiders.find(e=>e.life>0&&e.s>sim.s+4&&e.s<sim.s+140);
  if(!next)return {type:'route',text:sim.kills>=sim.targetKills?'REACH EXIT':'WATCH AHEAD'};
  const x=next.x-sim.x,y=next.y-sim.y;
  const bearing=(Math.abs(x)>3?(x>0?'▶':'◀'):'')+(Math.abs(y)>3?(y>0?'▲':'▼'):'');
  return {type:'seek',text:next.name+' '+bearing+' · '+Math.round(next.s-sim.s)+' M'};
}
