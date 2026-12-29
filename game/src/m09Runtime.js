import {M09_SOURCE_EVIDENCE} from './m09Observatory.js';
export function recordM09SourcePhase(receipts,mi,pi){
 if(mi!==8||!Array.isArray(receipts)||pi!==receipts.length||pi>1)return receipts;
 return [...receipts,M09_SOURCE_EVIDENCE[pi]];
}
function fallback(world,marker,setSub,onFailure,error){
 world.disableM09?.();
 if(marker&&world.target){const [x,y,z]=world.target;marker.position.set(x,y+2.4,z);}
 setSub?.('Reach the far disk beacon');onFailure?.(error);
}
export function stepM09BeforeHero(world,input,hero,{marker,setSub,onFailure}={}){
 if(!world?.isM09Observatory||!world.m09OptionalActive)return false;
 try{return world.applyM09Input(input,hero);}catch(err){fallback(world,marker,setSub,onFailure,err);return false;}
}
export function stepM09AfterHero(world,dt,hero,{marker,setSub,radio,toast,onFailure}={}){
 if(!world?.isM09Observatory||!world.m09OptionalActive)return false;
 try{
  world.updateM09(dt,hero);const objective=world.m09Objective(),prompt=world.m09Prompt(hero);
  if(marker){const [x,y,z]=objective.target;marker.position.set(x,y+2.4,z);}
  setSub?.(prompt?prompt.replace(' · ACT',' · E / CUT'):objective.text+' · optional contact');
  for(const event of world.drainM09Events()){
   if(event.key==='story-astronomer-contact'&&event.source?.translation)radio?.('ASTRONOMER',event.source.translation,4,{priority:2});
   if(event.key==='story-discover-starMap'||event.key==='map-after-contact')toast?.('STAR MAP RECORDED · OPTIONAL',1500);
  }
  return true;
 }catch(err){fallback(world,marker,setSub,onFailure,err);return false;}
}
