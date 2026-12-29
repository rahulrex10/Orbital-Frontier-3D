// Optional VISUAL-ONLY local controller for exact Jora v004 expression trial, not source dialog authority.
// Do not import this into the game unless the existing selector explicitly verifies the new asset hash.
export const EXPRESSION_ASSET=Object.freeze({file:'Jora_v004_Expression_Trial.glb',sha256:'1d6640094756dfe8bb61400b014363d4ac63b8b35f87e0e1f357ae892cf41128',bytes:720976,bones:22,primitives:20,triangles:19426,morphNames:Object.freeze(['Blink','GazeLeft','GazeRight'])});
const step=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const blinkStarts=[1.35,5.21,9.84,14.1];const blinkDurations=[.255,.22,.28,.24];const cycle=18.7;
const gazeWindows=[[2.10,3.75,'GazeLeft'],[7.05,8.35,'GazeRight'],[11.3,12.7,'GazeLeft'],[15.1,16.6,'GazeRight']];
export function quietExpression(t){
 if(!Number.isFinite(t)||t<0)return {Blink:0,GazeLeft:0,GazeRight:0};t=t%cycle;
 let blink=0;for(let i=0;i<blinkStarts.length;i++){let d=t-blinkStarts[i],duration=blinkDurations[i];if(d>=0&&d<duration){
  const close=.085,hold=.027;blink=d<close?step(d/close):d<close+hold?1:1-step((d-close-hold)/(duration-close-hold));break}}
 let left=0,right=0;for(let [a,b,key]of gazeWindows)if(t>a&&t<b){let k=.74*Math.min(step((t-a)/.24),step((b-t)/.30));if(key==='GazeLeft')left=k;else right=k;break}
 // Avoid combined morph overlap at lid closure.
 let open=1-step(blink/.28);return{Blink:blink,GazeLeft:left*open,GazeRight:right*open};
}
export function bindQuietExpression(root,verifiedSha,{lineIndex=0}={}){
 if(verifiedSha!==EXPRESSION_ASSET.sha256||!root?.traverse)return null;
 const meshes=[],bones=new Set();let tris=0,valid=true;
 root.traverse(o=>{if(o.isBone)bones.add(o.name);if(o.isMesh){if(!o.isSkinnedMesh||o.skeleton?.bones.length!==22||!o.morphTargetInfluences||EXPRESSION_ASSET.morphNames.some(k=>!Number.isInteger(o.morphTargetDictionary?.[k])))valid=false;meshes.push(o);tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 if(!valid||meshes.length!==20||bones.size!==22||tris!==19426)return null;
 // These offsets begin with neutral lids/gaze, and vary the first quiet blink across cutscene camera cuts.
 const phases=[0,3.82,6.31,8.81,13.12,16.82];const phase=Number.isInteger(lineIndex)&&lineIndex>=0?phases[lineIndex%phases.length]:0;
 let elapsed=0,dead=false,paused=false;
 function set(w){for(let m of meshes)for(let n of EXPRESSION_ASSET.morphNames)m.morphTargetInfluences[m.morphTargetDictionary[n]]=w[n];}
 function reset(){set(quietExpression(0));}
 reset();
 return Object.freeze({
  get time(){return elapsed},update(dt,{active=true}={}){if(dead)return false;if(!active){reset();elapsed=0;return false;}if(paused||!Number.isFinite(dt)||dt<0||dt>.25)return false;elapsed+=dt;set(quietExpression(elapsed+phase));return true;},
  pause(v){if(dead)return;paused=!!v;if(paused)reset();},
  close(){if(dead)return;reset();dead=true;},
 });
}
