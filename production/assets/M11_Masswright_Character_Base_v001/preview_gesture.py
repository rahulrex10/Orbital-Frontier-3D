import bpy,os
from mathutils import Vector
root=os.path.dirname(os.path.abspath(__file__))
sc=bpy.context.scene;arm=bpy.data.objects['Masswright_Rig'];arm.animation_data.action=bpy.data.actions['FieldGesture']
stones=sorted([o for o in bpy.data.collections['M11_Separate_Orbit_Stones'].objects],key=lambda o:o.name)
for o,pos,rot in zip(stones,[(-1.36,-.09,1.68),(1.36,.03,1.68),(-.92,-.05,2.34),(.97,-.17,2.42),(0,-.38,2.64)],[(.3,.7,1.3),(.5,1,.2),(-.6,.8,.4),(.9,-.4,-.8),(.2,-.7,.9)]):
 o.location=pos;o.rotation_euler=rot;o.hide_set(False);o.hide_render=False
cam=sc.camera;cam.location=(-2.6,6,2.75);cam.rotation_euler=(Vector((0,0,1.52))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=3.48
sc.frame_set(28);sc.render.resolution_x=940;sc.render.resolution_y=940;sc.render.filepath=os.path.join(root,'masswright_field_pose.png')
bpy.ops.render.render(write_still=True)
