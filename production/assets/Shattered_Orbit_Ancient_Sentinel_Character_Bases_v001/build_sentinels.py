"""Original Relay Warden / Gate Sentinel and Choir Sentinel geometry. Blender 4.3.2.
Custom mechanical rigs; source game boss labels are preserved, no runtime logic.
"""
import bpy, math, bmesh, os, json, sys
from mathutils import Vector,Quaternion
from math import sin,cos,pi
ROOT=os.path.dirname(os.path.abspath(__file__))
MODE=sys.argv[-1] if '--' in sys.argv else 'guardian'
assert MODE in ('guardian','choir')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
def coll(n):
 c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
CAST=coll(MODE+'_articulated_base');COLL=coll('Collision_Proxy_Only');RENDER=coll('Render_Only')
def lin(h):
 return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in (0,2,4)])
M={}
def mat(n,h,rough=.83,metal=0,emit=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*lin(h),1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*lin(h),1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*lin(h),1);p.inputs['Emission Strength'].default_value=emit
 M[n]=m
for n,h in {'stone':'726557','stone_lit':'9A8267','stone_dark':'463F3B','bronze':'896B45','bronze_lit':'BE9966','copper':'A37247','rim':'B3A385','medallion':'685444','dark':'252C33','cool':'495563','slate':'4A5866','slate_lit':'778899','slate_dark':'303F4B','obsidian':'262D3A','ash':'515560','gold':'BBA06A','cloth':'384A4A','floor':'343E4C','proxy':'AE554C'}.items():mat(n,h,.79,.16 if n in ('bronze','copper','gold','rim','bronze_lit') else .0)
mat('teal','77ADA8',.65,.02,.18);mat('amber','D3AE60',.67,.02,.22)
# Self-contained by archived helper.
exec(open(os.path.join(ROOT,'mesh_primitives.py')).read())
bones={}
def bone(n,parent,p):bones[n]=(parent,Vector(p))
if MODE=='guardian':
 bone('Foundation',None,(0,0,0));bone('Pelvis','Foundation',(0,0,1.38));bone('Chest','Pelvis',(0,0,1.76));bone('Crest','Chest',(0,0,2.44))
 for s,k in [('L',-1),('R',1)]:
  for n,p,pt in [('Shoulder','Chest',(k*.61,0,2.23)),('Elbow','Shoulder'+s,(k*.81,.02,1.76)),('Palm','Elbow'+s,(k*.86,.02,1.34)),('Hip','Pelvis',(k*.32,0,1.4)),('Knee','Hip'+s,(k*.35,.02,.78)),('Ankle','Knee'+s,(k*.37,.03,.22))]:bone(n+s,p,pt)
else:
 bone('Foundation',None,(0,0,0));bone('Riser','Foundation',(0,0,.78));bone('Core','Riser',(0,0,1.37));bone('Crown','Riser',(0,0,2.48))
 for a,k in enumerate([0,pi*.5,pi,pi*1.5]):
  bone('Shutter'+str(a),'Riser',(.42*cos(k),.42*sin(k),1.05));bone('CrownFin'+str(a),'Crown',(.29*cos(k),.29*sin(k),2.65))
ad=bpy.data.armatures.new(MODE+'_mechanical_skeleton');arm=bpy.data.objects.new(MODE+'_Rig',ad);CAST.objects.link(arm);bpy.context.view_layer.objects.active=arm;arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for n,(p,xyz) in bones.items():
 b=ad.edit_bones.new(n);b.head=xyz;b.tail=xyz+Vector((0,0,.08));b.use_deform=True
 if p:b.parent=ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT'); arm.show_in_front=True
m=Mesh()
def plate(points,d,mat,b,edge='stone_dark'):m.plate(points,d,mat,b,edge,.016)
def front(x,z,width,height,y,d,material,b,edge='bronze',skew=0):
 pts=[(x-width*.38,y,z-height*.5),(x+width*.38,y,z-height*.5),(x+width*.5,y,z-height*.3),(x+width*.5+skew,y,z+height*.30),(x+width*.30+skew,y,z+height*.5),(x-width*.30+skew,y,z+height*.5),(x-width*.5+skew,y,z+height*.30),(x-width*.5,y,z-height*.3)]
 plate(pts,d,material,b,edge)
def side(j,i):return 'stone_lit' if i in (2,3,4) else ('stone_dark' if i in (7,8) else 'stone')
if MODE=='guardian':
 # Historic monumental automaton: enormous shaped stone cuirass, narrow waist, armored legs.
 m.rings([(0,0,1.30,.48,.27),(0,0,1.55,.51,.31),(0,0,1.70,.40,.24)],'stone_dark','Pelvis',12,False)
 m.rings([(0,0,1.55,.41,.24),(0,0,1.83,.62,.36),(0,0,2.16,.70,.38),(0,0,2.31,.47,.31),(0,0,2.40,.27,.21)],'stone','Chest',12,False,side)
 # Visor helm has split bronze crest, distinct stone jaw and recessed face.
 m.rings([(0,.03,2.34,.26,.235),(0,.02,2.49,.29,.22),(0,0,2.73,.29,.24),(0,-.03,2.91,.19,.17)],'stone','Crest',10,False,side)
 plate([(-.23,.263,2.48),(.23,.263,2.48),(.26,.265,2.64),(.16,.28,2.76),(-.14,.28,2.76),(-.26,.265,2.64)],.075,'dark','Crest','bronze')
 plate([(-.205,.291,2.63),(.205,.291,2.63),(.14,.296,2.665),(-.14,.296,2.665)],.016,'teal','Crest','dark')
 plate([(-.09,.31,2.77),(.09,.31,2.77),(.13,.31,2.57),(0,.335,2.49),(-.13,.31,2.57)],.055,'bronze_lit','Crest','bronze')
 for k in [-1,1]:
  # Sloped, notched crest ends reflect S02_3, not copied franchise silhouette.
  m.segment((k*.19,-.015,2.72),(k*.35,-.115,3.12),[(0,.105,.10),(.5,.095,.07),(1,.025,.023)],'bronze','Crest',6)
  m.segment((k*.14,-.015,2.74),(k*.24,-.03,3.02),[(0,.06,.07),(1,.025,.025)],'stone_lit','Crest',5)
  plate([(0,.40,2.24),(k*.48,.37,2.24),(k*.57,.35,2.02),(k*.28,.40,1.83),(0,.42,1.89)],.07,'bronze','Chest','stone_dark')
  plate([(k*.10,.425,2.18),(k*.40,.39,2.18),(k*.44,.39,2.04),(k*.15,.43,1.96)],.045,'stone_lit','Chest','bronze_lit')
 for z in [1.60,1.72]:front(0,z,.55,.12,.315,.06,'bronze','Pelvis','stone_dark')
 front(0,1.40,.52,.36,.36,.12,'stone_lit','Pelvis','bronze_lit')
 # Diamond seal recessed into sternum.
 plate([(0,.465,2.14),(.15,.445,2.01),(0,.465,1.88),(-.15,.445,2.01)],.10,'medallion','Chest','bronze_lit')
 plate([(0,.49,2.105),(.078,.49,2.01),(0,.49,1.915),(-.078,.49,2.01)],.025,'teal','Chest','bronze')
 # Back plates, scapula stone buttresses.
 m.rings([(0,-.20,1.60,.26,.17),(0,-.25,1.81,.30,.18),(0,-.27,2.05,.37,.22),(0,-.19,2.31,.25,.19)],'stone_dark','Chest',8)
 for k,s in [(-1,'L'),(1,'R')]:
  p=(k*.61,0,2.23);e=(k*.81,.02,1.76);h=(k*.86,.02,1.34);hip=(k*.32,0,1.4);kn=(k*.35,.02,.78);an=(k*.37,.03,.22)
  m.ellipsoid(p,(.24,.26,.24),'dark','Shoulder'+s,10,7)
  m.segment(p,e,[(0,.22,.22),(.30,.27,.25),(.62,.22,.22),(.91,.145,.15)],'stone','Shoulder'+s,8)
  # Broad stepped pauldrons with distinct rim.
  m.rings([(k*.66,0,2.12,.31,.29),(k*.70,0,2.28,.38,.34),(k*.65,-.03,2.48,.21,.25),(k*.58,-.03,2.52,.12,.15)],'bronze','Shoulder'+s,8)
  front(k*.70,2.26,.55,.30,.31,.07,'stone_lit','Shoulder'+s,'bronze_lit')
  m.ellipsoid(e,(.17,.17,.15),'dark','Elbow'+s,10,6)
  m.segment(e,h,[(0,.19,.16),(.30,.25,.20),(.72,.21,.19),(.92,.16,.16)],'stone','Elbow'+s,8)
  front(k*.84,1.57,.39,.35,.245,.08,'bronze','Elbow'+s,'bronze_lit')
  m.rings([(k*.87,.015,1.15,.15,.17),(k*.88,.02,1.23,.21,.20),(k*.86,0,1.39,.18,.175)],'stone_dark','Palm'+s,8)
  for j in range(3):front(k*.87+(j-1)*.105,1.23,.087,.15,.22,.04,'stone_lit','Palm'+s,'bronze')
  m.ellipsoid(hip,(.23,.24,.26),'dark','Hip'+s,10,7)
  m.segment(hip,kn,[(0,.25,.24),(.23,.31,.28),(.76,.24,.21),(.93,.17,.18)],'stone','Hip'+s,8)
  front(k*.32,1.09,.47,.44,.28,.075,'bronze','Hip'+s,'bronze_lit')
  m.ellipsoid(kn,(.19,.19,.18),'dark','Knee'+s,10,7)
  m.segment(kn,an,[(0,.20,.19),(.27,.255,.24),(.71,.23,.235),(.94,.225,.235)],'stone','Knee'+s,8)
  front(k*.35,.78,.39,.22,.27,.09,'stone_lit','Knee'+s,'bronze')
  front(k*.37,.43,.40,.37,.27,.075,'bronze','Knee'+s,'bronze_lit')
  m.rings([(k*.37,.10,.03,.27,.36),(k*.37,.10,.15,.30,.38),(k*.37,.02,.29,.23,.26)],'stone_dark','Ankle'+s,8)
  front(k*.37,.18,.43,.19,.47,.075,'stone_lit','Ankle'+s,'bronze')
else:
 # S02_4 obelisk: anchored fluted masonry, four moving tall slate shutters, triangular crown.
 m.rings([(0,0,0,.73,.73),(0,0,.11,.80,.80),(0,0,.23,.72,.72),(0,0,.33,.54,.54),(0,0,.72,.50,.50),(0,0,.86,.59,.59)],'slate_dark','Foundation',8)
 for j in range(4):
  a=j*pi/2;cx,cy=.54*cos(a),.54*sin(a)
  m.rings([(cx,cy,.08,.22,.22),(cx,cy,.20,.23,.23),(cx*.9,cy*.9,.85,.15,.15),(cx*.85,cy*.85,1.02,.09,.09)],'slate','Foundation',6)
 m.rings([(0,0,.78,.45,.45),(0,0,1.05,.19,.19),(0,0,2.38,.13,.13),(0,0,2.72,.18,.18)],'obsidian','Riser',8)
 m.rings([(0,0,1.20,.10,.10),(0,0,1.48,.26,.27),(0,0,1.83,.34,.34),(0,0,2.14,.20,.20),(0,0,2.30,.03,.03)],'amber','Core',4)
 # Outer panels face each cardinal direction (front +Y), broken tile facets.
 for j in range(4):
  a=j*pi/2;rad=Vector((cos(a),sin(a),0));t=Vector((-sin(a),cos(a),0));b='Shutter'+str(j)
  def P(w,r,z):return tuple(t*w+rad*r+Vector((0,0,z)))
  # Geometry built as beveled extrusion using radial direction, not global plate depth.
  def pane(pairs,dep,material,b,edge='slate_dark'):
   pts=[Vector(P(*p)) for p in pairs];q=m.addv([tuple(x) for x in pts]+[tuple(x-rad*dep) for x in pts],b);n=len(pts)
   m.face([q+i for i in range(n)],material);m.face([q+n+i for i in reversed(range(n))],edge)
   for i in range(n):m.face([q+i,q+(i+1)%n,q+n+(i+1)%n,q+n+i],edge)
  pane([(-.26,.54,1.02),(.26,.54,1.02),(.34,.55,1.53),(.24,.44,2.03),(0,.32,2.53),(-.24,.44,2.03),(-.34,.55,1.53)],.14,'slate',b)
  pane([(-.20,.574,1.15),(.20,.574,1.15),(.29,.585,1.51),(0,.65,1.69),(-.29,.585,1.51)],.05,'slate_lit',b,'slate')
  pane([(0,.658,1.66),(.18,.57,1.85),(0,.49,2.10),(-.18,.57,1.85)],.035,'slate_dark',b,'gold')
  pane([(0,.676,1.72),(.105,.583,1.86),(0,.518,2.01),(-.105,.583,1.86)],.020,'amber',b,'bronze')
  pane([(-.055,.51,2.09),(.055,.51,2.09),(0,.345,2.45)],.035,'gold',b,'slate_dark')
  # Lower emissive marker line kept small, no over-glow.
  pane([(-.20,.58,1.17),(-.16,.58,1.17),(-.16,.59,1.42),(-.20,.59,1.42)],.012,'gold',b,'slate_dark')
  # Articulated crown shards.
  pane([(-.20,.34,2.51),(.20,.34,2.51),(.14,.24,2.91),(0,.07,3.24),(-.14,.24,2.91)],.15,'slate_lit','CrownFin'+str(j),'slate_dark')
 m.rings([(0,0,2.42,.26,.26),(0,0,2.78,.22,.22),(0,0,3.26,.03,.03)],'obsidian','Crown',8)
char=m.make('Relay_Warden' if MODE=='guardian' else 'Choir_Sentinel_visual',CAST)
char['asset_id']='CHAR.RELAY_GATE_WARDEN.BASE@v001' if MODE=='guardian' else 'CHAR.CHOIR_WARDEN.SENTINEL_VISUAL@v001'
# Bounding proxy approximate union at rest, separate mesh.
proxy=Mesh();r=.71 if MODE=='guardian' else .79
proxy.rings([(0,0,0,r*.75,r*.75),(0,0,.29,r,r),(0,0,2.78,r,r),(0,0,3.3,r*.55,r*.55)],'proxy',{},12)
cap=proxy.make('COL_'+MODE+'_coarse_bounds',COLL,False)
# two clips, all joint motion keyframed. purely visual diagnostic gesture.
def q(n,axis,degrees):
 return Quaternion(ad.bones[n].matrix_local.to_quaternion().inverted()@Vector(axis),math.radians(degrees))
def pose(f,t,kind):
 sc.frame_set(f)
 for p in arm.pose.bones:
  p.rotation_mode='QUATERNION';p.rotation_quaternion=Quaternion();p.location=(0,0,0)
  n=p.name
  if MODE=='guardian':
   if n=='Chest':p.rotation_quaternion=q(n,(1,0,0),(-5 if kind=='Tell' else 1.8)*t)
   if n=='Crest':p.rotation_quaternion=q(n,(0,0,1),(-12 if kind=='Tell' else 3)*t)
   for k,s in [(-1,'L'),(1,'R')]:
    if n=='Shoulder'+s:p.rotation_quaternion=q(n,(0,1,0),(-k*35 if kind=='Tell' else -k*1.5)*t)
    if n=='Elbow'+s:p.rotation_quaternion=q(n,(1,0,0),(28 if kind=='Tell' else 1.0)*t)
  else:
   if n.startswith('Shutter'):
    j=int(n[-1]);a=j*pi/2;axis=(-sin(a),cos(a),0)
    p.rotation_quaternion=q(n,axis,(38 if kind=='Tell' else 2.6)*t)
   if n.startswith('CrownFin'):
    j=int(n[-1]);a=j*pi/2;p.rotation_quaternion=q(n,(-sin(a),cos(a),0),(23 if kind=='Tell' else 1.5)*t)
   if n=='Core':p.rotation_quaternion=q(n,(0,0,1),(30 if kind=='Tell' else 5)*t)
  p.keyframe_insert('rotation_quaternion',frame=f,group=n);p.keyframe_insert('location',frame=f,group=n)
arm.animation_data_create()
def clip(n):
 a=bpy.data.actions.new(n);arm.animation_data.action=a
 for f,t in [(1,0),(15,.55),(30,1),(45,.4),(60,0)]:pose(f,t,n)
 a.use_fake_user=True;return a
idle=clip('Idle');tell=clip('Tell');arm.animation_data.action=None
for a in (idle,tell):
 tr=arm.animation_data.nla_tracks.new();tr.name=a.name;tr.strips.new(a.name,1,a);tr.mute=True
sc.frame_start=1;sc.frame_end=60;sc.render.fps=30
def evalverts(a,f):
 arm.animation_data.action=a;sc.frame_set(f);bpy.context.view_layer.update();o=char.evaluated_get(bpy.context.evaluated_depsgraph_get());me=o.to_mesh();v=[tuple(x.co) for x in me.vertices];o.to_mesh_clear();return v
rest=evalverts(idle,1);peak=evalverts(tell,30);d=[(Vector(a)-Vector(b)).length for a,b in zip(rest,peak)]
weights=[sum(a.weight for a in v.groups) for v in char.data.vertices];assert min(weights)>.999 and max(weights)<1.001
assert len(rest)==len(peak);assert all(math.isfinite(c) for v in rest+peak for c in v)
static='AnkleL' if MODE=='guardian' else 'Foundation';idx=char.vertex_groups[static].index
static_ids=[v.index for v in char.data.vertices if any(g.group==idx for g in v.groups)];assert max(d[i] for i in static_ids)<.001
assert sum(x>.005 for x in d)>100
char.data.calc_loop_triangles()
qa={'status':'PASS','moved_vertices_gt_5mm':sum(x>.005 for x in d),'max_move_m':max(d),'static_group':static,'static_group_max_m':max(d[i] for i in static_ids),'vertices':len(rest),'triangles':len(char.data.loop_triangles),'bone_count':len(bones),'material_count':len(char.data.materials),'weights_range':[min(weights),max(weights)]}
arm.animation_data.action=idle;sc.frame_set(1)
def export(name,objs,animated=False):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 args=dict(filepath=os.path.join(ROOT,name),export_format='GLB',use_selection=True,export_materials='EXPORT',export_extras=True,export_yup=True,export_animations=animated)
 if animated:args.update(export_animation_mode='ACTIONS',export_force_sampling=True,export_skins=True,export_all_influences=False,export_frame_range=False)
 bpy.ops.export_scene.gltf(**args);bpy.ops.object.select_all(action='DESELECT')
export(MODE+'_base.glb',[arm,char],True);export(MODE+'_collision.glb',[cap]);cap.hide_render=True;cap.hide_set(True)
# One variant for M07: slate guardian with unchanged rig and layout, rather than a fabricated new source enemy.
if MODE=='guardian':
 replacements={'stone':'slate','stone_lit':'slate_lit','stone_dark':'slate_dark','bronze':'medallion','bronze_lit':'rim','teal':'amber'}
 slots=[s.material for s in char.material_slots]
 for s in char.material_slots:
  if s.material.name in replacements:s.material=M[replacements[s.material.name]]
 char['asset_id']='CHAR.GATE_SENTINEL.SLATE_VARIANT@v001'
 export('gate_sentinel_variant.glb',[arm,char],True)
 for s,a in zip(char.material_slots,slots):s.material=a
 char['asset_id']='CHAR.RELAY_GATE_WARDEN.BASE@v001'
manifest={'mode':MODE,'source_commit':'cb443892f4c947bdf0bbefca613dbf1e9610ee4e','source_path':'game/src/story.js','source_names':['M04 RELAY WARDEN (brute)','M07 GATE SENTINEL (brute)'] if MODE=='guardian' else ['M14 CHOIR WARDEN (brute)'],'proposed_visual_id':'Ancient Relay Warden + Gate Sentinel slate variant' if MODE=='guardian' else 'Choir Sentinel (artbook label: new obelisk visual, not current source model)','reference_panels':['S02_3.jpg','M04_0.jpg','M04_1.jpg','M07_0.jpg'] if MODE=='guardian' else ['S02_4.jpg','M14_0.jpg'],'coordinate':'Blender metres Z-up +Y forward; GLTF Y-up -Z forward; ground at 0m','height_m':max(v.co.z for v in char.data.vertices),'joint_map':[{'name':n,'parent':p,'rest_xyz_blender':list(x),'rest_xyz_gltf':[x.x,x.z,-x.y]} for n,(p,x) in bones.items()],'clips':[{'name':'Idle','frames':[1,60],'fps':30},{'name':'Tell','frames':[1,60],'fps':30}],'collision':'separate coarse bounding proxy; approximates only rest body, controller/hitbox not integrated','rig':'Custom rigid skin mechanical joints (not Vanguard animation drop-in)','qa':qa}
json.dump(manifest,open(os.path.join(ROOT,MODE+'_manifest.json'),'w'),indent=2)
world=bpy.data.worlds.new('Studio');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(*lin('41495A'),1);world.node_tree.nodes['Background'].inputs[1].default_value=.5;sc.world=world
def light(n,e,c,loc,t,size):
 d=bpy.data.lights.new(n,'AREA');o=bpy.data.objects.new(n,d);RENDER.objects.link(o);o.location=loc;o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler();d.energy=e;d.color=c;d.shape='DISK';d.size=size
light('Warm',650,(1,.86,.72),(3,4,5),(0,0,1.6),3)
light('Cool',300,(.67,.83,1),(-3,2,3),(0,0,1.6),4)
light('Rim',520,(.79,.87,1),(1,-3,4),(0,0,1.6),3)
g=Mesh();g.poly([(-20,-20,-.004),(20,-20,-.004),(20,20,-.004),(-20,20,-.004)],'floor',{});g.make('Studio_Floor',RENDER,False)
cd=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',cd);RENDER.objects.link(cam);sc.camera=cam;cd.type='ORTHO';cd.ortho_scale=3.72
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=2;sc.render.image_settings.file_format='PNG';sc.render.resolution_x=620;sc.render.resolution_y=780;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
def render(name,a,f,pos):
 arm.animation_data.action=a;sc.frame_set(f);cam.location=pos;cd.ortho_scale=4.1 if name=='tell' and MODE=='guardian' else 3.72;cam.rotation_euler=(Vector((0,0,1.65))-cam.location).to_track_quat('-Z','Y').to_euler();sc.render.filepath=os.path.join(ROOT,MODE+'_'+name+'.png');bpy.context.view_layer.update();bpy.ops.render.render(write_still=True)
cam.location=(0,8,1.65);cam.rotation_euler=(Vector((0,0,1.65))-cam.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,MODE+'_base.blend'))
render('front',idle,1,(0,8,1.65));render('side',idle,1,(8,0,1.65));render('back',idle,1,(0,-8,1.65));render('tell',tell,30,(3.2,7,2.8))
if MODE=='guardian':
 for s in char.material_slots:
  if s.material.name in replacements:s.material=M[replacements[s.material.name]]
 render('gate_variant',idle,1,(-2.5,7,2.4))
print('DONE',MODE,qa,flush=True)
