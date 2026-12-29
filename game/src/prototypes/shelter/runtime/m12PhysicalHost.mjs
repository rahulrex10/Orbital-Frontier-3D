// Optional alternative to M12 marker survey; host injects existing stock gate,
// pinned asset loader, and original ShelterDamRuntime mount, never modifies source rewards.
import * as T from 'three';
import {makeSupport,M12PhysicalInteraction} from './m12Physical.mjs';
import {HUMAN_ASSETS} from '../../../verrinHumanFamily.js';
export function m12PhysicalInput(input){
 const has=k=>input.pressed?.has(k)??false;
 const value=Number.isFinite(input.moveY)?T.MathUtils.clamp(input.moveY,-1,1):0;
 return {move:Math.abs(value)<.12?0:value,confirm:has('confirm')||has('melee'),skip:has('dash'),pause:has('pause'),held:!!(input.firing||input.aim||input.heavyHeld||input.padHeavy)};
}
export const M12_ACTOR={name:'Verrin_v002_PosePreview.glb',sha256:'e1847f8311f88521f58d7c518093ac295e67d8220cf5880ad0108a09272cc9fc',bytes:4965708};
const safe=f=>{try{f();}catch{}};
function release(root){const rs=new Set();safe(()=>root.removeFromParent());safe(()=>root.traverse(o=>{if(o.geometry)rs.add(o.geometry);if(o.skeleton)rs.add(o.skeleton);for(const m of [o.material].flat().filter(Boolean)){rs.add(m);for(const x of Object.values(m))if(x?.isTexture)rs.add(x);}}));for(const x of rs)safe(()=>x.dispose?.());safe(()=>root.clear());}
export async function mountM12Physical({gate,view,sourcePhase,token,fetchAsset,loader,signal,timeoutMs=10000,subtle=globalThis.crypto?.subtle,mountShelter,bindActor,bindings,onError,human=false}){
 if(gate?.mission!=='M12'||gate.phase!=='M12.C02'||gate.receipt?.phase!=='M12.C01'||gate.receipt.runToken!==token||gate.runToken!==token||sourcePhase?.type!=='boss'||sourcePhase.name!=='THE HOLLOW WARDEN'||new URLSearchParams(gate.search).get('m12Physical')!=='1'||!subtle||!Number.isFinite(timeoutMs)||timeoutMs<=0)return{active:false,reason:'physical source gate'};
 const ac=new AbortController(),owned=new Set();let mounted,actor,closed=false,timer,ab;
 const detach=()=>{if(closed)return;closed=true;ac.abort();safe(()=>mounted?.detach());safe(()=>actor?.reset());for(const g of owned)release(g);owned.clear();};
 async function load(name,pin,bytes){const raw=await fetchAsset(name,ac.signal);const b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);if(ac.signal.aborted||bytes&&b.length!==bytes)throw Error('physical length/abort');const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==pin||ac.signal.aborted)throw Error('physical SHA/abort');const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(closed||ac.signal.aborted){release(g.scene);throw Error('physical late decode');}owned.add(g.scene);return g;}
 try{
  const b=bindings.m12,actorPin=human?HUMAN_ASSETS.pose:M12_ACTOR;
  const work=Promise.all([mountShelter({gate,view,fetchAsset,loader,signal:ac.signal,timeoutMs,subtle,onError}).then(m=>{if(closed){m.detach?.();throw Error('late survey mount');}mounted=m;return m;}),load(b.dry_collision,bindings.file_hashes[b.dry_collision]),load(b.wet_collision,bindings.file_hashes[b.wet_collision]),load(actorPin.name,actorPin.sha256,actorPin.bytes)]);
  const [m,dc,wc,a]=await Promise.race([work,new Promise((_,reject)=>{ab=()=>{ac.abort();reject(Error('physical cancelled'));};signal?.addEventListener('abort',ab,{once:true});if(signal?.aborted)ab();timer=setTimeout(()=>{ac.abort();reject(Error('physical deadline'));},timeoutMs);})]);if(!m.active||signal?.aborted||ac.signal.aborted)throw Error(m.reason||'physical mount aborted');
  const [dry,wet]=m.controller.root.children,support=makeSupport(dry,dc.scene,wet,wc.scene),bones=new Set();a.scene.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.bones.forEach(b=>bones.add(b));});if(bones.size!==59)throw Error('physical actor bone mismatch');actor=bindActor(a,['Idle','Walk']);view.scene.add(actor.scene);
  const runtime=new M12PhysicalInteraction({controller:m.controller,sourcePhase,token,support,actor,visualBindings:b.channels});const camera=view.camera;
  return{active:true,controller:m.controller,runtime,actor,detach,pose(aspect,reduced){const p=actor.scene.position;camera.aspect=aspect>0?aspect:1;camera.position.set(T.MathUtils.clamp(p.x+3.2,-13,13),p.y+5.4,p.z+8.2);camera.lookAt(p.x,p.y+1.3,p.z-3);camera.updateProjectionMatrix();},leases:m.leases};
 }catch(e){detach();safe(()=>onError?.(e));return{active:false,reason:e.message};}finally{clearTimeout(timer);signal?.removeEventListener('abort',ab);}
}
