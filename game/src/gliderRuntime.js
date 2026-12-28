/** Only called for an explicitly prepared M02 glider world. No source save, rewards or phase authority. */
export function stepGliderBeforeHero(world,input,hero,anchor,onFailure=()=>{}){
 if(!world?.isM02Glider)return false;
 try{return world.applyGliderInput(input,hero,anchor);}catch(e){world.disableGlider?.();onFailure(e);return false;}
}
export function stepGliderAfterHero(world,dt,hero,anchor,{marker,setSub,radio,onFailure=()=>{}}={}){
 if(!world?.isM02Glider)return false;
 try{
 world.updateGlider(dt,hero,anchor);
 const objective=world.gliderObjective(),prompt=world.gliderPrompt(hero);
 if(marker){const [x,y,z]=objective.target;marker.position.set(x,y+2.4,z);}
 setSub?.(prompt?(prompt.replace(' · ACT',' · E / CUT')+(['briefing','readyRelease'].includes(objective.stage)?' | LOCK: SKIP OPTIONAL':'')):objective.text);
 for(const e of world.drainGliderEvents()){
  if(e.speaker&&e.line)radio?.(e.speaker+' / RADIO',e.line,3.4,{priority:2});
 }
 return true;
 }catch(e){world.disableGlider?.();if(marker&&world.target){const [x,y,z]=world.target;marker.position.set(x,y+2.4,z);}setSub?.('Follow the right shelf stairs to the gold beacon');onFailure(e);return false;}
}
