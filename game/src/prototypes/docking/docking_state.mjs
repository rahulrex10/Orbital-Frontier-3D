/** Fictional arcade docking minigame; normalized screen-space marks, not spacecraft guidance. */
export const SOURCE={mission:'M01',title:'The Last Order',reward:120,
 phases:['M01/P0/wave:observatory terrace patrols','M01/P1/reach:north gate','M01/P2/crossing:DOCK THREE ESCAPE'],
 proposed:'M01/PX/docking-before-source-transit'};
export const STEP_MS=20;
const AXES=['horizontal','vertical','roll','advance','match'];
const zero=()=>Object.fromEntries(AXES.map(k=>[k,0]));
const clone=x=>JSON.parse(JSON.stringify(x)),clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x)),mod=(x,n)=>((x%n)+n)%n;
const stages=['source-wait','approach','match','latch','recover','memory-optional','memory','depart-ready','source-transit','complete'];
export function createDocking(runId='local-demo'){
 if(typeof runId!=='string'||!runId.length)throw new Error('run id required');
 return{schema:1,mission:'M01',runId,stage:'source-wait',sourceCompleted:[],paused:false,assist:false,input:zero(),tickCount:0,stageTicks:0,accumulatorMs:0,collarMark:0,
  xMark:48,yMark:-36,rollMark:36,approachMark:0,matchMark:52,stableTicks:0,retryCount:0,checkpoint:null,milestone:'source-wait',memoryChoice:'pending',
  issued:[],outbox:[],acknowledged:[]};
}
function emit(s,key,data={}){
 const id=`M01/${s.runId}/${key}`;if(s.issued.includes(id))return;
 s.issued.push(id);s.outbox.push({id,key,mission:'M01',...data});
}
function stage(s,name){s.stage=name;s.stageTicks=0;s.input=zero();s.stableTicks=0;}
function checkpoint(s,milestone){
 s.milestone=milestone;
 s.checkpoint={stage:s.stage,xMark:s.xMark,yMark:s.yMark,rollMark:s.rollMark,approachMark:s.approachMark,matchMark:s.matchMark,memoryChoice:s.memoryChoice,milestone};
}
const dec=(v,amount)=>v>0?Math.max(0,v-amount):Math.min(0,v+amount);
const ringError=s=>{const r=mod(s.rollMark-s.collarMark,360);return r>180?r-360:r};
const near=s=>Math.abs(s.xMark)<=8&&Math.abs(s.yMark)<=8&&Math.abs(ringError(s))<=10;
function source(s,id){
 if(id!==SOURCE.phases[s.sourceCompleted.length])return;
 if(s.sourceCompleted.length<2&&s.stage==='source-wait'){
  s.sourceCompleted.push(id);
  if(s.sourceCompleted.length===2){stage(s,'approach');s.collarMark=0;checkpoint(s,'M01:visible-approach-gate');emit(s,'docking-start',{sourcePhases:s.sourceCompleted.slice(),presentCaption:'PRESENT — ESCAPING DOCK THREE'});}
 }
 else if(s.sourceCompleted.length===2&&s.stage==='source-transit'){
  s.sourceCompleted.push(id);stage(s,'complete');s.milestone='M01:complete-after-source-transit';
  emit(s,'prototype-complete',{currencyDelta:0,sourceRewardUnchanged:SOURCE.reward,rewardAuthority:'existing campaign only',memoryChoice:s.memoryChoice});
 }
}
function retry(s,preserveRemainder=false){
 const c=s.checkpoint;
 if(!c||s.stage==='complete'||s.stage==='source-transit')return;
 stage(s,c.stage);s.xMark=c.xMark;s.yMark=c.yMark;s.rollMark=c.rollMark;s.approachMark=c.approachMark;s.matchMark=c.matchMark;s.memoryChoice=c.memoryChoice;s.milestone=c.milestone;s.retryCount++;if(!preserveRemainder)s.accumulatorMs=0;
 // Keep the visible collar at a known reference on approach reset. This is
 // a cinematic arcade restart, not physical motion or trajectory.
 if(c.stage==='approach')s.collarMark=0;
}
function overshoot(s){
 stage(s,'recover');emit(s,'overshoot-'+s.retryCount,{text:'Missed the capture marks. Recover at the visible approach gate.',checkpoint:s.milestone});
}
function assistStep(s){
 // Position-independent auto-centre the toy marks. Player retains latch/departure confirmation.
 s.xMark=dec(s.xMark,3);s.yMark=dec(s.yMark,3);
 s.rollMark=mod(s.rollMark-Math.sign(ringError(s))*Math.min(4,Math.abs(ringError(s))),360);
}
function step(s){
 s.tickCount++;s.stageTicks++;
 if(['approach','match'].includes(s.stage)){
  if(s.tickCount%10===0)s.collarMark=mod(s.collarMark+1,360);
 }
 if(s.stage==='approach'){
  if(s.assist){assistStep(s);}
  else{
   s.xMark=clamp(s.xMark+2*s.input.horizontal,-100,100);
   s.yMark=clamp(s.yMark+2*s.input.vertical,-100,100);
   s.rollMark=mod(s.rollMark+3*s.input.roll,360);
  }
  const go=s.assist?(near(s)?1:0):s.input.advance;
  if(go>0)s.approachMark=clamp(s.approachMark+(near(s)?2:1),0,100);
  else if(go<0)s.approachMark=clamp(s.approachMark-2,0,100);
  if(s.approachMark>=100){
   if(!near(s))overshoot(s);
   else {stage(s,'match');s.matchMark=52;checkpoint(s,'M01:aligned-approach');emit(s,'approach-aligned',{text:'Approach marks aligned. Match the moving light band.'});}
  }
 }
 else if(s.stage==='match'){
  if(s.assist){assistStep(s);s.matchMark=dec(s.matchMark,3);}
  else s.matchMark=clamp(s.matchMark+2*s.input.match,-100,100);
  // Visual matching is an abstract arcade meter; no momentum, speed, time
  // to contact, orbital data, forces, or propulsion simulation.
  if(s.tickCount%20===0)s.matchMark=clamp(s.matchMark+(Math.floor(s.tickCount/20)%2===0?1:-1),-100,100);
  if(Math.abs(s.matchMark)<=6)s.stableTicks++;else s.stableTicks=0;
  if(s.stableTicks>=25){stage(s,'latch');checkpoint(s,'M01:matched-visual-motion');emit(s,'motion-matched',{text:'Movement band matched. Confirm latch.'});}
 }
 else if(s.stage==='recover'&&s.stageTicks>=50)retry(s,true);
}
function updateTime(s,ms){
 if(!Number.isSafeInteger(ms)||ms<0||ms>60000)throw new Error('invalid tick');
 if(!['approach','match','recover'].includes(s.stage))return;
 s.accumulatorMs+=ms;
 while(s.accumulatorMs>=STEP_MS){
  if(!['approach','match','recover'].includes(s.stage)){s.accumulatorMs=0;break;}
  s.accumulatorMs-=STEP_MS;step(s);
 }
}
function finishMemory(s,choice){
 s.memoryChoice=choice;stage(s,'depart-ready');checkpoint(s,'M01:latch-secure-present');emit(s,'present-return',{caption:'PRESENT — ESCAPING DOCK THREE',memoryChoice:choice});
}
export function getIndicators(s){
 const num=(x)=>Math.abs(x),direction=x=>x===0?'centered':x>0?'decrease':'increase';
 return{stage:s.stage,caption:s.stage==='memory'?'ARCHIVE — EARLIER TRAINING':'PRESENT — ESCAPING DOCK THREE',
  lighting:s.stage==='memory'?'warm archival amber':'cold current observatory blue',cameraFraming:'same collar and cockpit frame for present and archive',
  horizontal:{errorMarks:s.xMark,direction:direction(s.xMark),aligned:num(s.xMark)<=8},
  vertical:{errorMarks:s.yMark,direction:direction(s.yMark),aligned:num(s.yMark)<=8},
  rotation:{errorMarks:ringError(s),direction:direction(ringError(s)),aligned:num(ringError(s))<=10},
  approach:{mark:s.approachMark,ready:s.stage!=='approach'||near(s)},
  movement:{errorMarks:s.matchMark,direction:direction(s.matchMark),aligned:num(s.matchMark)<=6,stableTicks:s.stableTicks,requiredTicks:25},
  visualCollarMark:s.collarMark,assist:s.assist,colorIndependent:true,
  objective:{'source-wait':'Complete the existing source ground phases.','approach':'Centre the three alignment marks, then advance.','match':'Keep the movement mark inside its band.','latch':'Confirm capture latch.','recover':'Return to the visible approach gate; automatic recovery is available.','memory-optional':'View brief labelled archive or skip to present.','memory':'Earlier training memory. Return to present.','depart-ready':'Unlatch and leave; return to source transit.','source-transit':'Existing three-ring Dock Three escape remains authoritative.','complete':'Source transit completed.'}[s.stage]};
}
export function dispatch(state,a){
 if(!a||typeof a.type!=='string')throw new Error('invalid action');
 const s=clone(state);
 if(a.type==='ACK_EVENT'){if(s.outbox.some(e=>e.id===a.id)){s.outbox=s.outbox.filter(e=>e.id!==a.id);if(!s.acknowledged.includes(a.id))s.acknowledged.push(a.id);}return s;}
 if(a.type==='PAUSE'){if(s.stage!=='complete')s.paused=true;s.input=zero();return s;}
 if(a.type==='RESUME'){s.paused=false;s.input=zero();return s;}
 if(s.paused||s.stage==='complete')return s;
 if(a.type==='SOURCE_PHASE_DONE'){source(s,a.id);return s;}
 if(a.type==='INPUT'){
  if(['approach','match'].includes(s.stage)&&a.axes&&typeof a.axes==='object'){
   for(const k of AXES)if(a.axes[k]!==undefined){if(![-1,0,1].includes(a.axes[k]))throw new Error('invalid arcade axis');s.input[k]=a.axes[k];}
  }return s;
 }
 if(a.type==='ASSIST') {if(typeof a.enabled==='boolean'){s.assist=a.enabled;if(a.enabled)emit(s,'assist-used',{colorIndependent:true});}return s;}
 if(a.type==='TICK'){updateTime(s,a.ms);return s;}
 if(a.type==='FAIL_RETRY'||(a.type==='RECOVER'&&s.stage==='recover')){retry(s);return s;}
 if(s.stage==='latch'&&a.type==='CONFIRM_LATCH'){
  stage(s,'memory-optional');checkpoint(s,'M01:latch-secure');emit(s,'latch-secured',{cinematic:'capture collar settles; same framing leads to optional archive'});return s;
 }
 if(s.stage==='memory-optional'){
  if(a.type==='SHOW_MEMORY'){s.memoryChoice='viewing';stage(s,'memory');checkpoint(s,'M01:archival-memory');emit(s,'memory-start',{caption:'ARCHIVE — EARLIER TRAINING',timeline:'flashback',speaker:'Jora, archival'});}
  if(a.type==='SKIP_MEMORY')finishMemory(s,'skipped');
 }
 else if(s.stage==='memory'&&a.type==='END_MEMORY')finishMemory(s,'viewed');
 else if(s.stage==='depart-ready'&&a.type==='UNLATCH_AND_DEPART'){
  stage(s,'source-transit');s.milestone='M01:source-transit-handoff';emit(s,'departure-handoff',{sourcePhase:SOURCE.phases[2],caption:'PRESENT — ESCAPING DOCK THREE',dialogue:'Lira, present: Clear. Do not follow the old flight plan.'});
 }
 return s;
}
function validate(s,cp=true){
 if(!s||s.schema!==1||s.mission!=='M01'||typeof s.runId!=='string'||!s.runId.length||!stages.includes(s.stage)||typeof s.paused!=='boolean'||typeof s.assist!=='boolean')throw new Error('bad identity');
 if(!Array.isArray(s.sourceCompleted)||s.sourceCompleted.some((v,i)=>SOURCE.phases[i]!==v))throw new Error('bad source sequence');
 const need=s.stage==='complete'?3:s.stage==='source-wait'?0:2;
 if(s.sourceCompleted.length<need||s.sourceCompleted.length>3||s.stage==='source-wait'&&s.sourceCompleted.length>=2||s.stage!=='complete'&&s.sourceCompleted.length===3)throw new Error('bad source gate');
 if(![s.tickCount,s.stageTicks,s.retryCount,s.accumulatorMs,s.stableTicks].every(x=>Number.isSafeInteger(x)&&x>=0)||s.accumulatorMs>=STEP_MS||!AXES.every(k=>[-1,0,1].includes(s.input[k])))throw new Error('bad time/input');
 if(![s.xMark,s.yMark,s.matchMark].every(x=>Number.isInteger(x)&&x>=-100&&x<=100)||![s.rollMark,s.collarMark].every(x=>Number.isInteger(x)&&x>=0&&x<360)||!Number.isInteger(s.approachMark)||s.approachMark<0||s.approachMark>100||!['pending','viewing','viewed','skipped'].includes(s.memoryChoice))throw new Error('bad arcade marks');
 if(!Array.isArray(s.issued)||new Set(s.issued).size!==s.issued.length||!Array.isArray(s.outbox)||!Array.isArray(s.acknowledged)||new Set(s.acknowledged).size!==s.acknowledged.length)throw new Error('bad journal');
 const keys=s.outbox.map(e=>e.id);
 if(new Set(keys).size!==keys.length||keys.some(k=>!s.issued.includes(k)||s.acknowledged.includes(k))||s.acknowledged.some(k=>!s.issued.includes(k)))throw new Error('bad event ledger');
 if(cp&&s.stage!=='source-wait'){
  const c=s.checkpoint;if(!c||!['approach','match','latch','memory-optional','memory','depart-ready'].includes(c.stage)||typeof c.milestone!=='string')throw new Error('bad checkpoint');
  validate({...s,...c,sourceCompleted:SOURCE.phases.slice(0,2),checkpoint:null},false);
 }
 return true;
}
export const save=s=>(validate(s),JSON.stringify(s));
export function load(raw){const s=JSON.parse(raw);validate(s);return s;}
export {validate};
