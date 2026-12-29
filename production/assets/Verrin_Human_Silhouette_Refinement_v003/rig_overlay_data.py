import bpy,json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from pathlib import Path
P=Path(__file__).parent;sc=bpy.context.scene;rig=bpy.data.objects['Vanguard']
rig.animation_data.action=None;sc.frame_set(1)
for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
cd=bpy.data.cameras.new('ProofCamera');cam=bpy.data.objects.new('ProofCamera',cd);sc.collection.objects.link(cam);sc.camera=cam
cam.location=(0,4,1.12);cam.rotation_euler=(Vector((0,0,.92))-cam.location).to_track_quat('-Z','Y').to_euler();cd.type='ORTHO';cd.ortho_scale=2.08;sc.render.resolution_x=540;sc.render.resolution_y=810;sc.render.resolution_percentage=100;bpy.context.view_layer.update()
out=[]
for b in rig.data.bones:
 h=world_to_camera_view(sc,cam,rig.matrix_world@b.head_local);t=world_to_camera_view(sc,cam,rig.matrix_world@b.tail_local)
 out.append({'name':b.name,'head':[h.x*540,(1-h.y)*810],'tail':[t.x*540,(1-t.y)*810],'parent':b.parent.name if b.parent else None})
(P/'rig_projection.json').write_text(json.dumps(out,indent=2))
