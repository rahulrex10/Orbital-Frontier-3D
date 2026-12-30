/** Native civilian view/flat gait only. Existing ShelterWalk owns every rescue state and source handoff. */
import * as T from 'three';
import {HUMAN_PROFILES,HumanMotionController} from './human-motion-faction.mjs';
import {bindFactionActor,planFactionRoute,makeFactionWalker,factionDriver} from './faction-motion.mjs';
export const NATIVE_FLAG='m06CivilianNative';
const BASIN={name:'Basin_Civilian_Preview.glb',sha256:'3c48be73537958eebd46647ab43a8e3b45b6599e97f368242ce7d9bb2e518efc',bytes:3923188,profile:'Basin-59-native-v001'};
const SKY={name:'Sky_Civilian_Preview.glb',sha256:'e35f65ea6bf7cd9bbabbfe590139571a2499f4a5330db94857c719e4c807b861',bytes:3866288,profile:'Sky-59-native-v001'};
// Visual proposals only: two lower-city workers and one sky-service crew uniform. No source names/canon assigned.
export const CREW_PINS=Object.freeze([Object.freeze({...BASIN,index:0,start:[7,5,9.1],end:[0,5,9.1],stride:.36,leaderSpeed:.76,allowed:['COL_Walk1','COL_RescueSpur0','COL_Refuge0']}),Object.freeze({...BASIN,index:1,start:[-7,5,-2.7],end:[0,5,-2.7],stride:.28,leaderSpeed:.59,allowed:['COL_Walk3','COL_RescueSpur1','COL_Refuge1'],cloth:[.25,.29,.13]}),Object.freeze({...SKY,index:2,start:[7,5,-14.5],end:[0,5,-14.5],stride:.36,leaderSpeed:.76,allowed:['COL_Walk5','COL_RescueSpur2','COL_Refuge2']})]);
const V=a=>new T.Vector3(...a),safe=f=>{try{f()}catch{}},near=(a,b,d)=>a.distanceTo(b)<=d;
export const nativeCrewRequested=search=>{const q=new URLSearchParams(search);return q.get('m06ShelterWalk')==='1'&&q.get(NATIVE_FLAG)==='1';};
export function m06FlatWorld(sampler,pin){const allowed=new Set(pin.allowed);return{floor(x,z,y=5){const f=sampler.floor({x,y,z},.22);return f&&allowed.has(f.node)&&Math.abs(f.y-5)<.002?{name:f.node,top:f.y}:null},clear(p){if(Math.abs(p.y-5)>.002||!sampler.bodyClear(p,1.92))return false;for(const [x,z] of [[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45],[.32,.32],[-.32,.32],[.32,-.32],[-.32,-.32]]){const f=sampler.floor({x:p.x+x,y:p.y,z:p.z+z},.22);if(!f||!allowed.has(f.node)||Math.abs(f.y-5)>.002)return false;}return true;}};}
function dispose(root){const seen=new Set();safe(()=>root.removeFromParent());safe(()=>root.traverse(o=>{for(const x of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean).flatMap(m=>[m,...Object.values(m).filter(t=>t?.isTexture)])])if(x&&!seen.has(x)){seen.add(x);safe(()=>x.dispose?.());}}));safe(()=>root.clear());}
export async function mountNativeCrewSlot({pin,scene,sampler,proxy,fetchAsset,loader,signal,timeoutMs=5500,subtle=globalThis.crypto?.subtle}){
 if(!CREW_PINS.includes(pin)||!scene||!sampler||!proxy||!subtle||signal?.aborted)return{active:false,reason:'native crew gate'};
 const ac=new AbortController();let actor,walker,controller,root,closed=false,timer,abort,originalVisible=proxy.visible;
 const detach=()=>{if(closed)return;closed=true;ac.abort();safe(()=>controller?.dispose());if(root)dispose(root);safe(()=>proxy.visible=originalVisible);};
 try{
  const world=m06FlatWorld(sampler,pin),plan=planFactionRoute(world,pin.start,pin.end,pin.stride);if(!plan)throw Error('unverified M06 straight crew route '+pin.index);
  const work=(async()=>{const raw=await fetchAsset(pin.name,ac.signal),bytes=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);if(bytes.length!==pin.bytes||closed||ac.signal.aborted)throw Error('civilian asset length/abort');
   const sha=Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');if(sha!==pin.sha256||closed||ac.signal.aborted)throw Error('civilian SHA/abort');
   const g=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');if(closed||ac.signal.aborted){dispose(g.scene);throw Error('late civilian decode');}root=g.scene;return g;})();
  const g=await Promise.race([work,new Promise((_,reject)=>{abort=()=>{ac.abort();reject(Error('civilian cancelled'));};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();timer=setTimeout(()=>{ac.abort();reject(Error('civilian deadline'));},timeoutMs);})]);
  if(signal?.aborted||ac.signal.aborted||closed)throw Error('civilian cancelled');
  const profile=HUMAN_PROFILES[pin.profile];actor=bindFactionActor(g,profile);
  // Slot-1 is a separate parsed instance. Only its owned cloth palette is changed; face, skin/rig/weights and clips unchanged.
  if(pin.cloth){const mats=new Set();root.traverse(o=>{for(const m of [o.material].flat().filter(Boolean))if(m.name==='Faction_Cloth')mats.add(m);});if(!mats.size)throw Error('civilian cloth binding lost');for(const m of mats)m.color.setRGB(...pin.cloth);}
  const restart=()=>{controller?.dispose();walker=makeFactionWalker(actor,world,plan);const bind=factionDriver(actor,walker,profile,pin.sha256);controller=new HumanMotionController(pin.profile,bind.descriptor,bind.driver);controller.tick(0,{});scene.add(root);root.visible=true;proxy.visible=false;};
  restart();
  const own={active:true,pin,actor,world,plan,get walker(){return walker;},get controller(){return controller;},get visible(){return root.visible;},setVisible(v){if(!closed){root.visible=!!v;proxy.visible=false;}},get status(){return controller.snapshot();},reset(){if(closed)return false;try{restart();return true;}catch{detach();return false;}},pause(v){if(!closed)controller.pause(v);},neutral(){if(!closed)controller.tick(0,{});},detach,
   step(dt,player){if(closed)return{fault:'detached civilian'};const current=V(controller.snapshot().position),end=V(pin.end),sign=Math.sign(pin.start[0]);const p=player;
    const ahead=(p.x-current.x)*sign<=-.30&&Math.abs(p.z-pin.start[2])<=.55&&Math.abs(p.y-5)<.03&&near(p,current,2.2);
    const atExit=near(p,end,.55);const snap=controller.tick(dt,{guide:ahead||atExit});
    if(snap.fault){detach();return{fault:snap.fault};}
    return{position:snap.position,done:snap.done,mode:snap.mode,contact:snap.contact,grounded:snap.grounded,fault:null};
   }
  };return own;
 }catch(err){detach();return{active:false,reason:err.message};}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
