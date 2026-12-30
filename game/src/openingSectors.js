// Authored approaches to existing, collision-tested chapter meshes. All coordinates
// are in the chapter's own X/Z frame. Leave the Dock Three teaching duel intact.
export const ARRIVALS = {
  'M01.nocturneArchiveEscape': {name:'Archive forecourt',start:[0,11],look:[0,5],front:[]},
  'M02.sunstoneTerraceApproach': {name:'West irrigation bank',start:[-22,-5],look:[17,-5],
    front:[[-8,-9],[-5,1],[9,-5],[22,-5]]},
  'M03.canyonDepot': {name:'Switchback overlook',start:[7,-12],look:[5,20],
    front:[[-10,-4],[18,4],[-3,12],[20,18]]},
  'M04.prismGateCauseway': {name:'South landing',start:[0,24],look:[0,7],
    front:[[-9,3],[9,3]]},
  'M05.meridianMarket': {name:'Market west lane',start:[-15,4],look:[8,-5],
    front:[[-3,0],[7,-10],[15,6]]},
  'M06.damagedGantry': {name:'West transfer bridge',start:[-22,7],look:[7,8],
    front:[[-5,7],[4,11]]},
  'M07.copperChannels': {name:'West copper spillway',start:[-20,20],look:[-20,0],
    front:[[-20,6],[-11,0],[0,0],[0,12],[19,0]]},
  'M09.lunarCrater': {name:'South crater rim',start:[4,24],look:[-4,-6],front:[]},
  'M11.anchoredFractureField': {name:'Eastern anchor',start:[12,16],look:[0,-20],front:[]},
  'M12.rebuiltTerrace': {name:'West intake path',start:[-12,28],look:[-10,20],front:[]},
  'M13.orbitalSurveyStation': {name:'Starboard chart dock',start:[16,20],look:[0,11],front:[]},
  // Stay on the upper catwalk. The western ramp is the return path after the rescue.
  'M14.choirVaultGallery': {name:'South catwalk',start:[0,16],look:[0,-4],front:[]},
  'M17.valeEmergencySector': {name:'Vale east apron',start:[20,20],look:[20,-8],
    front:[[20,8],[20,-3],[5,0],[0,12],[-7,-4],[-20,6]]}
};

export function arrival(world){
  const plan=ARRIVALS[world?.chapterId];
  if(!plan)return null;
  const {start:[x,z],look:[tx,tz]}=plan;
  const y=world.groundHeight(x,z,999);
  if(!Number.isFinite(y)||y<0||world.nav.clearance(x,z)<1.25||
    (world.supports&&!world.supports(x,z,.65))||!world.nav.findPath(x,z,0,11,.65))return null;
  return {...plan,x,y,z,yaw:Math.atan2(tx-x,tz-z)};
}

// Search near each authored lane. Never spawn on a pad, the relay, a void,
// a choice circle or inside a player. Fall back as a group on changed geometry.
export function openingPatrol(world,mission,hero,defaults){
  const plan=world.approach;
  if(!plan?.front.length||plan.front.length!==defaults.length)return defaults;
  const avoid=[...(mission.gravPads||[])];
  if(mission.choice)avoid.push(mission.choice.zoneA,mission.choice.zoneB);
  if(world.relay)avoid.push([world.relay.x,world.relay.z]);
  const result=[];
  for(const [tx,tz] of plan.front){
    let selected;
    for(let i=0;i<49&&!selected;i++){
      const r=i?Math.ceil(i/8):0,angle=i*Math.PI/4;
      const x=Math.round(tx+r*Math.sin(angle)),z=Math.round(tz+r*Math.cos(angle));
      if(Math.hypot(x-hero.x,z-hero.z)<10||world.nav.clearance(x,z)<2||
        (world.supports&&!world.supports(x,z,2))||world.groundHeight(x,z,999)<0||
        avoid.some(([a,b])=>Math.hypot(x-a,z-b)<4)||
        result.some(([a,b])=>Math.hypot(x-a,z-b)<6))continue;
      if(world.nav.findPath(x,z,hero.x,hero.z,.75))selected=[x,z];
    }
    if(!selected)return defaults;
    result.push(selected);
  }
  return result;
}
