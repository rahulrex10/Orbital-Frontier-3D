import {productionCampaignEnabled} from './prototypeRegistry.js';
/** Optional assets are never allowed to hold entry to the stock game indefinitely.
 * A pending decode may finish after timeout, but its result has no live mutation callback. */
export async function boundedOptionalLoad(load,{timeoutMs=8000,onFailure=()=>{},schedule=setTimeout,cancel=clearTimeout}={}){
 if(typeof load!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<=0)throw new TypeError('invalid optional loader');
 const ac=new AbortController();let timer;
 try{
  const timeout=new Promise((_,reject)=>{timer=schedule(()=>{reject(new Error('optional asset deadline'));ac.abort();},timeoutMs);});
  return await Promise.race([Promise.resolve().then(()=>load(ac.signal)),timeout]);
 }catch(e){ac.abort();try{onFailure(e);}catch{}return null;}
 finally{if(timer!==undefined)cancel(timer);}
}

/** Combined review only: keep individual deadlines, but share one absolute
 * optional-boot budget from the first optional invocation. No required source
 * asset load is wrapped. A late result has no live assignment callback.
 * Deliberately avoids parallelizing all optional geometry on mobile. */
export function createOptionalBootLoader(search='',{budgetMs=12000,now=()=>performance.now()}={}){
 if(new URLSearchParams(search).get('shatteredOrbitPreview')!=='1'&&!productionCampaignEnabled(search))return boundedOptionalLoad;
 if(!Number.isFinite(budgetMs)||budgetMs<=0||typeof now!=='function')throw new TypeError('invalid optional boot budget');
 let deadline=null;
 const notify=(options,error)=>{try{options.onFailure?.(error);}catch{}};
 return async (load,options={})=>{
  const t=now();if(!Number.isFinite(t)){notify(options,Error('optional boot clock unavailable'));return null;}
  if(deadline===null)deadline=t+budgetMs;
  const remain=deadline-t;if(remain<=0){notify(options,Error('combined optional boot budget exhausted; stock fallback'));return null;}
  const ownTimeout=options.timeoutMs??8000;
  if(!Number.isFinite(ownTimeout)||ownTimeout<=0)throw new TypeError('invalid optional loader');
  const value=await boundedOptionalLoad(load,{...options,timeoutMs:Math.min(ownTimeout,remain)});
  // If the main thread was blocked past the deadline while decode resolved,
  // do not assign that late result to a live optional boot variable.
  if(now()>=deadline){if(value!==null)notify(options,Error('combined optional boot late value ignored'));return null;}
  return value;
 };
}
