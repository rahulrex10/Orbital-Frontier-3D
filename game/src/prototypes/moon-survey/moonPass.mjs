/** Optional noncombat M09 survey flyby, using exact stock fictional Crossing gravity and collision.
 * Source M09 transit receipt and progression remain owned by stock; this is a prelude only. */
import {Crossing} from '../../crossing.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function eligible(search,{mission,phase,label,sourceCompleted}={}){
 return new URLSearchParams(search).get('m09SurveyFlyby')==='1'&&mission===8&&phase===1&&label==='MOON SLINGSHOT'&&Array.isArray(sourceCompleted)&&sourceCompleted.length===1&&sourceCompleted[0]==='M09/P0/wave:observatory approach';
}
export class MoonPass{
 constructor(){this.choice=null;this.paused=false;this.reset()}
 reset(){this.sim=null;this.choice=null;this.paused=false;this.status='choose';this.cue=null;this.clock=0;this.lag=0;this.best=Infinity;this.contacts=0;this.scans=0;this.handoffIssued=false;}
 choose(choice){
  if(this.status!=='choose'||!['inner','outer'].includes(choice))return false;
  this.choice=choice;const s=this.sim=new Crossing(8,{mode:'race',biome:2,label:'SURVEY FLYBY'});
  // Use only the stock lateral/gravity/boost/collision course, no opponents, no firing.
  s.raiders=[];s.mines=[];s.rivals=[];s.gates=[];s.courseLen=335;s.baseSpeed=28;s.maxBoostSpeed=48;s.speed=28;s.boundX=23;s.boundY=12;
  s.wells=[{x:-13,y:0,s:115,r:5.9,slingshotR:18.5,strength:4100,cooled:0,bendRad:0},{x:-14,y:1,s:232,r:5.9,slingshotR:18.5,strength:4100,cooled:0,bendRad:0}];
  const lane=choice==='inner'?0:13;
  s.gates=[{x:lane,y:0,s:48,kind:'ring'},{x:lane,y:0,s:167,kind:'ring'},{x:lane,y:0,s:289,kind:'ring'}];
  this.status='fly';return true;
 }
 tick(dt,{x=0,y=0,boost=false}={}){
  if(this.paused||this.status!=='fly'||!Number.isFinite(dt)||dt<=0)return;
  const s=this.sim;this.lag+=Math.min(dt,.1);while(this.lag+1e-10>=s.step&&this.status==='fly'){
   this.lag=Math.max(0,this.lag-s.step);this.clock+=s.step;
   // Raw bounded player controls; no automatic steering or combat input.
   s.advance(s.step,clamp(Number.isFinite(x)?x:0,-1,1),clamp(Number.isFinite(y)?y:0,-1,1),false,!!boost,false);
   this.best=Math.min(this.best,...s.wells.map(w=>Math.hypot(s.x-w.x,s.y-w.y,s.s-w.s)-w.r));
   this.contacts=s.wells.filter(w=>w.struck).length;this.scans=s.gates.filter(g=>g.taken).length;
   if(this.contacts||s.hull<=0){this.status='retry';this.cue='Moon contact — retry or continue standard route';}
   else if(s.done){this.status=this.scans===3?'arrival':'retry';this.cue=this.scans===3?'Survey route charted — observatory ahead':'Missed chart waypoint — retry or continue standard route';}
   else if(this.clock>=45){this.status='retry';this.cue='Survey timeout';}
  }
 }
 setPaused(v){this.paused=!!v;this.lag=0;}
 skip(){if(this.status!=='handoff')this.status='skip';}
 handoff(){if(this.handoffIssued||!['arrival','skip'].includes(this.status))return null;this.handoffIssued=true;this.status='handoff';return Object.freeze({source:'M09/P1/crossing:MOON SLINGSHOT',continueStock:true,currencyDelta:0,sourceComplete:false});}
 snapshot(){const s=this.sim;return {status:this.status,choice:this.choice,scans:this.scans,contacts:this.contacts,clearance:Number.isFinite(this.best)?this.best:null,clock:this.clock,s:s?.s??0,x:s?.x??0,y:s?.y??0,speed:s?.speed??0,chain:s?.slingshotChain??0,hull:s?.hull??100};}
}
