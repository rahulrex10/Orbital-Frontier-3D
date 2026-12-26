"""Studio render from the exported runtime model, without touch-up."""
import bpy as b
from pathlib import Path
from mathutils import Vector
import os
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(Path('web/wayfinder.glb').resolve()))
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=int(os.getenv('SAMPLES','8'))
s.cycles.use_denoising=False
s.cycles.max_bounces=3
s.render.resolution_x=1200;s.render.resolution_y=1040
s.render.resolution_percentage=int(os.getenv('SIZE','60'))
s.world=b.data.worlds.new('bounce');s.world.color=(.28,.33,.48)
s.view_settings.look='AgX - Medium High Contrast'
root=b.data.objects['Root']
for part in s.objects:
    if part!=root and part not in root.children_recursive:part.hide_render=True
def pose(key,x=0,y=0,z=0):
    a=b.data.objects[key];a.rotation_mode='XYZ';a.rotation_euler=(x,y,z)
pose('Root',0,0,-.09)
pose('Torso',.12,-.1,-.07)
pose('Head',-.08,.09,.2)
pose('HipL',.38,-.28,0)
pose('HipR',-.32,.27,0)
pose('KneeL',-.71)
pose('KneeR',-.52)
pose('ShoulderR',1.33,.03,.59)
pose('ElbowR',.32)
pose('ShoulderL',-.18,-.83,.21)
pose('ElbowL',.33)
pose('Sabre',.03,-.26)
for i in range(5):pose('Tail'+str(i),.26 if i==0 else -.15,.15,-.96 if i==0 else -.11)
b.ops.object.camera_add(location=(.78,5.35,2.52))
cam=b.context.object;s.camera=cam;cam.data.lens=49
cam.rotation_euler=(Vector((.37,0,.92))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=62
b.ops.mesh.primitive_plane_add(size=55,location=(0,-2.6,1),rotation=(1.5708,0,0))
mat=b.data.materials.new('Studio wall')
mat.diffuse_color=(.02,.04,.084,1)
b.context.object.data.materials.append(mat)
for loc,power,color,size in [((-2.7,3.4,4.5),350,(1,.84,.64),2.4),((2.4,-1,2.8),440,(.33,.68,1),1.9),((1.8,2.8,.7),115,(.46,.64,1),2.6),((-2,-1.4,2),200,(1,.49,.18),1.2)]:
    b.ops.object.light_add(type='AREA',location=loc)
    light=b.context.object;light.data.energy=power;light.data.color=color;light.data.size=size
    light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
s.render.filepath=os.getenv('OUT',str(Path('docs/verrin.png').resolve()))
b.ops.render.render(write_still=True)
