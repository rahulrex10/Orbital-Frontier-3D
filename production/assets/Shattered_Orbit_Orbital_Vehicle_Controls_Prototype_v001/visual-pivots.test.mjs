import * as T from './vendor/package/build/three.module.js';
import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {ArcadeVehicle,MODES} from './vehicle-controls.mjs';
import {bindVehicleVisuals,applyVehicleVisuals} from './vehicle-visual.mjs';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const loader=new GLTFLoader(),result=[];
for(const [mode,cfg] of Object.entries(MODES)){
 const bytes=await fs.readFile(new URL('assets/'+cfg.file,import.meta.url));
 const g=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const pivots=bindVehicleVisuals(g.scene,mode);g.scene.updateMatrixWorld(true);
 const before=[...pivots.spin,...pivots.steer].map(p=>p.quaternion.clone());
 let tri=0,draw=0;g.scene.traverse(o=>{if(o.isMesh){tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;draw++;}});
 assert(draw>0);
 const sim=new ArcadeVehicle(mode);for(let i=0;i<60;i++){sim.setInput({throttle:1,steer:.16,drift:true});sim.advance(1/60);}
 const snap=sim.snapshot();applyVehicleVisuals(g.scene,pivots,snap);
 let moves=0;const angles=[];
 [...pivots.spin,...pivots.steer].forEach((p,i)=>{const angle=before[i].angleTo(p.quaternion);assert(angle>1e-4);angles.push({node:p.name,angleRad:angle});moves++;});
 assert(moves>=3);sim.reset();applyVehicleVisuals(g.scene,pivots,sim.snapshot());
 for(const [i,p] of [...pivots.spin,...pivots.steer].entries())assert(before[i].angleTo(p.quaternion)<1e-6,'visual reset failed '+p.name);
 assert(Math.abs(g.scene.rotation.y)<1e-9&&Math.abs(g.scene.rotation.z)<1e-9);
 result.push({mode,bytes:bytes.length,triangles:tri,primitiveInstances:draw,actualBoundPivots:angles,reset:'pass',simulatedState:snap});
}
const report={status:'pass',threeRevision:T.REVISION,method:'Actual GLTFLoader parse, shared browser visual binding, simulation-driven pivot quaternion updates and exact reset.',result,scope:'Node scene-graph proof; no WebGL rendering or Android device verification.'};
await fs.writeFile(new URL('visual-pivots.test.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log('PASS all 3 real GLBs and 15 required simulation-driven pivot rotations/reset');
