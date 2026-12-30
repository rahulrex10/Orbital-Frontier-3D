import bpy, math, json, sys
from mathutils import Vector, Quaternion
from pathlib import Path
P=Path(__file__).resolve().parent
which=sys.argv[-1]; assert which in ('Sky_Civilian','Basin_Civilian','Order_Guard')
rig=bpy.data.objects['Vanguard']; sc=bpy.context.scene;sc.render.fps=24
sky=which=='Sky_Civilian';basin=which=='Basin_Civilian';guard=not(sky or basin)
# All variants retain the exact source skeleton rest matrices. Original equipment meshes are not included.
for n in ['Crown','Mantle','Sabre','Sidearm','Helmet']+([] if guard else ['Sunbreak'])+(['Unmasked'] if guard else []):
 bpy.data.objects.remove(bpy.data.objects[n],do_unlink=True)
def mat(n,c,rough=.8,metal=0):
 m=bpy.data.materials.new(n);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;m.diffuse_color=(*c,1);return m
cloth=mat('Faction_Cloth',(.075,.098,.19) if sky else (.38,.205,.085) if basin else (.045,.052,.06))
trim=mat('Faction_Trim',(.59,.59,.49) if sky else (.55,.37,.18) if basin else (.32,.15,.055))
pants=mat('Faction_Trousers',(.16,.125,.085) if sky else (.23,.23,.15) if basin else (.08,.09,.105))
leather=mat('Faction_Leather',(.13,.077,.038) if sky else (.16,.075,.035) if basin else (.075,.065,.055))
hair=mat('Faction_Hair',(.025,.021,.020) if sky else (.12,.075,.037))
metal=mat('Faction_Armor',(.095,.105,.11),.67,.22)
bronze=mat('Faction_Bronze',(.34,.15,.06),.65,.2)
black=mat('Faction_Visor',(.007,.010,.015),.65,.12)
def orig(n,c):
 m=bpy.data.materials.get(n)
 if m and m.use_nodes:
  b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);m.diffuse_color=(*c,1)
  if not b.inputs['Roughness'].is_linked:b.inputs['Roughness'].default_value=.84
  if not b.inputs['Metallic'].is_linked:b.inputs['Metallic'].default_value=.12
  if guard and 'Emission Strength' in b.inputs:b.inputs['Emission Strength'].default_value=0
orig('FlightKnit',(.17,.135,.105) if sky else (.24,.245,.15) if basin else (.035,.04,.052))
if guard:
 for n,c in {'Porcelain':(.105,.109,.115),'Pearl':(.12,.125,.13),'Copper':(.31,.135,.045),'Steel':(.13,.135,.14),'Violet':(.055,.052,.06),'Fabric':(.058,.057,.061),'Ink':(.02,.021,.025),'Visor':(.018,.02,.025),'Ice':(.12,.12,.11),'Titanium':(.07,.075,.08)}.items(): orig(n,c)
else:
 orig('Skin',(.67,.32,.19) if sky else (.48,.228,.12));orig('Shade',(.35,.125,.075) if sky else (.28,.09,.049));orig('Iris',(.046,.07,.055) if sky else (.09,.045,.019))
 face=bpy.data.objects['Unmasked']
 # Distinct face morphology with all source vertex weights retained: narrow high jaw on Sky adult, broad older Basin face.
 for v in face.data.vertices:
  z=v.co.z; f=max(0,min(1,(1.72-z)/.15))
  v.co.x*= (.91-.09*f) if sky else (1.09+.12*f)
  v.co.y*= .95 if sky else 1.08
  if basin and 1.62<z<1.73 and v.co.y>.02:v.co.y+=.009
  if sky: v.co.z=1.70+(z-1.70)*1.03
# Actual new geometry, skinned by named source bones.
new=[]
def bind(o,w):
 o.parent=rig; m=o.modifiers.new('Vanguard skin','ARMATURE');m.object=rig
 for key,vals in w.items():
  vg=o.vertex_groups.new(name=key)
  for i,weight in vals:
   if weight>0:vg.add([i],weight,'REPLACE')
 new.append(o);return o
def solid(n,verts,faces,material,weights):
 me=bpy.data.meshes.new(n);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);o.data.materials.append(material)
 d={}
 for i,co in enumerate(verts):
  for b,w in weights(co).items():d.setdefault(b,[]).append((i,w))
 return bind(o,d)
def rigid(b):return lambda p:{b:1}
def sphere(n,loc,size,material,b,seg=12,rings=8):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=loc);o=bpy.context.object;o.name=n;o.scale=size
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);o.data.materials.append(material)
 for p in o.data.polygons:p.use_smooth=True
 return bind(o,{b:[(i,1) for i in range(len(o.data.vertices))]})
def ovalring(n,rings,mat,weight,sides=16,closed=True,start=0,end=2*math.pi):
 vs=[];fs=[]
 for z,rx,ry,cy in rings:
  for i in range(sides):
   a=start+(end-start)*i/(sides if closed else sides-1);vs.append((rx*math.cos(a),cy+ry*math.sin(a),z))
 for j in range(len(rings)-1):
  for i in range(sides if closed else sides-1):
   a=j*sides+i;b=j*sides+(i+1)%sides;fs.append((a,b,b+sides,a+sides))
 return solid(n,vs,fs,mat,weight)
def trunk(p):
 z=p[2]
 if z<.95:return {'Hips':1}
 if z<1.14:
  t=(z-.95)/.19;return {'Hips':1-t,'Spine':t}
 if z<1.27:
  t=(z-1.14)/.13;return {'Spine':1-t,'Spine1':t}
 return {'Chest':1}
def coatweight(p):
 z=p[2];x=p[0]
 if z>.92:return {'Hips':1}
 t=min(.65,(.92-z)*1.65);return {'Hips':1-t,('ThighL' if x<0 else 'ThighR'):t}
if not guard:
 # Assign exposed tailored undersuit by region, eliminating contrasting seam holes at shoulders.
 suit=bpy.data.objects['FlightSuit'];suit.data.materials.append(cloth)
 cm=len(suit.data.materials)-1
 for poly in suit.data.polygons:
  if poly.center.z>1.04:poly.material_index=cm
 # Cloth robe with hem and trim; lower sides open at front for stride.
 ovalring('Tunic_Torso',[(.88,.192,.157,0),(1.02,.197,.145,0),(1.22,.218,.16,.005),(1.39,.235,.14,.003),(1.48,.123,.105,.01)],cloth,trunk)
 ovalring('Split_Coat',[(.63 if sky else .67,.23,.17,0),(.80,.218,.17,0),(.96,.198,.15,0)],cloth,coatweight,sides=24,closed=False,start=math.pi*.62,end=math.pi*2.38)
 ovalring('Coat_Hem',[(.63 if sky else .67,.234,.173,0),(.665 if sky else .705,.232,.173,0)],trim,coatweight,sides=24,closed=False,start=math.pi*.62,end=math.pi*2.38)
 ovalring('Belt',[(.945,.201,.157,0),(.99,.202,.159,0)],leather,rigid('Hips'))
 ovalring('Collar',[(1.43,.128,.119,.02),(1.53 if sky else 1.485,.121,.112,.02)],cloth,rigid('Chest'))
 # Short tunic sleeves around shoulders, separate cuffs at forearm; actual varied seams.
 for side,sign in [('L',-1),('R',1)]:
  sphere('Sleeve_'+side,(sign*.25,0,1.34),((.108,.104,.19) if sky else (.097,.092,.15)),cloth,'UpperArm'+side)
  sphere('Cuff_'+side,(sign*.298,.005,1.115),(.066,.065,.053),trim,'Forearm'+side)
  sphere('Boot_'+side,(sign*.108,.04,.095),(.092,.143,.092),leather,'Foot'+side)
  sphere('BootShaft_'+side,(sign*.108,.01,.235),(.085,.087,.13),leather,'Shin'+side)
 # Dress visible undersuit pants and adult human head/hair silhouette.
 if sky:
  sphere('HairCap',(0,-.034,1.753),(.133,.116,.107),hair,'Head')
  sphere('HairBun',(0,-.142,1.73),(.087,.073,.092),hair,'Head')
  for k in range(4):
   sphere('Fringe_'+str(k),(-.072+k*.044,.090,1.775-k*.012),(.044,.036,.058),hair,'Head')
  for k,s in enumerate([-1,1]):sphere('TempleLock_'+str(k),(s*.105,.048,1.745),(.034,.052,.086),hair,'Head')
  # Cross wrap scarf across collar / front.
  ovalring('Scarf',[(1.48,.13,.13,.018),(1.56,.124,.13,.019)],hair,rigid('Neck'))
 else:
  sphere('HairShort',(0,-.026,1.797),(.141,.119,.07),hair,'Head')
  for k in range(5):sphere('HairLock_'+str(k),((k-2)*.042,.054,1.802),(.036,.06,.035),hair,'Head')
  sphere('Beard_Chin',(0,.047,1.602),(.085,.073,.054),hair,'Head')
  for s in [-1,1]:sphere('SideBurn_'+str(s),(s*.107,.023,1.69),(.023,.045,.079),hair,'Head')
  sphere('Backpack',(0,-.159,1.295),(.142,.115,.19),leather,'Chest')
  # Broad work trousers and actual vest seam patches distinguish the Basin silhouette.
  for side,sign in [('L',-1),('R',1)]:
   sphere('Work_Trouser_Thigh_'+side,(sign*.106,.002,.72),(.113,.12,.24),pants,'Thigh'+side)
   sphere('Work_Trouser_Calf_'+side,(sign*.108,.01,.39),(.096,.105,.15),pants,'Shin'+side)
   solid('Vest_Seam_'+side,[(sign*.07,.166,1.38),(sign*.19,.141,1.37),(sign*.16,.164,1.07),(sign*.075,.167,1.05)],[(0,1,2,3)],leather,trunk)
  sphere('Toolstrap',(0,.151,1.19),(.023,.022,.21),trim,'Chest')
  # Angled waist pouch; no weapon geometry.
  sphere('Satchel',(.18,.00,.82),(.091,.091,.103),leather,'Hips')
 # Hip pouches and belt buckle
 for s in [-1,1]:sphere('Utility_Pouch_'+str(s),(s*.165,.081,.92),(.06,.058,.07),leather,'Hips')
 sphere('Buckle',(0,.161,.964),(.05,.018,.028),trim,'Hips')
else:
 # New layered dark cuirass and ceremonial belt cover unify Order identity independently from Verrin.
 solid('Guard_Cuirass',[(-.22,.176,1.39),(-.14,.211,1.44),(.14,.211,1.44),(.22,.176,1.39),(.18,.198,1.21),(0,.215,1.14),(-.18,.198,1.21)],[(0,1,2,3,4,5,6)],metal,rigid('Chest'))
 solid('Guard_Cuirass_Seam',[(-.012,.226,1.43),(.012,.226,1.43),(.009,.229,1.18),(0,.229,1.15),(-.009,.229,1.18)],[(0,1,2,3,4)],bronze,rigid('Chest'))
 ovalring('Guard_OuterBelt',[(.909,.214,.203,0),(.985,.214,.203,0)],leather,rigid('Hips'))
 sphere('Guard_UnitBadge',(0,.205,.951),(.052,.021,.029),bronze,'Hips')
 # Armor guard retains source body panels; new dark helmet with angular disciplined bronze crest, no weapon introduced.
 ovalring('Guard_Helmet',[(1.56,.096,.101,.01),(1.64,.128,.126,.01),(1.77,.131,.124,.01),(1.842,.09,.10,.01),(1.87,.005,.005,.01)],metal,rigid('Head'),sides=12)
 # Faceplate is a geometry shield panel with a closed black visor, edged bronze seams.
 solid('Guard_Faceplate',[(-.105,.115,1.76),(.105,.115,1.76),(.083,.14,1.62),(0,.155,1.585),(-.083,.14,1.62) ],[(0,1,2,3,4)],black,rigid('Head'))
 solid('Guard_Bronze_Crest',[(-.012,.139,1.825),(.012,.139,1.825),(.014,.151,1.67),(0,.163,1.62),(-.014,.151,1.67)],[(0,1,2,3,4)],bronze,rigid('Head'))
 ovalring('Guard_Collar',[(1.425,.14,.125,.015),(1.53,.113,.106,.018)],cloth,rigid('Chest'))
 ovalring('Guard_Coat',[(.53,.22,.17,-.04),(.82,.22,.17,-.03),(.98,.19,.145,0)],cloth,coatweight,sides=20,closed=False,start=math.pi*.63,end=math.pi*2.37)
 ovalring('Guard_Hem',[(.535,.224,.175,-.04),(.57,.222,.174,-.04)],trim,coatweight,sides=20,closed=False,start=math.pi*.63,end=math.pi*2.37)
# distinct assets and same inherited rig, testing short new in-place animations.
meshes=[o for o in bpy.data.objects if o.type=='MESH'];rig.animation_data_create()
def reset():
 for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0)
def key(f,s=0,shift=0):
 reset();rig.pose.bones['Hips'].location=(0,shift,0)
 for n,d in {'ThighL':13*s,'ThighR':-13*s,'ShinL':-8*max(s,0),'ShinR':-8*max(-s,0),'UpperArmL':-7*s,'UpperArmR':7*s,'Chest':1.5*s}.items():rig.pose.bones[n].rotation_quaternion=Quaternion((1,0,0),math.radians(d))
 for b in rig.pose.bones:b.keyframe_insert(data_path='rotation_quaternion',frame=f,group=b.name);b.keyframe_insert(data_path='location',frame=f,group=b.name)
for name,frames in [('Idle',[(1,0,0),(25,0,.006),(49,0,0)]),('Walk',[(1,1,-.012),(9,0,.002),(17,-1,-.012),(25,0,.002),(33,1,-.012)])]:
 a=bpy.data.actions.new(name);a.use_fake_user=True;rig.animation_data.action=a
 for f,s,t in frames:key(f,s,t)
rig.animation_data.action=None;reset();sc.frame_set(1);bpy.context.view_layer.update()
def evalcheck():
 d=bpy.context.evaluated_depsgraph_get();return {o.name:[o.evaluated_get(d).matrix_world@v.co for v in o.evaluated_get(d).data.vertices] for o in meshes}
rest=evalcheck();checks=[]
for a in bpy.data.actions:
 rig.animation_data.action=a
 for f in [1,9,17,25]:
  sc.frame_set(f);q=evalcheck()
  for n,x in q.items():
   checks.append({'clip':a.name,'frame':f,'mesh':n,'finite':all(math.isfinite(v) for z in x for v in z),'max_displacement_m':round(max((z-y).length for z,y in zip(x,rest[n])),5)})
rig.animation_data.action=None;reset();sc.frame_set(1)
def select(objs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=rig
select([rig]+meshes)
bpy.ops.export_scene.gltf(filepath=str(P/(which+'_Base.glb')),use_selection=True,export_animations=False)
rig.animation_data.action=bpy.data.actions['Idle']
bpy.ops.export_scene.gltf(filepath=str(P/(which+'_Preview.glb')),use_selection=True,export_animations=True,export_animation_mode='ACTIONS')
rig.animation_data.action=None;reset();sc.frame_set(1)
# Capsule proxy explicit, separate GLB; not part of visual skin or renderer.
bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=12,location=(0,0,.93));pr=bpy.context.object;pr.name='COL_'+which+'_Capsule';pr.scale=(.315,.315,.93);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
select([pr]);bpy.ops.export_scene.gltf(filepath=str(P/(which+'_Collision.glb')),use_selection=True,export_animations=False);pr.hide_render=True;pr.hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/(which+'.blend')),compress=True)
(P/(which+'_Manifest.json')).write_text(json.dumps({'name':which,'source':'Vanguard.blend @ cb443892, 59-bone reference rig; original meshes adapted and new garments weighted to rig','bones':[{'name':b.name,'parent':b.parent.name if b.parent else None,'rest_matrix':[list(r) for r in b.matrix_local]} for b in rig.data.bones],'meshes':[{'name':o.name,'vertices':len(o.data.vertices),'triangles':sum(len(p.vertices)-2 for p in o.data.polygons),'groups':[g.name for g in o.vertex_groups]} for o in meshes],'samples':checks,'collision':{'format':'separate GLB; visual proxy ellipsoid, approximate','height':1.86,'radius':.315},'reference':'S02_2','notes':'No equipment/weapon meshes; animations demonstration only, in-place and no foot lock or runtime integration.'},indent=2))
# Fast actual orthographic renders
sc.world=bpy.data.worlds.new('Studio');sc.world.color=(.03,.035,.04)
sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.view_settings.view_transform='AgX'
def light(n,loc,power,size,col):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.size=size;d.color=col;o=bpy.data.objects.new(n,d);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(3,4,5),420,4,(1,.9,.8));light('Fill',(-3,3,3),280,3,(.7,.87,1));light('Rim',(0,-4,3),450,3,(.9,.96,1))
bpy.ops.mesh.primitive_plane_add(size=100,location=(0,0,-.02));bpy.context.object.data.materials.append(mat('Studio floor',(.038,.047,.05)))
cd=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.type='ORTHO';cd.ortho_scale=2.05
sc.render.resolution_x=520;sc.render.resolution_y=760;sc.render.resolution_percentage=100
for label,pos in [('Front',(0,4,1.03)),('Side',(4,0,1.03)),('Back',(0,-4,1.03))]:
 cam.location=pos;cam.rotation_euler=(Vector((0,0,.92))-cam.location).to_track_quat('-Z','Y').to_euler();sc.render.filepath=str(P/(which+'_'+label+'.png'));bpy.ops.render.render(write_still=True)
