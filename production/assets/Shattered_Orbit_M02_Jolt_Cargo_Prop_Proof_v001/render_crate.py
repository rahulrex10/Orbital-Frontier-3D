import bpy,os,json
from mathutils import Vector
R=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(R,'source/m02_sunstone_scene_v003.glb'))
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=4;sc.render.resolution_x=650;sc.render.resolution_y=470;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.world=bpy.data.worlds.new('World');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.31,.35,.44,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.6
sun=bpy.data.lights.new('Sun','SUN');sun.energy=2.2;sun.color=(1,.91,.79);o=bpy.data.objects.new('Sun',sun);sc.collection.objects.link(o);o.rotation_euler=(.4,-.6,-.4)
cd=bpy.data.cameras.new('Scene camera');cam=bpy.data.objects.new('Scene camera',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.type='ORTHO';cd.ortho_scale=4.
def cv(v):return (v[0],-v[2],v[1])
for i,row in enumerate(json.load(open(os.path.join(R,'crate-preview-poses.json')))):
 actors=[]
 for m in row['meshes']:
  geo=bpy.data.meshes.new(m['name']);ii=m['indices'];geo.from_pydata([cv(v) for v in m['vertices']],[],[ii[j:j+3] for j in range(0,len(ii),3)]);geo.update()
  mat=bpy.data.materials.new(m['name']);mat.diffuse_color=(*m['color'],1);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*m['color'],1);bs.inputs['Roughness'].default_value=.75;geo.materials.append(mat);ob=bpy.data.objects.new(m['name'],geo);sc.collection.objects.link(ob);actors.append(ob)
 center=Vector(cv(row['p']));center.z=4.85;cam.location=center+Vector((1.5,3.6,2.25));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=os.path.join(R,'crate_pose_'+str(i)+'.png');bpy.ops.render.render(write_still=True)
 for ob in actors:bpy.data.objects.remove(ob,do_unlink=True)
