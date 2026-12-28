// Authored M13 modular road fixture only. No changes to mesh or collision geometry.
// A missed ray exactly on a known shared boundary may be numerical. Require real support
// just before AND after the boundary; otherwise return a miss and preserve normal recovery.
export const SEAM_EPSILON_M=.0001, BRACKET_M=.001, MAX_HEIGHT_DELTA_M=.025, MAX_LATERAL_M=3.4;
export function seamFrames(track,meridian){
 const uniq=new Map();for(const p of track.pieces){const len=p.k?meridian.curveRadius*meridian.curveAngle:meridian.straightModule;for(let i=0;i<=Math.round(p.len/len);i++){
  const s=Math.min(track.length,p.s+i*len),q=track.pose(s);uniq.set(s.toFixed(7),{s,x:q.x,z:q.z,tx:Math.sin(q.heading),tz:-Math.cos(q.heading),nx:Math.cos(q.heading),nz:Math.sin(q.heading)});
 }}
 return [...uniq.values()];
}
export function boundedSeamSupport(raw,frames,x,z,stats){
 if(!Number.isFinite(x)||!Number.isFinite(z))return null;
 const direct=raw(x,z);if(Number.isFinite(direct))return direct;
 for(const f of frames){
  const dx=x-f.x,dz=z-f.z,u=dx*f.tx+dz*f.tz,v=dx*f.nx+dz*f.nz;
  if(Math.abs(u)>SEAM_EPSILON_M||Math.abs(v)>MAX_LATERAL_M)continue;
  const ax=f.x+v*f.nx,az=f.z+v*f.nz;
  const a=raw(ax-f.tx*BRACKET_M,az-f.tz*BRACKET_M),b=raw(ax+f.tx*BRACKET_M,az+f.tz*BRACKET_M);
  if(!Number.isFinite(a)||!Number.isFinite(b)||a<.30||a>.58||b<.30||b>.58||Math.abs(a-b)>MAX_HEIGHT_DELTA_M)continue;
  if(stats)stats.bridged=(stats.bridged||0)+1;
  return Math.min(a,b); // conservative actual adjacent contact; neither synthetic height nor extrapolation.
 }
 return null;
}
