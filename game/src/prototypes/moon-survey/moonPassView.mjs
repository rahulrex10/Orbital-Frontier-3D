/** Source-backed visual scene, no renderer ownership. Authored template resources borrowed. */
export function makeMoonPassView(T,pass,{foundry,lumen}){
 if(!pass.sim||!foundry||!lumen)throw Error('choose route and load actual scene templates first');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,900),owned=new Set();
 scene.background=new T.Color(0x111c2b);scene.add(new T.HemisphereLight(0xd8e9e9,0x313147,1.45));
 const k=new T.DirectionalLight(0xffedcd,3.1);k.position.set(-12,25,10);scene.add(k);
 const model=(root,name,xyz,radius)=>{const src=root.getObjectByName(name);if(!src)throw Error('missing actual asset '+name);let g=new T.Group(),o=src.clone(true);g.add(o);g.updateMatrixWorld(true);const box=new T.Box3().setFromObject(o,true),center=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3());o.position.sub(center);if(radius)g.scale.setScalar(radius*2/Math.max(...sz.toArray()));g.position.set(...xyz);scene.add(g);return g;};
 const s=pass.sim,ship=model(foundry,'Kestrel',[0,0,0]);ship.scale.setScalar(.55);ship.rotation.y=Math.PI/2;
 const moons=s.wells.map((w,i)=>model(lumen,i?'P_LumenWarmMoon':'P_LumenColdMoon',[w.x,w.y,-w.s],w.r));
 const destination=model(lumen,'P_LumenObservatoryDisk',[6,-6,-360],24);destination.rotation.x=.13;
 const aperture=model(lumen,'P_LumenObservatoryAperture',[6,5,-360],13);aperture.rotation.y=0;
 const keep=o=>(owned.add(o),o);
 const gateGeometry=keep(new T.TorusGeometry(6.4,.12,6,48)),gateMaterial=keep(new T.MeshBasicMaterial({color:0xa2bfbb})),completed=keep(new T.MeshBasicMaterial({color:0xc99e61}));
 const gates=s.gates.map(g=>{const o=new T.Mesh(gateGeometry,gateMaterial);o.position.set(g.x,g.y,-g.s);scene.add(o);return o});
 // Charted waypoint path is not a predicted trajectory. Actual trail below records real player position.
 const pathGeometry=keep(new T.BufferGeometry().setFromPoints([new T.Vector3(0,0,0),...s.gates.map(g=>new T.Vector3(g.x,g.y,-g.s)),new T.Vector3(6,0,-335)]));
 const pathMaterial=keep(new T.LineDashedMaterial({color:0x7f9f9d,dashSize:2,gapSize:3,transparent:true,opacity:.65}));
 const path=new T.Line(pathGeometry,pathMaterial);path.computeLineDistances();scene.add(path);
 const trailGeo=keep(new T.BufferGeometry()),buf=new Float32Array(96*3);trailGeo.setAttribute('position',new T.BufferAttribute(buf,3));trailGeo.setDrawRange(0,0);
 const trail=new T.Line(trailGeo,keep(new T.LineBasicMaterial({color:0xc9b58f})));trail.frustumCulled=false;scene.add(trail);
 let samples=[],lastS=-Infinity,closed=false;
 return {scene,camera,ship,moons,gates,destination,draw(renderer,aspect=1,reduced=false){
  if(closed)return;
  const {x,y,s:z,vx,vy}=pass.sim;ship.position.set(x,y,-z);ship.rotation.y=Math.PI/2-Math.max(-.24,Math.min(.24,vx*.015));ship.rotation.z=reduced?0:Math.max(-.30,Math.min(.30,-vx*.02));
  if(z-lastS>=2){samples.push([x,y,-z]);if(samples.length>96)samples.shift();lastS=z;}
  samples.forEach((p,i)=>buf.set(p,i*3));trailGeo.attributes.position.needsUpdate=true;trailGeo.setDrawRange(0,samples.length);
  gates.forEach((g,i)=>{g.material=pass.sim.gates[i].taken?completed:gateMaterial;});
  camera.aspect=aspect>0?aspect:1;camera.fov=aspect<1?78:58;camera.updateProjectionMatrix();
  camera.position.set(x*.76,y*.65+6,-z+16);camera.lookAt(x*.80,y*.65,-z-22);
  renderer.render(scene,camera);
 },dispose(){if(closed)return;closed=true;scene.clear();for(const r of owned)try{r.dispose();}catch{}owned.clear();}};
}
