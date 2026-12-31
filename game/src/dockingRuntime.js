/** Local, optional fictional arcade docking before source M01 transit.
 * No physics/spacecraft guidance; no source currency, phase completion, save or real navigation writes. */
import * as T from 'three';
import {createDocking,dispatch,getIndicators,SOURCE} from './prototypes/docking/docking_state.mjs';
const files={
 'm01_dock_station.glb':{bytes:510524,sha256:'747df9ccf9077c9b6b1dda88b53ab3b35f8d2d5a10e08d047ac26d26a2b62bf1'},
 'm01_dock_kestrel.glb':{bytes:44844,sha256:'b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4'}
};
const collarNames=['DockCollar_120',...Array.from({length:6},(_,i)=>'P_MeridianDockLatch_'+(121+i))];
const center=new T.Vector3(-22,6.5,3),sign=v=>Number.isFinite(v)&&Math.abs(v)>.25?Math.sign(v):0;
export async function loadDockingAssets({fetchAsset,loader,subtle=globalThis.crypto?.subtle}){
 if(!subtle)throw Error('Dock asset SHA unavailable');
 const result=await Promise.all(Object.entries(files).map(async([name,pin])=>{
  const raw=await fetchAsset(name),bytes=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
  if(bytes.byteLength!==pin.bytes)throw Error('Dock asset size '+name);
  const digest=Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
  if(digest!==pin.sha256)throw Error('Dock asset SHA '+name);
  const g=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  if(!g?.scene)throw Error('Dock asset scene '+name);return g.scene;
 }));
 for(const name of collarNames)if(result[0].getObjectsByProperty('name',name).length!==1)throw Error('Dock collar anchor '+name);
 return {station:result[0],ship:result[1]};
}
export function canStartDockTrial(search,mi,pi,type,assets,receipts){
 return new URLSearchParams(search).get('m01Dock')==='1'&&mi===0&&pi===2&&type==='crossing'&&!!assets&&Array.isArray(receipts)&&receipts.length===2&&receipts.every((v,i)=>v===SOURCE.phases[i]);
}
export function recordDockSourcePhase(receipts,mi,pi){
 if(mi!==0||!Array.isArray(receipts)||pi!==receipts.length||pi>1)return receipts;
 return [...receipts,SOURCE.phases[pi]];
}
export const sourceElapsedDelta=(delta,activeDock)=>activeDock?0:delta;
export function dockInput(input){
 const has=k=>input.pressed?.has(k)??false;
 return {axes:{horizontal:sign(input.moveX),vertical:sign(input.moveY),roll:Number(!!(input.heavyHeld||input.padHeavy))-Number(!!input.aim),advance:Number(!!input.firing),match:sign(input.moveX)},confirm:has('confirm')||has('melee'),memorySkip:has('jump'),assist:has('lock'),skip:has('dash'),pause:has('pause')};
}
const neutral=c=>!c.confirm&&!c.memorySkip&&!c.assist&&!c.skip&&!c.pause&&Object.values(c.axes).every(v=>v===0);
export class DockTrialController{
 constructor({runToken,receipts,opts}){
  if(!Number.isInteger(runToken)||!Array.isArray(receipts)||receipts.length!==2||receipts.some((v,i)=>v!==SOURCE.phases[i]))throw Error('Dock source receipts missing');
  this.token=runToken;this.opts={...opts};this.state=createDocking('campaign-local-'+runToken);
  for(const id of receipts)this.act('SOURCE_PHASE_DONE',{id});
  this.remainder=0;this.departure=null;this.delivered=false;this.awaitNeutral=true;
 }
 act(type,extra={}){this.state=dispatch(this.state,{type,...extra});}
 pause(){this.act('PAUSE');this.awaitNeutral=true;this.remainder=0;}
 resume(){this.act('RESUME');this.awaitNeutral=true;this.remainder=0;}
 retry(){this.resume();this.act('FAIL_RETRY');this.departure=null;this.awaitNeutral=true;}
 tick(dt,c,token){
  if(token!==this.token||this.state.paused||this.delivered)return null;
  if(this.awaitNeutral){if(neutral(c))this.awaitNeutral=false;return null;}
  if(this.departure){if(neutral(c)){this.delivered=true;return {kind:'source-transit-handoff',reason:this.departure,opts:{...this.opts},currencyDelta:0};}return null;}
  if(c.skip){this.departure='explicit optional skip';this.act('INPUT',{axes:{horizontal:0,vertical:0,roll:0,advance:0,match:0}});return null;}
  if(c.assist)this.act('ASSIST',{enabled:!this.state.assist});
  if(c.confirm){const action={latch:'CONFIRM_LATCH','memory-optional':'SHOW_MEMORY',memory:'END_MEMORY','depart-ready':'UNLATCH_AND_DEPART',recover:'RECOVER'}[this.state.stage];if(action)this.act(action);}
  if(c.memorySkip&&this.state.stage==='memory-optional')this.act('SKIP_MEMORY');
  if(this.state.stage==='source-transit'){this.departure='departed';return null;}
  this.act('INPUT',{axes:c.axes});
  this.remainder+=Math.min(.05,Math.max(0,Number.isFinite(dt)?dt:0))*1000;
  const ms=Math.floor(this.remainder+1e-8);this.remainder-=ms;if(ms>0)this.act('TICK',{ms});
  // In untimed confirmation stages sub-step remainder has no gameplay meaning. Normalize it for deterministic refresh.
  if(!['approach','match','recover'].includes(this.state.stage)){this.remainder=0;this.state={...this.state,accumulatorMs:0};}
  return null;
 }
 indicators(){return {...getIndicators(this.state),releaseControls:!!this.departure||this.awaitNeutral};}
}
// Use the controller's own tolerances, including wraparound for the collar.
export function dockReadout(h,touch){
 const correction=(axis,minus,plus)=>axis.aligned?'OK':
  (axis.errorMarks>0?minus:plus)+' '+Math.abs(axis.errorMarks);
 const approach=h.stage==='approach',match=h.stage==='match';
 const instruction={
  approach:h.approach.ready?'Aligned · Hold Advance':'Centre the ship and match the roll',
  match:'Match the band · Hold centre',
  recover:'Off centre · Confirm to retry',
  latch:'Aligned · Confirm latch',
  'memory-optional':'Confirm to view Jora’s log or skip the log',
  memory:'Jora · “You brought the courier in without scraping a single plate.”',
  'depart-ready':'Confirm to unlatch and fly out'
 }[h.stage]??h.objective;
 const slide=axis=>correction(axis,'LEFT','RIGHT');
 // A diamond shows the signed error. The label gives the correction, even
 // when colour cues are unavailable. Rotation wraps at half a revolution.
 const rail=(axis,label,limit,span=100)=>({
  label,aligned:axis.aligned,offset:50+50*axis.errorMarks/span,band:100*limit/span
 });
 const rails=approach?[
  rail(h.horizontal,'H · '+slide(h.horizontal),8),
  rail(h.vertical,'V · '+correction(h.vertical,'DOWN','UP'),8),
  rail(h.rotation,'ROLL '+correction(h.rotation,'−','+'),10,180)
 ]:match?[rail(h.movement,slide(h.movement),6)]:[];
 const progress=approach?h.approach.mark+'%':match?
  'HOLD '+Math.floor(100*h.movement.stableTicks/h.movement.requiredTicks)+'%':'';
 const marks=rails.map(r=>r.label).concat(progress).join('   ·   ');
 const title=h.stage==='memory'?'ARCHIVE   /   EARLIER TRAINING':'DOCK THREE   /   '+(h.stage==='memory-optional'?'LOG':h.stage.replace('-ready','').toUpperCase());
 const keys=touch?'':(approach||match?'WASD steer · Fire advance · Aim/F roll · Q assist':'E confirm · Space skip log')+' · Shift skip dock';
 return {title,rails,progress,instruction:h.releaseControls?'Release controls to continue':instruction,marks,keys};
}
export function makeDockingView(assets){
 const scene=new T.Scene();scene.background=new T.Color(0x172833);scene.fog=new T.FogExp2(0x172833,.012);
 const camera=new T.PerspectiveCamera(50,1,.1,250);
 const station=assets.station.clone(true),ship=assets.ship.clone(true);scene.add(station);station.updateMatrixWorld(true);
 const collar=new T.Group();collar.position.copy(center);scene.add(collar);scene.updateMatrixWorld(true);
 for(const name of collarNames){const o=station.getObjectByName(name);if(!o)throw Error('Dock view lacks '+name);collar.attach(o);}
 const shipGroup=new T.Group(),nose=new T.Group();nose.rotation.y=Math.PI/2;nose.add(ship);shipGroup.add(nose);scene.add(shipGroup);
 const key=new T.DirectionalLight(0xc3dbef,2.7),fill=new T.DirectionalLight(0x8bb9de,1.4);
 key.position.set(-10,26,24);fill.position.set(-45,7,-14);scene.add(new T.HemisphereLight(0xc9e1ee,0x483e36,2.1),key,fill);
 const geo=new T.BufferGeometry().setFromPoints([new T.Vector3(-.5,0,0),new T.Vector3(.5,0,0),new T.Vector3(0,-.5,0),new T.Vector3(0,.5,0)]),mat=new T.LineBasicMaterial({color:0xe0c28b});
 const line=new T.LineSegments(geo,mat);line.position.copy(center).add(new T.Vector3(0,0,2.4));scene.add(line);
 let disposed=false;
 return {scene,camera,station,collar,shipGroup,pose(s,aspect,reduced=false){
  if(disposed)return;
  collar.rotation.z=reduced?0:s.collarMark*Math.PI/180;
  // Kestrel's local nose is at -3.10 and the latch faces are +2.46
  // from the collar. Keep the nose outside that plane while matching.
  const progress=s.approachMark/100, gap=5.6;
  // Reserve the last stretch for the matching band. The controller starts
  // match at 52 and accepts errors up to 6. Avoid a backward jump on entry.
  const clearance = error => Math.max(0,Math.abs(error)-6)*.014;
  const standOff = clearance(52);
  const z = s.stage==='approach'||s.stage==='recover'
    ? gap+standOff+(10.4-standOff)*(1-progress)
    : gap+(s.stage==='match'?clearance(s.matchMark):0);
  shipGroup.position.set(center.x+s.xMark*.025,center.y+s.yMark*.025,center.z+z);
  shipGroup.rotation.z=reduced?0:s.rollMark*Math.PI/180;
  const memory=s.stage==='memory';
  key.color.set(memory?0xffcb83:0xc3dbef);fill.color.set(memory?0xffd9ac:0x8bb9de);
  // Delay the orbit until the player has a clear straight-in sightline.
  // At capture, show nose-to-latch clearance in profile. The shot depends
  // only on the marks, so a pause, replay or archive cannot drift the camera.
  const u=reduced?0:Math.max(0,(progress-.22)/.78);
  const t=u*u*(3-2*u);
  camera.aspect=Number.isFinite(aspect)&&aspect>0?aspect:1;
  const portrait=camera.aspect<1;
  const edge=Math.max(Math.abs(s.xMark),Math.abs(s.yMark))/100;
  // Allow for a rolled wing at the outer stops. Keep a fixed lens in reduced motion.
  const aperture = reduced ? .58 : .455 + .085*edge + .75*Math.max(0,edge-.5)**2;
  camera.fov=2*Math.atan(aperture/Math.min(1,camera.aspect))*180/Math.PI;
  camera.position.set(center.x+13.4*t,center.y+2.5+2.2*t,center.z+35-20*t);
  camera.lookAt(center.x,center.y+(portrait?-.45:1.55),center.z+7-2.3*t);
  camera.updateProjectionMatrix();
 },dispose(){if(disposed)return;disposed=true;scene.clear();geo.dispose();mat.dispose();}};
}
export {files as DOCK_ASSET_PINS,SOURCE};
