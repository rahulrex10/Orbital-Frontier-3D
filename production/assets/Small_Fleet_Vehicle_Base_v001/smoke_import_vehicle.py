"""Fresh Blender loader validation of each visual and collision GLB and world bounds."""
import bpy,json,os,math
from mathutils import Vector
P=os.path.dirname(os.path.abspath(__file__));m=json.load(open(os.path.join(P,'vehicle_manifest.json')));out={}
for n,a in m['assets'].items():
 out[n]={}
 for kind in ['model','collision']:
  bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
  bpy.ops.import_scene.gltf(filepath=os.path.join(P,a[kind]))
  bpy.context.view_layer.update();objects=list(bpy.context.scene.objects);meshes=[o for o in objects if o.type=='MESH'];assert meshes
  for ob in meshes:ob.data.calc_loop_triangles()
  tri=sum(len(o.data.loop_triangles) for o in meshes);assert tri==a['source_triangles' if kind=='model' else 'collision_triangles']
  pts=[o.matrix_world@v.co for o in meshes for v in o.data.vertices];bounds=[[min(v[i] for v in pts),max(v[i] for v in pts)]for i in range(3)]
  assert all(math.isfinite(x) for val in bounds for x in val)
  if kind=='model':assert all(any(o.name==q['name'] for o in objects) for q in a['anchors_blender'])
  out[n][kind]={'triangles':tri,'mesh_count':len(meshes),'blender_world_bounds_m':bounds,'node_count':len(objects),'loaded':True}
 print(n,out[n])
json.dump(out,open(os.path.join(P,'vehicle_reimport_qa.json'),'w'),indent=2)
