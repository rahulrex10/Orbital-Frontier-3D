import * as T from 'three';

// The game faces +Z. The Blender actor is authored looking down glTF -Z.
export function equipPilot(model, root) {
  model.group.clear();
  model.group.add(root);
  const rig = {};
  root.traverse(node => {
    rig[node.name] = node;
    if (node.isMesh) node.castShadow = true;
  });
  const muzzle = new T.Object3D();
  muzzle.position.set(-.086, -.54, 0);
  rig.ElbowR.add(muzzle);
  model.parts.muzzle = muzzle;
  const plume = new T.ConeGeometry(.06, 1, 12).rotateX(Math.PI).translate(0, -.5, 0);
  const jet = new T.MeshBasicMaterial({color: new T.Color(.1, 2.2, 4), transparent:true, opacity:.78, blending:T.AdditiveBlending, depthWrite:false});
  const flames = [];
  for (const k of [-1,1]) {
    for (const [joint,x,y,z] of [[rig.Torso,k*.126,.12,.239],[rig[k>0?'KneeL':'KneeR'],0,-.426,.126]]) {
      const flame = new T.Mesh(plume, jet);
      flame.position.set(x,y,z);
      joint.add(flame);
      flames.push(flame);
    }
  }
  let t=0, phase=0, blend=0, aim=0, lift=0;
  model.animate = (dt,s) => {
    t+=dt;
    phase+=dt*s.speed*1.66;
    const smooth=(a,b)=>T.MathUtils.damp(a,b,13,dt);
    blend=smooth(blend,s.grounded?Math.min(1,s.speed/7):0);
    aim=smooth(aim,s.aiming?1:0);
    lift=smooth(lift,s.jetting||s.dashing?1:0);
    const slash=s.meleeT>=0?Math.sin(s.meleeT*Math.PI):0;
    const finish=s.combo===2 && slash>0;
    const side=s.combo===1?-1:1;
    const lean=(s.landT||0)*.22+(s.crouch?.1:0);
    const recoil=s.firing?.075*(1+Math.sin(t*47)):0;
    root.rotation.set(s.deadT>=0?Math.min(1.53,s.deadT*3):0,Math.PI+(finish?Math.PI*2*s.meleeT:0),0,'YXZ');
    root.position.y=Math.abs(Math.sin(phase))*.07*blend+.009*Math.sin(t*3)-lean*.48;
    rig.Torso.rotation.set(-.22*blend-.47*lift-lean+recoil+(s.hurtT||0)*.24,
      -.14*Math.sin(phase)*blend+side*slash*1.16, T.MathUtils.clamp((s.turnRate||0)*.035,-.31,.31)*blend);
    rig.Head.rotation.set(-rig.Torso.rotation.x*.71,Math.sin(t*1.34)*.12-rig.Torso.rotation.y*.42,.04*Math.sin(t*2));
    for(let i=0;i<5;i++){
      rig['Tail'+i].rotation.set((i===0?.66-.74*blend-.89*lift:.086)+.125*Math.sin(t*7-i),.18*Math.cos(t*4-i*.7)+(i===0?.37:0),.065*Math.sin(t*3+i));
    }
    for(const key of ['R','L']){
      const k=key==='R'?1:-1;
      const cycle=phase+(k>0?0:Math.PI), step=Math.sin(cycle)*blend;
      rig['Hip'+key].rotation.x=step*.84+blend*.18+lean+.15+(!s.grounded?k*.38:0)-lift*.29;
      rig['Knee'+key].rotation.x=-.19-Math.max(0,Math.cos(cycle))*.98*blend-lean*2-(!s.grounded?.5:0);
      const attack=slash*(side===k||finish?1:.2);
      const forward=key==='R'?aim:aim*.37;
      rig['Shoulder'+key].rotation.set(
        T.MathUtils.lerp(-step*.69-.21-lift*.28,1.36-(s.aimPitch||0)-rig.Torso.rotation.x,forward)+attack*1.47,
        attack*k*.75,-k*(.15+.22*lift+.57*attack));
      rig['Elbow'+key].rotation.x=.37+.7*blend*(1-forward)+recoil+.12*Math.cos(t*3);
    }
    flames.forEach((flame,i)=>{
      flame.visible=lift>.03;
      flame.scale.y=lift*(.71+.16*Math.sin(t*71+i));
      flame.rotation.x=-.35;
    });
  };
}
