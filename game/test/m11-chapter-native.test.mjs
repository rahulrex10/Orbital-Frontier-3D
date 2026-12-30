import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadM11ChapterAssets,createM11FractureWorld} from '../src/m11ChapterWorld.js';
import {chapterWorldReview,preloadChapterGeography,chapterGeographyReport} from '../src/chapterWorld.js';
import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {Input} from '../src/input.js';import {cameraRelative} from '../src/groundOrbit.js';import {cover} from '../src/combat.js';import {m11Receipt,m11Gate} from '../src/masswrightRuntime.js';
const read=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(args={})=>loadM11ChapterAssets({loader:new GLTFLoader(),fetchAsset:read,signal:new AbortController().signal,...args}),v=(x,y,z)=>new T.Vector3(x,y,z),q='?qaMissionSelect=1&shatteredOrbitPreview=1',m=MISSIONS[10];
const bundle=await load(),scene=new T.Scene(),world=createM11FractureWorld(scene,bundle,PALETTES[2]),src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
test('M11 distinct native fracture field QA only, original ledges, anchors and voids',()=>{
 assert(chapterWorldReview(q,10));for(const s of ['', '?shatteredOrbitPreview=1','?chapterWorlds=1',q+'&chapterWorlds=0'])assert(!chapterWorldReview(s,10));assert.equal(world.chapterId,'M11.anchoredFractureField');assert.deepEqual([world.stats.terraces,world.stats.links,world.stats.sourceLedges,world.stats.sourceAnchorProps],[4,3,4,6]);assert(world.stats.voidCells>20);assert.equal(m.phases[0].label,'PRISM INTERCEPT');assert.equal(m.phases[1].name,'CONVERGENCE WARDEN');
});
test('real physical floor and overhead clearance raycasts; open fractures do not pretend to be floor',()=>{
 scene.updateMatrixWorld(true);const ray=new T.Raycaster();let n=0,voids=0;
 for(let x=-32;x<=32;x++)for(let z=-36;z<=30;z++){if(world.nav.clearance(x,z)<.66)continue;ray.set(v(x,1.1,z),v(0,-1,0));const h=ray.intersectObject(world.group,true)[0];assert(h&&Math.abs(h.point.y-.17)<.025,[x,z,h?.point.y]);ray.set(v(x,.2,z),v(0,1,0));assert.equal(ray.intersectObject(world.group,true).filter(h=>h.distance<22).length,0,[x,z]);n++;}
 for(const [x,z]of [[-8,2],[8,2],[-8,-15],[8,-15],[-27,12],[27,12],[-30.5,-30],[30.5,-30]]){assert(world.nav.clearance(x,z)<0,[x,z,world.nav.clearance(x,z)]);ray.set(v(x,1,z),v(0,-1,0));assert(!ray.intersectObject(world.group,true).some(h=>h.point.y>=.14),[x,z]);voids++;}
 assert(n>2000);console.log('M11 actual floor+headroom rays',n*2,'void',voids);
});
test('dense standing/jet edge footprint actually supported, original pad positions and boss placement clear',()=>{
 let n=0;for(const y of [.17,.8,4,12])for(let x=-32;x<=32;x+=.4)for(let z=-37;z<=31;z+=.4){const p=v(x,y,z);world.resolveXZ(p,.45,y);assert(world.supports(p.x,p.z,.45),[x,y,z,p.toArray()]);if(y===.17)assert(world.nav.clearance(p.x,p.z)>=.449999,[x,z,p.toArray(),world.nav.clearance(p.x,p.z)]);n++;}
 for(let x=-12;x<=12;x+=.2){assert(world.nav.clearance(x,-26)>=1.8);const p=v(x,.17,-26);world.resolveXZ(p,1.36,p.y);assert(Math.abs(x-p.x)<1e-6&&p.z===-26);}
 for(const x of [-18,18])assert(world.nav.clearance(x,-6)>=1.8);assert(world.nav.clearance(0,20)>=1.8);
 world.setGravPads(m.gravPads);assert.deepEqual(world.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);world.gravPads[0].cd=1;world.update(.4);assert.equal(world.gravPads[0].cd,.6);
 console.log('M11 footprints',n);
});
test('native movement through real causeways, camera/cover and same walkable routes for brute',()=>{
 const axis=(device,x,y)=>{const c={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};if(device==='keyboard'){if(x)c.keys.add(x>0?'KeyD':'KeyA');if(y)c.keys.add(y>0?'KeyW':'KeyS');}else c._stick={x,y:-y,id:1};Input.prototype.poll.call(c,1/60);return [c.moveX,c.moveY]};
 for(const device of ['keyboard','touch'])for(const hz of [30,60]){const p=v(0,.17,11);function step(x,y,s){const a=axis(device,x,y),d=cameraRelative(Math.PI,...a);for(let i=0;i<s*hz;i++){p.x+=d.x*7.4/hz;p.z+=d.z*7.4/hz;world.resolveXZ(p,.45,p.y);}}step(0,1,2.4);assert(p.z<-5&&p.z>-8,[device,hz,p.toArray()]);step(1,0,2.6);assert(p.x>18&&p.x<21,[device,hz,p.toArray()]);}
 for(const target of [[0,-26],[-12,-26],[12,-26],[-18,-6],[18,-6],[0,20]]){const path=world.nav.findPath(0,11,...target,1.36);assert(path?.length>=2,target);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=d/.1;j++){const t=j*.1/d,p=v(a.x+(b.x-a.x)*t,.17,a.z+(b.z-a.z)*t),old=p.clone();world.resolveXZ(p,1.36,p.y);assert(old.distanceTo(p)<.08,[target,p.toArray(),old.toArray()]);}}}
 assert(cover(v(0,.5,2),v(17,.5,2),world,null,false,.1).t<1);assert.equal(cover(v(0,1,-7),v(18,1,-7),world).t,Infinity);
});
test('pinned asset fault, late decoded ownership, robust repeated entry and source fallback actual host',async()=>{
 await assert.rejects(load({fetchAsset:async n=>{const b=await read(n);b[60]^=1;return b;}}),/SHA/);
 const ac=new AbortController();let got,release;const ready=new Promise(r=>got=r),hold=new Promise(r=>release=r);let disposed=0;const p=load({signal:ac.signal,loader:{async parseAsync(b){const g=await new GLTFLoader().parseAsync(b,'');g.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposed++));got();await hold;return g;}}});await ready;ac.abort();release();await assert.rejects(p,/cancelled/);assert(disposed>0);
 const pre=await preloadChapterGeography(q,{10:signal=>load({signal})});assert(pre[10].asset);
 const h=new Function('T','MISSIONS','PALETTES','createM11FractureWorld','chapterWorldReview','asset',`
 let world=null,chapterGeographyFailure=null,m11FractureAssets=asset,previewSearch='${q}',enemies=[],pendingBooms=[],lockedTarget=null,run={},marker={},templates={},threatNow=0;
 const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),sunDirV=new T.Vector3(),input={isTouch:true},save={settings:{ps2:false}},effects={clearBolts(){},clearTrail(){}};
 const removeEnemy=()=>{},clearPickups=()=>{},threatForMission=()=>0,applyEnvironment=()=>{},console={warn(){}},buildWorld=()=>({group:new T.Group(),setReflections(){},dispose(){}});
 ${section('loadMissionWorld','resetHero')} return {scene,load:()=>loadMissionWorld(10),get world(){return world},get failure(){return chapterGeographyFailure},asset:x=>m11FractureAssets=x,query:x=>previewSearch=x};`)(T,MISSIONS,PALETTES,createM11FractureWorld,chapterWorldReview,pre[10].asset);
 h.load();const old=h.world;assert.equal(chapterGeographyReport(q,10,old,pre[10]).status,'active');assert.equal(chapterGeographyReport(q,10,old,pre[10],false).displayed,false);assert.equal(old.gravPads.length,3);
 h.load();assert.equal(old.group.parent,null);assert.equal(h.scene.children.length,1);
 h.asset(null);h.load();assert.equal(chapterGeographyReport(q,10,h.world,{reason:'unavailable'}).status,'fallback');h.asset({nodes:{}});h.load();assert.equal(h.failure,'native world construction failed');
 // An ordinary campaign now requests native terrain. Corrupt input must
 // fall back visibly, a restored asset must recover, and opt-out must unload.
 h.query('');
 h.load();
 assert.equal(h.failure,'native world construction failed');
 assert.equal(chapterGeographyReport('',10,h.world,pre[10],true,h.failure,true).status,'fallback');
 h.asset(pre[10].asset);
 h.load();
 assert.equal(h.failure,null);
 const ordinary=h.world;
 assert.equal(chapterGeographyReport('',10,ordinary,pre[10],true,null,true).status,'active');
 const optOut='?chapterWorlds=0';
 h.query(optOut);
 h.load();
 assert.equal(ordinary.group.parent,null);
 assert.equal(h.failure,null);
 assert.equal(h.world.chapterId,undefined);
 assert.equal(chapterGeographyReport(optOut,10,h.world,pre[10],true,null,true).status,'disabled');
 pre[10].asset.dispose();
});
test('actual native C01 receipt and C02 Warden on this world; source retry and exact one completion payout',()=>{
 const h=new Function('world','MISSIONS','T','m11Receipt','m11Gate',`
 let missionIdx=10,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,groundHandoffGuard=false,masswrightSourceReceipt=null,settlements=0,persists=0,qaMissionSelect=true;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}},run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set()},save={credits:0,choices:{},ranks:{},unlocked:1},missionLab=null,previewSearch='?masswrightRoute=1';
 const finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,bikeTrial=null,moonTrial=null,m09QuietTrial=null,m07DistributionTrial=null,m07ResolvedToken=null;const m07DistributionEnabled=()=>false;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){}},hud={},$=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{persists++;},radio=()=>{};
 const enabledRuntimeFlag=k=>k==='masswrightRoute',moonEnabled=()=>false,encounterMission=()=>null,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false,finalEncounterAssets={},finalSourceReceipts=[];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),V=(x,y,z)=>new T.Vector3(x,y,z),setText=(id,t)=>$(id).textContent=t,marker={position:new T.Vector3()},combatFeelEnabled=false;
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:V(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:650,maxHp:650};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 const enterShelterTrial=()=>false,enterM07DistributionTrial=()=>false,restoredM03Choice=()=>false,restoredM04Choice=()=>false,enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterMasswrightTrial=ph=>{run.checkedGate=m11Gate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,masswrightSourceReceipt,run.finished);return false;};
 const missionRank=()=> 'A', RANK_BONUS={A:180},RANK_ORDER={A:3};const missionComplete=()=>{const out=settle({deferPresentation:true});if(out)settlements++;};
 ${section('startPhase','startStockRescue')}
 ${section('startStockBoss','enemiesLeftText')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 ${section('missionComplete','failMissionToTitle').replace('function missionComplete','function settle')}
 return{hero,run,save,hud,get token(){return runToken},get receipt(){return masswrightSourceReceipt},get settlements(){return settlements},get persists(){return persists},complete:completePhase,retry:()=>restartPhase(true),update:updatePhase};`)(world,MISSIONS,T,m11Receipt,m11Gate);
 h.complete();assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,30);assert.equal(h.receipt.token,7);assert(h.run.checkedGate);assert.equal(h.run.bossRef.pos.z,-26);assert(world.nav.clearance(h.run.bossRef.pos.x,-26)>=1.8);
 h.hero.pos.set(18,.17,-6);h.retry();assert.equal(h.token,8);assert.deepEqual(h.hero.pos.toArray(),[0,.17,11]);assert.equal(h.save.credits,30);assert.equal(h.run.bossRef.pos.z,-26);h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/60);h.complete();assert.equal(h.save.credits,720);assert.equal(h.settlements,1);assert.equal(h.persists,1);assert.equal(h.save.unlocked,12);
});
test('repeated geometry ownership: borrowed orbital assets kept alive, native batches/grav pads freed exactly once even on throwing observer',()=>{
 const s=new T.Scene(),w=createM11FractureWorld(s,bundle,{}),counts=new Map();w.setGravPads(m.gravPads);
 const res=o=>{const a=new Set();o.traverse(n=>{if(n.geometry)a.add(n.geometry);for(const mat of [n.material].flat())if(mat)a.add(mat)});return a;};
 const borrowed=new Set(Object.values(bundle.nodes).flatMap(o=>[...res(o)]));
 for(const r of new Set([...res(w.group),...borrowed])){const f=r.dispose.bind(r);counts.set(r,0);r.dispose=()=>{counts.set(r,counts.get(r)+1);f();};}
 const batch=w.group.children.find(o=>o.name.startsWith('M11NativeBatch'));batch.geometry.addEventListener('dispose',()=>{throw Error('observer')});const native=[...res(w.group)].filter(r=>!borrowed.has(r));w.dispose();w.dispose();assert.equal(s.children.length,0);assert(native.every(r=>counts.get(r)===1));assert([...borrowed].every(r=>counts.get(r)===0));
 const next=createM11FractureWorld(s,bundle,{});assert.deepEqual(next.stats,w.stats);next.dispose();assert([...borrowed].every(r=>counts.get(r)===0));
});
test('independent actual cap rays: descending hero cannot pass through visible anchors or stand over empty cap edge; source ground stays original',()=>{
const s=new T.Scene(),w=createM11FractureWorld(s,bundle,{});s.updateMatrixWorld(true);const anchors=w.boxes.filter(b=>b.anchor),ray=new T.Raycaster(),down=v(0,-1,0);assert.equal(anchors.length,6);let samples=0;
for(const b of anchors){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;
for(let i=-1;i<8;i++){const a=i*Math.PI/4,dx=i<0?0:Math.cos(a)*.45,dz=i<0?0:Math.sin(a)*.45;ray.set(v(x+dx,b.top+.1,z+dz),down);ray.far=.15;const h=ray.intersectObject(w.group,true)[0];assert(h&&Math.abs(h.point.y-b.top)<.025);samples++;}
for(const hz of [30,60]){const p=v(x,b.top+.3,z),vel=v(0,-12,0);for(let i=0;i<10;i++){const prev=p.y;p.y+=vel.y/hz;w.resolveHeroVertical(p,vel,prev,.45);w.resolveXZ(p,.45,p.y);}assert.equal(p.y,b.top);assert.equal(vel.y,0);assert.equal(w.heroGroundHeight(x,z,p.y),b.top);assert(w.supports(p.x,p.z,.45));assert.equal(w.groundHeight(x,z),.17);}
const p=v(x,b.top-.2,z);w.resolveXZ(p,.45,p.y);assert(Math.hypot(p.x-x,p.z-z)>.4,'native side must not permit partial body inside cap');
const edge=v(b.maxX-.1,b.top-.2,z);const prev=b.top+.2,velocity=v(0,-8,0);w.resolveHeroVertical(edge,velocity,prev,.45);assert.equal(velocity.y,-8);assert.equal(w.heroGroundHeight(b.maxX-.1,z,b.top),.17);
}console.log('M11 independently confirmed original cap footprint rays',samples);w.dispose();});
