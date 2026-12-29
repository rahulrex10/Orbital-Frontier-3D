import bpy,math, pathlib
from mathutils import Vector
P=pathlib.Path(__file__).resolve().parent; S=P.parent/'m02_canyon_refinement_v003'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
bpy.ops.mesh.primitive_plane_add(size=2); ob=bpy.context.object; ob.name='Periodic tile bake / UV domain'
m=bpy.data.materials.new('Sunstone_Strata_Original_Procedural');m.use_nodes=True;ob.data.materials.append(m)
nt=m.node_tree;nt.nodes.clear();N=nt.nodes;L=nt.links
def node(t,n,x,y):
 o=N.new(t);o.name=n;o.label=n;o.location=(x,y);return o
def mathn(op,n,a,b=None,x=0,y=0):
 o=node('ShaderNodeMath',n,x,y);o.operation=op
 for i,q in enumerate((a,b)):
  if q is None:continue
  if isinstance(q,(float,int)):o.inputs[i].default_value=q
  else:L.new(q,o.inputs[i])
 return o.outputs[0]
uv=node('ShaderNodeTexCoord','Stable UV',-1050,180); sep=node('ShaderNodeSeparateXYZ','UV axes',-820,180);L.new(uv.outputs['UV'],sep.inputs[0])
u=mathn('MULTIPLY','U angle',sep.outputs['X'],2*math.pi,x=-630,y=280);v=mathn('MULTIPLY','V angle',sep.outputs['Y'],2*math.pi,x=-630,y=-40)
a=mathn('COSINE','cos U',u,x=-410,y=450);b=mathn('SINE','sin U',u,x=-410,y=230);c=mathn('COSINE','cos V',v,x=-410,y=0);d=mathn('SINE','sin V',v,x=-410,y=-230)
xyz=node('ShaderNodeCombineXYZ','Torus position',-180,300)
for i,s in enumerate((a,b,c)):L.new(s,xyz.inputs[i])
noise=node('ShaderNodeTexNoise','Periodic sandstone grain',45,400);noise.noise_dimensions='4D';L.new(xyz.outputs[0],noise.inputs['Vector']);L.new(d,noise.inputs['W']);noise.inputs['Scale'].default_value=4.5;noise.inputs['Detail'].default_value=2.0;noise.inputs['Roughness'].default_value=.6
strata=mathn('MULTIPLY','Four geological bands',v,4,x=-180,y=-30);warp=mathn('MULTIPLY','Subtle flowing seam',b,.6,x=-180,y=-260);ph=mathn('ADD','Warp sediment path',strata,warp,x=50,y=-20);wave=mathn('SINE','Sediment bands',ph,x=250,y=-20)
base=mathn('MULTIPLY','Grain amplitude',noise.outputs['Fac'],.42,x=265,y=420);bands=mathn('MULTIPLY','Band amplitude',wave,.12,x=460,y=-20);f=mathn('ADD','Material detail',base,bands,x=665,y=230)
ramp=node('ShaderNodeValToRGB','Warm muted rock palette',880,230);L.new(f,ramp.inputs[0]);ramp.color_ramp.interpolation='EASE'
def lin(h):return tuple(((q+.055)/1.055)**2.4 if q>.04045 else q/12.92 for q in (int(h[i:i+2],16)/255 for i in (0,2,4)))+(1,)
ramp.color_ramp.elements[0].position=.02;ramp.color_ramp.elements[0].color=lin('79543F')
ramp.color_ramp.elements[1].position=.52;ramp.color_ramp.elements[1].color=lin('AD8063')
ramp.color_ramp.elements.new(.23).color=lin('9B7057')
em=node('ShaderNodeEmission','Bake albedo only',1160,230);L.new(ramp.outputs['Color'],em.inputs['Color']);out=node('ShaderNodeOutputMaterial','Albedo output',1370,230);L.new(em.outputs[0],out.inputs['Surface'])
bpy.ops.object.camera_add(location=(0,0,3));cam=bpy.context.object;cam.rotation_euler=(0,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=2;sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=False;sc.render.resolution_x=256;sc.render.resolution_y=256;sc.render.resolution_percentage=100
sc.view_settings.view_transform='Standard';sc.view_settings.look='None';sc.view_settings.exposure=0;sc.view_settings.gamma=1
sc.render.image_settings.color_mode='RGB';sc.render.image_settings.file_format='PNG';sc.render.filepath=str(P/'strata_graph_256.png')
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(P/'Sunstone_Strata_Procedural_Graph.blend'));bpy.ops.render.render(write_still=True)
# Apply exactly one image slot to an independent full scene copy.
bpy.ops.wm.open_mainfile(filepath=str(S/'M02_Sunstone_ArtRefinement_v003.blend'));sc=bpy.context.scene
mat=bpy.data.materials['strata'];tex=mat.node_tree.nodes['V003_PaintedSandstone'];print('Original map',tex.image.name,tex.image.size[:]);assert tuple(tex.image.size)==(256,256)
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.render.resolution_x=800;sc.render.resolution_y=450;sc.render.resolution_percentage=100
sc.render.filepath=str(P/'Before_actual_scene.png');bpy.ops.render.render(write_still=True)
tex.image=bpy.data.images.load(str(P/'strata_graph_256.png'),check_existing=True);tex.image.pack();assert tuple(tex.image.size)==(256,256)
sc.render.filepath=str(P/'After_actual_scene.png');bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'M02_Strata_Comparison_Candidate.blend'))
