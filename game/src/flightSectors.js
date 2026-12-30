// X/Y in the flight simulation's local frame. Keep each mode’s longitudinal
// timing, boost/finish markers and scoring. Flight training uses its own layout.
const sectors = {
  0: { mode:'transit', name:'DOCK THREE', horizon:0x465988, zenith:0x101834,
    lane:[[0,0],[4,2],[8,5],[9,4],[3,1],[-6,-2],[-10,-3],[-6,-1],[0,1]] },
  1: { mode:'race', name:'SUNSTONE NARROWS', horizon:0xe7a571, zenith:0x662840,
    lane:[[-3,0],[-7,-2],[3,1],[9,4],[4,2],[-6,-2],[-11,0],[-2,4],[8,5],[11,0],[4,-4],[-7,-5],[-10,0],[0,3]] },
  2: { mode:'escort', name:'ATLAS FREIGHT LINE', horizon:0x89baba, zenith:0x12344a,
    lane:[[3,-2],[-3,-2],[-10,1],[-7,0],[0,-2],[7,-3],[10,1],[5,3],[-4,2],[-6,-1],[0,0]] },
  4: { mode:'dogfight', name:'MERIDIAN HIGHRISE', horizon:0xc96872, zenith:0x331746,
    lane:[[3,3],[8,6],[12,1],[5,-5],[-3,-7],[-11,-2],[-8,6],[1,8],[9,3],[0,-2]] },
  8: { mode:'transit', name:'LUNAR LIMB', horizon:0x395474, zenith:0x0c0e32, quiet:true,
    sky:{nebula:0x7199dd,rock:0x526484,gateBase:0xb3f4ff},
    lane:[[-4,1],[-9,4],[-6,6],[3,4],[8,0],[6,-4],[-3,-5],[-7,0],[0,3]] },
  10: { mode:'dogfight', name:'ANCHOR FRACTURE', horizon:0x462e42, zenith:0x120e29,
    sky:{nebula:0xb15c42,light:0xffdfa9,rock:0x74584b,planetTint:0xf29a58,gateBase:0xffc367},
    lane:[[-3,1],[-8,-4],[-10,-5],[-2,0],[7,6],[11,2],[7,-3],[0,-5],[-9,0],[-4,4]] },
  12: { mode:'race', name:'CRYSTAL SPUR', horizon:0x436795, zenith:0x251a59,
    sky:{nebula:0xb077fa,rock:0x545083,planetTint:0x936ee6,ringColor:0xffc7ef},
    lane:[[2,-1],[7,-3],[10,1],[2,5],[-6,6],[-12,1],[-7,-4],[1,-6],[9,-2],[6,4],[-2,6],[-9,2],[-4,-3],[0,0]] }
};

export function applyFlightSector(sim) {
  const sector = sectors[sim.route];
  if (!sector || sector.mode !== sim.mode || sector.lane.length !== sim.gates.length) return;
  sim.sector = sector;
  sim.gates.forEach((gate,i) => { [gate.x,gate.y] = sector.lane[i]; });
}
