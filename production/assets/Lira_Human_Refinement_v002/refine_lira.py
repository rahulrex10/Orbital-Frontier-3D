"""Visual-only Lira refinement on exact archive. Preserve all mesh topology, weights, rig and clip data."""
import bpy,math,json,hashlib
from pathlib import Path
from mathutils import Vector
P=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(P/'source/Lira_Astronomer_CharacterBase_v001.blend'))
sc=bpy.context.scene;o=bpy.data.objects['Lira_Skinned'];rig=bpy.data.objects['Lira_Rig'];mesh=o.data
comp=json.loads((P/'components.json').read_text());original=[v.co.copy()for v in mesh.vertices];assert len(original)==7328
weights=lambda:[[ (g.group,g.weight)for g in v.groups]for v in mesh.vertices]
weights_before=weights();faces_before=[tuple(x.vertices)for x in mesh.polygons]
rig_before=[(b.name,b.parent.name if b.parent else None,tuple(b.head_local),tuple(b.tail_local),tuple(x for r in b.matrix_local for x in r))for b in rig.data.bones]
clips_before={a.name:[(f.data_path,f.array_index,[(tuple(k.co),tuple(k.handle_left),tuple(k.handle_right))for k in f.keyframe_points])for f in a.fcurves]for a in bpy.data.actions if a.name.startswith('Lira_')}
def zero():
 rig.animation_data.action=None
 for t in rig.animation_data.nla_tracks:t.mute=True
 for b in rig.pose.bones:b.rotation_mode='XYZ';b.rotation_euler=(0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
 bpy.context.view_layer.update()
def evaluated():
 deps=bpy.context.evaluated_depsgraph_get();ob=o.evaluated_get(deps);me=ob.to_mesh();v=[x.co.copy()for x in me.vertices];ob.to_mesh_clear();return v
def set_gesture():
 zero();rig.animation_data.action=bpy.data.actions['Lira_Gesture'];sc.frame_set(31);bpy.context.view_layer.update()
def set_idle():
 zero();rig.animation_data.action=bpy.data.actions['Lira_Idle'];sc.frame_set(16);bpy.context.view_layer.update()
zero();before_bind=evaluated();set_idle();before_idle=evaluated();set_gesture();before_gesture=evaluated();zero()
def verts(c):
 q=comp[c];assert q['last']-q['first']+1==q['count'];return list(range(q['first'],q['last']+1))
changed=set()
def modify(c,func):
 for i in verts(c):
  v=mesh.vertices[i];p=v.co.copy();v.co=func(p);changed.add(i)
def affine(center,scale,delta=(0,0,0)):
 C=Vector(center);D=Vector(delta)
 return lambda p:C+Vector(((p.x-C.x)*scale[0],(p.y-C.y)*scale[1],(p.z-C.z)*scale[2]))+D
def rings(c,n,factors):
 ids=verts(c);assert len(ids)%n==0 and len(ids)//n==len(factors)
 for k,fac in enumerate(factors):
  rr=ids[k*n:(k+1)*n];center=sum((mesh.vertices[i].co.copy()for i in rr),Vector())/n
  for i in rr:
   v=mesh.vertices[i];v.co=center+(v.co-center)*fac;changed.add(i)
# Soft shoulder silhouette: reduce spherical shoulder bulges without changing joint rest positions.
for c,s in [(28,-1),(56,1)]:modify(c,affine((s*.205,0,1.441),(.92,.94,.81),(-s*.007,0,-.006)))
for c in [29,57]:
 rings(c,16,[.96,.95,.98,1])
 for i in verts(c)[:32]:
  v=mesh.vertices[i];p=v.co.copy()
  if p.z>1.481:p.z=1.481+(p.z-1.481)*.48
  v.co=p;changed.add(i)
# Slim puffed ornamental sleeve cuffs, maintain last ring skin overlap; wrist/palm/feet contact untouched.
for c in [30,58,31,59]:rings(c,16,[.92,.94])
for c in [32,60]:rings(c,16,[.97,1.015,.99,1])
# Contoured knee/calf and subtle ankle taper; unchanged hip/boot ends.
for c in [42,70]:
 ids=verts(c);assert len(ids)==144
 factors=[1,.96,.92,.97,.96,.975,.99,1]
 for k,fac in enumerate(factors):
  rr=ids[k*18:(k+1)*18];center=sum((mesh.vertices[i].co.copy()for i in rr),Vector())/18
  for i in rr:
   v=mesh.vertices[i];p=v.co-center;v.co=center+Vector((p.x*fac,p.y*fac,p.z));changed.add(i)
# Knee patches as close-fitting cloth, not detached flat armor. Keep silhouette/weight.
for c,s in [(43,-1),(71,1)]:
 def knee(p,s=s):
  centerx=s*.118;xx=centerx+(p.x-centerx)*.88;zz=.52+(p.z-.52)*.86
  # approximate existing front curve at knee and keep a thin seam, not a floating panel.
  yy=.039+(p.y-.099)*.65 # intentional cloth interior: no disconnected knee plate protrusion
  return Vector((xx,yy,zz))
 modify(c,knee)
# Smaller collar lapels and muted cloth flap edges; retain recognizable jacket pockets and patch.
for c,s in [(3,-1),(7,1)]:modify(c,affine((s*.094,.108,1.410),(.86,.7,.82)))
for c,s in [(5,-1),(9,1)]:modify(c,affine((s*.109,.109,1.328),(.96,.75,.85)))
# Modestly adult head proportions (still stylized): narrow round jaw/head and reduce exaggerated cranial silhouette.
# Shape face loft individually first: soften round cheek and chin while preserving neck contact bottom.
for i in verts(79):
 p=mesh.vertices[i].co.copy();z=p.z
 widen=1+(.055 if 1.607<z<1.665 else 0)
 p.x*=widen
 if 1.68<z<1.75 and p.y>.05:p.y-=.0015
 mesh.vertices[i].co=p;changed.add(i)
# Eye groups: reduce large round toy eyes, keep lids/lens alignment. Brow separate low-contrast geometry.
for group,s in [(range(86,92),-1),(range(93,99),1)]:
 for c in group:modify(c,affine((s*.049,.090,1.715),(.87,.93,.81)))
for c,s in [(92,-1),(99,1)]:modify(c,affine((s*.049,.098,1.749),(.92,.82,.80),(0,0,-.004)))
# Nose from existing bridge/tip/wing geometry; mouth line narrowed and relaxed without changing expression rig.
modify(100,affine((0,.099,1.677),(.92,1.02,1.0)))
modify(101,affine((0,.105,1.665),(.82,.91,1.08)))
for c,s in [(102,-1),(103,1)]:modify(c,affine((s*.010,.099,1.657),(.85,.9,.85)))
modify(104,affine((0,.086,1.635),(.93,.91,.60)))
modify(105,affine((0,.086,1.626),(.92,.84,.78)))
# Softer hair silhouette: reduce lock thickness (taper preserved) but leave underlying scalp cap continuous.
for c in range(107,126):rings(c,10,[.98,.98,.98,1])
# Preserve full scalp coverage; gently lift side/brow locks forward, not exposing skin patches.
for c in [107,108,109,110,114,115,116,117]:
 s=-1 if c<114 else 1
 modify(c,lambda p,s=s:Vector((p.x+s*.003,p.y+.003,p.z)))
for c in [111,112,113,118,119,120]:modify(c,lambda p:Vector((p.x,p.y+.007,p.z)))
modify(106,lambda p:Vector((p.x*1.025,p.y*1.025,p.z)))
# Smaller practical goggles, preserve bridge connection and all modeled components.
for c in [126,127,128]:modify(c,affine((-.049,.136,1.826),(.84,.86,.84),(.006,0,0)))
for c in [129,130,131]:modify(c,affine((.049,.136,1.826),(.84,.86,.84),(-.006,0,0)))
# Whole head component set scales consistently: no floating eye, hair, earring, goggle or strap.
for i in range(comp[79]['first'],comp[133]['last']+1):
 p=mesh.vertices[i].co.copy();p.x*=.93;p.z=1.588+(p.z-1.588)*.93;p.y*=.97;mesh.vertices[i].co=p;changed.add(i)
# Original neck and hand/boot contact points remain identical. Matte clothing/face/hair palette less plastic.
def color(n,hexv,rough=None):
 m=bpy.data.materials[n];h=[int(hexv[i:i+2],16)/255 for i in (0,2,4)];c=tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in h)+(1,)
 m.diffuse_color=c;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=c
 if rough is not None:p.inputs['Roughness'].default_value=rough
for n,h,r in [('Lira_Teal','496A65',.93),('Lira_TealShade','405D58',.94),('Lira_TealLight','607E75',.93),('Lira_Thread','889A85',.94),('Lira_Patch','A38A67',.94),('Lira_HairDeep','673729',.91),('Lira_Hair','91513A',.90),('Lira_HairTip','AA6749',.88),('Lira_Brow','6F4436',.91),('Lira_Lip','965F55',.84),('Lira_Cheek','CE997F',.88),('Lira_Skin','D8A083',.87),('Lira_SkinShade','B77D66',.87),('Lira_Iris','466E61',.65),('TealLens','4D767B',.51),('TealGlint','A3BDB8',.65),('Leather','594B42',.94),('LeatherShade','453E36',.94),('BronzeRim','B8946B',.74)]:color(n,h,r)
mesh.update();bpy.context.view_layer.update()
assert faces_before==[tuple(x.vertices)for x in mesh.polygons];assert weights_before==weights()
assert rig_before==[(b.name,b.parent.name if b.parent else None,tuple(b.head_local),tuple(b.tail_local),tuple(x for r in b.matrix_local for x in r))for b in rig.data.bones]
assert clips_before=={a.name:[(f.data_path,f.array_index,[(tuple(k.co),tuple(k.handle_left),tuple(k.handle_right))for k in f.keyframe_points])for f in a.fcurves]for a in bpy.data.actions if a.name.startswith('Lira_')}
contact_components=list(range(34,42))+list(range(49,56))+list(range(62,70))+list(range(72,79))
contact=[i for c in contact_components for i in verts(c)]
assert all(mesh.vertices[i].co==original[i]for i in contact)
zero();after_bind=evaluated();set_idle();after_idle=evaluated();set_gesture();after_gesture=evaluated();zero();back=evaluated()
def maxdiff(a,b,ids=None):return max((a[i]-b[i]).length for i in (ids if ids is not None else range(len(a))))
assert all(math.isfinite(float(c))for x in after_gesture for c in x)
# unchanged hand and sole pose positions, exact existing skin weights and joints
assert maxdiff(before_gesture,after_gesture,contact)<1e-6 and maxdiff(before_idle,after_idle,contact)<1e-6
assert maxdiff(after_bind,back)<1e-6
mesh.calc_loop_triangles();tri=len(mesh.loop_triangles);assert tri==14106
report={'source_asset':'Lira_base_v001, exact archived Blender rig','candidate':'Lira_human_v002','vertices':len(original),'triangles':tri,'changed_vertex_positions':sum((v.co-original[i]).length>1e-8 for i,v in enumerate(mesh.vertices)),'topology_exact':True,'vertex_weights_exact':True,'rig_rest_and_parent_exact':True,'original_actions_fcurves_exact':True,'joint_count':len(rig.data.bones),'hand_boot_contact_vertices':len(contact),'contact_delta_idle_m':maxdiff(before_idle,after_idle,contact),'contact_delta_gesture_m':maxdiff(before_gesture,after_gesture,contact),'max_rest_surface_delta_m':max((v.co-original[i]).length for i,v in enumerate(mesh.vertices)),'max_idle_surface_delta_m':maxdiff(before_idle,after_idle),'max_gesture_surface_delta_m':maxdiff(before_gesture,after_gesture),'max_rest_return_m':maxdiff(after_bind,back),'finite_sampled_deformation':True}
# Hand/foot rig and weight contract unchanged; this is not full human retopology or runtime retarget.
(P/'art_refinement_qa.json').write_text(json.dumps(report,indent=2))
o['asset_id']='CHAR.LIRA@v002';o['visual_refinement']='same 23-joint model; original rig/actions/weights preserved'
# Save standalone v002 editable Lira; remove other actor only from candidate copy (original archive remains).
alien=bpy.data.collections.get('AlienAstronomer_Authoring')
for ob in list(alien.objects):bpy.data.objects.remove(ob,do_unlink=True)
bpy.data.collections.remove(alien)
# independently export only Lira original rig/mesh, same clip settings.
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);o.select_set(True)
for tr in rig.animation_data.nla_tracks:tr.mute=False
bpy.ops.export_scene.gltf(filepath=str(P/'Lira_human_v002.glb'),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_apply=False,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True)
zero()
# Matched camera setup for archive source views. Real Blender render, same lighting.
lights=bpy.data.collections['StudioRenderOnly'];sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.render.resolution_x=560;sc.render.resolution_y=760;sc.render.resolution_percentage=100
def light(n,loc,color,energy,size,target):
 d=bpy.data.lights.new(n,'AREA');ob=bpy.data.objects.new(n,d);lights.objects.link(ob);ob.location=loc;d.color=color;d.energy=energy;d.shape='DISK';d.size=size;ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
def setup(n,loc,target,ortho):
 for ob in list(lights.objects):bpy.data.objects.remove(ob,do_unlink=True)
 d=bpy.data.cameras.new(n);ob=bpy.data.objects.new(n,d);lights.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=ortho;sc.camera=ob
 direction=(Vector(loc)-Vector(target)).normalized();tgt=Vector(target);side=direction.cross(Vector((0,0,1))).normalized()
 light('Key',tgt+direction*2.7+side*1.5+Vector((0,0,1.65)),(1,.86,.75),260,2.5,tgt)
 light('Fill',tgt+direction*2.4-side*1.8+Vector((0,0,.95)),(.72,.86,1),130,2.4,tgt)
 light('Rim',tgt-direction*2+Vector((0,0,1.5)),(.80,.91,1),210,2.2,tgt)
setup('Lira_v002_front',(0,5,1.03),(0,0,.965),2.13)
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(P/'Lira_Human_Refinement_v002.blend'))
sc.render.filepath=str(P/'Lira_v002_front.png');bpy.ops.render.render(write_still=True)
setup('Lira_v002_face',(1.32,4.9,1.79),(0,.015,1.70),.64);sc.render.filepath=str(P/'Lira_v002_face.png');bpy.ops.render.render(write_still=True)
set_gesture();setup('Lira_v002_gesture',(2.9,4.8,1.30),(0,0,.98),2.15);sc.render.filepath=str(P/'Lira_v002_gesture.png');bpy.ops.render.render(write_still=True)
print('LIRA REFINEMENT QA',report)
