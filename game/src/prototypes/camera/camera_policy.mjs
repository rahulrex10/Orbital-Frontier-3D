/** Isolated proposed cue-policy state machine, NOT integrated into current game. No gameplay state writes. */
export class ShotPolicy {
  constructor({ reducedMotion=false }={}) { this.reducedMotion=reducedMotion;this.completed=new Set();this.active=null;this.mission=null; }
  beginMission(mission) { this.mission=mission;this.active=null;this.completed.clear(); }
  trigger(shot,{safe=false,ready=false,threat=false}={}) {
    if (!shot || shot.mission!==this.mission || this.completed.has(shot.id) || this.active?.shot.id===shot.id) return 'ignored';
    if (this.active) return 'busy';
    if (!ready || threat || (shot.mode==='CUTSCENE' && !safe)) return 'deferred';
    if (this.reducedMotion) {this.completed.add(shot.id);return 'accessible_summary';}
    this.active={shot,elapsed:0};return 'started';
  }
  finish(reason) {if(!this.active)return 'ignored';this.completed.add(this.active.shot.id);this.active=null;return reason;}
  tick(dt,{paused=false,loading=false,threat=false,manualLook=false,obstructed=false}={}) {
    if(!this.active)return this.output('normal');
    if(paused||loading)return this.output('suspended');
    if(threat)return this.output(this.finish('threat_abort'));
    if(obstructed || (manualLook && this.active.shot.mode==='INTERACTIVE')) return this.output(this.finish('camera_fallback'));
    if(!Number.isFinite(dt)||dt<0)throw Error('invalid dt');
    this.active.elapsed+=dt;
    if(this.active.elapsed+1e-9>=this.active.shot.duration_s) return this.output(this.finish('complete'));
    return this.output('active');
  }
  output(status) {return {status,inputLocked:!!this.active&&this.active.shot.mode==='CUTSCENE'&&status==='active',shotId:this.active?.shot.id??null,elapsed:this.active?.elapsed??0,cameraMode:status==='active'?'authored':'normal',gameplayStateWrites:0};}
  skip() {return this.output(this.finish('skipped'));}
  retry() {this.active=null;return this.output('retry_normal');} // completed cues stay one-shot within mission; incomplete cue may replay
}
