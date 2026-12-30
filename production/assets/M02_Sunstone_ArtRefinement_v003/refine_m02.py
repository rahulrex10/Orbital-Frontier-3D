import bpy,math,json,hashlib,os
from pathlib import Path
P=Path(__file__).resolve().parent; S=P/'source_v002'
bpy.ops.wm.open_mainfile(filepath=str(S/'M02_Glider_Route_Addendum_v002.blend'));sc=bpy.context.scene
G=bpy.data.collections['M02_BeautyScene'];E=bpy.data.collections['M02_V002_GliderRoute_Visual'];K=bpy.data.collections['M02_ModularKit']
def sig(o):
 d=o.data
 return hashlib.sha256(str((o.name,tuple(round(q,7) for row in o.matrix_world for q in row),[(tuple(v.co))for v in d.vertices],[tuple(p.vertices)for p in d.polygons])).encode()).hexdigest()
bpy.context.view_layer.update();before={o.name:sig(o)for c in [G,E,K]for o in c.objects}
sc.render.engine='CYCLES';sc.cycles.samples=22;sc.cycles.use_denoising=False;sc.cycles.max_bounces=4;sc.render.resolution_x=1000;sc.render.resolution_y=563;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.camera=bpy.data.objects['M02 matched hero camera']
# Recovered same-camera before render from interrupted first run; rerender only when absent.
if not (P/'M02_V003_Before.png').is_file():
 sc.render.filepath=str(P/'M02_V003_Before.png');bpy.ops.render.render(write_still=True)
names=['ochre','russet','buff','sienna','pale','shade','strata','distant'];seen=set();uv_count=0
for c in [G,E,K]:
 for ob in c.objects:
  d=ob.data
  if d.name in seen or not any(m and m.name in names for m in d.materials):continue
  seen.add(d.name);uv=d.uv_layers.get('PaintedStoneUV') or d.uv_layers.new(name='PaintedStoneUV');d.uv_layers.active=uv
  for face in d.polygons:
   ax=max(range(3),key=lambda k:abs(face.normal[k]));a,b=[k for k in range(3)if k!=ax]
   for loop in face.loop_indices:
    q=d.vertices[d.loops[loop].vertex_index].co;uv.data[loop].uv=(q[a]/2.9,q[b]/2.9)
  uv_count+=1
for n in names:
 m=bpy.data.materials[n];nt=m.node_tree;p=nt.nodes.get('Principled BSDF');image=bpy.data.images.load(str(P/'textures'/(n+'_painted.png')),check_existing=True)
 image.pack();node=nt.nodes.new('ShaderNodeTexImage');node.name='V003_PaintedSandstone';node.label='Original 256px painted geological tile';node.image=image;node.interpolation='Linear';node.extension='REPEAT';nt.links.new(node.outputs['Color'],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.93
def lin(h):
 return tuple((q/12.92 if q<=.04045 else ((q+.055)/1.055)**2.4)for q in (int(h[i:i+2],16)/255 for i in(0,2,4)))
for n,h in {'water':'51888E','deep':'356873','shallow':'78A9A7','foam':'B6CECA','sage':'727B56','olive':'94966A','wood':'705842','ink':'51443C'}.items():
 m=bpy.data.materials[n];c=(*lin(h),1);m.diffuse_color=c;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=c
 if n in ('water','deep','shallow','foam'):p.inputs['Roughness'].default_value=.48
bpy.context.view_layer.update();after={o.name:sig(o)for c in [G,E,K]for o in c.objects};assert before==after
def export(col,n):
 bpy.ops.object.select_all(action='DESELECT')
 for o in col.objects:o.hide_set(False);o.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(col.objects));bpy.ops.export_scene.gltf(filepath=str(P/n),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_animations=False)
export(G,'m02_sunstone_scene_v003.glb');export(E,'m02_glider_extension_visual_v003.glb');export(K,'m02_sunstone_modular_kit_v003.glb')
K.hide_render=True
for o in K.objects:o.hide_set(True)
m={'source':'exact archived M02 v002 blend from original v001 plus glider addendum','geometry_unchanged_objects':len(before),'uv_meshes_added':uv_count,'new_triangles':0,'new_nodes':0,'painted_textures':names,'texture_size_px':256,'estimated_uncompressed_RGBA_mip_MiB':round(len(names)*256**2*4*(4/3)/1024**2,2),'base_collision_unchanged':'v001 raw; not re-exported','extension_collision_unchanged':'v002 raw; not re-exported'}
(P/'refinement_manifest.json').write_text(json.dumps(m,indent=2));print('REFINEMENT',m)
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(P/'M02_Sunstone_ArtRefinement_v003.blend'))
sc.render.filepath=str(P/'M02_V003_After.png');bpy.ops.render.render(write_still=True)
