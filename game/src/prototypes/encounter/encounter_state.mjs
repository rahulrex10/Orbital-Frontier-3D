/**
 * ORIGINAL proposed local game-state prototypes: M07 and M17 only.
 * No runtime game imports, weapon, combat simulation, physics or currency writes.
 * Source phases remain external authoritative events.
 */
export const VERSION=1;
export const SOURCE={
 M07:{title:'The Hollow Gate',sourceReward:290,required:['M07/P0/wave','M07/P1/boss:GATE SENTINEL'],proposed:'M07/PX/triple-ring-resonance'},
 M17:{title:'When the Sky Falls In',sourceReward:1200,required:['M17/P0/wave','M17/P1/reach:Shield Core','M17/P2/defend:Shield Core','M17/P3/boss:S-9 VAYAN — THE SKYSHACKLE'],proposed:'M17/PX/post-vayan-stabilize-rescue-escape'}
};
const RINGS=['inner','middle','outer'],TARGET=[5,17,10],START=[0,12,21],STEP=24;
export const ROUTE=[
 'P_ValeRescueLedge_ValeRescue_00','P_ValeMaintenanceBridge_ValeRescue_01',
 'P_ValeRescueLedge_ValeRescue_02','P_ValeMaintenanceBridge_ValeRescue_03',
 'P_ValeRescueLedge_ValeRescue_04','P_ValeMaintenanceBridge_ValeRescue_05',
 'P_ValeRescueLedge_ValeRescue_06','P_ValeMaintenanceBridge_ValeRescue_07'
];
const SHELTERS={2:'survey-team',4:'maintenance-team'};
const RESCUE=['survey-team','maintenance-team'];
const validAction=x=>x&&typeof x.type==='string';
const clone=x=>JSON.parse(JSON.stringify(x));
const mod=(v,n)=>((v%n)+n)%n;
const initialPuzzle=()=>({values:START.slice(),locked:[false,false,false],selected:0,failedConfirms:0});
function create(mission,runId='local-demo'){
 if(!SOURCE[mission]||typeof runId!=='string'||!runId.length)throw new Error('invalid mission/run ID');
 return {schema:VERSION,mission,runId,stage:'source-wait',sourceCompleted:[],paused:false,retryCount:0,clockMs:0,stageClockMs:0,
  puzzle:mission==='M07'?initialPuzzle():null,
  core:mission==='M17'?[false,false,false]:null,route:mission==='M17'?0:null,blocked:null,
  rescued:mission==='M17'?Object.fromEntries(RESCUE.map(v=>[v,'pending'])):null,
  milestone:'source-wait',checkpoint:null,issued:[],outbox:[],acknowledged:[]};
}
export const createM07=runId=>create('M07',runId);
export const createM17=runId=>create('M17',runId);
function emit(s,key,data={}){
 // Stable across retry and serialization; adapter must deduplicate separately in durable storage.
 const id=`${s.mission}/${s.runId}/${key}`;
 if(s.issued.includes(id))return;
 s.issued.push(id);s.outbox.push({id,key,mission:s.mission,...data});
}
function stage(s,name){s.stage=name;s.stageClockMs=0;}
function checkpoint(s,milestone){
 s.milestone=milestone;s.checkpoint={stage:s.stage,puzzle:clone(s.puzzle),core:clone(s.core),route:s.route,
  rescued:clone(s.rescued),milestone};
}
function startProposed(s){
 if(s.stage!=='source-wait'||!SOURCE[s.mission].required.every(id=>s.sourceCompleted.includes(id)))return;
 if(s.mission==='M07'){stage(s,'align');checkpoint(s,'M07:chamber-entry');}
 else {stage(s,'stabilize');checkpoint(s,'M17:after-source-vayan');}
 emit(s,'prototype-started',{sourcePhases:clone(s.sourceCompleted),checkpoint:s.milestone});
}
function restoreCheckpoint(s){
 if(!s.checkpoint||s.stage==='complete')return;
 const c=s.checkpoint;
 stage(s,c.stage);s.puzzle=clone(c.puzzle);s.core=clone(c.core);s.route=c.route;s.rescued=clone(c.rescued);s.milestone=c.milestone;
 // A collapse event is one-shot; retry returns to last validated stable ledge,
 // removes the temporary path block and never replays source Vayan.
 s.blocked=null;s.retryCount++;
}
function finish(s){
 if(s.stage==='complete')return;
 stage(s,'complete');s.milestone=`${s.mission}:prototype-complete`;
 emit(s,'prototype-complete',{proposedOnly:true,currencyDelta:0,sourceRewardUnchanged:SOURCE[s.mission].sourceReward,
  rewardAuthority:'existing campaign dispatcher only',rescued:clone(s.rescued)});
}
function sourcePhase(s,id){
 if(s.stage!=='source-wait'||!SOURCE[s.mission].required.includes(id)||s.sourceCompleted.includes(id))return;
 // Require authoritative source order. Never emulate source phase mechanics.
 if(id!==SOURCE[s.mission].required[s.sourceCompleted.length])return;
 s.sourceCompleted.push(id);startProposed(s);
}
function updateTime(s,ms){
 if(!Number.isSafeInteger(ms)||ms<0||ms>3600000)throw new Error('invalid deterministic tick milliseconds');
 if(s.paused||s.stage==='complete'||s.stage==='source-wait')return;
 s.clockMs+=ms;s.stageClockMs+=ms;
 if(s.mission==='M07'&&s.stage==='align'&&s.stageClockMs>=10000)
  emit(s,'hint-available',{text:'Adjust one ring at a time; each ring has a text hint and auto-align.'});
 if(s.mission==='M17'&&s.stage==='escape'){
  if(s.stageClockMs>=7000)emit(s,'collapse-warning',{text:'The walkway ahead is unstable. Follow the rescue beacons; fallback always available.'});
  if(s.stageClockMs>=10000){
   const key=`${s.mission}/${s.runId}/collapse-once`;
   if(!s.issued.includes(key)){
    // Keep the current and all visited ledges stable; only block the next
    // future segment. If already on last segment, event is merely visual.
    s.blocked=s.route<ROUTE.length-1?s.route+1:null;
    emit(s,'collapse-once',{blockedSegment:s.blocked,visualOnly:true});
   }
  }
 }
}
export function getHint(s,index=s.puzzle?.selected){
 if(s.mission==='M07'&&Number.isInteger(index)&&index>=0&&index<RINGS.length){
  const angle=mod(TARGET[index]-s.puzzle.values[index],STEP),delta=angle>STEP/2?angle-STEP:angle;
  return {ring:RINGS[index],selected:index,locked:s.puzzle.locked[index],remainingSteps:Math.abs(delta),direction:delta===0?'aligned':delta>0?'clockwise':'counterclockwise',text:delta===0?`${RINGS[index]} aligned. Confirm it.`:`${RINGS[index]}: move ${Math.abs(delta)} step(s) ${delta>0?'clockwise':'counterclockwise'}.`,stepDegrees:15,colorIndependent:true};
 }
 if(s.mission==='M17'){
  if(s.stage==='stabilize')return {text:'Stabilize the next core marker; auto-assist is available.',pending:s.core.findIndex(x=>!x),colorIndependent:true};
  if(s.stage==='escape')return {text:s.blocked===s.route+1?'Advance is blocked. Use safe reroute to restore the checked route.':'Follow the next numbered ledge and beacon. Rescue is optional.',next:ROUTE[s.route+1]??null,blocked:s.blocked,colorIndependent:true};
 }
 return {text:'Follow the current objective.',colorIndependent:true};
}
function puzzleAction(s,a){
 if(s.stage!=='align')return;
 const p=s.puzzle;
 if(a.type==='SELECT_RING'&&Number.isInteger(a.index)&&a.index>=0&&a.index<3){p.selected=a.index;return;}
 if(a.type==='ROTATE_RING'&&(a.direction===1||a.direction===-1)&&!p.locked[p.selected])p.values[p.selected]=mod(p.values[p.selected]+a.direction,STEP);
 if(a.type==='AUTO_ALIGN'&&!p.locked[p.selected]){p.values[p.selected]=TARGET[p.selected];emit(s,'assist-used',{kind:'ring-alignment'});}
 if(a.type==='CONFIRM_RING'&&!p.locked[p.selected]){
  if(p.values[p.selected]!==TARGET[p.selected]){p.failedConfirms++;return;}
  p.locked[p.selected]=true;emit(s,'ring-locked-'+RINGS[p.selected],{ring:RINGS[p.selected]});
  p.selected=p.locked.findIndex(x=>!x);
  if(p.selected<0){p.selected=0;stage(s,'gate-open');checkpoint(s,'M07:all-rings');emit(s,'gate-open',{text:'The distribution path is open.'});}
  else checkpoint(s,`M07:locked-${p.locked.filter(Boolean).length}`);
 }
}
function coreAction(s,a){
 if(s.stage==='stabilize'){
  const index=s.core.findIndex(x=>!x);
  if((a.type==='STABILIZE_CORE'&&a.index===index)||a.type==='AUTO_STABILIZE'){
   if(index<0)return;
   if(a.type==='AUTO_STABILIZE')emit(s,'assist-used',{kind:'core-marker'});
   s.core[index]=true;emit(s,'core-marker-'+index,{marker:index});
   if(s.core.every(Boolean)){stage(s,'escape');s.route=0;checkpoint(s,'M17:core-stable');emit(s,'core-stable',{text:'Core stable; guide the survivors toward extraction.'});}
   else checkpoint(s,`M17:core-${index+1}`);
  }
  return;
 }
 if(s.stage!=='escape')return;
 if(a.type==='RESCUE'||a.type==='SKIP_RESCUE'){
  const id=SHELTERS[s.route];if(!id||s.rescued[id]!=='pending')return;
  s.rescued[id]=a.type==='RESCUE'?'rescued':'skipped';emit(s,'shelter-'+id,{status:s.rescued[id]});checkpoint(s,`M17:ledge-${s.route}`);return;
 }
 if(a.type==='SAFE_REROUTE'&&s.blocked===s.route+1){
  // Model recovery contract, not new physical lane: re-enable verified route.
  s.blocked=null;emit(s,'safe-route-restored',{from:ROUTE[s.route],to:ROUTE[s.route+1]});return;
 }
 if(a.type==='NEXT_LEDGE'){
  if(s.route===ROUTE.length-1||s.blocked===s.route+1)return;
  const id=SHELTERS[s.route];if(id&&s.rescued[id]==='pending'){s.rescued[id]='skipped';emit(s,'shelter-'+id,{status:'skipped'});checkpoint(s,`M17:ledge-${s.route}`);}
  s.route++;
  if(s.route%2===0||s.route===ROUTE.length-1)checkpoint(s,`M17:ledge-${s.route}`);
  return;
 }
 if(a.type==='EXTRACT'&&s.route===ROUTE.length-1){
  for(const id of RESCUE)if(s.rescued[id]==='pending'){s.rescued[id]='skipped';emit(s,'shelter-'+id,{status:'skipped'});}
  // Last verified walk segment is extraction checkpoint. Exit arch is visual
  // destination; no claim of navigating from z=-24 to z=-32 in prototype.
  finish(s);
 }
}
/** Pure reducer. Returns a fresh serializable state, no side effects. */
export function dispatch(state,action){
 if(!validAction(action))throw new Error('invalid action');
 const s=clone(state);
 if(action.type==='ACK_EVENT'){
  if(typeof action.id==='string'&&s.outbox.some(e=>e.id===action.id)){s.outbox=s.outbox.filter(e=>e.id!==action.id);if(!s.acknowledged.includes(action.id))s.acknowledged.push(action.id);}
  return s;
 }
 if(action.type==='PAUSE'){if(s.stage!=='complete')s.paused=true;return s;}
 if(action.type==='RESUME'){s.paused=false;return s;}
 if(s.paused||s.stage==='complete')return s;
 if(action.type==='SOURCE_PHASE_DONE'){sourcePhase(s,action.id);return s;}
 if(action.type==='TICK'){updateTime(s,action.ms);return s;}
 if(action.type==='FAIL_RETRY'){restoreCheckpoint(s);return s;}
 if(s.stage==='source-wait')return s;
 if(s.mission==='M07'){
  if(s.stage==='gate-open'&&action.type==='EXIT_CHAMBER')finish(s);else puzzleAction(s,action);
 }else coreAction(s,action);
 return s;
}
const has=x=>x&&typeof x==='object';
export function validateState(s,checkCheckpoint=true){
 if(!has(s)||s.schema!==VERSION||!SOURCE[s.mission]||typeof s.runId!=='string'||!s.runId.length)throw new Error('bad state identity');
 const stages=s.mission==='M07'?['source-wait','align','gate-open','complete']:['source-wait','stabilize','escape','complete'];
 if(!stages.includes(s.stage)||typeof s.paused!=='boolean'||![s.clockMs,s.stageClockMs,s.retryCount].every(x=>Number.isSafeInteger(x)&&x>=0))throw new Error('bad stage/clock');
 if(!Array.isArray(s.sourceCompleted)||s.sourceCompleted.some((x,i)=>SOURCE[s.mission].required[i]!==x))throw new Error('bad source order');
 if(s.stage!=='source-wait'&&s.sourceCompleted.length!==SOURCE[s.mission].required.length)throw new Error('source phase incomplete');
 if(!Array.isArray(s.issued)||new Set(s.issued).size!==s.issued.length||!Array.isArray(s.outbox)||!Array.isArray(s.acknowledged)||new Set(s.acknowledged).size!==s.acknowledged.length)throw new Error('bad event journal');
 const keys=s.outbox.map(e=>e.id);if(new Set(keys).size!==keys.length||keys.some(k=>!s.issued.includes(k)||s.acknowledged.includes(k))||s.acknowledged.some(k=>!s.issued.includes(k)))throw new Error('bad event ack');
 if(s.mission==='M07'){
  if(!s.puzzle||s.puzzle.values.length!==3||s.puzzle.locked.length!==3||!s.puzzle.values.every(x=>Number.isInteger(x)&&x>=0&&x<STEP)||!s.puzzle.locked.every(x=>typeof x==='boolean')||!Number.isInteger(s.puzzle.selected)||s.puzzle.selected<0||s.puzzle.selected>2||s.puzzle.locked.some((x,i)=>x&&s.puzzle.values[i]!==TARGET[i]))throw new Error('bad ring state');
  if(['gate-open','complete'].includes(s.stage)&&!s.puzzle.locked.every(Boolean))throw new Error('gate not aligned');
 }else{
  if(!Array.isArray(s.core)||s.core.length!==3||!s.core.every(x=>typeof x==='boolean')||!Number.isInteger(s.route)||s.route<0||s.route>=ROUTE.length||!has(s.rescued)||RESCUE.some(k=>!['pending','rescued','skipped'].includes(s.rescued[k]))||!(s.blocked===null||s.blocked===s.route+1))throw new Error('bad escape state');
  if(['escape','complete'].includes(s.stage)&&!s.core.every(Boolean))throw new Error('core not stable');
  if(s.stage==='complete'&&s.route!==ROUTE.length-1)throw new Error('extraction unavailable');
 }
 if(checkCheckpoint&&s.stage!=='source-wait'){
  const c=s.checkpoint;
  if(!has(c)||!stages.includes(c.stage)||['source-wait','complete'].includes(c.stage)||typeof c.milestone!=='string')throw new Error('bad checkpoint');
  validateState({...s,stage:c.stage,puzzle:c.puzzle,core:c.core,route:c.route,rescued:c.rescued,blocked:null,checkpoint:null},false);
 }
 return true;
}
export function save(s){validateState(s);return JSON.stringify(s);}
export function load(text){const s=JSON.parse(text);validateState(s);return s;}
