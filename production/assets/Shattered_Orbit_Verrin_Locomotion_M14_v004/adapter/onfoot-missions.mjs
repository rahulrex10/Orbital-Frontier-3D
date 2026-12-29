// Standalone fictional game state and route-based movement; not production mission integration.
export const STEP=1/120;
export const SOURCE_CHOICES=Object.freeze({M05:{id:'ch05_timestamp',flags:['broadcast_raw','sealed_vault']},M14:{id:'ch14_choir',flags:['broadcast_choir','archived_choir']}});
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),finite=Number.isFinite;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const pt=(x,y,z)=>({x,y,z});
export function polyline(points){
 let length=0;const seg=[];
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],d=dist(a,b);if(d<1e-8)continue;seg.push({a,b,start:length,len:d});length+=d;}
 if(!seg.length)throw Error('empty route');
 return {points,length,pose(s){const u=clamp(s,0,length),p=seg.find(p=>u<=p.start+p.len+1e-8)||seg.at(-1);const t=clamp((u-p.start)/p.len,0,1);return pt(p.a.x+(p.b.x-p.a.x)*t,p.a.y+(p.b.y-p.a.y)*t,p.a.z+(p.b.z-p.a.z)*t);}};
}
export function compileMeridian(manifest,qa){
 const accepted=new Set(['C_MainDeck_1','C_MainDeck_2','C_ArchiveBridge','C_ArchiveDeck_0','C_ArchiveDeck_1','C_ArchiveDeck_2','C_ArchiveDeck_3']);
 const supports=manifest.collision_proxies.filter(x=>accepted.has(x.id)).map(x=>{const [cx,cy,bottom]=x.origin_m,[w,d,h]=x.size_m;return {id:x.id,x:cx,z:-cy,y:bottom+h,halfX:w/2,halfZ:d/2};});
 if(supports.length!==accepted.size)throw Error('missing Meridian route supports');
 const anchors={start:pt(0,.36,0),junction:pt(-8.7,.36,0),witnessEnd:pt(-8.7,.36,9),console:pt(-8.7,.36,-2.5)};
 const names=['archive_bridge','catwalk'];
 const samples=qa.checks.filter(x=>names.includes(x.route)&&x.pass);if(samples.length<60)throw Error('unverified archive route');
 for(const [key,a] of Object.entries(anchors)){
  const hit=samples.some(s=>Math.abs(s.xy_m[0]-a.x)<.001&&Math.abs(s.xy_m[1]+a.z)<.001&&Math.abs(s.proxy_z-a.y)<.05);
  if(!hit)throw Error('unverified anchor '+key);
 }
 const chase=polyline([anchors.start,anchors.junction,anchors.witnessEnd]),quiet=polyline([anchors.start,anchors.junction,anchors.console]);
 return {supports,anchors,chase,quiet,visualTrim:{minX:-7.49,maxX:-7.385,height:.10,node:'B_ArchiveMarket_bronze'},source:'Actual Meridian archive bridge/catwalk proxy floor QA; centerline includes measured 0.10m visual bronze trim absent in source proxy. Nonphysical visual foot step provided; no free-route navigation or full capsule clearance claim.'};
}
export function compileChoir(catalog,qa){
 const scene=catalog.sample_scenes.find(x=>x.scene==='M14_ChoirBelow');if(!scene||scene.walkable_route.length!==6)throw Error('missing Choir walkable route');
 const supports=scene.walkable_route.map(x=>{const [cx,cy,cz]=x.center_blender_xyz_m;return {id:x.proxy,x:cx,y:cz,z:-cy,halfX:x.half_width,halfZ:x.half_length};});
 const checks=qa.scenes?.find(x=>x.scene==='M14_ChoirBelow')||Object.values(qa).find(v=>Array.isArray(v)&&v.some(x=>x.scene==='M14_ChoirBelow'))?.find(x=>x.scene==='M14_ChoirBelow');
 if(!checks||checks.pass_count!==126||!checks.collision_path_continuity.every(x=>x.pass))throw Error('Choir QA not continuous');
 const line=polyline(supports.map(s=>pt(s.x,s.y,s.z)));
 // Action gates on verified centerline; same-height action end points. Lower passages not verified.
 const gates={vaultStart:6,vaultEnd:9,climbStart:12,climbEnd:15,worker:18,sentinel:24,exit:30};
 return {supports,line,gates,source:'Actual six named Choir walkway supports at y=2; proposed vault/climb action cues share same-level endpoints. Lower/decorative paths not verified.'};
}
export function supported(p,supports,margin=0){return supports.some(s=>Math.abs(p.x-s.x)<=s.halfX-margin+1e-8&&Math.abs(p.z-s.z)<=s.halfZ+1e-8&&Math.abs(p.y-s.y)<.04);}
export class OnFootInput{
 constructor(){this.keys=new Set();this.ptr=new Map();this.pad=null;}
 key(k,down){if(down)this.keys.add(k);else this.keys.delete(k);}
 pointer(id,k,down){if(down)this.ptr.set(id,k);else this.ptr.delete(id);}
 setGamepad(p){this.pad=p?.connected===false?null:p;}
 clear(){this.keys.clear();this.ptr.clear();this.pad=null;}
 sample(){
  const on=(ks,a)=>ks.some(k=>this.keys.has(k))||[...this.ptr.values()].includes(a);
  let move=Number(on(['KeyW','ArrowUp'],'forward'))-Number(on(['KeyS','ArrowDown'],'back')),run=on(['ShiftLeft','ShiftRight'],'run'),quiet=on(['KeyC'],'quiet');
  if(this.pad){const y=this.pad.axes?.[1]||0;if(!move&&Math.abs(y)>.16)move=-y;run=run||!!this.pad.buttons?.[7]?.pressed;quiet=quiet||!!this.pad.buttons?.[6]?.pressed;}
  return {move:clamp(finite(move)?move:0,-1,1),run,quiet};
 }
}
class Base{
 constructor(){this.reducedMotion=false;this.assist=true;this.init();}
 init(){this.elapsed=0;this.acc=0;this.paused=false;this.input={move:0,run:false,quiet:false};this.events=[];this.ledger=new Set();this.score=0;this.flags={};this.recoveries=0;this.completed=false;}
 event(type,data={}){this.events.push({type,time:this.elapsed,...data});if(this.events.length>150)this.events.shift();}
 takeEvents(){let x=this.events.slice();this.events.length=0;return x;}
 clearInput(){this.input={move:0,run:false,quiet:false};}
 setInput(i={}){if(this.paused||this.completed||this.state==='recovering'){this.clearInput();return;}this.input={move:finite(i.move)?clamp(i.move,-1,1):0,run:!!i.run,quiet:!!i.quiet};}
 setPaused(v){this.paused=!!v;this.acc=0;this.clearInput();}
 award(id,points){if(this.ledger.has(id))return false;this.ledger.add(id);this.score+=points;this.event('reward',{id,points,score:this.score});return true;}
 setReducedMotion(v){this.reducedMotion=!!v;}
 setAssist(v){this.assist=!!v;}
 advance(dt){if(!finite(dt)||dt<=0||this.paused)return this.snapshot();this.acc+=Math.min(dt,.1);while(this.acc+1e-9>=STEP){this.acc=Math.max(0,this.acc-STEP);if(!this.completed){this.elapsed+=STEP;this.step(STEP);}}return this.snapshot();}
 common(){return {state:this.state,paused:this.paused,score:this.score,ledger:[...this.ledger],flags:{...this.flags},completed:this.completed,elapsed:this.elapsed,recoveries:this.recoveries,reducedMotion:this.reducedMotion};}
}
export class EvidencePursuit extends Base{
 constructor(world,opts={}){super();this.world=world;this.reducedMotion=!!opts.reducedMotion;this.reset();}
 reset(){this.init();this.routeChoice=null;this.phase='M05.P00';this.state='route-select';this.path=this.world.chase;this.s=0;this.witnessS=4.5;this.witness='waiting';this.evidence=false;this.trace=false;this.checkpoint=null;this.timer=0;this.position=this.world.anchors.start;}
 selectRoute(v){
  if(this.paused||this.state!=='route-select'||!['pursuit','quiet'].includes(v))return false;
  this.routeChoice=v;this.path=v==='pursuit'?this.world.chase:this.world.quiet;this.state=v==='pursuit'?'pursuit':'quiet-inspect';this.s=0;
  this.witness=v==='pursuit'?'moving':'trace-at-terminal';this.save();this.event('route',{v});return true;
 }
 save(){this.checkpoint={state:this.state,s:this.s,path:this.path,witness:this.witness,witnessS:this.witnessS,position:{...this.position},phase:this.phase};}
 recover(){if(this.paused||this.completed||this.state==='choice'||this.state==='route-select'||this.state==='recovering'||!this.checkpoint)return false;
  this.state='recovering';this.timer=.6;this.recoveries++;this.clearInput();this.event('recovering');return true;}
 restore(){const c=this.checkpoint;Object.assign(this,{state:c.state,s:c.s,path:c.path,witness:c.witness,witnessS:c.witnessS,position:{...c.position},phase:c.phase});this.clearInput();this.event('recovered');}
 evidenceRoute(){
  this.path=polyline([this.position,this.world.anchors.junction,this.world.anchors.console]);this.s=0;this.state='evidence-return';this.clearInput();this.save();
 }
 interact(){
  if(this.paused||this.completed)return false;
  if(this.state==='witness-contact'){
   this.trace=true;this.witness='spoken';this.award('witness_trace',60);this.event('witness-testimony');this.evidenceRoute();return true;
  }
  if(this.state==='clue-ready'){
   this.trace=true;this.witness='clue-collected';this.award('witness_trace',40);this.event('missed-witness-clue');this.evidenceRoute();return true;
  }
  if(this.state==='console-ready'){
   if(this.routeChoice==='quiet'&&!this.trace){this.trace=true;this.award('witness_trace',40);this.witness='terminal-trace';this.event('quiet-trace');}
   this.evidence=true;this.award('timestamp_evidence',100);this.state='choice';this.clearInput();this.event('timestamp-evidence',{timestamp:'02:14',choice:SOURCE_CHOICES.M05.id,phase:'M05.P00'});return true;
  }
  this.event('interaction-not-ready');return false;
 }
 choose(flag){
  if(this.paused||this.state!=='choice'||!this.evidence||!SOURCE_CHOICES.M05.flags.includes(flag))return false;
  this.flags[flag]=true;this.award('choice:'+SOURCE_CHOICES.M05.id,flag==='broadcast_raw'?90:85);this.state='complete';this.completed=true;this.clearInput();this.event('choice-resolved',{id:SOURCE_CHOICES.M05.id,flag});return true;
 }
 step(h){
  if(this.state==='recovering'){this.timer-=h;if(this.timer<=0)this.restore();return;}
  const active=['pursuit','clue-travel','quiet-inspect','evidence-return'];
  if(!active.includes(this.state))return;
  let sp=this.input.quiet?1.5:this.input.run?4.8:2.25;
  if(this.state==='quiet-inspect')sp=Math.min(sp,1.8);
  this.s=clamp(this.s+this.input.move*sp*h,0,this.path.length);
  this.position=this.path.pose(this.s);
  if(!supported(this.position,this.world.supports,0))throw Error('unsupported route interpolation');
  if(this.state==='pursuit'){
   this.witnessS=clamp(this.witnessS+2.35*h,0,this.path.length);
   const gap=this.witnessS-this.s;
   if(this.input.move>0&&Math.abs(gap)<=1.35&&this.witnessS<this.path.length-1e-8){this.state='witness-contact';this.witness='waiting-for-player';this.clearInput();this.save();this.event('witness-contact');return;}
   if(this.witnessS>=this.path.length-1e-8){this.state='clue-travel';this.witness='left-clue';this.event('witness-missed',{fallback:'witnessEnd'});this.save();}
  }
  if(this.s>=this.path.length-1e-8){
   if(this.state==='clue-travel'){this.state='clue-ready';this.clearInput();this.save();this.event('clue-ready');}
   if(this.state==='quiet-inspect'||this.state==='evidence-return'){this.state='console-ready';this.clearInput();this.save();this.event('console-ready');}
  }
 }
 snapshot(){const t=this.world.visualTrim;const d=Math.max(t.minX-this.position.x,0,this.position.x-t.maxX);const visualFootY=this.position.y+t.height*Math.max(0,1-d/.12);return {...this.common(),visualFootY,mission:'M05',phase:this.phase,routeChoice:this.routeChoice,progress:this.s,pathLength:this.path.length,position:{...this.position},witness:this.witness,witnessPosition:this.world.chase.pose(this.witnessS),trace:this.trace,evidence:this.evidence,choice:this.state==='choice'?SOURCE_CHOICES.M05:null,checkpoint:this.checkpoint?{state:this.checkpoint.state,progress:this.checkpoint.s}:null};}
}
export class ChoirTraversal extends Base{
 constructor(world,opts={}){super();this.world=world;this.reducedMotion=!!opts.reducedMotion;this.assist=opts.assist!==false;this.reset();}
 reset(){this.init();this.state='route-select';this.routeChoice=null;this.phase='M14.P00';this.s=0;this.position=this.world.line.pose(0);this.checkpoint={s:0,state:'walk',phase:'M14.P00'};this.done=new Set();this.workerHelped=false;this.gatePassed=false;this.action=null;this.timer=0;}
 selectRoute(v){
  if(v==='lower'){this.event('lower-route-unverified',{safeAlternative:'upper'});return false;}
  if(this.paused||this.completed||!['parkour','upper'].includes(v)||this.state==='action'||this.state==='recovering')return false;
  if(this.state==='route-select'){this.state='walk';this.routeChoice=v;this.save();this.event('route',{v});return true;}
  // Safe upper route always available, parkour never forces player into unsupported geometry.
  if(v==='upper'&&['walk','vault-ready','climb-ready'].includes(this.state)){this.routeChoice=v;this.state='walk';this.clearInput();this.save();this.event('safe-upper');return true;}
  return false;
 }
 save(){this.checkpoint={s:this.s,state:this.state,phase:this.phase};}
 recover(reason='manual'){
  if(this.paused||this.completed||this.state==='route-select'||this.state==='choice'||this.state==='recovering')return false;
  this.state='recovering';this.timer=.65;this.action=null;this.recoveries++;this.clearInput();this.event('recovering',{reason,checkpoint:this.checkpoint.s});return true;
 }
 restore(){const c=this.checkpoint;this.s=c.s;this.position=this.world.line.pose(this.s);this.state=c.state;this.phase=c.phase;this.clearInput();this.event('recovered');}
 timingOpen(){return (this.elapsed%2.4)<.85;}
 beginAction(){
  if(this.paused||!['vault-ready','climb-ready'].includes(this.state))return false;
  const type=this.state==='vault-ready'?'vault':'climb';
  if(!this.assist&&!this.timingOpen()){this.event('action-missed',{type});this.recover('missed-'+type);return false;}
  const end=this.world.gates[type+'End'];this.action={type,start:this.s,end,t:0,duration:type==='vault'?.75:1.2};this.state='action';this.clearInput();this.event('action-start',{type,geometry:'same-height proposed cue, no actual climb obstacle'});return true;
 }
 interact(){
  if(this.paused||this.completed)return false;
  if(this.state==='worker-ready'){
   if(this.workerHelped)return false;this.workerHelped=true;this.award('worker_assisted',120);this.done.add('worker');this.state='walk';this.phase='M14.P02';this.save();this.event('worker-assisted',{geometry:'safe higher-catwalk interaction; lower physical rescue path not implemented'});return true;
  }
  if(this.state==='sentinel-ready'){
   if(!this.assist&&!this.timingOpen()){this.event('wait-safe-window');return false;}
   if(this.gatePassed)return false;this.gatePassed=true;this.done.add('sentinel');this.award('sentinel_passage',100);this.state='walk';this.save();this.event('sentinel-passage',{noWave:true});return true;
  }
  return this.beginAction();
 }
 choose(flag){
  if(this.paused||this.state!=='choice'||!this.workerHelped||!this.gatePassed||!SOURCE_CHOICES.M14.flags.includes(flag))return false;
  this.flags[flag]=true;this.award('choice:'+SOURCE_CHOICES.M14.id,flag==='broadcast_choir'?120:140);this.state='complete';this.completed=true;this.clearInput();this.event('choice-resolved',{id:SOURCE_CHOICES.M14.id,flag});return true;
 }
 step(h){
  if(this.state==='recovering'){this.timer-=h;if(this.timer<=0)this.restore();return;}
  if(this.state==='action'){
   const a=this.action;a.t=Math.min(a.duration,a.t+h);this.s=a.start+(a.end-a.start)*(a.t/a.duration);this.position=this.world.line.pose(this.s);
   if(a.t>=a.duration-1e-9){this.done.add(a.type);this.award('traversal:'+a.type,30);this.action=null;this.state='walk';this.save();this.event('action-complete',{type:a.type});}
   return;
  }
  if(this.state!=='walk')return;
  const sp=this.input.quiet?1.4:this.input.run?4.2:2.1,old=this.s;let next=clamp(this.s+this.input.move*sp*h,0,this.world.line.length);
  if(next>=old){
   const g=this.world.gates,actions=[];
   if(this.routeChoice==='parkour'){if(!this.done.has('vault'))actions.push(['vault-ready',g.vaultStart]);if(!this.done.has('climb'))actions.push(['climb-ready',g.climbStart]);}
   if(!this.workerHelped)actions.push(['worker-ready',g.worker]);if(!this.gatePassed)actions.push(['sentinel-ready',g.sentinel]);
   actions.push(['choice',g.exit]);actions.sort((a,b)=>a[1]-b[1]);
   for(const [state,s] of actions){if(old<=s+1e-8&&next>=s-1e-8){next=s;this.state=state;this.clearInput();if(state==='worker-ready')this.phase='M14.P01';if(state==='sentinel-ready'||state==='choice')this.phase='M14.P02';this.event(state);break;}}
  }
  this.s=next;this.position=this.world.line.pose(this.s);
  if(!supported(this.position,this.world.supports,0))throw Error('unsupported Choir interpolation');
  if(this.state!=='walk')this.save();
 }
 snapshot(){let visualArc=0;if(this.action&&!this.reducedMotion){visualArc=.35*Math.sin(Math.PI*this.action.t/this.action.duration);}
  return {...this.common(),mission:'M14',phase:this.phase,routeChoice:this.routeChoice,progress:this.s,position:{...this.position},visualArc,workerHelped:this.workerHelped,gatePassed:this.gatePassed,timingOpen:this.timingOpen(),assist:this.assist,done:[...this.done],checkpoint:{...this.checkpoint},action:this.action?{type:this.action.type,fraction:this.action.t/this.action.duration}:null,choice:this.state==='choice'?SOURCE_CHOICES.M14:null};}
}
