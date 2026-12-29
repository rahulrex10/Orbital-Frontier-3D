// M12 C01 dry conduit inspection: source native movement and phase authority.
// C02 dam synchronization and farewell remain existing independent mechanics.
import * as T from 'three';
import {MISSIONS} from './story.js';
import {cover} from './combat.js';
export const FLAG='m12TerraceSurvey';
export const STATIONS=Object.freeze([
 {id:'west',name:'WEST DRY INTAKE',source:'Sluice1',panel:'SluicePanel1',x:-10,z:20,stand:[-10,21.9],line:'The western intake is dry. The stone is intact; the channel is not powered.'},
 {id:'east',name:'EAST RETURN CONDUIT',source:'Sluice3',panel:'SluicePanel3',x:10,z:0,stand:[10,1.9],line:'The eastern return conduit is blocked, but the ring can carry water again.'},
 {id:'north',name:'NORTH RING SERVICE',source:'Sluice5',panel:'SluicePanel5',x:-10,z:-26,stand:[-10,-24.1],line:'Three channels, one shared ring. We can restore them from the upper control.'}
].map(o=>Object.freeze({...o,stand:Object.freeze(o.stand)})));
export const EXIT=Object.freeze([0,-27]);
const gates=new WeakMap(),issued=new WeakMap(),safe=f=>{try{f()}catch{}};
export const m12SurveyEnabled=search=>{const q=new URLSearchParams(search);return q.get(FLAG)==='1'&&q.get('chapterWorlds')!=='0';};
export function m12SurveyGate(search,mi,pi,ph,token,group,qa,finished,world){
 if(!m12SurveyEnabled(search)||mi!==11||pi!==0||ph!==MISSIONS[11].phases[0]||group!==0||finished||!Number.isSafeInteger(token)||token<0||world?.chapterId!=='M12.rebuiltTerrace')return null;
 const g=Object.freeze({phase:ph,token,qa:!!qa});gates.set(g,world);return g;
}
const neutralInput=i=>!i?.pressed?.has('lock')&&!i?.pressed?.has('confirm')&&!i?.keys?.has('KeyQ')&&!i?.keys?.has('Tab')&&!i?.keys?.has('Enter')&&!i?.keys?.has('KeyF2')&&!i?.firing&&!i?.aim&&!i?.heavyHeld&&!i?.padHeavy&&Math.hypot(i?.moveX??0,i?.moveY??0)<.08;
function modelBounds(o){return new T.Box3().setFromObject(o,true);}
function groundedNear(world,hero,point){if(!hero?.grounded||(Number.isFinite(hero.deadT)&&hero.deadT>=0)||hero.flight||hero.takeoff>0||!hero.pos||![hero.pos.x,hero.pos.y,hero.pos.z].every(Number.isFinite))return false;const y=world.groundHeight(...point);if(Math.hypot(hero.pos.x-point[0],hero.pos.z-point[1])>.95||Math.abs(hero.pos.y-y)>.15||world.nav.clearance(hero.pos.x,hero.pos.z)<.45)return false;const a=new T.Vector3(hero.pos.x,hero.pos.y+1.2,hero.pos.z),b=new T.Vector3(point[0],y+1.1,point[1]);return cover(a,b,world).t===Infinity;}
export function mountM12TerraceSurvey(gate,world,bundle){
 if(gates.get(gate)!==world||world?.chapterId!=='M12.rebuiltTerrace'||world.m12TerraceSurvey||!world.group?.parent)throw Error('M12 survey source/geometry unavailable');
 gates.delete(gate); // The exact world capability authorizes one mount attempt only.
 if(STATIONS.some(s=>!bundle?.nodes?.[s.source]||!bundle?.nodes?.[s.panel]))throw Error('M12 survey source/geometry unavailable');
 const group=new T.Group();group.name='M12_Native_Dry_Conduit_Inspection';const boxes=[],owned=new Set(),marks=[],stage={index:0,status:'inspect',awaitNeutral:true,paused:false,command:null,line:null};let closed=false,terminal=null;const priorDispose=world.dispose;
 const close=()=>{if(closed)return;closed=true;safe(()=>group.removeFromParent());for(const child of [...group.children])safe(()=>group.remove(child));for(const r of owned)safe(()=>r.dispose?.());for(const b of boxes){const i=world.boxes.indexOf(b);if(i>=0)world.boxes.splice(i,1);}safe(()=>world.nav.invalidate());if(world.m12TerraceSurvey===api){delete world.m12TerraceSurvey;world.dispose=priorDispose;}};
 const target=()=>stage.index<STATIONS.length?STATIONS[stage.index].stand:EXIT;
 const api={token:gate.token,capture(input,touchHeld=false){const edge=!!(input?.pressed?.has('lock')||input?.pressed?.has('confirm')),neutral=!touchHeld&&!input?.padPrev?.[11]&&neutralInput(input);input?.pressed?.delete('lock');input?.pressed?.delete('confirm');stage.command={edge,neutral};},
 pause(){stage.paused=true;stage.awaitNeutral=true;stage.command=null;},resume(){stage.paused=false;stage.awaitNeutral=true;stage.command=null;},close,
 status(hero){return Object.freeze({index:stage.index,status:stage.status,awaitNeutral:stage.awaitNeutral,paused:stage.paused,near:groundedNear(world,hero,target()),point:[...target()],label:stage.index<STATIONS.length?STATIONS[stage.index].name:'UPPER CONTROL APPROACH',line:stage.line});},
 tick(hero,token){if(closed||terminal||stage.paused||token!==gate.token){stage.command=null;return null;}const c=stage.command;stage.command=null;if(!c)return null;
 if(stage.status==='confirmPending'){if(c.neutral&&groundedNear(world,hero,EXIT)){stage.status='completed';terminal=Object.freeze({phase:gate.phase,token,qa:gate.qa,kind:'dry-conduit-survey'});issued.set(terminal,api);return terminal;}if(!groundedNear(world,hero,EXIT)){stage.status='inspect';stage.awaitNeutral=true;}return null;}
 if(stage.awaitNeutral){if(c.neutral)stage.awaitNeutral=false;return null;}if(!c.edge||!groundedNear(world,hero,target()))return null;stage.awaitNeutral=true;
 if(stage.index<STATIONS.length){const i=stage.index;stage.line=STATIONS[i].line;marks[i].material.color.setHex(0x80b59e);stage.index++;return null;}
 stage.status='confirmPending';stage.line='All three dry conduits assessed. Upper control ahead; water restoration has not started.';return null;
 },
 claim(receipt,phase,token,qa){if(closed||!receipt||receipt!==terminal||issued.get(receipt)!==api||stage.status!=='completed'||stage.index!==3||phase!==gate.phase||token!==gate.token||!!qa!==gate.qa)return false;issued.delete(receipt);return true;}
 };
 try{world.group.add(group);
 for(const [i,s]of STATIONS.entries()){
 const housing=new T.Group();housing.name='M12_Actual_Dry_Conduit_'+s.id;group.add(housing);
 // The two exact source pieces share an authored origin; scale together, not
 // a new control panel or water-state mechanism.
 const a=bundle.nodes[s.source].clone(true),p=bundle.nodes[s.panel].clone(true),origin=a.position.clone();a.position.sub(origin);p.position.sub(origin);housing.add(a,p);housing.scale.setScalar(.5);housing.rotation.y=Math.PI;housing.updateMatrixWorld(true);const b=modelBounds(housing),mid=b.getCenter(new T.Vector3());housing.position.set(s.x-mid.x,world.groundHeight(s.x,s.z)-b.min.y,s.z-mid.z);housing.updateMatrixWorld(true);const h=modelBounds(housing),proxy={minX:h.min.x,maxX:h.max.x,minZ:h.min.z,maxZ:h.max.z,top:h.max.y,m12Survey:true};if(world.nav.clearance(s.x,s.z)<1.7)throw Error('M12 dry conduit blocked '+s.id);boxes.push(proxy);world.boxes.push(proxy);world.nav.invalidate();
 const geo=new T.TorusGeometry(.72,.022,6,28),mat=new T.MeshBasicMaterial({color:0xe2b875});owned.add(geo);owned.add(mat);const mark=new T.Mesh(geo,mat);mark.name='M12_Conduit_Inspection_Stand_'+i;mark.position.set(s.stand[0],world.groundHeight(...s.stand)+.022,s.stand[1]);mark.rotation.x=Math.PI/2;group.add(mark);marks.push(mark);
 }
 for(const p of [[0,11],...STATIONS.map(s=>s.stand),EXIT])if(world.nav.clearance(...p)<1.1)throw Error('M12 dry inspection stand blocked');
 let prior=[0,11];for(const p of [...STATIONS.map(s=>s.stand),EXIT]){if((world.nav.findPath(...prior,...p,.72)?.length??0)<2)throw Error('M12 dry approach route unavailable');prior=p;}
 world.m12TerraceSurvey=api;world.dispose=function(){try{close();}finally{priorDispose.call(world);}};return api;
 }catch(err){close();throw err;}
}
