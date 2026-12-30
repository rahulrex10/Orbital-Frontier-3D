import {CATALOG,missionById,phaseById,RANK_BONUS} from './mission_catalog.mjs';
export const VERSION=2;
export const V1_KEY='orbital-frontier-shattered-orbit-v1';
export const V2_KEY='orbital-frontier-shattered-orbit-mission-state-v2';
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
const UPGRADE_KEYS=['dmg','hp','jet','heavy','speed','magnet'];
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
function validLedger(o){return object(o)&&Object.keys(o).length<=1024&&Object.entries(o).every(([k,v])=>EVENT.test(k)&&Number.isSafeInteger(v)&&v>=0&&v<=999999);}
function validRun(r){
 if(!object(r)||!Number.isSafeInteger(r.id)||r.id<1||!statuses.has(r.status)||!['legacy','proposed'].includes(r.route))return false;
 const m=missionById(r.missionId),p=phaseById(r.missionId,r.route,r.phaseId);
 if(!m||!p||!validLedger(r.ledger)||!object(r.choices)||Object.keys(r.choices).length>4)return false;
 if(!Number.isFinite(r.elapsedMs)||r.elapsedMs<0||!Number.isFinite(r.phaseMs)||r.phaseMs<0||!Number.isInteger(r.retries)||r.retries<0)return false;
 if(!object(r.checkpoint)||r.checkpoint.phaseId!==r.phaseId||!Number.isFinite(r.checkpoint.phaseMs)||r.checkpoint.phaseMs<0||safeSnapshot(r.checkpoint.payload)===null)return false;
 if(!['normal','simple_objective'].includes(r.variant))return false;
 if(!Array.isArray(r.completed)||r.completed.length>m[r.route].length)return false;
 const index=m[r.route].findIndex(x=>x.id===r.phaseId),expected=m[r.route].slice(0,index).map(x=>x.id);
 const tail=r.status==='awaiting_result'||r.status==='finished'||(r.status==='abandoned'&&r.completed.includes(r.phaseId));
 if(JSON.stringify(r.completed)!==JSON.stringify(tail?[...expected,r.phaseId]:expected))return false;
 if(r.status==='awaiting_result'&&index!==m[r.route].length-1)return false;
 for(const [id,branch] of Object.entries(r.choices)){const choice=m[r.route].find(x=>x.choice?.id===id)?.choice;if(!choice||!['A','B'].includes(branch))return false;}
 return true;
}
export function restoreEnvelope(raw,legacy,opts={}){
 if(!object(raw)||raw.schemaVersion!==VERSION)return migrateV1(legacy,opts);
 const out=migrateV1(raw.legacy??legacy,opts);
 out.nextRunId=int(raw.nextRunId,1,Number.MAX_SAFE_INTEGER-100,1);out.epoch=int(raw.epoch,0,Number.MAX_SAFE_INTEGER-100,0);
 if(validRun(raw.run)){out.run=clone(raw.run);out.nextRunId=Math.max(out.nextRunId,out.run.id+1);}
 if(object(raw.lastResult)&&missionById(raw.lastResult.missionId)&&typeof raw.lastResult.rank==='string'&&has(RANK_ORDER,raw.lastResult.rank))out.lastResult={missionId:raw.lastResult.missionId,rank:raw.lastResult.rank,runId:int(raw.lastResult.runId,0,Number.MAX_SAFE_INTEGER-100),credits:int(raw.lastResult.credits,0,999999)};
 return out;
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
   const result=this.#commit(d,'restore');if(!result.ok)throw new Error('restore persistence failed');
  }
 }
 get snapshot(){return clone(this.#s);}
 get token(){return token(this.#s);}
 get phase(){const r=this.#s.run;return r?phaseById(r.missionId,r.route,r.phaseId):null;}
 get cleanupErrors(){return [...this.#cleanupErrors];}
 #commit(d,reason=null){
  try{if(this.#persist(clone(d))===false)return fail('persist_failed');}catch{return fail('persist_failed');}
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
 purchaseUpgrade(track,expectedLevel,cost){
  if(!UPGRADE_KEYS.includes(track)||!Number.isInteger(expectedLevel)||!Number.isInteger(cost)||cost<=0||cost>999999)return fail('invalid_upgrade');
  const d=clone(this.#s),level=d.legacy.upgrades[track];
  if(level!==expectedLevel)return fail('stale_upgrade_level');if(level>=5)return fail('upgrade_maxed');if(d.legacy.credits<cost)return fail('insufficient_credits');
  d.legacy.credits-=cost;d.legacy.upgrades[track]=level+1;return this.#commit(d);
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
  const e=this.#guard(t,['running','paused','blocked','awaiting_result']);if(e)return e;const d=clone(this.#s);d.epoch++;d.run.status='abandoned';return this.#commit(d,'abandon');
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
// Canonical V2 envelope is one localStorage write; legacy mirror is only best-effort.
// Migration is read-only until an explicit successful state transition.
export function createStorageAdapter(storage){
 if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function')throw new TypeError('storage');
 const read=k=>{try{const x=storage.getItem(k);return x?JSON.parse(x):null;}catch{return null;}};
 return {legacy:read(V1_KEY),envelope:read(V2_KEY),persist(d){storage.setItem(V2_KEY,JSON.stringify(d));try{storage.setItem(V1_KEY,JSON.stringify(d.legacy));}catch{}return true;}};
}
