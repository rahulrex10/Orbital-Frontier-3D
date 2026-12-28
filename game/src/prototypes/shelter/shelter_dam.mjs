import {MissionState} from '../mission/mission_state.mjs';
import {BINDINGS} from './asset_bindings.mjs';
const copy=o=>JSON.parse(JSON.stringify(o));
const ok=(code,extra={})=>({ok:true,code,...extra});
const no=(code,extra={})=>({ok:false,code,...extra});
const has=(o,k)=>Object.hasOwn(o,k);
export const PHASES={
 M06:{intro:'M06.P_INDUSTRIAL_DESCENT',objective:'M06.P_SHELTER_RESCUE',outro:'M06.P_RETURN_ROUTE'},
 M12:{intro:'M12.P_RING_DAM_DRY',objective:'M12.P_WATER_RESTORATION',outro:'M12.P_WARDEN_RESOLUTION'}
};
// Original proposed ledger records, not existing source character names or claims about actual people.
export const CREW=[
 {id:'crew_01',name:'Ena Marr',role:'maintenance technician',needs:'guide'},
 {id:'crew_02',name:'Sorin Vale',role:'lift mechanic',needs:'carry'},
 {id:'crew_03',name:'Nemi Taal',role:'ledger courier',needs:'guide'}
];
const TERMINAL=['escorted','remote_reported','deferred'];
const graph06={};
function edge(g,a,b){(g[a]??=[]).push(b);(g[b]??=[]).push(a);}
for(let i=0;i<5;i++)edge(graph06,'walk'+i,'walk'+(i+1));
for(let i=0;i<3;i++){edge(graph06,BINDINGS.m06.shelters[i].junction,'spur'+i);edge(graph06,'spur'+i,'refuge'+i);}
const graph12={};edge(graph12,'deck0','bridge0');edge(graph12,'bridge0','deck1');edge(graph12,'deck1','bridge1');edge(graph12,'bridge1','deck2');
export function initialPayload(mid){
 if(mid==='M06')return {prototype:'shelter-v1',location:'walk0',shelters:CREW.map((crew,i)=>({id:'shelter'+i,route:'open',discovered:false,evidence:false,outcome:'pending',crew:copy(crew),assist:null})),activeEscort:null,departed:false};
 if(mid==='M12')return {prototype:'dam-v1',location:'deck0',channels:[false,false,false],farewell:'pending',departed:false};
 throw new RangeError('unsupported prototype');
}
function validPayload(mid,p){
 if(!p||typeof p!=='object')return false;
 if(mid==='M06')return p.prototype==='shelter-v1'&&has(graph06,p.location)&&Array.isArray(p.shelters)&&p.shelters.length===3&&p.shelters.every((s,i)=>s.id==='shelter'+i&&['open','remote'].includes(s.route)&&typeof s.evidence==='boolean'&&typeof s.discovered==='boolean'&&['pending','escorted','remote_reported','deferred'].includes(s.outcome)&&s.crew?.id===CREW[i].id)&&(p.activeEscort===null||[0,1,2].includes(p.activeEscort));
 return mid==='M12'&&p.prototype==='dam-v1'&&has(graph12,p.location)&&Array.isArray(p.channels)&&p.channels.length===3&&p.channels.every(v=>typeof v==='boolean')&&['pending','observed','departed'].includes(p.farewell);
}
export class ShelterDamPrototype{
 constructor(state){
  if(!state||typeof state.begin!=='function'||typeof state.checkpoint!=='function'||typeof state.completePhase!=='function'||typeof state.grantEventReward!=='function')throw new TypeError('MissionState contract required');
  this.state=state;
 }
 get data(){const r=this.state.snapshot.run;if(!r||!PHASES[r.missionId]||r.route!=='proposed')return null;const p=r.checkpoint?.payload;return validPayload(r.missionId,p)?copy(p):null;}
 get phase(){return this.state.phase?.id??null;}
 get token(){return this.state.token;}
 begin(mid){if(!PHASES[mid])return no('unsupported_mission');return this.state.begin(mid,{route:'proposed',checkpoint:initialPayload(mid)});}
 #gate(t,phase=null){
  const r=this.state.snapshot.run;if(!r||!PHASES[r.missionId]||r.route!=='proposed')return no('no_prototype');
  if(t!==this.state.token)return no('stale_token');
  if(r.status!=='running')return no('invalid_status',{status:r.status});
  if(phase&&r.phaseId!==PHASES[r.missionId][phase])return no('wrong_phase');
  if(!this.data)return no('invalid_checkpoint_payload');
  return null;
 }
 #save(t,p){return this.state.checkpoint(t,p);}
 #receipt(t,p,event){
  // No new currency faucets in this quiet prototype. A zero-salvage receipt
  // makes semantic interaction exactly-once. Existing phase/final rewards remain.
  const grant=this.state.grantEventReward(t,event,0);if(!grant.ok)return grant;
  const cp=this.#save(t,p);return cp.ok?ok('interaction_saved',{token:this.token,duplicateReceipt:grant.code==='duplicate_reward'}):cp;
 }
 move(t,target){
  const e=this.#gate(t);if(e)return e;const mid=this.state.snapshot.run.missionId,p=this.data,g=mid==='M06'?graph06:graph12;
  if(typeof target!=='string'||!has(g,target)||!g[p.location].includes(target))return no('not_adjacent');
  if(mid==='M06'){
   const match=/^(spur|refuge)([0-2])$/.exec(target);
   // Optional branch closure means do not enter; a player already within branch
   // may retreat along authored graph. No teleport or fictional new bridge.
   if(match){const i=+match[2];if(p.shelters[i].route==='remote'&&p.location===BINDINGS.m06.shelters[i].junction)return no('route_unavailable');}
  }
  p.location=target;return this.#save(t,p);
 }
 enter(t){
  const e=this.#gate(t,'intro');if(e)return e;const r=this.state.snapshot.run,p=this.data;
  if(r.missionId==='M06'&&p.location!=='walk0'||r.missionId==='M12'&&p.location!=='deck0')return no('return_to_entry');
  return this.state.completePhase(t,this.phase,p);
 }
 setShelterRoute(t,index,available){
  const e=this.#gate(t,'objective');if(e)return e;
  if(this.state.snapshot.run.missionId!=='M06'||![0,1,2].includes(index)||typeof available!=='boolean')return no('invalid_shelter');
  const p=this.data,s=p.shelters[index];
  if(TERMINAL.includes(s.outcome))return ok('already_resolved',{token:t});
  // Entry policy cannot suddenly strand a person already on the branch or in transport.
  if(p.activeEscort===index||['spur'+index,'refuge'+index].includes(p.location))return no('branch_occupied');
  s.route=available?'open':'remote';return this.#save(t,p);
 }
 shelterAction(t,index,action,mode=null){
  const e=this.#gate(t,'objective');if(e)return e;
  if(this.state.snapshot.run.missionId!=='M06'||![0,1,2].includes(index))return no('invalid_shelter');
  if(!['discover','record_evidence','assist','arrive_safe','remote_report','defer_optional'].includes(action))return no('invalid_action');
  const p=this.data,s=p.shelters[index],junction=BINDINGS.m06.shelters[index].junction,atRefuge=p.location==='refuge'+index,atJunction=p.location===junction;
  if(TERMINAL.includes(s.outcome))return ok('already_resolved',{token:t,outcome:s.outcome});
  const local=atRefuge,remote=atJunction&&s.route==='remote';
  if(action==='discover'){
   if(!local&&!remote)return no('not_at_interaction');if(s.discovered)return ok('already_discovered',{token:t});
   s.discovered=true;return this.#receipt(t,p,'shelter'+index+'_discover');
  }
  if(action==='record_evidence'){
   if(!s.discovered||(!local&&!remote))return no('discover_first');if(s.evidence)return ok('already_recorded',{token:t});
   s.evidence=true;return this.#receipt(t,p,'shelter'+index+'_evidence');
  }
  if(action==='assist'){
   if(!s.evidence||!local||s.route!=='open')return no('local_evidence_required');
   if(p.activeEscort!==null)return no('escort_active');
   if(!['guide','carry'].includes(mode)||s.crew.needs==='carry'&&mode!=='carry')return no('invalid_assist_mode');
   p.activeEscort=index;s.assist=mode;return this.#receipt(t,p,'shelter'+index+'_assist');
  }
  if(action==='arrive_safe'){
   if(!atJunction||p.activeEscort!==index||!s.assist)return no('escort_to_junction_first');
   s.outcome='escorted';p.activeEscort=null;return this.#receipt(t,p,'shelter'+index+'_escorted');
  }
  if(action==='remote_report'){
   if(!remote||!s.evidence||p.activeEscort!==null)return no('remote_evidence_required');
   s.outcome='remote_reported';return this.#receipt(t,p,'shelter'+index+'_remote_report');
  }
  if(action==='defer_optional'){
   if(!s.evidence||(!local&&!remote)||p.activeEscort!==null)return no('evidence_required');
   s.outcome='deferred';return this.#receipt(t,p,'shelter'+index+'_deferred');
  }
  return no('invalid_action');
 }
 restoreChannel(t,index){
  const e=this.#gate(t,'objective');if(e)return e;
  if(this.state.snapshot.run.missionId!=='M12'||![0,1,2].includes(index))return no('invalid_channel');
  const p=this.data;if(p.location!=='deck'+index)return no('not_at_console');
  if(p.channels[index])return ok('already_restored',{token:t});
  p.channels[index]=true;return this.#receipt(t,p,'channel'+index+'_restored');
 }
 completeObjective(t){
  const e=this.#gate(t,'objective');if(e)return e;const p=this.data,mid=this.state.snapshot.run.missionId;
  if(mid==='M06'&&(!p.shelters.every(s=>s.evidence&&TERMINAL.includes(s.outcome))||p.location!=='walk5'||p.activeEscort!==null))return no('shelters_or_exit_incomplete');
  if(mid==='M12'&&(!p.channels.every(Boolean)||p.location!=='deck1'))return no('channels_or_farewell_incomplete');
  return this.state.completePhase(t,this.phase,p);
 }
 farewell(t,action){
  const e=this.#gate(t,'outro');if(e)return e;const p=this.data,mid=this.state.snapshot.run.missionId;
  if(mid==='M06'){
   if(action!=='leave_with_record'||p.location!=='walk5')return no('return_to_exit');
   p.departed=true;return this.state.completePhase(t,this.phase,p);
  }
  if(p.location!=='deck1')return no('return_to_farewell');
  if(action==='observe_glider'){
   if(p.farewell!=='pending')return ok('already_observed',{token:t});
   p.farewell='observed';return this.#receipt(t,p,'farewell_glider');
  }
  if(action==='depart'){
   if(p.farewell!=='observed')return no('observe_first');
   p.farewell='departed';p.departed=true;return this.state.completePhase(t,this.phase,p);
  }
  return no('invalid_action');
 }
 narrativeRecord(){
  const p=this.data,mid=this.state.snapshot.run?.missionId;
  if(!p)return null;
  if(mid==='M06')return {missionId:mid,entries:p.shelters.filter(s=>s.evidence).map(s=>({crewId:s.crew.id,name:s.crew.name,role:s.crew.role,outcome:s.outcome,assist:s.assist})),confirmedEscorts:p.shelters.filter(s=>s.outcome==='escorted').length,remoteReports:p.shelters.filter(s=>s.outcome==='remote_reported').length,deferred:p.shelters.filter(s=>s.outcome==='deferred').length};
  return {missionId:mid,channels:[...p.channels],farewell:p.farewell};
 }
 visualState(){
  const p=this.data;if(!p)return null;
  if(p.prototype==='shelter-v1')return {scene:BINDINGS.m06.named,batch:BINDINGS.m06.batch,collision:BINDINGS.m06.collision,location:p.location,markers:p.shelters.map((s,i)=>({node:BINDINGS.m06.shelters[i].signal.node,status:s.outcome,discovered:s.discovered,route:s.route}))};
  const all=p.channels.every(Boolean),any=p.channels.some(Boolean),b=BINDINGS.m12;
  return {scene:all?b.wet_named:b.dry_named,staticBatch:all?b.wet_batch:b.dry_batch,collision:all?b.wet_collision:b.dry_collision,mode:all?'wet':any?'partial':'dry',collisionParity:b.collision_parity,location:p.location,channels:p.channels.map((on,i)=>({id:'channel'+i,restored:on,panel:all?b.channels[i].wet_panel.node:b.channels[i].dry_panel.node,panelTranslation:on?b.channels[i].wet_panel.translation:b.channels[i].dry_panel.translation,waterOverlay:on&&!all?[b.channels[i].cascade.node,b.channels[i].stream.node,...b.channels[i].reservoir_nodes]:[],console:all?b.channels[i].console.node+'.001':b.channels[i].console.node}))};
 }
}
