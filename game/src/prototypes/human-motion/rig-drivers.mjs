// Bridge only verified, loaded native human adapters. No stock game imports or mission callbacks.
const count=scene=>{let rigBones=0,skinPrimitives=0;scene.traverse(o=>{if(o.isBone)rigBones++;if(o.isSkinnedMesh)skinPrimitives++;});return {rigBones,skinPrimitives};};
export function verrinDriver(engine,assetSha256){
 if(!engine.active||!engine.movementEnabled||!engine.bundle?.hopActor?.scene)throw Error('exact v004 native movement not active');
 const actor=engine.bundle.hopActor;let descriptor={species:'human',assetSha256,...count(actor.scene)};
 const read=()=>{
  const s=engine.snapshot();if(!s.active)throw Error('Verrin native adapter exited');
  const p=s.actualHeroPosition,contact=s.actualGrounded?engine.bundle.sampler.floor({x:p[0],y:p[1],z:p[2]},.34):null;
  return {position:p.slice(),heading:s.movement.visualYaw,grounded:s.actualGrounded,contact:contact?{node:contact.node,y:contact.y,edgeFallback:!!contact.edgeFallback}:null,stair:s.movement.lastStair?{direction:s.movement.lastStair.direction,index:s.movement.lastStair.index,node:s.movement.lastStair.stance}:null,mode:s.movement.state,animation:s.actualAnimation,done:s.core.state==='complete'};
 };
 return {descriptor,driver:{read,advance(dt,i){const r=engine.tick(dt,{move:i.move,run:i.run,quiet:i.quiet,jump:i.jump,action:false});if(!r?.active)throw Error('Verrin native motion failed closed');},pause(v){engine.pause(v);},recover(){return engine.recover();},dispose(){engine.stop('shared-human-controller-detach');}}};
}
export function taroDriver(actor,walker,world,groundBox,assetSha256,heading,routeDirection){
 const descriptor={species:'human',assetSha256,...count(actor.scene)};let advancing=false,disposed=false,last=null;
 const read=()=>{
  if(disposed)throw Error('Taro native actor detached');if(walker.fault)throw Error(walker.fault);
  let p=walker.pose,physical=p.physical.toArray(),floor=groundBox(world,physical[0],physical[2],physical[1]);if(!floor)throw Error('Taro native ground lost');
  const stair=/^COL_Stair[1-8]$/.test(floor.name)?{direction:routeDirection,index:Number(floor.name.slice(-1))-1,node:floor.name}:null;
  return {position:physical,heading:heading+Math.PI,grounded:true,contact:{node:floor.name,y:floor.top,edgeFallback:false},stair,mode:walker.done?'Arrived':!advancing?'Hold':stair?(routeDirection==='up'?'StairUp':'StairDown'):'Walk',animation:'original procedural stance/swing IK',done:walker.done};
 };
 return {descriptor,driver:{read,advance(dt,i){const next=i.guide&&!walker.done;if(next!==advancing){advancing=next;walker.pause(!next)}if(next)walker.tick(dt);if(walker.fault)throw Error(walker.fault);},pause(v){walker.pause(true);advancing=false;},recover(){// original walker cannot teleport/restart after invalid route; construct fresh validated plan.
  if(walker.fault)return false;walker.pause(true);advancing=false;return true;
 },dispose(){disposed=true;walker.dispose();}}};
}
