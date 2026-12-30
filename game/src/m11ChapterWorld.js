// M11 native ground fallback, separate from optional Masswright interaction.
// Four anchored fracture terraces linked by physical causeways. Source boss,
// gravity pads and progression stay native; no zero-g or new encounter rules.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PIN={'orbital_m11_mobile_v003.glb':'f7302acf3b871bfbf26e1946f9259067803951cd7367cf7b0bfc14e6a530aab3','masswright_orbit_stones.glb':'28baaa03c7f497d18f317ec930a2f54680caef2749e2624a98f7ebe42aab0d94','orbital_collision_proxies.glb':'67241b22005f371b9579f22d4a0d3d6aba26caa980eabf79fbb6c163d29676c6'};
const ledges=Array.from({length:4},(_,i)=>'Playable_Ledge_0'+i),anchors=['Anchor_1','Anchor_2'],stones=Array.from({length:5},(_,i)=>'P_MasswrightOrbitStone_0'+(i+1));
const F=.17,clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),bounds=o=>new T.Box3().setFromObject(o,true);
const resources=o=>{const s=new Set();o?.traverse(n=>{if(n.geometry)s.add(n.geometry);for(const m of [n.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const release=s=>{for(const r of s)try{r.dispose?.();}catch{}};
const box=o=>{const b=bounds(o);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y};};
export async function loadM11ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
 for(const [name,hash]of Object.entries(PIN)){if(signal.aborted||!subtle)throw Error('M11 geography cancelled/SHA unavailable');const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength),sha=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');if(sha!==hash||signal.aborted)throw Error('M11 geography SHA/abort '+name);const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(g.scene);if(signal.aborted)throw Error('M11 geography cancelled');}
 const nodes={};for(const id of [...ledges,...anchors,...stones]){const n=(stones.includes(id)?roots[1]:roots[0]).getObjectByName(id);if(!n||bounds(n).isEmpty())throw Error('M11 source mesh '+id);nodes[id]=n;}
 const proxies=roots[2].children.filter(n=>n.name.startsWith('COL_Ledge_'));if(proxies.length!==4||proxies.some(p=>bounds(p).isEmpty()))throw Error('M11 authored support proxies unavailable');
 let closed=false;return{nodes,proxies,dispose(){if(!closed){closed=true;release(new Set(roots.flatMap(r=>[...resources(r)])));}}};
 }catch(e){release(new Set(roots.flatMap(r=>[...resources(r)])));throw e;}
}
// Four disjoint terraces; 3 grounded transfer lanes linking a central bridge to two wings.
const TERRACES=[[-24,24,-34,-19],[-29,-10,-18,8],[10,29,-18,8],[-20,20,8,28]];
const LINKS=[[-7,7,-19,8],[-10,-7,-11,-3],[7,10,-11,-3]];
const WALK=[...TERRACES,...LINKS];
const contains=(x,z)=>WALK.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d);
export function createM11FractureWorld(scene,bundle,pal){
 if([...ledges,...anchors,...stones].some(id=>!bundle?.nodes?.[id]?.clone)||bundle.proxies?.length!==4)throw Error('M11 incomplete prepared geography');
 const group=new T.Group();group.name='M11_Anchored_Fracture_Field_Native';
 const owned=new Set(),borrowed=new Set(Object.values(bundle.nodes).flatMap(n=>[...resources(n)])),boxes=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[],anchorProbes=[];
 let closed=false;const dispose=()=>{if(closed)return;closed=true;try{group.removeFromParent();}catch{}release(new Set([...owned,...resources(group)].filter(r=>!borrowed.has(r))));for(const child of [...group.children])try{group.remove(child);}catch{}anchorProbes.length=0};
 try{
 const mat=(color,metalness=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.82,metalness});owned.add(m);return m;};
 const rock=mat(0x6a6471),plate=mat(0x534e61,.12),steel=mat(0x29333e,.3),trim=mat(0xc18b58,.4),line=mat(0x6d9ea2,.2);
 const add=(w,h,d,m,x,y,z,parent=group)=>{const geo=new T.BoxGeometry(w,h,d),o=new T.Mesh(geo,m);owned.add(geo);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 function place(id,x,y,z,sx,sy,sz,solid=false){const o=bundle.nodes[id].clone(true);o.name='M11_'+id+'_'+group.children.length;o.position.set(0,0,0);o.updateMatrixWorld(true);const b=bounds(o),a=b.getSize(new T.Vector3());o.scale.multiply(new T.Vector3(sx/a.x,sy/a.y,sz/a.z));o.updateMatrixWorld(true);const c=bounds(o),mid=c.getCenter(new T.Vector3());o.position.set(x-mid.x,y-c.max.y,z-mid.z);group.add(o);o.updateMatrixWorld(true);if(solid){const b=box(o);b.anchor=true;boxes.push(b);const probe=o.clone(true);probe.matrixAutoUpdate=false;probe.matrix.copy(o.matrixWorld);probe.updateMatrixWorld(true);anchorProbes.push({b,probe});}return o;}
 for(const [i,[a,b,c,d]]of TERRACES.entries()){
   const x=(a+b)/2,z=(c+d)/2,w=b-a,l=d-c;
   add(w,.52,l,rock,x,F-.26,z);
   // Actual pinned faceted orbital ledge under the thin engineered walk surface.
   place(ledges[i],x,F-.49,z,w*1.15,i===0?11:8,l*1.15);
   for(let zz=c+2;zz<d;zz+=4)add(w-.5,.012,.05,plate,x,F+.006,zz);
 }
 for(const [a,b,c,d]of LINKS){const x=(a+b)/2,z=(c+d)/2;add(b-a,.6,d-c,steel,x,F-.3,z);add(b-a,.12,d-c,trim,x,F-.63,z);for(let zz=c+.5;zz<d;zz+=2)add(b-a-.4,.012,.08,line,x,F+.006,zz);}
 // Exact open shafts derive from geometric union (not hidden standable floor).
 const xs=[-40,-29,-24,-20,-10,-7,7,10,20,24,29,40],zs=[-40,-34,-19,-18,-11,-3,8,28,40],voids=[];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){const a=xs[i],b=xs[i+1],c=zs[j],d=zs[j+1];if(!contains((a+b)/2,(c+d)/2)){const v={minX:a,maxX:b,minZ:c,maxZ:d,top:F-.2,void:true};voids.push(v);boxes.push(v);}}
 const rail=(ax,az,bx,bz)=>{const d=Math.hypot(bx-ax,bz-az),o=add(ax===bx?.26:d,.75,ax===bx?d:.26,steel,(ax+bx)/2,F+.375,(az+bz)/2);boxes.push(box(o));add(ax===bx?.31:d,.065,ax===bx?d:.31,trim,(ax+bx)/2,F+.78,(az+bz)/2);};
 // Only exposed edges have guardrails; the linked ends remain fully open.
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){const a=xs[i],b=xs[i+1],c=zs[j],d=zs[j+1],x=(a+b)/2,z=(c+d)/2;if(!contains(x,z))continue;
 if(!contains(a-.01,z))rail(a,c,a,d);if(!contains(b+.01,z))rail(b,c,b,d);if(!contains(x,c-.01))rail(a,c,b,c);if(!contains(x,d+.01))rail(a,d,b,d);
 }
 // Anchors are scenery only, scaled physical bases off all source pad/boss lanes.
 for(const [j,x,z]of [[0,-25,-13],[1,25,-13],[0,-14,22],[1,14,22]])place(anchors[j],x,F+3.2,z,3.4,3.2,3.2,true);
 // The north fracture is framed by existing orbital anchor machinery and
 // floating rock silhouettes, out of the boss spawn/camera route.
 for(const [j,x,z]of [[0,-20,-29],[1,20,-29]])place(anchors[j],x,F+7.6,z,4.3,7.6,4.3,true);
 for(const [i,x,z,y,w,h,d]of [[0,-32,-43,13,13,18,10],[1,31,-42,17,15,20,12],[2,-13,-52,12,13,11,9],[3,15,-56,21,18,17,9],[4,2,-65,30,15,13,10],[1,-39,-25,6,10,13,9],[3,39,-23,12,10,16,9]])place(stones[i],x,y,z,w,h,d);
 // Scattered actual detached stones sit outboard and below the walkable deck.
 for(let i=0;i<18;i++){const k=i%5,x=(i%2?-1:1)*(33+((i*7)%12)),z=-37+(i*13)%74,y=F-2-(i%4)*1.5;place(stones[k],x,y,z,3+i%4,3+i%3,3+i%4);}
 for(const [i,x,z]of [[0,-8,-15],[1,8,1],[2,-25,-25],[3,25,-25]])place(stones[i],x,F-2,z,3,4,3);
 group.updateMatrixWorld(true);
 const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry)return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
 let merged=0;for(const list of buckets.values())if(list.length>1){const copies=[];let g;try{for(const o of list)copies.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));g=mergeGeometries(copies,false);}finally{release(copies);}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M11NativeBatch_'+merged++;o.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);}
 const nav=new GridNav({boxes,circles,bounds:40,cell:1});
 const distBox=(x,z,b)=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ?-Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z):Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
 const supports=(x,z,r=.45)=>Number.isFinite(x)&&Number.isFinite(z)&&contains(x,z)&&voids.every(b=>distBox(x,z,b)>=r-1e-7);
 const project=(p,r)=>{if(supports(p.x,p.z,r))return;const a=WALK.map(([x1,x2,z1,z2])=>[clamp(p.x,x1+r,x2-r),clamp(p.z,z1+r,z2-r)]).filter(([x,z])=>supports(x,z,r));a.sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z));if(a.length)[p.x,p.z]=a[0];else{p.x=0;p.z=11;}};
 function resolveXZ(p,r=.45,y=p.y){
 if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){p.x=0;p.z=11;}
 const solids=boxes.filter(b=>!b.void&&y<b.top-(b.anchor?.005:.4)),legal=(x,z)=>supports(x,z,r)&&solids.every(b=>distBox(x,z,b)>=r-1e-7);
 project(p,r);for(let i=0;i<5&&!legal(p.x,p.z);i++){for(const b of solids){const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],k=a.indexOf(Math.min(...a));if(k===0)p.x=b.minX-r;else if(k===1)p.x=b.maxX+r;else if(k===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}}project(p,r);}
 if(legal(p.x,p.z))return;const x0=p.x,z0=p.z;for(let d=.05;d<3.1;d+=.05)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d;if(legal(x,z)){p.x=x;p.z=z;return;}}
 const cell=nav.nearestWalkable(...nav.worldToCell(x0,z0),r,16);if(cell){const [x,z]=nav.cellCenter(...cell);if(legal(x,z)){p.x=x;p.z=z;return;}}p.x=0;p.z=11;
 }
 // Native hero-only cap contact. Actual original anchor top geometry supplies
 // contact, not the conservative obstacle AABB. This does not change enemy
 // ground-height/nav, mandatory phase geometry, flight or source receipts.
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),origin=new T.Vector3();
 function anchorTop(x,z,r=.45){if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)||r<0)return F;for(const {b,probe} of anchorProbes){if(x-r<b.minX||x+r>b.maxX||z-r<b.minZ||z+r>b.maxZ)continue;let supported=true;for(let i=-1;i<8;i++){const a=i*Math.PI/4,dx=i<0?0:Math.cos(a)*r,dz=i<0?0:Math.sin(a)*r;origin.set(x+dx,b.top+.07,z+dz);ray.set(origin,down);ray.far=.11;const hit=ray.intersectObject(probe,true)[0];if(!hit||Math.abs(hit.point.y-b.top)>.025){supported=false;break;}}if(supported)return b.top;}return F;}
 function heroGroundHeight(x,z,y,r=.45){const h=anchorTop(x,z,r);return Number.isFinite(y)&&y>=h-.005?h:F;}
 function resolveHeroVertical(p,vel,previousY,r=.45){if(![p.x,p.y,p.z,vel.y,previousY].every(Number.isFinite)||p.y>=previousY)return;const top=anchorTop(p.x,p.z,r);if(top>F&&previousY>=top-.005&&p.y<=top){p.y=top;vel.y=Math.max(0,vel.y);}}
 const spots=[];for(let x=-27;x<=27;x+=3)for(let z=-30;z<=25;z+=3)if(supports(x,z,1.8)&&nav.clearance(x,z)>=1.8)spots.push([x,z]);
 function spawnPoints(n,min=18,max=46,avoid=[]){const pool=spots.filter(p=>Math.hypot(...p)>=min&&Math.hypot(...p)<=max&&avoid.every(a=>Math.hypot(p[0]-a[0],p[1]-a[1])>=10)),out=[];while(pool.length&&out.length<n){pool.sort((a,b)=>Math.min(...(out.length?out:[[0,0]]).map(p=>Math.hypot(b[0]-p[0],b[1]-p[1])))-Math.min(...(out.length?out:[[0,0]]).map(p=>Math.hypot(a[0]-p[0],a[1]-p[1]))));const p=pool.shift();if(out.every(o=>Math.hypot(p[0]-o[0],p[1]-o[1])>=5))out.push([...p]);}if(out.length!==n)throw Error('M11 native spawn capacity');return out;}
 function setGravPads(list=[]){for(const p of gravPads){try{p.group.removeFromParent();}catch{}const rs=resources(p.group);for(const r of rs)owned.delete(r);release(rs);}gravPads.length=0;for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<1.5)throw Error('M11 source pad collision');const g=new T.Group();g.position.set(x,F,z);group.add(g);const m=new T.MeshBasicMaterial({color:0x86e3de}),geo=new T.TorusGeometry(1.5,.075,6,24),ring=new T.Mesh(geo,m);owned.add(m);owned.add(geo);ring.rotation.x=Math.PI/2;ring.position.y=.1;g.add(ring);gravPads.push({x,z,y:F,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x526472:0x86e3de);}}
 if([[0,11],[0,20],[-18,-6],[18,-6],...Array.from({length:25},(_,i)=>[i-12,-26])].some(([x,z])=>nav.clearance(x,z)<1.8))throw Error('M11 source anchors obstructed');
 scene.add(group);return{chapterId:'M11.anchoredFractureField',group,pal,skyInfo:pal,boxes,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,supports,groundHeight:()=>F,heroGroundHeight,resolveHeroVertical,resolveXZ,setGravPads,update,dispose,setReflections(){},setBeacon(){},removeRelay(){},get relay(){return null;},stats:{terraces:4,links:3,sourceLedges:4,sourceAnchorProps:6,sourceFloatingStones:29,voidCells:voids.length,spots:spots.length,merged}};
 }catch(e){dispose();throw e;}
}
