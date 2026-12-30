"""Actual original rig posed with measured runtime stair joint values on actual M14 stair geometry."""
import bpy,os,json
from mathutils import Vector,Quaternion
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'../verrin_character_v003/Verrin_v003.blend'));sc=bpy.context.scene;rig=bpy.data.objects['Vanguard'];rig.animation_data.action=None
for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.location=(0,0,0);b.rotation_quaternion=(1,0,0,0);b.scale=(1,1,1)
for n in ['Helmet','Sabre','Sidearm']:
 if bpy.data.objects.get(n):bpy.data.objects[n].hide_render=True
# True authored M14 actual visual stair kit, not a stylized fake platform.
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'fixture/assets/m14_choir_lower_route_additive_visual.glb'))
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=4;sc.render.resolution_x=690;sc.render.resolution_y=510;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';w=bpy.data.worlds.new('ChoirStairStudio');w.color=(.07,.09,.12);sc.world=w;sc.view_settings.view_transform='AgX'
def light(name,pos,power,col,size,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=col;d.size=size;o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
rows=json.load(open(os.path.join(ROOT,'stair-preview.json')))
center=(3,-13.5,.7);light('Key',(6,-14,6),800,(1,.92,.82),4,center);light('Fill',(0,-11,4),650,(.81,.92,1),4,center);light('Rim',(4,-18,5),700,(.96,.98,1),3,center)
cd=bpy.data.cameras.new('PoseCam');cam=bpy.data.objects.new('PoseCam',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.type='ORTHO';cd.ortho_scale=3.7
for i,r in enumerate(rows):
 if i not in (0,2): continue
 x,y,z=r['hero'];rig.location=(x,-z,y);rig.rotation_euler=(0,0,r['rotationY'])
 for n,v in r['bones'].items():
  b=rig.pose.bones.get(n)
  if not b:continue
  q=v['quaternion'];b.rotation_quaternion=Quaternion((q[3],q[0],q[1],q[2]))
  if n=='Hips':b.location.y=v['position'][1]-.93900001049
 bpy.context.view_layer.update()
 c=Vector((x,-z,y+.85));cam.location=c+Vector((4.2,1.65,2));cam.rotation_euler=(c-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=os.path.join(ROOT,f'Stair_{r["direction"]}_{i}.png');bpy.ops.render.render(write_still=True)
