"""Original analytic/contact-aware locomotion keyframes authored in Blender on preserved 59-bone Verrin.
No source mesh/skin/rest transforms or previous animation bytes edited."""
import bpy,os,math,json
from mathutils import Vector,Euler
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'source','Verrin_HopAir_v003.blend'))
sc=bpy.context.scene;rig=bpy.data.objects['Vanguard'];bones=rig.pose.bones;sc.render.fps=50
rest={b.name:[list(r) for r in b.bone.matrix_local] for b in bones}
def rig_rot(name,x=0,y=0,z=0):
 b=bones[name];b.rotation_mode='QUATERNION';b.rotation_quaternion=Euler((x,y,z),'XYZ').to_quaternion()
def deg(name,x=0,y=0,z=0):rig_rot(name,*[math.radians(v) for v in (x,y,z)])
def reset():
 for b in bones:b.rotation_mode='QUATERNION';b.location=(0,0,0);b.rotation_quaternion=(1,0,0,0);b.scale=(1,1,1)
def leg_solve(side,forward,ankle_z,hip_delta):
 # Exact rig rest lengths in sagittal Y/Z plane. Bone local X is rig world X.
 u=bones['Shin'+side].bone.head_local-bones['Thigh'+side].bone.head_local
 v=bones['Foot'+side].bone.head_local-bones['Shin'+side].bone.head_local
 a1=math.atan2(u.y,-u.z);a2=math.atan2(v.y,-v.z);l1=math.hypot(u.y,u.z);l2=math.hypot(v.y,v.z)
 dz=ankle_z-(bones['Thigh'+side].bone.head_local.z+hip_delta);r=math.hypot(forward,dz);r0=r
 r=min(l1+l2-1e-5,max(abs(l1-l2)+1e-5,r));th=math.atan2(forward,-dz)
 c1=math.acos(max(-1,min(1,(l1*l1+r*r-l2*l2)/(2*l1*r))))
 c2=math.acos(max(-1,min(1,(l2*l2+r*r-l1*l1)/(2*l2*r))))
 aa=th+c1-a1;bb=th-c2-(a2+aa)
 rig_rot('Thigh'+side,aa);rig_rot('Shin'+side,bb);rig_rot('Foot'+side,-aa-bb)
 return abs(r0-r)
def smooth(x):return x*x*(3-2*x)
def cycle(mode,phase):
 if mode=='Run':speed=4.2;period=.60;stance=.22;direction=1;lift=.245;hip0=-.145
 else:speed=2.1;period=.96;stance=.40;direction=1 if mode=='WalkForward' else -1;lift=.12;hip0=-.125
 front=speed*stance/2
 targets=[]
 for side,shift in [('L',0),('R',.5)]:
  time=((phase+shift)%1)*period
  if time<stance:z=direction*(front-speed*time);height=.094;planted=True
  else:u=(time-stance)/(period-stance);z=direction*(-front+2*front*smooth(u));height=.094+lift*math.sin(math.pi*u);planted=False
  targets.append((side,z,height,planted))
 flight=not any(x[3] for x in targets);hip=hip0+(.025 if flight and mode=='Run' else 0)
 reset();bones['Hips'].location.y=hip;clamp_errors=[]
 for side,z,h,plant in targets:clamp_errors.append(leg_solve(side,z,h,hip))
 swing=math.cos(2*math.pi*phase)
 if mode=='Run':
  deg('Spine',-7,0,0);deg('Spine1',-4,0,0);deg('Chest',-3,5*swing,0);deg('Head',8,0,0)
  deg('UpperArmL',-38*swing,0,-3);deg('UpperArmR',38*swing,0,3);deg('ForearmL',38+7*swing);deg('ForearmR',38-7*swing);deg('Silk0',22+5*swing);deg('Silk1',8+3*swing)
 else:
  sign=-1 if mode=='WalkForward' else 1
  deg('Spine',-3 if mode=='WalkForward' else 2,0,0);deg('Chest',-1 if mode=='WalkForward' else 1,3*swing,0);deg('UpperArmL',sign*18*swing,0,-4);deg('UpperArmR',-sign*18*swing,0,4);deg('ForearmL',24);deg('ForearmR',24);deg('Silk0',10+4*swing);deg('Silk1',4)
 bpy.context.view_layer.update()
 proof=[]
 for side,z,h,plant in targets:
  q=bones['Foot'+side].head;proof.append({'side':side,'target_y':z,'target_z':h,'actual_y':q.y,'actual_z':q.z,'planted':plant,'error_m':math.hypot(q.y-z,q.z-h)})
 return {'phase':phase,'hip_z':hip,'targets':proof,'reach_clamp':max(clamp_errors)}
reports={}
for mode,frames in [('Run',30),('Backpedal',48),('WalkForward',48)]:
 a=bpy.data.actions.new(mode);a.use_fake_user=True;rig.animation_data.action=a;res=[]
 for i in range(frames+1):
  sc.frame_set(i+1);res.append(cycle(mode,i/frames))
  for b in bones:
   for path in ['location','rotation_quaternion','scale']:b.keyframe_insert(data_path=path,frame=i+1,group=b.name)
 for f in a.fcurves:
  for k in f.keyframe_points:k.interpolation='LINEAR'
 reports[mode]=res
assert all([list(r) for r in b.bone.matrix_local]==rest[b.name] for b in bones)
rig.animation_data.action=bpy.data.actions['Run'];sc.frame_set(1);bpy.context.view_layer.update()
bpy.ops.object.select_all(action='DESELECT')
for o in [o for o in bpy.data.objects if o.type=='MESH']+[rig]:o.hide_set(False);o.hide_render=False;o.hide_viewport=False;o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'Verrin_Locomotion_BlenderExport.glb'),use_selection=True,export_animations=True,export_animation_mode='ACTIONS')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'Verrin_Locomotion_v004.blend'),compress=True)
with open(os.path.join(ROOT,'authored_contact.json'),'w') as f:json.dump(reports,f,indent=2)
# Contact pose actual Blender sample frames, no compositing motion or external AI motion.
for n in ['Helmet','Sabre','Sidearm']:
 if bpy.data.objects.get(n):bpy.data.objects[n].hide_render=True
sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=4;sc.render.resolution_x=420;sc.render.resolution_y=500;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
w=bpy.data.worlds.new('LocomotionStudio');w.color=(.045,.055,.07);sc.world=w;sc.view_settings.view_transform='AgX'
def light(name,pos,power,col,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=col;d.size=size;o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(3,4,5),500,(1,.92,.82),4);light('Fill',(-3,3,3),350,(.81,.92,1),3);light('Rim',(0,-4,3),400,(.96,.98,1),3)
floor=bpy.data.materials.new('StudioFloor');floor.diffuse_color=(.065,.075,.09,1);bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.015));bpy.context.object.data.materials.append(floor)
cd=bpy.data.cameras.new('PoseCam');cam=bpy.data.objects.new('PoseCam',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.type='ORTHO';cd.ortho_scale=2.85;cam.location=(4,2.15,1.85);cam.rotation_euler=(Vector((0,0,1.04))-cam.location).to_track_quat('-Z','Y').to_euler()
for mode,seq in [('Walk',[1,9]),('Run',[1,9,17,25]),('Backpedal',[1,13,25,37]),('WalkForward',[1,13,25,37]),('Turn',[1,13])]:
 rig.animation_data.action=bpy.data.actions[mode]
 for frame in seq:
  sc.frame_set(frame);rig.location=(0,0,0);bpy.context.view_layer.update()
  dg=bpy.context.evaluated_depsgraph_get();ys=[]
  for o in bpy.data.objects:
   if o.type=='MESH' and not o.hide_render and o.name!='Plane':
    ev=o.evaluated_get(dg);m=ev.to_mesh();ys.extend((ev.matrix_world@v.co).z for v in m.vertices);ev.to_mesh_clear()
  # Preview actual contact rather than floating sole; runtime uses measured table and distinguishes run flight.
  rig.location.z=max(-.035,-min(ys));bpy.context.view_layer.update();sc.render.filepath=os.path.join(ROOT,f'{mode}_{frame:02d}.png');bpy.ops.render.render(write_still=True)
