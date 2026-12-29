"""Original localized fictional anomaly and resonance assembly. Blender 4.3.2.
No physical event horizon simulation, no singularity traversal, no gameplay implementation.
Reuses original already-archived orbital and Lumen geometry, with named pivot assemblies.
"""
import bpy, math, json, os, random
from math import sin,cos,pi
from mathutils import Vector,Matrix,Quaternion
ROOT=os.path.dirname(os.path.abspath(__file__))
rng=random.Random(94731)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
s=bpy.context.scene;s.unit_settings.system='METRIC';s.unit_settings.scale_length=1
def coll(n):
 c=bpy.data.collections.new(n);s.collection.children.link(c);return c
AN=coll('M05_BrokenRelay_Anomaly_M17_Echo');CR=coll('M07_Resonance_Assembly');CO=coll('Safe_Boundary_Markers_Only');RE=coll('Preview_Only');DEP=coll('Existing_Catalog_Dependency_Source')
def srgb(h):return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in (int(h[i:i+2],16)/255 for i in (0,2,4)))
def mat(n,h,em=.0,rough=.83):
 m=bpy.data.materials.new(n);m.use_nodes=True;m.diffuse_color=(*srgb(h),1);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=m.diffuse_color;p.inputs['Roughness'].default_value=rough
 if em:p.inputs['Emission Color'].default_value=m.diffuse_color;p.inputs['Emission Strength'].default_value=em
 return m
BLACK=mat('Void_Ink','030508',0,.99);p=BLACK.node_tree.nodes.get('Principled BSDF');p.inputs['Specular IOR Level'].default_value=0
AMBER=mat('Dust_Ochre','A67E54',.35);CREAM=mat('Fine_Inner_Light','F1D8A0',.74)
COPPER=mat('Copper_Deep','785453',.2);ORANGE=mat('Dust_Aged_Amber','D5A36D',.33);COOL=mat('Dust_Slate','657C88',.15);DIM=mat('Dust_Dark','3C4D5B',.05)
TEAL=mat('Crystal_SoftAqua','81C6C5',.55);FACET=mat('Crystal_LightFacet','C5E0D4',.40);SHADOW=mat('Crystal_DeepFacet','407678',.12)
WARNING=mat('Boundary_Marker_Pale','DD7D4F',.2)
def mesh(name,verts,faces,mats,col,ix=None):
 d=bpy.data.meshes.new(name+'_Mesh');d.from_pydata(verts,[],faces);d.update();o=bpy.data.objects.new(name,d);col.objects.link(o)
 for m in mats:d.materials.append(m)
 if ix:
  for p,i in zip(d.polygons,ix):p.material_index=i
 return o
def empty(name,col,xyz=(0,0,0)):
 o=bpy.data.objects.new(name,None);col.objects.link(o);o.location=xyz;o.empty_display_type='PLAIN_AXES';return o
def parent(o,p):o.parent=p;return o
def adopt(o,col):
 for c in list(o.users_collection):c.objects.unlink(o)
 col.objects.link(o)
# True geometry sphere. Dark opaque body is artistic occultation only.
bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=4.15,location=(0,0,0));core=bpy.context.object;core.name='P_RelayAnomaly_DarkCore';adopt(core,AN);core.data.materials.append(BLACK)
for p in core.data.polygons:p.use_smooth=True
core['asset_id']='ENV.RELAY_ANOMALY.VISUAL.DARKCORE@v001';core['purpose']='opaque artistic occlusion core, not simulated black hole'
# Thin multi-layer spiral/accretion bands; deliberately separate broad stylized dusty streaks.
def ribbon(n,inner,outer,a0,span,swell,z,col,mats,steps=88,phase=0,spiral=0,parent_obj=None):
 verts=[];faces=[];ix=[]
 for j in range(steps+1):
  q=j/steps;a=a0+span*q
  taper=.22+.78*sin(pi*q)**.6
  mid=(inner+outer)/2+spiral*(q-.5)+swell*sin(3*a+phase)
  half=(outer-inner)*.5*taper
  zz=z+.06*sin(2*a+phase)
  verts.extend([((mid-half)*cos(a),(mid-half)*sin(a),zz),((mid+half)*cos(a),(mid+half)*sin(a),zz)])
 for j in range(steps):
  faces.append((2*j,2*j+1,2*j+3,2*j+2));ix.append(min(len(mats)-1,int((sin(j*.21+phase)*.5+.5)*len(mats))))
 o=mesh(n,verts,faces,mats,col,ix)
 if parent_obj:parent(o,parent_obj)
 return o
def arc_tube(name,r,radius,a0,span,col,mats,parent_obj=None,plane='XY',steps=100,n=5):
 v=[];f=[];ix=[]
 for j in range(steps+1):
  a=a0+span*j/steps
  for i in range(n):
   b=2*pi*i/n;x=(r+radius*cos(b))*cos(a);y=(r+radius*cos(b))*sin(a);z=radius*sin(b)
   v.append((x,y,z) if plane=='XY' else (x,z,y))
 for j in range(steps):
  for i in range(n):f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i));ix.append(0)
 o=mesh(name,v,f,mats,col,ix)
 if parent_obj:parent(o,parent_obj)
 return o
disc=empty('Accretion_Disc_Pivot',AN)
disc['asset_id']='ENV.RELAY_ANOMALY.VISUAL.DISC_ASSEMBLY@v001'
for i in range(4):
 ribbon('Inner_Light_Band_'+str(i),4.25+i*.25,4.55+i*.30,i*.9,pi*1.83,.09,-.05+i*.026,AN,[CREAM,ORANGE,AMBER],100,i*.8,.25,disc)
for i in range(14):
 radius=5.2+i*.64;start=rng.uniform(0,2*pi);span=rng.uniform(pi*.92,pi*1.69)
 mats=([AMBER,ORANGE,CREAM] if i<5 else [COPPER,AMBER,ORANGE] if i<10 else [DIM,COOL,COPPER])
 ribbon('Spiral_Dust_Band_'+str(i),radius-.16,radius+.32,start,span,.14,-.15+i*.012,AN,mats,82,rng.uniform(0,6),rng.uniform(1.1,2.1),disc)
# Clear curved ring in orthogonal plane, a visual shorthand for bent light. Not physically accurate lensing.
rim=empty('Occultation_Rim_Pivot',AN);rim.rotation_euler=(math.radians(8),math.radians(16),math.radians(-12))
rim['asset_id']='ENV.RELAY_ANOMALY.VISUAL.RIM@v001'
for i,(r,rad,mat0) in enumerate([(4.50,.085,CREAM),(4.76,.062,ORANGE),(5.01,.035,AMBER)]):
 arc_tube('Occultation_Arc_'+str(i),r,rad,.08+(.2*i),pi*1.73,AN,[mat0],rim,'XZ',110,6)
# Three long tapered ribbons in a different plane, real geometry, dark exterior.
streams=empty('DustStream_Pivot',AN);streams.rotation_euler=(math.radians(9),math.radians(-12),0)
streams['asset_id']='ENV.RELAY_ANOMALY.VISUAL.DUSTSTREAM@v001'
for i in range(3):ribbon('Trailing_Dust_Stream_'+str(i),11.7+i*.95,12.28+i*.95,1.5+i*.54,pi*.90,.2,-.02+i*.055,AN,[DIM,COOL,AMBER],95,phase=i,spiral=4.0,parent_obj=streams)
# Import prior catalog GLBs strictly as original geometry reuse, not new catalog assets.
SOURCE={}
def import_named(file,names):
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,file))
 new=set(bpy.data.objects)-before
 for name in names:
  ob=next(o for o in new if o.name==name)
  # retain mesh data and material, center by mesh AABB in local coords. Account for object rotation/scale, no translation.
  copy=ob.data.copy();matrix=ob.matrix_world.to_3x3();copy.transform(matrix.to_4x4())
  bb=[v.co.copy() for v in copy.vertices];center=Vector([(min(v[k] for v in bb)+max(v[k] for v in bb))*.5 for k in range(3)])
  copy.transform(Matrix.Translation(-center));SOURCE[name]=(copy,ob.get('asset_id',''),file)
 for ob in new:bpy.data.objects.remove(ob,do_unlink=True)
import_named('../orbital_prototype/orbital_modular_kit.glb',['P_RingFragment_A','P_RingFragment_B','P_HullDebris','P_FloatingRock','P_FloatingRock_B','P_RingTruss'])
import_named('../lumen_prototype/lumen_modular_kit.glb',['P_LumenPrismGateRing','P_LumenCrystalSpire'])
def instance(name,source,col,xyz,scale=1,rot=(0,0,0),p=None):
 d,id,file=SOURCE[source];o=bpy.data.objects.new(name,d);col.objects.link(o);o.location=xyz;o.scale=(scale,scale,scale) if isinstance(scale,(int,float)) else scale;o.rotation_euler=rot
 o['source_asset_id']=id;o['source_catalog_path']=file;o['source_node']=source
 if p:parent(o,p)
 return o
debris=empty('Relay_Debris_Orbit_Pivot',AN);debris['asset_id']='ENV.RELAY_ANOMALY.VISUAL.DEBRIS_LAYOUT@v001'
# Sparse nearby relay wreckage (outside visual core), not an exact station reconstruction.
for i,(name,r,a,z,sc0) in enumerate([
 ('P_RingFragment_A',21,.57,1.4,1.35),('P_RingFragment_B',22,.92,-.8,1.25),('P_RingTruss',23,.27,1.2,1.10),('P_HullDebris',17,.05,1.5,1.2),
 ('P_FloatingRock_B',17,2.17,.8,.8),('P_FloatingRock',22,3.32,1.9,.58),('P_FloatingRock',18,4.8,-.4,.48),('P_HullDebris',17,5.62,1.2,.63),('P_FloatingRock',20,5.4,1.2,.45),('P_HullDebris',24,1.72,.9,.58),
 ('P_FloatingRock_B',25,2.6,-1.4,.65),('P_RingFragment_A',24,4.15,-1.9,.52)]):
 instance('OrbitDebris_'+str(i).zfill(2),name,AN,(r*cos(a),r*sin(a),z),sc0,tuple(rng.uniform(-1,1) for _ in range(3)),debris)
# Separate authored marker geometry, not colliders by itself: integration shall create exclusion sphere R16m / caution R21m.
for r,name in [(16,'ForbiddenVolume'),(21,'CautionBoundary')]:
 for j in range(24):arc_tube(name+'_Marker_'+str(j).zfill(2),r,.035,j*2*pi/24+0.03,2*pi/24*.36,CO,[WARNING],None,'XY',5,4)
# Separate coarse spherical exclusion proxy, hidden render. Not real event horizon.
bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=16);bound=bpy.context.object;bound.name='COL_FictionalAnomaly_ForbiddenSphere_R16';adopt(bound,CO);bound.data.materials.append(WARNING);bound['shape']='sphere';bound['radius_m']=16.;bound['purpose']='proposed level-design guard volume only; not physics and not actual event horizon'
# M07 resonance gyroscope arrangement: use existing gate and spire geometry; new visual core facet overlay on mirrored spires not copied model.
crystal=empty('Resonance_Crystal_Pivot',CR)
for i,rot in enumerate([(0,0,0),(pi,0,0)]):
 instance('Resonance_ReusedCrystal_'+str(i),'P_LumenCrystalSpire',CR,(0,0,(1 if i==0 else -1)*.87),1.06,rot,crystal)
# Sculpt original central luminous faceted prism: new geometry (caps of reused spires stay separate).
v=[(0,0,2.1),(0,0,-2.1)]+[(1.04*cos(i*pi/3),1.04*sin(i*pi/3),0) for i in range(6)];f=[];ix=[]
for i in range(6):f.extend([(0,2+i,2+(i+1)%6),(1,2+(i+1)%6,2+i)]);ix.extend([i%3,(i+1)%3])
o=mesh('P_Resonance_FacetedCore',v,f,[TEAL,FACET,SHADOW],CR,ix);parent(o,crystal);o['asset_id']='ENV.RELAY_ANOMALY.VISUAL.RESONANCE_CORE@v001'
axes=[(0,0,0),(.9,.85,.42),(-.87,.51,-.72)]
rp=[]
for i,(scale,rot) in enumerate(zip([.72,.91,1.1],axes)):
 # Pivots at assembly origin; orient reused gate's XZ plane, each rotor axis independent of rest orientation.
 root=empty('Resonance_Rotor_'+str(i)+'_Tilt',CR);root.rotation_euler=rot
 pivot=empty('Resonance_Rotor_'+str(i)+'_Spin',CR);parent(pivot,root);rp.append(pivot)
 o=instance('Resonance_Ring_'+str(i),'P_LumenPrismGateRing',CR,(0,0,0),scale,(0,0,0),pivot)
# Purely visual animation: 4 seconds, smooth loop, 360 deg spin; key quaternions each 45°.
s.frame_start=1;s.frame_end=121;s.render.fps=30
def spin(obj,name,axis,turns,frames=121):
 obj.rotation_mode='QUATERNION';obj.animation_data_create();act=bpy.data.actions.new(name);obj.animation_data.action=act
 for i in range(17):
  f=1+(frames-1)*i/16;obj.rotation_quaternion=Quaternion(Vector(axis),2*pi*turns*i/16);obj.keyframe_insert(data_path='rotation_quaternion',frame=f)
 for fc in act.fcurves:
  for k in fc.keyframe_points:k.interpolation='LINEAR'
 return act
spin(disc,'Anomaly_Disc_VisualLoop',(0,0,1),1)
spin(debris,'Debris_VisualLoop',(0,0,1),-1)
# No false orbital rates; slower loop via runtime playback scaling. Dust static tilted for readable scene.
spin(crystal,'Resonance_Crystal_VisualLoop',(0,0,1),1)
for i,p in enumerate(rp):spin(p,'Resonance_Ring_'+str(i)+'_VisualLoop',(0,1,0),(-1 if i==1 else 1))
s.frame_set(1);bpy.context.view_layer.update()
def export(name,objs,anim=False):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 kwargs=dict(filepath=os.path.join(ROOT,name),export_format='GLB',use_selection=True,export_materials='EXPORT',export_extras=True,export_yup=True,export_animations=anim)
 if anim:kwargs.update(export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_range=False)
 bpy.ops.export_scene.gltf(**kwargs);bpy.ops.object.select_all(action='DESELECT')
export('relay_anomaly_visual.glb',list(AN.objects),True)
export('resonance_crystal_assembly.glb',list(CR.objects),True)
export('anomaly_safe_boundary_markers.glb',[o for o in CO.objects if o!=bound],False)
export('anomaly_forbidden_volume_proxy.glb',[bound],False)
# scene source metadata: new visual meshes and reused exact assets labeled.
def stats(col):
 t=0;pr=0
 for o in col.objects:
  if o.type=='MESH':o.data.calc_loop_triangles();t+=len(o.data.loop_triangles);pr+=len(set(p.material_index for p in o.data.polygons))
 return dict(triangles=t,primitives=pr,objects=len(col.objects))
manifest={'status':'base exported, game integration pending','missions':{'M05':'Broken Relay: one localized fictional anomaly incident, never traverse core','M17':'Vale incursion echo only; same assembly with optional altered palette/scale later','M07':'The Hollow Gate: separate triple ring resonance crystal, unrelated to black hole event'},'coordinate':'Blender metres Z-up, glTF +Y up; all assemblies local pivot origin at center','reference_user_uploads':['171734.png','171731.png'],'new_assets':[core.get('asset_id'),disc.get('asset_id'),rim.get('asset_id'),streams.get('asset_id'),debris.get('asset_id'),'ENV.RELAY_ANOMALY.VISUAL.RESONANCE_CORE@v001'],'reused_catalog_nodes':[{ 'node':n,'source_asset_id':v[1],'file':v[2]} for n,v in SOURCE.items()],'files':{'relay_anomaly_visual.glb':stats(AN),'resonance_crystal_assembly.glb':stats(CR),'anomaly_forbidden_volume_proxy.glb':{'shape':'sphere','radius_m':16,'render':False},'anomaly_safe_boundary_markers.glb':{'radii_m':[16,21],'render':'optional navigation presentation only'}},'visual_params':{'dark_core_radius_m':4.15,'disc_outer_radius_approx_m':16,'forbidden_visual_guard_radius_m':16,'caution_radius_m':21,'preview_clip_seconds':4,'suggested_playback_speed':.08,'notes':'arbitrary fictional visualization units, no force law, no gravitational trajectory, no capture/escape implementation; visual loop can be slowed, stopped, faded by engine; not scientific/rendered lensing.'},'reused_ring_note':'P_LumenPrismGateRing imported from archived GLB; source mesh transformed to centered pivot, scaled/rotated as separate instances; no recreated geometry. Reused P_LumenCrystalSpire integrated with new faceted luminous prism, as separate nodes.'}
json.dump(manifest,open(os.path.join(ROOT,'anomaly_manifest.json'),'w'),indent=2)
# Render setup, actual geometry only, no flat picture. Preview markers hidden by default.
for o in CO.objects:o.hide_render=True;o.hide_set(True)
world=bpy.data.worlds.new('DeepSpace');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(*srgb('141D2C'),1);world.node_tree.nodes['Background'].inputs[1].default_value=.65;s.world=world
def light(n,e,c,loc,size):
 d=bpy.data.lights.new(n,'AREA');o=bpy.data.objects.new(n,d);RE.objects.link(o);o.location=loc;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler();d.energy=e;d.color=c;d.shape='DISK';d.size=size
light('Amber_Starlight',26000,(1,.77,.53),(10,-30,28),28);light('Cool_Nebula_Fill',22000,(.64,.8,1),(-18,20,10),25)
cd=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',cd);RE.objects.link(cam);cd.type='ORTHO';s.camera=cam
s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=False;s.render.threads_mode='FIXED';s.render.threads=2;s.render.image_settings.file_format='PNG';s.render.resolution_x=1120;s.render.resolution_y=810;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
def setup(col,loc,scale):
 for c in (AN,CR):
  for o in c.objects:o.hide_render=(c!=col);o.hide_set(c!=col)
 cam.location=loc;cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;s.frame_set(1);bpy.context.view_layer.update()
setup(AN,(13,-48,29),61);s.render.filepath=os.path.join(ROOT,'relay_anomaly_preview.png');bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'relay_anomaly_base.blend'));bpy.ops.render.render(write_still=True)
setup(CR,(11,-18,12),17.5);s.render.filepath=os.path.join(ROOT,'resonance_crystal_preview.png');bpy.ops.render.render(write_still=True)
print('DONE',manifest['files'],flush=True)
