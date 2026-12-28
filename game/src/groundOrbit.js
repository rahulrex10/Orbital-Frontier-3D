export const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
const valid=n=>Number.isFinite(n)?n:0;
export function touchOrbitDelta(dx,dy,sensitivity=1,invert=false){
 const gain=.0045*limit(valid(sensitivity),.1,4);
 return [valid(dx)*gain,valid(dy)*gain*(invert?-1:1)];
}
export function orbitStep(yaw,pitch,dx,dy){
 const angle=valid(yaw)-valid(dx);
 return {yaw:Math.atan2(Math.sin(angle),Math.cos(angle)),pitch:limit(valid(pitch)-valid(dy),-45*Math.PI/180,22*Math.PI/180)};
}
export function cameraRelative(yaw,x,y){
 return {x:Math.sin(yaw)*y-Math.cos(yaw)*x,z:Math.cos(yaw)*y+Math.sin(yaw)*x};
}
export function travelFacing({touch,grounded,flight,ready,moving,moveX,moveZ,heroYaw,camYaw,sightYaw,melee,slashYaw}){
 return melee?slashYaw:ready?sightYaw:touch&&grounded&&!flight?(moving?Math.atan2(moveX,moveZ):heroYaw):camYaw;
}
export function orbitWanted(target,yaw,pitch,radius,shoulder=0){
 const h=Math.cos(pitch)*radius;
 return target.clone().set(target.x-Math.sin(yaw)*h-Math.cos(yaw)*shoulder,target.y-Math.sin(pitch)*radius,target.z-Math.cos(yaw)*h+Math.sin(yaw)*shoulder);
}
