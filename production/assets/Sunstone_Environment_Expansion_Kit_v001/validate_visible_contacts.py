"""Blender visible-geometry surface and headroom checks for all walkable proxy modules.
Run blender -b sunstone_expansion.blend -t 2 -P validate_visible_contacts.py.
This is not capsule movement/5-minute gameplay testing.
"""
import bpy,pathlib,json,math
from mathutils import Vector
ROOT=pathlib.Path(__file__).resolve().parent
m=json.loads((ROOT/'sunstone_expansion_manifest.json').read_text())
result=[]
for d in m['scenes']:
 sc=bpy.data.scenes[d['id']];bpy.context.window.scene=sc;dep=bpy.context.evaluated_depsgraph_get()
 for p in d['proxies']:
  if p['kind']!='walkable':continue
  x,y,z=p['blender_center'];dx,dy,dz=p['blender_size'];top=z+dz*.5;rt=p['rotation_about_y']
  samples=[]
  for u,v in [(0,0),(-.24,0),(.24,0),(0,-.24),(0,.24),(-.26,-.26),(.26,.26),(-.26,.26),(.26,-.26)]:
   sx=x+u*dx*math.cos(rt)-v*dy*math.sin(rt);sy=y+u*dx*math.sin(rt)+v*dy*math.cos(rt)
   hit=sc.ray_cast(dep,Vector((sx,sy,top+1.70)),Vector((0,0,-1)),distance=2.0)
   overhead=sc.ray_cast(dep,Vector((sx,sy,top+.12)),Vector((0,0,1)),distance=1.50)
   err=round(hit[1].z-top,4) if hit[0] else None;name=hit[4].name if hit[4] else None
   valid=hit[0] and abs(err)<=.085 and not overhead[0] and name is not None and not name.startswith(('COL_','BATCH_'))
   samples.append(dict(position=[round(sx,3),round(sy,3)],geometry=name,height_error_metres=err,obstruction=overhead[4].name if overhead[4] else None,pass_contact=bool(valid)))
  valid=[t for t in samples if t['pass_contact']]
  result.append(dict(scene=d['id'],proxy=p['name'],valid_samples=len(valid),tested_samples=len(samples),samples=samples))
  print('CONTACT',d['id'],p['name'],len(valid),'/',len(samples))
passed=sum(x['valid_samples']>0 for x in result)
(ROOT/'sunstone_visible_contact_validation.json').write_text(json.dumps(dict(passed_modules=passed,modules=len(result),tested_samples=sum(x['tested_samples'] for x in result),records=result,limits='At least one surface-level, unobstructed point per authored walkable proxy; static ray test, not whole-player capsule dynamics or complete route playtest.'),indent=2))
assert passed==len(result),[(x['scene'],x['proxy']) for x in result if not x['valid_samples']]
print('VISIBLE_CONTACT_PASS',passed)

