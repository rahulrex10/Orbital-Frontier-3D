import bpy,math,json
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
P=Path(__file__).resolve().parent
components=json.loads((P/'components.json').read_text())
ids=lambda c:range(components[c]['first'],components[c]['last']+1)
contact=[i for c in list(range(34,42))+list(range(49,56))+list(range(62,70))+list(range(72,79))for i in ids(c)]
def run(path,render=False):
 bpy.ops.wm.open_mainfile(filepath=str(path));sc=bpy.context.scene;ob=bpy.data.objects['Lira_Skinned'];rig=bpy.data.objects['Lira_Rig']
 rig.animation_data.action=None
 for t in rig.animation_data.nla_tracks:t.mute=True
 for b in rig.pose.bones:b.rotation_mode='XYZ';b.rotation_euler=(0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
 bpy.context.view_layer.update()
 def ev():
  dep=bpy.context.evaluated_depsgraph_get();o=ob.evaluated_get(dep);m=o.to_mesh();v=[x.co.copy()for x in m.vertices];o.to_mesh_clear();return v
 bind=ev()
 if render:
  # Exact real rig projection onto the already archived matching front-camera frame.
  projection=[]
  for b in rig.data.bones:
   points=[world_to_camera_view(sc,sc.camera,rig.matrix_world@q)for q in (b.head_local,b.tail_local)]
   projection.append({'name':b.name,'head':[points[0].x,1-points[0].y],'tail':[points[1].x,1-points[1].y]})
  (P/'rig_projection.json').write_text(json.dumps(projection,indent=2))
 # Original bone structures actually bend, separate manual diagnostic not a new authored animation.
 # Pose each real joint toward an explicit human-scale arm direction in author space.
 def point(name,target):
  bone=rig.pose.bones[name];bpy.context.view_layer.update();local=bone.matrix.to_3x3().inverted()@Vector(target)
  bone.rotation_mode='QUATERNION';bone.rotation_quaternion=Vector((0,1,0)).rotation_difference(local.normalized());bpy.context.view_layer.update()
 point('RightArm',(.06,.025,-.205));point('RightForeArm',(.035,.18,-.09))
 point('LeftArm',(-.075,.006,-.21));point('LeftForeArm',(-.05,.075,-.18))
 rig.pose.bones['Head'].rotation_euler=(0,math.radians(-5),math.radians(4))
 bpy.context.view_layer.update();pose=ev();assert all(math.isfinite(x)for v in pose for x in v)
 moves=[(x-y).length for x,y in zip(bind,pose)]
 if render:
  # Match actual model studio; camera three-quarter, manual elbow bend and feet unchanged from rest.
  sc.camera.location=(2.9,4.8,1.30);sc.camera.rotation_euler=(Vector((0,0,.98))-sc.camera.location).to_track_quat('-Z','Y').to_euler();sc.camera.data.ortho_scale=2.15
  sc.cycles.samples=24;sc.render.filepath=str(P/'Lira_v002_Rig_Pose_Proof.png');bpy.ops.render.render(write_still=True)
 return bind,pose,{'max_displacement_m':max(moves),'moving_vertices_above_5mm':sum(q>.005 for q in moves),'finite':True}
a,ap,aq=run(P/'source/Lira_Astronomer_CharacterBase_v001.blend')
b,bp,bq=run(P/'Lira_Human_Refinement_v002.blend',True)
d=max((ap[i]-bp[i]).length for i in contact);assert d<1e-6;assert aq['max_displacement_m']>.10 and bq['max_displacement_m']>.10
r={'mode':'manual upper-body diagnostic on actual preserved 23-joint rig; not stock gameplay, locomotion or contact solver','source':aq,'candidate':bq,'contact_vertex_count':len(contact),'source_candidate_contact_pose_delta_m':d}
(P/'manual_deformation_qa.json').write_text(json.dumps(r,indent=2));print(r)
