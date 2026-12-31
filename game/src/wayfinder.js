import * as T from 'three';
// Human actors retain their original glTF PBR maps and continuous lighting.
// Per-actor material clones isolate camera fades from shared asset templates.
function humanMaterial(mat){ return mat?.isMeshStandardMaterial ? mat.clone() : mat; }

const {lerp,clamp,damp,smoothstep}=T.MathUtils;
const pi=Math.PI;
// The game faces +Z. The Blender actor is authored looking down glTF -Z.
export function equipPilot(model,root){
  model.group.clear();
  root.rotation.y=pi;
  model.group.add(root);
  const rig={};
  const meshes=[];
  root.traverse(node=>{
    rig[node.name]=node;
    if(node.isMesh&&!node.userData?.isOutline){
      node.castShadow=true;
      if(node.isSkinnedMesh)node.frustumCulled=false;
      meshes.push(node);
    }
  });
  function socket(parent,x,y,z){
    const p=new T.Object3D();
    parent.add(p);p.position.set(x,y,z);
    return p;
  }
  model.bones=rig;
  model.pilotRoot=root;
  const second=rig.Sidearm.clone();
  second.name='Offhand';
  rig.HandL.add(second);
  rig.Offhand=second;
  meshes.push(second);
  // Smooth PBR actor look: no comic ink, halftone, luminance stepping or artificial rim.
  const matCache=new Map();
  for(const m of meshes){
    const conv=mat=>{
      if(!mat)return mat;
      if(matCache.has(mat))return matCache.get(mat);
      const next=humanMaterial(mat);
      matCache.set(mat,next);
      return next;
    };
    m.material=Array.isArray(m.material)?m.material.map(conv):conv(m.material);
  }
  model.parts.leftMuzzle=socket(second,0,-.295,-.096);
  const bladeLight=new T.PointLight(0x35dfff,1.7,2.4,2);
  bladeLight.position.set(0,-.63,0);
  // Keep light count stable through swaps to avoid program recompiles.
  model.group.add(bladeLight);
  const lightSocket=socket(rig.Sabre,0,-.63,0);
  model.parts.flash=new T.PointLight(0x62ebff,0,2.8,2);
  model.group.parent?.add(model.parts.flash);
  model.parts.muzzle=socket(rig.Sidearm,0,-.295,-.096);
  model.parts.tip=socket(rig.Sabre,.061,-1.247,0);
  model.parts.guard=socket(rig.Sabre,0,-.18,0);
  // A short, tapered ribbon between the last few blade poses. Store the
  // samples in world space to preserve the path while lunging or turning.
  const samples=8;
  const geo=new T.BufferGeometry(),index=[];
  const points=new T.BufferAttribute(new Float32Array(samples*6),3);
  const colors=new T.BufferAttribute(new Float32Array(samples*6),3);
  for(let i=0;i<samples;i++){
    const j=2*i,v=(1-i/samples)**2;
    colors.setXYZ(j,.015*v,.14*v,.21*v);colors.setXYZ(j+1,.1*v,.86*v,1.42*v);
    if(i)index.push(j-2,j-1,j,j,j-1,j+1);
  }
  geo.setIndex(index);geo.setAttribute('position',points);geo.setAttribute('color',colors);
  const ribbon=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,
    transparent:true,opacity:.66,depthWrite:false,blending:T.AdditiveBlending}));
  ribbon.frustumCulled=false;
  model.group.add(ribbon);
  const trail=Array.from({length:samples},()=>({tip:new T.Vector3(),base:new T.Vector3(),age:1}));
  const tmp=new T.Vector3();
  function updateTrail(dt,active){
    if(!active){ribbon.visible=false;return;}
    if(!ribbon.visible)for(const pose of trail)pose.age=1;
    ribbon.visible=true;
    const pose=trail.pop();
    model.parts.tip.getWorldPosition(pose.tip);model.parts.guard.getWorldPosition(pose.base);
    pose.age=0;
    trail.unshift(pose);
    for(const [i,p] of trail.entries()){
      p.age+=dt;
      const fade=clamp(1-(p.age-dt)/.15,0,1);
      const tip=p.age>dt+.15?trail[i-1].tip:p.tip;
      tmp.copy(tip).lerp(p.base,fade*.78);model.group.worldToLocal(tmp);
      points.setXYZ(2*i,tmp.x,tmp.y,tmp.z);
      model.group.worldToLocal(tmp.copy(tip));points.setXYZ(2*i+1,tmp.x,tmp.y,tmp.z);
      if(!fade){geo.setDrawRange(0,i*6);break;}
      geo.setDrawRange(0,index.length);
    }
    points.needsUpdate=true;
  }
  const plume=new T.ConeGeometry(1,1,18).rotateX(pi).translate(0,-.5,0);
  const flames=[];
  for(const side of ['R','L']){
    for(const outer of [true,false]){
      const mat=new T.MeshBasicMaterial({color:outer?new T.Color(3,.45,.05):new T.Color(4,2,.75),
        transparent:true,opacity:outer?.5:.95,blending:T.AdditiveBlending,depthWrite:false});
      const flame=new T.Mesh(plume,mat);
      flame.position.set(0,-.41,.093);
      rig['Shin'+side].add(flame);
      flames.push(flame);
    }
  }
  // Outlines share a material across actors. Hide only this actor's outline
  // nodes and preserve original alpha for additive flame and trail materials.
  const original=new WeakMap();
  let opacity=1;
  model.fadeNearCamera=(length,dt)=>{
    const target=smoothstep(length,.25,1.2);
    if(target===1&&opacity===1)return;
    opacity=Math.min(target,damp(opacity,target,20,dt));
    if(opacity>.995)opacity=1;
    model.group.traverse(node=>{
      if(!node.isMesh)return;
      if(node.userData.isOutline){node.visible=opacity===1;return;}
      for(const mat of [node.material].flat()){
        if(!original.has(mat))original.set(mat,{opacity:mat.opacity,transparent:mat.transparent,depthWrite:mat.depthWrite});
        const rest=original.get(mat);
        const transparent=rest.transparent||opacity<1;
        if(mat.transparent!==transparent){mat.transparent=transparent;mat.needsUpdate=true;}
        mat.depthWrite=opacity===1&&rest.depthWrite;
        mat.opacity=rest.opacity*opacity;
      }
    });
  };
  model.helmet=false;
  const V=(...args)=>new T.Vector3(...args);
  const Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
  // Solve in author space. Recompute from the authored lengths and each
  // joint's current parent frame, including any spine twist or hip lean.
  function relative(joint){
    return joint.parent.getWorldQuaternion(new T.Quaternion()).invert()
      .multiply(root.getWorldQuaternion(new T.Quaternion()));
  }
  function orient(joint,rotation){
    joint.quaternion.copy(relative(joint).multiply(rotation));
  }
  function position(joint){return root.worldToLocal(joint.getWorldPosition(V()));}
  function reach(a,b,end,target,pole){
    const p=position(a),axis=target.clone().sub(p);
    const l=b.position.length(),m=end.position.length();
    const d=clamp(axis.length(),Math.abs(l-m)+.001,l+m-.0001);
    axis.normalize();
    const h=(l*l-m*m+d*d)/(2*d);
    const bend=pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    const first=axis.clone().multiplyScalar(h).addScaledVector(bend,Math.sqrt(Math.max(0,l*l-h*h)));
    const last=axis.multiplyScalar(d).sub(first);
    function point(bone,rest,dir){
      bone.quaternion.setFromUnitVectors(rest.clone().normalize(),dir.normalize().applyQuaternion(relative(bone)));
    }
    point(a,b.position,first);point(b,end.position,last);
  }
  const feet=[-1,1].map(k=>({k,side:k<0?'L':'R',target:V(),anchor:null}));
  let t=0,phase=0,gait=0,aim=0,lift=0,air=0,bank=0,forward=1,sideways=0;
  let brake=0,prevSpeed=0,hipDrop=0,look=0,brace=0;
  let lean=0;
  const pitchSpring=Array.from({length:5},()=>({x:1.23,v:0}));
  const yawSpring=pitchSpring.map(()=>({x:0,v:0}));
  const hair={x:0,v:0};
  function spring(p,target,dt,hz){
    const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
    for(let i=0;i<n;i++){
      p.v+=((target-p.x)*hz*hz-1.39*hz*p.v)*h;
      p.x+=p.v*h;
    }
    return p.x;
  }
  model.animate=(dt,s)=>{
    t+=dt;
    const speed=s.speed||0,run=smoothstep(speed,2.7,4.1);
    const sprint=smoothstep(speed,6.35,7.45);
    const progress=s.meleeT>=0?s.meleeT:0,strike=s.meleeT>=0;
    const fx=s.special,staff=fx?.id==='staff',storm=fx?.id==='storm',burst=fx?.id==='burst';
    const cutting=fx?.id==='cleave'||burst&&fx.t>=1.94&&fx.t<2.72;
    const idle=!!s.showcase,dual=!s.holstered&&!fx&&!s.blocking&&s.weapon===1&&!strike&&!s.charging;
    const armed=!s.holstered&&(s.weapon!==2||s.charging);
    second.visible=dual;
    rig.Sidearm.visible=!s.holstered&&(fx?!!(burst||storm):!!armed);
    rig.Sabre.visible=!s.holstered&&(fx?!!cutting:!s.blocking&&(idle||strike||s.weapon===2||s.weapon===undefined));
    rig.Helmet.visible=model.helmet;
    rig.Crown.visible=rig.Unmasked.visible=!model.helmet;
    // The contact interval scales with stride so a planted boot travels back
    // at ground speed. Shorten the step itself for tiny analog inputs.
    const stride=lerp(1.49,2.82,run)+.84*sprint;
    const stepScale=clamp(speed/1.49,.25,1);
    if(s.grounded&&!s.dashing&&!strike&&speed>=.25){
      const next=phase+(s.distance||0)/(stride*stepScale);
      if(speed>.5&&Math.floor(next*2)!==Math.floor(phase*2))s.footfall?.();
      phase=next%1;
    }
    const ease=(a,b,rate=13)=>damp(a,b,rate,dt);
    const pitch=s.aimPitch||0;
    const finish=s.finish||0;
    const kickPose=smoothstep(finish,.06,.3)*(1-smoothstep(finish,.34,.54));
    {
      aim=ease(aim,s.aiming&&!strike&&armed?1:0,21);
      if(s.fireNow)aim=1;
      brace=ease(brace,s.ads&&s.weapon===0&&!strike?1:0,22);
      air=ease(air,s.grounded?0:1);
      lift=ease(lift,s.jetting||s.dashing?1:0);
      bank=ease(bank,clamp((s.turnRate||0)*.033+.085*sideways*gait,-.20,.20),8);
      look=ease(look,clamp(s.lookYaw||0,-.92,.92),16);
      const breath=.012*Math.sin(t*2.51),kick=s.kick||0;
      const swing=smoothstep(progress,.297,.537);
      const power=smoothstep(progress,0,.21)*(1-smoothstep(progress,.55,1));
      const hipSwing=smoothstep(progress,.206,.416);
      const sign=s.combo===1?-1:1;
      const cut=sign*(2*swing-1)*power;
      const spin=s.combo===2;
      const fallen=smoothstep(s.deadT||0,0,.68);
      root.rotation.set(-1.54*fallen,pi+(spin?2*pi*smoothstep(progress,.16,.61):0),0,'YXZ');
      root.position.set(0,.18*fallen,0);
      if(fx){
        // Rotate around the pelvis, keeping the tumbling body above the floor.
        root.rotation.set(-fx.flip,pi+fx.yaw,fx.bank,'YXZ');
        root.position.set(0,-.96,0).applyQuaternion(root.quaternion);
        root.position.y+=.96+fx.rise;
      }
      if(prevSpeed>1.1&&speed<=1.1&&s.grounded)brake=.25;
      prevSpeed=speed;brake=Math.max(0,brake-dt);
      gait=ease(gait,s.grounded&&!s.dashing&&speed>=.25?stepScale:0,brake?17:13);
      if(speed>.1){
        forward=ease(forward,s.forward??1,22);
        sideways=ease(sideways,s.sideways||0,22);
      }
      const step=Math.sin(phase*2*pi)*gait;
      const land=Math.sin(pi*(s.landT||0))*(1-.8*gait)*.085;
      const load=Math.sin(pi*(s.takeoff||0))*.087;
      const stance=.104+.014*aim+.037*power;
      let drop=0;
      for(const f of feet){
        const k=f.k,cycle=(phase+(k>0?.5:0))%1;
        const lateral=Math.abs(sideways);
        const duty=lerp(.54,.255,run)-.079*sprint;
        const plant=cycle<duty;
        const travel=plant?.5-cycle/duty:smoothstep(cycle,duty,1)-.5;
        const dist=travel*stride*duty*gait;
        // The same-side hand trails the planted boot. Filter rapid reversals
        // in pilot space so strafing and backpedalling preserve the bend pole.
        const drive=travel*2*forward*gait;
        f.pump=ease(f.pump??0,drive,24);
        f.sway=ease(f.sway??0,travel*2*sideways*gait,22);
        const gather=lateral*gait;
        const swingPhase=clamp((cycle-duty)/(1-duty),0,1);
        const fold=Math.sin(pi*swingPhase)**2*gait;
        f.roll=plant?.125*(1-smoothstep(cycle,0,.15))-.26*smoothstep(cycle,duty-.13,duty):
          -.26-.48*run*Math.sin(pi*swingPhase)+.385*smoothstep(swingPhase,.34,1);
        const toe=f.target.set(k*(stance+.025*air+.043*gather)-sideways*dist*(1-.66*lateral),
          .094+fold*(.079+.174*run+.062*sprint)+air*(.152+.078*k),
          k*(.063+.028*aim)*(1-gait)-dist*forward+air*(.135+.20*k)+power*k*.153);
        if(fx||s.blocking){
          toe.x+=k*.083;toe.z+=k*.12;
          const tuck=Math.min(1,(fx?.rise||0)*.9);
          toe.y+=tuck*(.31+.12*k);toe.z+=tuck*(.08-.26*k);
        }
        // A crossing step should pass beside the other boot, never through it.
        toe.x=k*Math.max(.059,k*toe.x);
        if(k<0){toe.y+=kickPose*.91;toe.z-=kickPose*.67;}
        const worldFoot=root.localToWorld(toe.clone());
        if(plant&&s.grounded&&gait>.62&&!strike&&!s.dashing&&Math.abs(bank)<.12&&lateral<.3){
          if(!f.anchor||worldFoot.distanceToSquared(f.anchor)>.055)f.anchor=worldFoot.clone();
          worldFoot.lerp(f.anchor,.92);
          toe.copy(root.worldToLocal(worldFoot.clone()));
        }else f.anchor=null;
        // Arena height queries are downward intersections with the collision deck.
        if(s.grounded&&s.floor){
          const base=s.baseY||0;
          const offset=clamp(s.floor(worldFoot.x,worldFoot.z,base)-base,-.29,.29);
          toe.y+=offset;drop=Math.min(drop,offset);
        }
      }
      hipDrop=ease(hipDrop,drop,26);
      const settle=Math.sin(pi*brake/.25)*.027;
      const standing=.931+hipDrop;
      const bob=gait*(.034+.017*run)*(1+Math.cos(4*pi*phase));
      rig.Hips.position.set(-.017*step,standing-bob-load-land-settle-.054*power
        -.014*(s.crouch?1:0)-.13*fallen,.006);
      // Bound the pelvis correction. An outlying toe cannot pull the whole
      // body into a squat during strafes or a sudden reversal.
      if(s.grounded&&!fallen){
        for(const f of feet){
          const offset=f.target.clone().sub(rig['Thigh'+f.side].position);
          const span=Math.sqrt(Math.max(.39,.844**2-offset.z**2-(offset.x-rig.Hips.position.x)**2));
          rig.Hips.position.y=Math.min(rig.Hips.position.y,offset.y+span);
        }
        rig.Hips.position.y=Math.max(standing-.115,rig.Hips.position.y);
      }
      if(fx||s.blocking){
        rig.Hips.position.y-=.092;
        rig.Hips.position.z-=.067*(fx?.twist||0);
      }
      const coil=(2*hipSwing-1)*power*sign;
      rig.Hips.rotation.set(.01,.154*(1-gait)-.115*step+.46*coil,.025*step);
      for(const {k,side,target,roll} of feet){
        reach(rig['Thigh'+side],rig['Shin'+side],rig['Foot'+side],target,V(k*.06,0,-1));
        orient(rig['Foot'+side],Q(roll*gait*forward-.46*air+(k<0?.9*kickPose:0),-k*.058,0));
      }
      // Spine1 and above form a separate pose layer. Set an absolute barrel
      // direction after solving the elbows, so locomotion never steers a shot.
      const flinch=s.hurtT||0;
      const groundLean=.046+.036*gait+.179*run+.168*sprint;
      const flightLean=lerp(-.055,.44,smoothstep(speed,.25,6));
      lean=ease(lean,s.dashing?.46:lerp(groundLean,flightLean,air),15);
      rig.Spine.rotation.set(-lean-.75*(land+load)+.18*flinch,.06*coil,bank*.55);
      rig.Spine1.rotation.set(.05+.31*pitch*aim+.084*kick,.12*(1-gait)+.32*cut+.33*look,bank*.45);
      rig.Chest.rotation.set(-.046+breath+.2*pitch*aim,.187*(1-gait)+.21*step+.41*cut-.32*brace,
        -.046*power+.1*(s.hitSide||0)*flinch,'YXZ');
      orient(rig.Head,Q(.74*pitch+breath-.082*flinch+(s.talking?.038*Math.sin(10*t):0),
        look+.096*cut+Math.sin(1.62*t)*.041*(1-aim),.27*bank));
      if(fx){
        rig.Chest.rotation.y+=fx.twist*.7;
        rig.Spine1.rotation.y+=fx.twist*.36;
        rig.Spine.rotation.x-=.15+fx.wind*.25;
      }else if(s.blocking)rig.Chest.rotation.y-=.25;
      for(const {k,side,pump,sway} of feet){
        const gun=k>0||dual;
        const recoil=(dual&&(s.offhand?1:-1)!==k)?0:kick;
        const weight=gun?aim:brace;
        const clavicle=rig['Clavicle'+side];
        clavicle.rotation.set(0,k*(.21*weight-.15*recoil+.3*power),k*(.14*weight+.17*power));
        const shoulder=rig['UpperArm'+side],elbow=rig['Forearm'+side],hand=rig['Hand'+side];
        const pull=clamp(pump,-1,1);
        const bend=.092*gait+.072*run+.065*pull*pull;
        const armTarget=V(k*(.33+.09*lift)+.066*sway,
          .89+bend-.055*pull+.15*lift+breath,
          -.055-.095*gait+pull*(.225+.095*run));
        let angle=.29+.50*gait-.32*pull, yaw=-k*.16,roll=0;
        if(idle&&k>0){armTarget.set(.35,1.03+breath,-.225);angle=.56;yaw=-.18;}
        if(gun||brace>.001){
          const axis=V(k<0&&!dual?.042:dual?k*.443:.124,k<0&&!dual?-.044:.01,
            (k<0&&!dual?-.441:-.482)+.065*recoil).applyQuaternion(Q(pitch,look));
          axis.y+=1.437+breath;
          armTarget.lerp(axis,weight);
          angle=lerp(angle,pi/2+pitch+.12*recoil,weight);
          yaw=lerp(yaw,look,weight);
        }
        if(k<0&&rig.Sabre.visible){
          // Wind up from the actual carry pose and recover to that same pose.
          if(idle||s.weapon===2||s.weapon===undefined){
            if(!idle)armTarget.lerp(V(-.37+.035*sway,1.09+breath,-.34+.085*pull),.82);
            angle=1.18;yaw=1.26;roll=.84;
          }
          const arc=(2*swing-1)*sign;
          armTarget.lerp(V(-.182-.414*Math.sin(arc*1.77),1.36-.29*arc,-.508+.369*arc*arc),power);
          angle=lerp(angle,pi/2-.61*arc,power);
          yaw=lerp(yaw,1.61*arc,power);
          roll=lerp(roll,pi*.5,power);
        }
        if(s.blocking&&k<0){
          armTarget.set(.085,1.38,-.442);angle=1.36;yaw=-.46;roll=.94;
        }else if(staff){
          const lag=fx.twist-.29*Math.sin(fx.t*6.4);
          const along=k*.28*Math.cos(fx.tilt);
          armTarget.set(along*Math.cos(lag)-.22*Math.sin(lag),
            1.26+k*.255*Math.sin(fx.tilt)+.2*fx.throwT,
            -.37+along*Math.sin(lag)-.18*fx.throwT);
          angle=1.34-k*.26;yaw=lag*.54;roll=k*1.12-fx.tilt;
        }else if(cutting&&k<0){
          const swingT=burst?fx.t-2:fx.t;
          const a=-1.5+3*smoothstep(swingT,.16,.28);
          armTarget.set(-.14+.45*Math.sin(a),1.27-.13*Math.cos(a),-.36-.2*Math.cos(a));
          angle=1.35;yaw=-a;roll=1.1;
        }else if(fx){
          const channel=fx.id==='solar'||fx.id==='ash';
          armTarget.set(k*(channel?.24:.58),channel?1.87:1.32+.16*Math.sin(fx.t*7),-.39);
          angle=channel?2.67:1.52;yaw=-k*.83;roll=.13*k;
        }
        reach(shoulder,elbow,hand,armTarget,V(k*.35,-.32,.86));
        orient(hand,Q(angle,yaw).multiply(Q(0,roll)));
      }
      // Gravity at rest, aerodynamic lift in motion and delayed follow-through.
      // Author-space +Z is behind the pilot. Follow velocity with spring
      // lag down the chain, keeping even the fastest dash below the lens.
      const wind=smoothstep(speed,0,10);
      let previous=1.23-.75*wind-.16*lift+.12*Math.max(0,-forward)*wind;
      let lateral=.23+sideways*wind*1.14+bank*1.9+cut*.42;
      if(fx){previous-=.88*fx.wind;lateral+=1.04*fx.wind;}
      for(let i=0;i<5;i++){
        const x=clamp(spring(pitchSpring[i],previous,dt,23-i*1.5),.31,1.42);
        const y=clamp(spring(yawSpring[i],lateral,dt,20-i),-1.32,1.32);
        orient(rig['Silk'+i],Q(x,y,.13*Math.sin(t*4-i)));
        previous=x+.035+.034*Math.sin(t*(4+speed*.44)-i);
        lateral=y+.036*Math.sin(4*t-i);
      }
      const bounce=spring(hair,bank*.7+.68*land-.17*lift-.11*step,dt,19);
      rig.FringeL.rotation.x=bounce;rig.FringeR.rotation.x=bounce*.7;
    }
    // Final wrist alignment follows the rendered sight ray.
    const kickVal=s.kick||0;
    for(const {k,side} of feet){
      const gun=k>0||dual;
      const recoil=(dual&&(s.offhand?1:-1)!==k)?0:kickVal;
      const hand=rig['Hand'+side];
      if(!fx&&gun&&armed&&s.aimPoint&&aim>.01&&!strike){
        const socket=k>0?model.parts.muzzle:model.parts.leftMuzzle;
        const blend=s.fireNow?1:aim*(1-clamp(recoil,0,.95));
        const goal=s.aimPoint.clone().sub(hand.getWorldPosition(V()));
        const z=socket.position.z;
        const y=-Math.sqrt(Math.max(0,goal.lengthSq()-z*z));
        const wrist=hand.getWorldQuaternion(new T.Quaternion());
        const arm=hand.parent.getWorldQuaternion(new T.Quaternion());
        const bore=V(0,y,z).normalize().applyQuaternion(wrist);
        const delta=new T.Quaternion().setFromUnitVectors(bore,goal.normalize());
        hand.quaternion.slerp(arm.invert().multiply(delta).multiply(wrist),blend);
      }
      const grip=staff?1-fx.throwT:(k<0?rig.Sabre.visible||dual||s.blocking:rig.Sidearm.visible)?1:0;
      const fired=s.fireNow&&(!dual||(s.offhand?-1:1)===k);
      for(const finger of ['Index','Middle','Ring','Little']){
        const trigger=finger==='Index'&&gun&&!staff;
        const curl=grip*(trigger?(fired?.82:.31+.16*aim):1);
        rig[finger+'1'+side].rotation.z=-k*(.11+.29*curl);
        rig[finger+'2'+side].rotation.z=-k*(.07+.58*curl);
        rig[finger+'3'+side].rotation.z=-k*(.04+.34*curl);
      }
    }
    model.skinUpdate?.(dt,s);
    bladeLight.intensity=rig.Sabre.visible?(strike?2.1:.76):0;
    if(bladeLight.intensity)model.group.worldToLocal(lightSocket.getWorldPosition(bladeLight.position));
    updateTrail(dt,progress>.12&&progress<.79);
    flames.forEach((flame,i)=>{
      const thrust=Math.max(lift,kickPose,Math.min(1,fx?.rise||0));
      flame.visible=thrust>.035;
      const r=i%2?.034:.056;
      flame.scale.set(r,thrust*(i%2?.51:.78)*(.89+.11*Math.sin(t*69+i)),r);
      flame.rotation.x=-.22;
    });
  };
}

/**
 * Applies smooth PBR materials and silhouette upgrades to the
 * story cast (Jora's robe hem/collar & swept hair locks).
 */
export function styleCast(castMapOrActor, nameHint = '') {
  if (!castMapOrActor) return;
  if (!castMapOrActor.isObject3D) {
    for (const [k, actor] of Object.entries(castMapOrActor)) styleCast(actor, k);
    return;
  }
  const actor = castMapOrActor;
  if (actor.userData?.celStyled) return;
  actor.userData = actor.userData || {};
  actor.userData.celStyled = true;

  const who = (nameHint || actor.name || '').toUpperCase();
  // Upgrade Jora's robe & hair silhouette with layered matte mantle hem and hair locks
  if (who === 'JORA') {
    const robeMat = new T.MeshStandardMaterial({
      color: 0x3b275c, roughness: 0.78, metalness: 0.12, side: T.DoubleSide,
    });
    const trimMat = new T.MeshStandardMaterial({
      color: 0xe6a84c, roughness: 0.42, metalness: 0.45,
    });
    const hairMat = new T.MeshStandardMaterial({
      color: 0x241936, roughness: 0.65, metalness: 0.1,
    });

    const hem = new T.Mesh(new T.CylinderGeometry(0.28, 0.56, 0.85, 10, 1, true), robeMat);
    hem.position.set(0, 0.48, -0.04);
    hem.castShadow = true;
    const goldBand = new T.Mesh(new T.TorusGeometry(0.49, 0.028, 6, 12), trimMat);
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.set(0, 0.12, -0.04);
    const stole = new T.Mesh(new T.ConeGeometry(0.36, 0.72, 6), robeMat);
    stole.position.set(0, 1.08, -0.14);
    stole.rotation.x = 0.25;
    actor.add(hem, goldBand, stole);

    const head = actor.getObjectByName('JoraHead') || actor;
    for (const s of [-1, 1]) {
      const lock = new T.Mesh(new T.ConeGeometry(0.065, 0.34, 5), hairMat);
      lock.position.set(s * 0.13, head === actor ? 1.56 : 0.02, 0.06);
      lock.rotation.set(0.22, 0, s * -0.28);
      head.add(lock);
    }
  }

  const matCache = new Map();
  actor.traverse((o) => {
    if (!o.isMesh || o.userData?.isOutline) return;
    const conv = (m) => {
      if (!m) return m;
      if (matCache.has(m)) return matCache.get(m);
      const next = humanMaterial(m);
      matCache.set(m, next);
      return next;
    };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  });
}
