import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('M01_actual_native_geometry.glb'))
# Offline visual only: actual runtime GLB and native-sized avatar; no gameplay claim.
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=12;scene.cycles.use_denoising=False
scene.display.shading.light='STUDIO'
scene.display.shading.studiolight_rotate_z=.4
scene.display.shading.color_type='MATERIAL'
scene.display.shading.show_shadows=True
scene.display.shading.show_cavity=True
scene.display.shading.cavity_type='BOTH'
scene.display.shading.background_type='WORLD'
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.095,.16,.25,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.65
bpy.ops.object.light_add(type='SUN',location=(0,0,18));sun=bpy.context.object;sun.rotation_euler=(math.radians(20),math.radians(-30),math.radians(-50));sun.data.energy=3.2;sun.data.angle=math.radians(8)
bpy.ops.object.light_add(type='AREA',location=(0,-18,30));fill=bpy.context.object;fill.rotation_euler=(math.radians(25),0,0);fill.data.energy=1500;fill.data.shape='DISK';fill.data.size=18
scene.view_settings.view_transform='AgX'
scene.render.resolution_x=1000;scene.render.resolution_y=562;scene.render.resolution_percentage=100
def render(name,pos,target,lens):
 bpy.ops.object.camera_add(location=pos)
 c=bpy.context.object;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=lens;scene.camera=c
 scene.render.filepath=os.path.abspath(name);bpy.ops.render.render(write_still=True)
# glTF world x,y,z becomes Blender x,-z,y.
render('M01_native_nocturne_entry_offline.png',(0,-16,4.5),(0,12,3),28)
render('M01_native_nocturne_overview_offline.png',(51,-63,75),(0,7,3),31)
