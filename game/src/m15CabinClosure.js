// M15 C03 quiet native closure. Bible v3 p89. Explicit QA review only;
// original C02 and reward authority stay with native game source.
import * as T from 'three';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {MISSIONS} from './story.js';
import {enabledRuntimeFlag} from './prototypeRegistry.js';
export const M15_CABIN_FLAG='m15CabinClosure';
const priorPhase=MISSIONS[14].phases[1],closurePhase=MISSIONS[14].phases[2],issued=new WeakSet();
export function recordM15CabinPrior(mi,pi,phase,token,rescued,physicalValidated=false){
 if(mi!==14||pi!==1||phase!==priorPhase||!Number.isSafeInteger(token)||token<0)return null;
 if(physicalValidated!==true&&rescued!==priorPhase.points.length)return null;
 const receipt=Object.freeze({phase:'M15.C02',token,kind:physicalValidated===true?'verified-community':'native-shelters'});issued.add(receipt);return receipt;
}
export function carryM15CabinPrior(prior,mi,pi,phase,oldToken,newToken){
 if(!prior||!issued.has(prior)||prior.token!==oldToken||mi!==14||pi!==2||phase!==closurePhase||newToken!==oldToken+1)return null;
 issued.delete(prior);const r=Object.freeze({...prior,token:newToken});issued.add(r);return r;
}
export function m15CabinGate(search,mi,pi,phase,token,prior,world,assets,finished=false,qa=false,bypassed=false){
 if(!enabledRuntimeFlag(M15_CABIN_FLAG,search)||!qa||new URLSearchParams(search).get('qaMissionSelect')!=='1'||bypassed||finished||mi!==14||pi!==2||phase!==closurePhase||!issued.has(prior)||prior.token!==token||world?.chapterId!=='M15.restoredCommunity'||!assets?.roots)return null;
 return Object.freeze({token,phase,prior});
}
const PINS={
 lira:['Lira_human_v002.glb','57a76de76d15b24c63bff8555562e4fe158c97f63282c3ec0e908533c14a3828'],
 taro:['TaroVance_base_v001.glb','565415b550b10536f3c00c0b2339c7b403d5caba97007de5bdc50a544e22bad1'],
 kestrel:['Kestrel_base_v001.glb','b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4'],
 glider:['m02_sunstone_scene.glb','01b7fa68444b2556b7ae11f0aaca75f1718f0747e0c19e75008f62a08a92696d'],
 rover:['BasinRescueRover_base.glb','ffdca21986c1d524d819190537fff495b1244ab4b4d478c9431fb18717f72af7']
};
const safe=f=>{try{f()}catch{}},V=(x,y,z)=>new T.Vector3(x,y,z),F=.17;
function resources(root){const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);if(o.skeleton)s.add(o.skeleton);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;}
function release(s){for(const r of s)safe(()=>r.dispose?.());}
export async function loadM15CabinAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const decoded=[],roots={};try{
  for(const [id,[name,sha]]of Object.entries(PINS)){if(!subtle||signal?.aborted)throw Error('M15 cabin SHA/cancelled');const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   if(Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')!==sha||signal?.aborted)throw Error('M15 cabin SHA/abort '+name);
   const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene)throw Error('M15 cabin decode absent');decoded.push(g.scene);if(signal?.aborted)throw Error('M15 cabin cancelled');
   if(id==='lira'||id==='taro'){const bones=new Set();g.scene.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.bones.forEach(b=>bones.add(b));});if(bones.size<20||!g.animations?.find(a=>a.name==='Idle')||!g.animations?.find(a=>a.name===(id==='lira'?'Gesture':'Wave'))||!g.scene.getObjectByName('RightHand'))throw Error('M15 cabin actual rig contract '+id);}
   if(id==='glider'){const n=g.scene.getObjectByName('M02_Glider_Interaction');if(!n)throw Error('M15 original glider absent');roots[id]=n;}else roots[id]=g;
  }
  const owned=new Set(decoded.flatMap(r=>[...resources(r)]));let closed=false;return{roots,dispose(){if(closed)return;closed=true;release(owned);}};
 }catch(e){release(new Set(decoded.flatMap(r=>[...resources(r)])));throw e;}
}
export const M15_CABIN_STANDS=Object.freeze({lira:[0,-18],window:[2,-24.1],depart:[9,-24]});
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite),distance=(x,z,b)=>Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
const asBox=b=>({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,bottom:b.min.y,top:b.max.y});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function exactPath(world,from,to,r=.65){const p=world.nav.findPath(...from,...to,r);if(!p||p.length<2)throw Error('M15 cabin physical route unavailable '+from+' to '+to);
 for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],d=Math.hypot(a.x-b.x,a.z-b.z),n=Math.max(1,Math.ceil(d/.12));for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(!world.supports(x,z,.45)||world.nav.clearance(x,z)<.45)throw Error('M15 cabin route footprint blocked');}}return p;}
export function createM15CabinClosure(world,bundle,gate,start){
 if(!gate||gate.phase!==closurePhase||!issued.has(gate.prior)||gate.prior.token!==gate.token||world?.chapterId!=='M15.restoredCommunity')throw Error('M15 cabin exact source receipt required');
 const group=new T.Group();group.name='M15_Native_Cabin_Window_Closure';const owned=new Set(),solids=[],raised=[],actors=[],actorSkeletons=new Set(),oldOverhead=world.overhead,oldResolve=world.resolveXZ,oldNavBoxes=world.nav.boxes;
 const priorFarewell=gate.prior.kind==='verified-community';
 let windowAcknowledged=false,closed=false,stage='meet',elapsed=0,viewTime=0,releaseTime=0,done=false,claimed=false,bypassed=false,releaseStarted=false,releaseDone=false,viewYaw=0,viewPitch=0,acc=0,events=[];
 const emit=(speaker,line)=>events.push({speaker,line});
 const teardown=()=>{if(closed)return;closed=true;for(const b of solids){for(const list of new Set([world.boxes,oldNavBoxes])){const i=list.indexOf(b);if(i>=0)list.splice(i,1);}}for(const b of raised){const i=world.overhead?.indexOf(b)??-1;if(i>=0)world.overhead.splice(i,1);}if(!oldOverhead)delete world.overhead;if(world.resolveXZ===resolveCabin)world.resolveXZ=oldResolve;safe(()=>world.nav.invalidate());for(const actor of actors){safe(()=>actor.mixer.stopAllAction());safe(()=>actor.mixer.uncacheRoot(actor.actor));}release(actorSkeletons);safe(()=>group.removeFromParent());release(owned);safe(()=>group.clear());};
 function addBox(g,raisedOnly=false){g.updateMatrixWorld(true);const b=asBox(new T.Box3().setFromObject(g,true));if(raisedOnly){raised.push(b);(world.overhead??=[]).push(b);}else{solids.push(b);world.boxes.push(b);if(oldNavBoxes!==world.boxes)oldNavBoxes.push(b);}return g;}
 // Existing native community ground solver remains authoritative. Thin high
 // window lintel/canopy edge participates only when the actual jet capsule
 // overlaps its real vertical interval; no phantom ground wall.
 function resolveCabin(p,r=.45,y=p.y){oldResolve(p,r,y);for(const b of raised){if(y>=b.top-.015||y+1.7<b.bottom)continue;const dx=p.x-clamp(p.x,b.minX,b.maxX),dz=p.z-clamp(p.z,b.minZ,b.maxZ),d=Math.hypot(dx,dz);if(d>=r)continue;if(d>1e-7){p.x=clamp(p.x,b.minX,b.maxX)+dx*r/d;p.z=clamp(p.z,b.minZ,b.maxZ)+dz*r/d;}else{const v=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=v.indexOf(Math.min(...v));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}}oldResolve(p,r,y);}
 try{
  const roots=bundle.roots;
  const mat=(c,em=0)=>{const m=new T.MeshStandardMaterial({color:c,roughness:.8,metalness:.12,emissive:em,emissiveIntensity:em?.5:0});owned.add(m);return m;};
  const stone=mat(0xb89f7d),frame=mat(0x51636a),seatMat=mat(0x657f83),trim=mat(0xc6b58b),lamp=mat(0xc6a16b,0x80501e);
  const mesh=(name,geo,material,x,y,z,collision=false,high=false)=>{owned.add(geo);const g=new T.Mesh(geo,material);g.name=name;g.position.set(x,y,z);g.receiveShadow=true;group.add(g);if(collision)addBox(g,high);return g;};
  const cub=(name,sz,m,x,y,z,solid=true,high=false)=>mesh(name,new T.BoxGeometry(...sz),m,x,y,z,solid,high);
  // Small open-roof observation cabin: a real door opening, seat and north
  // window. The original Kestrel hull has no enterable interior, so the
  // lookout is a physical departure shelter, never a fake ship interior.
  cub('M15_Cabin_Left_Wall',[.30,2.7,7.6],stone,-1.1,F+1.35,-25.8);
  cub('M15_Cabin_Right_Wall',[.30,2.7,7.6],stone,5.1,F+1.35,-25.8);
  cub('M15_Cabin_Door_Left',[1.8,2.7,.30],stone,-.2,F+1.35,-22);
  cub('M15_Cabin_Door_Right',[1.8,2.7,.30],stone,4.2,F+1.35,-22);
  cub('M15_Cabin_Window_Sill',[6.2,.86,.32],stone,2,F+.43,-29.6);
  cub('M15_Cabin_Window_Left',[.86,2.9,.32],frame,-.67,F+1.45,-29.6);
  cub('M15_Cabin_Window_Right',[.86,2.9,.32],frame,4.67,F+1.45,-29.6);
  cub('M15_Cabin_Window_Lintel',[6.2,.38,.36],frame,2,F+2.89,-29.6,true,true);
  cub('M15_Cabin_Door_Lintel',[6.2,.34,.36],frame,2,F+2.88,-22,true,true);
  cub('M15_Cabin_Window_Trim',[5.0,.09,.46],trim,2,F+.90,-29.6,false);
  // Lintel rather than an invisible full ceiling. The exterior physical
  // wall remains passable via actual doorway only.
  cub('M15_Cabin_Seat',[1.8,.43,.83],seatMat,2,F+.215,-26.05);
  cub('M15_Cabin_Seat_Back',[1.8,.48,.15],frame,2,F+.7,-25.67);
  cub('M15_Cabin_Window_Lamp',[.18,.48,.20],lamp,-.2,F+2.1,-29.3,false);
  function model(id,x,z,scale=1,yaw=0){const g=roots[id].scene.clone(true);g.name='M15_Parked_'+id;g.position.set(0,0,0);g.scale.multiplyScalar(scale);g.rotation.y=yaw;g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(g,true),p=b.getCenter(V(0,0,0));g.position.set(x-p.x,F-b.min.y,z-p.z);group.add(g);addBox(g);return g;}
  const rover=model('rover',-5,-11,.9,Math.PI/2),ship=model('kestrel',13,-29,.86,Math.PI/2);
  function person(id,x,z,yaw){
   const src=roots[id],idleClip=src.animations?.find(a=>a.name==='Idle'),gestureClip=src.animations?.find(a=>a.name===(id==='taro'?'Wave':'Gesture'));
   if(!idleClip||!gestureClip||!src.scene.getObjectByName('RightHand'))throw Error('M15 cabin actor contract '+id);
   const borrowed=new Set();src.scene.traverse(o=>{if(o.skeleton)borrowed.add(o.skeleton);});
   const actor=cloneSkeleton(src.scene);actor.traverse(o=>{if(o.skeleton&&!borrowed.has(o.skeleton))actorSkeletons.add(o.skeleton);});
   const g=new T.Group();g.name='M15_Actual_'+id;g.add(actor);g.position.set(x,F,z);g.rotation.y=yaw;group.add(g);g.updateMatrixWorld(true);addBox(g);
   const mixer=new T.AnimationMixer(actor),a={g,actor,mixer,hand:actor.getObjectByName('RightHand')};actors.push(a);
   const idle=mixer.clipAction(idleClip),gesture=mixer.clipAction(gestureClip);a.idle=idle;a.gesture=gesture;
   idle.play();gesture.setLoop(T.LoopOnce,1);gesture.clampWhenFinished=false;mixer.addEventListener('finished',()=>{gesture.stop();idle.setEffectiveWeight(1);});return a;
  }
  const lira=person('lira',-2,-18,Math.PI/2),taro=person('taro',3.55,-27.35,Math.PI);
  const glider=roots.glider.clone(true);glider.name='M15_Original_Taro_Glider';glider.position.set(0,0,0);glider.scale.setScalar(.85);glider.updateMatrixWorld(true);const gb=new T.Box3().setFromObject(glider,true),gc=gb.getCenter(V(0,0,0));glider.position.sub(gc);const gliderRoot=new T.Group();gliderRoot.name='M15_Glider_Release';gliderRoot.add(glider);group.add(gliderRoot);gliderRoot.visible=!priorFarewell;
  function handPose(){taro.hand.updateWorldMatrix(true,false);const p=taro.hand.getWorldPosition(V(0,0,0));return group.worldToLocal(p).add(V(0,.12,-.08));}
  // Distant unresolved violet seam, visual only beyond native perimeter.
  const fractureMat=new T.MeshBasicMaterial({color:0x9d58ed,transparent:true,opacity:.7,side:T.DoubleSide});owned.add(fractureMat);
  const crack=new T.BufferGeometry();crack.setAttribute('position',new T.Float32BufferAttribute([-1.2,0,0,-.15,2.2,0,-.5,4.0,0,.8,5.6,0,.2,3.7,0,.55,2.0,0,.2,.8,0],3));crack.setIndex([0,1,5,0,5,6,1,2,4,1,4,5,2,3,4]);mesh('M15_Distant_Unresolved_Violet_Fracture',crack,fractureMat,1,10,-58,false);
  world.resolveXZ=resolveCabin;world.nav.invalidate();world.group.add(group);group.updateMatrixWorld(true);gliderRoot.position.copy(handPose());
  const start2=finite(start)?[start.x,start.z]:[0,11];
  const routes=[exactPath(world,start2,M15_CABIN_STANDS.lira),exactPath(world,M15_CABIN_STANDS.lira,M15_CABIN_STANDS.window),exactPath(world,M15_CABIN_STANDS.window,M15_CABIN_STANDS.depart)];
  const cameraEye=V(2,1.33,-26.1),cameraTarget=V(1,6.8,-58);
  // The glider visibly clears the physical window, not through its wall.
  const exitPath=[V(3.1,1.72,-28.2),V(2.8,1.88,-29.9),V(1.8,3.4,-35),V(.6,6.2,-46)];
  for(let i=1;i<exitPath.length;i++){const a=exitPath[i-1],b=exitPath[i],n=Math.ceil(a.distanceTo(b)/.08);for(let j=0;j<=n;j++){const p=a.clone().lerp(b,j/n);if([...solids,...raised].some(b=>p.y>b.bottom-.1&&p.y<b.top+.1&&distance(p.x,p.z,b)<.40))throw Error('M15 glider visible window clearance');}}
  function goal(){return stage==='meet'?M15_CABIN_STANDS.lira:stage==='window'?M15_CABIN_STANDS.window:stage==='depart'?M15_CABIN_STANDS.depart:null;}
  const viewing=()=>['rest','release','observed'].includes(stage);
  const near=(hero,p,r=.9)=>finite(hero?.pos)&&hero.grounded===true&&!hero.flight&&Math.abs(hero.pos.y-world.groundHeight(hero.pos.x,hero.pos.z))<.3&&Math.hypot(hero.pos.x-p[0],hero.pos.z-p[1])<=r;
  const prompt=hero=>stage==='meet'?(near(hero,M15_CABIN_STANDS.lira,1.35)?'ACT · TALK TO LIRA':'Walk to Lira beside the returned rover'):stage==='window'?(near(hero,M15_CABIN_STANDS.window)?'ACT · REST AT THE CABIN WINDOW':'Enter through the open cabin doorway'):stage==='rest'?(viewTime>=.8?(priorFarewell?'ACT · ACKNOWLEDGE THE REBUILT SKYLINE':'ACT · WATCH TARO RELEASE HIS GLIDER'):'Listen for a moment.'):stage==='release'?'Watch the glider cross the rebuilt valley.':stage==='observed'?'ACT · LEAVE THE WINDOW WHEN READY':stage==='depart'?(near(hero,M15_CABIN_STANDS.depart,1.25)?'ACT · DEPART FOR THE LAST BLANK SPOT':'Walk to Kestrel’s departure stand'):'Three roads remain open.';
  const play=a=>{a.idle.setEffectiveWeight(.15);a.gesture.reset().setEffectiveWeight(1).play();};
  function action(hero){if(closed||done||bypassed||!finite(hero?.pos))return false;
   if(stage==='meet'&&near(hero,M15_CABIN_STANDS.lira,1.35)){stage='window';play(lira);emit('LIRA',gate.prior.kind==='verified-community'?'The rover is back in service. Time to breathe.':'All three shelters are home. Time to breathe.');return true;}
   if(stage==='window'&&near(hero,M15_CABIN_STANDS.window)){stage=windowAcknowledged?'observed':'rest';viewTime=0;viewYaw=0;viewPitch=0;if(priorFarewell){emit('LIRA','From here you can see all three roads.');}else{emit('VERRIN','For once, we have nowhere to be.');emit('LIRA','Enjoy it for thirty seconds.');}return true;}
   if(stage==='rest'&&viewTime>=.8&&near(hero,M15_CABIN_STANDS.window)){if(priorFarewell){windowAcknowledged=true;stage='observed';emit('TARO','The glider is already past the rooftops.');emit('VERRIN','One blank spot left.');return true;}stage='release';releaseStarted=true;releaseTime=0;play(taro);gliderRoot.position.copy(handPose());emit('VERRIN','Twenty-nine?');emit('LIRA','Don’t get ambitious.');return true;}
   if(stage==='observed'&&near(hero,M15_CABIN_STANDS.window)){stage='depart';emit('TARO',priorFarewell?'The roads will still be here when you return.':'Look at the bridge. We built both sides together.');return true;}
   if(stage==='depart'&&near(hero,M15_CABIN_STANDS.depart,1.25)&&windowAcknowledged&&(priorFarewell||releaseDone)){stage='done';done=true;return true;}return false;
  }
  let gliderStart=null;
  function step(dt,hero,token,lookX=0,lookY=0){if(closed||done||bypassed||token!==gate.token||!Number.isFinite(dt)||dt<=0)return;
   if(viewing()&&!near(hero,M15_CABIN_STANDS.window,1.1)){
    if(stage==='release'){releaseStarted=false;releaseTime=0;gliderStart=null;}
    stage='window';viewTime=0;
   }
   if(viewing()){viewYaw=clamp(viewYaw+(Number.isFinite(lookX)?lookX:0)*.32,-.10,.10);viewPitch=clamp(viewPitch+(Number.isFinite(lookY)?lookY:0)*.25,-.06,.06);}
   acc+=Math.min(.1,dt);let n=0;while(acc>=1/120-1e-9&&n++<12){const h=1/120;acc-=h;elapsed+=h;for(const a of actors)a.mixer.update(h);
    if(!priorFarewell&&!releaseStarted&&!releaseDone)gliderRoot.position.copy(handPose());
    if(stage==='rest')viewTime+=h;
    if(stage==='release'){
     releaseTime+=h;
     if(releaseTime<=.32){gliderRoot.position.copy(handPose());gliderStart=gliderRoot.position.clone();}
     else{if(!gliderStart)gliderStart=gliderRoot.position.clone();const pts=[gliderStart,...exitPath],u=clamp((releaseTime-.32)/3.2,0,1)*(pts.length-1),i=Math.min(pts.length-2,Math.floor(u));gliderRoot.position.copy(pts[i]).lerp(pts[i+1],u-i);gliderRoot.rotation.y=.07+Math.sin(releaseTime*1.7)*.09;}
     if(releaseTime>=3.52){releaseDone=true;windowAcknowledged=true;stage='observed';emit('LIRA','All three roads are open. One blank spot remains.');}
    }
   }
  }
  function snapshot(hero){const p=goal(),view=viewing()?{eye:cameraEye.toArray(),target:cameraTarget.clone().add(V(viewYaw*22,viewPitch*14,0)).toArray()}:null;return{stage,prompt:prompt(hero),target:p?[p[0],world.groundHeight(...p),p[1]]:null,view,releaseStarted,releaseDone,priorFarewell,windowAcknowledged,glider:priorFarewell?null:gliderRoot.position.toArray(),elapsed,priorKind:gate.prior.kind,token:gate.token,done,bypassed};}
  function skip(){if(closed||done)return false;bypassed=true;return true;}
  function claim(token,phase,prior){if(closed||claimed||!done||!windowAcknowledged||(!priorFarewell&&!releaseDone)||token!==gate.token||phase!==gate.phase||prior!==gate.prior||!issued.has(prior))return null;claimed=true;issued.delete(prior);return Object.freeze({token,phase,priorKind:prior.kind,currencyDelta:0,completeSourcePhase:true});}
  return{action,step,snapshot,skip,claim,dispose:teardown,drainEvents:()=>events.splice(0),group,routes,actors,gliderRoot,ship,rover,solids,raised};
 }catch(e){teardown();throw e;}
}
export function takeM15CabinInput(input){const p=input?.pressed;if(!p)return{action:false,skip:false};const action=p.has('melee')||p.has('confirm'),skip=p.has('lock');if(action){p.delete('melee');p.delete('confirm');}if(skip)p.delete('lock');return{action,skip,lookX:input.lookDX??0,lookY:input.lookDY??0};}
