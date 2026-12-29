// Shared orchestration for verified HUMAN rig profiles. Native adapters still own physical motion,
// collision, animation, and progression. No alien/unknown model fallback or retargeting.
const step=1/120,finite=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const freeze=x=>Object.freeze(x);
export const HUMAN_PROFILES=freeze({
 'Verrin-59-v004':freeze({species:'human',rigBones:59,skinPrimitives:30,assetSha256:'f6dc7161678d048c33fdd15919123e47e29e270225f991c027e66bd57ec63d1b',drive:'route-controlled',walkMps:2.1,runMps:4.2,backpedalMps:2.1,stairMps:.8,turn:true,walk:true,run:true,backpedal:true,stairs:true,jump:true,hitReaction:false,ladder:false,freeSteering:false,bindings:freeze({idle:'Idle',walk:'WalkForward',run:'Run',back:'Backpedal',turn:'Turn',air:'HopAir',land:'LandContact',stairs:'original terrain IK'}),verifiedScope:'M14 exact upper and lower route; jump only safe upper walkway; separate recoil NOT attached'}),
 'Basin-59-native-v001':freeze({species:'human',rigBones:59,skinPrimitives:45,assetSha256:'3c48be73537958eebd46647ab43a8e3b45b6599e97f368242ce7d9bb2e518efc',drive:'guided-corridor',walkMps:null,runMps:null,backpedalMps:null,stairMps:null,turn:false,walk:true,run:false,backpedal:false,stairs:false,jump:false,hitReaction:false,ladder:false,freeSteering:false,bindings:freeze({idle:'native Idle upper body',walk:'native Walk upper body + independent measured flat-route stance/swing IK'}),verifiedScope:'exact M02 flat corridor and validated passive guide heading; original skin-specific foot contact, no native stairs/turn/run/jump or gameplay spawn'}),
 'Sky-59-native-v001':freeze({species:'human',rigBones:59,skinPrimitives:36,assetSha256:'e35f65ea6bf7cd9bbabbfe590139571a2499f4a5330db94857c719e4c807b861',drive:'guided-corridor',walkMps:null,runMps:null,backpedalMps:null,stairMps:null,turn:false,walk:true,run:false,backpedal:false,stairs:false,jump:false,hitReaction:false,ladder:false,freeSteering:false,bindings:freeze({idle:'native Idle upper body',walk:'native Walk upper body + independent measured flat-route stance/swing IK'}),verifiedScope:'exact M02 flat corridor and validated passive guide heading; original skin-specific foot contact, no native stairs/turn/run/jump or gameplay spawn'}),
 'Order-59-native-v001':freeze({species:'human',rigBones:59,skinPrimitives:24,assetSha256:'011ef4d69063128c018d426f6450d58b152ec0285537a0c6bd6b2270beed6d1c',drive:'guided-corridor',walkMps:null,runMps:null,backpedalMps:null,stairMps:null,turn:false,walk:true,run:false,backpedal:false,stairs:false,jump:false,hitReaction:false,ladder:false,freeSteering:false,bindings:freeze({idle:'native Idle upper body',walk:'native Walk upper body + independent measured flat-route stance/swing IK'}),verifiedScope:'exact M02 flat corridor and validated passive guide heading; original skin-specific foot contact, no native stairs/turn/run/jump or gameplay spawn'}),
 'Taro-23-v001':freeze({species:'human',rigBones:23,skinPrimitives:16,assetSha256:'565415b550b10536f3c00c0b2339c7b403d5caba97007de5bdc50a544e22bad1',drive:'guided-corridor',walkMps:null,runMps:null,backpedalMps:null,stairMps:null,turn:false,walk:true,run:false,backpedal:false,stairs:true,jump:false,hitReaction:false,ladder:false,freeSteering:false,bindings:freeze({idle:'Idle (source clip preserved, not switched mid-step)',walk:'original planned IK',stairs:'original actual-tread IK'}),verifiedScope:'M02 exact prevalidated corridor only, original procedural .72s foot placement, no generic speed override; reverse fresh plan'})
});
export function verifyHumanBinding(id,descriptor){
 const p=Object.hasOwn(HUMAN_PROFILES,id)?HUMAN_PROFILES[id]:null;if(!p||p.species!=='human'||descriptor?.species!=='human'||descriptor?.rigBones!==p.rigBones||descriptor?.skinPrimitives!==p.skinPrimitives||descriptor?.assetSha256!==p.assetSha256)throw Error('unsupported human rig/profile binding');return p;
}
const neutral=()=>({move:0,guide:false,run:false,quiet:false,jump:false});
export function normalizeHumanIntent(profile,raw={}){
 raw=raw&&typeof raw==='object'?raw:{};const rejected=[];for(const [key,cap] of [['run','run'],['jump','jump'],['hitReaction','hitReaction'],['ladder','ladder'],['turn','turn']])if(raw[key]&&!profile[cap])rejected.push(key);
 if(raw.action||raw.interact||raw.reward||raw.choice)rejected.push('mission-authority');if(raw.strafe||raw.yaw!=null)rejected.push('free-steering');if(raw.turn&&profile.turn)rejected.push('manual-turn-is-route-driven');
 let move=finite(raw.move)?clamp(raw.move,-1,1):0,guide=raw.guide===true;
 if(profile.drive==='guided-corridor'){if(Math.abs(move)>.05)rejected.push('player-move');move=0;}
 else if(guide){rejected.push('guide');guide=false;}
 if(move<-.05&&!profile.backpedal){move=0;rejected.push('backpedal');}
 const run=!!raw.run&&profile.run&&move>.05;
 return {intent:{move,guide,run,quiet:!!raw.quiet&&profile.drive==='route-controlled',jump:!!raw.jump&&profile.jump&&move>.05},rejected};
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function readHumanMotion(profile,previous,current,sec){
 if(!current||!current.position?.every(finite)||current.position.length!==3||!finite(current.heading)||typeof current.grounded!=='boolean')throw Error('invalid native motion state');
 if(!current.grounded&&!profile.jump)throw Error('unsupported airborne state');
 if(current.grounded&&!current.contact?.node)throw Error('no verified grounded contact');
 if(current.stair&&!profile.stairs)throw Error('unsupported stair state');
 let displacement=sec>0&&previous?current.position.map((x,i)=>(x-previous.position[i])/sec):[0,0,0];
 const supportDeltaY=previous?current.position[1]-previous.position[1]:0;
 if(current.grounded&&previous?.grounded)displacement[1]=0; // floor elevation step is not ballistic velocity.
 const nativeDiscontinuity=sec>0&&Math.hypot(displacement[0],displacement[2])>(profile.runMps??2)+.7;
 if(nativeDiscontinuity)displacement=[0,0,0]; // native checkpoint/route relocation is not a sprint.
 return {...current,heading:wrap(current.heading),forward:[Math.sin(current.heading),0,Math.cos(current.heading)],velocity:displacement,horizontalSpeed:Math.hypot(displacement[0],displacement[2]),supportDeltaY,nativeDiscontinuity,turnRate:sec>0&&previous&&!nativeDiscontinuity?wrap(current.heading-previous.heading)/sec:0};
}
const isNeutral=i=>Math.abs(i.move)<.05&&!i.guide&&!i.jump;
export class HumanMotionController{
 constructor(profileId,descriptor,driver){
  this.profile=verifyHumanBinding(profileId,descriptor);this.profileId=profileId;
  for(const method of ['read','advance','pause','recover','dispose'])if(typeof driver?.[method]!=='function')throw Error('incomplete human motion native driver');
  this.driver=driver;this.acc=0;this.paused=false;this.disposed=false;this.neutralRequired=true;this.fault=null;this.steps=0;this.last=readHumanMotion(this.profile,null,driver.read(),0);this.rejected=[];
 }
 snapshot(){return {profile:this.profileId,drive:this.profile.drive,capabilities:{walk:this.profile.walk,run:this.profile.run,backpedal:this.profile.backpedal,turn:this.profile.turn,stairs:this.profile.stairs,jump:this.profile.jump,hitReaction:this.profile.hitReaction,ladder:false,freeSteering:false},steps:this.steps,paused:this.paused,neutralRequired:this.neutralRequired,fault:this.fault,...this.last,rejected:[...this.rejected]};}
 tick(dt,raw={}){
  if(this.disposed||this.paused||this.fault)return this.snapshot();
  raw=raw&&typeof raw==='object'?raw:{};const p=normalizeHumanIntent(this.profile,raw);let intent=p.intent;this.rejected=p.rejected;
  // A physical release must actually happen, even from a capability-rejected held jump.
  if(this.neutralRequired){if(isNeutral(intent)&&!raw.jump&&!raw.guide&&!raw.action&&!raw.interact)this.neutralRequired=false;else intent=neutral();}
  if(!finite(dt)||dt<0){this.acc=0;return this.snapshot();}
  this.acc+=Math.min(.1,dt);const n=Math.floor((this.acc+1e-9)/step);
  if(!n)return this.snapshot();const sec=n*step;this.acc=Math.max(0,this.acc-sec);
  try{
   // Single quantized batch preserves each native adapter's own fixed subdivisions and its
   // host-frame camera contract, without duplicated collision resolution or per-rig retarget.
   this.driver.advance(sec,intent);const next=readHumanMotion(this.profile,this.last,this.driver.read(),sec);
   this.steps+=n;this.last=next;return this.snapshot();
  }catch(e){this.acc=0;this.fault=String(e?.message||'native-motion-failed');try{this.driver.pause(true)}catch{}return this.snapshot();}
 }
 pause(v){if(this.disposed)return;this.paused=!!v;this.acc=0;this.neutralRequired=true;this.driver.pause(this.paused);this.last={...this.last,velocity:[0,0,0],horizontalSpeed:0,turnRate:0};}
 recover(){
  if(this.disposed||this.paused)return false;this.acc=0;this.neutralRequired=true;
  try{if(!this.driver.recover())return false;this.last=readHumanMotion(this.profile,null,this.driver.read(),0);this.fault=null;return true;}catch{return false}
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.acc=0;this.neutralRequired=true;this.driver.dispose();}
}
