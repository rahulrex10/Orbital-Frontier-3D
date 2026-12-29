// M08 native C01: retain the record, bypass moving deck security, reach Warden forecourt.
// C02/C03 and the strict native source receipt issuer remain authoritative.
import * as T from 'three';
export const M08_ACCESS_POINTS=Object.freeze({record:[-13,13],routeL:[-16,15],routeR:[13,13],crossL:[-18,-6],crossR:[18,-6],relayL:[-16,-15],relayR:[16,-15],exit:[0,-21]});
const issued=new WeakSet(),consumed=new WeakSet(),P=M08_ACCESS_POINTS;
export function m08AccessRequested(search,world,mi,pi,group){const q=new URLSearchParams(search);return mi===7&&pi===0&&group===0&&world?.chapterId==='M08.nocturneObservatoryDock'&&q.get('chapterWorlds')!=='0'&&q.get('m08StationAccess')!=='0'&&(q.get('qaMissionSelect')==='1'?(q.get('m08StationAccess')==='1'||q.get('chapterWorlds')==='1'||q.get('shatteredOrbitPreview')==='1'):(q.get('campaignProfile')==='production'&&q.get('m08StationAccess')==='1'));}
export function consumeM08AccessProof(proof,owner,token){if(!proof||!issued.has(proof)||consumed.has(proof)||proof.owner!==owner||owner.closed||proof.token!==token)return false;consumed.add(proof);return true;}
const grounded=h=>h?.grounded===true&&!h.flight&&h.deadT<0&&Math.abs(h.pos.y-.17)<.3;
const near=(h,p,r=1.5)=>grounded(h)&&Math.hypot(h.pos.x-p[0],h.pos.z-p[1])<r;
const sideKey=branch=>branch==='L'?'L':'R';
const R=.45,SX=1.45,SZ=1.15,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
// Exact swept capsule footprint against the moving rectangular floor scan.
// Transform both endpoints into scan-relative space and test its rounded
// rectangle Minkowski boundary, including the four real corner contacts.
export function scanFootprintContact(a,b){
 const dx=b.x-a.x,dz=b.z-a.z;
 const rect=(hx,hz)=>{let lo=0,hi=1;for(const [p,d,h]of [[a.x,dx,hx],[a.z,dz,hz]]){if(Math.abs(d)<1e-9){if(Math.abs(p)>h)return false;continue;}const u=(-h-p)/d,v=(h-p)/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)return false;}return true;};
 if(rect(SX+R,SZ)||rect(SX,SZ+R))return true;
 const len=dx*dx+dz*dz;for(const x of [-SX,SX])for(const z of [-SZ,SZ]){const t=len?clamp(((x-a.x)*dx+(z-a.z)*dz)/len,0,1):0;if(Math.hypot(a.x+dx*t-x,a.z+dz*t-z)<=R+1e-8)return true;}return false;
}
export class M08StationAccess{
 constructor(world,token){this.world=world;this.token=token;this.stage='record';this.branch=null;this.clock=0;this.action=false;this.awaitNeutral=false;this.paused=false;this.previous=null;this.crossed=false;this.detected=0;this.closed=false;this.proof=null;this.read=new Set();this.visual=null;try{this.visual=makeAccessVisual(world);this.visual.update(this);}catch(e){this.visual?.dispose();throw e;}}
 get targets(){return this.stage==='route'?[P.routeL,P.routeR]:[this.stage==='cross'?P['cross'+sideKey(this.branch)]:this.stage==='relay'?P['relay'+sideKey(this.branch)]:P[this.stage]].filter(Boolean);}
 get prompt(){return {record:'Read the original record at the south-west office console',route:'Jora’s offer is refused. Choose either physical service-access reader',cross:'Bypass the moving amber security scan on the chosen outside rail',relay:'Inspect the north relay to release the dock forecourt',exit:'Confirm access at the north vestibule · Warden Prime remains ahead'}[this.stage]||'Forecourt access established';}
 get scanX(){return (this.branch==='L'?-1:1)*(18+4*Math.sin(this.clock*Math.PI/2.2));}
 tick(dt,hero,action,token){if(this.closed||this.paused||this.proof||token!==this.token)return null;dt=Number.isFinite(dt)?Math.min(.1,Math.max(0,dt)):0;const pressed=!this.awaitNeutral&&!!action&&!this.action;if(this.awaitNeutral&&!action)this.awaitNeutral=false;this.action=!!action;
  if(this.stage==='record'&&pressed&&near(hero,P.record)){this.read.add('record');this.stage='route';}
  else if(this.stage==='route'&&pressed){const branch=near(hero,P.routeL)?'L':near(hero,P.routeR)?'R':null;if(branch){this.branch=branch;this.read.add('route'+branch);this.stage='cross';this.clock=0;this.previous={x:hero.pos.x,z:hero.pos.z,scanX:this.scanX};}}
  else if(this.stage==='cross'){
   this.clock+=dt;const p=hero.pos,sign=this.branch==='L'?-1:1,old=this.previous;
   const valid=grounded(hero)&&this.world.supports(p.x,p.z,.45)&&p.x*sign>10&&p.x*sign<26;
   const current={x:p.x-this.scanX,z:p.z+1},previous=old?{x:old.x-(old.scanX??this.scanX),z:old.z+1}:current;
   const inScan=valid&&scanFootprintContact(previous,current);
   if(inScan){this.detected++;this.crossed=false;this.previous=null;this.awaitNeutral=true;const reset=P['route'+this.branch];this.clock=0;this.visual.update(this);return {recover:[...reset]};}
   if(!valid){this.crossed=false;this.previous=null;}else{const continuous=old&&Math.hypot(p.x-old.x,p.z-old.z)<1.5;if(!continuous||p.z>=-1)this.crossed=false;if(continuous&&old.z>=-1&&p.z<-1)this.crossed=true;this.previous={x:p.x,z:p.z,scanX:this.scanX};}
   if(this.crossed&&near(hero,P['cross'+this.branch])){this.read.add('cross'+this.branch);this.stage='relay';}
  }else if(this.stage==='relay'&&pressed&&near(hero,P['relay'+this.branch])){this.read.add('relay'+this.branch);this.stage='exit';}
  else if(this.stage==='exit'&&pressed&&near(hero,P.exit)&&this.read.has('record')&&['route','cross','relay'].every(k=>this.read.has(k+this.branch))){this.proof=Object.freeze({owner:this,token,branch:this.branch,record:true,relay:true});issued.add(this.proof);this.visual.update(this);return {proof:this.proof};}
  this.visual.update(this);return null;
 }
 pause(){this.paused=true;this.awaitNeutral=true;this.pendingAction=false;}
 resume(){this.paused=false;this.awaitNeutral=true;this.pendingAction=false;}
 dispose(){if(this.closed)return;this.closed=true;this.visual?.dispose();}
}
function makeAccessVisual(w){const g=new T.Group();g.name='M08_StationSecurityReaders';const owned=new Set(),pads=new Map();const mat=c=>{const m=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.35,metalness:.24,roughness:.58});owned.add(m);return m;};const mesh=(geo,m,x,y,z)=>{owned.add(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o;};
 try{for(const [id,[x,z]] of Object.entries(P)){if(!w.supports(x,z,.8)||w.nav.clearance(x,z)<1.2)throw Error('M08 access anchor '+id);const m=mat(0x536878);const ring=mesh(new T.TorusGeometry(.65,.07,8,36),m,x,.265,z);ring.rotation.x=Math.PI/2;ring.name='M08_AccessReader_'+id;const plate=mesh(new T.CylinderGeometry(.44,.48,.07,12),m,x,.215,z);plate.name=ring.name+'_plate';pads.set(id,m);}
 const scanMat=new T.MeshBasicMaterial({color:0xe59b38,transparent:true,opacity:.55,depthWrite:false});owned.add(scanMat);const scan=mesh(new T.BoxGeometry(2.9,.012,2.3),scanMat,0,.205,-1);scan.name='M08_Actual_Security_Scan';scan.visible=false;
 const warning=mesh(new T.BoxGeometry(2.9,.045,.075),mat(0xe59b38),0,.235,-1);warning.name='M08_Actual_SecurityScan_Edge';warning.visible=false;
 function update(s){const selected=new Set(s.targets.map(p=>Object.keys(P).find(k=>P[k]===p)));for(const [k,m]of pads){const c=s.read.has(k)?0x53cba4:selected.has(k)?0xf5ce72:0x536878;m.color.setHex(c);m.emissive.setHex(c);}scan.visible=warning.visible=s.stage==='cross';scan.position.x=warning.position.x=s.scanX;}
 w.group.add(g);return{update,dispose(){try{g.removeFromParent();}catch{}for(const o of owned)try{o.dispose();}catch{}try{g.clear();}catch{}}};
 }catch(e){try{g.removeFromParent();}catch{}for(const o of owned)try{o.dispose();}catch{}try{g.clear();}catch{}throw e;}
}
