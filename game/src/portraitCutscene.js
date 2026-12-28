// Portrait-only camera composition, no gameplay input or camera physics.
const rad=Math.PI/180, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let lastFitKey='',lastFitDistance=0;
export function portraitCutsceneShot({aspect,two,focusX,focusZ,baseY,heroX,guestX,guestScale=1,side,tight,t=0}){
 if(!(aspect>0&&aspect<1))return null;
 const fov=tight?50:58, tan=Math.tan(fov*rad/2),cx=two?(heroX+guestX)/2:focusX;
 // Conservative authored body envelopes; lower part of screen reserved for subtitles.
 const points=[];for(const x of two?[heroX,guestX]:[focusX])for(const dx of [-.65,.65])for(const y of [two?0:.34,Math.max(2.18,2.18*guestScale)])for(const dz of [-.44,.44])points.push([x+dx,baseY+y,focusZ+dz]);
 const yaw=two?0:side*.44,dx=Math.sin(yaw),dz=Math.cos(yaw),pitch=.045,dy=Math.sin(pitch),h=Math.cos(pitch),fx=dx*h,fz=dz*h;
 const right=[dz,0,-dx],up=[-dx*dy,h,-dz*dy],mid=baseY+(two?1.10:1.25);
 const safe={x:.84,bottom:-.53,top:.89};
 function at(d){
  const aimY=mid-.15*d*tan,position=[cx+fx*d,aimY+dy*d,focusZ+fz*d],target=[cx,aimY,focusZ];
  const ndc=points.map(p=>{const q=p.map((v,i)=>v-position[i]);const depth=-(q[0]*fx+q[1]*dy+q[2]*fz);return [(q[0]*right[0]+q[2]*right[2])/(depth*tan*aspect),(q[0]*up[0]+q[1]*up[1]+q[2]*up[2])/(depth*tan)];});
  return {position,target,ndc,fit:ndc.every(([x,y])=>Math.abs(x)<=safe.x&&y>=safe.bottom&&y<=safe.top)};
 }
 const fitKey=[aspect,two,focusX,focusZ,baseY,heroX,guestX,guestScale,side,tight].join('|');
 let hi=lastFitDistance;
 if(fitKey!==lastFitKey){let lo=two?3:2.65;hi=12;for(let i=0;i<14;i++){const m=(lo+hi)/2;if(at(m).fit)hi=m;else lo=m;}lastFitKey=fitKey;lastFitDistance=hi;}
 // Keep source gentle dolly timing only as a bounded pull-back; never move closer than fit.
 const d=Math.min(12,hi+.08*(1-clamp(t/3.2,0,1)));
 return {...at(d),fov,distance:d,safe};
}
// Preserve explicit retro mode and native landscape/gameplay; no unbounded DPR boost.
export function portraitCutsceneRatio({base,scale,width,height,ps2=false,active=false}){
 if(ps2)return .55;const existing=base*scale;
 if(!active||!(width>0&&height>width))return existing;
 const pixelBudget=1_050_000,cap=Math.sqrt(pixelBudget/(width*height));
 return Math.max(existing,Math.min(base,1.12,cap));
}
