// Native M14 C02: keep the Archive Relay alive while Lira records the Choir.
// Bible p88's rhythmic stable-position language; original C02 choice remains source-owned.
import * as T from 'three';
import {MISSIONS} from './story.js';
import {cover} from './combat.js';
export const FLAG='m14RelayPulse';
export const STANDS=Object.freeze([[-18,-6],[-18,6],[-14,14]].map(Object.freeze));
export const RETURN=Object.freeze([-18,6]);
export const LABELS=Object.freeze(['NORTH ECHO','RELAY LISTENER','SOUTH RETURN']);
// The straight line between the first two listening posts crosses a slingshot.
// Keep the marker west of its trigger. Only the original posts can accept SYNC.
function listenerDetour(hero){
 const p=hero?.pos;
 if(!p || p.z>=2.5 || (p.z>=0 && p.x<=-21+.8*p.z))return null;
 if(p.z < -3.65 && p.x > -20)return [-18.7,-3.3];
 return [-22,.5];
}
const GATES=new WeakSet(),ISSUED=new WeakMap(),SAFE=f=>{try{f()}catch{}};
export const pulseRequested=search=>{const q=new URLSearchParams(search);return q.get(FLAG)==='1'&&q.get('chapterWorlds')!=='0';};
export function pulseGate(search,mi,pi,phase,token,group,qa,finished,w){
 if(!pulseRequested(search)||mi!==13||pi!==1||phase!==MISSIONS[13].phases[1]||group!==0||finished||!Number.isSafeInteger(token)||token<0||w?.chapterId!=='M14.choirVaultGallery')return null;
 const g=Object.freeze({phase,token,qa:!!qa});GATES.add(g);return g;
}
const V=(x,y,z)=>new T.Vector3(x,y,z);
const PHASE_COLORS={approach:0xc4a36b,open:0x7dd4bb,closed:0x9e769e,done:0x709e82};
const bodyReady=(w,h,p)=>{if(!h?.grounded||h.flight||h.takeoff>0||h.deadT>=0||!h.pos?.toArray().every(Number.isFinite))return false;const y=w.groundHeight(...p,.15),q=h.pos.clone();w.resolveXZ(q,.45,h.pos.y);return Math.abs(y-.15)<.04&&Math.abs(h.pos.y-y)<.07&&h.pos.distanceTo(V(p[0],y,p[1]))<=.9&&q.distanceTo(h.pos)<.02&&w.nav.clearance(h.pos.x,h.pos.z)>=.45&&cover(V(h.pos.x,h.pos.y+1.15,h.pos.z),V(p[0],y+1.15,p[1]),w).t===Infinity;};
export function verifyPulseStands(w){
 const ray=new T.Raycaster(),down=V(0,-1,0);w.group.updateMatrixWorld(true);
 for(const [x,z] of [...STANDS,RETURN])for(const [dx,dz] of [[0,0],[.32,.32],[-.32,-.32],[-.32,.32],[.32,-.32]]){
  const y=w.groundHeight(x+dx,z+dz,.15),p=V(x+dx,y,z+dz),q=p.clone();ray.set(V(p.x,p.y+1.8,p.z),down);ray.far=2;const hit=ray.intersectObject(w.group,true)[0];w.resolveXZ(q,.45,y);
  if(Math.abs(y-.15)>.04||!hit||Math.abs(hit.point.y-y)>.07||p.distanceTo(q)>.015)throw Error('M14 unsafe physical pulse stand');
 }
 let prev=[-12.5,-16.7];for(const p of [...STANDS,RETURN]){if((w.nav.findPath(...prev,...p,.72)?.length??0)<2)throw Error('M14 pulse route unavailable');prev=p;}
}
export function mountRelayPulse(g,w,run,hero){
 if(!GATES.has(g)||w?.chapterId!=='M14.choirVaultGallery'||w.m14RelayPulse||!w.group?.parent||!w.relay?.group||w.relay.label!=='Archive Relay'||w.relay.x!==-20||w.relay.z!==10||run?.relayMax!==g.phase.hp||run.relayHp!==g.phase.hp||run.choice?.id!==MISSIONS[13].choice.id)throw Error('native M14 relay not available');
 verifyPulseStands(w);const root=new T.Group();root.name='M14_Native_Relay_Pulse_Markers';const owned=new Set(),marks=[],prior=w.dispose;
 let closed=false,paused=false,neutral=true,cmd=null,index=0,state='align',clock=0,terminal=null,strikes=0,note=null;
 // A previous physical C01 can arrive inside choice A. Do not treat arrival
 // itself as an intentional branch selection. Preserve timer and native zones;
 // a player need only step out and re-enter, or walk to the other branch.
 let entryZone=null;if(run.choice&&!run.choice.resolved&&hero?.pos){for(const k of ['A','B']){const p=run.choice['zone'+k];if(p&&Math.hypot(hero.pos.x-p[0],hero.pos.z-p[1])<3.5)entryZone=k;}}
 const point=()=>STANDS[index]??RETURN;
 // Active elapsed time, not wall clock. Modest two-second green window, no rapid flashing.
 const beat=()=>{const t=(clock+index*.63)%4.8;return {t,mode:t<1.4?'approach':t<3.45?'open':'closed',remaining:t<1.4?1.4-t:t<3.45?3.45-t:6.2-t};};
 const close=()=>{if(closed)return;closed=true;SAFE(()=>root.removeFromParent());for(const c of [...root.children])SAFE(()=>root.remove(c));for(const r of owned)SAFE(()=>r.dispose?.());if(w.m14RelayPulse===api){delete w.m14RelayPulse;w.dispose=prior;}};
 const api={token:g.token,close,
  choiceZones(dA,dB){if(entryZone==='A'&&dA>=3.55||entryZone==='B'&&dB>=3.55)entryZone=null;return {A:entryZone!=='A',B:entryZone!=='B'};},
  capture(i,touch=false){const edge=!!(i?.pressed?.has('lock')||i?.pressed?.has('confirm')),released=!touch&&!i?.padPrev?.[11]&&!i?.keys?.has('KeyQ')&&!i?.keys?.has('Tab')&&!i?.keys?.has('Enter')&&!i?.keys?.has('KeyF2')&&!i?.firing&&!i?.aim&&!i?.heavyHeld&&!i?.padHeavy&&Math.hypot(i?.moveX??0,i?.moveY??0)<.08&&!edge;i?.pressed?.delete('lock');i?.pressed?.delete('confirm');cmd={edge,released};},
  pause(){paused=true;neutral=true;cmd=null;},resume(){paused=false;neutral=true;cmd=null;},
  status(h){
    const detour=index===1?listenerDetour(h):null;
    const b=beat();return {index,state,point:detour??[...point()],detour:!!detour,near:bodyReady(w,h,point()),neutral,paused,strikes,note,...b,label:LABELS[index]??'RELAY ACCESS',relayHp:run.relayHp,entryZone};},
  tick(h,dt,token,choiceResolved){if(closed||terminal||paused||token!==g.token)return null;if(!Number.isFinite(dt)||dt<0)throw Error('invalid pulse clock');clock+=Math.min(.1,dt);
    if(!w.relay?.group||w.relay.label!=='Archive Relay'||!Number.isFinite(run.relayHp))throw Error('lost native archive relay');
    const b=beat();for(let i=0;i<marks.length;i++){const mark=marks[i],mode=i<index?'done':i===index?b.mode:'closed';mark.material.color.setHex(PHASE_COLORS[mode]);}
    const c=cmd;cmd=null;if(run.relayHp<=0){state='failed';return {failed:true};}if(!c)return null;
    if(neutral){if(c.released)neutral=false;return null;}
    if(state==='confirmPending'){if(!bodyReady(w,h,RETURN)||!choiceResolved){state='return';neutral=true;return null;}if(c.released){state='complete';terminal=Object.freeze({phase:g.phase,token,qa:g.qa});ISSUED.set(terminal,api);return terminal;}return null;}
    if(!c.edge||!bodyReady(w,h,point()))return null;neutral=true;
    if(index===STANDS.length){if(choiceResolved){state='confirmPending';neutral=false;note='The Choir is recorded. Release to verify relay access.';}else note='Select broadcast or archive through the original choice.';return null;}
    if(b.mode!=='open'){run.relayHp=Math.max(0,run.relayHp-80);strikes++;note='Unstable pulse. Relay lost 80 integrity. Wait for the green interval.';if(run.relayHp<=0){state='failed';return {failed:true};}return null;}
    index++;note=index===STANDS.length?'All three listening positions stabilized. Return to the relay.':'Echo stabilized. Follow the next listening position.';if(index===STANDS.length)state='return';return null;
  },
  claim(r,p,t,qa,choiceResolved){if(closed||!r||r!==terminal||ISSUED.get(r)!==api||state!=='complete'||index!==3||p!==g.phase||t!==g.token||!!qa!==g.qa||!choiceResolved||!(run.relayHp>0))return false;ISSUED.delete(r);return true;}
 };
 try{w.group.add(root);for(let i=0;i<STANDS.length;i++){const [x,z]=STANDS[i],geo=new T.TorusGeometry(.78,.055,6,32),mat=new T.MeshBasicMaterial({color:PHASE_COLORS.closed});owned.add(geo);owned.add(mat);const o=new T.Mesh(geo,mat);o.name='M14_Pulse_Stable_Position_'+(i+1);o.rotation.x=-Math.PI/2;o.position.set(x,w.groundHeight(x,z,.15)+.04,z);root.add(o);marks.push(o);}
 w.m14RelayPulse=api;w.dispose=function(){try{close();}finally{prior.call(w);}};return api;}catch(e){close();throw e;}
}
