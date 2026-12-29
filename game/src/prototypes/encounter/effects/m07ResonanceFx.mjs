// Decorative-only native Three.js extension. Source controller is the sole state/reward owner.
import {CrystalResonance} from './resonance.mjs';
import design from './crystal_resonance.effect.json' with {type:'json'};
const RINGS=['inner','middle','outer'];
const required=['M07/P0/wave','M07/P1/boss:GATE SENTINEL'];
const safe=f=>{try{return f()}catch{return undefined}};
export function decorateM07Interaction({THREE,mounted,Interaction,search='',motionReduced=()=>false}){
 const real=mounted?.controller;
 const base=()=>({interaction:new Interaction(real),dispose:()=>{},effect:null});
 const state=safe(()=>real.status().snapshot);
 if(!mounted?.active||!real?.active||state?.mission!=='M07'||state.sourceCompleted?.join('|')!==required.join('|')||
    new URLSearchParams(search).get('m07ResonanceFx')!=='1')return base();
 let v,closed=false;
 try{
  const positions=RINGS.map(k=>{
   const matches=real.root.getObjectsByProperty('name','Resonance_'+k);
   if(matches.length!==1)throw Error('native FX missing authored pivot');
   return real.root.worldToLocal(matches[0].getWorldPosition(new THREE.Vector3())).toArray();
  });
  v=new CrystalResonance({THREE,scene:real.root,design,enabled:true,reducedMotion:motionReduced()});
  const seen=new Set(RINGS.filter((k,i)=>state.puzzle.locked[i]||state.issued.includes('M07/'+state.runId+'/ring-locked-'+k)));
  const dispose=()=>{if(closed)return;closed=true;safe(()=>v.dispose());};
  const reduced=()=>safe(()=>{const val=!!motionReduced();if(v.reducedMotion!==val)v.setReducedMotion(val)});
  const p=new Proxy(real,{get(target,key){
   if(key==='input')return action=>{
    if(closed||action?.type!=='CONFIRM_RING')return target.input(action);
    const before=safe(()=>target.status().snapshot),ok=target.input(action),after=safe(()=>target.status().snapshot);
    safe(()=>{
     if(!ok||!target.active||before?.paused||before?.stage!=='align'||after?.runId!==state.runId)return;
     const i=before.puzzle.selected,k=RINGS[i];
     if(before.puzzle.locked[i]||!after.puzzle.locked[i]||seen.has(k))return;
     seen.add(k);reduced();
     // Actual authored ring center, with a narrow matte arc in its visible XY plane.
     const id='M07/'+state.runId+'/ring-locked-'+k;
     const pos=positions[i].slice();pos[2]+=1.25;
     if(v.emit(id,pos)){
      const e=v.active.get(id);e.group.rotation.x=Math.PI/2;
      e.group.scale.setScalar([4.65,5.75,7.45][i]);
     }
    });return ok;
   };
   if(key==='tick')return ms=>{const r=target.tick(ms);safe(()=>{reduced();if(target.active)v.tick(ms/1000);else dispose()});return r};
   if(key==='pause')return ()=>{const r=target.pause();safe(()=>v.setPaused(true));return r};
   if(key==='resume')return ()=>{const r=target.resume();safe(()=>{reduced();v.setPaused(false)});return r};
   if(key==='reset')return ()=>{safe(()=>v.clear());return target.reset()};
   if(key==='detach')return ()=>{dispose();return target.detach()};
   return Reflect.get(target,key,target);
  }});
  const interaction=new Interaction(p),origTick=interaction.tick.bind(interaction);
  interaction.tick=(dt,c)=>{
   reduced();if(c.skip||interaction.departure||!real.active)safe(()=>v.clear());
   const r=origTick(dt,c);if(r?.settle)dispose();return r;
  };
  return {interaction,dispose,effect:v};
 }catch{safe(()=>v?.dispose());return base()}
}
