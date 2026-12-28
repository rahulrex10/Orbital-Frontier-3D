import {MoonPass,eligible} from './prototypes/moon-survey/moonPass.mjs';
import {makeMoonPassView} from './prototypes/moon-survey/moonPassView.mjs';
const FILES={'foundry.glb':'5787d5c52458e410d2df7105165ae2c1bab5132ce4101a5745b10043924d6b4e','lumen_modular_kit.glb':'b1407d38f24eb40122ce3da8716bb0eff4a2d7447a222a1ff741d0a99afb246a'};
export const moonEnabled=search=>new URLSearchParams(search).get('m09SurveyFlyby')==='1';
export function moonGate(search,mi,pi,phase,receipts,token,finished){
 return !finished&&Number.isInteger(token)&&phase?.type==='crossing'&&phase.mode==='transit'&&eligible(search,{mission:mi,phase:pi,label:phase.label,sourceCompleted:receipts})?{token,phase}:null;
}
function disposeRoot(root){
 const owned=new Set();
 root?.traverse(o=>{if(o.geometry)owned.add(o.geometry);for(const m of [].concat(o.material||[])){owned.add(m);for(const v of Object.values(m))if(v?.isTexture)owned.add(v);}});
 for(const r of owned)try{r.dispose?.();}catch{}root?.clear();
}
export async function loadMoonAssets({fetchAsset,parseGLB,signal,timeoutMs=6000,subtle=globalThis.crypto?.subtle}){
 const abort=new AbortController(),roots=[];let closed=false,timer;
 const dispose=()=>{if(closed)return;closed=true;abort.abort();for(const r of roots)disposeRoot(r);roots.length=0;};
 const stop=()=>dispose();signal?.addEventListener('abort',stop,{once:true});if(signal?.aborted)stop();
 try{
  if(closed||!subtle)throw Error('moon asset load unavailable');
  const task=async()=>{
   for(const [name,hash] of Object.entries(FILES)){
    if(closed)throw Error('moon asset cancelled');
    const b=await fetchAsset(name,abort.signal);
    const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
    if(h!==hash||closed)throw Error('moon asset mismatch/cancelled');
    const decoded=await parseGLB(b,name),root=decoded.scene;
    if(closed){disposeRoot(root);throw Error('late moon asset');}
    roots.push(root);
   }
   return {foundry:roots[0],lumen:roots[1],dispose};
  };
  const cancel=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('moon survey deadline')),timeoutMs);abort.signal.addEventListener('abort',()=>reject(Error('moon survey cancelled')),{once:true});});
  return await Promise.race([task(),cancel]);
 }catch{dispose();return null;}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',stop);}
}
export function moonInput(input){
 const has=k=>input.pressed?.has(k)??false;
 return {x:input.moveX,y:input.moveY,boost:!!input.firing,choice:has('lock')?'inner':has('melee')?'outer':null,confirm:has('confirm')||has('jump'),skip:has('dash'),pause:has('pause')};
}
export class MoonRuntime{
 constructor({THREE,assets,token,opts}){
  Object.assign(this,{THREE,assets,token,opts:{...opts},pass:new MoonPass(),closed:false,handed:false,view:null});
 }
 step(dt,c,token){
  if(this.closed||this.handed||token!==this.token||this.pass.paused)return null;
  if(c.skip)this.pass.skip();
  else if(this.pass.status==='choose'&&c.choice&&this.pass.choose(c.choice))this.view=makeMoonPassView(this.THREE,this.pass,this.assets);
  else if(this.pass.status==='retry'&&c.confirm)this.retry();
  else if(this.pass.status==='arrival'&&c.confirm){}
  else{this.pass.tick(dt,{x:c.x,y:c.y,boost:c.boost});return null;}
  if(this.pass.status==='skip'||this.pass.status==='arrival'&&c.confirm){
   const h=this.pass.handoff();if(!h||h.currencyDelta!==0||h.sourceComplete||!h.continueStock)throw Error('invalid moon ticket');
   this.handed=true;return {opts:{...this.opts},token:this.token,currencyDelta:0,sourceComplete:false};
  }
  return null;
 }
 pause(){this.pass.setPaused(true);}resume(){this.pass.setPaused(false);}
 retry(){const paused=this.pass.paused;this.clearView();this.pass.reset();this.pass.setPaused(paused);}
 clearView(){const v=this.view;this.view=null;try{v?.dispose();}catch{}}
 close(){if(this.closed)return;this.closed=true;this.clearView();this.assets.dispose();}
 get snapshot(){return this.pass.snapshot();}
}
