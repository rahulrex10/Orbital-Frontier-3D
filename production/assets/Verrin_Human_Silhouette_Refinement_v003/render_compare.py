import bpy,math
from mathutils import Vector,Quaternion
from pathlib import Path
P=Path(__file__).resolve().parent
for label,f in [('v002',P/'source/Verrin_v002.blend'),('v003',P/'Verrin_v003.blend')]:
 if label=='v002' and (P/'v002_Full.png').exists() and (P/'v002_Face.png').exists():continue
 bpy.ops.wm.open_mainfile(filepath=str(f));sc=bpy.context.scene;rig=bpy.data.objects['Vanguard']
 # Same source pose, lights, camera and scarf drape in both renders.
 rig.animation_data.action=None;sc.frame_set(1)
 for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
 for n,d in [('Silk0',55),('Silk1',10),('Silk2',5),('Silk3',7),('Silk4',3)]:
  b=rig.pose.bones[n];axis=b.bone.matrix_local.to_quaternion().inverted()@Vector((1,0,0));b.rotation_quaternion=Quaternion(axis,math.radians(d))
 bpy.context.view_layer.update()
 for n in ['Helmet','Sabre','Sidearm']:bpy.data.objects[n].hide_render=True
 sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.render.resolution_percentage=100
 sc.world=bpy.data.worlds.new('StudioWorld');sc.world.color=(.05,.055,.065);sc.view_settings.view_transform='AgX'
 def light(name,loc,power,size,col):
  d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;d.color=col;o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
 light('Key',(3,4,5),500,4,(1,.92,.82));light('Fill',(-3,3,3),350,3,(.81,.92,1));light('Rim',(0,-4,3),400,3,(.96,.98,1))
 floor=bpy.data.materials.new('StudioFloor');floor.diffuse_color=(.035,.047,.055,1)
 bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.02));bpy.context.object.data.materials.append(floor)
 cd=bpy.data.cameras.new('StudioCamera');cam=bpy.data.objects.new('StudioCamera',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.type='ORTHO'
 def draw(name,pos,target,scale,w,h):
  cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.filepath=str(P/(label+'_'+name+'.png'));bpy.ops.render.render(write_still=True)
 draw('Full',(2,4,1.12),(0,0,.92),2.08,600,810)
 draw('Face',(2.4,4,1.73),(0,0,1.61),.78,600,600)
 if label=='v003':
  draw('Side',(4,0,1.12),(0,0,.92),2.08,540,810)
  draw('Front',(0,4,1.12),(0,0,.92),2.08,540,810)
