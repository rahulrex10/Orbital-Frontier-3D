import * as T from 'three';
import { Crossing } from './crossing.js';
import { mulberry } from './tuning.js';

// A continuous chase shot, rendered by the same WebGL context as the arena.
export function skyway(assets, env, route){
  const sim=new Crossing(route), scene=new T.Scene();
  const cam=new T.PerspectiveCamera(56,2,.1,1300);
  const random=mulberry(314+route);
  scene.environment=env;
  const warm=route%2===0;
  const horizon=warm?0xd09a98:0x477499;
  scene.background=new T.Color(horizon);
  scene.fog=new T.FogExp2(horizon,.0058);
  const light=new T.DirectionalLight(0xffe1af,3.25);
  light.position.set(-3,6,-2);
  scene.add(light,new T.HemisphereLight(0xe6eeff,0xb688a2,1.76));
  const resources=[];
  function keep(obj){ resources.push(obj);return obj; }
  function mesh(g,m,x,y,s){
    const obj=new T.Mesh(g,m);obj.position.set(x,y,-s);scene.add(obj);return obj;
  }
  function model(name,x,y,s,scale=1){
    const obj=assets[name].clone();
    obj.position.set(x,y,-s);obj.scale.setScalar(scale);scene.add(obj);return obj;
  }
  function plain(color,opts={}){
    return keep(new T.MeshBasicMaterial({color,...opts}));
  }
  const sky=keep(new T.SphereGeometry(1000,48,32));
  const col=[];
  for(let i=0;i<sky.attributes.position.count;i++){
    const height=sky.attributes.position.getY(i)/1000;
    col.push(...new T.Color(horizon).lerp(new T.Color(warm?0x211638:0x091038),1-Math.exp(-Math.abs(height)*5)).toArray());
  }
  sky.setAttribute('color',new T.Float32BufferAttribute(col,3));
  const dome=mesh(sky,plain(0xffffff,{side:T.BackSide,vertexColors:true,fog:false}),0,0,0);
  const points=[];
  for(let i=0;i<2400;i++)points.push(random()*1400-700,random()*570,-520);
  const stars=new T.Points(keep(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3))),
    keep(new T.PointsMaterial({color:0xffebbb,size:1.14,fog:false})));
  dome.add(stars);
  const planet=mesh(keep(new T.SphereGeometry(110,64,32)),keep(new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(warm?0xffb36c:0x70c6ea)}},
    vertexShader:'varying vec3 v;void main(){v=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;uniform vec3 tint;
    void main(){
      vec3 n=normalize(v); float y=n.y-.22*n.x+.012*sin(n.x*17.)*sin(13.*n.y);
      float w=.66+.09*sin(y*66.)+.034*sin(y*340.)+.15*sin(y*17.);
      float l=max(0.,dot(n,normalize(vec3(-1.,.42,.39))));
      gl_FragColor=vec4(mix(vec3(.085,.06,.154),tint*w,l)+tint*.32*pow(1.-abs(n.z),2.),1.);
      #include <colorspace_fragment>
    }`
  })),141,112,395);
  dome.add(planet);
  for(const [r,width,a] of [[136,2,.54],[142,15,.32],[159,1,.81],[163,5,.61],[176,1,.54]]){
    const ring=mesh(keep(new T.RingGeometry(r,r+width,160)),plain(0xffd7a1,{side:T.DoubleSide,transparent:true,opacity:a,fog:false}),0,0,0);
    ring.rotation.set(1.43,0,.32,'ZXY');planet.add(ring);
  }
  const craft=model('Kestrel',0,0,0);
  const exhaust=mesh(keep(new T.ConeGeometry(.245,1,18).rotateX(Math.PI/2).translate(0,0,.5)),plain(0xffcc73,{transparent:true,opacity:.84,blending:T.AdditiveBlending}),0,0,0);
  const landmarks=[];
  for(let i=0;i<8;i++){
    const palace=model('Citadel',(i%2?1:-1)*(55+random()*44),random()*35-12,i*80+51,1.68);
    palace.rotation.y=i%2?-.54:.54;landmarks.push(palace);
  }
  const rock=keep(new T.IcosahedronGeometry(1,2));
  const surface=rock.attributes.position;
  for(let i=0;i<surface.count;i++){
    const x=surface.getX(i),y=surface.getY(i),z=surface.getZ(i);
    const r=1+.15*Math.sin(x*12+y*3)+.16*Math.sin(y*7-z*4)+.11*Math.cos(z*14-x*9);
    surface.setXYZ(i,r*x,r*y,r*z);
  }
  rock.computeVertexNormals();
  const stone=keep(new T.MeshStandardMaterial({color:warm?0x98544b:0x475577,flatShading:true}));
  const debris=new T.InstancedMesh(rock,stone,320);
  const dummy=new T.Object3D();
  for(let i=0;i<320;i++){
    const r=1+random()**3*11;
    dummy.position.set((i%2?1:-1)*(31+random()*66),-21+random()*38,-random()*655);
    dummy.rotation.set(random(),random(),random());
    dummy.scale.set(r,r*(.6+random()),r*.78);
    dummy.updateMatrix();debris.setMatrixAt(i,dummy.matrix);
  }
  scene.add(debris);keep(debris);
  const ringShape=keep(new T.TorusGeometry(5.15,.125,8,72));
  const gold=plain(0xffdb73),mint=plain(0x74fffa);
  const gates=sim.gates.map(g=>{
    const ring=model('Guardian',g.x,g.y,g.s,2.55);
    ring.rotation.x=Math.PI/2;
    return [ring,mesh(ringShape,gold,g.x,g.y,g.s)];
  });
  for(const w of sim.wells){
    const moon=model('Moon',w.x,w.y,w.s,5);
    const disk=mesh(keep(new T.TorusGeometry(7.3,.083,6,84)),mint,w.x,w.y,w.s);
    disk.rotation.set(1.17,0,.47,'ZXY');moon.rotation.y=w.s;
  }
  const raiders=sim.raiders.map(e=>{
    const ship=model('Firewing',e.x,e.y,e.s,.7);ship.rotation.y=-Math.PI/2;return ship;
  });
  const escort=model(route%2?'Shuttle':'Freighter',0,0,0,1.36);
  escort.rotation.y=Math.PI/2;
  const bolts=[],laser=keep(new T.CylinderGeometry(.088,.076,3.2,8).rotateX(Math.PI/2)),red=plain(0xff3c38);
  const mines=sim.mines.map(m=>model('Thorn',m.x,m.y,m.s));
  const shockShape=keep(new T.TorusGeometry(1,.031,6,48));
  const flashShape=keep(new T.SphereGeometry(1,14,10));
  const shardShape=keep(new T.OctahedronGeometry(1));
  const hot=plain(new T.Color(4,1.52,.18));
  const sparks=keep(new T.InstancedMesh(shardShape,hot,16*18));
  sparks.frustumCulled=false;scene.add(sparks);
  const flashes=[];
  function drawBursts(){
    let count=0;
    while(flashes.length<sim.bursts.length){
      const glow=plain(new T.Color(3,1.1,.26),{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
      flashes.push([mesh(shockShape,glow,0,0,0),mesh(flashShape,glow,0,0,0)]);
    }
    flashes.forEach(([ring,core],i)=>{
      const p=sim.bursts[i];ring.visible=core.visible=!!p;
      if(!p)return;
      const f=p.age/.6;
      ring.position.set(p.x,p.y,-p.s);core.position.copy(ring.position);
      ring.scale.setScalar((.3+2.45*Math.sqrt(f))*p.size);
      ring.material.opacity=(1-f)**2;
      core.scale.setScalar(p.size*Math.max(0,1-2.8*f));
      for(let k=0;k<18;k++){
        const a=k*2.39996,z=(k-8.5)/9,r=Math.sqrt(1-z*z);
        dummy.position.set(r*Math.cos(a),r*Math.sin(a),z).multiplyScalar(p.size*(.42+f*(2+k%4))).add(ring.position);
        dummy.lookAt(ring.position);
        const w=p.size*.072*(1-f);
        dummy.scale.set(w,w,w*4);
        dummy.updateMatrix();sparks.setMatrixAt(count++,dummy.matrix);
      }
    });
    sparks.count=count;sparks.instanceMatrix.needsUpdate=true;
  }
  function draw(renderer,aspect){
    const {x,y,s,t,vx,vy}=sim;
    for(const o of landmarks)o.visible=(-o.position.z-s)<211;
    drawBursts();
    mines.forEach((o,i)=>{
      const m=sim.mines[i];o.visible=m.alive&&m.s-s<134&&m.s>s-6;
      o.rotation.set(t*.75,i+t*.94,.37);
    });
    craft.position.set(x,y,-s);
    craft.rotation.set(vy*.022,Math.PI/2-vx*.016,-vx*.031,'ZXY');
    exhaust.position.set(x-vx*.042,y-vy*.069,-s+2.78);
    exhaust.scale.z=(sim.boost>0?5:1.82)+.23*Math.sin(t*55);
    escort.position.set(-13+Math.cos(t)*2,4+Math.sin(t),-s-26);
    for(const [i,ship] of raiders.entries()){
      ship.visible=sim.raiders[i].s-s<154&&sim.raiders[i].life>0&&sim.raiders[i].s>s-3;
      ship.rotation.z=Math.sin(t+i)*.32;
    }
    gates.forEach(([a,b],i)=>{
      a.visible=b.visible=sim.gates[i].s-s<201;
      a.rotation.y=.2*t+i;
      b.material=sim.gates[i].taken?mint:gold;
    });
    while(bolts.length<sim.bolts.length)bolts.push(mesh(laser,mint,0,0,0));
    bolts.forEach((obj,i)=>{
      const q=sim.bolts[i];obj.visible=!!q;if(!q)return;
      obj.position.set(q.x,q.y,-q.s);
      obj.lookAt(q.x+q.dx,q.y+q.dy,-q.s-q.ds);
      obj.material=q.ds>0?mint:red;
    });
    cam.position.set(x*.94,y*.94+3.46,-s+10.8);
    cam.lookAt(x*.94,y*.94+.48,-s-28);
    cam.aspect=aspect;cam.fov=56+(sim.speed-24)*.35;cam.updateProjectionMatrix();
    dome.position.copy(cam.position);
    renderer.render(scene,cam);
  }
  return {sim,draw,dispose(){resources.forEach(o=>o.dispose());}};
}
