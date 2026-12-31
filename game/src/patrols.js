// One slot still means one authored enemy. These roles layer movement and
// mounted armour over the existing district variant, stats and reward rules.
const patrols={
  1: { drone:['dart','sail'] },
  2: { drone:['sail','dart'],walker:['sentry'] },
  3: { drone:['dart','anchor','sail'],walker:['vanguard','sentry'] },
  4: { drone:['sail','anchor'],turret:['fan'] },
  5: { drone:['fork','dart'],turret:['tracker','fan','tracker'] },
  6: { drone:['anchor','dart'],walker:['vanguard'] },
  7: { drone:['anchor','sail','fork'],walker:['sentry'],turret:['tracker'] },
  8: { drone:['fork','anchor'],walker:['sentry','vanguard'] },
  9: { drone:['sail','anchor'],walker:['sentry'] },
  10:{ drone:['dart','fork','anchor'],walker:['vanguard'] },
  12:{ drone:['sail','anchor','dart'],walker:['vanguard','sentry'],turret:['fan'] },
  13:{ drone:['sail','fork','dart'],walker:['vanguard'],turret:['fan','tracker'] },
  14:{ drone:['fork','anchor','sail'],walker:['sentry','vanguard'],turret:['tracker'] },
  17:{ drone:['fork','dart','anchor'],walker:['vanguard','sentry'],turret:['tracker','fan'] },
  18:{ drone:['anchor','fork','sail'],walker:['sentry','vanguard'],turret:['fan','tracker'] }
};

export function patrolRole(mission,phase,wave,slot,kind){
  if(!Number.isInteger(slot)||slot<0)return null;
  const roles=patrols[mission]?.[kind];
  if(!roles)return null;
  return roles[(phase+wave+slot)%roles.length];
}

export function walkerRange(role,relay){
  if(relay)return 9;
  return role==='sentry'?11:role==='vanguard'?5.5:8;
}

// Pass a scratch vector. The controller still applies speed limits, steering
// damping, separation, knockback, cover and ground clearance after this.
export function droneSteering(out,e,dx,dz,distance){
  if(distance<1e-5)return out.set(0,0,0);
  let range=12,side=.7,pace=1;
  if(e.role==='dart'){
    // Cut in as the weapon recharges, peel away after firing.
    range=e.fireCd>1.25?14:8;
    side=.32;
  }else if(e.role==='sail'){
    // Wide sweeping flank. Close directly beyond firing range.
    range=14;side=distance>30?.48:1.45;
  }else if(e.role==='anchor'){
    // Long-range battery visibly brakes to line up its shot.
    range=19;side=.18;
    if(e.chargeWarn>0)pace=.08;
    else if(Math.abs(distance-range)<3)pace=.38;
  }else if(e.role==='fork'){
    // Alternate between a direct intercept and a lateral break.
    const cut=e.strafeT<1.25;
    range=cut?9:15;side=cut?.1:1.15;
  }
  if(e.targetRelay)range=11;
  const radial=distance>range+2?1:distance<range-3?-1:0;
  const lateral=side*e.strafeDir;
  const scale=pace/(distance*Math.hypot(radial,lateral));
  return out.set((dx*radial-dz*lateral)*scale,0,(dz*radial+dx*lateral)*scale);
}

// Three shots per burst for all emplacements. Fans sweep across the pilot's
// path, while trackers fire a spaced, alternating-barrel sequence.
export function turretShot(role,remaining){
  const index=2-remaining;
  if(role==='fan')return {barrel:index%2,offset:(index-1)*.105,interval:.16};
  if(role==='tracker')return {barrel:index%2,offset:0,interval:index===0?.28:.14};
  return {barrel:0,offset:0,interval:.14};
}
