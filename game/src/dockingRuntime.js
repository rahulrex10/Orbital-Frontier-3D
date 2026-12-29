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
  let z=19-10*s.approachMark/100;if(['match','latch','memory-optional','memory','depart-ready'].includes(s.stage))z=8.3;if(s.stage==='source-transit')z=17;
  shipGroup.position.copy(center).add(new T.Vector3(s.xMark*.025,s.yMark*.025,z-3));if(s.stage==='match')shipGroup.position.z+=s.matchMark*.014;
  shipGroup.rotation.z=reduced?0:s.rollMark*Math.PI/180;const memory=s.stage==='memory';key.color.set(memory?0xffcb83:0xc3dbef);fill.color.set(memory?0xffd9ac:0x8bb9de);
  camera.position.copy(center).add(new T.Vector3(13,7,27));camera.lookAt(center.x,center.y+.4,center.z+6);
  camera.aspect=aspect>0?aspect:1;camera.updateProjectionMatrix();
 },dispose(){if(disposed)return;disposed=true;scene.clear();geo.dispose();mat.dispose();}};
}
export {files as DOCK_ASSET_PINS,SOURCE};
