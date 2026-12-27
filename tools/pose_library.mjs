// Sample the production solver into editable, in-place Blender actions.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Group,Quaternion,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {equipPilot} from '../game/src/wayfinder.js';

globalThis.self=globalThis;
// Only joint transforms are needed in Node, textures remain in the source blend.
globalThis.createImageBitmap=async()=>({width:512,height:512});
const buffer=readFileSync('web/vanguard.glb');
const data=buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.length);
const library={};
const fps=30;
async function sample(name,duration,params,loop=false){
  const {scene}=await new GLTFLoader().parseAsync(data,'');
  const model={group:new Group(),parts:{}};
  equipPilot(model,scene);
  const bones=[];
  scene.traverse(o=>{if(o.isBone)bones.push(o);});
  const start=scene.getObjectByName('Hips').position.clone();
  const frames=Math.round(fps*duration);
  const dt=duration/frames;
  const track=library[name]={};
  for(let i=-2*frames;i<=frames;i++){
    const u=loop?(i+2*frames)%frames/frames:Math.max(0,i/frames);
    const s={speed:0,meleeT:-1,deadT:-1,grounded:true,weapon:0,...params(u)};
    if(!loop&&i<0){s.meleeT=-1;s.finish=0;s.kick=0;s.deadT=-1;s.hurtT=0;}
    model.group.position.x-=(s.sideways||0)*s.speed*dt;
    model.group.position.z+=(s.forward??1)*s.speed*dt;
    model.animate(dt,{...s,distance:s.speed*dt});
    if(i<0)continue;
    for(const joint of bones){
      const q=joint.quaternion.clone();
      if(joint.name==='Hips'){
        const root=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-Math.PI).multiply(scene.quaternion);
        q.premultiply(root);
        const p=joint.position.clone().applyQuaternion(root).sub(start);
        p.y+=scene.position.y;
        (track['Hips.location']??=[]).push(p.toArray());
      }
      const key=joint.name+'.rotation_quaternion';
      const samples=track[key]??=[];
      const v=[q.w,q.x,q.y,q.z];
      const prev=samples.at(-1);
      samples.push(prev&&v.reduce((sum,x,j)=>sum+x*prev[j],0)<0?v.map(x=>-x):v);
    }
  }
  for(const [key,values] of Object.entries(track)){
    if(loop){
      for(let i=1;i<=3;i++){
        const k=values.length-i;
        values[k]=values[k].map((x,j)=>x+(values[0][j]-x)*(4-i)/3);
      }
    }
    if(values.every(row=>row.every((n,i)=>Math.abs(n-(key.endsWith('quaternion')&&!i?1:0))<1e-6)))delete track[key];
  }
}
await sample('Guard',2.5,()=>({}),true);
for(const [i,name] of ['Front','FrontRight','Right','BackRight','Back','BackLeft','Left','FrontLeft'].entries()){
  const a=i*Math.PI/4;
  const speed=5.55;
  const stride=2.82;
  await sample('Jog'+name,stride/speed,()=>({speed,forward:Math.cos(a),sideways:-Math.sin(a)}),true);
}
await sample('Sprint',3.66/10,()=>({speed:10,forward:1}),true);
await sample('Dash',.28,u=>({grounded:true,dashing:u<.78,speed:14*(1-u),forward:1}));
await sample('Walk',1.49/1.6,()=>({speed:1.6,forward:1}),true);
await sample('JetBoots',1.6,()=>({grounded:false,jetting:true,speed:11}),true);
await sample('BraceAndFire',.86,u=>({ads:true,aiming:true,kick:u>.24?Math.exp(-16*(u-.24)):0}));
for(let combo=0;combo<3;combo++)await sample(['DrawCut','ReturnCut','OrbitCut'][combo],combo===2?.46:.4,
  u=>({weapon:2,combo,meleeT:u}));
await sample('RisingKick',1,u=>({weapon:2,combo:1,finish:u,meleeT:Math.min(1,Math.max(0,(u-.425)/.48))}));
await sample('Stagger',.46,u=>({hurtT:(1-u)**2,hitSide:1}));
await sample('Fall',.72,u=>({deadT:u*.72}));
mkdirSync('build/vanguard',{recursive:true});
writeFileSync('build/vanguard/actions.json',JSON.stringify({fps,library}));
console.log(Object.keys(library).length,'sampled actions');
