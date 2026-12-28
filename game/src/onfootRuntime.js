import {attachVerrinHumanObserver} from './prototypes/human-motion/native-human-observer.mjs';
import {HUMAN_ASSETS} from './verrinHumanFamily.js';
/** M05 archive and M14 path-floor following, independent scene and actor; original source waves intact. */
import * as T from 'three';
import {OnFootEngineAdapter,selectOnFootEpisode} from './prototypes/onfoot/runtime/onfoot-engine-adapter.mjs';
import {M11_HASHES} from './prototypes/masswright/mobile/m11AssetHashes.mjs';
import {bindActor} from './prototypes/masswright/mobile/masswright-visual.mjs';
export const ACTOR='Verrin_v002_PosePreview.glb';
export function onfootGate(search,mi,pi,ph,token,finished){
 if(finished||!Number.isInteger(token)||pi!==0||ph?.type!=='wave')return null;
 if(mi===4&&ph.text==='Silence the archive sentries'&&new URLSearchParams(search).get('m05ArchiveWalk')==='1'){
  const q=new URLSearchParams(search);q.set('onfootRoute','1');const adapterSearch='?'+q.toString();
  if(selectOnFootEpisode(adapterSearch,mi,pi,ph.type)==='M05')return {search:adapterSearch,missionIdx:mi,phaseIdx:pi,phaseType:ph.type};
 }
 if(mi===13&&ph.text==='Silence the vault sentries'&&selectOnFootEpisode(search,mi,pi,ph.type)==='M14')return {search,missionIdx:mi,phaseIdx:pi,phaseType:ph.type};
 return null;
}
// Local trace marker, not an animated NPC or a source receipt; all positions follow verified support.
function makeArchiveCue(scene){const group=new T.Group();group.name='M05_Archive_Trace_Local';const geometry=new T.TorusGeometry(.34,.055,8,20),material=new T.MeshBasicMaterial({color:0x9ee8da});const ring=new T.Mesh(geometry,material);ring.rotation.x=Math.PI/2;group.add(ring);const pointer=new T.Mesh(new T.OctahedronGeometry(.16),new T.MeshBasicMaterial({color:0xffd073}));pointer.position.y=.45;group.add(pointer);scene.add(group);return {group,update(adapter){const s=adapter.snapshot()?.core;if(!s){group.visible=false;return;}let target;
 if(['pursuit','witness-contact'].includes(s.state))target=s.witnessPosition;
 else if(['clue-travel','clue-ready'].includes(s.state))target=adapter.bundle.world.anchors.witnessEnd;
 else if(['quiet-inspect','evidence-return','console-ready'].includes(s.state))target=adapter.bundle.world.anchors.console;
 if(!target){group.visible=false;return;}const floor=adapter.bundle.sampler.floor(target,.34);group.visible=!!floor;if(floor)group.position.set(target.x,floor.y+.08,target.z);},dispose(){safe(()=>group.removeFromParent());for(const mesh of [ring,pointer]){safe(()=>mesh.geometry.dispose());safe(()=>mesh.material.dispose());}}};}

const safe=f=>{try{f();}catch{}};
function disposeActor(g){const rs=new Set();safe(()=>g.scene.removeFromParent());safe(()=>g.scene.traverse(o=>{if(o.geometry)rs.add(o.geometry);if(o.skeleton)rs.add(o.skeleton);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){rs.add(m);for(const x of Object.values(m))if(x?.isTexture)rs.add(x);}}));for(const x of rs)safe(()=>x.dispose?.());safe(()=>g.scene.clear());}
async function loadActor({fetchAsset,loader,signal,subtle,human=false}){const name=human?HUMAN_ASSETS.pose.name:ACTOR,pin=human?HUMAN_ASSETS.pose:M11_HASHES[ACTOR],raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);if(b.length!==pin.bytes||signal.aborted)throw Error('Verrin actor length/abort');const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');if(h!==pin.sha256||signal.aborted)throw Error('Verrin actor hash/abort');const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(signal.aborted){disposeActor(g);throw Error('Verrin actor late decode');}return g;}
export function makeOnfootView(){const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.05,220);scene.background=new T.Color(0x252f3c);scene.fog=new T.FogExp2(0x252f3c,.012);scene.add(new T.HemisphereLight(0xd2e3ed,0x483c4c,2));const k=new T.DirectionalLight(0xf6d2ae,2.4);k.position.set(9,18,8);scene.add(k);const hero={pos:new T.Vector3(),vel:new T.Vector3(),yaw:0,grounded:false};return{scene,camera,hero,dispose(){scene.clear();}};}
export async function mountOnfoot({gate,view,claimExclusive,fetchAsset,loader,signal,timeoutMs=10000,subtle=globalThis.crypto?.subtle,reducedMotion=false,human=false}){
 if(!gate||!subtle)return{active:false,reason:'gate'};const hopRequested=gate.missionIdx===13&&new URLSearchParams(gate.search).get('choirHop')==='1';let g,actor,cue,humanObserver,closed=false,timer,cancel,adapter;const ac=new AbortController();
 const detach=()=>{if(closed)return;closed=true;ac.abort();safe(()=>cue?.dispose());safe(()=>humanObserver?.close());safe(()=>adapter?.stop());safe(()=>actor?.reset());if(g)disposeActor(g);};
 try{
  adapter=new OnFootEngineAdapter({scene:view.scene,hero:view.hero,camera:view.camera,host:{claimExclusive},reducedMotion});
  const work=Promise.all([adapter.start(gate,{fetchAsset:(n,inner)=>fetchAsset(n,typeof AbortSignal.any==='function'?AbortSignal.any([ac.signal,inner]):ac.signal),loader,timeoutMs,human}),hopRequested?Promise.resolve(null):loadActor({fetchAsset,loader,signal:ac.signal,subtle,human}).then(q=>{if(closed||ac.signal.aborted){disposeActor(q);throw Error('late actor');}g=q;return q;})]);
  const [loaded]=await Promise.race([work,new Promise((_,reject)=>{cancel=()=>{ac.abort();reject(Error('onfoot cancelled'));};signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();timer=setTimeout(()=>{ac.abort();reject(Error('onfoot deadline'));},timeoutMs);})]);
  if(!loaded.active||signal?.aborted||ac.signal.aborted)throw Error(loaded.reason||'onfoot unavailable');
  if(hopRequested){actor=adapter.bundle?.hopActor;if(!loaded.hopEnabled||actor?.bones!==59||actor.skins!==30||actor.scene.parent!==view.scene)throw Error('M14 hop visual ownership mismatch');humanObserver=attachVerrinHumanObserver(adapter);return{active:true,adapter,actor,hopEnabled:true,movementEnabled:!!loaded.movementEnabled,humanObserver,stats:loaded.stats,pose(){},detach};}
  let bones=new Set();g.scene.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.bones.forEach(b=>bones.add(b));});if(bones.size!==59)throw Error('Verrin rig mismatch');actor=bindActor(g,['Idle','Walk']);actor.play('Idle');view.scene.add(actor.scene);if(gate.missionIdx===4)cue=makeArchiveCue(view.scene);
  let prev=view.hero.pos.clone();const pose=(dt=0)=>{const move=view.hero.pos.distanceTo(prev);actor.scene.position.copy(view.hero.pos);actor.scene.rotation.y=view.hero.yaw+Math.PI;actor.play(move>.0001?'Walk':'Idle');actor.mixer.timeScale=move>.0001&&dt>0?Math.min(1.6,Math.max(.6,move/dt/2.1)):1;actor.update(dt);prev.copy(view.hero.pos);cue?.update(adapter);};pose();return{active:true,adapter,actor,cue,stats:loaded.stats,pose,detach};
 }catch(e){detach();return{active:false,reason:e.message};}finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}
}
const neutral=c=>!c.move&&!c.run&&!c.action&&!c.jump&&!c.select&&!c.skip&&!c.pause&&!c.held;
export function onfootInput(i){const has=k=>i.pressed?.has(k)??false;return{lookDX:Number.isFinite(i.lookDX)?i.lookDX:0,lookDY:Number.isFinite(i.lookDY)?i.lookDY:0,move:Number.isFinite(i.moveY)?Math.max(-1,Math.min(1,i.moveY)):0,run:!!(i.sprint||i.padSprint||i.cruise||i.keys?.has('ControlLeft')),quiet:!!i.keys?.has('KeyC'),action:has('confirm')||has('melee')||has('jump'),interact:has('confirm')||has('melee'),jump:has('jump'),select:has('lock'),skip:has('dash')||has('swap'),pause:has('pause'),held:!!(i.firing||i.aim||i.heavyHeld||i.padHeavy)};}
export class OnfootInteraction{
 constructor({mounted,phase,token}){Object.assign(this,{mounted,phase,token,handed:false,wait:0,snapshot:null});}
 pause(){this.mounted.adapter.pause(true);this.mounted.humanObserver?.reset();}
 resume(){this.mounted.adapter.pause(false);this.mounted.humanObserver?.reset();}
 retry(){this.mounted.adapter.restart();this.mounted.humanObserver?.reset();}
 tick(dt,c,token){if(this.handed||token!==this.token)return null;const finish=reason=>{this.handed=true;return{phase:this.phase,currencyDelta:0,reason};};const a=this.mounted.adapter;if(!a.active)return finish('optional traversal fallback');if(c.skip)return finish('optional traversal bypass');
 const action=a.hopEnabled?(c.interact??(c.action&&!c.jump)):c.action;
 if(a.core.state==='route-select'&&!a.lower){if(c.select)a.chooseRoute(a.mode==='M05'?'pursuit':'lower-stairs');else if(action)a.chooseRoute(a.mode==='M05'?'quiet':'upper');}
 else if(a.core.state==='choice'&&!a.lower){if(c.select)a.choose(a.mode==='M05'?'sealed_vault':'archived_choir');else if(action)a.choose(a.mode==='M05'?'broadcast_raw':'broadcast_choir');}
 this.snapshot=a.tick(dt,{move:c.move,run:c.run,quiet:c.quiet,action,lookDX:c.lookDX,lookDY:c.lookDY,jump:!!a.hopEnabled&&!!c.jump});if(!this.snapshot?.active)return finish('optional traversal fallback');if(this.mounted.humanObserver)this.snapshot.humanMotion=this.mounted.humanObserver.sample(dt,{move:c.move,run:c.run,quiet:c.quiet,jump:!!a.hopEnabled&&!!c.jump});this.mounted.pose(dt);
 if(this.snapshot.core.completed){this.wait+=Math.max(0,dt);if(neutral(c)||this.wait>=.75)return finish('optional route complete');}return null;}
}
