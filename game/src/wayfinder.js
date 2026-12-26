import * as T from 'three';

const {lerp,clamp,damp,smoothstep}=T.MathUtils;
const pi=Math.PI;
// The game faces +Z. The Blender actor is authored looking down glTF -Z.
export function equipPilot(model,root){
  model.group.clear();
  model.group.add(root);
  const rig={};
  root.traverse(node=>{
    rig[node.name]=node;
    if(node.isMesh){
      node.castShadow=true;
      if(node.parent.name.startsWith('Tail')) node.material.side=T.DoubleSide;
    }
  });
  function socket(parent,x,y,z){
    const p=new T.Object3D();
    parent.add(p);p.position.set(x,y,z);
    return p;
  }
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
      rig['Knee'+side].add(flame);
      flames.push(flame);
    }
  }
  let t=0,phase=0,gait=0,aim=0,lift=0,air=0,bank=0,sideways=0,forward=1;
  const q=new T.Quaternion(),goal=new T.Quaternion(),angles=new T.Euler();
  // Counter-rotate parent joints so a bank or torso twist doesn't spoil the shot.
  const twistRotation=new T.Quaternion(),gripAxis=new T.Vector3(0,1,0);
  function direct(joint,shoulder,elbow,pitch,yaw,roll,weight){
    q.copy(rig.Torso.quaternion).multiply(shoulder.quaternion).multiply(elbow.quaternion).invert();
    goal.setFromEuler(angles.set(pitch,yaw,0,'YXZ'));
    // Both weapons extend along local -Y. Twist the edge about the grip.
    goal.multiply(twistRotation.setFromAxisAngle(gripAxis,roll));
    joint.quaternion.slerp(q.multiply(goal),weight);
  }
  model.animate=(dt,s)=>{
    t+=dt;
    const ease=(a,b,rate=13)=>damp(a,b,rate,dt);
    const run=smoothstep(s.speed,1.6,7.4);
    const strike=s.meleeT>=0;
    const progress=strike?s.meleeT:0;
    const swing=smoothstep(progress,.11,.69);
    const power=smoothstep(progress,0,.18)*(1-smoothstep(progress,.7,1));
    const spin=s.combo===2;
    const reverse=s.combo===1?-1:1;
    const idle=s.showcase;
    if(s.grounded)phase+=s.distance!==undefined?s.distance*2*pi/lerp(1.65,3.65,run):0;
    gait=ease(gait,s.grounded&&!s.dashing?Math.min(1,s.speed/1.8):0);
    aim=ease(aim,s.aiming&&!strike?1:0,20);
    if(s.fireNow)aim=1;
    air=ease(air,s.grounded?0:1,15);
    lift=ease(lift,s.jetting||s.dashing?1:0);
    bank=ease(bank,clamp((s.turnRate||0)*.042,-.32,.32),7);
    forward=ease(forward,s.forward??1);
    sideways=ease(sideways,s.sideways||0);
    const recoil=s.kick||0,land=(s.landT||0)*.44+(s.crouch?.23:0);
    const breathing=.014*Math.sin(t*2.8);
    const twist=spin?0:reverse*(2*swing-1)*power*.49;
    root.rotation.set(s.deadT>=0?Math.min(1.52,s.deadT*3):0,pi+(spin?2*pi*swing:0),0,'YXZ');
    const stride=Math.sin(phase)*gait;
    root.position.y=-.009-.17*land+gait*(.036*Math.cos(phase*2)-.026)+breathing*.29;
    rig.Torso.rotation.set(-.03-.17*run*gait-.43*lift-land*.48+recoil*.055+(s.hurtT||0)*.23+breathing,
      idle?-.17:twist-.15*stride*(1-aim)-.16*aim,bank*(lift+.5*gait)-sideways*.07*gait-.04*power,'YXZ');
    rig.Head.rotation.set(-rig.Torso.rotation.x*.78+(s.aimPitch||0)*aim*.78,
      idle?.18:Math.sin(t*1.34)*.09*(1-aim)-rig.Torso.rotation.y*.61,.032*Math.sin(t*2)-bank*.32);
    for(let i=0;i<5;i++){
      rig['Tail'+i].rotation.set((i===0?.89-.61*gait-.98*lift:.059)+.111*Math.sin(t*7-i),
        .094*Math.cos(t*4-i*.7)+(i===0?-.85+bank:-.07),.074*Math.sin(t*3+i));
    }
    for(const key of ['R','L']){
      const k=key==='R'?1:-1;
      const cycle=phase+(k>0?0:pi);
      const step=Math.sin(cycle)*gait;
      const fold=Math.max(0,Math.cos(cycle))*gait*(.55+.8*run);
      const stance=idle?k*.13:k*.044;
      rig['Hip'+key].rotation.set(.094+stance+.49*land+step*(.37+.41*run)*forward+fold*.49
        +air*(.19-k*.35)-lift*.25+power*(.19-k*.21),k*.06,-k*(.085+.07*power+.14*air)+step*.47*sideways,'ZXY');
      rig['Knee'+key].rotation.x=-.177-fold-land-air*(.5-.1*k)-power*.26;
    }
    const shoulder=rig.ShoulderR,elbow=rig.ElbowR;
    shoulder.rotation.set(idle?1.21:lerp(-.24-.48*stride-.31*lift,1.34+(s.aimPitch||0)-rig.Torso.rotation.x,aim),
      idle?.55:.12*aim,idle?-.15:-.14-.31*lift*(1-aim)-power*.54,'YXZ');
    elbow.rotation.x=idle?.37:lerp(.52+.76*run*gait,.219,aim)+.15*recoil+breathing;
    rig.Sidearm.rotation.set(0,0,0);
    direct(rig.Sidearm,shoulder,elbow,pi/2+(s.aimPitch||0)+.13*recoil,0,0,aim);
    const arm=rig.ShoulderL,forearm=rig.ElbowL;
    const sweep=spin?-.74:reverse*(2*swing-1)*1.46;
    arm.rotation.set(lerp(-.24+.27*stride-.47*lift,1.31,power),
      sweep*.76*power,lerp(idle?.78:.32+.25*lift,.12,power),'YXZ');
    forearm.rotation.x=.39+breathing+.26*gait*(1-power);
    rig.Sabre.rotation.set(idle?.1:-.59,0,idle?.36:1.08);
    direct(rig.Sabre,arm,forearm,pi/2+(spin?-.08:(.5-swing)*reverse*1.15),sweep,pi/2,power);
    updateTrail(dt,progress>.12&&progress<.79);
    flames.forEach((flame,i)=>{
      flame.visible=lift>.035;
      const r=i%2?.034:.056;
      flame.scale.set(r,lift*(i%2?.51:.78)*(.89+.11*Math.sin(t*69+i)),r);
      flame.rotation.x=-.22;
    });
  };
}
