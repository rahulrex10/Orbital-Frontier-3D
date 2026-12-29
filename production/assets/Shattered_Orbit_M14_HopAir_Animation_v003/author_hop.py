"""Original keyframed noncombat 0.48-second hop on preserved Verrin v002 rig.
No external motion, rig edits, mesh changes or copy of another character."""
import bpy,os,math,json
from mathutils import Vector,Euler
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'source','Verrin_v002.blend'))
sc=bpy.context.scene;rig=bpy.data.objects['Vanguard'];bones=rig.pose.bones
def capture(name,frame):
 rig.animation_data.action=bpy.data.actions[name];sc.frame_set(frame);bpy.context.view_layer.update()
 return {b.name:(b.location.copy(),b.rotation_quaternion.copy(),b.scale.copy()) for b in bones}
start=capture('Idle',1);end=capture('LandContact',1);rest={b.name:[list(row) for row in b.bone.matrix_local] for b in bones}
# Angles are local to preserved all-Z-up bone bases: X controls sagittal flexion; Z gives lateral balance.
# Positive thigh X lifts forward, negative shin X bends back. Asymmetry follows real running stride.
poses={
 3:{'Hips':(-3,0,0),'Spine':(-3,0,0),'Chest':(-3,4,0),'ThighL':(26,0,-3),'ShinL':(-37,0,0),'FootL':(8,0,0),'ThighR':(-10,0,3),'ShinR':(-26,0,0),'FootR':(10,0,0),'UpperArmL':(-18,0,-5),'ForearmL':(23,0,0),'UpperArmR':(22,0,5),'ForearmR':(34,0,0),'Silk0':(16,0,0),'Silk1':(7,0,0)},
 6:{'Hips':(-4,0,0),'Spine':(-4,0,0),'Chest':(-4,4,0),'Head':(5,0,0),'ThighL':(40,0,-4),'ShinL':(-66,0,0),'FootL':(18,0,0),'ThighR':(12,0,4),'ShinR':(-52,0,0),'FootR':(16,0,0),'UpperArmL':(-18,0,-7),'ForearmL':(42,0,0),'UpperArmR':(25,0,7),'ForearmR':(41,0,0),'Silk0':(28,0,0),'Silk1':(9,0,0),'Silk2':(4,0,0)},
 9:{'Hips':(-3,0,0),'Spine':(-3,0,0),'Chest':(-2,2,0),'Head':(3,0,0),'ThighL':(28,0,-3),'ShinL':(-38,0,0),'FootL':(12,0,0),'ThighR':(17,0,3),'ShinR':(-36,0,0),'FootR':(13,0,0),'UpperArmL':(-7,0,-4),'ForearmL':(23,0,0),'UpperArmR':(16,0,4),'ForearmR':(25,0,0),'Silk0':(19,0,0),'Silk1':(5,0,0)},
 11:{'Hips':(-1,0,0),'Spine':(-1,0,0),'Chest':(-1,0,0),'ThighL':(15,0,-1),'ShinL':(-21,0,0),'FootL':(4,0,0),'ThighR':(12,0,1),'ShinR':(-20,0,0),'FootR':(4,0,0),'UpperArmL':(3,0,-2),'ForearmL':(13,0,0),'UpperArmR':(6,0,2),'ForearmR':(14,0,0),'Silk0':(8,0,0),'Silk1':(3,0,0)}}
rig.animation_data.action=None
action=bpy.data.actions.new('HopAir');action.use_fake_user=True;rig.animation_data.action=action
# 25fps * 12 frame intervals = .48 seconds. Prior clips stay in source; this export's new clip only is appended later.
sc.render.fps=25;sc.frame_start=1;sc.frame_end=13
for frame in [1,3,6,9,11,13]:
 sc.frame_set(frame)
 vals=start if frame==1 else end if frame==13 else None
 for b in bones:
  b.rotation_mode='QUATERNION'
  if vals:
   b.location,b.rotation_quaternion,b.scale=vals[b.name]
  else:
   b.location=(0,0,0);b.scale=(1,1,1);b.rotation_quaternion=Euler(tuple(math.radians(x) for x in poses[frame].get(b.name,(0,0,0))),'XYZ').to_quaternion()
   if b.name=='Hips':b.location.y={3:.005,6:.015,9:.035,11:.06}[frame]
  for channel in ['location','rotation_quaternion','scale']:b.keyframe_insert(data_path=channel,frame=frame,group=b.name)
for fc in action.fcurves:
 for k in fc.keyframe_points:k.interpolation='LINEAR'
assert all([list(row) for row in b.bone.matrix_local]==rest[b.name] for b in bones)
# Export exact candidate authoring rig, preserving original archive separately. Only HopAir animation will be transplanted.
sc.frame_set(1);rig.location=(0,0,0);bpy.context.view_layer.update()
bpy.ops.object.select_all(action='DESELECT')
for o in [o for o in bpy.data.objects if o.type=='MESH']+[rig]:o.hide_set(False);o.hide_render=False;o.hide_viewport=False;o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'Verrin_HopAir_BlenderExport.glb'),use_selection=True,export_animations=True,export_animation_mode='ACTIONS')
rig.animation_data.action=action;sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'Verrin_HopAir_v003.blend'),compress=True)
# Actual studio contact sheet: source model poses plus same root arc, no fabricated frames or effects.
for n in ['Helmet','Sabre','Sidearm']:
 if bpy.data.objects.get(n):bpy.data.objects[n].hide_render=True
sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=4
sc.render.resolution_x=420;sc.render.resolution_y=500;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
w=bpy.data.worlds.new('PoseStudio');w.color=(.045,.055,.07);sc.world=w;sc.view_settings.view_transform='AgX'
def light(name,pos,power,col,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=col;d.size=size;o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,.4,1))-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(3,4,5),500,(1,.92,.82),4);light('Fill',(-3,3,3),350,(.81,.92,1),3);light('Rim',(0,-4,3),400,(.96,.98,1),3)
floor=bpy.data.materials.new('StudioFloor');floor.diffuse_color=(.065,.075,.09,1);bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.015));bpy.context.object.data.materials.append(floor)
cd=bpy.data.cameras.new('PoseCam');cam=bpy.data.objects.new('PoseCam',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.type='ORTHO';cd.ortho_scale=2.62;cam.location=(4,2.15,1.85);cam.rotation_euler=(Vector((0,.35,1.04))-cam.location).to_track_quat('-Z','Y').to_euler()
for frame in [1,3,6,9,11,13]:
 sc.frame_set(frame);u=(frame-1)/12;rig.location=(0,.8*u,.24*4*u*(1-u)-.079*max(0,(u-.7)/.3));bpy.context.view_layer.update()
 sc.render.filepath=os.path.join(ROOT,f'hop_frame_{frame:02d}.png');bpy.ops.render.render(write_still=True)
