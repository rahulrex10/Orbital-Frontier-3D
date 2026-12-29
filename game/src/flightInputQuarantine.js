/** After optional trial/fault handoff only: do not transfer held triggers/axes.
 * The source sim waits up to 0.75 seconds, then runs with zero input while a
 * stuck device stays held. Fresh neutral releases the guard; stock launch has none. */
export class FlightInputQuarantine {
 constructor(maxHold=.75){this.maxHold=maxHold;this.elapsed=0;this.active=true;}
 filter(dt,controls){
  if(!this.active)return {controls,advance:true};
  const held=Math.abs(controls.x)>.12||Math.abs(controls.y)>.12||controls.fire||controls.dash||controls.heavy||controls.guardHeld;
  if(!held){this.active=false;return {controls,advance:true};}
  this.elapsed+=Math.max(0,Number.isFinite(dt)?dt:0);
  return {controls:{x:0,y:0,fire:false,dash:false,heavy:false},advance:this.elapsed>=this.maxHold};
 }
}
