import * as T from './vendor/package/build/three.module.js';import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';import {bindHopActor} from './choir-hop.mjs';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const b=await fs.readFile('assets/Verrin_v003_Visual_Locomotion_v004.glb');const l=new GLTFLoader();l.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));const g=await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const a=bindHopActor(g,true);const results=[];let worstPen=0,maxHeight=0,maxX=0,maxFront=0,maxRear=0;
for(const [name,period] of [['Idle',2.0417],['Run',.6],['WalkForward',.96],['Backpedal',.96]])for(let j=0;j<8;j++){
 a.clear();const hero={pos:new T.Vector3(),yaw:Math.PI};a.play(name,1);a.pose(hero,period*j/8);a.play('HopAir');let min=Infinity;
 for(let i=1;i<=Math.ceil(.48*120);i++){const u=Math.min(1,i/(.48*120));hero.pos.set(0,.24*4*u*(1-u),-.8*u);a.pose(hero,1/120);const q=a.skinBounds();min=Math.min(min,q.min.y);worstPen=Math.max(worstPen,-q.min.y);maxHeight=Math.max(maxHeight,q.max.y-hero.pos.y);maxX=Math.max(maxX,Math.abs(q.min.x),Math.abs(q.max.x));maxFront=Math.max(maxFront,hero.pos.z-q.min.z);maxRear=Math.max(maxRear,q.max.z-hero.pos.z);}
 results.push({name,phase:j/8,min});
}
console.log({worstPen,maxHeight,maxX,maxFront,maxRear,samples:results.length*58});assert(worstPen<.025&&maxHeight<2.12&&maxX<.45&&maxFront<.65&&maxRear<1.12);
await fs.writeFile('gait-hop-transition.test.json',JSON.stringify({status:'PASS',worstPen,maxHeight,maxX,maxFront,maxRear,samples:results.length*58,results},null,2));
