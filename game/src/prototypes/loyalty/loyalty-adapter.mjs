import {LoyaltyTransition,SOURCE,ART} from './loyalty-transition.mjs';
import {makeTrack,MERIDIAN,MODES,InputLatch,PIVOTS} from './dependencies/vehicle-controls.mjs';
export const FILES={
 bike:['AethelMagBike_base.glb','4f67f8a7938b89caa2700f5db43fcdfab176968766cc039f89e657484fbb9209'],
 kit:['meridian_modular_kit.glb','8f66086d36c2ef94e66fb2a90f1a66cd2920789c5701629ae9c2e2c7dd16517f'],
 ship:['Kestrel_base_v001.glb','b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4']
};
export function eligible(g={}){const r=g.sourceReceipt;return g.enabled===true&&g.hostAccepted===true&&g.missionIndex===7&&g.phaseIndex===2&&g.type==='crossing'&&g.mode==='race'&&typeof g.runId==='string'&&g.runId.length>0&&r?.mission==='M08'&&r.phaseIdx===1&&r.name===SOURCE.phases[1].name&&r.waveComplete===true&&r.bossComplete===true&&typeof r.id==='string'&&r.id.length>0;}
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
const buf=b=>b instanceof ArrayBuffer?b:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const collect=(root,set)=>root?.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){set.add(m);for(const v of Object.values(m))if(v?.isTexture)set.add(v);}});
const disposeOwned=resources=>{try{for(const r of resources)try{r.dispose?.();}catch{}}finally{resources.clear();}};
export class LoyaltySceneAdapter{
 constructor({THREE,scene,camera,gate,readAsset,parseGLB,borrowedAssets,timeoutMs=12000,reducedMotion=false,onAttach}){Object.assign(this,{T:THREE,scene,camera,gate,readAsset,parseGLB,borrowedAssets,timeoutMs,onAttach});this.sim=new LoyaltyTransition({runId:gate?.runId,reducedMotion});this.track=makeTrack();this.input=new InputLatch();this.owned=new Set();this.abort=new AbortController();this.state='idle';this.closed=false;this.ticket=null;this.acked=false;}
 async mount(){
  if(!eligible(this.gate)||this.state!=='idle')return {ok:false,fallback:true,reason:'ineligible source race / receipt'};
  this.state='loading';let timer,rejectAbort;const stop=new Promise((_,reject)=>{rejectAbort=()=>reject(Error('cancelled'));this.abort.signal.addEventListener('abort',rejectAbort,{once:true});timer=setTimeout(()=>reject(Error('timeout')),this.timeoutMs)});
  const load=async(key,[file,sum])=>{if(this.borrowedAssets?.[key])return [key,this.borrowedAssets[key].scene.clone(true)];const b=buf(await this.readAsset(file,this.abort.signal));if(this.closed)throw Error('cancelled');if(await hash(b)!==sum)throw Error('hash '+file);const g=await this.parseGLB(b,file);if(this.closed){const s=new Set();collect(g.scene,s);disposeOwned(s);throw Error('cancelled');}collect(g.scene,this.owned);return [key,g.scene]};
  try{const a=Object.fromEntries(await Promise.race([Promise.all(Object.entries(FILES).map(([k,f])=>load(k,f))),stop]));if(this.closed)throw Error('cancelled');const T=this.T,requireNode=(g,n)=>{const o=g.getObjectByName(n);if(!o)throw Error('missing '+n);return o;};
   for(const n of [ART.bikeRoot,ART.bikeSeat,ART.dismountLeft,ART.dismountRight,...PIVOTS.bike.spin,...PIVOTS.bike.steer])requireNode(a.bike,n);
   for(const n of [...ART.trackNodes,ART.rampNode,ART.dockNode])requireNode(a.kit,n);
   requireNode(a.ship,ART.kestrelRoot);requireNode(a.ship,ART.kestrelCockpit);
   this.root=new T.Group();this.root.name='M08_Optional_Loyalty_Prelude';this.road=new T.Group();this.park=new T.Group();this.departure=new T.Group();this.root.add(this.road,this.park,this.departure);
   const road= this.road;this.trackModules=[];
   const clone=(n)=>{const o=requireNode(a.kit,n).clone(true);o.position.set(0,0,0);return o;};
   for(const piece of this.track.pieces){const curved=piece.k!==0,len=curved?MERIDIAN.curveRadius*MERIDIAN.curveAngle:MERIDIAN.straightModule,count=Math.round(piece.len/len);for(let i=0;i<count;i++){const p=this.track.pose(piece.s+(i+.5)*len);const o=clone(curved?ART.trackNodes[1]:ART.trackNodes[0]);o.position.set(p.x,0,p.z);o.rotation.y=-p.heading;if(piece.k<0)o.scale.x*=-1;road.add(o);this.trackModules.push(o);}}
   const mesh=(geometry,color,parent,name)=>{const material=new T.MeshBasicMaterial({color});this.owned.add(geometry);this.owned.add(material);const o=new T.Mesh(geometry,material);o.name=name;parent.add(o);return o;};
   for(const c of this.track.checkpoints){const p=this.track.pose(c.s),r=mesh(new T.TorusGeometry(3.4,.055,5,30),0xb5ae8e,road,'checkpoint_'+c.id);r.position.set(p.x,3.3,p.z);r.rotation.y=-p.heading;}
   this.bike=new T.Group();this.bikeVisual=a.bike;this.bike.add(a.bike);this.root.add(this.bike);this.pivots={spin:PIVOTS.bike.spin.map(n=>requireNode(a.bike,n)),steer:PIVOTS.bike.steer.map(n=>requireNode(a.bike,n))};for(const p of [...this.pivots.spin,...this.pivots.steer])p.userData.baseQ=p.quaternion.clone();
   this.finish=this.track.pose(this.track.length);
   const park=this.park;park.position.set(this.finish.x,0,this.finish.z);park.rotation.y=-this.finish.heading;
   // Actual service bridge pieces, contiguous +/- 3.65m width, staged at local parking ramp.
   for(const z of [1.1,-3.15]){const o=clone(ART.rampNode);o.position.set(0,0,z);park.add(o);}
   const dock=clone(ART.dockNode);dock.position.set(0,0,-6.6);park.add(dock);
   this.marker=mesh(new T.TorusGeometry(ART.boardRadius,.07,5,24),0xd6bf86,park,'boarding_marker');this.marker.rotation.x=-Math.PI/2;this.marker.position.set(0,.4,-ART.rampTarget[1]);
   this.cursor=mesh(new T.SphereGeometry(.32,12,8),0xe6ddc8,park,'local_boarding_cursor');
   this.ship=new T.Group();const model=new T.Group();model.add(a.ship);model.rotation.y=Math.PI/2;this.ship.add(model);this.departure.add(this.ship);
   this.departure.position.set(this.finish.x,2,this.finish.z);this.departure.rotation.y=-this.finish.heading;
   for(const s of [8,18,28]){const r=mesh(new T.TorusGeometry(ART.departureAlignment,.06,5,36),0xd6bf86,this.departure,'departure_'+s);r.position.z=-s;}
   this.savedCamera=this.camera?{p:this.camera.position.clone(),q:this.camera.quaternion.clone()}:null;this.scene.add(this.root);this.onAttach?.(this.root);this.state='active';this.render();return {ok:true,group:this.root};
  }catch(e){this.close();return{ok:false,fallback:true,reason:e.message};}finally{clearTimeout(timer);this.abort.signal.removeEventListener('abort',rejectAbort);}
 }
 render(){if(this.state!=='active')return null;const T=this.T,s=this.sim.snapshot(),b=s.bike,stage=s.stage,ride=stage==='bike_route'||stage==='bike_parked',walk=stage==='walk_ramp',depart=stage==='dawn_departure'||stage==='source_flight_handoff';
  this.road.visible=ride;this.park.visible=stage==='bike_parked'||walk;this.departure.visible=depart;this.bike.visible=ride||walk;this.cursor.visible=walk;
  if(b){this.bike.position.set(b.x,b.y+MODES.bike.groundY,b.z);this.bike.rotation.y=-b.heading;this.bikeVisual.rotation.order='YXZ';this.bikeVisual.rotation.y=b.slip;this.bikeVisual.rotation.z=b.lean;for(const p of this.pivots.spin)p.quaternion.copy(p.userData.baseQ).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-b.wheel));for(const p of this.pivots.steer)p.quaternion.copy(p.userData.baseQ).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),b.steerVisual));}
  if(ride&&this.camera){const p=this.track.pose(b.progress,b.lateral);this.camera.position.set(p.x-Math.sin(p.heading)*8,p.y+4,p.z+Math.cos(p.heading)*8);this.camera.lookAt(p.x+Math.sin(p.heading)*8,p.y+1,p.z-Math.cos(p.heading)*8);}
  if(walk){this.cursor.position.set(s.walkX,.65,-s.walkY);if(this.camera){this.root.updateMatrixWorld(true);this.camera.position.copy(this.park.localToWorld(new T.Vector3(0,10,8)));this.camera.lookAt(this.park.localToWorld(new T.Vector3(0,0,-3)));}}
  if(depart){this.ship.position.set(s.flightX,s.flightY,-s.flightS);if(this.camera){this.root.updateMatrixWorld(true);this.camera.position.copy(this.departure.localToWorld(new T.Vector3(s.flightX,s.flightY+4,-s.flightS+12)));this.camera.lookAt(this.departure.localToWorld(new T.Vector3(s.flightX,s.flightY,-s.flightS-15)));}}
  if(s.done&&!this.ticket)this.ticket=Object.freeze({id:this.gate.runId+':M08:bike-prelude',sourcePhaseIndex:2,sourceMode:'race',sourceLabel:SOURCE.phases[2].label,currencyDelta:0,completeSourcePhase:false,resumeOriginalPhase:true,provisionalBikeBranch:s.bikeBranch,requiresHostAcceptance:true});
  return {...s,result:undefined,localOnly:true};
 }
 step(dt,input=this.input.sample()){if(this.state!=='active')return null;this.sim.advance(dt,input);if(this.sim.state.stage==='source_warden_handoff')this.sim.acceptSourceWardenReceipt(this.gate.sourceReceipt);return this.render();}
 pause(v=true){this.input.clear();return this.sim.setPaused(v);}
 retry(reason='manual checkpoint retry'){this.input.clear();return this.sim.recover(reason);}
 setReducedMotion(v){this.sim.setReducedMotion(v);return this.render();}
 peekHandoff(){return this.acked?null:this.ticket;}
 acknowledge(id){if(this.acked||!this.ticket||id!==this.ticket.id)return false;this.acked=true;return true;}
 close(){if(this.closed)return;this.closed=true;try{for(const release of [()=>this.abort.abort(),()=>this.input.clear(),()=>this.root?.removeFromParent(),()=>{if(this.savedCamera&&this.camera){this.camera.position.copy(this.savedCamera.p);this.camera.quaternion.copy(this.savedCamera.q);}}])try{release();}catch{}}finally{disposeOwned(this.owned);this.state='closed';}}
}
