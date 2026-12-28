import * as T from 'three';
export const POINTS=Object.freeze([[-12.2,11.55],[-10.2,11.55],[-9.7,10],[-6.1,10],[-2.35,10],[-2.35,11.55],[0,11.55],[2.35,11.55],[2.35,10],[6.1,10],[9.7,10],[10.2,11.55],[12.2,11.55]].map(Object.freeze));
const dist=[0];for(let i=1;i<POINTS.length;i++)dist.push(dist.at(-1)+Math.hypot(POINTS[i][0]-POINTS[i-1][0],POINTS[i][1]-POINTS[i-1][1]));
const checkpoints=[0,3,6,9,12].map((v,i)=>({s:dist[v],id:['deck0','bridge0','deck1','bridge1','deck2'][i]}));
export const LENGTH=dist.at(-1),STATIONS=[dist[0],dist[6],dist[12]];
export const atDistance=s=>{s=T.MathUtils.clamp(s,0,LENGTH);let i=dist.findIndex(x=>x>=s);if(i<1)i=1;let f=(s-dist[i-1])/(dist[i]-dist[i-1]);return new T.Vector3(T.MathUtils.lerp(POINTS[i-1][0],POINTS[i][0],f),0,T.MathUtils.lerp(POINTS[i-1][1],POINTS[i][1],f));};
export function makeSupport(dry,dc,wet,wc){
 const roots=[dry,dc,wet,wc];roots.forEach(g=>g.updateMatrixWorld(true));const groups=roots.map((g,i)=>i%2?g.children:g.children.filter(o=>/^(OperatorDeck|WalkBridge)/.test(o.name)));
 if(groups.some(g=>g.length!==5))throw Error('M12 exact five authored support meshes required');
 const consoles=dry.children.filter(o=>/^(Console[0-2]|OperatorWall[0-2])$/.test(o.name)).map(o=>new T.Box3().setFromObject(o,true));if(consoles.length!==6)throw Error('M12 expected console and wall bounds');
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);return (x,z,radius=.45)=>{
  for(const b of consoles){const px=T.MathUtils.clamp(x,b.min.x,b.max.x),pz=T.MathUtils.clamp(z,b.min.z,b.max.z);if(Math.hypot(x-px,z-pz)<radius)return null;}
  let center;
  for(let i=0;i<=8;i++){const xx=x+(i===8?0:radius*Math.cos(i*Math.PI/4)),zz=z+(i===8?0:radius*Math.sin(i*Math.PI/4));ray.set(new T.Vector3(xx,6,zz),down);const h=groups.map(g=>ray.intersectObjects(g,true)[0]?.point.y);if(h.some(v=>!Number.isFinite(v))||Math.abs(h[0]-h[1])>.18||Math.abs(h[2]-h[3])>.18||Math.abs(h[0]-h[2])>.01||Math.abs(h[1]-h[3])>.01)return null;if(i===8)center=h[0];}
  return center;
 };
}
export class M12PhysicalInteraction{
 constructor({controller,sourcePhase,token,support,actor,visualBindings}){
  if(!controller?.active||sourcePhase?.type!=='boss'||sourcePhase.name!=='THE HOLLOW WARDEN'||!Number.isInteger(token)||typeof support!=='function')throw Error('M12 source gate');
  Object.assign(this,{controller,sourcePhase,token,support,actor,visualBindings,s:0,cp:0,acc:0,operation:null,paused:false,awaitNeutral:true,handed:false,fault:null,heading:0});
  this.marker=controller.root.getObjectByName('Checked_Location_Marker');if(!this.marker)throw Error('M12 marker missing');this.marker.visible=false;this.pose(0,0);
 }
 get data(){return this.controller.status().run.checkpoint.payload;}
 get prompt(){const p=this.data,i=p.channels.findIndex(v=>!v),all=i<0,near=all?Math.abs(this.s-STATIONS[1])<.08:Math.abs(this.s-STATIONS[i])<.08;return {position:this.s,goal:all?STATIONS[1]:STATIONS[i],operation:this.operation?.elapsed??0,channels:[...p.channels],label:this.operation?'Opening sluice…':all?(near?(this.controller.status().phase.endsWith('WATER_RESTORATION')?'Confirm all three channels':p.farewell==='pending'?'Observe the glider record':'Depart for the Warden'):'Return to central console'):(near?'Operate console '+(i+1):'Walk to console '+(i+1)),near};}
 pose(dt,delta){let p=atDistance(this.s),y=this.support(p.x,p.z);if(y===null)throw Error('unsupported dam surface');p.y=y;
  if(this.actor){if(Math.abs(delta)>1e-7){const q=atDistance(this.s+Math.sign(delta)*.05);if(q.distanceTo(atDistance(this.s))>1e-5)this.heading=Math.atan2(p.x-q.x,p.z-q.z);}this.actor.scene.position.copy(p);this.actor.scene.rotation.y=this.heading;this.actor.play(Math.abs(delta)>1e-7?'Walk':'Idle');this.actor.mixer.timeScale=Math.abs(delta)>1e-7?Math.min(1.6,Math.max(.6,Math.abs(delta)/Math.max(dt,1e-6)/2.1)):1;this.actor.update(dt);}
  this.marker.position.copy(p).add(new T.Vector3(0,.22,0));return p;
 }
 cancel(){if(this.operation){const {node,base}=this.operation;node.position.y=base;this.operation=null;}}
 pause(){if(this.handed)return;this.cancel();this.paused=true;this.awaitNeutral=true;this.acc=0;this.controller.pause();}
 resume(){if(this.handed)return;this.paused=false;this.awaitNeutral=true;this.acc=0;this.controller.resume();}
 retry(){this.cancel();this.s=checkpoints[this.cp].s;this.resume();this.pose(0,0);}
 finish(reason){if(this.handed)return null;this.cancel();this.handed=true;return {phase:this.sourcePhase,currencyDelta:0,reason};}
 tick(dt,c,token){if(this.handed||token!==this.token)return null;if(!this.controller.active)return this.finish('M12 physical fallback');if(c.skip)return this.finish('M12 physical bypass');if(this.paused)return null;const move=Number.isFinite(c.move)?T.MathUtils.clamp(c.move,-1,1):0;
  if(this.awaitNeutral){if(!move&&!c.confirm&&!c.held)this.awaitNeutral=false;return null;}
  if(!Number.isFinite(dt)||dt<0||dt>.25)return null;
  try{
   const p=this.data,idx=p.channels.findIndex(v=>!v),all=idx<0;
   if(c.confirm&&!this.operation&&this.prompt.near&&Math.abs(move)<.1){
    if(all){let a=this.controller.status().phase.endsWith('WATER_RESTORATION')?{type:'COMPLETE_OBJECTIVE'}:{type:'FAREWELL',action:p.farewell==='pending'?'observe_glider':'depart'};if(!this.controller.input(a).ok)throw Error('M12 farewell rejected');}
    else {this.heading=0;const b=this.visualBindings[idx];const node=this.controller.root.getObjectByName(b.dry_panel.node);if(!node)throw Error('sluice absent');this.operation={idx,elapsed:0,node,base:node.position.y,delta:b.wet_panel.translation[1]-b.dry_panel.translation[1]};}
   }
   if(this.controller.status().run.status==='complete')return this.finish('M12 physical restoration complete');
   if(this.operation&&Math.abs(move)>.1)this.cancel();
   this.acc+=dt;while(this.acc>=1/120-1e-10){this.acc-=1/120;const h=1/120;
    if(this.operation){const op=this.operation;op.elapsed+=h;const f=Math.min(1,op.elapsed/1.2);op.node.position.y=op.base+op.delta*f*f*(3-2*f);this.pose(h,0);if(f===1){this.operation=null;if(!this.controller.input({type:'RESTORE_CHANNEL',index:op.idx}).ok){op.node.position.y=op.base;throw Error('restore rejected');}}continue;}
    const old=this.s,limit=all?LENGTH:STATIONS[idx];this.s=T.MathUtils.clamp(old+move*2.1*h,0,limit);let point=atDistance(this.s);if(this.support(point.x,point.z)===null){this.s=old;this.pose(h,0);throw Error('route support lost');}
    if(this.s>old&&checkpoints[this.cp+1]?.s<=this.s+.03){this.cp++;if(!this.controller.input({type:'MOVE',target:checkpoints[this.cp].id}).ok)throw Error('forward route rejected');}
    if(this.s<old&&checkpoints[this.cp-1]?.s>=this.s-.03){this.cp--;if(!this.controller.input({type:'MOVE',target:checkpoints[this.cp].id}).ok)throw Error('return route rejected');}
    this.pose(h,this.s-old);
   }
   return null;
  }catch(e){this.fault=e.message;return this.finish('M12 physical fallback');}
 }
}
