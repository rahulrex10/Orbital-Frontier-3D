// Shared human capability and physical attribute observer. Native source controller remains sole input/physics/animation owner.
import {HUMAN_PROFILES,verifyHumanBinding,normalizeHumanIntent,readHumanMotion} from './human-motion.mjs';
import {verrinDriver} from './rig-drivers.mjs';
export class NativeHumanObserver{
 constructor(profileId,descriptor,read){
  this.profile=verifyHumanBinding(profileId,descriptor);this.profileId=profileId;
  if(typeof read!=='function')throw Error('native human read missing');
  this.read=read;this.active=true;this.fault=null;this.last=readHumanMotion(this.profile,null,read(),0);this.nativeSamples=0;
 }
 sample(dt,raw){
  if(!this.active)return this.snapshot();
  try{const sec=Number.isFinite(dt)?Math.min(.1,Math.max(0,dt)):0;this.last=readHumanMotion(this.profile,this.last,this.read(),sec);this.intent=normalizeHumanIntent(this.profile,raw);if(sec>0)this.nativeSamples++;}
  catch(e){this.active=false;this.fault=String(e?.message??e);}
  return this.snapshot();
 }
 reset(){if(!this.active)return;try{this.last=readHumanMotion(this.profile,null,this.read(),0);this.intent=null;}catch(e){this.active=false;this.fault=String(e?.message??e);}}
 close(){this.active=false;this.read=null;}
 snapshot(){return{profile:this.profileId,species:'human',drive:this.profile.drive,capabilities:{walk:this.profile.walk,run:this.profile.run,backpedal:this.profile.backpedal,turn:this.profile.turn,stairs:this.profile.stairs,jump:this.profile.jump,hitReaction:this.profile.hitReaction,ladder:this.profile.ladder},active:this.active,fault:this.fault,nativeSamples:this.nativeSamples,motion:this.last,intent:this.intent??null,authority:'native-adapter-only'};}
}
export function attachVerrinHumanObserver(engine){
 const sha=engine?.bundle?.actorSha256,profileId=Object.keys(HUMAN_PROFILES).find(id=>id.startsWith('Verrin-')&&HUMAN_PROFILES[id].assetSha256===sha);
 if(!engine?.active||!engine.movementEnabled||!profileId)return null;
 try{const {descriptor,driver}=verrinDriver(engine,sha);return new NativeHumanObserver(profileId,descriptor,driver.read);}catch{return null;}
}
