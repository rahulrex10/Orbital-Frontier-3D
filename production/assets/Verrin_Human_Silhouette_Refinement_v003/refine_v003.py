import bpy, math, json, collections,bmesh
from mathutils import Vector,Quaternion
from pathlib import Path
P=Path(__file__).resolve().parent;sc=bpy.context.scene;rig=bpy.data.objects['Vanguard'];sun=bpy.data.objects['Sunbreak'];body=bpy.data.objects['FlightSuit'];face=bpy.data.objects['Unmasked'];hair=bpy.data.objects['Crown']
meshes=[o for o in bpy.data.objects if o.type=='MESH']
def bones():return [(b.name,b.parent.name if b.parent else None,[list(r) for r in b.matrix_local]) for b in rig.data.bones]
def weight(v):return [(g.group,round(g.weight,8)) for g in v.groups]
bone_snap=bones(); old_weights={o.name:[weight(v) for v in o.data.vertices] for o in meshes};orig={o.name:[v.co.copy() for v in o.data.vertices] for o in meshes}
def reset():
 for b in rig.pose.bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
 rig.animation_data.action=None;sc.frame_set(1);bpy.context.view_layer.update()
reset()
# Original body is one connected skinned FlightSuit. Smooth a bounded amount only across anatomical soft tissue,
# excluding hand/finger, boot-toe and neck contacts. Keep all original weights and topology.
adj=[[] for _ in body.data.vertices]
for e in body.data.edges:a,b=e.vertices;adj[a].append(b);adj[b].append(a)
for _ in range(2):
 pos=[v.co.copy() for v in body.data.vertices]
 for i,v in enumerate(body.data.vertices):
  x,y,z=orig['FlightSuit'][i]
  if not adj[i] or z<.15 or z>1.52 or (abs(x)>.29 and z<1.02):continue
  avg=sum((pos[j] for j in adj[i]),Vector())/len(adj[i]);delta=(avg-pos[i])*.20
  if delta.length>.002:delta.normalize();delta*=.002
  v.co=pos[i]+delta
# Anatomical taper uses original rest bone centers and existing weights (no bone moves or reweighting).
# Reduce only radial volume around upper/forearm bone segments; hands/feet untouched.
for v in body.data.vertices:
 x,y,z=orig['FlightSuit'][v.index]
 if z<.86 or z>1.52 or abs(x)<.16:continue
 influences={body.vertex_groups[g.group].name:g.weight for g in v.groups}
 for side in ('L','R'):
  for name,factor in [('UpperArm'+side,.15),('Forearm'+side,.10)]:
   w=influences.get(name,0)
   if w<.08:continue
   b=rig.data.bones[name];a=b.head_local;c=b.tail_local;axis=c-a
   t=max(0,min(1,(v.co-a).dot(axis)/axis.length_squared))
   center=a+axis*t;v.co-= (v.co-center)*factor*w
for p in body.data.polygons:p.use_smooth=True
body.data.update()
# Connected component analysis is deterministic for exact archived v002 topology.
def components(m):
 adj=[[] for _ in m.vertices]
 for e in m.edges:a,b=e.vertices;adj[a].append(b);adj[b].append(a)
 seen=set();out=[]
 for v in m.vertices:
  if v.index in seen:continue
  q=[v.index];seen.add(v.index);g=[]
  while q:
   i=q.pop();g.append(i)
   for j in adj[i]:
    if j not in seen:seen.add(j);q.append(j)
  out.append(g)
 return out
groups=components(sun.data);assert len(groups)==256
# Keep actual story compass, a slim belt and two pouches, fabric chest panel, narrow cross strap, soft scarf,
# actual sole/toe/boot envelope, small ankle jet trim and wrist wraps. Remove majority of segmented hard plating.
keep=set([0,1,2,3,4,5,6,13,14,*range(17,22),32,67,102,*range(107,126),146,147,148,206,207,208,*range(168,186),*range(228,246)])
vertex_keep=set(i for k in keep for i in groups[k]);mat_kept={p.material_index for p in sun.data.polygons if all(i in vertex_keep for i in p.vertices)}
# Preserve all existing material primitive slots required by stock loader; each retained slot corresponds to existing meaningful cloth/boot/belt detail.
assert mat_kept==set(range(len(sun.data.materials))),mat_kept
for k in keep:
 vs=[sun.data.vertices[i] for i in groups[k]];center=sum((v.co for v in vs),Vector())/len(vs)
 for v in vs:
  x,y,z=v.co
  if k in [32,67]:
   # Chest panels: flatten thickness, retain curved original silhouette as wearable soft vest.
   v.co.y=center.y+(y-center.y)*.55-.008
   v.co.x=center.x+(x-center.x)*.96
  if k==102: v.co.y=center.y+(y-center.y)*.58+.012
  if 107<=k<=118: v.co=center+(v.co-center)*.78
  if 121<=k<=125:
   v.co.x=x*.83;v.co.y=.015+(y-.015)*.83;v.co.z=1.56+(z-1.56)*.90
  if k in [133,193]: v.co.x=center.x+(x-center.x)*.87;v.co.y=center.y+(y-center.y)*.87
  if k in [145,205]: v.co.x=center.x+(x-center.x)*.83;v.co.y=center.y+(y-center.y)*.43-.026;v.co.z=center.z+(z-center.z)*.76
  if k in [146,147,148,206,207,208]:v.co.x=center.x+(x-center.x)*.75;v.co.y=center.y+(y-center.y)*.72+.007
# BMesh delete only disconnected selected-out accessories, preserve kept vertex skin/data and material slot numbering.
bm=bmesh.new();bm.from_mesh(sun.data);bm.verts.ensure_lookup_table();bm.verts.index_update()
# custom per-vertex tag persists through BMesh reindexing so original weights can be checked.
tag=bm.verts.layers.int.new('v003_source_vertex')
for v in bm.verts:v[tag]=v.index+1
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.index not in vertex_keep],context='VERTS')
kept_weights={v[tag]-1:dict(v[bm.verts.layers.deform.active]) for v in bm.verts}
assert len(kept_weights)==len(vertex_keep)
for i,ws in kept_weights.items():
 assert sorted((k,round(w,8)) for k,w in ws.items())==sorted(old_weights['Sunbreak'][i])
bm.verts.layers.int.remove(tag)
bm.to_mesh(sun.data);bm.free();sun.data.update()
for p in sun.data.polygons:
 # Pad faces and two wrist bands use existing matte leather/slate, not metal; compass retains its original copper.
 z=p.center.z; x=p.center.x
 if abs(x)>.08 and abs(x)<.14 and .455<z<.545 and p.material_index==2:p.material_index=9
 if abs(x)>.25 and abs(z-.874)<.027 and p.material_index==4:p.material_index=0
 # Soft chest, scarf and padded wraps wear like textile; not the original sharp rigid armor.
 p.use_smooth=True
# Refine original face: reduce exaggerated brow/eye socket line and spiky silhouette, never reposition eyes separately.
# Entire face geometry remains attached to Head, topology and weights intact.
for v in face.data.vertices:
 x,y,z=v.co
 jaw=max(0,min(1,(1.69-z)/.09));v.co.x=x*(1-.025*jaw)
 if y>.08 and 1.63<z<1.69:v.co.y=y-.003*math.exp(-(x/.045)**2)
for p in face.data.polygons:p.use_smooth=True
# Reduce angular crown spikes and chin-to-hair visual contrast without replacing hairstyle.
for v in hair.data.vertices:
 x,y,z=v.co;v.co.z=z-.24*max(0,z-1.80);v.co.x=x*(.96 if abs(x)>.115 else .99)
for p in hair.data.polygons:p.use_smooth=True
face.data.update();hair.data.update()
# Matte dark ocean flight cloth and off-white soft vest; mute highlights on retained accessories.
pal={'FlightKnit':(.075,.125,.14),'Porcelain':(.60,.58,.50),'Titanium':(.07,.095,.10),'Steel':(.16,.19,.19),'Gunmetal':(.105,.14,.15),'Strap':(.16,.10,.065),'Saddle':(.23,.145,.085),'Copper':(.34,.20,.085),'Fabric':(.052,.105,.115),'Hem':(.09,.175,.18),'Violet':(.05,.085,.10),'Skin':(.65,.345,.23),'Midnight':(.025,.025,.031),'Gleam':(.043,.045,.059),'Indigo':(.028,.031,.043)}
for n,c in pal.items():
 m=bpy.data.materials[n];b=m.node_tree.nodes.get('Principled BSDF')
 b.inputs['Base Color'].default_value=(*c,1);m.diffuse_color=(*c,1)
 if n=='FlightKnit':
  nm=m.node_tree.nodes.get('Normal Map')
  if nm:nm.inputs['Strength'].default_value=.36
 if not b.inputs['Roughness'].is_linked:b.inputs['Roughness'].default_value=.88 if n not in ('Copper','Steel') else .79
 if not b.inputs['Metallic'].is_linked:b.inputs['Metallic'].default_value=.10 if n=='Copper' else 0
# Single existing FlightKnit material/primitive, actual per-vertex textile color (not generated texture).
# A warm slate trouser region, petrol fitted jacket, dark gloves give readable garments rather than uniform robot shell.
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def blend(a,b,t):return tuple((1-t)*x+t*y for x,y in zip(a,b))
attr=body.data.color_attributes.new(name='WardrobeTint',type='FLOAT_COLOR',domain='POINT')
body.data.color_attributes.active_color=attr
for v in body.data.vertices:
 x,y,z=orig['FlightSuit'][v.index]
 pants=(.035,.049,.055);jacket=(.067,.115,.126);sleeve=(.049,.086,.096);glove=(.022,.032,.035)
 col=blend(pants,jacket,smooth(.91,1.045,z))
 if abs(x)>.16 and z>.84:
  col=blend(col,sleeve,smooth(.16,.265,abs(x)))
  col=blend(col,glove,(1-smooth(.85,.94,z))*smooth(.21,.28,abs(x)))
 attr.data[v.index].color=(*col,1)
mat=bpy.data.materials['FlightKnit'];bs=mat.node_tree.nodes.get('Principled BSDF')
vc=mat.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='WardrobeTint'
mat.node_tree.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
bs.inputs['Base Color'].default_value=(1,1,1,1)
# Original rest bone positions + transforms unchanged.
assert bones()==bone_snap
for o in meshes:
 if o!=sun:assert [weight(v) for v in o.data.vertices]==old_weights[o.name],o.name
# Preserve all 13 Sunbreak surface material slots with actually retained geometry.
assert {p.material_index for p in sun.data.polygons}==set(range(13))
# Validate sampled deformation in Blender and bounded body changes. Existing clips are demonstration, not production motions.
reset()
def coords(o):
 d=bpy.context.evaluated_depsgraph_get();q=o.evaluated_get(d);return [q.matrix_world@v.co for v in q.data.vertices]
sample_mesh=[body,sun,face,hair];rest={o.name:coords(o) for o in sample_mesh};samples=[]
for a in bpy.data.actions:
 rig.animation_data.action=a
 for fr in [1,8,16,24]:
  sc.frame_set(fr);bpy.context.view_layer.update()
  for o in sample_mesh:
   p=coords(o);samples.append({'clip':a.name,'frame':fr,'mesh':o.name,'finite':all(math.isfinite(v) for q in p for v in q),'max_disp':max((q-r).length for q,r in zip(p,rest[o.name]))})
assert all(x['finite'] for x in samples)
reset()
bpy.ops.object.select_all(action='DESELECT')
for o in meshes+[rig]:o.hide_set(False);o.hide_render=False;o.hide_viewport=False;o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(P/'Verrin_v003_Base.glb'),use_selection=True,export_animations=False)
rig.animation_data.action=bpy.data.actions['Idle']
bpy.ops.export_scene.gltf(filepath=str(P/'Verrin_v003_PosePreview.glb'),use_selection=True,export_animations=True,export_animation_mode='ACTIONS')
reset();bpy.ops.wm.save_as_mainfile(filepath=str(P/'Verrin_v003.blend'),compress=True)
(P/'refinement_manifest.json').write_text(json.dumps({'source':'Verrin v002 exact archived Blender/GLB; original human stylized refinement','bone_count':59,'rest_bones_exact':True,'unchanged_other_mesh_weights':True,'retained_sunbreak_original_skin_weights':True,'original_sunbreak_components':len(groups),'retained_sunbreak_components':len(keep),'removed_sunbreak_components':len(groups)-len(keep),'old_sunbreak_vertices':len(orig['Sunbreak']),'new_sunbreak_vertices':len(sun.data.vertices),'all_13_sunbreak_material_slots_present':True,'max_body_vertex_displacement_m':max((a-v.co).length for a,v in zip(orig['FlightSuit'],body.data.vertices)),'max_face_vertex_displacement_m':max((a-v.co).length for a,v in zip(orig['Unmasked'],face.data.vertices)),'max_hair_vertex_displacement_m':max((a-v.co).length for a,v in zip(orig['Crown'],hair.data.vertices)),'samples':samples,'notes':'Source bones/rest/contacts/gear socket geometry unchanged. Skinned geometry removed only disconnected armor extras, preserved retained weights. No scars, no realistic human reproduction, render refinement only.'},indent=2))
print('V003 EXPORT COMPLETE',len(groups),len(keep),len(sun.data.vertices))
