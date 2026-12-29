/** M12 Bible v3 p86: genuine peaceful C02 replacement only after the physical three-channel dam restoration. */
import * as T from 'three';
import {mountM12Physical} from './prototypes/shelter/runtime/m12PhysicalHost.mjs';
import {STATIONS,atDistance,LENGTH} from './prototypes/shelter/runtime/m12Physical.mjs';
import {PHASES} from './prototypes/shelter/runtime/shelter_dam.mjs';
import {loadJoraVisual} from './joraVisual.mjs';
import {loadTaroVisual} from './taroVisual.mjs';
import {validateAssetBytes} from './m02GliderMode.js';
const GLIDER='m02_sunstone_scene.glb',safe=f=>{try{f();}catch{}},near=(a,b)=>Math.abs(a-b)<.08;
export const M12_ARRIVAL=[['LIRA','We can restart it from the upper control.'],['VERRIN','And own all three routes again?'],['LIRA',"You're thinking of the other alignment."],['VERRIN',"Let's try it here."]];
export const M12_JORA=[['JORA','I thought I was keeping the city together. I would like you back.'],['VERRIN',"I'll help keep the roads open. I'm not coming back to your deck."],['JORA','Where will you go?'],['VERRIN',"I haven't decided."]];
export const M12_TARO=['TARO','There. It flies now.'];
const V=(x,y,z)=>new T.Vector3(x,y,z);
export function peacefulRequested(search){const q=new URLSearchParams(search);return ['m12Dam','m12Physical','m12PeacefulFarewell'].every(k=>q.get(k)==='1');}
function resources(root,set){root?.traverse(o=>{if(o.geometry)set.add(o.geometry);if(o.skeleton)set.add(o.skeleton);for(const m of [o.material].flat().filter(Boolean)){set.add(m);for(const x of Object.values(m))if(x?.isTexture)set.add(x);}});}
function releaseRoots(roots){const set=new Set();for(const root of roots){safe(()=>root.removeFromParent());safe(()=>resources(root,set));}for(const x of set)safe(()=>x.dispose?.());for(const root of roots)safe(()=>root.clear());}
function nativeSpeaker(bundle,scene,support,x,z,yaw,dam){const h=support(x,z,.45);if(h===null)throw Error('Farewell NPC support');const root=bundle.root;root.position.set(x,h,z);root.rotation.y=yaw;root.updateMatrixWorld(true);const mix=new T.AnimationMixer(root),idle=mix.clipAction(bundle.idle);idle.play();mix.update(0);root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root,true);if(!Number.isFinite(box.min.y)||box.max.y-box.min.y<1||box.max.y-box.min.y>2.25)throw Error('Farewell native actor envelope');root.position.y+=h-box.min.y;root.updateMatrixWorld(true);const ray=new T.Raycaster();for(const height of [.3,.8,1.45])for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){ray.set(V(x,h+height,z),V(Math.cos(angle),0,Math.sin(angle)));ray.far=.36;if(ray.intersectObject(dam,true).length)throw Error('Farewell NPC body clearance');}scene.add(root);return {root,mix,idle,ground:h,update(dt){mix.update(dt);root.updateMatrixWorld(true);},close(){safe(()=>mix.stopAllAction());safe(()=>mix.uncacheRoot(root));safe(()=>root.removeFromParent());safe(()=>bundle.dispose());}};}
export class PeacefulFarewell {
 #issued=null;
 constructor({base,water,sourcePhase,token,jora,taro,prop,view,reducedMotion=false}){Object.assign(this,{base,water,sourcePhase,token,jora,taro,prop,view,reducedMotion,stage:'restore',lineIndex:0,lastLine:'',lineAge:0,glideT:0,handed:false,awaitNeutral:true,checkpoint:STATIONS[1],paused:false});this.prop.visible=false;this.jora.root.visible=this.taro.root.visible=false;this.home=V(13.15,taro.ground+1.2,11.55);this.prop.position.copy(this.home);}
 get data(){return this.base.data;} get s(){return this.base.s;} get operation(){return this.base.operation;}
 get status(){return this.water.status();}
 stationReady(goal){const index=STATIONS.indexOf(goal);return index>=0&&near(this.s,goal)&&this.data?.location==='deck'+index;}
 get prompt(){if(this.stage==='restore'){const p=this.base.prompt,close=this.stationReady(p.goal);return {...p,near:p.near&&close,label:close||p.operation?p.label:(p.channels.every(Boolean)?'Return to central console':'Walk to console '+(STATIONS.indexOf(p.goal)+1))};}const goal=this.stage==='jora'?STATIONS[0]:['taro','glide','witness'].includes(this.stage)?STATIONS[2]:STATIONS[1];const close=this.stationReady(goal);const label=this.stage==='jora'?(close?'Talk with Jora · '+(this.lineIndex+1)+'/4':'Cross the restored west bridge to Jora'):this.stage==='taro'?(close?'Talk to Taro and release the paper glider':'Cross both restored bridges to Taro'):this.stage==='glide'?'Watch the glider over the canal':this.stage==='witness'?'Confirm you saw the paper glider':this.stage==='return'?(close?'Confirm the restored community record':'Return to the central overlook'):'Choose to depart the open horizon';return{position:this.s,goal,near:close,channels:[...this.data.channels],operation:0,label,line:this.lastLine,stage:this.stage};}
 update(dt){if(this.stage==='restore')return;this.jora.update(dt);this.taro.update(dt);if(this.stage==='glide'){this.glideT=Math.min(1,this.glideT+dt/1.2);const p=this.glideT;this.prop.position.set(this.home.x+1.8*p,this.home.y+(this.reducedMotion?0:Math.sin(Math.PI*p)*.32)-.18*p,this.home.z+2.15*p);if(p===1){this.stage='witness';this.awaitNeutral=true;}}}
 emit(row){this.lastLine=row[0]+': '+row[1];this.lineAge=0;}
 pause(){this.paused=true;this.awaitNeutral=true;this.base.pause();}
 resume(){this.paused=false;this.awaitNeutral=true;this.base.resume();}
 retry(){this.base.retry();this.resume();/* Base route checkpoints remain on authored floor. Dialogue/channel state retained. */}
 finish(reason){this.handed=true;return{phase:this.sourcePhase,currencyDelta:0,reason};}
 consumeCompletion(handoff,token,phase){if(!handoff||this.#issued!==handoff||token!==this.token||phase!==this.sourcePhase)return false;try{const p=this.water.status(),payload=p?.run?.checkpoint?.payload;if(p?.run?.status!=='complete'||p?.visual?.mode!=='wet'||payload?.location!=='deck1'||!Array.isArray(payload.channels)||payload.channels.length!==3||!payload.channels.every(v=>v===true)||payload.farewell!=='departed'||payload.departed!==true)return false;this.#issued=null;return true;}catch{return false;}}
 tick(dt,c,token){if(this.handed||token!==this.token)return null;if(c.skip)return this.finish('M12 peaceful optional bypass');if(this.paused)return null;if(!Number.isFinite(dt)||dt<0||dt>.25)return null;
  if(this.stage==='restore'){const h=this.base.tick(dt,{...c,confirm:!!c.confirm&&this.prompt.near},token);this.awaitNeutral=this.base.awaitNeutral;if(h)return this.finish(h.reason);if(this.water.status().phase===PHASES.M12.outro){if(!this.data.channels.every(Boolean)||this.water.status().visual.mode!=='wet'||!this.stationReady(STATIONS[1]))return this.finish('M12 wet state missing');this.stage='jora';this.jora.root.visible=this.taro.root.visible=true;this.prop.visible=true;this.awaitNeutral=true;}return null;}
  if(!this.water.active||!this.data.channels.every(Boolean)||this.water.status().visual.mode!=='wet')return this.finish('M12 water state lost');
  if(this.awaitNeutral){if(!c.move&&!c.confirm&&!c.held){const h=this.base.tick(dt,{...c,move:0,confirm:false,skip:false},token);if(h)return this.finish(h.reason);this.awaitNeutral=!!this.base.awaitNeutral;}this.update(dt);return null;}
  this.lineAge+=dt;const p=this.prompt;
  if(c.confirm&&p.near&&Math.abs(c.move)<.1){
   if(this.stage==='jora'){if(this.lineIndex&&this.lineAge<.22)return null;this.emit(M12_JORA[this.lineIndex++]);if(this.lineIndex===M12_JORA.length){this.stage='taro';this.awaitNeutral=true;}}
   else if(this.stage==='taro'){this.emit(M12_TARO);this.stage='glide';this.glideT=this.reducedMotion?1:0;this.awaitNeutral=true;}
   else if(this.stage==='witness'){this.stage='return';this.awaitNeutral=true;}
   else if(this.stage==='return'){if(!this.water.input({type:'FAREWELL',action:'observe_glider'}).ok)return this.finish('M12 farewell record unavailable');this.stage='depart';this.awaitNeutral=true;}
   else if(this.stage==='depart'){if(!this.water.input({type:'FAREWELL',action:'depart'}).ok||this.water.status().run.status!=='complete')return this.finish('M12 farewell departure rejected');const h=this.finish('M12 peaceful farewell completed');this.#issued=h;return h;}
  }
  // Reuse the physical actor, ordered checkpoints and exact dry/wet collision network; block the old central marker confirmations.
  const stop=this.stage==='glide'||(['witness','depart'].includes(this.stage)&&this.prompt.near);const h=this.base.tick(dt,{...c,move:stop?0:c.move,confirm:false,skip:false},token);if(h)return this.finish(h.reason);this.update(dt);return null;
 }
}
export async function mountM12PeacefulFarewell(args){const {gate,view,signal,fetchAsset,loader,subtle=globalThis.crypto?.subtle,timeoutMs=10000}=args;if(!peacefulRequested(gate?.search)||gate?.mission!=='M12'||!subtle)return{active:false,reason:'M12 peaceful gate'};
 const ac=new AbortController();let closed=false,base,jb,tb,jora,taro,owned=[],prop,abort,timer;const detach=()=>{if(closed)return;closed=true;ac.abort();safe(()=>jora?.close());if(!jora)safe(()=>jb?.dispose());safe(()=>taro?.close());if(!taro)safe(()=>tb?.dispose());releaseRoots(owned);safe(()=>base?.detach());};
 const guard=(value,dispose)=>{if(closed||ac.signal.aborted){safe(()=>dispose(value));throw Error('M12 late decode');}return value;};
 try{const work=Promise.all([
 mountM12Physical({...args,signal:ac.signal}).then(x=>{base=guard(x,b=>b.detach?.());if(!x.active)throw Error(x.reason);return x;}),
 loadJoraVisual({fetchAsset,loader,subtle,signal:ac.signal,timeoutMs,revision:'v004'}).then(x=>jb=guard(x,b=>b.dispose())),
 loadTaroVisual({fetchAsset,loader,subtle,signal:ac.signal,timeoutMs}).then(x=>tb=guard(x,b=>b.dispose())),
 (async()=>{const bytes=await validateAssetBytes(GLIDER,await fetchAsset(GLIDER,ac.signal),subtle);if(ac.signal.aborted)throw Error('M12 glider aborted');const g=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');const root=guard(g.scene,r=>releaseRoots([r]));owned.push(root);root.updateMatrixWorld(true);const names=root.getObjectsByProperty('name','M02_Glider_Interaction');if(names.length!==1)throw Error('M12 unique adult Taro glider missing');prop=names[0];prop.matrixWorld.decompose(prop.position,prop.quaternion,prop.scale);prop.removeFromParent();prop.name='M12_Taro_Paper_Glider';owned.push(prop);const keeper=new Set(),unused=new Set();resources(prop,keeper);resources(root,unused);for(const x of unused)if(!keeper.has(x))safe(()=>x.dispose?.());safe(()=>root.clear());owned=owned.filter(x=>x!==root);return prop;})()]);
 await Promise.race([work,new Promise((_,reject)=>{abort=()=>{ac.abort();reject(Error('M12 farewell cancelled'));};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();timer=setTimeout(abort,timeoutMs);})]);if(ac.signal.aborted)throw Error('M12 farewell aborted');
 jora=nativeSpeaker(jb,view.scene,base.runtime.support,-13.8,11.55,Math.PI/2,base.controller.root.children[1]);taro=nativeSpeaker(tb,view.scene,base.runtime.support,13.8,11.55,-Math.PI/2,base.controller.root.children[1]);view.scene.add(prop);const runtime=new PeacefulFarewell({base:base.runtime,water:base.controller,sourcePhase:args.sourcePhase,token:args.token,jora,taro,prop,view,reducedMotion:args.reducedMotion});
 return{...base,runtime,detach,pose(aspect,reduced){runtime.reducedMotion=!!reduced||!!args.reducedMotion;base.pose(aspect,reduced);}};
 }catch(e){detach();safe(()=>args.onError?.(e));return{active:false,reason:e.message};}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
