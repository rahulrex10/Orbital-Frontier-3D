/** Explicit local chart prelude owner. No source choice, phase completion, reward or persistence. */
export {m04PreludeGate as m04Gate} from './m04Prelude.js';
export class M04SourceHandoff{
 constructor(token,phase){this.token=token;this.phase=phase;this.handed=false;}
 claim(token,reason){if(this.handed||token!==this.token)return null;this.handed=true;return{phase:this.phase,currencyDelta:0,completeSourcePhase:false,reason};}
}
