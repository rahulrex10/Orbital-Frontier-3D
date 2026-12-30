// Native M04 objective replaces the mandatory sentry wave only in the QA native world.
// Source phase, route choice and settlement remain owned by game.js.
import * as T from 'three';
export const M04_GATE_POINTS=Object.freeze({beacon:[0,7],chart:[-10,3],relay1:[0,2],relayA:[-24,0],relayB:[8,-5],relay3:[0,-9],entry:[0,-12],exit:[0,-19]});
const point=(key)=>M04_GATE_POINTS[key];
const near=(h,[x,z],r=1.7)=>h?.grounded===true&&!h.flight&&h.deadT<0&&Math.abs(h.pos.y-.17)<.28&&Math.hypot(h.pos.x-x,h.pos.z-z)<r;
export function m04CalibrationRequested(search,world,mi,pi,group){const q=new URLSearchParams(search);return mi===3&&pi===0&&group===0&&world?.chapterId==='M04.prismGateCauseway'&&q.get('chapterWorlds')!=='0'&&q.get('m04GateCalibration')!=='0'&&(q.get('qaMissionSelect')==='1'?(q.get('m04GateCalibration')==='1'||q.get('chapterWorlds')==='1'||q.get('shatteredOrbitPreview')==='1'):(q.get('campaignProfile')==='production'&&q.get('m04GateCalibration')==='1'));}
export class M04GateCalibration{
 constructor(world,token){this.world=world;this.token=token;this.stage='beacon';this.branch=null;this.activated=new Set();this.open=false;this.clock=0;this.entered=false;this.crossed=false;this.previous=null;this.closed=false;this.done=false;this.action=false;this.visual=null;try{this.visual=makeMechanisms(world);this.visual.update(this);}catch(e){this.visual?.dispose();throw e;}}
 get choiceReady(){return this.stage==='choice';}
 get target(){return this.stage==='relay2'?point(this.branch==='A'?'relayA':'relayB'):this.stage==='gate'?point(this.entered?'exit':'entry'):point(this.stage);}
 get prompt(){return {beacon:'Inspect the old beacon — five stations are still transmitting',chart:'Compare the old and standard charts at the western reader',choice:'Commit the original route choice — walk to its marked deck before the timer expires',relay1:'Calibrate relay 1 · shared trunk',relay2:this.branch==='A'?'Calibrate relay 2 · old southern station spur':'Calibrate relay 2 · controlled standard lane',relay3:'Calibrate relay 3 · prism gate signal',gate:this.open?'GATE OPEN · cross the illuminated center aperture':'GATE CLOSED · wait for the visible shutter to lift'}[this.stage]||'Passage established';}
 tick(dt,hero,action,choice,token){if(this.closed||this.done||token!==this.token)return false;dt=Number.isFinite(dt)?Math.min(.1,Math.max(0,dt)):0;
  const pressed=!!action&&!this.action;this.action=!!action;
  if(this.stage==='choice'){if(choice==='kept_old_branch'||choice==='locked_standard'){this.branch=choice==='kept_old_branch'?'A':'B';this.stage='relay1';}}
  else if(this.stage==='gate'){
   this.clock+=dt;const p=hero.pos;const inThroat=Math.abs(p.x)<2.38&&p.z<-13.6&&p.z>-17.3&&p.y<2.47&&p.y+1.7>.17;
   // A body already inside the moving shutter path keeps it open. This is
   // purely collision safety; it never issues the directional entry receipt.
   this.open=this.clock%5<3.3||this.open&&inThroat;
   if(!hero.grounded||hero.flight||hero.deadT>=0){this.entered=false;this.crossed=false;}
   else if(this.open&&near(hero,point('entry'),1.45))this.entered=true;
   else if(this.entered&&(Math.abs(p.x)>1.45||p.z>-10.1)){this.entered=false;this.crossed=false;}
   if(this.entered&&this.open&&this.previous&&this.previous.z>=-15.5&&p.z<-15.5&&Math.hypot(p.x-this.previous.x,p.z-this.previous.z)<1.5)this.crossed=true;
   this.previous={x:p.x,z:p.z};
   if(this.entered&&this.crossed&&this.open&&near(hero,point('exit'),1.45)){this.done=true;this.visual.update(this);return true;}
  }else if(pressed&&near(hero,this.target)){
   this.activated.add(this.stage==='relay2'?(this.branch==='A'?'relayA':'relayB'):this.stage);
   this.stage={beacon:'chart',chart:'choice',relay1:'relay2',relay2:'relay3',relay3:'gate'}[this.stage];
   if(this.stage==='gate'){this.clock=3.3;this.open=false;}
  }
  this.visual.update(this);return false;
 }
 dispose(){if(this.closed)return;this.closed=true;this.visual?.dispose();}
}
function makeMechanisms(world){
 const group=new T.Group();group.name='M04_NativeChartGateMechanisms';const owned=new Set(),sockets=new Map(),relayBoxes=[];
 const mesh=(geometry,material,x,y,z)=>{owned.add(geometry);owned.add(material);const o=new T.Mesh(geometry,material);o.position.set(x,y,z);group.add(o);return o;};
 const mat=color=>new T.MeshStandardMaterial({color,metalness:.35,roughness:.48,emissive:color,emissiveIntensity:.26});
 try{
 // Flush readers form interactive extensions of the existing physical Lumen pylons.
 // They do not replace the source gate assembly or create invisible standing volumes.
 for(const key of ['beacon','chart','relay1','relayA','relayB','relay3']){const [x,z]=point(key);if(world.nav.clearance(x,z)<1.2)throw Error('M04 socket clearance '+key);const m=mat(0x546d79);const ring=mesh(new T.TorusGeometry(.67,.065,8,36),m,x,.25,z);ring.rotation.x=Math.PI/2;const plate=mesh(new T.CylinderGeometry(.47,.52,.09,16),m,x,.215,z);ring.name='M04_Reader_'+key;plate.name=ring.name+'_plate';sockets.set(key,m);}
 for(const key of ['relay1','relayA','relayB','relay3']){const [x,z]=point(key);const dx=key==='relayA'?0:1.6,dz=key==='relayA'?1.6:0;const r=world.m04RelayTemplate?.clone(true);if(!r)throw Error('M04 authored relay missing');r.position.set(x+dx,.17,z+dz);r.scale.multiplyScalar(.5);r.name='M04_AuthoredRelay_'+key;r.updateMatrixWorld(true);const b=new T.Box3().setFromObject(r,true);if(world.nav.clearance(x+dx,z+dz)<.55)throw Error('M04 relay placement '+key);group.add(r);relayBoxes.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y});}
 const shutterMat=mat(0xbd7952),bodyMat=mat(0x263e4b),shutter=mesh(new T.BoxGeometry(3.86,2.3,.21),bodyMat,0,1.32,-15.5);shutter.name='M04_Physical_Prism_Shutter';
 const detail=(geo,m,x,y,z)=>{const o=mesh(geo,m,x,y,z);shutter.add(o);return o;};
 // Recessed metal slats, brass frame and the actual amber/green timing strip
 // stay inside the collision footprint of the moving shutter.
 for(const x of [-1.87,1.87])detail(new T.BoxGeometry(.12,2.3,.25),shutterMat,x,0,0);
 for(const y of [-1.09,1.09])detail(new T.BoxGeometry(3.74,.12,.25),shutterMat,0,y,0);
 const ribMat=mat(0x55717e);for(const x of [-1.24,-.62,0,.62,1.24])detail(new T.BoxGeometry(.048,2.04,.25),ribMat,x,0,0);
 detail(new T.BoxGeometry(2.85,.085,.26),shutterMat,0,0,0);
 const box={minX:-1.93,maxX:1.93,minZ:-15.63,maxZ:-15.37,top:2.47,m04Shutter:true};
 const raised={...box,bottom:2.7,top:5,m04RaisedShutter:true};let mode=null,closed=false;
 const detachBox=(list,b)=>{const i=list.indexOf(b);if(i>=0)list.splice(i,1);};
 const setClosed=value=>{if(value===mode)return;mode=value;detachBox(world.boxes,box);detachBox(world.overhead,raised);if(value===true)world.boxes.push(box);else if(value===false)world.overhead.push(raised);world.nav.invalidate();};
 const update=s=>{const key=s.stage==='relay2'?(s.branch==='A'?'relayA':'relayB'):s.stage;for(const [id,m]of sockets){const c=id===key?0xf9d786:(s.activated.has(id)?0x55cca6:0x546d79);m.color.setHex(c);m.emissive.setHex(c);}const open=s.stage==='gate'&&s.open;shutter.position.y=open?3.85:1.32;shutterMat.color.setHex(open?0x51cba4:0xbd7952);shutterMat.emissive.setHex(open?0x51cba4:0xbd7952);setClosed(!open);};
 world.boxes.push(...relayBoxes);world.nav.invalidate();world.group.add(group);return {update,dispose(){if(closed)return;closed=true;try{setClosed(null);}catch{}for(const b of relayBoxes){const i=world.boxes.indexOf(b);if(i>=0)world.boxes.splice(i,1);}try{world.nav.invalidate();}catch{}try{group.removeFromParent();}catch{}for(const item of owned)try{item.dispose();}catch{}try{group.clear();}catch{}}};
 }catch(err){for(const b of relayBoxes){const i=world.boxes.indexOf(b);if(i>=0)world.boxes.splice(i,1);}try{world.nav.invalidate();}catch{}try{group.removeFromParent();}catch{}for(const item of owned)try{item.dispose();}catch{}try{group.clear();}catch{}throw err;}
}
