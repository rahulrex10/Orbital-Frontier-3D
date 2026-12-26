"""Blender studio render of the actual individually packaged game assets."""
import bpy as b
from mathutils import Vector, Euler
from math import pi
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.world=b.data.worlds.new('Soft studio')
scene.world.color=(.31,.34,.48)
scene.render.engine='CYCLES'
scene.cycles.samples=28
scene.cycles.use_denoising=False
scene.cycles.max_bounces=3
scene.render.resolution_x=1680
scene.render.resolution_y=1120
scene.view_settings.look='AgX - Medium High Contrast'
b.ops.object.camera_add(location=(0,0,35))
cam=b.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=26
def place(name,x,y,span,angle=(.85,-.23,-2.64)):
    b.ops.object.select_all(action='DESELECT')
    b.ops.import_scene.gltf(filepath=str(Path('build/parts',name+'.glb').resolve()))
    o=next(a for a in b.context.selected_objects if not a.parent)
    o.rotation_mode='XYZ'
    o.rotation_euler=angle
    b.context.view_layer.update()
    points=[obj.matrix_world@Vector(p) for obj in [o,*o.children_recursive] if obj.type=='MESH' for p in obj.bound_box]
    lo=Vector(min(p[i] for p in points) for i in range(3))
    hi=Vector(max(p[i] for p in points) for i in range(3))
    ratio=span/max(hi.x-lo.x,hi.y-lo.y)
    o.scale*=ratio
    o.location=Vector((x,y,0))-(hi+lo)*.5*ratio
    return o
for i,(key,w) in enumerate([('Kestrel',7.5),('Firewing',6.8),('Nightjar',6.8),('Shuttle',4.6),('Freighter',5.7),('Bulwark',5.3),('Dreadnought',6.7)]):
    x=[-7.55,.15,7.84,-9,-3.69,2.2,8.38][i]
    place(key,x,4.36 if i<3 else -.78,w)
for j,key in enumerate(['FinKit','Plating','Railguns','TwinBoost','MissileRack','FluxCell']):
    place(key,-10+j*4,-5.8,3.38)
b.ops.mesh.primitive_plane_add(size=60,location=(0,0,-3.1))
mat=b.data.materials.new('Midnight')
mat.diffuse_color=(.014,.023,.045,1)
b.context.object.data.materials.append(mat)
for pos,power,color,size in [((-7,6,12),3200,(1,.87,.68),9),((12,-2,7),2500,(.41,.69,1),8),((0,10,3),1800,(.61,.84,1),6)]:
    b.ops.object.light_add(type='AREA',location=pos)
    lamp=b.context.object
    lamp.rotation_euler=(-lamp.location).to_track_quat('-Z','Y').to_euler()
    lamp.data.energy=power;lamp.data.color=color;lamp.data.shape='DISK';lamp.data.size=size
scene.render.filepath=str(Path('docs/flight-line.png').resolve())
b.ops.render.render(write_still=True)
