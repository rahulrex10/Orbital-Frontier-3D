import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {loadM09NativeAssets,createM09NativeWorld,M09_NATIVE_VOIDS} from '../src/m09ChapterWorld.js';import {MISSIONS} from '../src/story.js';import {cover} from '../src/combat.js';import {Shoulder} from '../src/shoulder.js';import {moonGate} from '../src/moonSurveyRuntime.js';import {useM09Observatory,M09_SOURCE_EVIDENCE} from '../src/m09Observatory.js';import {m09QuietGate} from '../src/m09QuietDiscovery.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(signal=new AbortController().signal)=>loadM09NativeAssets({loader:new GLTFLoader(),fetchAsset:get,signal}),a=await load(),scene=new T.Scene(),w=createM09NativeWorld(scene,a,{}),v=(x,y,z)=>new T.Vector3(x,y,z);scene.updateMatrixWorld(true);
const m=MISSIONS[8],ray=new T.Raycaster(),down=v(0,-1,0),dist=(x,z,b)=>Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ)),clear=(x,z,y)=>Math.min(...[...w.boxes,...w.overhead].filter(b=>y<b.top-.015&&y+1.7>=b.bottom).map(b=>dist(x,z,b)));
function floor(x,z,from=1.85){ray.set(v(x,from,z),down);ray.far=from;return ray.intersectObject(w.group,true).find(h=>!w.gravPads.some(p=>p.ring===h.object))?.point.y;}
test.after(()=>{w.dispose();a.dispose();});
test('real native source anchors, both crescent routes, original pads and distinct physical void',()=>{
 assert.equal(w.chapterId,'M09.lunarCrater');assert.equal(w.stats.apertures,5);assert(w.stats.batches>10);
 for(const [x,z]of [[0,11],...m.gravPads.map(p=>p.slice(0,2)),m.phases[2].pos]){assert(w.supports(x,z,2));assert.equal(w.groundHeight(x,z),.17);assert(Math.abs(floor(x,z)-.17)<.08);}
 for(const side of [-1,1]){const points=[[0,11],[side*15,-3],[side*15,-16],[side*15,-27],[0,-42]];for(let i=1;i<points.length;i++){const path=w.nav.findPath(...points[i-1],...points[i],.75);assert(path?.length>=2);for(let j=1;j<path.length;j++){const p=path[j-1],q=path[j],d=Math.hypot(p.x-q.x,p.z-q.z);for(let s=0;s<=d;s+=.2){const x=p.x+(q.x-p.x)*s/d,z=p.z+(q.z-p.z)*s/d,o=v(x,.17,z);w.resolveXZ(o,.45,.17);assert(Math.hypot(o.x-x,o.z-z)<.04,[x,z,o.toArray()]);assert(w.supports(x,z,.45));}}}}
 for(const [x,z]of [[0,-17],[-26,-34],[25,-8],[-28,-48]]){assert.equal(w.supports(x,z,0),false);assert.equal(w.groundHeight(x,z),-32);}
 assert.equal(floor(0,-17,.4),undefined);w.setGravPads(m.gravPads);assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);for(const p of w.gravPads)p.cd=1;w.update(.2);scene.updateMatrixWorld(true);assert.equal(w.gravPads[0].cd,.8);
});
test('actual standing-height floors under supported native actor footprint and all source spawn candidates',()=>{
 let n=0;for(let x=-27;x<=27;x+=.5)for(let z=-47;z<=31;z+=.5){if(!w.supports(x,z,.45)||w.nav.clearance(x,z)<.65)continue;const y=floor(x,z);assert.ok(Math.abs(y-.17)<.1,[x,z,y]);n++;}
 assert(n>10000);let scenarios=0;for(let x=-20;x<=20;x+=3)for(let z=-43;z<=29;z+=3){if(!w.supports(x,z,.45)||w.nav.clearance(x,z)<1)continue;for(const [kind,count]of m.phases[0].groups){const pts=w.spawnPoints(count,kind==='turret'?16:18,46,[[x,z]]);assert.equal(pts.length,count);for(const [u,v]of pts){assert(w.supports(u,v,2)&&w.nav.clearance(u,v)>=2);assert(Math.hypot(u-x,v-z)>=10);assert(Math.abs(floor(u,v)-.17)<.1);}scenarios++;}}
 assert(scenarios>300);console.log('M09 actual floor probes',n,'spawn scenarios',scenarios);
});
test('actual original aperture openings permit grounded crossing; high jet capsule and shoulder collide with visible arch',()=>{
 let n=0;for(const side of [-1,1]){const x=side*15,z=-16,p=v(x,.17,z);w.resolveXZ(p,.45,.17);assert(p.distanceTo(v(x,.17,z))<.001);
 const b=w.overhead.find(b=>b.minX<=x&&b.maxX>=x&&b.minZ<z&&b.maxZ>z);assert(b);const y=(b.top+b.bottom)/2;
 ray.set(v(x,y,z-3),v(0,0,1));ray.far=6;assert(ray.intersectObject(w.group,true).length>0,[x,y,b]);assert(cover(v(x,y,z-3),v(x,y,z+3),w).t<1);
 const high=v(x,y,z),orig=high.clone();w.resolveXZ(high,.45,y);assert(high.distanceTo(orig)>.05);assert(clear(high.x,high.z,y)>=.44);
 for(let i=0;i<8;i++){const a=i*Math.PI/4,feet=v(x,2,-18),dir=v(Math.sin(a),0,Math.cos(a)),boom=new Shoulder();for(let j=0;j<40;j++)boom.step(1/60,'air',feet,dir,w,.55);const d=boom.eye.clone().sub(boom.pivot),len=d.length();if(len<.12)continue;ray.set(boom.pivot,d.normalize());ray.far=len-.03;assert.equal(ray.intersectObject(w.group,true).length,0,[side,a,boom.eye.toArray()]);n++;}}
 assert(n>=8);let movement=0;for(const y of [.17,3,5,7,9])for(let x=-22;x<=22;x+=1)for(let z=-28;z<=-6;z+=1){if(!w.supports(x,z,.45)||clear(x,z,y)<.45)continue;for(let i=0;i<8;i++){const a=i*Math.PI/4,p=v(x+.25*Math.cos(a),y,z+.25*Math.sin(a));w.resolveXZ(p,.45,y);assert(w.supports(p.x,p.z,.45)&&clear(p.x,p.z,y)>=.44&&Math.hypot(p.x-x,p.z-z)<1,[x,y,z,p.toArray()]);movement++;}}
 console.log('M09 legal capsule movements',movement);assert(movement>20000);
});
test('borrowed assets, cancelled decode, corrupt hash, disposal observer, no gameplay owner interference',async()=>{
 let disposed=0;const source=a.nodes.P_LumenCrystalTerrace_000;source.traverse(o=>{if(o.geometry)o.geometry.addEventListener('dispose',()=>disposed++);});
 const s=new T.Scene(),b=createM09NativeWorld(s,a,{});b.setGravPads(m.gravPads);const prev=b.gravPads.slice();prev[0].group.addEventListener('removed',()=>{throw Error('observer')});let released=0;prev.at(-1).ring.geometry.addEventListener('dispose',()=>released++);b.setGravPads(m.gravPads);assert.equal(released,1);assert(prev.every(p=>!p.group.parent));
 const mesh=b.group.children.filter(o=>o.name.startsWith('M09_NativeBatch'));let end=0;mesh[0].geometry.addEventListener('dispose',()=>{throw Error('observer')});mesh.at(-1).geometry.addEventListener('dispose',()=>end++);b.group.addEventListener('removed',()=>{throw Error('observer')});b.dispose();b.dispose();assert.equal(end,1);assert.equal(s.children.length,0);assert.equal(disposed,0);
 await assert.rejects(loadM09NativeAssets({loader:new GLTFLoader(),fetchAsset:async n=>{const b=await get(n);b[60]^=1;return b;}}),/SHA/);const ctl=new AbortController();ctl.abort();await assert.rejects(load(ctl.signal),/cancelled/);
 assert(m09QuietGate('?m09QuietDiscovery=1',8,0,m.phases[0],9,false));assert(moonGate('?m09SurveyFlyby=1',8,1,m.phases[1],[M09_SOURCE_EVIDENCE[0]],9,false));assert(useM09Observatory('?m09Observatory=1',8,2,'reach',{mode:'m09GroundProofV002'},M09_SOURCE_EVIDENCE));
});

test('actual crescent jet head contact and roof descent retain native xz at 30/60/120, reject unsupported crater',()=>{
 for(const side of [-1,1]){const x=side*15,z=-16,r=.45;assert(w.nav.clearance(x,z)>3);const bs=w.overhead.filter(b=>dist(x,z,b)<=r),bottom=Math.min(...bs.map(b=>b.bottom)),top=Math.max(...bs.map(b=>b.top));assert(Number.isFinite(bottom)&&bottom>8);
 for(const hz of [30,60,120]){let y=bottom-1.7-.008,p=v(x,y,z),vel=v(0,6,0);p.addScaledVector(vel,1/hz);w.resolveHeroVertical?.(p,vel,y,r);w.resolveXZ(p,r,p.y);assert(Math.hypot(p.x-x,p.z-z)<1e-7,JSON.stringify({hz,x,z,p:p.toArray()}));assert(p.y+1.7<=bottom&&vel.y===0);y=top+.008;p=v(x,y,z);vel=v(0,-6,0);p.addScaledVector(vel,1/hz);w.resolveHeroVertical?.(p,vel,y,r);w.resolveXZ(p,r,p.y);assert(Math.hypot(p.x-x,p.z-z)<1e-7);assert.equal(p.y,top);assert.equal(vel.y,0);assert.equal(w.heroGroundHeight(x,z,p.y),top);}
 assert.equal(w.groundHeight(x,z,10),.17);assert.equal(w.heroGroundHeight(x,z,.17),.17);}
 assert.equal(w.heroGroundHeight(0,-17,10),-32);assert.equal(w.heroGroundHeight(-26,-34,10),-32);assert.equal(w.heroGroundHeight(0,11,10),.17);
});
