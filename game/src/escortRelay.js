// Optional authored convoy relay: reuse the exact native healing ring (no extra
// currency, hull, inventory, phase receipts or steering/weapon physics changes).
const LABELS=new Map([[2,'ATLAS CONVOY RUN'],[9,'EVACUATION CORRIDOR']]);
const clamp=v=>Math.max(-1,Math.min(1,v));
export function eligibleEscortRelay(search,mi,pi,phase,free,finished){
  return !free&&!finished&&pi===0&&phase?.type==='crossing'&&phase.mode==='escort'&&
    LABELS.has(mi)&&LABELS.get(mi)===phase.label&&new URLSearchParams(search).get('escortRelay')==='1';
}
export function createEscortRelay(sim,enabled){
  if(enabled!==true||sim.mode!=='escort'||!LABELS.has(sim.route)||LABELS.get(sim.route)!==sim.label)return null;
  const gate=sim.gates[2];
  if(!gate||gate.s!==226||gate.kind!=='ring'||Math.hypot(gate.x,gate.y)<8)return null;
  return new EscortRelay(gate);
}
class EscortRelay{
  constructor(gate){this.gate=gate;this.status='approach';this.assist=false;}
  toggleAssist(){if(this.status==='approach')this.assist=!this.assist;return this.assist;}
  controls(sim,x,y){
    // Explicit opt-in; player's own stick always overrides guidance.
    if(Math.hypot(x,y)>.15)this.assist=false;
    if(this.status!=='approach'||!this.assist||this.gate.s-sim.s>85)return [x,y];
    return [clamp((this.gate.x-sim.x)*.42-sim.vx*.075),clamp((this.gate.y-sim.y)*.48-sim.vy*.085)];
  }
  observe(sim){
    if(this.status!=='approach'||sim.s<this.gate.s)return;
    this.assist=false;
    this.status=this.gate.taken?'secured':'missed';
  }
  guide(sim){
    const d=Math.max(0,Math.ceil(this.gate.s-sim.s));
    return this.status==='secured'?'CONVOY RELAY LINKED':this.status==='missed'?'RELAY MISSED · RETRY':
      d+' M · CONVOY RELAY  '+(d<=85?(Math.abs(this.gate.x-sim.x)>2?(this.gate.x>sim.x?'▶':'◀'):'')+(Math.abs(this.gate.y-sim.y)>2?(this.gate.y>sim.y?'▲':'▼'):''):'');
  }
}
