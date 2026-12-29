import {ConvoyChoiceFlight,MirrorAcePursuit,CONVOY_ROUTE,MIRROR_ROUTE,SOURCE} from './dependencies/mission-variants.mjs';
const specs={
 player:['Kestrel_base_v001.glb','b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4'],
 canyon:['m03_convoy_scene.glb','26cfd0c50169a44d2ddf1f36a5770d9df44cb188dac13522a9dc41816ebb7e19'],
 convoy:['Freighter_ArtBase_v001.glb','3386aec9464eaff72f1f1ad84c3c309430ae658aa949024554f03da9d0061549'],
 shuttle:['Shuttle_ArtBase_v001.glb','74f21c1ff5e12622f9761653f22f077eaa46a9c5d3d8bd0e31de208a21c80dcf'],
 crystals:['m13_m16_orbital_crystals_batched.glb','05fc943b6e11f59241a70b2614f9a2e2260ec144e229a3c15e5a6f2db36a1bd6'],
 modules:['lumen_modular_kit.glb','b1407d38f24eb40122ce3da8716bb0eff4a2d7447a222a1ff741d0a99afb246a'],
 echo:['RiftShip_base_v001.glb','f78fb3356ff258b8e0013cfdc7aaaaa78c8c5e0268c521366773af55e08d051a']
};
export const FILES=Object.freeze(specs);
export function eligible(g={}){return g.enabled===true&&g.hostAccepted===true&&g.phaseIndex===0&&g.type==='crossing'&&typeof g.runId==='string'&&g.runId.length>0&&((g.missionIndex===2&&g.mode==='escort')||(g.missionIndex===15&&g.mode==='dogfight'));}
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
const buf=b=>b instanceof ArrayBuffer?b:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const collect=(root,set)=>root?.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){set.add(m);for(const v of Object.values(m))if(v?.isTexture)set.add(v);}});
const disposeOwned=resources=>{try{for(const r of resources)try{r.dispose?.();}catch{}}finally{resources.clear();}};
export class MissionVariantAdapter {
 constructor({THREE,scene,camera,gate,readAsset,parseGLB,borrowedAssets,timeoutMs=12000,onAttach,reducedMotion=false}){
  Object.assign(this,{T:THREE,scene,camera,gate,readAsset,parseGLB,borrowedAssets,timeoutMs,onAttach});this.m3=gate?.missionIndex===2;this.sim=this.m3?new ConvoyChoiceFlight({runId:gate?.runId,reducedMotion}):new MirrorAcePursuit({runId:gate?.runId,reducedMotion});this.abort=new AbortController();this.owned=new Set();this.status='idle';this.closed=false;this.ticket=null;this.acked=false;
 }
 async mount(){
  if(!eligible(this.gate)||this.status!=='idle')return {ok:false,fallback:true,reason:'ineligible'};
  this.status='loading';let timer,rejectAbort;const stop=new Promise((_,reject)=>{rejectAbort=()=>reject(Error('cancelled'));this.abort.signal.addEventListener('abort',rejectAbort,{once:true});timer=setTimeout(()=>reject(Error('asset timeout')),this.timeoutMs);});
  const keys=this.m3?['player','canyon','convoy','shuttle']:['player','crystals','modules','echo'];
  const load=async key=>{if(this.borrowedAssets?.[key])return [key,this.borrowedAssets[key].scene.clone(true)];const [file,sum]=specs[key],bytes=buf(await this.readAsset(file,this.abort.signal));if(this.closed)throw Error('cancelled');if(await hash(bytes)!==sum)throw Error('digest mismatch '+file);const g=await this.parseGLB(bytes,file);if(this.closed){const s=new Set();collect(g.scene,s);disposeOwned(s);throw Error('cancelled');}collect(g.scene,this.owned);return [key,g.scene];};
  try{
   const a=Object.fromEntries(await Promise.race([Promise.all(keys.map(load)),stop]));if(this.closed)throw Error('cancelled');const T=this.T;
   this.root=new T.Group();this.root.name=this.m3?'M03_ConvoyPreview':'M16_MirrorPreview';this.flight=new T.Group();this.ground=new T.Group();this.root.add(this.flight,this.ground);
   const mesh=(geo,color,group,name)=>{const mat=new T.MeshBasicMaterial({color});this.owned.add(geo);this.owned.add(mat);const m=new T.Mesh(geo,mat);m.name=name;group.add(m);return m;};
   const ship=(key,rad,group)=>{const g=new T.Group(),c=new T.Group(),size=new T.Box3().setFromObject(a[key],true).getSize(new T.Vector3()).length();if(!size)throw Error('empty '+key);c.add(a[key]);c.rotation.y=Math.PI/2;c.scale.setScalar(rad*2/size);g.add(c);group.add(g);g.name='ship_'+key;return g;};
   const ring=(x,y,s,r,col,name,group=this.flight)=>{const m=mesh(new T.TorusGeometry(r,.11,6,36),col,group,name);m.position.set(x,y,-s);return m;};
   this.player=ship('player',.85,this.flight);
   this.obstacles=[];
   const obs=(o,shape)=>{const m=shape||mesh(new T.IcosahedronGeometry(o.r,1),0x7c6352,this.flight,o.id);m.name=o.id;m.position.set(o.x,o.y,-o.s);this.obstacles.push(m);};
   if(this.m3){
    if(!a.canyon.getObjectByName('Terminal_Interactable')||!a.canyon.getObjectByName('Manifest_Interactable'))throw Error('missing canyon anchors');
    // Authored environment backdrop below flight clearance; not collision mesh.
    a.canyon.position.set(0,-21,-85);this.flight.add(a.canyon);this.convoy=ship('convoy',2.5,this.flight);this.shuttle=ship('shuttle',1.6,this.ground);
    for(const o of CONVOY_ROUTE.obstacles)obs(o);
    for(const s of [25,48,88,108,145,176])for(const x of [-16,16])ring(x,1,s,4,0xb5ab78,'lane_'+x+'_'+s);
    this.zones={};for(const b of ['A','B']){const [x,y]=SOURCE.M03.choice['zone'+b];const z=ring(x,0,-y,3.8,b==='A'?0x72b4ad:0xccb083,'choice_'+b,this.ground);z.rotation.x=-Math.PI/2;this.zones[b]=z;}
    this.shuttle.position.set(-16,1,-4);this.relay=ring(0,0,0,CONVOY_ROUTE.relayRadius,0xd6ca96,'relay_sync',this.ground);this.relay.rotation.x=-Math.PI/2;
   }else{
    for(const n of ['P_LumenMirrorSplinter','P_LumenPrismGateRing','P_LumenMoonRock'])if(!a.modules.getObjectByName(n))throw Error('missing module '+n);
    a.crystals.position.set(0,-28,-125);this.flight.add(a.crystals);this.echo=ship('echo',.85,this.flight);this.gates={};
    for(const g of MIRROR_ROUTE.gates)this.gates[g.id]=ring(g.x,g.y,g.s,MIRROR_ROUTE.gateRadius,0x83d1ba,g.id);
    for(const o of MIRROR_ROUTE.obstacles){const source=a.modules.getObjectByName('P_LumenMirrorSplinter').clone(true);source.position.set(0,0,0);const b=new T.Box3().setFromObject(source,true),n=b.getSize(new T.Vector3()).length(),c=new T.Group();source.position.sub(b.getCenter(new T.Vector3()));c.add(source);c.scale.setScalar(2*o.r/n);this.flight.add(c);obs(o,c);ring(o.x,o.y,o.s,o.r,0xc08770,'warning_'+o.id);}
    const gate=a.modules.getObjectByName('P_LumenPrismGateRing').clone(true);gate.position.set(0,0,0);this.ground.add(gate);gate.position.set(-30,0,-30);this.exit=gate;
   }
   // Local overhead interaction markers, deliberately not a third-person character model.
   const slab=mesh(new T.PlaneGeometry(75,75),0x333b3b,this.ground,'interaction_plane');slab.rotation.x=-Math.PI/2;slab.position.set(0,-.2,-3);
   this.cursor=mesh(new T.SphereGeometry(.65,12,8),0xe2d8bf,this.ground,'local_interaction_cursor');
   this.savedCamera=this.camera?{p:this.camera.position.clone(),q:this.camera.quaternion.clone()}:null;this.scene.add(this.root);this.onAttach?.(this.root);this.status='active';this.render();return {ok:true,group:this.root};
  }catch(e){this.close();return {ok:false,fallback:true,reason:e.message};}finally{clearTimeout(timer);this.abort.signal.removeEventListener('abort',rejectAbort);}
 }
 render(){if(this.status!=='active')return null;const s=this.sim.snapshot(),isFlight=s.stage==='crossing'||s.stage==='mirror_pursuit';this.flight.visible=isFlight;this.ground.visible=!isFlight;
  if(isFlight){this.player.position.set(s.x,s.y,-s.s);this.player.rotation.z=s.reducedMotion?0:-s.vx*.025;this.player.rotation.x=s.reducedMotion?0:-s.vy*.018;if(this.m3)this.convoy.position.set(s.convoy.x,s.convoy.y,-s.convoy.s);else{this.echo.position.set(s.mirrorEcho.x,s.mirrorEcho.y,-s.mirrorEcho.s);for(const [id,o] of Object.entries(this.gates))o.material.color.setHex(s.opened.includes(id)?0x667d75:0x83d1ba);}if(this.camera){this.camera.position.set(s.x*.75,s.y+8,-s.s+19);this.camera.lookAt(s.x*.62,s.y,-s.s-40);}}
  else{this.cursor.position.set(s.x,.7,s.y);if(this.m3){this.shuttle.visible=s.stage==='choice'||s.flags.saved_shuttle;this.zones.A.visible=s.stage==='choice'||s.flags.saved_shuttle;this.zones.B.visible=s.stage==='choice'||s.flags.boosted_atlas;this.relay.visible=s.stage!=='choice';}if(this.camera){this.camera.position.set(s.x*.25,36,s.y*.25+24);this.camera.lookAt(s.x*.45,0,s.y*.45);}}
  if(s.done&&!this.ticket)this.ticket=Object.freeze({id:this.gate.runId+':'+s.mission+':preview',missionIndex:this.gate.missionIndex,sourcePhaseIndex:0,sourceMode:this.gate.mode,provisionalChoice:s.choice?.branch??null,provisionalCrew:s.crewSaved??s.crewProtected??0,currencyDelta:0,completeSourcePhase:false,resumeOriginalPhase:true,requiresHostAcceptance:true});
  return {...s,result:undefined,localOnly:true};
 }
 step(dt,input={}){if(this.status!=='active')return null;this.sim.advance(dt,input);return this.render();}
 pause(v=true){return this.sim.setPaused(v);}
 retry(reason='Manual checkpoint retry'){return this.sim.recover(reason);}
 setReducedMotion(v){this.sim.setReducedMotion(v);return this.render();}
 peekHandoff(){return this.acked?null:this.ticket;}
 acknowledge(id){if(this.acked||!this.ticket||this.ticket.id!==id)return false;this.acked=true;return true;}
 close(){if(this.closed)return;this.closed=true;try{for(const f of [()=>this.abort.abort(),()=>this.root?.removeFromParent(),()=>{if(this.savedCamera&&this.camera){this.camera.position.copy(this.savedCamera.p);this.camera.quaternion.copy(this.savedCamera.q);}}])try{f();}catch{}}finally{disposeOwned(this.owned);this.status='closed';}}
}
