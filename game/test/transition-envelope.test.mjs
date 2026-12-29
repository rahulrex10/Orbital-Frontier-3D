import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {bindHopActor,HOP} from '../src/prototypes/onfoot/runtime/choir-hop.mjs';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const b=await fs.readFile(new URL('../../web/Verrin_v003_HopAir.glb',import.meta.url));function loader(){const l=new GLTFLoader();l.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));return l;}
const variants=[];let maxPenetration=0,maxX=0,maxFront=0,maxRear=0,maxHeight=0;
for(const [clip,t] of [['Idle',.2],...Array.from({length:8},(_,i)=>['Walk',1.375*i/8])]){
 const g=await loader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const a=bindHopActor(g),hero={pos:new T.Vector3(0,0,0),yaw:Math.PI};a.play(clip);a.pose(hero,t);a.play('HopAir');let min=Infinity;for(let i=1;i<=Math.ceil(.48*120);i++){
  const u=Math.min(1,i/(.48*120));hero.pos.set(0,.24*4*u*(1-u),-.8*u);a.pose(hero,1/120);
  const bb=a.skinBounds();min=Math.min(min,bb.min.y);maxPenetration=Math.max(maxPenetration,-bb.min.y);maxX=Math.max(maxX,Math.abs(bb.min.x),Math.abs(bb.max.x));maxFront=Math.max(maxFront,hero.pos.z-bb.min.z);maxRear=Math.max(maxRear,bb.max.z-hero.pos.z);maxHeight=Math.max(maxHeight,bb.max.y-hero.pos.y);
 }variants.push({clip,t,minWorldY:min});a.clear();
}
console.log({maxPenetration,maxX,maxFront,maxRear,maxHeight,variants});assert(maxPenetration<.025);assert(maxX<.45&&maxFront<.55&&maxRear<1.12&&maxHeight<2.12);
console.log("Actual 9 transition phases",9*Math.ceil(.48*120),"samples PASS; Node textures stubbed");
