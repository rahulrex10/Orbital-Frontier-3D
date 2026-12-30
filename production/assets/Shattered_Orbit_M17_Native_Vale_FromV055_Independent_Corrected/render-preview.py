import bpy,math
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath='/workspace/scratch/ee01fbcad7a5/m17_native_audit/M17_Vale_Native_Actual_Geometry.glb')
scene=bpy.context.scene
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.light='STUDIO';scene.display.shading.studiolight_rotate_z=.4;scene.display.shading.color_type='MATERIAL'
scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True;scene.display.shading.cavity_type='BOTH';scene.display.shading.show_object_outline=False
scene.display.shading.background_type='WORLD';scene.world.color=(.13,.15,.2)
scene.render.resolution_x=1040;scene.render.resolution_y=740;scene.render.resolution_percentage=100
for mat in bpy.data.materials:
 if mat.use_nodes:
  p=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
  if p:mat.diffuse_color=p.inputs['Base Color'].default_value
bpy.ops.object.camera_add(location=(70,-86,63));cam=bpy.context.object;cam.name='Actual_Native_Vale_Overview';cam.rotation_euler=(Vector((0,0,2))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=112;scene.camera=cam
scene.render.filepath='/workspace/scratch/ee01fbcad7a5/m17_native_audit/M17_Vale_Native_Overview.png';bpy.ops.render.render(write_still=True)
cam.location=(7,-26,8);cam.rotation_euler=(Vector((-10,8,3))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='PERSP';cam.data.lens=27
scene.render.filepath='/workspace/scratch/ee01fbcad7a5/m17_native_audit/M17_Vale_Native_Approach.png';bpy.ops.render.render(write_still=True)
