import bpy,os,json
from mathutils import Vector
R=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(R,'source/m02_sunstone_scene_v003.glb'))
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=4;sc.render.resolution_x=760;sc.render.resolution_y=550;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
sc.world=bpy.data.worlds.new('World');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.31,.35,.44,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.5
sun=bpy.data.lights.new('Sun','SUN');sun.energy=2.2;sun.color=(1,.88,.72);o=bpy.data.objects.new('Sun',sun);sc.collection.objects.link(o);o.rotation_euler=(.4,-.6,-.4)
cd=bpy.data.cameras.new('Actual pose camera');cam=bpy.data.objects.new('Actual pose camera',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.type='ORTHO';cd.ortho_scale=4.
def cv(v):return (v[0],-v[2],v[1])
rows=json.load(open(os.path.join(R,'preview-poses.json')))
for k,row in enumerate(rows):
 if k not in (0,2):continue
 actors=[]
 for m in row['mesh']:
  geo=bpy.data.meshes.new('Evaluated_'+m['name']);ii=m['indices'];geo.from_pydata([cv(v) for v in m['vertices']],[],[ii[i:i+3] for i in range(0,len(ii),3)]);geo.update()
  mat=bpy.data.materials.new(m['name']);mat.diffuse_color=(*m['color'],1);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*m['color'],1);bs.inputs['Roughness'].default_value=.78;geo.materials.append(mat)
  ob=bpy.data.objects.new(m['name'],geo);sc.collection.objects.link(ob);actors.append(ob)
 center=Vector(cv(row['scene']))+Vector((0,0,.85))
 cam.location=center+Vector((-3.6,-2.2 if row['name']=='up' else 2.2,2.3));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=os.path.join(R,'Taro_'+row['name']+'_actual_pose.png');bpy.ops.render.render(write_still=True)
 for ob in actors:bpy.data.objects.remove(ob,do_unlink=True)
