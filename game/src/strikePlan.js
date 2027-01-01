import {Vector3} from 'three';
import {cover} from './combat.js';

// The sky effects descend through this much of the playable world. Check the
// column separately from the line to the pilot, including raised walkways.
export const DROP_HEIGHT=9;
export function openColumn(world,point){
  const base=point.clone();base.y+=.2;
  const top=point.clone();top.y+=DROP_HEIGHT;
  return cover(base,top,world).t>1;
}

function project(world,origin,position){
  const p=position.clone();
  p.y=world.groundHeight(p.x,p.z,p.y+.5)+.07;
  if(!Number.isFinite(p.y)||!openColumn(world,p))return null;
  const aim=p.clone();aim.y+=.75;
  return cover(origin,aim,world).t>1?p:null;
}

// Rank only at cast time. Once shown, a mark stays fixed even if the target
// runs away, dies or is replaced by another wave.
export function planStrike(skill,ctx,origin){
  const {world,h,enemies,yaw}=ctx;
  const orbital=skill.id==='ash'||skill.id==='solar';
  const directional=orbital||skill.id==='cleave';
  const focus=directional?(ctx.aimed||ctx.focus):ctx.focus;
  const forward=new Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const candidates=[];
  for(const enemy of enemies){
    if(enemy.dead)continue;
    const delta=enemy.pos.clone().sub(h.pos),d=delta.lengthSq();
    if(d>=25*25)continue;
    const at=enemy.pos.clone();at.y+=enemy.centerY+(enemy.vortexLift||0);
    if(cover(origin,at,world).t<=1)continue;
    const behind=directional&&delta.dot(forward)<0;
    const rank=enemy===focus?-1:d+(behind?625:0);
    candidates.push({enemy,rank});
  }
  candidates.sort((a,b)=>a.rank-b.rank);
  const bearing=p=>Math.atan2(p.x-h.pos.x,p.z-h.pos.z);
  if(!orbital)return {yaw:candidates.length?bearing(candidates[0].enemy.pos):yaw,marks:[]};

  // Do not silently redirect an explicitly aimed orbital cast to a different
  // enemy if its lock has moved behind cover or outside the 25 m range.
  if(ctx.aimed&&!ctx.aimed.dead&&enemies.includes(ctx.aimed)&&!candidates.some(c=>c.enemy===ctx.aimed))return null;
  const count=skill.beats.length,points=[],nearby=[];
  for(const {enemy} of candidates){
    const mark=project(world,origin,enemy.pos);
    if(!mark){
      if(enemy===focus)return null;
      continue;
    }
    // Give a separate group priority over two enemies inside one blast.
    const radius=skill.beats[0][1];
    if(points.some(p=>p.distanceToSquared(mark)<radius*radius))nearby.push(mark);
    else points.push(mark);
    if(points.length===count)break;
  }
  points.push(...nearby);
  if(!candidates.length){
    // Retain untargeted casts into clear ground, but never through cover.
    for(let i=0;i<count;i++){
      const angle=yaw+(i===0?0:i===1?-.23:.23);
      const p=h.pos.clone().addScaledVector(forward.set(Math.sin(angle),0,Math.cos(angle)),5);
      const mark=project(world,origin,p);
      if(mark)points.push(mark);
    }
  }
  if(!points.length)return null;
  return {yaw:bearing(points[0]),marks:Array.from({length:count},(_,i)=>points[i%points.length].clone())};
}
