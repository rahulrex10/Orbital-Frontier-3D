/** Optional art-only selector. No source simulation, collision, controls or host template mutation. */
export const KESTREL_VISUAL=Object.freeze({flag:'kestrelVisual',file:'Kestrel_base_v001.glb',bytes:44844,sha256:'b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4',foundrySha:'5787d5c52458e410d2df7105165ae2c1bab5132ce4101a5745b10043924d6b4e',scope:'source-flight'});
const expected={min:[-2.880775,-.540000,-3.320000],max:[3.100000,.731000,3.320000],anchors:['Kestrel_Anchor_RootPivot','Kestrel_Anchor_EngineEffect_1','Kestrel_Anchor_Cockpit_or_Lens','Kestrel_Anchor_Nav_L','Kestrel_Anchor_Nav_R']};
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const bytes=b=>b instanceof ArrayBuffer?b:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const safe=f=>{try{f();}catch{}};
function collect(scene){const r=new Set();scene?.traverse(o=>{if(o.geometry)r.add(o.geometry);if(o.skeleton)r.add(o.skeleton);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){r.add(m);for(const v of Object.values(m))if(v?.isTexture)r.add(v);}});return r;}
function dispose(g){if(!g)return;safe(()=>g.scene.removeFromParent());for(const v of collect(g.scene))safe(()=>v.dispose?.());safe(()=>g.scene.clear());}
export function enabled(search,scope){return scope===KESTREL_VISUAL.scope&&new URLSearchParams(search||'').get(KESTREL_VISUAL.flag)==='1';}
export function prepareVisual(T,stock,gltf){
 const part=stock?.Kestrel;if(!part||part.name!=='Kestrel'||!gltf?.scene)throw Error('stock/candidate missing');
 const baseline=part.clone(true);baseline.position.set(0,0,0);baseline.scale.setScalar(1);baseline.updateMatrixWorld(true);
 let sb=new T.Box3().setFromObject(baseline,true);for(const side of ['min','max'])for(let i=0;i<3;i++)if(Math.abs(sb[side].getComponent(i)-expected[side][i])>.0001)throw Error('stock foundry visual bounds mismatch');
 const root=gltf.scene;root.updateMatrixWorld(true);let cb=new T.Box3().setFromObject(root,true);
 for(const side of ['min','max'])for(let i=0;i<3;i++)if(!Number.isFinite(cb[side].getComponent(i))||Math.abs(sb[side].getComponent(i)-cb[side].getComponent(i))>.10)throw Error('candidate bounds outside visual tolerance');
 let primitives=0,triangles=0,skinned=0;root.traverse(o=>{if(o.isMesh){primitives++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;if(o.isSkinnedMesh)skinned++;}});
 if(primitives!==9||triangles!==868||skinned!==0||gltf.animations?.length)throw Error('unexpected candidate visual layout');
 const anchors={};for(const n of expected.anchors){let match=[];root.traverse(o=>{if(o.name===n)match.push(o)});if(match.length!==1)throw Error('missing/duplicate '+n);anchors[n]=match[0].getWorldPosition(new T.Vector3()).toArray();}
 if(anchors.Kestrel_Anchor_RootPivot.some(x=>Math.abs(x)>.00001))throw Error('candidate pivot mismatch');
 const rear=anchors.Kestrel_Anchor_EngineEffect_1;if(Math.abs(rear[0]+2.85)>.10||Math.abs(rear[1])>.01||Math.abs(rear[2])>.01)throw Error('visual rear anchor not near stock plume');
 if(anchors.Kestrel_Anchor_Nav_L[2]<=0||anchors.Kestrel_Anchor_Nav_R[2]>=0||anchors.Kestrel_Anchor_Cockpit_or_Lens[1]<=0)throw Error('visual orientation mismatch');
 const wrapper=new T.Group();wrapper.name='Kestrel';wrapper.add(root);wrapper.updateMatrixWorld(true);
 return {template:wrapper,report:{stockBounds:{min:sb.min.toArray(),max:sb.max.toArray()},candidateBounds:{min:cb.min.toArray(),max:cb.max.toArray()},primitives,triangles,skinned,anchors,stockPlumeOffset:2.85,staticMesh:true,physicsChanged:false}};
}
export async function selectKestrelVisual({THREE,stock,search,scope,readAsset,parseGLB,signal,timeoutMs=5000}){
 if(!enabled(search,scope))return {selected:false,assets:stock,reason:'default off or non-flight scope',close(){}};
 let closed=false,parsed=null,wrapper=null,timer,abortListener;
 const ac=new AbortController();
 const close=()=>{if(closed)return;closed=true;ac.abort();safe(()=>wrapper?.removeFromParent());dispose(parsed);parsed=null;};
 const stop=new Promise((_,reject)=>{abortListener=()=>{ac.abort();reject(Error('cancelled'));};signal?.addEventListener('abort',abortListener,{once:true});if(signal?.aborted)abortListener();timer=setTimeout(()=>{ac.abort();reject(Error('visual asset deadline'));},timeoutMs);});
 try{
  const work=(async()=>{const b=bytes(await readAsset(KESTREL_VISUAL.file,ac.signal));if(ac.signal.aborted)throw Error('cancelled');if(b.byteLength!==KESTREL_VISUAL.bytes||await hash(b)!==KESTREL_VISUAL.sha256)throw Error('candidate digest mismatch');if(ac.signal.aborted)throw Error('cancelled');const g=await parseGLB(b);if(closed||ac.signal.aborted){dispose(g);throw Error('late decoded visual');}parsed=g;return prepareVisual(THREE,stock,g);})();
  const result=await Promise.race([work,stop]);if(ac.signal.aborted||closed)throw Error('cancelled');wrapper=result.template;
  const assets={...stock,Kestrel:wrapper};return {selected:true,assets,report:result.report,close};
 }catch(e){close();return {selected:false,assets:stock,reason:e.message,close(){}};
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abortListener);}
}

// A session-owned authored template is borrowed by source flight clones only.
// skyway.dispose releases its own generated resources, not stock/template geometry.
export function sourceFlightTemplates(stock,selection,free){return !free&&selection?.selected===true?selection.assets:stock;}
