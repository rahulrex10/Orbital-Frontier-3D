import bpy, math, json, os
from mathutils import Vector, Quaternion
from pathlib import Path
P=Path(__file__).resolve().parent
rig=bpy.data.objects['Vanguard']
meshes=[o for o in bpy.data.objects if o.type=='MESH']
sc=bpy.context.scene
sc.render.fps=24
def boneinfo():
 return [{'name':b.name,'parent':b.parent.name if b.parent else None,'rest_matrix':[list(r) for r in b.matrix_local]} for b in rig.data.bones]
def meshinfo():
 return [{'name':o.name,'vertices':len(o.data.vertices),'triangles':sum(len(p.vertices)-2 for p in o.data.polygons),'parent':o.parent.name if o.parent else None,'parent_type':o.parent_type,'parent_bone':o.parent_bone,'vertex_groups':[g.name for g in o.vertex_groups]} for o in meshes]
before={'bones':boneinfo(),'meshes':meshinfo()}
pal={'Copper':(.48,.22,.075),'Porcelain':(.78,.735,.62),'Pearl':(.64,.65,.51),'Fabric':(.025,.105,.14),'Hem':(.09,.26,.29),'Violet':(.018,.05,.07),'FlightKnit':(.021,.035,.041),'Gunmetal':(.12,.16,.17),'Titanium':(.047,.057,.06),'Steel':(.41,.46,.44),'Ink':(.008,.011,.016),'Visor':(.018,.066,.073),'Ice':(.15,.57,.57),'Ember':(.65,.21,.075)}
changes={}
for name,col in pal.items():
 m=bpy.data.materials.get(name)
 if not m or not m.use_nodes: continue
 bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 old=list(bs.inputs['Base Color'].default_value)
 bs.inputs['Base Color'].default_value=(*col,1)
 m.diffuse_color=(*col,1)
 if not bs.inputs['Roughness'].is_linked: bs.inputs['Roughness'].default_value=.7 if name in ('Copper','Porcelain','Steel','Pearl') else .84
 if not bs.inputs['Metallic'].is_linked: bs.inputs['Metallic'].default_value=.22 if name in ('Copper','Steel','Titanium') else .02
 changes[name]={'before':old,'after':list(col),'roughness':bs.inputs['Roughness'].default_value,'packed_texture_preserved':name=='FlightKnit'}
def select_asset():
 bpy.ops.object.select_all(action='DESELECT')
 for o in [rig]+meshes:
  o.hide_set(False);o.hide_viewport=False;o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=rig
def reset():
 for b in rig.pose.bones:
  b.rotation_mode='QUATERNION';b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
def rot(bname,axis,degrees):
 b=rig.pose.bones[bname]
 b.rotation_quaternion=Quaternion(Vector(axis),math.radians(degrees))
def key(fr,pose,loc=(0,0,0)):
 reset()
 for n,(axis,deg) in pose.items():rot(n,axis,deg)
 rig.pose.bones['Hips'].location=loc
 for b in rig.pose.bones:
  b.keyframe_insert(data_path='rotation_quaternion',frame=fr,group=b.name)
  b.keyframe_insert(data_path='location',frame=fr,group=b.name)
def action(name,frames):
 rig.animation_data_create();a=bpy.data.actions.new(name);a.use_fake_user=True;rig.animation_data.action=a
 for fr,p,l in frames:key(fr,p,l)
 return a
x=(1,0,0);y=(0,1,0);z=(0,0,1)
idle=action('Idle',[(1,{},(0,0,0)),(25,{'Chest':(x,1.4),'Head':(y,2),'FringeL':(z,1.4)},(0,.009,0)),(49,{},(0,0,0))])
def walkphase(s):
 return {'ThighL':(x,19*s),'ThighR':(x,-19*s),'ShinL':(x,-(14 if s>0 else 3)),'ShinR':(x,-(14 if s<0 else 3)),'UpperArmL':(x,-14*s),'UpperArmR':(x,14*s),'ForearmL':(x,-9),'ForearmR':(x,-9),'Chest':(y,3*s),'Head':(y,-2*s),'Silk0':(x,5*s)}
walk=action('Walk',[(1,walkphase(1),(0,-.017,0)),(9,walkphase(0),(0,.008,0)),(17,walkphase(-1),(0,-.017,0)),(25,walkphase(0),(0,.008,0)),(33,walkphase(1),(0,-.017,0))])
turn=action('Turn',[(1,{},(0,0,0)),(13,{'Head':(y,-18),'Chest':(y,-9)},(0,0,0)),(25,{'Hips':(y,-25),'Chest':(y,-7),'Head':(y,-5)},(0,0,0)),(37,{'Hips':(y,-25)},(0,0,0))])
land=action('LandContact',[(1,{'ThighL':(x,9),'ThighR':(x,9),'ShinL':(x,-12),'ShinR':(x,-12)},(0,.08,0)),(8,{'ThighL':(x,24),'ThighR':(x,24),'ShinL':(x,-36),'ShinR':(x,-36),'Spine':(x,8),'UpperArmL':(x,-12),'UpperArmR':(x,-12)},(0,-.09,0)),(16,{'ThighL':(x,8),'ThighR':(x,8),'ShinL':(x,-12),'ShinR':(x,-12)},(0,-.022,0)),(28,{},(0,0,0))])
# Sample actual evaluated skin displacement, not just keyframe existence.
def coords(o):
 d=bpy.context.evaluated_depsgraph_get()
 eo=o.evaluated_get(d);return [eo.matrix_world@v.co for v in eo.data.vertices]
rig.animation_data.action=None;reset();bpy.context.view_layer.update()
skinned=[o for o in meshes if any(m.type=='ARMATURE' for m in o.modifiers)]
rest={o.name:coords(o) for o in skinned}
checks=[]
for act,frames in [(idle,[1,25,49]),(walk,[1,9,17,25,33]),(turn,[1,13,25,37]),(land,[1,8,16,28])]:
 rig.animation_data.action=act
 for fr in frames:
  sc.frame_set(fr);bpy.context.view_layer.update()
  for o in skinned:
   p=coords(o);q=rest[o.name]
   checks.append({'clip':act.name,'frame':fr,'mesh':o.name,'finite':all(math.isfinite(v) for a in p for v in a),'max_displacement_m':round(max((a-b).length for a,b in zip(p,q)),5),'z_bounds':[round(min(a.z for a in p),4),round(max(a.z for a in p),4)]})
rig.animation_data.action=None;reset();sc.frame_set(1);bpy.context.view_layer.update()
select_asset()
bpy.ops.export_scene.gltf(filepath=str(P/'Verrin_Base_Rig.glb'),export_format='GLB',use_selection=True,export_animations=False)
# all actions stored as NLA muted tracks; explicitly export all actions via action mode.
rig.animation_data.action=idle
bpy.ops.export_scene.gltf(filepath=str(P/'Verrin_PosePreview.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_all_influences=False)
rig.animation_data.action=None;reset();sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Verrin_Base_Rig.blend'),compress=True)
after={'bones':boneinfo(),'meshes':meshinfo()}
assert before==after and len(after['bones'])==59 and all(c['finite'] for c in checks)
(P/'rig_manifest.json').write_text(json.dumps({'source_commit':'cb443892f4c947bdf0bbefca613dbf1e9610ee4e','source_blend_git_blob':'b56b0737e842936dbe54aff07448c56dfa7322b5','source_glb_git_blob':'7b27e5c026fdf818a31102c3993e962d17e3e0c6','bone_mesh_rest_unchanged':before==after,'rig':after,'palette':changes,'sampled_deformation':checks,'animation_fps':24,'clip_origin':'new keyframed demonstration, no mocap; LandContact illustrative not collision-verified','reference':'S02_0; M02 and M06 panels. S08 absent in supplied archive.'},indent=2))
# render-only studio; not present in GLBs/blend.
for n in ['Helmet','Sabre','Sidearm']:bpy.data.objects[n].hide_render=True
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False
sc.render.resolution_percentage=100
if sc.world is None: sc.world=bpy.data.worlds.new("StudioWorld")
sc.world.color=(.20,.20,.20)
sc.view_settings.view_transform='AgX'
def light(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
light('StudioKey',(3,4,5),400,4,(1,.88,.72));light('StudioFill',(-3,2,3),260,3,(.70,.88,1));light('StudioRim',(0,-4,3),420,3,(.9,.96,1))
floor_mat=bpy.data.materials.new('StudioMat');floor_mat.diffuse_color=(.045,.055,.065,1)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.015));bpy.context.object.data.materials.append(floor_mat)
camd=bpy.data.cameras.new('StudioCamera');cam=bpy.data.objects.new('StudioCamera',camd);sc.collection.objects.link(cam);sc.camera=cam;camd.type='ORTHO'
def render(name,pos,target,scale,w,h):
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();camd.ortho_scale=scale
 sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.filepath=str(P/(name+'.png'));bpy.ops.render.render(write_still=True)
render('Front',(0,4,1.03),(0,0,.92),2.05,640,920)
render('Side',(4,0,1.03),(0,0,.92),2.05,640,920)
render('Back',(0,-4,1.03),(0,0,.92),2.05,640,920)
render('Face',(0,4,1.63),(0,0,1.56),.68,680,680)
bpy.data.objects['Helmet'].hide_render=False;bpy.data.objects['Crown'].hide_render=True;bpy.data.objects['Unmasked'].hide_render=True
render('Helmet',(2,4,1.64),(0,0,1.56),.68,680,680)
bpy.data.objects['Helmet'].hide_render=True;bpy.data.objects['Crown'].hide_render=False;bpy.data.objects['Unmasked'].hide_render=False
rig.animation_data.action=walk;sc.frame_set(1)
render('Walk',(2,4,1.15),(0,0,.90),2.05,640,920)
