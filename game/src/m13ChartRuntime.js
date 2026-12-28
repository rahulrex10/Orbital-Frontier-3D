import {M13_SOURCE_EVIDENCE,useM13Chart} from './m13Chart.js';
export function recordM13SourceRace(mi,pi,ph,token){if(mi!==12||pi!==0||ph?.type!=='crossing'||ph.mode!=='race'||ph.label!=='CRYSTAL GRAND PRIX'||!Number.isInteger(token))return null;return Object.freeze({evidence:M13_SOURCE_EVIDENCE,token});}
export function canMountM13Chart(search,mi,pi,ph,token,prepared,receipt,finished=false){return !finished&&Number.isInteger(token)&&receipt?.token===token&&ph?.pos?.[0]===0&&ph?.pos?.[1]===-42&&ph.text==='Reach the spur observatory and plant the chart beacon'&&useM13Chart(search,mi,pi,ph?.type,prepared,receipt.evidence);}
const safe=f=>{try{return f();}catch{}};
/** Borrow the original source arena without disposal during the optional ground reach.
 * On handoff return the same instance; on abandonment dispose both exactly once.
 * Existing source pickups may move with the real player but only uncollected existing objects restore. */
export function claimM13StockWorld(source,candidate,pickups){
 if(!source?.group?.parent||!candidate?.group?.parent||source===candidate||typeof source.dispose!=='function'||typeof candidate.dispose!=='function'||!Array.isArray(pickups))throw Error('M13 invalid source arena lease');
 const visible=source.group.visible,oldDispose=candidate.dispose.bind(candidate),records=pickups.map(p=>({p,pos:p.pos.clone(),vel:p.vel.clone()}));let ended=false;
 const reset=live=>{const set=new Set(live);for(const r of records)if(set.has(r.p)){safe(()=>r.p.pos.copy(r.pos));safe(()=>r.p.vel.copy(r.vel));}};
 try{for(const [i,r] of records.entries()){r.p.pos.set(...candidate.carryoverPosition(i));r.p.vel.set(0,0,0);}source.group.visible=false;}
 catch(e){reset(pickups);source.group.visible=visible;throw e;}
 function retire(){safe(oldDispose);safe(()=>candidate.group.removeFromParent());}
 const lease={restore(live){if(ended)return null;ended=true;retire();safe(()=>{source.group.visible=visible;});reset(live);return source;},abandon(){if(ended)return;ended=true;retire();safe(()=>source.dispose());safe(()=>source.group.removeFromParent());},get ended(){return ended;}};
 candidate.dispose=()=>lease.abandon();return lease;
}
function fallback(world,marker,setSub,onFailure,error){world.disableM13?.();if(marker&&world.target)marker.position.set(world.target[0],world.target[1]+2.4,world.target[2]);setSub?.('Reach the spur observatory beacon');onFailure?.(error);}
export function stepM13BeforeHero(world,input,hero,{marker,setSub,onFailure}={}){if(!world?.isM13Chart||!world.m13OptionalActive)return false;try{return world.applyM13Input(input,hero);}catch(e){fallback(world,marker,setSub,onFailure,e);return false;}}
export function stepM13AfterHero(world,dt,hero,{marker,setSub,toast,onFailure}={}){if(!world?.isM13Chart||!world.m13OptionalActive)return false;try{world.updateM13(dt,hero);const o=world.m13Objective(),prompt=world.m13Prompt(hero);if(marker)marker.position.set(o.target[0],o.target[1]+2.4,o.target[2]);setSub?.(prompt||o.text);for(const e of world.drainM13Events()){if(e.key==='chart-inspected')toast?.('OLD CHART INSPECTED · OPTIONAL',1400);if(e.key==='false-beacon-inspected')toast?.('FALSE BEACON IDENTIFIED · OPTIONAL',1400);}return true;}catch(e){fallback(world,marker,setSub,onFailure,e);return false;}}
