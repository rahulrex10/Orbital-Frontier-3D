import bpy,bmesh,math,json,hashlib,struct,shutil
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
from collections import defaultdict
P=Path(__file__).resolve().parent
# Get exact material colors from live v002; independent shader work will handle runtime treatment.
bpy.ops.wm.open_mainfile(filepath=str(P/'v003/source_v002/jora_character_v002.blend'))
pal={}
for m in bpy.data.materials:
 p=m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
 if p:pal[m.name]=(list(m.diffuse_color),list(p.inputs['Base Color'].default_value),p.inputs['Roughness'].default_value,p.inputs['Metallic'].default_value)
bpy.ops.wm.open_mainfile(filepath=str(P/'v003/jora_character_v003.blend'))
ob=bpy.data.objects['Jora_Body'];rig=bpy.data.objects['Jora_Rig'];m=ob.data;sc=bpy.context.scene
rig0=[(b.name,b.parent.name if b.parent else None,list(map(list,b.matrix_local)),list(b.head_local),list(b.tail_local)) for b in rig.data.bones]
assert len(rig0)==22 and len(m.vertices)==10091
for mat in m.materials:
 if mat.name not in pal:continue
 a,b,r,metal=pal[mat.name];mat.diffuse_color=a;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=b;bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=metal
def ga(v,c,w):return math.exp(-((v-c)/w)**2)
# Shape the neck like a human trapezius/throat rather than a straight exposed cylinder.
for i in range(80):
 v=m.vertices[i].co;x,y,z=v
 # Broader neck base blends through collar, upper throat narrowed softly; shift front of under-chin back.
 v.x=x*(1+.10*ga(z,1.424,.026)-.10*ga(z,1.484,.035))
 v.y=y*(1+.06*ga(z,1.425,.027)-.065*ga(z,1.489,.026))-.0035*ga(z,1.500,.022)
 v.z=z
# Raise collar rear-side rim subtly to shorten exposed neck without shifting head, rest bones or top height.
for i in range(304,400):
 v=m.vertices[i].co;x,y,z=v
 v.z+=.008*ga(z,1.445,.025)*(0.55+0.45*max(0,min(1,-y/.055)))
# Upper cloth torso and sleeve root: close angular seam with a smoothly rounded contour, caps remain tucked.
for i in range(80,304):
 v=m.vertices[i].co;x,y,z=v
 a=ga(z,1.348,.075)*max(0,min(1,(abs(x)-.10)/.08))
 v.x=x+math.copysign(.010*a,x);v.y=y*(1+.035*a)
for start,s in [(1010,-1),(2105,1)]:
 for i in range(start,start+36):
  v=m.vertices[i].co;x,y,z=v
  # bridge only top two rings into fabric; existing rig weights unchanged
  v.x=x-s*.010*ga(z,1.353,.059);v.y=y*(1+.14*ga(z,1.345,.050));v.z=z+.005*ga(z,1.34,.06)
# Slightly mature, attentive facial silhouette: restrained cheek, lower eyelids and chin, then snap features to real surface.
for i in range(3200,5440):
 v=m.vertices[i].co;x,y,z=v
 front=max(0,min(1,y/.06))
 v.x=x*(1-.035*ga(z,1.566,.03)+.018*ga(z,1.536,.020))
 v.y=y-.003*ga(abs(x),.050,.018)*ga(z,1.579,.023)*front
 v.z=z-.0018*ga(z,1.524,.015)*ga(x,0,.03)*front
# Correct eye overlay placement against actual face. Subtle lowered upper lids, retain established iris and palette.
verts=[m.vertices[i].co.copy()for i in range(3200,5440)]
polys=[tuple(j-3200 for j in f.vertices)for f in m.polygons if all(3200<=j<5440 for j in f.vertices)]
bvh=BVHTree.FromPolygons(verts,polys,all_triangles=False)
for start,stop,sign in [(6040,6308,-1),(6309,6577,1)]:
 for i in range(start,stop+1):
  v=m.vertices[i].co;x,y,z=v;j=i-start
  if j<240:
   z=1.613+(z-1.613)*(.86 if z>1.613 else .95)
   x=sign*.03545+(x-sign*.03545)*.97
   off=.0022 if j//48<=2 else .0021
  elif j<250:off=.0023
  elif j<257:z-=.001;off=.0033
  else:off=.0014
  hit=bvh.ray_cast(Vector((x,.3,z)),Vector((0,-1,0)),.6)[0]
  if hit is not None:v.x=x;v.y=hit.y+off;v.z=z
for i in range(6578,6606):
 v=m.vertices[i].co;x,y,z=v
 h=bvh.ray_cast(Vector((x,.3,z)),Vector((0,-1,0)),.6)[0]
 if h is not None:v.y=h.y+(.0010 if i<6588 else .0013)
m.update()
# Build continuous original hand surfaces out of a palm, wrist, subtly bent digit forms.
def ellipsoid(parts,center,scale,axis=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=center)
 q=bpy.context.object;q.scale=scale
 if axis is not None:q.rotation_mode='QUATERNION';q.rotation_quaternion=Vector(axis).to_track_quat('Z','Y')
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 parts.append(q)
def segment(parts,a,b,rx,ry,overlap=1.4):
 a,b=Vector(a),Vector(b);d=b-a
 ellipsoid(parts,(a+b)/2,(rx,ry,d.length/2+min(rx,ry)*overlap),d)
def build_hand(sign):
 parts=[];side='L' if sign<0 else 'R'
 def C(x,y,z):return(sign*x,y,z)
 # Wrist nestled 12mm into cuff; palm flattened in sagittal thickness, longer distal taper.
 ellipsoid(parts,C(.302,.001,.954),(.024,.022,.024))
 ellipsoid(parts,C(.305,.002,.923),(.032,.021,.036))
 ellipsoid(parts,C(.306,.005,.898),(.034,.018,.022))
 # Digits have broad rounded knuckles and softly tapered tips, not cylinders. Finger roots overlap palm.
 for x,l,dx in [( .279,.046,-.002),(.297,.058,-.001),(.314,.055,.001),(.330,.041,.002)]:
  z=.897-(0.003 if x<.286 or x>.32 else 0)
  root=C(x,.004,z+.007);mid=C(x+dx*.5,.011,z-l*.44);tip=C(x+dx,.020,z-l)
  rad=.0085 if x<.322 else .0074
  segment(parts,root,mid,rad,.009,1.05);segment(parts,mid,tip,rad*.82,.0074,0.85)
 # Opposable thumb, starts in web (not a floating peg), tapers and curls into index side.
 segment(parts,C(.282,.005,.928),C(.267,.013,.913),.012,.010,1.1)
 segment(parts,C(.267,.013,.913),C(.270,.023,.891),.009,.0085,.8)
 bpy.ops.object.select_all(action='DESELECT')
 for q in parts:q.select_set(True)
 bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();q=bpy.context.object;q.name='Jora_ConnectedHand_'+side
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 q.data.remesh_voxel_size=.0019;bpy.ops.object.voxel_remesh()
 mod=q.modifiers.new('Smooth organic transitions','SMOOTH');mod.factor=.58;mod.iterations=5;bpy.ops.object.modifier_apply(modifier=mod.name)
 mod=q.modifiers.new('Mobile mesh budget','DECIMATE');mod.ratio=min(1,1000/max(1,len(q.data.polygons)*2));bpy.ops.object.modifier_apply(modifier=mod.name)
 # Keep a single watertight connected hand, ensure no disconnected fingers.
 adj=defaultdict(list)
 for e in q.data.edges:a,b=e.vertices;adj[a].append(b);adj[b].append(a)
 seen=set();components=[]
 for v in q.data.vertices:
  if v.index in seen:continue
  todo=[v.index];seen.add(v.index);c=[]
  while todo:
   i=todo.pop();c.append(i)
   for j in adj[i]:
    if j not in seen:seen.add(j);todo.append(j)
  components.append(c)
 assert len(components)==1, (side,[len(x)for x in components])
 info={'side':side,'vertices':len(q.data.vertices),'components':len(components),'triangles':sum(len(f.vertices)-2 for f in q.data.polygons)}
 return q,info
hands=[build_hand(-1),build_hand(1)]
# Replace only prior detached hand components. Preserve all non-hand topology and weight assignment.
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
bm=bmesh.new();bm.from_mesh(m);bm.verts.ensure_lookup_table();deform=bm.verts.layers.deform.verify()
kill=[v for v in bm.verts if 1450<=v.index<=1760 or 2545<=v.index<=2855]
assert len(kill)==622;bmesh.ops.delete(bm,geom=kill,context='VERTS')
skin=next(i for i,z in enumerate(m.materials)if z.name=='J_skin')
for q,info in hands:
 side=info['side'];hand=ob.vertex_groups['Hand'+side].index;fore=ob.vertex_groups['Forearm'+side].index
 made=[]
 for old in q.data.vertices:
  v=bm.verts.new(old.co);z=old.co.z;blend=max(0,min(1,(z-.938)/.031));blend=blend*blend*(3-2*blend)
  if blend<1:v[deform][hand]=1-blend
  if blend>0:v[deform][fore]=blend
  made.append(v)
 for f in q.data.polygons:
  nf=bm.faces.new([made[j]for j in f.vertices]);nf.material_index=skin;nf.smooth=True
 bm.normal_update()
bm.to_mesh(m);bm.free();m.update();m.calc_loop_triangles()
for q,info in hands:bpy.data.objects.remove(q,do_unlink=True)
assert rig0==[(b.name,b.parent.name if b.parent else None,list(map(list,b.matrix_local)),list(b.head_local),list(b.tail_local)) for b in rig.data.bones]
assert all(v.groups for v in m.vertices)
assert all(abs(sum(g.weight for g in v.groups)-1)<.00001 for v in m.vertices)
ob['asset_id']='CHAR.CAST.JORA@v004';rig['asset_id']='CHAR.CAST.JORA@v004'
sc.frame_set(1);bpy.context.view_layer.update();deps=bpy.context.evaluated_depsgraph_get()
def sample(f):
 sc.frame_set(f);bpy.context.view_layer.update();e=ob.evaluated_get(deps);a=e.to_mesh();v=[q.co.copy() for q in a.vertices];e.to_mesh_clear();return v
a,b,c=sample(1),sample(31),sample(61)
moved=[(x-y).length for x,y in zip(a,b)];closure=max((x-y).length for x,y in zip(a,c))
bounds=[[min(v[i] for v in a),max(v[i]for v in a)]for i in range(3)]
height=bounds[2][1]-bounds[2][0];assert abs(height-1.73400688)<.005 and closure<1e-5 and max(moved)>.002
sc.frame_set(1);bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);ob.select_set(True);bpy.context.view_layer.objects.active=rig
action=rig.animation_data.action;old=action.name;action.name='Idle'
out=P/'jora_character_v004.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_skins=True,export_animations=True,export_animation_mode='ACTIVE_ACTIONS',export_frame_range=True)
raw=out.read_bytes();n,typ=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);assert len(j['animations'])==1;j['animations'][0]['name']='Idle';buf=json.dumps(j,separators=(',',':')).encode();buf+=b' '*((-len(buf))%4);tail=raw[20+n:];out.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(buf)+len(tail))+struct.pack('<II',len(buf),typ)+buf+tail);action.name=old
shutil.copyfile(P/'v003/jora_collision_capsule.glb',P/'jora_collision_capsule.glb')
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(P/'jora_character_v004.blend'))
report={'status':'PASS','vertices':len(m.vertices),'triangles':len(m.loop_triangles),'rig_bones':len(rig.data.bones),'native_rest_matrices_exact':True,'hand_replacement': [info for q,info in hands],'material_slots':len(m.materials),'v002_material_values_restored':True,'height':height,'bounds_blender':bounds,'max_mid_idle_m':max(moved),'moved_vertices':sum(x>1e-5 for x in moved),'loop_closure_m':closure,'collision_sha256':hashlib.sha256((P/'jora_collision_capsule.glb').read_bytes()).hexdigest(),'file_sha256':hashlib.sha256(out.read_bytes()).hexdigest()}
(P/'blender_validation.json').write_text(json.dumps(report,indent=2));print(report)
# Render identical camera full/body and close hand/face proof. The animation rig remains visible only in viewport.
cam=sc.camera;sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.12
sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
for name,pos,target,scale,w,h in [('upper',(.95,3.0,1.42),(0,0,1.27),.94,640,740),('hand',(.75,.7,.95),(.304,.0,.9),.20,500,600),('face',(.95,1.9,1.74*.94),(0,0,1.74*.916),1.74*.232,600,600)]:
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
 sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.filepath=str(P/f'jora_v004_{name}.png');bpy.ops.render.render(write_still=True)
