import * as T from 'three';
import {DROP_HEIGHT} from './strikePlan.js';
import {FIRE,FADE,RADIUS} from './triEye.js';
import {cover} from './combat.js';
const V=(...v)=>new T.Vector3(...v),tau=2*Math.PI;
const {clamp,smoothstep}=T.MathUtils;
const cyan=0x58ecff,ice=0xeaffff,fire=0xff8326,pink=0xff3696;
const group=p=>{const g=new T.Group();p.add(g);return g;};
function mesh(p,geo,color,lit=false){
  const m=new T.Mesh(geo,lit?new T.MeshStandardMaterial({color,metalness:.5,roughness:.32}):
    new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
  p.add(m);return m;
}
const orb=(p,r,c)=>mesh(p,new T.SphereGeometry(r,14,10),c);
const hoop=(p,r,w,c)=>mesh(p,new T.TorusGeometry(r,w,6,56),c);
const up=V(0,1,0);
function rod(p,r,c,lit=false){
  return mesh(p,new T.CylinderGeometry(r,r,1,8),c,lit);
}
function connect(m,a,b){
  const d=b.clone().sub(a);
  m.position.copy(a).lerp(b,.5);m.scale.y=d.length();m.quaternion.setFromUnitVectors(up,d.normalize());
}
function ribbon(p,c){
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(66*3),3),index=[];
  for(let i=0;i<64;i+=2)index.push(i,i+1,i+2,i+2,i+1,i+3);
  geo.setAttribute('position',pos);geo.setIndex(index);
  const m=mesh(p,geo,c);m.frustumCulled=false;m.material.blending=T.AdditiveBlending;
  m.trace=(start,sweep,low,high,r0,r1,width,vertical=false)=>{
    for(let i=0;i<=32;i++){
      const u=i/32,a=start+u*sweep,r=r0+(r1-r0)*u,w=width*Math.sin(Math.PI*u)**.65;
      const x=r*Math.sin(a),z=r*Math.cos(a),y=low+(high-low)*u;
      pos.setXYZ(i*2,x,y,z);
      pos.setXYZ(i*2+1,vertical?x:x*(1-w/r),vertical?y-w:y+.04,vertical?z:z*(1-w/r));
    }
    pos.needsUpdate=true;
  };
  return m;
}
function lattice(p,full){
  const geo=full?new T.SphereGeometry(1,36,24):new T.SphereGeometry(1,24,16,.79,1.56,.72,1.7);
  // The forward panel uses the entire UV range over only a quarter sphere.
  // Keep its cells legible at phone resolution and light its actual perimeter.
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    defines:{FRONT_WARD:full?0:1},
    uniforms:{tone:{value:new T.Color(cyan)},brightness:{value:0},grid:{value:new T.Vector2(full?22:7,full?12:8)}},
    vertexShader:'varying vec2 cell; varying vec2 panel; varying float edge; uniform vec2 grid; void main(){panel=uv;cell=uv*grid;vec4 p=modelViewMatrix*vec4(position,1.);edge=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
    fragmentShader:`varying vec2 cell; varying vec2 panel; varying float edge; uniform vec3 tone; uniform float brightness;
    void main(){vec2 s=vec2(1.,1.73205);vec2 a=mod(cell,s)-.5*s,b=mod(cell+.5*s,s)-.5*s;
      vec2 q=abs(dot(a,a)<dot(b,b)?a:b);float d=max(q.x,dot(q,vec2(.5,.866025)));
      float line=smoothstep(.405,.49,d);
      #if FRONT_WARD
        vec2 border=min(panel,1.-panel);
        float rim=1.-smoothstep(.012,.043,min(border.x,border.y));
        vec3 tint=mix(tone,vec3(.76,1.,1.),rim);
        gl_FragColor=vec4(tint*(1.+.7*line+brightness),min(.98,.13+.52*line+.85*rim+brightness*.35));
      #else
        gl_FragColor=vec4(tone*(.85+.7*line+brightness),min(.85,.05+.39*line+.43*pow(max(edge,0.),3.)+brightness*.35));
      #endif
      #include <colorspace_fragment>
    }`});
  const m=new T.Mesh(geo,material);p.add(m);return m;
}
function makeEye(root){
  const g=group(root);
  mesh(g,new T.SphereGeometry(.32,12,8),0x242138,true);
  const iris=orb(g,.19,fire);iris.position.z=.235;
  hoop(g,.245,.035,0xff8460).position.z=.22;
  const plates=[-1,1].map(k=>{
    const wing=mesh(g,new T.OctahedronGeometry(.38),0x87536b,true);
    wing.scale.set(.48,1.04,.44);return wing;
  });
  const beams=[rod(root,.112,pink),rod(root,.046,ice),rod(root,.23,0x883dcd)];
  beams[1].renderOrder=2;beams[2].material.blending=T.AdditiveBlending;
  g.scale.setScalar(1.26);
  return {g,iris,plates,beams};
}
// The plasma tips retract independently. Only the visual span changes. Keep
// attack distance, cover checks for damage and the simulation clock untouched.
const halfSpan=2.11,tipRadius=.125;
function extension(center,axis,sign,world,feetY){
  const end=center.clone().addScaledVector(axis,sign*halfSpan);
  const limit=Math.min(1,cover(center,end,world,null,false,tipRadius).t);
  // Raised steps and slopes can be walkable without any cover volume.
  if(limit>0&&world.groundHeight&&Math.min(center.y,end.y)<feetY+.6+tipRadius){
    const sample=center.clone();
    const steps=Math.ceil(limit*halfSpan/.14);
    for(let i=0;i<=steps;i++){
      sample.lerpVectors(center,end,limit*i/steps);
      if(sample.y<=world.groundHeight(sample.x,sample.z,feetY)+tipRadius)
        return halfSpan*limit*Math.max(0,i-1)/steps;
    }
  }
  return halfSpan*limit;
}

export function makeResonanceView(scene){
  const root=group(scene);root.name='Verrin • Resonance';root.visible=false;
  const dome=lattice(root,true),guard=lattice(root,false);
  const bronze=mesh(root,new T.OctahedronGeometry(.13),0xbf7841,true);
  const debris=Array.from({length:11},()=>{const o=bronze.clone();root.add(o);return o;});
  debris.push(bronze);
  const shaft=group(root),span=group(shaft);shaft.name='PlasmaPolearm';
  const core=rod(span,.035,0x405771,true);core.scale.y=2.85;
  for(const k of [-1,1]){
    const band=rod(span,.06,0xf4b878,true);band.scale.y=.2;band.position.y=k*1.19;
    const edge=mesh(span,new T.ConeGeometry(.122,.78,5),cyan);
    edge.position.y=k*1.72;edge.rotation.z=k<0?Math.PI:0;edge.scale.z=.38;
    const rail=rod(span,.014,ice);rail.scale.y=2.68;rail.position.x=k*.038;
  }
  const winds=Array.from({length:8},(_,i)=>ribbon(root,i%2?cyan:ice));
  const cut=ribbon(root,cyan),lip=ribbon(root,ice);
  const cleave=mesh(root,new T.TorusGeometry(1,.009,5,48,Math.PI),fire);
  cleave.name='CinderBoundary';
  const marks=Array.from({length:3},(_,i)=>{
    const g=group(root),ring=hoop(g,1,.018,fire);ring.rotation.x=Math.PI/2;
    ring.name='OrbitalBoundary'+i;
    const timer=hoop(g,1,.012,0xffedac);
    timer.rotation.x=Math.PI/2;
    const rock=group(g);
    const shell=mesh(rock,new T.IcosahedronGeometry(.46,1),0xae3215,true);
    shell.material.emissive.setHex(0xe34815);shell.material.emissiveIntensity=.38;
    const seams=mesh(rock,new T.IcosahedronGeometry(.475,1),0xffda78);
    seams.material.wireframe=true;
    const corona=orb(rock,.56,fire);corona.material.opacity=.22;
    corona.material.blending=T.AdditiveBlending;
    for(const k of [-1,1]){
      const belt=hoop(rock,.65,.014,0xffbc55);
      belt.rotation.set(k*.45,k*1.04,0);belt.scale.y=.8;
    }
    const column=rod(g,.18,fire),light=rod(g,.072,ice);
    return {g,ring,timer,rock,column,light};
  });
  const eyes=[makeEye(root),makeEye(root),makeEye(root)];
  const sight=group(root),edge=hoop(sight,RADIUS,.035,pink),timer=hoop(sight,1,.018,ice);
  sight.rotation.x=Math.PI/2;
  const eclipse=group(root),voidOrb=orb(eclipse,.64,0x130924);
  const halo=hoop(eclipse,.65,.055,pink),flare=orb(eclipse,.36,0xffd8fe);
  flare.scale.set(7,.18,.12);
  const tracers=Array.from({length:8},()=>rod(root,.031,fire));
  let last=null,impactYaw=0,age=0,rayAge=0,origin=V(),rays=[],fractures=[];
  const cracks=Array.from({length:14},()=>rod(root,.037,fire));
  function clear(){root.visible=false;last=null;rays=[];fractures=[];}
  function beat(event,t,yaw){
    last=event;impactYaw=yaw;age=0;origin.copy(event.point);rays=[];fractures=[];
    if(event.id==='solar'||event.id==='cleave'){
      for(let i=0;i<7;i++){
        const a=yaw+(event.id==='solar'?tau*i/7:(i-3)*.48);
        const endpoint=(r,b)=>origin.clone().add(V(Math.sin(b)*r,.09,Math.cos(b)*r));
        const joint=endpoint(1.6,a+.13);
        fractures.push([endpoint(.46,a),joint],[joint,endpoint(event.radius*.92,a-.09)]);
      }
    }
  }
  function draw(s,h,model,camera,world,dt,reduced){
    root.visible=true;age+=dt;rayAge+=dt;
    const p=s.pose,t=p?.t||0,id=p?.id,yaw=s.action?.yaw??h.yaw;
    const pivot=h.pos.clone().add(V(0,1.05+(p?.rise||0),0)),fwd=V(Math.sin(yaw),0,Math.cos(yaw));
    guard.visible=s.guarding&&!s.dome;
    dome.visible=s.dome;
    for(const m of [guard,dome])if(m.visible){
      m.position.copy(pivot);
      if(m===guard)m.position.addScaledVector(fwd,-.34);
      m.rotation.y=m===guard?yaw:reduced?0:s.time*.75;
      m.scale.setScalar(m===guard?1.29:1.32+.26*Math.min(s.held,1));
      m.material.uniforms.tone.value.set(s.ward<s.capacity*.35?fire:cyan);
      m.material.uniforms.brightness.value=s.flash*3.2;
    }
    debris.forEach((o,i)=>{
      o.visible=dome.visible||s.broken>0||id==='storm';
      if(!o.visible)return;
      const a=i*tau/12+(reduced?0:s.time*2),r=1.48+(s.broken?(.55-s.broken)*5:0);
      o.position.copy(pivot).add(V(Math.sin(a)*r,Math.sin(a*3)*.65,Math.cos(a)*r));
      o.rotation.set(a,a*2,i);o.scale.setScalar(s.broken?s.broken*2:.67);
    });
    shaft.visible=id==='staff';
    if(shaft.visible){
      const hands=model.avatarHands??model.bones;
      // Both stock weapons have their handle 67 mm below the wrist.
      const l=hands?.HandL?.localToWorld(V(0,-.067,0))??pivot;
      const r=hands?.HandR?.localToWorld(V(0,-.067,0))??pivot.clone().add(V(.4,0,0));
      const axis=r.clone().sub(l).normalize();
      shaft.position.copy(l).lerp(r,.5);
      shaft.quaternion.setFromUnitVectors(up,axis);
      if(p.throwT>0){
        const goal=pivot.clone().addScaledVector(fwd,11);
        const max=Math.max(0,Math.min(1,cover(pivot,goal,world).t)-.05);
        shaft.position.lerp(pivot.clone().lerp(goal,max),p.throwT);
        shaft.rotateZ(tau*2*smoothstep(t,1.54,2.35));
        axis.copy(up).applyQuaternion(shaft.quaternion);
      }
      const left=extension(shaft.position,axis,-1,world,h.pos.y);
      const right=extension(shaft.position,axis,1,world,h.pos.y);
      span.position.y=(right-left)*.5;
      span.scale.y=(left+right)/(2*halfSpan);
      span.visible=left+right>.01;
    }
    winds.forEach((m,i)=>{
      m.visible=id==='storm'&&t>.08&&t<3.88;if(!m.visible)return;
      m.position.copy(h.pos);
      const size=.3+smoothstep(t,.1,1.45)*.7,burst=smoothstep(t,3.05,3.78);
      const angle=i*tau/8+(reduced?0:t*6.5);
      m.trace(angle,5.7,.22+i*.1,(3.1+i*.44)*size*(1-burst)+.3,.72+burst*3,3.2*size+burst*5,.12+i*.055,true);
      m.material.color.set(t>=2.1&&i%3?fire:i%2?cyan:ice);
      m.material.opacity=(1-smoothstep(t,3.45,3.88))*(i%2?.58:.29);
    });
    for(const [i,m] of [cut,lip].entries()){
      m.visible=!!last&&age<.42;if(!m.visible)continue;
      const heavy=last.radius>=5,half=last.id==='cleave'||last.id==='staff'&&last.i<2;
      const extent=half?Math.PI:tau;
      const r=last.radius*(.56+.44*smoothstep(age,0,.4));
      m.position.copy(origin);m.rotation.y=impactYaw;
      m.material.color.set(i?ice:['solar','ash','cleave'].includes(last.id)?fire:cyan);
      m.material.opacity=1-smoothstep(age,.032,.42);
      m.trace(-extent/2,extent,.13,half?1.35:.16,r,r,i?.065:heavy?.82:.29);
    }
    cracks.forEach((m,i)=>{m.visible=age<.82&&!!fractures[i];if(m.visible){connect(m,...fractures[i]);m.material.opacity=1-age/.82;}});
    tracers.forEach((m,i)=>{m.visible=rayAge<.17&&!!rays[i];if(m.visible){connect(m,...rays[i]);m.material.opacity=1-rayAge/.17;}});
    // The semicircle faces the same forward half-plane as the contact test.
    cleave.visible=id==='cleave'&&s.action.next===0;
    if(cleave.visible){
      cleave.position.copy(h.pos);cleave.position.y+=.09;
      cleave.rotation.set(Math.PI/2,yaw,0,'YXZ');
      cleave.scale.setScalar(s.action.skill.beats[0][1]);
      cleave.material.opacity=.8;
    }
    marks.forEach(({g,ring,timer,rock,column,light},i)=>{
      const a=s.action,point=a?.marks[i];
      g.visible=!!point&&!a.intercepted?.[i];
      if(!g.visible)return;
      const [beat,radius]=a.skill.beats[i],until=beat-t;
      g.visible=until>-.47;
      if(!g.visible)return;
      g.position.copy(point);
      const solar=id==='solar',active=i===a.next;
      // A single target may receive several Ashfall hits. Draw one countdown
      // at that position and stagger the falling rocks instead of stacking.
      const shared=a.marks.some((m,j)=>j!==i&&j>=a.next&&m.distanceToSquared(point)<.01&&
        (i<a.next||j<i));
      ring.visible=!shared;
      ring.scale.setScalar(radius);
      ring.material.opacity=until<0?clamp(1+until/.47,0,1):active?.95:.46;
      ring.material.color.set(active?0xffb236:fire);
      timer.visible=active&&!reduced&&until>0;
      const interval=beat-(i?a.skill.beats[i-1][0]:0);
      timer.scale.setScalar(radius*clamp(until/interval,.02,1));
      rock.visible=until>0&&(solar||until<=.6);
      rock.position.y=solar?6:clamp(until*15,0,DROP_HEIGHT);
      if(!reduced)rock.rotation.set(t*3,t*2,i);
      else rock.rotation.set(0,0,i);
      rock.scale.setScalar(solar?2-until*1.6:1);
      for(const m of [column,light]){
        m.visible=until<.2;
        if(!m.visible)continue;
        m.material.opacity=clamp(1+until*2.3,0,1)*(reduced?.55:1);
        // Keep the charging lance above the mark until the damage beat.
        const bottom=solar?6*smoothstep(until,0,.2):rock.position.y;
        connect(m,V(0,bottom,0),V(0,solar?8:5,0));
      }
    });
    const eye=s.eye;
    sight.visible=!!eye?.busy&&!eye.outcome;
    if(sight.visible){
      const {x,y,z}=eye.target;
      sight.position.set(x,world.groundHeight(x,z,y)+.06,z);
      edge.material.color.set(!eye.clear?cyan:eye.locked?fire:pink);
      timer.visible=!reduced&&eye.clear>0;
      timer.scale.setScalar(RADIUS+.85*(1-eye.t/FIRE));
    }
    eyes.forEach(({g,iris,plates,beams},i)=>{
      g.visible=!!eye&&eye.t<FADE;
      if(g.visible){
        g.position.copy(eye.origins[i]);g.lookAt(eye.target);
        const open=smoothstep(eye.t,.69,.82),charge=smoothstep(eye.t,0,1.35);
        iris.material.color.set(fire).lerp(new T.Color(0xffdcff),charge);iris.scale.setScalar(1+.57*charge);
        plates.forEach((m,j)=>{const k=j?1:-1;m.position.set(k*(.14+.31*open),0,.26);m.rotation.z=k*(.25+open);});
      }
      beams.forEach((m,j)=>{
        m.visible=g.visible&&eye.t>.22&&eye.t<FIRE+.21&&(!j||eye.ends.length>0);
        if(!m.visible)return;
        const end=eye.ends[i]||eye.preview[i];
        connect(m,g.position,end);
        m.scale.x=m.scale.z=eye.ends.length?1:.095;
        m.material.opacity=eye.ends.length?[.67,1,.17][j]:.53;
      });
    });
    eclipse.visible=!!eye?.busy&&eye.ends.length>0;
    if(eclipse.visible){
      const u=clamp((eye.t-FIRE)/(FADE-FIRE),0,1);
      const defended=['block','parry','deflect'].includes(eye.outcome);
      halo.material.color.set(defended?cyan:pink);
      flare.material.color.set(defended?ice:0xffd8fe);
      eclipse.position.copy(eye.impact);eclipse.quaternion.copy(camera.quaternion);
      eclipse.scale.setScalar(Math.sin(Math.PI*Math.sqrt(u))*(reduced?.65:1.36));
      voidOrb.material.color.set(!reduced&&u<.18?0xffedff:0x130924);halo.material.opacity=1-u;flare.visible=!reduced&&u<.4;
    }
  }
  return {root,draw,clear,beat,ray:(a,b)=>{
      if(rayAge>.02)rays=[];
      rayAge=0;
      if(rays.length<8)rays.push([a,b]);
    },
    dispose(){const all=new Set();root.traverse(o=>{if(o.isMesh){all.add(o.geometry);all.add(o.material);}});for(const x of all)x.dispose();root.removeFromParent();}};
}
