import * as T from './vendor/package/build/three.module.js';import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';import {bindHopActor} from './choir-hop.mjs';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const b=await fs.readFile('assets/Verrin_v003_Visual_Locomotion_v004.glb');
function loader(){const l=new GLTFLoader();l.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));return l;}
const results=[];
for(const [name,speed,period,stance,dir] of [['Run',4.2,.6,.22,1],['WalkForward',2.1,.96,.40,1],['Backpedal',2.1,.96,.40,-1]]){
 const g=await loader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const actor=bindHopActor(g,true),hero={pos:new T.Vector3(),yaw:Math.PI};const soles={L:[],R:[]};g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(!o.isSkinnedMesh)return;for(let i=0;i<o.geometry.attributes.position.count;i++){const p=o.localToWorld(o.getVertexPosition(i,new T.Vector3()));if(p.y<.018&&Math.abs(p.x)>.035&&Math.abs(p.x)<.25)soles[p.x<0?'L':'R'].push({o,i});}});actor.play(name,1);let maxSoleFloat=0,maxSolePenetration=0,worstSole=null,maxSlip=0,maxPen=0,maxGap=0,maxHeight=0,maxX=0,contacts=0;const planted={};let t=0;
 for(let i=0;i<Math.round(period*120*3);i++){
  t+=1/120;hero.pos.z=-dir*speed*t;actor.pose(hero,1/120);const bb=actor.skinBounds();maxPen=Math.max(maxPen,-bb.min.y);maxHeight=Math.max(maxHeight,bb.max.y);maxX=Math.max(maxX,Math.abs(bb.min.x),Math.abs(bb.max.x));
  for(const [side,shift] of [['L',0],['R',.5]]){
   const phase=((t/period+shift)%1)*period;const isStance=phase<stance;
   if(!isStance){delete planted[side];continue;}
   const f=actor.bonesByName['Foot'+side].getWorldPosition(new T.Vector3());if(!planted[side])planted[side]=f.clone();maxSlip=Math.max(maxSlip,Math.abs(f.z-planted[side].z));maxGap=Math.max(maxGap,Math.abs(f.y-.094));let sole=Infinity;for(const {o,i} of soles[side])sole=Math.min(sole,o.localToWorld(o.getVertexPosition(i,new T.Vector3())).y);if(sole>maxSoleFloat){maxSoleFloat=sole;worstSole={t,phase,side};}maxSolePenetration=Math.max(maxSolePenetration,-sole);contacts++;
  }
 }
 assert(maxSlip<.01&&maxPen<.012);results.push({name,speed,period,contacts,maxSlip,maxGap,maxPen,maxHeight,maxX,maxSoleFloat,maxSolePenetration,worstSole});actor.clear();
}
console.log(results);await fs.writeFile('gait-contact.test.json',JSON.stringify({results,scope:'actual loaded skin/foot bones, 120Hz samples over 3 cycles, literal ground root travel; no device proof'},null,2));
