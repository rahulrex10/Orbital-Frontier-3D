// Isolated Jolt noncombat cargo prop proof. Not an alternate avatar physics system.
import * as T from 'three';
import {groundBox} from './source/m02Canyon.js';
const FIXED=1/120;
const v3=v=>[v.GetX(),v.GetY(),v.GetZ()],q4=q=>[q.GetX(),q.GetY(),q.GetZ(),q.GetW()];
export function makePropSandbox(J,source,prop,{spawn='drop'}={}){
 const before=J.JoltInterface.prototype.sGetFreeMemory(),registry=[];
 const destroy=o=>{if(o)J.destroy(o)};
 let jolt=null,settings=null,objectFilter=null,bpInterface=null,bpFilter=null,layer=null,owned=true,sys=null,bi=null,pos,rot,lv,av,body=null,disposed=false,paused=false,acc=0,steps=0,recoveries=0;
 const half=prop.size.map(x=>x*.5),center=prop.center,visual=prop.node.clone(true),start=spawn==='parapet'?{p:[8.56,4.08+half[1]+.06,12.7],q:[0,0,0,1],v:[-.95,0,0]}:{p:[9.65,4.08+half[1]+.9,12.7],q:new T.Quaternion().setFromEuler(new T.Euler(.10,.10,-.25)).toArray(),v:[0,0,0]};
 function shapeBody(size,p,q,dynamic){
  let s=null,hs=null,pt=null,qt=null,cs=null,b=null,added=false,shapeOwned=false;
  try{
   hs=new J.Vec3(...size.map(x=>x/2));s=new J.BoxShape(hs,.005,null);s.AddRef();shapeOwned=true;
   pt=new J.RVec3(...p);qt=new J.Quat(...q);cs=new J.BodyCreationSettings(s,pt,qt,dynamic?J.EMotionType_Dynamic:J.EMotionType_Static,dynamic?1:0);
   s.Release();shapeOwned=false;cs.mFriction=dynamic?.50:.65;cs.mRestitution=.05;if(dynamic){cs.mLinearDamping=.10;cs.mAngularDamping=.25;cs.mMotionQuality=J.EMotionQuality_LinearCast;}
   b=bi.CreateBody(cs);if(!b)throw Error('body creation failed');bi.AddBody(b.GetID(),dynamic?J.EActivation_Activate:J.EActivation_DontActivate);added=true;registry.push(b);return b;
  }catch(e){if(b){if(added)bi.RemoveBody(b.GetID());bi.DestroyBody(b.GetID());}throw e}finally{destroy(cs);if(shapeOwned)s.Release();destroy(hs);destroy(pt);destroy(qt);}
 }
 function dispose(){
  if(disposed)return;disposed=true;visual.removeFromParent();acc=0;
  for(const b of registry.reverse()){bi.RemoveBody(b.GetID());bi.DestroyBody(b.GetID())}registry.length=0;
  destroy(pos);destroy(rot);destroy(lv);destroy(av);destroy(layer);destroy(settings);
  if(jolt)destroy(jolt);
  else if(owned){destroy(bpFilter);destroy(bpInterface);destroy(objectFilter)}
 }
 try{
  objectFilter=new J.ObjectLayerPairFilterTable(2);objectFilter.EnableCollision(0,1);objectFilter.EnableCollision(1,1);
  bpInterface=new J.BroadPhaseLayerInterfaceTable(2,2);
  layer=new J.BroadPhaseLayer(0);bpInterface.MapObjectToBroadPhaseLayer(0,layer);destroy(layer);layer=null;
  layer=new J.BroadPhaseLayer(1);bpInterface.MapObjectToBroadPhaseLayer(1,layer);destroy(layer);layer=null;
  bpFilter=new J.ObjectVsBroadPhaseLayerFilterTable(bpInterface,2,objectFilter,2);
  settings=new J.JoltSettings();settings.mMaxBodies=128;settings.mMaxBodyPairs=256;settings.mMaxContactConstraints=256;
  settings.mObjectLayerPairFilter=objectFilter;settings.mBroadPhaseLayerInterface=bpInterface;settings.mObjectVsBroadPhaseLayerFilter=bpFilter;
  jolt=new J.JoltInterface(settings);owned=false;destroy(settings);settings=null;sys=jolt.GetPhysicsSystem();bi=sys.GetBodyInterface();
  let gravity=new J.Vec3(0,-9.81,0);sys.SetGravity(gravity);destroy(gravity);
  for(let b of source.world.boxes){if(b.kind==='reset_volume')continue;const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),b.yaw).toArray();shapeBody([b.w,b.h,b.d],[b.x,(b.top+b.bottom)/2,b.z],q,false)}
  body=shapeBody(prop.size,start.p,start.q,true);
  pos=new J.RVec3();rot=new J.Quat();lv=new J.Vec3();av=new J.Vec3();
  function read(){bi.GetPositionAndRotation(body.GetID(),pos,rot);bi.GetLinearAndAngularVelocity(body.GetID(),lv,av);let p=v3(pos),q=q4(rot),linear=v3(lv),angular=v3(av);visual.quaternion.fromArray(q);visual.position.fromArray(p).sub(new T.Vector3(...center).applyQuaternion(visual.quaternion));visual.updateMatrixWorld(true);return {p,q,linear,angular,active:bi.IsActive(body.GetID()),steps,recoveries};}
  function reset(){let p=new J.RVec3(...start.p),q=new J.Quat(...start.q),l=new J.Vec3(...start.v),a=new J.Vec3(0,0,0);try{bi.SetPositionRotationAndVelocity(body.GetID(),p,q,l,a);bi.ActivateBody(body.GetID());}finally{destroy(p);destroy(q);destroy(l);destroy(a)}}
  reset();let last=read();
  const outside=p=>!p.every(Number.isFinite)||p[0]<7.1||p[0]>12.4||p[1]<3.4||p[1]>9||p[2]<10.6||p[2]>14.6;
  return {visual,before,staticBodies:registry.length-1,get state(){return last},get free(){return J.JoltInterface.prototype.sGetFreeMemory()},get numBodies(){return disposed?0:sys.GetNumBodies()},pause(v){paused=!!v;acc=0;},tick(dt){if(disposed||paused||!Number.isFinite(dt)||dt<0)return last;acc+=Math.min(dt,.1);while(acc>=FIXED-1e-10){acc-=FIXED;jolt.Step(FIXED,1);steps++;last=read();if(outside(last.p)){recoveries++;reset();last=read();acc=0;break}}return last;},reset(){if(disposed)return;acc=0;reset();last=read();},// Fault injection is for the isolated test fixture only.
  testInjectOutside(){if(disposed)return;let p=new J.RVec3(4,1,12.7);try{bi.SetPosition(body.GetID(),p,J.EActivation_Activate)}finally{destroy(p)}},dispose};
 }catch(e){dispose();throw e}
}
export function cornerBounds(state,size){const q=new T.Quaternion().fromArray(state.q),p=new T.Vector3(...state.p),box=new T.Box3();for(let x of [-.5,.5])for(let y of [-.5,.5])for(let z of [-.5,.5])box.expandByPoint(new T.Vector3(x*size[0],y*size[1],z*size[2]).applyQuaternion(q).add(p));return box;}
