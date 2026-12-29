// Original startup failure presentation only: no gameplay, save, graphics bypass or alternate renderer.
const COPY=Object.freeze({
 graphics:Object.freeze({title:'3D graphics unavailable',message:'This browser could not create the WebGL graphics context. WebGL may be disabled, unsupported, or unavailable on this device.',next:'Try a browser or device with WebGL enabled, then retry.'}),
 assets:Object.freeze({title:'Game files could not load',message:'A required game asset failed to download or decode. Your connection or the game files may be unavailable.',next:'Check your connection, then retry the same game link.'}),
 startup:Object.freeze({title:'Game could not start',message:'The game could not finish loading its startup files or initializing the scene.',next:'Retry, or open this game link in another compatible browser.'})
});
export function startupStageError(stage,cause){
 const error=new Error('Game startup failed: '+stage);
 error.startupStage=Object.prototype.hasOwnProperty.call(COPY,stage)?stage:'startup';
 error.cause=cause;return error;
}
export function createGraphicsRenderer(create){
 try{return create();}catch(e){throw startupStageError('graphics',e);}
}
export async function loadRequiredAssets(load){
 try{return await load();}catch(e){throw startupStageError('assets',e);}
}
export function showStartupFailure(error,{document:doc=globalThis.document,reload=()=>globalThis.location.reload(),log=console.error}={}){
 const stage=Object.prototype.hasOwnProperty.call(COPY,error?.startupStage)?error.startupStage:'startup';
 const c=COPY[stage],get=id=>doc?.getElementById(id);
 // Keep the technical cause in the console, not on the public-facing card.
 try{log('Shattered Orbit startup:',error?.cause??error);}catch{}
 const loading=get('loading'),panel=get('startupError'),title=get('startupErrorTitle'),message=get('startupErrorMessage'),next=get('startupErrorNext'),retry=get('btnStartupRetry');
 if(!loading||!panel||!title||!message||!next||!retry)return false;
 if(panel.dataset.startupFailure)return false;
 panel.dataset.startupFailure=stage;
 get('loadProgress')?.classList.add('hidden');loading.classList.remove('hidden');loading.setAttribute('aria-busy','false');
 title.textContent=c.title;message.textContent=c.message;next.textContent=c.next;
 // Required assets can fail after stock Input listeners were installed. Keep native
 // Tab / Space / Enter and retry pointer events inside the error panel; do not prevent defaults.
 for(const type of ['keydown','keyup','pointerdown'])panel.addEventListener?.(type,event=>event.stopPropagation());
 retry.onclick=()=>reload();
 panel.classList.remove('hidden');
 try{title.focus({preventScroll:true});}catch{}
 return true;
}
export async function runStartup({loadModule,...presentation}={}){
 try{await loadModule();return true;}catch(error){showStartupFailure(error,presentation);return false;}
}
