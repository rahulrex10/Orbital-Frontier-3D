// Visual-only reaction envelope. Existing stock damageHero owns health, damage event and knockback.
export const DURATION=.46;
export const KEYS=Object.freeze([
 [0,0],[.035,.68],[.095,1],[.155,.83],[.245,.42],[.345,-.08],[DURATION,0]
].map(Object.freeze));
export const VERRIN_SHA='29f8306ad0eba3422e9dd7b7489b0a39f4182404496ff3704024b64911591924';
const finite=Number.isFinite;
const xyz=v=>Array.isArray(v)&&v.length===3&&v.every(finite);
export function envelope(t){
 if(!finite(t)||t<=0||t>=DURATION)return 0;
 for(let i=1;i<KEYS.length;i++)if(t<=KEYS[i][0]){
  const [a,x]=KEYS[i-1],[b,y]=KEYS[i];const p=(t-a)/(b-a),s=p*p*(3-2*p);return x+(y-x)*s;
 }return 0;
}
// Call only inside the source accepted-hit branch AFTER original guards/HP update.
// No fallback direction for absent or coincident fromPos. No hit detection/physics.
export function incomingAway(heroPos,fromPos){
 if(!xyz(heroPos)||!xyz(fromPos))return null;
 const x=heroPos[0]-fromPos[0],z=heroPos[2]-fromPos[2],l=Math.hypot(x,z);
 if(l<=.1)return null;return [x/l,0,z/l];
}
export function createReaction({runToken}){
 if(typeof runToken!=='string'||!runToken)throw Error('exact run token required');
 let current=null,paused=false,closed=false,lastSerial=-1;
 function clear(){current=null;}
 function sample(){return current?{active:true,id:current.id,elapsed:current.t,away:current.away.slice(),amount:envelope(current.t)*(current.grounded?1:.60)}:{active:false,elapsed:0,away:null,amount:0};}
 return {
  accept(e){
   if(closed||paused||e?.accepted!==true||e.runToken!==runToken||!Number.isSafeInteger(e.serial)||e.serial<=lastSerial||e.state!=='playing'||!finite(e.hpAfter)||e.hpAfter<=0||!finite(e.hpBefore)||e.hpAfter>=e.hpBefore||typeof e.grounded!=='boolean')return false;
   // Consume serial once even when direction unsupported; never invent a second visual impact.
   lastSerial=e.serial;const d=incomingAway(e.heroPos,e.fromPos);if(!d){clear();return false;}
   current={id:e.serial,t:0,away:d,grounded:e.grounded};return true;
  },
  step(dt,e){
   if(closed)return sample();
   if(e?.runToken!==runToken||e?.state!=='playing'||e.dead===true||paused){clear();return sample();}
   if(!finite(dt)||dt<0||dt>.25||typeof e.grounded!=='boolean')return sample();
   if(!current)return sample();
   // Landing takes priority over airborne recoil; never alter stock landing/IK.
   if(!current.grounded&&e.grounded){clear();return sample();}
   if(current.grounded&&!e.grounded){clear();return sample();}
   current.t+=dt;if(current.t>=DURATION-1e-10)clear();return sample();
  },
  sample,pause(){paused=true;clear();},resume(){paused=false;clear();},retry(){clear();},close(){closed=true;clear();}
 };
}
const targets=[['Spine',.20],['Spine1',.16],['Chest',.13],['Head',-.06]];
function boneMap(root){
 const found=new Map();root.traverse(o=>{if(o.isBone){if(found.has(o.name))throw Error('duplicate bone '+o.name);found.set(o.name,o);}});
 if(found.size!==59)throw Error('exact 59-bone rig required');for(const [n] of targets)if(!found.has(n))throw Error('missing reaction bone '+n);return found;
}
// Bind only a detached independent *display* clone; source pose, weapon sockets, IK, collision remain unchanged.
// Caller supplies clone and THREE, performs visual rendering separately. No attach/hide of actual stock model here.
export function createDisplayPose({sourceRoot,displayRoot,THREE:T}){
 if(sourceRoot===displayRoot)throw Error('independent display required');
 const a=boneMap(sourceRoot),b=boneMap(displayRoot);
 for(const [n,x] of a){const y=b.get(n);if(!y||x===y||x.parent?.name!==y.parent?.name)throw Error('rig map mismatch '+n);}
 const srcSkins=new Set();sourceRoot.traverse(o=>{if(o.isSkinnedMesh)srcSkins.add(o.skeleton);});
 displayRoot.traverse(o=>{if(o.isSkinnedMesh&&(srcSkins.has(o.skeleton)||o.skeleton.bones.some(x=>a.get(x.name)===x)))throw Error('shared source skeleton');});
 function pose(s){
  // Sync absolute host pose each frame before adding directional upper-body rotation. No accumulated transforms.
  for(const [name,x] of a){const y=b.get(name);y.position.copy(x.position);y.quaternion.copy(x.quaternion);y.scale.copy(x.scale);}
  displayRoot.updateMatrixWorld(true);
  if(!s?.active||!xyz(s.away)||!finite(s.amount)||Math.abs(s.amount)>1.001)return;
  // Source direction is world away. Convert through display root world orientation then bone parent orientation.
  // A positive-Y upright vector rotates toward the incoming-away horizontal vector around Y cross away.
  const away=new T.Vector3(...s.away);
  if(Math.abs(away.y)>.0001||away.lengthSq()<.99||away.lengthSq()>1.01)return;
  const up=new T.Vector3(0,1,0),axis=up.cross(away).normalize();
  for(const [n,r] of targets){
   const joint=b.get(n);
   const localAxis=axis.clone().applyQuaternion(joint.parent.getWorldQuaternion(new T.Quaternion()).invert());
   joint.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(localAxis,r*s.amount));
   joint.updateMatrixWorld(true);
  }
 }
 return {pose,displayBones:b,sourceBones:a,clear(){pose({active:false});}};
}

/** Render-only direct rig transaction. Never called during simulation, hit tests,
 * weapon/socket firing, camera updates or physics. Keeps native gear attached to
 * the actual stock rig while visually reacting, then restores in a synchronous
 * finally even on renderer/composer fault. No hidden or duplicate avatar. */
export function createRenderPose({root,THREE:T}){
 const bones=boneMap(root),joints=targets.map(([n,r])=>({joint:bones.get(n),r})),skins=new Set();
 root.traverse(o=>{if(o.isSkinnedMesh){if(!o.skeleton?.bones.every(b=>bones.get(b.name)===b))throw Error('render rig skeleton mismatch');skins.add(o.skeleton);}});
 if(!skins.size)throw Error('render rig skin unavailable');
 const sync=()=>{root.updateMatrixWorld(true);for(const s of skins)s.update();};let busy=false,disabled=false;
 function draw(sample,render){
  if(typeof render!=='function')throw Error('render callback required');
  if(disabled||busy||!sample?.active||!xyz(sample.away)||!finite(sample.amount)||Math.abs(sample.amount)>1.001||Math.abs(sample.amount)<1e-8)return render();
  const away=new T.Vector3(...sample.away);if(Math.abs(away.y)>.0001||away.lengthSq()<.99||away.lengthSq()>1.01)return render();
  const originals=joints.map(({joint})=>joint.quaternion.clone()),axis=new T.Vector3(0,1,0).cross(away).normalize();
  const restore=()=>{for(const [i,{joint}] of joints.entries())joint.quaternion.copy(originals[i]);sync();};
  busy=true;
  try{
   try{root.updateMatrixWorld(true);for(const {joint,r} of joints){const localAxis=axis.clone().applyQuaternion(joint.parent.getWorldQuaternion(new T.Quaternion()).invert());joint.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(localAxis,r*sample.amount));joint.updateMatrixWorld(true);}sync();}
   catch(err){disabled=true;restore();return render();}
   return render(); // Three renderer/composer are synchronous; no await or callback escape.
  }finally{try{restore();}finally{busy=false;}}
 }
 return {draw,bones,get enabled(){return !disabled;}};
}
