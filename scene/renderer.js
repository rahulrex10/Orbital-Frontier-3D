// Blender uses Z up. glTF converts that to Y up. The camera faces down -Z.
// All world positions are in arena units, the ship models use their own local scale.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const canvas = document.querySelector('#world');
const loading = document.querySelector('#loading');
const fleet=['Finch','Meridian','Pathfinder'];
const regions=['Sunstone','Nocturne','Lumen'];
const crew=['Verrin','Jora','Cael','Lira','Astronomer','Taro'];
const palette=[
  [0x120f36,0xbd4a55,0xffbc51,0xffde93,0xc34134],
  [0x070d26,0x464393,0xf6a0b5,0xb167ff,0x4b54b4],
  [0x05152d,0x166576,0x88f9da,0x34ffdb,0x116570]
];
const scene = new T.Scene();
scene.fog=new T.Fog(0x3b2560,1300,1950);
const cam = new T.OrthographicCamera(-480,480,240,-240,1,3000);
cam.position.z=1200;
const light=new T.DirectionalLight(0xffefdb,3.6);
light.position.set(4,7,4);
const rim=new T.DirectionalLight(0x8edaff,4.5);
rim.position.set(-4,2,-5);
scene.add(light,rim,new T.HemisphereLight(0xd8eeff,0x966bb1,1.85));
const colors=palette.map(row=>row.map(c=>new T.Color(c)));
const time={value:0};
const uniforms = {time,night:{value:colors[0][0]},middle:{value:colors[0][1]},sun:{value:colors[0][2]},surface:{value:colors[0][4]}};
const noise=`
float hash(vec2 a){
 vec3 p=fract(vec3(a.xyx)*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fb(vec2 p){
 return .5*n(p)+.24*n(p*2.07)+.13*n(p*4.2)+.08*n(p*9.)+.05*n(p*18.);
}
`;
const sky=new T.Mesh(new T.PlaneGeometry(980,500),new T.ShaderMaterial({
 uniforms,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform vec3 night,middle,sun; uniform float time;
 ${noise}
 void main(){
 vec2 p=vec2(2.,1.)*v;
 float mist=fb(p*vec2(4.,6.)+vec2(time*.003,0.));
 float fog=pow(max(0.,1.-abs(v.y-.16-v.x*.24+mist*.3)*1.3),4.);
 vec3 c=mix(night,middle,fog*(.3+mist));
 float light=length(p-vec2(1.59,.24));
 c+=sun*(.042/(.05+light*light*3.)+pow(max(0.,1.-light),5.)*.38);
 c+=middle*pow(mist,4.)*.62;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
}));
sky.position.z=-1450;
scene.add(sky);
const planet=new T.Mesh(new T.SphereGeometry(1,80,48),new T.ShaderMaterial({
 uniforms,vertexShader:`varying vec3 N; varying vec3 P;void main(){N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 N;varying vec3 P;uniform vec3 surface,sun,night;
 ${noise}
 void main(){
 vec3 nn=normalize(N);
 vec2 p=vec2(P.x+.26*P.z,P.y-.16*P.x);
 float zone=fb(p*vec2(4.,16.));
 float storm=fb(p*vec2(7.,31.)+zone*1.4);
 float s=smoothstep(.12,.78,storm);
 float l=dot(nn,normalize(vec3(.78,.5,-.31)));
 float rim=pow(1.-max(0.,nn.z),2.);
 float a=pow(max(l+.17,0.),1.5);
 vec3 albedo=mix(surface,sun,s*s);
 vec3 c=mix(night*.61,albedo,a+.075)+sun*rim*(.16+max(0.,l)*2.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
}));
scene.add(planet);
const rings=new T.Group();
for(const [r,w,opacity] of [[1.26,.025,.55],[1.32,.12,.24],[1.47,.01,.59],[1.51,.035,.45]]){
 const band=new T.Mesh(new T.RingGeometry(r,r+w,192),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity,depthWrite:false}));
 rings.add(band);
}
rings.rotation.order='ZXY';rings.rotation.set(1.32,0,.29);
scene.add(rings);

const stars=new T.BufferGeometry(),points=[];
let seed=137;
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
for(let i=0;i<1600;i++)points.push((random()-.5)*1200,(random()-.5)*600,-1000-random()*400);
stars.setAttribute('position',new T.Float32BufferAttribute(points,3));
const field=new T.Points(stars,new T.PointsMaterial({size:1.25,opacity:.7,transparent:true,color:0xffedd9}));
scene.add(field);

const templates={}, instances=new Map();
let renderer,previous,dirty=true;
function resize(){
 const portrait=innerHeight>innerWidth;
 const width=Math.min(Math.max(innerWidth,innerHeight),2*Math.min(innerWidth,innerHeight));
 const pixels=Math.min(Math.round(width*devicePixelRatio),1440);
 renderer.setSize(pixels,Math.round(pixels/2),false);
 canvas.style.width=width+'px';
 canvas.style.height=width/2+'px';
 canvas.style.transform='translate(-50%,-50%) rotate('+(portrait?90:0)+'deg)';
 dirty=true;
}
// Shared geometry and materials. The pool is bounded by the named scene slots.
function place(slot,name,x,y,z,scale,pitch,yaw=0,roll=0){
 const key=slot+name;
 let o=instances.get(key);
 if(!o){
   o=templates[name].clone();
   scene.add(o);instances.set(key,o);
 }
 o.visible=true;
 o.position.set(x-480,240-y,z);
 o.scale.setScalar(scale);
 o.rotation.order='ZXY';
 o.rotation.set(pitch,yaw,roll);
 return o;
}
function jets(o){
 const jets=[];
 for(const z of [0,-.776,.776]){
   const nozzle=new T.Group();
   nozzle.position.set(-2.22,z===0?.08:.24,z);
   for(const k of [0,1]){
     const tail=new T.Mesh(new T.ConeGeometry(k?.14:.25,1,10),
       new T.MeshBasicMaterial({color:k?0xeaffff:0x19d5ff,transparent:true,opacity:k?.98:.53,blending:T.AdditiveBlending,depthWrite:false}));
     tail.rotation.z=Math.PI/2;tail.position.x=-.5;
     nozzle.add(tail);
   }
   jets.push(nozzle);o.add(nozzle);
 }
 return jets;
}

function draw(data){
 if(!dirty&&previous===data)return;
 previous=data;dirty=false;
 const state=JSON.parse(data);
 const {view,sky:id,clock:t,frame,mission:m,f}=state;
 time.value=t;
 const c=colors[id];
 uniforms.night.value=c[0];uniforms.middle.value=c[1];uniforms.sun.value=c[2];uniforms.surface.value=c[4];
 scene.fog.color.copy(c[1]).multiplyScalar(.6);
 const flight=!!f, brief=view==='brief', front=view==='home'||view==='hangar';
 for(const o of instances.values())o.visible=false;
 const pan=flight?(f.x-480)*.036:Math.sin(t*.14)*9;
 const dy=flight?(f.y-240)*.03:0;
 field.position.x=-pan*.38;
 const radius=flight?135:179;
 planet.position.set((flight?285:220)-pan,135+dy,-820);
 planet.scale.setScalar(radius);planet.rotation.y=t*.025;
 rings.position.copy(planet.position);rings.scale.setScalar(radius);
 for(const band of rings.children)band.material.color.copy(c[2]);
 // Distant, non-colliding scenery. Parallax depends on player position.
 for(let j=0;j<3;j++){
   const x=[42,424,901][j]-pan*(1+j*.37);
   const y=[427,492,396][j]+dy*1.8+Math.sin(j+t*.24)*4;
   const size=[18,12,23][j];
   place('district'+j,regions[id],x,y,-560+j*46,size,.28,-.3+j*.57);
 }
 if(front){
   place('arch','Guardian',695,244,-165,80,1.31,t*.075,.26);
   const turn=state.spin+.44+.13*Math.sin(t*.48);
   place('hangar',fleet[frame],675,226+4*Math.sin(t*1.3),95,83,.46+.08*Math.sin(t*.57),turn,.11);
 }else if(brief){
   const name=['Guardian','Finch','Atlas','Meridian','Patrol','Skiff','Guardian','Finch','Lumen','Skiff','Guardian','Pathfinder'][m];
   const actor=state.actor;
   if(actor>=0)place('actor',crew[actor],479,199,70,106,.05,-.31+.12*Math.sin(t),0);
   else place('subject',name,485,190,0,name==='Lumen'?19:54,name==='Guardian'?1.25:.43,t*.21+.54,.1);
   if(actor<0&&m===2)place('escort','Finch',710,238,100,30,.5,.63,.15);
 }
 if(flight){
   const moon=place('primary','Moon',f.mx,f.my,0,52,.45,t*.1);
   moon.rotation.z=t*.04;
   // Physics coordinates are projected orthographically. Roll and pitch animate
   // about the simulation center, leaving the collision envelope unchanged.
   const player=place('player',fleet[f.frame],f.x,f.y,90,5.8,1.31+f.bank,0,-f.angle);
   const engines=player.userData.engines??=jets(player);
   for(const nozzle of engines){
     nozzle.visible=f.burn||f.boost>0;
     nozzle.scale.x=2+.23*Math.sin(t*75)+Math.max(f.boost,0)*19;
   }
   if(f.gate)place('gate','Guardian',f.gx,f.gy,5,17.2,1.42,t*.52);
   if(f.rescue)place('rescue','Skiff',f.gx,f.gy,5,7,1.05,t*.17);
   if(f.enemy)place('enemy','Patrol',f.dx,f.dy,49,6.8,1.2,0,-Math.atan2(f.y-f.dy,f.x-f.dx));
   if(f.escort)place('cargo','Atlas',f.ax,f.ay,24,8,1.19,0,-f.heading);
   for(const [i,x,y] of f.others)place('lane'+i,m===9?'Skiff':'Guardian',x,y,6,m===9?7:10,1.35,t*.18);
 }
 renderer.render(scene,cam);
}
async function boot(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.24;
 renderer.outputColorSpace=T.SRGBColorSpace;
 // A chunked debris field uses a single instanced draw.
 const pebbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
  new T.MeshStandardMaterial({color:0x766098,roughness:.86}),84);
 const pebble=new T.Object3D();
 for(let i=0;i<84;i++){
   const x=random()*1140-570;
   pebble.position.set(x,-190+Math.sin(x*.006)*41+random()*67,-140-random()*385);
   pebble.rotation.set(random()*4,random()*4,random()*3);
   pebble.scale.setScalar(1+random()**4*10);
   pebble.updateMatrix();
   pebbles.setMatrixAt(i,pebble.matrix);
 }
 scene.add(pebbles);
 const model=await new GLTFLoader().loadAsync('frontier.glb');
 for(const name of [...fleet,...regions,...crew,'Skiff','Atlas','Patrol','Moon','Guardian']){
   const object=model.scene.getObjectByName(name);
   if(!object)throw Error('Missing model '+name);
   templates[name]=object;
   object.traverse(o=>{
     if(o.isMesh){o.material.side=T.DoubleSide;o.material.metalness=Math.min(.52,o.material.metalness);}
   });
 }
 window.installFlightPause=handler=>{
   window.addEventListener('flightpause',handler);
   window.addEventListener('blur',handler);
 };
 window.renderFlight=draw;
 resize();
 window.addEventListener('resize',resize);
 canvas.addEventListener('webglcontextrestored',()=>{dirty=true;});
 loading.remove();
 const app=document.createElement('script');app.src='flutter_bootstrap.js';document.body.appendChild(app);
}
boot().catch(e=>{loading.textContent='3D scene unavailable • '+e.message;console.error(e);});
