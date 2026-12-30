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
    lane:[[3,3],[8,6],[12,1],[5,-5],[-3,-7],[-11,-2],[-8,6],[1,8],[9,3],[0,-2]] }
};

export function applyFlightSector(sim) {
  const sector = sectors[sim.route];
  if (!sector || sector.mode !== sim.mode || sector.lane.length !== sim.gates.length) return;
  sim.sector = sector;
  sim.gates.forEach((gate,i) => { [gate.x,gate.y] = sector.lane[i]; });
}
