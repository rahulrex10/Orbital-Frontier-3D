import * as T from './vendor/package/build/three.module.js';
import {PIVOTS} from './vehicle-controls.mjs';
const axes={x:new T.Vector3(1,0,0),y:new T.Vector3(0,1,0)},q=new T.Quaternion();
export function bindVehicleVisuals(scene,mode){
 const names=PIVOTS[mode];if(!names)throw Error('Unknown vehicle visual mode');
 const pivots={spin:names.spin.map(n=>scene.getObjectByName(n)),steer:names.steer.map(n=>scene.getObjectByName(n))};
 if([...pivots.spin,...pivots.steer].some(x=>!x))throw Error('Missing required v001 vehicle pivot');
 for(const x of [...pivots.spin,...pivots.steer])x.userData.baseQ=x.quaternion.clone();
 return pivots;
}
export function applyVehicleVisuals(scene,pivots,state){
 scene.rotation.order='YXZ';scene.rotation.y=state.slip;scene.rotation.z=state.lean;
 for(const x of pivots.spin)x.quaternion.copy(x.userData.baseQ).multiply(q.setFromAxisAngle(axes.x,-state.wheel));
 for(const x of pivots.steer)x.quaternion.copy(x.userData.baseQ).multiply(q.setFromAxisAngle(axes.y,state.steerVisual));
 scene.updateMatrixWorld(true);
}
