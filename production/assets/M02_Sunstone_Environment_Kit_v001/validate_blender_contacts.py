"""Blender in-scene center contact and overhead obstruction test.
Run against exported matching editable blend: blender -b m02_sunstone.blend -P validate_blender_contacts.py.
Only the authored visible right shelf is claimed; actual character/capsule playtest pending.
"""
import bpy,json,pathlib
from mathutils import Vector
ROOT=pathlib.Path(__file__).resolve().parent
m=json.loads((ROOT/'m02_asset_manifest.json').read_text())
s=bpy.context.scene; deps=bpy.context.evaluated_depsgraph_get()
order=['COL_Walkable_StartA','COL_Walkable_StartB','COL_Walkable_PreStair']+['COL_Stair'+str(i) for i in range(1,9)]+['COL_Walkable_UpperA','COL_Walkable_UpperB']
ps={x['name']:x for x in m['collision']['proxies']}
records=[]
for k in order:
 x=ps[k]; a,b,c=x['blender_center'];top=c+x['blender_size_xyz'][2]/2
 down=s.ray_cast(deps,Vector((a,b,top+1.8)),Vector((0,0,-1)),distance=2.1)
 up=s.ray_cast(deps,Vector((a,b,top+.15)),Vector((0,0,1)),distance=1.65)
 err=down[1].z-top if down[0] else None
 assert down[0] and abs(err)<.05 and not up[0],(k,err,up[4].name if up[4] else None)
 records.append(dict(proxy=k,geometry_contact=down[4].name,error_metres=round(err,5),clear_overhead_m=1.65))
(ROOT/'m02_contact_validation.json').write_text(json.dumps(dict(checked=len(records),result='PASS',records=records,limitation='Point-sampled actual visible geometry, not a playable capsule test.'),indent=2))
print('CONTACT_PASS',len(records))

