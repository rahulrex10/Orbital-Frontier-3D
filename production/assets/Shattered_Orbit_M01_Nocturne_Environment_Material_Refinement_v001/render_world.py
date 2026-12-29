import bpy,os,json,math
from mathutils import Vector
R=os.path.dirname(os.path.abspath(__file__))
def cv(v):return (v[0],-v[2],v[1])
def srgb(n):
 c=n/255
 return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
def color(n):return tuple(srgb((n>>s)&255) for s in [16,8,0])
def make_material(m,folder,i):
 mat=bpy.data.materials.new(f"{i}_{m['name']}");mat.use_nodes=True;t=mat.node_tree;nodes=t.nodes;links=t.links;bs=nodes.get('Principled BSDF')
 bs.inputs['Roughness'].default_value=m['roughness'];bs.inputs['Metallic'].default_value=0
 vc=nodes.new('ShaderNodeVertexColor');vc.layer_name='SceneTint'
 mul=nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1;mul.inputs[1].default_value=(*m['color'],1);links.new(vc.outputs['Color'],mul.inputs[2]);base=mul.outputs['Color']
 def image(name,linear=False):
  p=os.path.join(folder,name)
  if not os.path.exists(p):return None
  tnode=nodes.new('ShaderNodeTexImage');tnode.image=bpy.data.images.load(p,check_existing=True);tnode.image.colorspace_settings.name='Non-Color' if linear else 'sRGB';tnode.extension='REPEAT'
  uv=nodes.new('ShaderNodeUVMap');uv.uv_map='UVMap';links.new(uv.outputs[0],tnode.inputs['Vector']);return tnode
 if m['map']:
  tx=image(m['map'])
  if tx:
   mm=nodes.new('ShaderNodeMixRGB');mm.blend_type='MULTIPLY';mm.inputs[0].default_value=1;links.new(base,mm.inputs[1]);links.new(tx.outputs['Color'],mm.inputs[2]);base=mm.outputs[0]
 links.new(base,bs.inputs['Base Color'])
 if m['basic']:
  links.new(base,bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.65
 elif m['emissiveMap']:
  tx=image(m['emissiveMap'])
  if tx:links.new(tx.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=m['emissiveIntensity']
 else:
  if max(m['emissive'])>0: 
   bs.inputs['Emission Color'].default_value=(*m['emissive'],1);bs.inputs['Emission Strength'].default_value=m['emissiveIntensity']
  else:
   # A small matched diffuse fill approximates the source cel shadow lift; does not emulate its shader.
   links.new(base,bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.20
 if m['normalMap']:
  tx=image(m['normalMap'],True)
  if tx:
   normal=nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=min(.7,m['normalScale']);links.new(tx.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs[0],bs.inputs['Normal'])
 # Source transparent glass/holograms retained as diffuse color with alpha in this offline preview.
 # Cycles alpha blend with transparency node; no Three-specific additive post shader emulation.
 if m['opacity']<1:
  bs.inputs['Alpha'].default_value=m['opacity']
 return mat
for label in ['before','after']:
 folder=os.path.join(R,'render-data',label);d=json.load(open(os.path.join(folder,'scene.json')));p=d['palette']
 bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
 sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=4
 sc.render.resolution_x=620;sc.render.resolution_y=1020;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
 sc.view_settings.view_transform='AgX';sc.view_settings.exposure=.1
 mats=[make_material(m,folder,i) for i,m in enumerate(d['materials'])]
 for k,b in enumerate(d['batches']):
  v=b['vertices'];vs=[cv(v[i:i+3]) for i in range(0,len(v),3)];ind=b['triangles'];faces=[ind[i:i+3] for i in range(0,len(ind),3)]
  if not faces:continue
  geo=bpy.data.meshes.new('ExactWorldBatch'+str(k));geo.from_pydata(vs,[],faces);geo.update();o=bpy.data.objects.new(geo.name,geo);sc.collection.objects.link(o);geo.materials.append(mats[b['mi']])
  u=geo.uv_layers.new(name='UVMap');uv=b['uv']
  for l in geo.loops:u.data[l.index].uv=(uv[2*l.vertex_index],uv[2*l.vertex_index+1])
  c=geo.color_attributes.new(name='SceneTint',type='FLOAT_COLOR',domain='POINT');colors=b['colors'];c.data.foreach_set('color',[n for i in range(0,len(colors),3) for n in (*colors[i:i+3],1)])
  # Use exact source mesh normals to retain original planar shapes; no displacement.
  ns=b['normals'];norms=[cv(ns[i:i+3]) for i in range(0,len(ns),3)]
  try:
   geo.normals_split_custom_set_from_vertices(norms)
   for poly in geo.polygons:poly.use_smooth=True
  except:pass
 sc.world=bpy.data.worlds.new('Nocturne actual palette');sc.world.use_nodes=True;wbg=sc.world.node_tree.nodes.get('Background');wbg.inputs[0].default_value=(*color(p['skyMid']),1);wbg.inputs[1].default_value=.55
 # Matched offline lighting derived from source district values, not a reproduction of its WebGL postprocess.
 sun=bpy.data.lights.new('Source palette sun','SUN');sun.energy=p['sunI']*.55;sun.color=color(p['sun']);so=bpy.data.objects.new('Source palette sun',sun);sc.collection.objects.link(so);v=Vector(cv([p['sunDir'][0],p['sunDir'][1]*.72,p['sunDir'][2]]));so.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
 hemi=bpy.data.lights.new('Matched sky fill','SUN');hemi.energy=p['hemiI']*.54;hemi.color=color(p['hemiSky']);ob=bpy.data.objects.new('Matched sky fill',hemi);sc.collection.objects.link(ob);ob.rotation_euler=Vector((.35,-.4,-1)).to_track_quat('-Z','Y').to_euler()
 # Same warm rim identity as original Nocturne source.
 rim=bpy.data.lights.new('Source warm rim','SUN');rim.energy=.22;rim.color=color(0xffb06a);ro=bpy.data.objects.new('Warm rim',rim);sc.collection.objects.link(ro);ro.rotation_euler=Vector((-.6,-.6,-1)).to_track_quat('-Z','Y').to_euler()
 cd=bpy.data.cameras.new('Stock M01 source establishing camera');ca=bpy.data.objects.new('Stock M01 source establishing camera',cd);sc.collection.objects.link(ca);sc.camera=ca
 ca.location=cv(d['camera']['p']);target=Vector(cv(d['camera']['target']));ca.rotation_euler=(target-ca.location).to_track_quat('-Z','Y').to_euler();cd.sensor_fit='VERTICAL';cd.angle_y=math.radians(d['camera']['fov']);cd.clip_end=500
 sc.render.filepath=os.path.join(R,'Nocturne_'+label+'_actual_world.png');bpy.ops.render.render(write_still=True)
