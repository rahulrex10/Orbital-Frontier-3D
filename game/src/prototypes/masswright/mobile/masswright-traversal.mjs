// M11 low-gravity fictional game traversal, not real gravity or physical trajectory simulation.
export const FIXED_STEP=1/120;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),finite=Number.isFinite;
const norm=(x,z)=>{const a=finite(x)?x:0,b=finite(z)?z:0;const l=Math.max(1,Math.hypot(a,b));return [a/l,b/l]};
export const PHASES=Object.freeze({source:'M11.P01',entry:'M11.masswright_disembark',hop:'M11.masswright_hop_and_release',resolution:'M11.relay_open_after_restraint'});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function makeRoute(manifest){
 const records=manifest?.scene?.proxies?.filter(p=>/^COL_Ledge_0[0-3]$/.test(p.name))?.sort((a,b)=>a.name.localeCompare(b.name));
 if(!records||records.length!==4)throw Error('Expected four verified orbital ledge proxies');
 const ledges=records.map((p,i)=>{
  const [x,by,bz]=p.center_xyz_m,[w,d,h]=p.dimension_xyz_m;
  if(![x,by,bz,w,d,h].every(finite)||w<=1||d<=1||h<=0||p.rotation_z_rad!==0||!p.walkable)throw Error('Invalid ledge '+p.name);
  return {id:p.name,index:i,x,z:-by,y:bz+h/2,halfX:w/2,halfZ:d/2,visual:'Playable_Ledge_0'+i,anchor:i===1||i===2,required:i===1||i===2};
 });
 const centres=manifest.scene.route_centres_xyz_m;
 ledges.forEach((l,i)=>{const a=centres[i];if(Math.abs(l.x-a[0])>1e-6||Math.abs(l.z+a[1])>1e-6||Math.abs(l.y-a[2])>1e-6)throw Error('Mismatch route center '+l.id);});
 const links=ledges.slice(1).map((b,i)=>{
  const a=ledges[i],len=distance(a,b),duration=clamp(len/5.6,1.65,2.65);
  if(len>15.0||Math.abs(a.y-b.y)>1)throw Error('Unreachable source gap');
  return {from:i,to:i+1,centerDistance:len,duration,nominalSpeed:len/duration};
 });
 return {ledges,links,guardian:{x:ledges[3].x,y:ledges[3].y,z:ledges[3].z-1.4},radius:.32,source:'Orbital kit v001 ledge proxies; bridges deliberately omitted in hop variant.'};
}
export function insideLedge(l,p,r=.32){
 return Math.abs(p.x-l.x)<=l.halfX-r+1e-8&&Math.abs(p.z-l.z)<=l.halfZ-r+1e-8&&Math.abs(p.y-l.y)<=.03;
}
export class TraversalInput{
 constructor(){this.keys=new Set();this.ptr=new Map();this.pad=null;}
 key(k,down){if(down)this.keys.add(k);else this.keys.delete(k);}
 pointer(id,k,down){if(down)this.ptr.set(id,k);else this.ptr.delete(id);}
 setGamepad(p){this.pad=p?.connected===false?null:p;}
 clear(){this.keys.clear();this.ptr.clear();this.pad=null;}
 sample(){
  const on=(keys,act)=>keys.some(k=>this.keys.has(k))||[...this.ptr.values()].includes(act);
  let x=Number(on(['KeyD','ArrowRight'],'right'))-Number(on(['KeyA','ArrowLeft'],'left'));
  let z=Number(on(['KeyS','ArrowDown'],'down'))-Number(on(['KeyW','ArrowUp'],'up'));
  const a=this.pad;if(a){const ax=a.axes?.[0]||0,az=a.axes?.[1]||0;if(!x&&Math.abs(ax)>.15)x=ax;if(!z&&Math.abs(az)>.15)z=az;}
  const v=norm(x,z);return {x:v[0],z:v[1]};
 }
}
export class MasswrightTraversal{
 constructor(route,options={}){this.route=route;this.reducedMotion=!!options.reducedMotion;this.assist=options.assist!==false;this.resolution=!!options.resolution;this.reset();}
 reset(){
  this.current=0;this.selected=1;this.checkpoint=0;this.pos={...this.route.ledges[0]};this.pos={x:this.pos.x,y:this.pos.y,z:this.pos.z};
  this.state='grounded';this.paused=false;this.acc=0;this.elapsed=0;this.fieldTime=0;this.input={x:0,z:0};this.drift={x:0,z:0};this.flight=null;this.recoveryTimer=0;this.recoveries=0;this.activated=new Set();this.ledger=new Set();this.score=0;this.jetUsed=false;this.events=[];this.completed=false;this.scanned=new Set();this.guardianDialogue=0;this.thirdRelay=false;
 }
 clearInput(){this.input={x:0,z:0};}
 setInput(x=0,z=0){if(this.paused||this.state==='recovering'||this.state==='resolved'){this.clearInput();return;}const v=norm(x,z);this.input={x:v[0],z:v[1]};}
 setPaused(v){this.paused=!!v;this.acc=0;this.clearInput();}
 setReducedMotion(v){this.reducedMotion=!!v;}
 setAssist(v){this.assist=!!v;}
 event(type,data={}){this.events.push({type,time:this.elapsed,ledge:this.current,...data});if(this.events.length>128)this.events.shift();}
 takeEvents(){const e=this.events.slice();this.events.length=0;return e;}
 award(id,amount){if(this.ledger.has(id))return false;this.ledger.add(id);this.score+=amount;this.event('reward',{id,amount,score:this.score});return true;}
 neighbours(){return [this.current-1,this.current+1].filter(i=>i>=0&&i<this.route.ledges.length);}
 select(i){
  if(this.paused||this.state!=='grounded'||!this.neighbours().includes(i))return false;
  this.selected=i;this.event('selection',{target:i});return true;
 }
 // Selection stays fixed until player chooses another safe adjacent ledge. Field never invalidates it.
 startHop(){
  if(this.paused||this.state!=='grounded'||!this.neighbours().includes(this.selected))return false;
  if(this.selected>this.current&&this.route.ledges[this.current].required&&!this.activated.has(this.current)){this.event('interaction-needed');return false;}
  if(this.resolution&&this.selected>this.current&&this.current>0&&!this.fieldOpen){this.event('field-window-closed');return false;}
  const a=this.route.ledges[this.current],b=this.route.ledges[this.selected];
  const d=distance(a,b),duration=clamp(d/5.6,1.65,2.65);
  this.flight={from:a.index,to:b.index,start:{...this.pos},target:{x:b.x,y:b.y,z:b.z},t:0,duration,offsetX:0,offsetZ:0};
  this.state='airborne';this.drift={x:0,z:0};this.jetUsed=false;this.event('hop-start',{target:b.index,duration});return true;
 }
 // Fictional one-shot correction, not a real jet thrust calculation; zero explosive/weapon use.
 jetHop(){
  if(this.paused||this.state!=='airborne'||this.jetUsed)return false;
  this.jetUsed=true;this.flight.offsetX*=.25;this.flight.offsetZ*=.25;this.drift.x*=.15;this.drift.z*=.15;this.event('jet-correction');return true;
 }
 requestRecovery(reason='manual'){
  if(this.paused||this.state==='resolved'||this.state==='recovering')return false;
  this.state='recovering';this.flight=null;this.drift={x:0,z:0};this.clearInput();this.recoveryTimer=.65;this.recoveries++;this.event('recovering',{reason,anchor:this.checkpoint});return true;
 }
 restore(){
  this.current=this.checkpoint;const l=this.route.ledges[this.current];this.pos={x:l.x,y:l.y,z:l.z};
  this.selected=this.current===3?2:this.current+1;this.state='grounded';this.flight=null;this.drift={x:0,z:0};this.jetUsed=false;this.clearInput();this.event('recovered',{anchor:this.checkpoint});
 }
 get fieldOpen(){const p=(this.fieldTime%5.8)/5.8;return p>=.32&&p<.88;}
 interact(){
  if(this.paused||this.state!=='grounded')return false;
  if(this.current===1||this.current===2){
   if(this.activated.has(this.current)){this.event('anchor-already-active');return false;}
   if(this.resolution&&!this.scanned.has(this.current)){this.scanned.add(this.current);this.event('anchor-scanned',{anchor:this.current});return true;}
   this.activated.add(this.current);if(this.resolution)this.checkpoint=this.current;this.award('anchor:'+this.current,100);this.event('anchor-activated',{anchor:this.current,phase:PHASES.hop});return true;
  }
  if(this.current===3){
   if(this.activated.size!==2){this.event('anchors-needed');return false;}
   if(distance(this.pos,this.route.guardian)>3.1){this.event('approach-guardian');return false;}
   if(this.resolution){
    if(this.guardianDialogue<2){this.event('guardian-dialogue',{index:this.guardianDialogue++});return true;}
    if(!this.thirdRelay){this.thirdRelay=true;this.event('third-relay-open');return true;}
   }
   this.award('resonance',250);this.completed=true;this.state='resolved';this.clearInput();this.event('resonance-resolved',{phase:PHASES.resolution,guardian:'Masswright',violenceRequired:false});return true;
  }
  this.event('no-anchor-here');return false;
 }
 skipResolution(){if(this.state!=='resolved')return false;this.event('camera-skip');return true;}
 step(h){
  if(this.state==='resolved')return;
  this.elapsed+=h;this.fieldTime+=h;
  if(this.state==='recovering'){this.recoveryTimer-=h;if(this.recoveryTimer<=0)this.restore();return;}
  if(this.state==='grounded'){
   const l=this.route.ledges[this.current];const [ix,iz]=[this.input.x,this.input.z];const limitX=l.halfX-this.route.radius,limitZ=l.halfZ-this.route.radius;
   // Grounded movement can approach edge but never accidentally walk off a stable platform.
   this.pos.x=clamp(this.pos.x+ix*2.5*h,l.x-limitX,l.x+limitX);this.pos.z=clamp(this.pos.z+iz*2.5*h,l.z-limitZ,l.z+limitZ);this.pos.y=l.y;return;
  }
  const f=this.flight;f.t=clamp(f.t+h,0,f.duration);const u=f.t/f.duration;
  // Time-parametric low-gravity visual arc. Drift is bounded and deterministic, with optional gentle assist.
  const maxV=this.assist?2.30:3.4,rate=this.assist?5:2.7;
  this.drift.x+=(this.input.x*maxV-this.drift.x)*(1-Math.exp(-rate*h));this.drift.z+=(this.input.z*maxV-this.drift.z)*(1-Math.exp(-rate*h));
  f.offsetX=clamp(f.offsetX+this.drift.x*h,-3.6,3.6);f.offsetZ=clamp(f.offsetZ+this.drift.z*h,-3.6,3.6);
  // Low-amplitude decorative field timing is separate from path physics. No moving safe ledges.
  const arc=2.05*Math.sin(Math.PI*u);
  this.pos={x:f.start.x+(f.target.x-f.start.x)*u+f.offsetX,z:f.start.z+(f.target.z-f.start.z)*u+f.offsetZ,y:f.start.y+(f.target.y-f.start.y)*u+arc};
  if(u>=1-1e-10){
   const l=this.route.ledges[f.to];this.pos.y=l.y;
   if(!insideLedge(l,this.pos,this.route.radius)){this.event('missed-ledge',{target:l.index});this.requestRecovery('missed-ledge');return;}
   this.current=l.index;if(!this.resolution)this.checkpoint=l.index;this.state='grounded';this.flight=null;this.drift={x:0,z:0};this.clearInput();this.selected=this.current===3?2:this.current+1;
   this.event('landed',{anchor:this.checkpoint,phase:PHASES.entry});
  }
 }
 advance(dt){if(this.paused||!finite(dt)||dt<=0)return this.snapshot();
  this.acc+=Math.min(.1,dt);while(this.acc+1e-9>=FIXED_STEP){this.acc=Math.max(0,this.acc-FIXED_STEP);this.step(FIXED_STEP);}return this.snapshot();}
 snapshot(){
  const period=5.8,phase=(this.fieldTime%period)/period;
  const telegraph=phase<.32,field=this.reducedMotion?0.35:(.28+.23*(.5+.5*Math.sin(2*Math.PI*phase)));
  return {resolution:this.resolution,fieldOpen:this.fieldOpen,scanned:[...this.scanned],guardianDialogue:this.guardianDialogue,thirdRelay:this.thirdRelay,state:this.state,completed:this.completed,paused:this.paused,current:this.current,selected:this.selected,checkpoint:this.checkpoint,position:{...this.pos},drift:{...this.drift},flight:this.flight?{to:this.flight.to,fraction:this.flight.t/this.flight.duration,jetUsed:this.jetUsed}:null,activated:[...this.activated],score:this.score,rewards:[...this.ledger],recoveries:this.recoveries,elapsed:this.elapsed,fieldPhase:phase,fieldIntensity:field,fieldTelegraph:telegraph,assist:this.assist,reducedMotion:this.reducedMotion,guardian:this.route.guardian,stableSelection:this.route.ledges[this.selected]?.id};
 }
}
