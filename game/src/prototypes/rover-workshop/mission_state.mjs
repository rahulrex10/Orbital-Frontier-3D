import {CATALOG,missionById,phaseById,RANK_BONUS} from './mission_catalog.mjs';
export const VERSION=3;
export const V1_KEY='orbital-frontier-shattered-orbit-v1';
export const V2_KEY='orbital-frontier-shattered-orbit-mission-state-v2';
export const V3_KEY='orbital-frontier-shattered-orbit-mission-state-v3';
export const AUTHORITY_LOCK='orbital-frontier-shattered-orbit-save-authority';
const SAFE=/^[a-z0-9_]{1,32}$/;const EVENT=/^[A-Za-z0-9_.:-]{1,96}$/;
const has=(o,k)=>Object.hasOwn(o,k);
const clone=o=>JSON.parse(JSON.stringify(o));
const object=o=>o&&typeof o==='object'&&!Array.isArray(o);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const num=(v,d=0)=>typeof v==='number'&&Number.isFinite(v)?v:d;
const int=(v,a,b,d=0)=>clamp(Math.floor(num(v,d)),a,b);
const bool=(v,d)=>typeof v==='boolean'?v:d;
const fail=(code,extra={})=>({ok:false,code,...extra});
const ok=(code,extra={})=>({ok:true,code,...extra});
// Exactly derived from the verified stock tuning.js upgradeCost rule at cb443892.
export const UPGRADE_RULES=Object.freeze(Object.fromEntries(Object.entries({dmg:[120,1.65],hp:[120,1.65],jet:[140,1.7],heavy:[160,1.75],speed:[110,1.6],magnet:[90,1.55]}).map(([k,[base,growth]])=>[k,Object.freeze({base,growth,max:5})])));
const UPGRADE_KEYS=Object.keys(UPGRADE_RULES);
export function authoritativeUpgradeCost(track,level){
 if(typeof track!=='string'||!Object.hasOwn(UPGRADE_RULES,track)||!Number.isInteger(level)||level<0||level>=UPGRADE_RULES[track].max)return null;
 const {base,growth}=UPGRADE_RULES[track];return Math.round(base*Math.pow(growth,level)/5)*5;
}
const FLAGS=['helmet','claw','assist','autoLock','autoFire','invert','shake','shadows','ps2','scan','bloom','grade'];
const RANK_ORDER={C:0,B:1,A:2,S:3};
function defaultLegacy({touch=false}={}){
 return {unlocked:1,credits:0,upgrades:Object.fromEntries(UPGRADE_KEYS.map(k=>[k,0])),ranks:{},best:{},choices:{},settings:{volume:.64,music:.36,fx:.73,helmet:false,gyro:0,claw:false,sens:1,assist:true,autoLock:true,autoFire:false,invert:false,shake:true,shadows:true,ps2:false,scan:false,bloom:!touch,grade:true},started:false};
}
export function sanitizeLegacy(raw,opts={}){
 const o=defaultLegacy(opts);if(!object(raw))return o;
 o.unlocked=int(raw.unlocked,1,18,1);o.credits=int(raw.credits,0,999999);o.started=raw.started===true;
 if(object(raw.upgrades))for(const k of UPGRADE_KEYS)o.upgrades[k]=int(raw.upgrades[k],0,5);
 if(object(raw.ranks))for(const [k,v] of Object.entries(raw.ranks))if(/^(?:[0-9]|1[0-7])$/.test(k)&&typeof v==='string'&&has(RANK_ORDER,v))o.ranks[k]=v;
 if(object(raw.best))for(const [k,v] of Object.entries(raw.best))if(EVENT.test(k)&&num(v)>0&&Object.keys(o.best).length<128)o.best[k]=int(v,0,999999999);
 if(object(raw.choices))for(const [k,v] of Object.entries(raw.choices))if(SAFE.test(k)&&typeof v==='string'&&SAFE.test(v)&&Object.keys(o.choices).length<64)o.choices[k]=v;
 if(object(raw.settings)){
  for(const k of ['volume','music','fx'])o.settings[k]=clamp(num(raw.settings[k],o.settings[k]),0,1);
  o.settings.sens=clamp(num(raw.settings.sens,o.settings.sens),.2,2.5);
  o.settings.gyro=int(raw.settings.gyro,0,2);
  for(const k of FLAGS)o.settings[k]=bool(raw.settings[k],o.settings[k]);
 }
 return o;
}
export function migrateV1(raw,opts={}){return {schemaVersion:VERSION,legacy:sanitizeLegacy(raw,opts),nextRunId:1,epoch:0,run:null,lastResult:null};}
function safeSnapshot(value){
 try{const s=JSON.stringify(value??{});if(typeof s!=='string'||s.length>8192)return null;const v=JSON.parse(s);return object(v)?v:null;}catch{return null;}
}
const statuses=new Set(['running','paused','blocked','awaiting_result','finished','abandoned']);
const safeInt=(v,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const finiteTime=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const plain=o=>object(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const keysOnly=(o,keys)=>plain(o)&&Object.keys(o).every(k=>keys.includes(k));
const canonical=x=>Array.isArray(x)?x.map(canonical):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const validChoiceValue=v=>typeof v==='string'&&has(RANK_ORDER,v);
export function validateEnvelope(raw,{allowV2=false}={}){
 const issues=[];const bad=x=>issues.push(x);
 if(!plain(raw)||![VERSION,...(allowV2?[2]:[])].includes(raw.schemaVersion)){return {ok:false,issues:['schema_version']};}
 if(!keysOnly(raw,['schemaVersion','legacy','nextRunId','epoch','run','lastResult','_authority']))bad('unknown_envelope_fields');
 if(has(raw,'_authority')&&!(raw.schemaVersion===2?meta2(raw._authority):meta3(raw._authority)))bad('authority_meta');
 if(!plain(raw.legacy)||!equal(raw.legacy,sanitizeLegacy(raw.legacy)))bad('legacy_noncanonical');
 if(!safeInt(raw.nextRunId,1,Number.MAX_SAFE_INTEGER-100))bad('next_run_id');
 if(!safeInt(raw.epoch,0,Number.MAX_SAFE_INTEGER-100))bad('epoch');
 let last=raw.lastResult;
 if(last!==null){
  if(!keysOnly(last,['missionId','rank','runId','credits'])||!missionById(last.missionId)||!validChoiceValue(last.rank)||!safeInt(last.runId,1)||!safeInt(last.credits,0,11000000)||last.runId>=raw.nextRunId)bad('last_result');
 }
 const r=raw.run;
 if(r===null){
  // Our state machine never discards a finished run/receipt ledger; a fresh envelope has no result.
  if(last!==null||raw.nextRunId!==1)bad('missing_run_with_history');
  return {ok:issues.length===0,issues};
 }
 if(!keysOnly(r,['id','missionId','route','phaseId','status','variant','phaseMs','elapsedMs','retries','ledger','choices','completed','checkpoint','missingAssets']))return {ok:false,issues:[...issues,'run_shape']};
 if(!safeInt(r.id,1)||r.id>=raw.nextRunId)bad('run_id');
 if(!statuses.has(r.status)||!['legacy','proposed'].includes(r.route))bad('run_status_route');
 const m=missionById(r.missionId),p=phaseById(r.missionId,r.route,r.phaseId);
 if(!m||!p)return {ok:false,issues:[...issues,'run_mission_phase']};
 const route=m[r.route],idx=route.findIndex(x=>x.id===r.phaseId),allowed=route.slice(0,idx+1);
 if(!finiteTime(r.phaseMs)||!finiteTime(r.elapsedMs)||r.phaseMs>r.elapsedMs+1e-6||!safeInt(r.retries,0))bad('run_clocks');
 if(!keysOnly(r.checkpoint,['phaseId','phaseMs','payload'])||r.checkpoint.phaseId!==r.phaseId||!finiteTime(r.checkpoint.phaseMs)||r.checkpoint.phaseMs>r.phaseMs+1e-6||!plain(r.checkpoint.payload)||safeSnapshot(r.checkpoint.payload)===null)bad('checkpoint');
 if(!['normal','simple_objective'].includes(r.variant)||(r.variant!=='normal'&&p.fallback!==r.variant))bad('variant');
 if(!Array.isArray(r.missingAssets)||r.missingAssets.length>64||r.missingAssets.some(v=>typeof v!=='string'||!EVENT.test(v)))bad('missing_assets');
 else if(r.status==='blocked'&&r.missingAssets.length===0)bad('blocked_without_assets');
 else if(r.status!=='blocked'&&r.variant==='normal'&&r.missingAssets.length>0)bad('normal_with_missing_assets');
 else if(r.status!=='blocked'&&r.variant!=='normal'&&r.missingAssets.some(v=>!p.optionalAssets.includes(v)))bad('unknown_optional_asset');
 if(!Array.isArray(r.completed)){bad('completed_shape');return {ok:false,issues};}
 const prefix=route.slice(0,idx).map(x=>x.id);
 const completedCurrent=['awaiting_result','finished'].includes(r.status)||(r.status==='abandoned'&&r.completed.includes(r.phaseId));
 if(!equal(r.completed,completedCurrent?[...prefix,p.id]:prefix))bad('completed_prefix');
 if(completedCurrent&&idx!==route.length-1)bad('completed_current_not_final');
 if(!plain(r.ledger)||Object.keys(r.ledger).length>1024){bad('ledger_shape');return {ok:false,issues};}
 if(!plain(r.choices)||Object.keys(r.choices).length>4){bad('choices_shape');return {ok:false,issues};}
 const choices=new Map(allowed.filter(x=>x.choice).map(x=>[x.choice.id,x.choice]));
 let eventCount=0;
 for(const [key,value] of Object.entries(r.ledger)){
  if(!EVENT.test(key)||!safeInt(value,0,999999)){bad('receipt_invalid:'+key);continue;}
  if(key.startsWith('phase:')){
   const id=key.slice(6);if(!r.completed.includes(id)||value>30)bad('phase_receipt:'+key);
  }else if(key.startsWith('choice:')){
   const id=key.slice(7),branch=r.choices[id],c=choices.get(id);
   if(!c||!['A','B'].includes(branch)||value>c[branch][1])bad('choice_receipt:'+key);
  }else if(key.startsWith('event:')){
   eventCount++;const phase=allowed.find(x=>key.startsWith('event:'+x.id+':'));
   const id=phase?key.slice(('event:'+phase.id+':').length):'';
   if(!phase||!EVENT.test(id)||value>10000)bad('event_receipt:'+key);
  }else if(key.startsWith('mission:')){
   if(key!=='mission:'+m.id||r.status!=='finished'||!last||!validChoiceValue(last.rank)||value>m.reward+RANK_BONUS[last.rank])bad('mission_receipt:'+key);
  }else bad('unknown_receipt:'+key);
 }
 if(eventCount>1000)bad('event_receipt_limit');
 for(const id of r.completed)if(!has(r.ledger,'phase:'+id))bad('missing_phase_receipt:'+id);
 for(const [id,branch] of Object.entries(r.choices))if(!choices.has(id)||!['A','B'].includes(branch)||!has(r.ledger,'choice:'+id))bad('choice_without_receipt:'+id);
 for(const q of allowed)if(q.choice&&r.completed.includes(q.id)&&!has(r.choices,q.choice.id))bad('completed_choice_missing:'+q.choice.id);
 if(r.status==='finished'){
  if(!has(r.ledger,'mission:'+m.id)||!last||last.runId!==r.id||last.missionId!==m.id||last.credits!==Object.values(r.ledger).reduce((n,x)=>n+x,0))bad('finished_result_mismatch');
 }else if(last&&last.runId>=r.id)bad('prior_result_run_id');
 return {ok:issues.length===0,issues};
}
function validationError(issues){const e=new Error('invalid mission envelope: '+issues.join(','));e.code='invalid_envelope';e.issues=issues;return e;}
export function restoreEnvelope(raw,legacy,opts={}){
 if(raw===null||raw===undefined)return migrateV1(legacy,opts);
 const v=validateEnvelope(raw);if(!v.ok)throw validationError(v.issues);
 const d=clone(raw);delete d._authority;return d;
}
export function migrateValidatedV2(raw){
 const v=validateEnvelope(raw,{allowV2:true});if(!v.ok)throw validationError(v.issues);
 if(raw.schemaVersion!==2)throw validationError(['not_v2']);
 const d=clone(raw);d.schemaVersion=VERSION;delete d._authority;return d;
}

function token(s){return s.run?String(s.run.id)+':'+String(s.epoch):null;}
export class MissionState{
 #s;#persist;#cleanup;#cleanupErrors=[];
 constructor({legacy=null,envelope=null,persist=()=>true,cleanup=()=>{},touch=false}={}){
  if(typeof persist!=='function'||typeof cleanup!=='function')throw new TypeError('callbacks');
  this.#persist=persist;this.#cleanup=cleanup;this.#s=restoreEnvelope(envelope,legacy,{touch});
  // Reload fences old async callbacks; durable checkpoint is authoritative.
  if(this.#s.run&&!['finished','abandoned'].includes(this.#s.run.status)){
   const d=clone(this.#s);d.epoch++;
   // Active runs reload at their last durable checkpoint; awaiting results remains awaiting.
   if(d.run.status==='running'||d.run.status==='paused'){
    d.run.status='paused';d.run.phaseMs=d.run.checkpoint.phaseMs??0;
   }
   const result=this.#commit(d,'restore');if(!result.ok){const err=new Error('restore blocked: '+result.code);err.code=result.code;throw err;}
  }
 }
 get snapshot(){return clone(this.#s);}
 get token(){return token(this.#s);}
 get phase(){const r=this.#s.run;return r?phaseById(r.missionId,r.route,r.phaseId):null;}
 get cleanupErrors(){return [...this.#cleanupErrors];}
 #commit(d,reason=null){
  const v=validateEnvelope(d);if(!v.ok)return fail('invalid_envelope',{issues:v.issues});
  try{
   const result=this.#persist(clone(d));if(result===false)return fail('persist_failed');
   if(result&&typeof result==='object'&&result.ok===false)return fail(typeof result.code==='string'?result.code:'persist_failed');
  }catch(e){return fail(typeof e?.code==='string'?e.code:'persist_failed');}
  this.#s=d;
  if(reason){try{this.#cleanup(reason,token(d),clone(d.run));}catch(e){this.#cleanupErrors.push(String(e));if(this.#cleanupErrors.length>8)this.#cleanupErrors.shift();}}
  return ok(reason??'committed',{token:token(d)});
 }
 #guard(t,allowed=['running']){const s=this.#s;if(!s.run)return fail('no_run');if(t!==token(s))return fail('stale_token');if(!allowed.includes(s.run.status))return fail('invalid_status',{status:s.run.status});return null;}
 #award(d,k,n){
  if(has(d.run.ledger,k))return {duplicate:true,credited:0};
  if(Object.keys(d.run.ledger).length>=1024)return null;
  const before=d.legacy.credits;d.legacy.credits=Math.min(999999,before+n);let c=d.legacy.credits-before;d.run.ledger[k]=c;return {duplicate:false,credited:c};
 }
 #choose(d,choice,branch){
  if(has(d.run.choices,choice.id))return {duplicate:true,credited:0};
  const a=this.#award(d,'choice:'+choice.id,choice[branch][1]);if(!a)return null;
  d.run.choices[choice.id]=branch;d.legacy.choices[choice.id]=choice[branch][0];return a;
 }
 updateSettings(patch){
  if(!object(patch)||Object.keys(patch).some(k=>!['volume','music','fx','sens','gyro',...FLAGS].includes(k)))return fail('invalid_settings');
  const d=clone(this.#s);d.legacy.settings=sanitizeLegacy({...d.legacy,settings:{...d.legacy.settings,...patch}}).settings;
  return this.#commit(d);
 }
 purchaseUpgrade(track,expectedLevel,quotedCost=undefined){
  if(!UPGRADE_KEYS.includes(track)||!Number.isInteger(expectedLevel))return fail('invalid_upgrade');
  const d=clone(this.#s),level=d.legacy.upgrades[track];
  if(level!==expectedLevel)return fail('stale_upgrade_level');if(level>=UPGRADE_RULES[track].max)return fail('upgrade_maxed');
  const cost=authoritativeUpgradeCost(track,level);if(cost===null)return fail('invalid_upgrade');
  if(quotedCost!==undefined&&quotedCost!==cost)return fail('price_mismatch',{expectedCost:cost});
  if(d.legacy.credits<cost)return fail('insufficient_credits',{cost});
  d.legacy.credits-=cost;d.legacy.upgrades[track]=level+1;const r=this.#commit(d);return r.ok?{...r,charged:cost}:r;
 }

 begin(mid,{route='legacy',checkpoint={}}={}){
  const m=missionById(mid);if(!m||!['legacy','proposed'].includes(route))return fail('invalid_mission_or_route');
  if(m.index>=this.#s.legacy.unlocked)return fail('locked_mission');
  if(this.#s.run&&!['finished','abandoned'].includes(this.#s.run.status))return fail('active_run');
  let cp=safeSnapshot(checkpoint);if(cp===null)return fail('invalid_checkpoint');
  let d=clone(this.#s),p=m[route][0];d.epoch++;d.run={id:d.nextRunId++,missionId:mid,route,phaseId:p.id,status:'running',variant:'normal',phaseMs:0,elapsedMs:0,retries:0,ledger:{},choices:{},completed:[],checkpoint:{phaseId:p.id,phaseMs:0,payload:cp},missingAssets:[]};
  return this.#commit(d,'begin');
 }
 checkpoint(t,payload){
  const e=this.#guard(t);if(e)return e;const cp=safeSnapshot(payload);if(cp===null)return fail('invalid_checkpoint');
  const d=clone(this.#s);d.run.checkpoint={phaseId:d.run.phaseId,phaseMs:d.run.phaseMs,payload:cp};return this.#commit(d);
 }
 retry(t){
  const e=this.#guard(t,['running','paused','blocked']);if(e)return e;const d=clone(this.#s);
  d.epoch++;d.run.retries++;if(d.run.status!=='blocked'){d.run.status='running';d.run.missingAssets=[];}d.run.phaseMs=d.run.checkpoint.phaseMs??0;
  return this.#commit(d,'retry');
 }
 pause(t){
  const e=this.#guard(t);if(e)return e;const d=clone(this.#s);d.epoch++;d.run.status='paused';return this.#commit(d,'pause');
 }
 resume(t){
  const e=this.#guard(t,['paused']);if(e)return e;const d=clone(this.#s);d.epoch++;d.run.status='running';return this.#commit(d,'resume');
 }
 abandon(t){
  const e=this.#guard(t,['running','paused','blocked','awaiting_result']);if(e)return e;const d=clone(this.#s);d.epoch++;d.run.status='abandoned';d.run.missingAssets=[];d.run.variant='normal';return this.#commit(d,'abandon');
 }
 assetAvailability(t,{missingOptional=[],missingRequired=[]}={}){
  const e=this.#guard(t,['running','blocked']);if(e)return e;
  if(!Array.isArray(missingOptional)||!Array.isArray(missingRequired)||[...missingOptional,...missingRequired].length>64||![...missingOptional,...missingRequired].every(x=>typeof x==='string'&&EVENT.test(x)))return fail('invalid_asset_ids');
  const d=clone(this.#s),p=this.phase;
  if(missingRequired.length){
   d.epoch++;d.run.status='blocked';d.run.missingAssets=[...missingRequired];return this.#commit(d,'required_asset_blocked');
  }
  if(missingOptional.length){
   // Only optional registered art may enter planned fallback; no auto-completion.
   if(!p.fallback||missingOptional.some(x=>!p.optionalAssets.includes(x)))return fail('unknown_optional_asset');
   d.epoch++;d.run.variant=p.fallback;d.run.status='running';d.run.missingAssets=[...missingOptional];return this.#commit(d,'activate_fallback');
  }
  if(d.run.status==='blocked'||d.run.variant!=='normal'){d.epoch++;d.run.status='running';d.run.variant='normal';d.run.missingAssets=[];return this.#commit(d,'assets_restored');}
  return ok('assets_ready',{token:t});
 }
 tick(t,dtSec){
  const e=this.#guard(t);if(e)return e;if(typeof dtSec!=='number'||!Number.isFinite(dtSec)||dtSec<0||dtSec>.25)return fail('invalid_dt');
  // Time is simulation time, not Date.now; caller pauses on page background.
  const c=this.phase.choice, next=this.#s.run.phaseMs+dtSec*1000;
  if(c&&!has(this.#s.run.choices,c.id)&&next+1e-7>=c.timeout*1000){
   const d=clone(this.#s);d.run.elapsedMs+=dtSec*1000;d.run.phaseMs=next;
   if(!this.#choose(d,c,'A'))return fail('ledger_full');
   const q=this.#commit(d);return q.ok?ok('choice_timeout',{token:t}):q;
  }
  // No per-frame storage writes or full-state copies; only private simulation clocks change.
  this.#s.run.elapsedMs+=dtSec*1000;this.#s.run.phaseMs=next;return ok('ticked',{token:t});
 }
 choose(t,choiceId,branch){
  const e=this.#guard(t);if(e)return e;const c=this.phase.choice;
  if(!c||c.id!==choiceId||!['A','B'].includes(branch))return fail('invalid_choice');
  const d=clone(this.#s),a=this.#choose(d,c,branch);if(!a)return fail('ledger_full');if(a.duplicate)return ok('duplicate_choice',{token:t,credited:0});
  const r=this.#commit(d);return {...r,...(r.ok?{credited:a.credited}:{})};
 }
 grantEventReward(t,eventId,amount){
  const e=this.#guard(t);if(e)return e;if(typeof eventId!=='string'||!EVENT.test(eventId)||!Number.isInteger(amount)||amount<0||amount>10000)return fail('invalid_event');
  const key='event:'+this.#s.run.phaseId+':'+eventId;if(key.length>96)return fail('invalid_event');if(!has(this.#s.run.ledger,key)&&Object.keys(this.#s.run.ledger).filter(k=>k.startsWith('event:')).length>=1000)return fail('event_ledger_limit');
  const d=clone(this.#s),a=this.#award(d,key,amount);if(!a)return fail('ledger_full');if(a.duplicate)return ok('duplicate_reward',{token:t,credited:0});
  const r=this.#commit(d);return {...r,...(r.ok?{credited:a.credited}:{})};
 }
 completePhase(t,phaseId,nextCheckpoint={}){
  const e=this.#guard(t);if(e)return e;if(phaseId!==this.#s.run.phaseId)return fail('wrong_phase');
  const cp=safeSnapshot(nextCheckpoint);if(cp===null)return fail('invalid_checkpoint');
  const d=clone(this.#s),r=d.run,m=missionById(r.missionId),p=this.phase,c=p.choice,idx=m[r.route].findIndex(x=>x.id===p.id);
  if(c&&!has(r.choices,c.id)&&!this.#choose(d,c,'A'))return fail('ledger_full');
  const a=this.#award(d,'phase:'+p.id,30);if(!a)return fail('ledger_full');
  r.completed.push(p.id);d.epoch++;
  if(idx===m[r.route].length-1){r.status='awaiting_result';r.checkpoint={phaseId:r.phaseId,phaseMs:r.phaseMs,payload:cp};return this.#commit(d,'phase_final');}
  r.phaseId=m[r.route][idx+1].id;r.phaseMs=0;r.variant='normal';r.missingAssets=[];r.checkpoint={phaseId:r.phaseId,phaseMs:0,payload:cp};
  return this.#commit(d,'phase_transition');
 }
 finishMission(t,rank){
  const e=this.#guard(t,['awaiting_result']);if(e)return e;if(typeof rank!=='string'||!has(RANK_ORDER,rank))return fail('invalid_rank');
  const d=clone(this.#s),r=d.run,m=missionById(r.missionId),a=this.#award(d,'mission:'+m.id,m.reward+RANK_BONUS[rank]);if(!a)return fail('ledger_full');
  const prev=d.legacy.ranks[m.index];if(!prev||RANK_ORDER[rank]>RANK_ORDER[prev])d.legacy.ranks[m.index]=rank;
  d.legacy.unlocked=Math.min(18,Math.max(d.legacy.unlocked,m.index+2));d.legacy.started=true;
  r.status='finished';d.epoch++;d.lastResult={missionId:m.id,rank,runId:r.id,credits:Object.values(r.ledger).reduce((s,n)=>s+n,0)};
  return this.#commit(d,'mission_finished');
 }
}
// V3 authority only inside a real awaited exclusive Web Locks session.
// Direct caller-declared booleans cannot mint the private active lease.
const AUTH_META_VERSION=2;
const activeLeases=new WeakSet();
function parsed(raw){try{return typeof raw==='string'?JSON.parse(raw):null;}catch{return null;}}
function meta3(m){return plain(m)&&m.version===AUTH_META_VERSION&&safeInt(m.revision,1,Number.MAX_SAFE_INTEGER-100)&&(m.baseV1Raw===null||typeof m.baseV1Raw==='string')&&(m.baseV2Raw===null||typeof m.baseV2Raw==='string')&&typeof m.reconciledFromStock==='boolean';}
function meta2(m){return plain(m)&&m.version===1&&safeInt(m.revision,1,Number.MAX_SAFE_INTEGER-100)&&(m.baseV1Raw===null||typeof m.baseV1Raw==='string');}
function validateStock(raw,value){
 // Absent key permits a new pilot, not reconciliation of an existing record.
 if(raw===null)return {ok:true,absent:true,issues:[]};
 if(!plain(value)||!has(value,'credits'))return {ok:false,issues:['stock_not_plain_record_or_missing_credits']};
 const issues=[],allowed=['unlocked','credits','upgrades','ranks','best','choices','settings','started'];
 if(!keysOnly(value,allowed))issues.push('stock_unknown_fields');
 const check=(k,fn)=>{if(has(value,k)&&!fn(value[k]))issues.push('stock_field:'+k);};
 check('credits',v=>safeInt(v,0,999999));check('unlocked',v=>safeInt(v,1,18));check('started',v=>typeof v==='boolean');
 check('upgrades',v=>keysOnly(v,UPGRADE_KEYS)&&Object.values(v).every(x=>safeInt(x,0,5)));
 check('ranks',v=>plain(v)&&Object.entries(v).every(([k,x])=>/^(?:[0-9]|1[0-7])$/.test(k)&&validChoiceValue(x)));
 check('best',v=>plain(v)&&Object.keys(v).length<=128&&Object.entries(v).every(([k,x])=>EVENT.test(k)&&safeInt(x,1,999999999)));
 check('choices',v=>plain(v)&&Object.keys(v).length<=64&&Object.entries(v).every(([k,x])=>SAFE.test(k)&&typeof x==='string'&&SAFE.test(x)));
 check('settings',v=>keysOnly(v,['volume','music','fx','sens','gyro',...FLAGS])&&Object.entries(v).every(([k,x])=>FLAGS.includes(k)?typeof x==='boolean':k==='gyro'?safeInt(x,0,2):typeof x==='number'&&Number.isFinite(x)&&x>=(k==='sens'?.2:0)&&x<=(k==='sens'?2.5:1)));
 return {ok:issues.length===0,issues,absent:false};
}
function adoptStock(previous,stock){
 // Provided valid V1 fields are authoritative. A partial old stock record may
 // lack newer settings/upgrades, so preserve prior known values for absent fields.
 const out=clone(previous);
 for(const [k,v] of Object.entries(stock)){
  if(k==='upgrades'||k==='settings')out[k]={...out[k],...v};
  else out[k]=clone(v);
 }
 return sanitizeLegacy(out);
}
function readStock(storage){return storage.getItem(V1_KEY)??null;}
function shadowAdapter(storage,code='shadow_only'){
 let legacy=null;try{legacy=parsed(readStock(storage));}catch{code='storage_read_failed';}
 return {mode:'shadow',legacy,envelope:null,status:()=>({code,mode:'shadow',storageWrites:false}),persist:()=>code==='storage_read_failed'?fail(code):true};
}
export function createStorageAdapter(storage,options={}){
 if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function')throw new TypeError('storage');
 // Explicit authority requires awaited withMissionAuthority, not a caller boolean.
 return shadowAdapter(storage,options.mode==='authority'?'authority_lock_required':'shadow_only');
}
function lockedAdapter(storage,options,lease){
 if(!activeLeases.has(lease)||!lease.active)return shadowAdapter(storage,'authority_lock_required');
 let v1Raw,v2Raw,v3Raw;
 try{v1Raw=readStock(storage);v2Raw=storage.getItem(V2_KEY)??null;v3Raw=storage.getItem(V3_KEY)??null;}catch{return shadowAdapter(storage,'storage_read_failed');}
 let legacy=parsed(v1Raw),old2=parsed(v2Raw),old3=parsed(v3Raw),envelope=null,code='ready',issues=[],revision=0,reconciled=false;
 const stock=validateStock(v1Raw,legacy);
 if(!stock.ok)return {mode:'blocked',legacy:null,envelope:null,status:()=>({code:'legacy_stock_invalid',mode:'blocked',issues:stock.issues,storageWrites:false}),persist:()=>fail('legacy_stock_invalid')};
 const adopt=options.conflictPolicy==='adopt_stock_preserve_receipts';
 if(v3Raw!==null){
  const v=validateEnvelope(old3);if(!v.ok||!meta3(old3?._authority)){code='invalid_authority_envelope';issues=[...v.issues,...(meta3(old3?._authority)?[]:['authority_meta'])];}
  else{
   const m=old3._authority;revision=m.revision;reconciled=m.reconciledFromStock;
   if(m.baseV1Raw!==v1Raw||m.baseV2Raw!==v2Raw){
    code=m.baseV1Raw!==v1Raw?'legacy_conflict':'obsolete_v2_conflict';
    // Changed V2 may contain independent receipts, never adopt it automatically.
    if(adopt&&m.baseV2Raw===v2Raw){if(stock.absent){code='legacy_stock_missing';}else{envelope={...clone(old3),legacy:adoptStock(old3.legacy,legacy)};delete envelope._authority;code='ready';reconciled=true;}}
   }else envelope=old3;
  }
 }else if(v2Raw!==null){
  const v=validateEnvelope(old2,{allowV2:true});
  if(!v.ok||old2?.schemaVersion!==2){code='invalid_v2_envelope';issues=[...v.issues,...(old2?.schemaVersion===2?[]:['not_v2'])];}
  else if(options.migrateValidV2!==true){code='v2_migration_required';}
  else if(meta2(old2._authority)&&old2._authority.baseV1Raw===v1Raw){
   envelope=migrateValidatedV2(old2);
  }else if(adopt){
   if(stock.absent)code='legacy_stock_missing';else{envelope=migrateValidatedV2(old2);envelope.legacy=adoptStock(old2.legacy,legacy);reconciled=true;}
  }else code='v2_stock_conflict';
 }
 let expectedV3=v3Raw;
 const status=()=>({code:lease.active?code:'authority_lock_released',revision,reconciled,issues:[...issues],mode:lease.active&&code==='ready'?'authority':'blocked',storageWrites:lease.active&&code==='ready'});
 return {mode:code==='ready'?'authority':'blocked',legacy,envelope,status,persist(d){
  if(!lease.active||!activeLeases.has(lease))return fail('authority_lock_released');
  if(code!=='ready')return fail(code);
  const v=validateEnvelope(d);if(!v.ok)return fail('invalid_authority_envelope',{issues:v.issues});
  try{
   if(readStock(storage)!==v1Raw){code='legacy_conflict';return fail(code);}
   if((storage.getItem(V2_KEY)??null)!==v2Raw){code='obsolete_v2_conflict';return fail(code);}
   if((storage.getItem(V3_KEY)??null)!==expectedV3){code='revision_conflict';return fail(code);}
   if(revision>=Number.MAX_SAFE_INTEGER-100){code='revision_exhausted';return fail(code);}
   const record={...clone(d),_authority:{version:AUTH_META_VERSION,revision:revision+1,baseV1Raw:v1Raw,baseV2Raw:v2Raw,reconciledFromStock:reconciled}};
   const raw=JSON.stringify(record);storage.setItem(V3_KEY,raw); // never V1 or old V2
   if((storage.getItem(V3_KEY)??null)!==raw){code='revision_conflict';return fail(code);}
   expectedV3=raw;revision++;
   if(readStock(storage)!==v1Raw){code='legacy_conflict';return fail(code);}
   if((storage.getItem(V2_KEY)??null)!==v2Raw){code='obsolete_v2_conflict';return fail(code);}
   return true;
  }catch{return fail('persist_failed');}
 }};
}
// The awaited callback owns the lock for its entire lifetime. Never retain
// adapter after callback; it becomes read-only/blocked when the lock releases.
// Test-injected lock managers must implement the same exclusive semantics; live
// integration uses real navigator.locks and disables all stock writers.
export async function withMissionAuthority(storage,options={},use){
 if(typeof use!=='function')throw new TypeError('authority callback required');
 const fallback=async code=>{const a=shadowAdapter(storage,code);return {mode:'shadow',code,result:await use(a)};};
 if(options.enable!==true)return fallback('authority_not_enabled');
 const locks=options.locks??globalThis.navigator?.locks;
 if(!locks||typeof locks.request!=='function')return fallback('authority_lock_unavailable');
 let invoked=false;
 try{
  return await locks.request(AUTHORITY_LOCK,{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock||lock.name!==AUTHORITY_LOCK||lock.mode!=='exclusive'){invoked=true;return fallback('authority_lock_busy');}
   invoked=true;const lease={active:true};activeLeases.add(lease);
   try{const a=lockedAdapter(storage,options,lease);const result=await use(a);return {mode:a.mode,code:a.status().code,result};}
   finally{lease.active=false;activeLeases.delete(lease);}
  });
 }catch(e){if(invoked)throw e;return fallback('authority_lock_unavailable');}
}
