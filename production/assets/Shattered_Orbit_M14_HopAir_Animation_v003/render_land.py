import bpy,os
from mathutils import Vector
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'Verrin_HopAir_v003.blend'))
sc=bpy.context.scene;rig=bpy.data.objects['Vanguard'];rig.animation_data.action=bpy.data.actions['LandContact']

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

for frame in [9,28]:
 sc.frame_set(frame);rig.location=(0,.8,0);bpy.context.view_layer.update()
 dg=bpy.context.evaluated_depsgraph_get();ys=[]
 for o in bpy.data.objects:
  if o.type=='MESH' and not o.hide_render and o.name!='Plane':
   ev=o.evaluated_get(dg);m=ev.to_mesh();ys.extend((ev.matrix_world@v.co).z for v in m.vertices);ev.to_mesh_clear()
 rig.location.z=-min(ys);bpy.context.view_layer.update();sc.render.filepath=os.path.join(ROOT,f'land_frame_{frame:02d}.png');bpy.ops.render.render(write_still=True)
