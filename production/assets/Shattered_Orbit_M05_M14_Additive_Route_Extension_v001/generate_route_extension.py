"""Additive M05 trim collider + M14 lower access geometry. Never overwrites source kit files."""
import bpy,math,json,os,random
from mathutils import Vector
ROOT=os.path.dirname(os.path.abspath(__file__))
PARENT=os.path.dirname(ROOT)
def context_path(folder,name):
 p=os.path.join(ROOT,'qa_inputs',name);return p if os.path.isfile(p) else os.path.join(PARENT,folder,name)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
def collection(n):
 c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
visual=collection('M14_ROUTE_EXTENSION_VISUAL');proxy=collection('M14_ROUTE_EXTENSION_COLLISION');anchors=collection('M14_ANCHORS');trim=collection('M05_ADD_COLLIDERS');studio=collection('STUDIO')
M={}
def lin(h):
 return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in [int(h[i:i+2],16)/255 for i in (0,2,4)])
def mat(n,h,rough=1,metal=0,emit=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*lin(h),1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*lin(h),1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*lin(h),1);p.inputs['Emission Strength'].default_value=emit
 M[n]=m
for v in [('Limestone','A78E69',.98,0,0),('SandJoint','78604A',.99,0,0),('HoneyTrim','C1A67C',.98,0,0),('Bronze','836447',.91,.25,0),('DarkVault','4C5252',.98,0,0),('TealGuide','43918D',.94,0,.20),('GoldRune','D2A76C',.97,0,.12),('Proxy','B27F66',1,0,0)]:mat(*v)
def move(o,c):
 for x in list(o.users_collection):x.objects.unlink(o)
 c.objects.link(o)
def box(n,loc,dim,m,c=visual,bevel=.02,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot);o=bpy.context.object;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.name=n;move(o,c);o.data.materials.append(M[m])
 if bevel:
  md=o.modifiers.new('Bevel','BEVEL');md.width=min(bevel,min(dim)*.25);md.segments=1
  bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=md.name)
 return o
def beam(name,a,b,w,m,c=visual):
 a=Vector(a);b=Vector(b);d=b-a
 return box(name,(a+b)/2,(w,w,d.length),m,c,min(w*.15,.025),d.to_track_quat('Z','Y').to_euler())
def marker(n,location,role):
 o=bpy.data.objects.new(n,None);anchors.objects.link(o);o.location=location;o.empty_display_type='ARROWS';o.empty_display_size=.22;o['role']=role
 mark.append({'node':n,'blender_xyz_m':list(location),'gltf_xyz_m':[location[0],location[2],-location[1]],'role':role});return o
P=[];mark=[]
def collider(n,loc,dim,role='walkable',c=proxy,bevel=0):
 o=box(n,loc,dim,'Proxy',c,bevel);o['role']=role
 rec={'node':n,'role':role,'center_blender_xyz_m':list(loc),'dimensions_blender_xyz_m':list(dim),'top_m':loc[2]+dim[2]/2}
 P.append(rec);return o
# Exact source P_MeridianCatwalk4 bronze east trim: x=-8.7+1.26=-7.44,
# local z .36–.46, width .11, length 4, bevel .015, four instanced sections.
for i,y in enumerate([-8,-4,0,4]):
 collider('ADD_M05_ArchiveTrimEast_'+str(i),(-7.44,y,.41),(.11,4,.10),'walkable_step',trim,.015)
# Preserve only additive patch, no duplicate visual trim.
def export(n,cols):
 bpy.ops.object.select_all(action='DESELECT')
 for c in cols:
  for o in c.objects:o.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(cols[0].objects))
 bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,n),export_format='GLB',use_selection=True,export_yup=True,export_extras=True,export_animations=False)
export('m05_archive_trim_additive_colliders.glb',[trim])
trim_records=list(P);P.clear()
def deck(n,x1,x2,y1,y2,z,edge=True):
 w=x2-x1;l=y2-y1;cx=(x1+x2)/2;cy=(y1+y2)/2
 box(n+'_Stone',(cx,cy,z-.16),(w,l,.32),'Limestone',bevel=.012)
 box(n+'_BronzeBand',(cx,cy,z-.29),(w+.055,l,.08),'SandJoint',bevel=.012)
 collider('COL_'+n,(cx,cy,z-.16),(w,l,.32))
 if edge:
  # Subtle floor joints and side strips below actual top so they never protrude into collision route.
  for x in [x1+.07,x2-.07]:box(n+'_Edge',(x,cy,z+.003),(.09,l,.006),'HoneyTrim',bevel=.005)
  for i in range(1,max(1,int(l/.9))):
   y=y1+i*l/max(1,int(l/.9));box(n+'_Joint',(cx,y,z+.001),(w-.22,.018,.002),'SandJoint',bevel=0)
# Upper entrance edge only. Original main deck (x=-1.8..1.8, y=-18..-12, z2) remains unaltered.
deck('ADD_M14_UpperStairLanding',1.80,3.675,-18,-17,2)
# Source Choir top trim (x=±1.69; 0.22m wide; 0.085m rise) at the two exact crossing seams.
collider('COL_ADD_M14_SourceTrim_Entry',(1.69,-17.45,2.0425),(.22,1.10,.085),'walkable_step',proxy,.012)
collider('COL_ADD_M14_SourceTrim_Return',(-1.69,-15,2.0425),(.22,1.64,.085),'walkable_step',proxy,.012)
# Exact human-scale 24 treads: 0.27917 m run, 0.16667 m rise. Front of lower route x2.95.
stair_x=2.95;start_y=-17.;end_y=-10.3;count=24;run=(end_y-start_y)/count;rise=4/count
for i in range(count):
 y=start_y+(i+.5)*run;top=2-(i+1)*rise
 box('ADD_M14_StairTread_%02d'%i,(stair_x,y,top-.12),(1.45,run,.24),'Limestone',bevel=.006)
 box('ADD_M14_StairNose_%02d'%i,(stair_x,y-run/2+.022,top-.025),(1.40,.045,.05),'HoneyTrim',bevel=.006)
 collider('COL_ADD_M14_Stair_%02d'%i,(stair_x,y,top-.12),(1.45,run,.24))
# Stair visual stringers and safety handrails; collider rails are long sloped visual-only barrier proxy volumes separate.
for sign in [-1,1]:
 x=stair_x+sign*.68
 beam('ADD_M14_StairStringer',(x,start_y,1.72),(x,end_y,-2.28),.14,'Bronze')
 rail_end=22 if sign==-1 else 24
 for j in range(0,rail_end+1,4):
  y=start_y+j*run;z=2-j*rise
  box('ADD_M14_StairPost',(x,y,z+.45),(.09,.10,.90),'Bronze',bevel=.008)
  collider('COL_ADD_M14_StairPost_%s_%02d'%(sign,j),(x,y,z+.45),(.09,.10,.90),'barrier')
 beam('ADD_M14_StairRail',(x,start_y,2.92),(x,start_y+rail_end*run,2.92-rail_end*rise),.095,'Bronze')
 # aligned segmented rail proxies; side barrier, never floor support.
 for i in range(6):
  a=i*4;b=min((i+1)*4,rail_end)
  if a>=b:continue
  p1=Vector((x,start_y+a*run,2-a*rise+.92));p2=Vector((x,start_y+b*run,2-b*rise+.92))
  o=beam('COL_ADD_M14_StairRail_%s_%02d'%(sign,i),p1,p2,.095,'Proxy',proxy)
  o['role']='barrier'
  P.append({'node':o.name,'role':'barrier','center_blender_xyz_m':list(o.location),'dimensions_blender_xyz_m':list(o.dimensions),'rotation_euler':list(o.rotation_euler)})
# lower landing and return underpass. Floor tops connected without artificial gap.
deck('ADD_M14_LowerCrossDeck',-.92,2.225,-11.02,-9.60,-2)
deck('ADD_M14_LowerStairLanding',2.225,3.675,-10.30,-9.60,-2)
# Explicit thin bronze seam plate closes the geometric transition between the final tread and landing.
box('ADD_M14_StairSeamPlate',(2.95,-10.30,-2.010),(1.45,.10,.030),'Bronze',bevel=.002)
collider('COL_ADD_M14_StairSeamPlate',(2.95,-10.30,-2.010),(1.45,.10,.030))
deck('ADD_M14_LowerUnderpass',-.92,.92,-11.50,-11.02,-2)
deck('ADD_M14_WorkerSafePlatform',-1.58,1.58,-14.30,-11.50,-2)
deck('ADD_M14_LadderApproach',-3.42,.92,-15.78,-14.30,-2)
# Top ladder exit deliberately leaves access edge open, ladder itself stays outside platform x<-2.80.
deck('ADD_M14_UpperLadderLanding',-2.80,-1.80,-15.82,-14.18,2)
# Coherent lower rail strips, avoid intersecting walk route junctions; beam and simple proxies.
def rail(n,a,b):
 p1=Vector(a);p2=Vector(b);vec=p2-p1
 for j in range(max(2,round(vec.length/.8)+1)):
  t=j/(max(2,round(vec.length/.8)+1)-1);p=p1+vec*t
  box(n+'_Post',tuple(p+Vector((0,0,.43))),(.10,.10,.88),'Bronze',bevel=.008)
  collider('COL_'+n+'_Post_'+str(j),tuple(p+Vector((0,0,.43))),(.10,.10,.88),'barrier')
 beam(n+'_Handrail',p1+Vector((0,0,.90)),p2+Vector((0,0,.90)),.095,'HoneyTrim')
 # horizontal rail proxy along line (axis-aligned).
 loc=(p1+p2)/2+Vector((0,0,.90));dims=(max(.095,abs(vec.x)),max(.095,abs(vec.y)),.095)
 collider('COL_'+n+'_Rail',tuple(loc),dims,'barrier')
rail('ADD_M14_UpperStairSouth',(1.82,-17.94,2),(3.60,-17.94,2))
rail('ADD_M14_UpperStairOuter',(3.60,-17.94,2),(3.60,-17.02,2))
rail('ADD_M14_CrossNorth',(.96,-9.67,-2),(3.60,-9.67,-2))
rail('ADD_M14_CrossSouth',(1.57,-10.96,-2),(2.10,-10.96,-2))
rail('ADD_M14_WorkerEast',(1.51,-14.26,-2),(1.51,-11.55,-2))
rail('ADD_M14_WorkerWest',(-1.51,-14.26,-2),(-1.51,-11.55,-2))
rail('ADD_M14_LadderApproachNorth',(-3.38,-14.35,-2),(-1.57,-14.35,-2))
rail('ADD_M14_LadderApproachSouth',(-3.38,-15.72,-2),(.82,-15.72,-2))
rail('ADD_M14_UpperLandingNorth',(-2.76,-14.22,2),(-1.82,-14.22,2))
rail('ADD_M14_UpperLandingSouth',(-2.76,-15.78,2),(-1.82,-15.78,2))
# Optional vault cue, human-scale .56m wall, with uninterrupted x=0 bypass and separate action anchors.
box('ADD_M14_OptionalVaultBlock',(.90,-12.88,-1.72),(.72,.24,.56),'SandJoint',bevel=.025)
box('ADD_M14_OptionalVaultCap',(.90,-12.88,-1.44),(.77,.27,.055),'HoneyTrim',bevel=.012)
collider('COL_ADD_M14_OptionalVaultBlock',(.90,-12.88,-1.706),(.77,.27,.588),'vault_obstacle')
# Ladder physically present, not a proven controller. Climber stays outside upper landing edge x<=-2.80.
for s in [-1,1]:
 y=-15+s*.36
 box('ADD_M14_LadderRail',(-3.36,y,0),(.085,.085,4.26),'Bronze',bevel=.008)
 collider('COL_ADD_M14_LadderRail_'+str(s),(-3.36,y,0),(.085,.085,4.26),'climb_structure')
for i in range(15):
 z=-1.87+i*.27
 box('ADD_M14_LadderRung_%02d'%i,(-3.36,-15,z),(.09,.72,.07),'HoneyTrim',bevel=.01)
 collider('COL_ADD_M14_LadderRung_%02d'%i,(-3.36,-15,z),(.09,.72,.07),'climb_structure')
# Purposeful amber/teal marker forms; not dynamic lighting, no busy ornament.
for name,x,y,z in [('StairTop',2.95,-17.48,2),('StairBase',2.95,-10.05,-2),('Worker',-.50,-13.78,-2),('LadderBase',-3.05,-15,-2),('Exit',-2.50,-15,2)]:
 box('ADD_M14_'+name+'_Guide',(x,y,z+.006),(.36,.22,.012),'TealGuide',bevel=.003)
# named anchors which runtime can consume; all coordinates explicit. Anchor positions are foot points unless noted.
marker('ANCHOR_M14_UpperRoute_Entry',(1.48,-17.45,2),'original upper deck seam')
marker('ANCHOR_M14_StairTop',(2.95,-17.45,2),'safe stair landing')
marker('ANCHOR_M14_StairBase',(2.95,-10.10,-2),'safe stair landing')
marker('ANCHOR_M14_LowerCross',(0,-10.30,-2),'safe lower route checkpoint')
marker('ANCHOR_M14_WorkerAssist',(0,-13.78,-2),'safe lower worker interaction')
marker('ANCHOR_M14_VaultApproach',(.90,-12.18,-2),'proposed vault approach on supported floor')
marker('ANCHOR_M14_VaultLanding',(.90,-13.58,-2),'proposed vault landing on supported floor')
marker('ANCHOR_M14_LadderBase',(-3.05,-15,-2),'proposed climb foot start, controller needed')
marker('ANCHOR_M14_LadderTop',(-3.05,-15,2),'proposed climb foot end, not walkable until disembark')
marker('ANCHOR_M14_LadderExit',(-2.5,-15,2),'supported upper landing after disembark')
marker('ANCHOR_M14_UpperRoute_Return',(-1.48,-15,2),'original upper deck seam')
# Collapse additive static visual mesh by material (few draw calls), preserve all collision and anchor nodes.
objs=list(visual.objects)
bpy.ops.object.select_all(action='DESELECT')
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join()
ob=bpy.context.object;ob.name='ADD_M14_LowerRouteVisual'
# Actual GLB with anchors+geometry; keep existing source context excluded from export.
export('m14_choir_lower_route_additive_visual.glb',[visual,anchors])
export('m14_choir_lower_route_additive_colliders.glb',[proxy])
def count(col):
 tris=0;mesh=0
 for o in col.objects:
  if o.type=='MESH':o.data.calc_loop_triangles();tris+=len(o.data.loop_triangles);mesh+=1
 return {'mesh_objects':mesh,'triangles':tris}
data={'schema':1,'pack':'ENV.ROUTE.M05_M14.ADDITIVE@v001','source_patches':{'M05':{'source':'Meridian P_MeridianCatwalk4 east edge bronze trim; source visual unchanged','file':'m05_archive_trim_additive_colliders.glb','colliders':trim_records,'known_visual_trim':{'x_m':-7.44,'width_m':.11,'blender_y_start_m':-10,'blender_y_end_m':6,'bottom_m':.36,'top_m':.46,'bevel_m':.015},**count(trim)}},'M14':{'source':'Vale Choir Below v001. Additive route descends from existing upper deck. Original upper path remains unchanged and primary safe alternative.','visual':'m14_choir_lower_route_additive_visual.glb','collision':'m14_choir_lower_route_additive_colliders.glb','visual_stats':count(visual),'collision_stats':count(proxy),'colliders':P,'anchors':mark,'stair':{'count':count if False else 24,'run_m':run,'rise_m':rise,'upper_m':2,'lower_m':-2,'width_m':1.45},'route_blender_xyz_m':[[1.48,-17.45,2],[2.95,-17.45,2],[2.95,-17,2],[2.95,-10.30,-2],[0,-10.30,-2],[0,-13.78,-2],[0,-15,-2],[-3.05,-15,-2]],'stairs_safe_reverse':True,'ladder_proposed_vertical_route':True,'vault_proposed_contact_animation':True,'scope':'Geometry only, collision proxies and named action anchors. Real parkour/climb contact controller not implemented.'}}
json.dump(data,open(os.path.join(ROOT,'route_extension_manifest.json'),'w'),indent=2)
# Store editable additive-only scene before adding context for rendering.
for c in [trim,proxy]:
 for o in c.objects:o.hide_render=True;o.hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'pursuit_choir_route_extension.blend'))
# Render additive geometry alone with real actual stairs and ladder.
sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.06,.08,.09,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.64
def light(n,pos,power,color,size,target):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(n,d);studio.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
key=light('Key',(5,-15,9),1750,(1,.86,.68),7,(0,-13,0));fill=light('Fill',(-6,-8,4),840,(.72,.86,.90),7,(0,-13,-1))
camdata=bpy.data.cameras.new('Camera');camdata.type='ORTHO';cam=bpy.data.objects.new('Camera',camdata);studio.objects.link(cam);sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.12;sc.view_settings.view_transform='AgX';sc.render.resolution_x=900;sc.render.resolution_y=680;sc.render.resolution_percentage=100
def render(name,pos,target,scale,perspective=False):
 camdata.type='PERSP' if perspective else 'ORTHO'
 if perspective:camdata.lens=34
 else:camdata.ortho_scale=scale
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();sc.render.filepath=os.path.join(ROOT,name);bpy.ops.render.render(write_still=True)
render('M14_LowerRoute_Additive_Overview.png',(11,-24,10),(0,-13.8,-.4),11.5)
render('M14_LowerRoute_Ladder_Vault.png',(-9,-7,4),(0,-13.7,-.4),10)
# Real source Choir geometry loaded only for context render. Original GLB files unchanged.
before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=context_path('vale_prototype','m14_choir_below_scene.glb'));context=set(bpy.data.objects)-before
key.data.energy=1900;key.location=(3,-17,4);key.rotation_euler=(Vector((1,-13,-1))-key.location).to_track_quat('-Z','Y').to_euler()
fill.data.energy=1800;fill.location=(-3,-12,-.5);fill.rotation_euler=(Vector((0,-12,-1))-fill.location).to_track_quat('-Z','Y').to_euler()
light('LowerAmber',(2,-9,-.3),350,(1,.75,.48),3,(0,-13,-2))
render('M14_LowerRoute_Actual_Context.png',(2.7,-17.6,3.15),(1,-10.7,-.6),0,True)
render('M14_Worker_Actual_Context.png',(0,-15.3,-.55),(0,-10.3,-1.1),0,True)
# M05 genuine original visible trim close-up, no fake duplicated visible geometry. Existing render can be kept when source unchanged.
if os.environ.get('SKIP_M05_RENDER')=='1':
 print('ADD ROUTE GENERATION COMPLETE (M05 unchanged render retained)');raise SystemExit(0)
for o in context:o.hide_render=True
for o in visual.objects:o.hide_render=True
for o in anchors.objects:o.hide_render=True
before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=context_path('meridian_prototype','meridian_assembled_scene.glb'))
for o in bpy.data.objects:
 if o not in before:o.hide_render=False
key.location=(-5,-3,4);key.data.energy=580;key.rotation_euler=(Vector((-7.45,0,.4))-key.location).to_track_quat('-Z','Y').to_euler()
fill.location=(-10,2,5);fill.data.energy=450;fill.rotation_euler=(Vector((-7.45,0,.4))-fill.location).to_track_quat('-Z','Y').to_euler()
render('M05_OriginalTrim_Context.png',(-5.2,-3.2,2.4),(-7.44,0,.4),5.3)
print('ADD ROUTE GENERATION COMPLETE')
