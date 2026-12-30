import bpy, math, json, hashlib, struct, shutil, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import sin,cos,pi,exp,atan2
from pathlib import Path
root=Path.cwd();ob=bpy.data.objects['Jora_Body'];rig=bpy.data.objects['Jora_Rig'];sc=bpy.context.scene
m=ob.data;assert len(m.vertices)==10091 and len(rig.data.bones)==22
sc.frame_set(1); bpy.context.view_layer.update()
orig=[v.co.copy() for v in m.vertices]
weights0=[(v.index,[(g.group,g.weight) for g in v.groups]) for v in m.vertices]
bones0=[(b.name,b.parent.name if b.parent else None,list(map(list,b.matrix_local)),list(b.head_local),list(b.tail_local)) for b in rig.data.bones]
faces0=[tuple(p.vertices) for p in m.polygons]
def ga(z,c,w):return exp(-((z-c)/w)**2)
def smooth(x):x=max(0,min(1,x));return x*x*(3-2*x)
def span(a,b):return range(a,b+1)
def morph(i,x=None,y=None,z=None):
 v=m.vertices[i].co
 if x is not None:v.x=x
 if y is not None:v.y=y
 if z is not None:v.z=z
# Natural taper at throat/upper neck, retains shared Chest/Neck/Head weights.
for i in span(0,79):
 x,y,z=orig[i]; taper=1-.12*ga(z,1.475,.054)
 morph(i,x*taper,y*(.96+.02*ga(z,1.43,.05)),z)
# Tailored torso: rounded chest/waist contour and subtle fabric fullness; avoid mechanical shoulder ledge.
for i in span(80,303):
 x,y,z=orig[i];theta=atan2(y,x)
 shoulder=ga(z,1.40,.075)
 x*=1-.025*shoulder+.035*ga(z,1.13,.13)
 y=y*(1+.065*ga(z,1.27,.14)) + .0038*cos(theta*4+z*10)*ga(z,1.20,.18)
 if abs(x)>.10:z-=.005*shoulder*smooth((abs(x)-.1)/.1)
 if i>=276 and y>0:z-=.012*smooth(y/.06)*ga(x,0,.08)
 morph(i,x,y,z)
# Collar upper follows round neckline rather than flat high plastic ring.
for i in span(304,399):
 x,y,z=orig[i];morph(i,x*.96,y*.97,z-.008*ga(z,1.45,.035))
# Deepen broad vertical cloth folds in existing long coat, subtle not gradient/plastic.
for i in span(488,661):
 x,y,z=orig[i];a=atan2(x,y);f=smooth((1.01-z)/.65)*smooth((abs(a)-.32)/.45);r=1+(.040*cos(7*a+z*.85)+.012*cos(3*a-z*2))*f
 morph(i,x*r,y*r,z+.003*sin(a*4)*f)
# Coherent front panel and piped edge warp; soften mantle into fabric rather than rigid badge.
for i in span(662,719):
 x,y,z=orig[i];morph(i,x,y,z)
for i in span(720,865):
 x,y,z=orig[i]
 y+=.003*sin((z-1.25)*42)+.003*cos(x*24)
 z-=.009*ga(x,.01,.11)
 morph(i,x,y,z)
# Smooth cloth sleeves from shoulder to wrist; cap moves inward and nests into sleeve instead of protruding.
for start,end,capstart,capend,s in [(1010,1135,1136,1421,-1),(2105,2230,2231,2516,1)]:
 for i in span(start,end):
  x,y,z=orig[i];r=ga(z,1.32,.10)
  if i<start+18:
   cx=s*.202;cz=1.354;morph(i,cx+(x-cx)*.58-s*.061,y*.58,cz+(z-cz)*.58+.004)
  elif i<start+36:morph(i,x-s*.019,y*.97,z+.003)
  else:morph(i,x-s*.005*r,y*(1+.035*r),z+.005*r)
 cx=s*.186;cz=1.355
 for i in span(capstart,capend):
  x,y,z=orig[i];morph(i,cx+(x-cx)*.42-s*.022,y*.47,cz+(z-cz)*.48-.009)
# Narrow and lengthen hands and taper individual finger components; preserve handed rest/weights.
for start,end,s in [(1450,1760,-1),(2545,2855,1)]:
 cx=s*.307;cz=.913
 for i in span(start,end):
  x,y,z=orig[i];morph(i,cx+(x-cx)*.90,y*.92,cz+(z-cz)*1.04)
# Facial sculpt direction: slightly softer fuller jaw, cheek transitions, reduce protruding nose tip without flattening bridge.
for i in span(3200,5439):
 x,y,z=orig[i];jaw=ga(z,1.536,.027);cheek=ga(z,1.574,.022);front=max(0,min(1,y/.06))
 x*=1+.05*jaw+.015*cheek
 y-=.0084*ga(x,0,.017)*ga(z,1.573,.017)*front
 y+=.0022*ga(abs(x),.045,.021)*cheek*front
 # chin rounded subtly, not a point; keep top untouched.
 z+=.0017*ga(z,1.515,.018)*ga(x,0,.035)*front
 morph(i,x,y,z)
# Build exact front skin surface for features. Preserve original component topology/weights.
verts=[m.vertices[i].co.copy() for i in span(3200,5439)]
polys=[tuple(j-3200 for j in p.vertices) for p in m.polygons if all(3200<=j<=5439 for j in p.vertices)]
bvh=BVHTree.FromPolygons(verts,polys,all_triangles=False)
def surface(x,z):
 hit=bvh.ray_cast(Vector((x,.3,z)),Vector((0,-1,0)),.6)[0]
 return hit.y if hit is not None else None
# Eyes: narrower almond and less external eye depth, iris/pupil slightly larger for attentive gaze.
for s,start,stop in [(-1,6040,6308),(1,6309,6577)]:
 cx=s*.03545;cz=1.613
 for i in span(start,stop):
  x,y,z=orig[i];j=i-start
  if j<240:
   layer=j//48
   fac=1.12 if layer in (1,2) else .93 if layer in (3,4) else 1
   x=cx+(x-cx)*fac;z=cz+(z-cz)*(.91 if layer>=3 else 1.05)
   offset=.0031 if layer<=2 else .0028
  elif j<250:
   offset=.0026
  elif j<257:
   # natural brows soften outer angular corners and adopt relaxed arch
   x=cx+(x-cx)*.96;z=1.627+(z-1.627)*.87;offset=.0045
  else:offset=.0014
  sy=surface(x,z)
  if sy is not None:morph(i,x,sy+offset,z)
# Nose marks and mouth stay on revised anatomical surface.
for i in span(6578,6605):
 x,y,z=orig[i]
 if i>=6588:
  x*=1.04; z=1.5415+(z-1.5415)*1.10
 sy=surface(x,z)
 if sy is not None:morph(i,x,sy+(.0011 if i<6588 else .0015),z)
# Hair cap less helmet-like: narrower lower side edges and tucked silver locks, softly sculpted asymmetry.
for i in list(span(6606,8789))+list(span(9210,9884)):
 x,y,z=orig[i];a=atan2(x,y)
 side=smooth((abs(x)-.050)/.034)*smooth((y+.025)/.053)*ga(z,1.598,.067)
 x*=1-.060*side
 z+=.031*side
 y-=.010*side
 rad=1+.009*sin(a*5+z*25)*ga(z,1.66,.08)
 morph(i,x*rad,y*rad,z)
# Preserve upper bun actual highest point and overall height, but reduce crown horizontal bulk.
for i in span(8790,9209):
 x,y,z=orig[i];morph(i,.004+(x-.004)*.93,-.068+(y+.068)*.9,z)
for i in span(9885,9996):
 x,y,z=orig[i];morph(i,x*.96,y-.004,z+.018*ga(z,1.59,.045))
# Natural cloth/skin/hair palette: matte and characterful. Existing slots remain.
def lin(hex):
 rgb=[int(hex[i:i+2],16)/255 for i in [0,2,4]]
 return [v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
def color(name,h,rough=None):
 mat=bpy.data.materials[name];p=mat.node_tree.nodes.get('Principled BSDF');v=(*lin(h),1);mat.diffuse_color=v;p.inputs['Base Color'].default_value=v
 if rough is not None:p.inputs['Roughness'].default_value=rough
for name,h,r in [('J_skin','C09580',.86),('J_skinshade','AB8471',.93),('J_skinlight','C79D86',.91),('J_lips','8F655B',.96),('J_liplow','A77B6B',.93),('J_brow','6A605A',.94),('J_hair','888F97',.91),('J_hairlight','9EA4AB',.92),('eye','C7BDB0',.88),('iris_j','655444',.86),('violet','504B60',.95),('violetshade','444151',.96),('indigo','384456',.96),('ivory','C5BAA0',.95)]:color(name,h,r)
# Exactly same vertex order/weights/triangles and untouched rig. Existing normal smoothing retained.
m.update();m.calc_loop_triangles()
assert weights0==[(v.index,[(g.group,g.weight) for g in v.groups]) for v in m.vertices]
assert faces0==[tuple(p.vertices) for p in m.polygons]
assert bones0==[(b.name,b.parent.name if b.parent else None,list(map(list,b.matrix_local)),list(b.head_local),list(b.tail_local)) for b in rig.data.bones]
assert len(m.loop_triangles)==18570
ob['asset_id']='CHAR.CAST.JORA@v003';rig['asset_id']='CHAR.CAST.JORA@v003'
sc.frame_set(1);bpy.context.view_layer.update();deps=bpy.context.evaluated_depsgraph_get()
def sample(f):
 sc.frame_set(f);bpy.context.view_layer.update();e=ob.evaluated_get(deps);a=e.to_mesh();v=[q.co.copy() for q in a.vertices];e.to_mesh_clear();return v
a,b,c=sample(1),sample(31),sample(61)
moved=[(x-y).length for x,y in zip(a,b)];closure=max((x-y).length for x,y in zip(a,c))
assert closure<1e-5 and max(moved)>.002 and all(v.groups for v in m.vertices)
bounds=[[min(v[i] for v in a),max(v[i] for v in a)] for i in range(3)]
height=bounds[2][1]-bounds[2][0];assert abs(height-1.73400688)<.005 and abs(bounds[0][0]+bounds[0][1])<.01
sc.frame_set(1);bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);ob.select_set(True);bpy.context.view_layer.objects.active=rig
# Export exact unchanged Idle action under existing alias.
action=rig.animation_data.action;old=action.name;action.name='Idle'
out=root/'jora_character_v003.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_skins=True,export_animations=True,export_animation_mode='ACTIVE_ACTIONS',export_frame_range=True)
raw=out.read_bytes();n,typ=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);assert len(j['animations'])==1;j['animations'][0]['name']='Idle';buf=json.dumps(j,separators=(',',':')).encode();buf+=b' '*((-len(buf))%4);tail=raw[20+n:];out.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(buf)+len(tail))+struct.pack('<II',len(buf),typ)+buf+tail);action.name=old
shutil.copyfile(root/'source_v002/jora_collision_capsule.glb',root/'jora_collision_capsule.glb')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'jora_character_v003.blend'))
json.dump({'status':'PASS','vertices':len(m.vertices),'triangles':len(m.loop_triangles),'rig_bones':len(rig.data.bones),'faces_preserved':True,'vertex_weights_exact':True,'rest_matrices_exact':True,'material_slots':len(m.materials),'height_m':height,'bounds_blender':bounds,'max_mid_idle_m':max(moved),'moved_vertices':sum(x>1e-5 for x in moved),'loop_closure_m':closure,'collision_sha256':hashlib.sha256((root/'jora_collision_capsule.glb').read_bytes()).hexdigest(),'file_sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'source':'Exact archived v002 blend; non-destructive per-vertex sculpt. No facial rig/new animation, user review pending.'},open(root/'blender_validation.json','w'),indent=2)
# Actual before/after matching archived cameras and lighting.
cam=sc.camera;sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.use_denoising=False;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.12
sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
for name,pos,target,scale,w,h in [('front',(0,4.2,1.74*.49),(0,0,1.74*.49),1.74*1.14,480,670),('threequarter',(.95,1.9,1.74*.94),(0,0,1.74*.916),1.74*.232,640,640),('face',(0,2.2,1.74*.928),(0,0,1.74*.928),1.74*.232,640,640),('side',(4.2,0,1.74*.49),(0,0,1.74*.49),1.74*1.14,480,670)]:
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
 sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.filepath=str(root/f'jora_v003_{name}.png');bpy.ops.render.render(write_still=True)
print('JORA V003 COMPLETE')
