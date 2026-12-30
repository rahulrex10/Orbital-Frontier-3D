import * as T from 'three';

// Borrow the chapter's actual meshes. These structures flank the flight envelope,
// never cross it. Materials and geometry remain owned by the chapter loader.
export function flightArchitecture(sim, nodes) {
  const parts=[];
  if (!sim.sector || !nodes) return parts;
  function place(name, x, y, s, width, height, depth, turn=0) {
    const original=nodes[name];
    if (!original) return;
    const model=original.clone(true);
    model.position.set(0,0,0);
    model.rotation.set(0,turn,0);
    model.visible=true;
    model.updateMatrix();
    const box=new T.Box3().setFromObject(model);
    const size=box.getSize(new T.Vector3());
    if (Math.min(size.x,size.y,size.z)<.001) return;
    model.position.sub(box.getCenter(new T.Vector3()));
    model.updateMatrix();
    const section=new T.Group();
    section.name=sim.sector.name+' / '+name;
    section.scale.set(width/size.x,height/size.y,depth/size.z);
    section.add(model);
    section.position.set(x,y,-s);
    parts.push(section);
  }

  for (let i=0,s=10;s<sim.courseLen+60;i++,s+=sim.mode==='transit'?36:48) {
    // Later routes reuse their own named meshes rather than the opening
    // mode's kit. Leave the whole steering envelope clear in both axes.
    if (sim.route===8) {
      const side=i%2?1:-1;
      place('P_LumenLedgeRock',side*42,-15,s,30,24,36,i*.62);
      place('P_LumenCrystalSpire_030',-side*35,-8,s+15,14,30+(i%3)*8,14,i*.4);
      if (i===2 || i===8) {
        place(i===2?'P_LumenColdMoon':'P_LumenWarmMoon',side*81,24,s+90,68,68,68);
      }
      if(i%3===1)place('P_LumenCrystalCluster',0,-24,s,36,12,22,i*.8);
      continue;
    }
    if (sim.route===10) {
      const side=i%2?1:-1;
      place('P_MasswrightOrbitStone_0'+(i%5+1),side*46,9*Math.sin(i),s,26,24,28,i*.55);
      place('Playable_Ledge_0'+(i%3),-side*38,-16,s+14,17,12,39,i*.28);
      if(i%4===0) {
        place('Anchor_1',-38,3,s,12,44,13);
        place('Anchor_2',38,3,s,12,44,13,Math.PI);
      }
      continue;
    }
    if (sim.route===12) {
      const side=i%2?1:-1;
      place('P_LumenCrystalTerrace',side*41,-14,s,25,19,45,i*.4);
      place('P_LumenPrismPylon',side*33,0,s,8,39,10);
      if(i%3===1)place('P_MeridianSkywayTruss',0,22,s,77,8,8);
      if(i%4===2)place('P_LumenCrystalCluster',-side*38,1,s,19,32,18,i*.74);
      continue;
    }
    switch (sim.mode) {
      case 'transit':
        // Ribbed launch channel with open stretches between docking bays.
        for (const side of [-1,1]) {
          place('P_MeridianTrackSupport',side*29,-6,s,12,38,14);
          place('P_MeridianSkywayTruss',side*27,13,s,9,7,36,Math.PI/2);
        }
        if (i%3!==2) place('P_MeridianStationRib',0,24,s,62,17,7);
        place('P_MeridianServiceBridge',0,-16,s,62,4,36);
        break;
      case 'race':
        // Stagger the two banks so the ravine follows the slalom.
        for (const side of [-1,1]) {
          const bend=side*7*Math.sin(i*1.8);
          place(side<0?'P_CanyonCliff_A':'P_CanyonCliff_B',side*(50+bend),
            -9+bend,s+side*11,34,63+2*bend,61,i*.74);
        }
        if (i%4===1) place('P_CanyonArch',0,31,s,90,31,17);
        break;
      case 'escort':
        place('P_RetainingWall',0,-19,s,51,6,48);
        for (const side of [-1,1]) {
          place('P_RailSegment',side*10,-14,s,6,2,48);
          place('P_StoneParapet',side*25,-9,s,5,15,48);
        }
        if (i%3===1) place('P_TerraceBridge',0,23,s,64,16,12);
        break;
      case 'dogfight':
        for (const side of [-1,1]) {
          const height=55+36*Math.sin(i*2+side);
          place('P_MeridianCitySpire',side*39,height/2-34,s+side*10,21,height,23,i*.2);
          place('P_MeridianCityHall',side*59,-5,s-side*13,32,38,42);
        }
        if (i%3===0) place('P_MeridianSkywayTruss',0,-22,s,85,8,12);
        break;
    }
  }
  return parts;
}
