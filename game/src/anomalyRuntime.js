/** Fictional optional M05 arcade approach, not real-world astrophysics. */
import * as T from 'three';
import {RelayAnomalyFlight,CFG,clamp} from './prototypes/anomaly/anomaly-flight.mjs';
export const ANOMALY_ASSET_PINS=Object.freeze({
 'm05_relay_anomaly.glb':{bytes:585280,sha256:'480e91913bf98d2a7524e6db758dcef8b3082f1624140998c9b1e1307c6f7a6b'},
 'm05_safe_boundary.glb':{bytes:121988,sha256:'a621a8045fae1041ddf937d74c640467050515fdf9289b0c46d568098c2d0dcf'},
 'm01_dock_kestrel.glb':{bytes:44844,sha256:'b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4'},
 'm05_freighter.glb':{bytes:300268,sha256:'3386aec9464eaff72f1f1ad84c3c309430ae658aa949024554f03da9d0061549'},
 'm05_shuttle.glb':{bytes:99108,sha256:'74f21c1ff5e12622f9761653f22f077eaa46a9c5d3d8bd0e31de208a21c80dcf'}
});
export async function loadAnomalyAssets({fetchAsset,loader,subtle=globalThis.crypto?.subtle}){
 if(!subtle)throw Error('M05 asset SHA unavailable');
 const results=await Promise.all(Object.entries(ANOMALY_ASSET_PINS).map(async([name,pin])=>{
  const raw=await fetchAsset(name),bytes=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
  if(bytes.byteLength!==pin.bytes)throw Error('M05 asset size '+name);
  const digest=Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
  if(digest!==pin.sha256)throw Error('M05 asset SHA '+name);
  const g=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  if(!g?.scene)throw Error('M05 asset scene '+name);return g;
 }));
 if(results[0].animations.length!==2)throw Error('M05 anomaly original clip mismatch');
 return {anomaly:results[0],boundary:results[1],player:results[2],convoy:results[3],shuttle:results[4]};
}
export function m05PhaseReceipt(mi,pi,outcome){
 if(mi!==4||pi!==0||outcome?.id!=='ch05_timestamp'||!['broadcast_raw','sealed_vault'].includes(outcome.flag))return null;
 return Object.freeze({phase:'M05.C01',choiceId:outcome.id,flag:outcome.flag});
}
export function canStartAnomalyTrial(search,mi,pi,type,mode,assets,receipt){
 return new URLSearchParams(search).get('m05Anomaly')==='1'&&mi===4&&pi===1&&type==='crossing'&&mode==='dogfight'&&!!assets&&receipt?.phase==='M05.C01'&&receipt.choiceId==='ch05_timestamp'&&['broadcast_raw','sealed_vault'].includes(receipt.flag);
}
export function anomalyInput(input){
 const has=k=>input.pressed?.has(k)??false,slow=!!input.aim,fast=!!input.firing;
 return {x:clamp(Number.isFinite(input.moveX)?input.moveX:0,-1,1),y:clamp(Number.isFinite(input.moveY)?input.moveY:0,-1,1),throttle:slow?.12:fast?1:.55,lane:has('lock')?'left':has('melee')?'right':null,skip:has('dash'),pause:has('pause'),held:slow||fast||!!input.heavyHeld||!!input.padHeavy};
}
const neutral=c=>!c.skip&&!c.pause&&!c.lane&&!c.held&&Math.abs(c.x)<.12&&Math.abs(c.y)<.12;
export class AnomalyTrialController {
 constructor({runToken,receipt,opts,reducedMotion=false}){
  if(!Number.isInteger(runToken)||!canStartAnomalyTrial('?m05Anomaly=1',4,1,'crossing','dogfight',{},receipt))throw Error('M05 receipt missing');
  this.token=runToken;this.receipt=receipt;this.opts={...opts};this.sim=new RelayAnomalyFlight({runId:'campaign-local-'+runToken,reducedMotion});this.awaitNeutral=true;this.departure=null;this.delivered=false;
 }
 pause(){this.sim.setPaused(true);this.awaitNeutral=true;}
 resume(){this.sim.setPaused(false);this.awaitNeutral=true;}
 retry(){this.resume();this.sim.recover('Optional approach retry');this.departure=null;}
 tick(dt,c,token,reducedMotion=false){
  if(token!==this.token||this.sim.paused||this.delivered)return null;
  this.sim.setReducedMotion(reducedMotion);
  if(this.awaitNeutral){if(neutral(c))this.awaitNeutral=false;return null;}
  if(this.departure){if(neutral(c)){this.delivered=true;return {kind:'source-dogfight-handoff',reason:this.departure,opts:{...this.opts},currencyDelta:0};}return null;}
  if(c.skip){this.departure='explicit optional skip';return null;}
  if(c.lane)this.sim.chooseLane(c.lane);
  this.sim.advance(Math.min(.05,Math.max(0,Number.isFinite(dt)?dt:0)),{x:c.x,y:c.y,throttle:c.throttle});
  if(this.sim.state.done&&this.sim.state.won)this.departure='relay safe passage';
  return null;
 }
 snapshot(){return {...this.sim.snapshot(),sourceChoice:this.receipt.flag,releaseControls:!!this.departure||this.awaitNeutral};}
}
export function makeAnomalyView(assets){
 const scene=new T.Scene();scene.background=new T.Color('#0c1622');const camera=new T.PerspectiveCamera(72,1,.1,380);
 scene.add(new T.HemisphereLight(0xdde6ee,0x293a47,2.2));
 const sun=new T.DirectionalLight(0xffd9a9,2.9),fill=new T.DirectionalLight(0x9dbbd9,1.05);sun.position.set(30,40,18);fill.position.set(-20,8,-56);scene.add(sun,fill);
 const a=assets.anomaly.scene.clone(true),b=assets.boundary.scene.clone(true);a.position.set(0,0,-CFG.centerS);b.position.copy(a.position);scene.add(a,b);
 const mixer=new T.AnimationMixer(a);for(const clip of assets.anomaly.animations)mixer.clipAction(clip).play();
 const group=(g,radius)=>{const child=g.scene.clone(true),size=new T.Box3().setFromObject(child,true).getSize(new T.Vector3()),outer=new T.Group(),content=new T.Group();content.add(child);content.rotation.y=Math.PI/2;content.scale.setScalar(radius*2/size.length());outer.add(content);scene.add(outer);return outer;};
 const player=group(assets.player,CFG.shipR),convoy=group(assets.convoy,2.5),shuttle=group(assets.shuttle,1.6);
 const owned=[],markerGroups={};
 function route(lane,color){const side=lane==='left'?-1:1,markers=[];for(const s of [55,78,111,145,174,199]){const geo=new T.TorusGeometry(s===199?8:4,.085,5,44),mat=new T.MeshBasicMaterial({color,transparent:true,opacity:.8}),mesh=new T.Mesh(geo,mat);mesh.position.set(side*CFG.laneX,0,-s);scene.add(mesh);markers.push(mesh);owned.push(geo,mat);}markerGroups[lane]=markers;}
 route('left',0x7eb7ad);route('right',0xc5a776);
 const stars=[];let seed=471;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<520;i++)stars.push((rand()-.5)*280,(rand()-.5)*145,-rand()*380);
 const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),mat=new T.PointsMaterial({color:0x8399ad,size:.18,transparent:true,opacity:.7});scene.add(new T.Points(geo,mat));owned.push(geo,mat);
 let disposed=false;const setPos=(o,p)=>o.position.set(p.x,p.y,-p.s);
 return {scene,camera,player,convoy,shuttle,a,b,mixer,pose(s,aspect){
  if(disposed)return;setPos(player,s);setPos(convoy,s.convoy);setPos(shuttle,s.shuttle);shuttle.visible=s.shuttleStatus!=='missed';
  player.rotation.z=s.reducedMotion?0:-s.vx*.025;player.rotation.x=s.reducedMotion?0:-s.vy*.018;
  for(const lane of ['left','right'])for(const m of markerGroups[lane])m.material.opacity=s.lane===lane?.85:.24;
  if(!s.reducedMotion)mixer.setTime(s.t*.08);else mixer.setTime(0);
  camera.position.set(s.x*.75,s.y+9,-s.s+19);camera.lookAt(s.x*.62,s.y,-s.s-44);camera.aspect=aspect>0?aspect:1;camera.updateProjectionMatrix();
 },dispose(){if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(a);scene.clear();for(const r of owned)r.dispose();}};
}
