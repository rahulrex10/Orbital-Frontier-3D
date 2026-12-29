/** M09 and M18 original proposed story state machines, not source mission edits. */
export const SOURCE={
 M09:{name:'Beyond the Known Sky',reward:380,phases:['M09/P0/wave:observatory approach','M09/P1/crossing:MOON SLINGSHOT','M09/P2/reach:crystal observatory'],proposed:'M09/PX/quiet-arrival-explore-contact'},
 M18:{name:'The Last Road',reward:1500,phases:['M18/P0/wave:rebuilt terrace','M18/P1/reach:Hollow Gate','M18/P2/boss:THE HOLLOW WARDEN'],proposed:'M18/PX/nonlethal-resonance-release-departure'}
};
export const CHOICES={
 ch03_shuttle:['saved_shuttle','boosted_atlas'],
 ch04_chart:['kept_old_branch','locked_standard'],
 ch05_timestamp:['broadcast_raw','sealed_vault'],
 ch14_choir:['broadcast_choir','archived_choir']
};
export const M09_ROUTE=[
 'P_LumenCrystalTerrace_000','P_LumenCrystalTerrace_003','P_LumenCrystalTerrace_006','P_LumenCrystalStairs_009','P_LumenCrystalTerrace_010','P_LumenCrystalTerrace_011','P_LumenObservatoryDisk_012'
];
export const CHANNELS=['north','south','middle'];
const START=[0,2,5],TARGET=[3,7,10],STEPS=12;
const clone=x=>JSON.parse(JSON.stringify(x)),mod=(x,n)=>((x%n)+n)%n;
function context(flags){
 if(!Array.isArray(flags)||flags.some(v=>typeof v!=='string'))throw new Error('invalid choice flags');
 const accepted=[...new Set(flags.filter(v=>Object.values(CHOICES).flat().includes(v)))].sort();
 return {accepted,ignored:[...new Set(flags.filter(v=>!accepted.includes(v)))].sort(),groups:Object.fromEntries(Object.entries(CHOICES).map(([k,v])=>[k,v.filter(x=>accepted.includes(x))]))};
}
function create(mission,runId,entry,flags=[]){
 if(!SOURCE[mission]||typeof runId!=='string'||!runId.length)throw new Error('bad mission/run');
 if(mission==='M09'&&!['quiet-proposal','source-bridge'].includes(entry)||mission==='M18'&&entry!=='nonlethal-proposal')throw new Error('bad entry mode');
 return {schema:1,mission,runId,entry,stage:'source-wait',sourceCompleted:[],paused:false,elapsedMs:0,stageMs:0,retryCount:0,milestone:'source-wait',checkpoint:null,
  land:mission==='M09'?{attempts:0,mode:null}:null,route:mission==='M09'?0:null,discovered:mission==='M09'?{observatory:false,starMap:false,astronomer:false}:null,
  choices:mission==='M18'?context(flags):null,channels:mission==='M18'?{values:START.slice(),locked:[false,false,false],failedLocks:0}:null,voicesReleased:false,epilogue:'pending',departure:null,
  issued:[],outbox:[],acknowledged:[]};
}
export const createM09=(runId='m09-demo',entry='quiet-proposal')=>create('M09',runId,entry);
export const createM18=(runId='m18-demo',flags=[])=>create('M18',runId,'nonlethal-proposal',flags);
function emit(s,key,data={}){
 const id=`${s.mission}/${s.runId}/${key}`;if(s.issued.includes(id))return;
 s.issued.push(id);s.outbox.push({id,key,mission:s.mission,...data});
}
function stage(s,name){s.stage=name;s.stageMs=0;}
function checkpoint(s,label){s.milestone=label;s.checkpoint={stage:s.stage,land:clone(s.land),route:s.route,discovered:clone(s.discovered),channels:clone(s.channels),voicesReleased:s.voicesReleased,epilogue:s.epilogue,departure:s.departure,milestone:label};}
function start(s){
 if(s.stage!=='source-wait')return;
 if(s.mission==='M09'){stage(s,'landing');checkpoint(s,'M09:quiet-arrival');emit(s,'quiet-arrival',{noCombat:true,entry:s.entry});}
 else {stage(s,'resonance');checkpoint(s,'M18:gate-entry');emit(s,'resonance-start',{sourceBossPreserved:true,proposedNonlethal:true,choices:clone(s.choices)});}
}
function finish(s){
 if(s.stage==='complete')return;
 stage(s,'complete');s.milestone=`${s.mission}:prototype-complete`;
 emit(s,'prototype-complete',{proposedOnly:true,currencyDelta:0,sourceRewardUnchanged:SOURCE[s.mission].reward,rewardAuthority:'existing campaign only, no award here',entry:s.entry,discovered:clone(s.discovered),voicesReleased:s.voicesReleased,epilogue:s.epilogue,departure:s.departure});
}
function source(s,id){
 if(id!==SOURCE[s.mission].phases[s.sourceCompleted.length])return;
 if(s.mission==='M09'&&s.entry==='source-bridge'){
  if(s.stage==='source-wait'&&s.sourceCompleted.length<2){s.sourceCompleted.push(id);if(s.sourceCompleted.length===2)start(s);}
  else if(s.stage==='source-reach'&&s.sourceCompleted.length===2){s.sourceCompleted.push(id);finish(s);}
 }
 if(s.mission==='M18'&&s.stage==='source-wait'&&s.sourceCompleted.length<2){
  s.sourceCompleted.push(id);if(s.sourceCompleted.length===2)start(s);
 }
 // Never fake M18 P2 Hollow Warden victory or source phase completion in the
 // quiet M09 replacement proposal. Source path stays independently available.
}
function retry(s){
 if(!s.checkpoint||['complete','source-reach'].includes(s.stage))return;
 const c=s.checkpoint;
 stage(s,c.stage);for(const k of ['land','route','discovered','channels','voicesReleased','epilogue','departure','milestone'])s[k]=clone(c[k]);s.retryCount++;
}
export function getHint(s,index=0){
 if(s.mission==='M09'){
  const text={ 'source-wait':'Start the proposed quiet arrival, or use source phase handoff in compatibility mode.',landing:'Choose manual marked arrival or assisted landing. Missing mark has a safe retry.', 'landing-fallback':'Restore the safe arrival mark or choose assisted landing.',explore:s.route<6?'Move to the next numbered terrace / stair / disk. Optional map and observatory can be explored at the final disk.':'Discover the observatory and meet the Astronomer. No compulsory fight.',contact:'Talk or read the Astronomer’s translated message; then leave.', 'source-reach':'Waiting for existing source reach completion.',complete:'Exploration complete.'}[s.stage];
  return {text,next:M09_ROUTE[s.route+1]??null,colorIndependent:true};
 }
 if(s.stage==='resonance'&&Number.isInteger(index)&&index>=0&&index<3){
  const c=s.channels,d=mod(TARGET[index]-c.values[index],STEPS),delta=d>STEPS/2?d-STEPS:d;
  return {channel:CHANNELS[index],remainingSteps:Math.abs(delta),direction:delta===0?'aligned':delta>0?'increase':'decrease',locked:c.locked[index],text:delta===0?'Channel aligned. Lock it.':`${CHANNELS[index]}: ${delta>0?'increase':'decrease'} ${Math.abs(delta)} step(s).`,colorIndependent:true};
 }
 return {text:{'source-wait':'Wait for source terrace and gate arrival.',release:'Release voices without harming the guardian.',epilogue:'See the child’s glider or skip the epilogue.',departure:'Choose an open heading and depart freely.',complete:'The roads stay open.'}[s.stage],colorIndependent:true};
}
function m09(s,a){
 if(s.stage==='source-wait'){if(s.entry==='quiet-proposal'&&a.type==='BEGIN_QUIET_ARRIVAL')start(s);return;}
 if(s.stage==='landing'||s.stage==='landing-fallback'){
  if(a.type==='LAND'&&s.stage==='landing'){
   if(typeof a.aligned!=='boolean')return;
   s.land.attempts++;
   if(a.aligned){s.land.mode='manual';stage(s,'explore');checkpoint(s,'M09:landed');emit(s,'landed',{mode:'manual'});}
   else{stage(s,'landing-fallback');emit(s,'landing-miss-'+s.retryCount+'-'+s.land.attempts,{text:'Arrival missed. Use safe retry or assisted landing.'});}
  }else if(a.type==='RETRY_LANDING'&&s.stage==='landing-fallback'){stage(s,'landing');}
  else if(a.type==='ASSIST_LANDING'){
   s.land.mode='assist';stage(s,'explore');checkpoint(s,'M09:landed');emit(s,'landed',{mode:'assist'});
  }
  return;
 }
 if(s.stage==='explore'){
  if(a.type==='NEXT_POINT'&&s.route<M09_ROUTE.length-1){s.route++;checkpoint(s,`M09:point-${s.route}`);return;}
  if(a.type==='PREV_POINT'&&s.route>0){s.route--;checkpoint(s,`M09:point-${s.route}`);return;}
  if(a.type==='DISCOVER'&&s.route===M09_ROUTE.length-1){
   if(!['observatory','starMap'].includes(a.landmark)||s.discovered[a.landmark])return;
   s.discovered[a.landmark]=true;checkpoint(s,'M09:observatory-disk');
   emit(s,'discover-'+a.landmark,{landmark:a.landmark});
  }
  if(a.type==='MEET_ASTRONOMER'&&s.route===M09_ROUTE.length-1&&s.discovered.observatory){
   stage(s,'contact');s.discovered.astronomer=true;checkpoint(s,'M09:astronomer-contact');emit(s,'astronomer-contact',{translation:'Three paths. Always leave the others open.',noCombat:true});
  }
  return;
 }
 if(s.stage==='contact'&&a.type==='LEAVE_OBSERVATORY'){
  emit(s,'observatory-departure',{optionalStarMap:s.discovered.starMap,noCombat:true});
  if(s.entry==='source-bridge'){stage(s,'source-reach');s.milestone='M09:source-reach-handoff';}else finish(s);
 }
}
function m18(s,a){
 if(s.stage==='resonance'){
  const i=a.index,c=s.channels;if(!Number.isInteger(i)||i<0||i>=3||c.locked[i])return;
  if(a.type==='ADJUST_CHANNEL'&&[-1,1].includes(a.direction))c.values[i]=mod(c.values[i]+a.direction,STEPS);
  if(a.type==='ASSIST_CHANNEL'){c.values[i]=TARGET[i];emit(s,'assist-used',{colorIndependent:true});}
  if(a.type==='LOCK_CHANNEL'){
   if(c.values[i]!==TARGET[i]){c.failedLocks++;return;}
   c.locked[i]=true;emit(s,'channel-locked-'+CHANNELS[i],{channel:CHANNELS[i]});
   if(c.locked.every(Boolean)){stage(s,'release');checkpoint(s,'M18:three-channels-open');emit(s,'three-channels-open',{nonlethal:true});}
   else checkpoint(s,`M18:locked-${c.locked.filter(Boolean).length}`);
  }return;
 }
 if(s.stage==='release'&&a.type==='RELEASE_VOICES'){
  s.voicesReleased=true;stage(s,'epilogue');checkpoint(s,'M18:voices-released');emit(s,'voices-released',{nonlethal:true,guardian:'Harmonic Sovereign (proposed identity, source Hollow Warden unchanged)',choices:clone(s.choices)});
 }else if(s.stage==='epilogue'&&['VIEW_GLIDER','SKIP_EPILOGUE'].includes(a.type)){
  s.epilogue=a.type==='VIEW_GLIDER'?'viewed':'skipped';stage(s,'departure');checkpoint(s,'M18:open-departure');emit(s,'glider-epilogue',{shown:s.epilogue==='viewed',motif:'The child’s paper glider; hope and choice, not a new mission gate.'});
 }else if(s.stage==='departure'&&a.type==='FREE_DEPARTURE'){
  // All three previously locked channels remain open. Heading is narrative
  // selection only, no physics or trajectory computation.
  if(!['north','south','middle','beyond'].includes(a.heading))return;
  s.departure=a.heading;emit(s,'free-departure',{heading:a.heading,roadsOpen:CHANNELS.slice()});finish(s);
 }
}
export function dispatch(state,a){
 if(!a||typeof a.type!=='string')throw new Error('bad action');const s=clone(state);
 if(a.type==='ACK_EVENT'){if(s.outbox.some(e=>e.id===a.id)){s.outbox=s.outbox.filter(e=>e.id!==a.id);if(!s.acknowledged.includes(a.id))s.acknowledged.push(a.id);}return s;}
 if(a.type==='PAUSE'){if(s.stage!=='complete')s.paused=true;return s;}
 if(a.type==='RESUME'){s.paused=false;return s;}
 if(s.paused||s.stage==='complete')return s;
 if(a.type==='SOURCE_PHASE_DONE'){source(s,a.id);return s;}
 if(a.type==='FAIL_RETRY'){retry(s);return s;}
 if(a.type==='TICK'){
  if(!Number.isSafeInteger(a.ms)||a.ms<0||a.ms>3600000)throw Error('invalid tick');
  if(s.stage!=='source-wait'){s.elapsedMs+=a.ms;s.stageMs+=a.ms;
   if(s.stageMs>=10000&&s.stage==='resonance')emit(s,'resonance-hint',{text:'Each channel can be adjusted separately; use text or assist.'});
   if(s.stageMs>=10000&&s.stage==='landing-fallback')emit(s,'landing-hint',{text:'Assisted landing remains available without penalty.'});
  }return s;
 }
 if(s.mission==='M09')m09(s,a);else m18(s,a);return s;
}
export function validate(s,checkCp=true){
 if(!s||s.schema!==1||!SOURCE[s.mission]||typeof s.runId!=='string'||!s.runId.length||typeof s.paused!=='boolean'||![s.elapsedMs,s.stageMs,s.retryCount].every(x=>Number.isSafeInteger(x)&&x>=0))throw Error('bad identity/timer');
 const stages=s.mission==='M09'?['source-wait','landing','landing-fallback','explore','contact','source-reach','complete']:['source-wait','resonance','release','epilogue','departure','complete'];
 if(!stages.includes(s.stage)||!Array.isArray(s.sourceCompleted)||s.sourceCompleted.some((x,i)=>SOURCE[s.mission].phases[i]!==x))throw Error('bad source/stage');
 if(!Array.isArray(s.issued)||new Set(s.issued).size!==s.issued.length||!Array.isArray(s.outbox)||!Array.isArray(s.acknowledged)||new Set(s.acknowledged).size!==s.acknowledged.length)throw Error('bad events');
 const keys=s.outbox.map(e=>e.id);if(new Set(keys).size!==keys.length||keys.some(k=>!s.issued.includes(k)||s.acknowledged.includes(k))||s.acknowledged.some(k=>!s.issued.includes(k)))throw Error('bad outbox');
 if(s.mission==='M09'){
  if(!['quiet-proposal','source-bridge'].includes(s.entry)||!Number.isInteger(s.route)||s.route<0||s.route>=M09_ROUTE.length||!s.land||!Number.isSafeInteger(s.land.attempts)||s.land.attempts<0||![null,'manual','assist'].includes(s.land.mode)||!s.discovered||!Object.values(s.discovered).every(x=>typeof x==='boolean'))throw Error('bad exploration');
  if(s.entry==='quiet-proposal'&&s.sourceCompleted.length!==0||s.entry==='source-bridge'&&s.stage!=='source-wait'&&s.sourceCompleted.length!==(s.stage==='complete'?3:2)||s.entry==='source-bridge'&&s.stage==='source-wait'&&s.sourceCompleted.length>=2)throw Error('bad source compatibility gate');
  if(['explore','contact','source-reach','complete'].includes(s.stage)&&s.land.mode===null||['contact','source-reach','complete'].includes(s.stage)&&(!s.discovered.observatory||!s.discovered.astronomer))throw Error('bad discovery gate');
 }else{
  if(s.entry!=='nonlethal-proposal'||!s.channels||s.channels.values.length!==3||s.channels.locked.length!==3||!s.channels.values.every(x=>Number.isInteger(x)&&x>=0&&x<STEPS)||!s.channels.locked.every(x=>typeof x==='boolean')||s.channels.locked.some((x,i)=>x&&s.channels.values[i]!==TARGET[i])||!s.choices||!Array.isArray(s.choices.accepted)||!Array.isArray(s.choices.ignored))throw Error('bad resonance state');
  const expected=context([...s.choices.accepted,...s.choices.ignored]);if(JSON.stringify(expected)!==JSON.stringify(s.choices))throw Error('bad choices');
  if(s.stage!=='source-wait'&&s.sourceCompleted.length!==2||s.sourceCompleted.length>2||s.stage==='source-wait'&&s.sourceCompleted.length>=2)throw Error('bad source gate');
  if(['release','epilogue','departure','complete'].includes(s.stage)&&!s.channels.locked.every(Boolean)||['epilogue','departure','complete'].includes(s.stage)&&!s.voicesReleased||['departure','complete'].includes(s.stage)&&!['viewed','skipped'].includes(s.epilogue)||s.stage==='complete'&&!['north','south','middle','beyond'].includes(s.departure))throw Error('bad ending gate');
 }
 if(checkCp&&s.stage!=='source-wait'){
  const c=s.checkpoint;if(!c||!stages.includes(c.stage)||['source-wait','complete','source-reach','landing-fallback'].includes(c.stage)||typeof c.milestone!=='string')throw Error('bad checkpoint');
  const sourceCompleted=s.mission==='M09'&&s.entry==='quiet-proposal'?[]:SOURCE[s.mission].phases.slice(0,2);
  validate({...s,...c,sourceCompleted,checkpoint:null},false);
 }return true;
}
export const save=s=>(validate(s),JSON.stringify(s));export function load(raw){const s=JSON.parse(raw);validate(s);return s;}
