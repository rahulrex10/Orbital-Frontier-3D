import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('M08_actual_native_geometry.glb'))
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
scene.view_settings.view_transform='AgX'
scene.render.resolution_x=1000;scene.render.resolution_y=562;scene.render.resolution_percentage=100
def render(name,pos,target,lens):
 bpy.ops.object.camera_add(location=pos)
 c=bpy.context.object;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=lens;scene.camera=c
 scene.render.filepath=os.path.abspath(name);bpy.ops.render.render(write_still=True)
# glTF world x,y,z becomes Blender x,-z,y.
render('M08_native_observatory_entry_offline.png',(0,-23,8),(0,17,4),28)
render('M08_native_observatory_overview_offline.png',(43,-49,57),(0,0,1),38)
