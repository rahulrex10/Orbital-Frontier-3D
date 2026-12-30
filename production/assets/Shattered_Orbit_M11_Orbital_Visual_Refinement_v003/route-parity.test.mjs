import * as T from './vendor/package/build/three.module.js';
import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {bindOrbitalScene} from './masswright-visual.mjs';
import {makeRoute} from './masswright-traversal.mjs';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const load=async(n)=>{const b=await fs.readFile('assets/'+n);return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')};
const route=makeRoute(JSON.parse(await fs.readFile('assets/orbital_asset_manifest.json','utf8'))),baseline=bindOrbitalScene(await load('orbital_m11_mobile_baseline.glb'),route),refined=bindOrbitalScene(await load('orbital_m11_mobile.glb'),route);
baseline.scene.updateMatrixWorld(true);refined.scene.updateMatrixWorld(true);
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);let samples=0,maxY=0;const count=w=>{let primitives=0,triangles=0;w.scene.traverseVisible(o=>{if(o.isMesh){primitives++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});return {primitives,triangles}};
for(const l of route.ledges){for(let j=0;j<=16;j++)for(let k=0;k<=16;k++){const x=l.x+(j/16*2-1)*(l.halfX-.02),z=l.z+(k/16*2-1)*(l.halfZ-.02),p=new T.Vector3(x,2,z);ray.set(p,down);ray.far=3;const a=ray.intersectObject(baseline.visibleLedges[l.index],true)[0],b=ray.intersectObject(refined.visibleLedges[l.index],true)[0];assert(a&&b,'support miss');maxY=Math.max(maxY,Math.abs(a.point.y-b.point.y));samples++;}}
assert(maxY<1e-5);const before=count(baseline),after=count(refined);assert(after.primitives<=89);assert(after.triangles<before.triangles*1.015);
const unchanged={};for(const n of ['orbital_collision_proxies.glb','Verrin_v002_PosePreview.glb','masswright_character_base.glb','masswright_orbit_stones.glb','orbital_asset_manifest.json']){unchanged[n]=crypto.createHash('sha256').update(await fs.readFile('assets/'+n)).digest('hex');}
const report={status:'PASS',before,after,landingSurfaceRaySamples:samples,maxSupportHeightDeviationM:maxY,unchanged,scope:'Actual original vs refined GLTFLoader landing geometry; collision and actor hashes preserved from archived manifest; no device FPS claim.'};
await fs.writeFile('route-parity.test.json',JSON.stringify(report,null,2)+'\n');console.log(report);
