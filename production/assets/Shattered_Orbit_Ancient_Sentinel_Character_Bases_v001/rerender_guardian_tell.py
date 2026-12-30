import bpy,os
from mathutils import Vector
root=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(root,'guardian_base.blend'))
sc=bpy.context.scene; arm=bpy.data.objects['guardian_Rig'];arm.animation_data.action=bpy.data.actions['Tell'];sc.frame_set(30)
cam=sc.camera;cam.location=(3.2,7,2.8);cam.rotation_euler=(Vector((0,0,1.65))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=4.1
sc.render.filepath=os.path.join(root,'guardian_tell.png')
bpy.ops.render.render(write_still=True)
