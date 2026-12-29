// Authorable original native fallback; no Effekseer runtime, no renderer ownership, no game state.
const step=1/120,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const safe=f=>{try{f()}catch{}};
const seed=id=>Array.from(String(id)).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
export class CrystalResonance {
 constructor({THREE,scene,design,enabled=false,reducedMotion=false}){
  if(!THREE||!scene||design?.id!=='VFX.M07.CRYSTAL_RESONANCE@v001')throw Error('bad host or design');
  this.T=THREE;this.scene=scene;this.d=structuredClone(design);
  const d=this.d;
  if(!Number.isFinite(d.durationSec)||d.durationSec<=0||d.durationSec>3||d.reducedDurationSec<=0||d.reducedDurationSec>3||!Number.isInteger(d.maxConcurrent)||d.maxConcurrent<1||d.maxConcurrent>3||!Number.isInteger(d.dust.count)||d.dust.count<0||d.dust.count>64||d.rings.length!==2||d.maxOpacity<0||d.maxOpacity>0.8)throw Error('invalid effect budget');
  this.enabled=enabled===true;this.reducedMotion=!!reducedMotion;this.active=new Map();this.recent=new Set();this.paused=false;this.disposed=false;this.lag=0;
  this.root=new THREE.Group();this.root.name='VFX_Crystal_Resonance_Optional';if(this.enabled)scene.add(this.root);
 }
 emit(id,position){
  if(!this.enabled||this.disposed||this.paused||typeof id!=='string'||!id.length||id.length>128||this.recent.has(id)||this.active.size>=this.d.maxConcurrent||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return false;
  const T=this.T,d=this.d,group=new T.Group(),resources=new Set(),rings=[];
  group.position.fromArray(position);group.name='resonance_'+id;
  const makeRing=(r)=>{const g=new T.RingGeometry(r.radius-r.width,r.radius+r.width,48,1,r.offset,r.arc),m=new T.MeshBasicMaterial({color:d.palette[r.color],side:T.DoubleSide,transparent:true,depthTest:true,depthWrite:false,blending:T.NormalBlending,opacity:0,toneMapped:true});resources.add(g);resources.add(m);const o=new T.Mesh(g,m);o.rotation.x=-Math.PI/2;o.position.y=.035;group.add(o);rings.push(o);};
  d.rings.forEach(makeRing);let state=seed(id),rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
  const pos=new Float32Array(d.dust.count*3),particles=Array.from({length:d.dust.count},()=>({angle:rand()*Math.PI*2,r:rand(),h:rand(),delay:rand()*.2}));
  const g=new T.BufferGeometry(),atr=new T.BufferAttribute(pos,3);g.setAttribute('position',atr);const m=new T.PointsMaterial({color:d.palette.dust,size:d.dust.pointSize,transparent:true,opacity:0,depthTest:true,depthWrite:false,blending:T.NormalBlending,sizeAttenuation:true});resources.add(g);resources.add(m);
  const dust=new T.Points(g,m);dust.frustumCulled=false;group.add(dust);
  const e={id,group,resources,rings,dust,particles,ticks:0,duration:this.reducedMotion?d.reducedDurationSec:d.durationSec};
  this.root.add(group);this.active.set(id,e);this.recent.add(id);while(this.recent.size>128)this.recent.delete(this.recent.values().next().value);this.pose(e);return true;
 }
 pose(e){
  const d=this.d,t=clamp(e.ticks*step/e.duration,0,1),rm=this.reducedMotion;
  const fade=t<.15?(rm?1:t/.15):t>.70?(1-t)/.30:1;
  for(let i=0;i<e.rings.length;i++){const r=e.rings[i];r.visible=!rm||i===0;r.scale.setScalar(rm?1:.985+.025*t+i*.008);r.material.opacity=clamp(fade*d.maxOpacity*(i?.52:1),0,d.maxOpacity);}
  e.dust.visible=!rm;e.dust.material.opacity=rm?0:clamp(fade*.25,0,.25);
  const a=e.dust.geometry.attributes.position;
  for(let i=0;i<e.particles.length;i++){const p=e.particles[i],q=clamp((t-p.delay)/(1-p.delay),0,1),r=d.dust.radiusFrom+(d.dust.radiusTo-d.dust.radiusFrom)*q*(.55+.45*p.r);a.setXYZ(i,Math.cos(p.angle)*r,d.dust.heightFrom+(d.dust.heightTo-d.dust.heightFrom)*q*(.45+.55*p.h),Math.sin(p.angle)*r);}
  a.needsUpdate=true;
 }
 tick(dt){if(this.disposed||!this.enabled||this.paused||!Number.isFinite(dt)||dt<=0)return;this.lag+=Math.min(dt,.10);const n=Math.floor((this.lag+1e-10)/step);this.lag=Math.max(0,this.lag-n*step);for(const e of [...this.active.values()]){e.ticks+=n;if(e.ticks*step>=e.duration-1e-10)this.remove(e.id);else this.pose(e);}}
 setPaused(v){this.paused=!!v;this.lag=0;}
 setReducedMotion(v){this.reducedMotion=!!v;for(const e of this.active.values()){if(this.reducedMotion)e.duration=Math.min(e.duration,Math.max(e.ticks*step+.15,this.d.reducedDurationSec));this.pose(e);}}
 remove(id){const e=this.active.get(id);if(!e)return false;this.active.delete(id);safe(()=>e.group.removeFromParent());for(const r of e.resources)safe(()=>r.dispose?.());return true;}
 clear(){for(const id of [...this.active.keys()])this.remove(id);this.lag=0;this.recent.clear();}
 dispose(){if(this.disposed)return;this.disposed=true;this.clear();safe(()=>this.root.removeFromParent());}
 snapshot(){return{active:this.active.size,paused:this.paused,reducedMotion:this.reducedMotion,effects:[...this.active.values()].map(e=>({id:e.id,ticks:e.ticks,position:e.group.position.toArray(),ringScale:e.rings.map(r=>r.scale.x),ringOpacity:e.rings.map(r=>r.material.opacity),dustVisible:e.dust.visible,particles:e.dust.geometry.attributes.position.count,particleData:Array.from(e.dust.geometry.attributes.position.array)}))};}
}
