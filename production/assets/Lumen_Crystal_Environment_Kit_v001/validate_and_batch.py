"""Lumen actual Blender geometry checks and material batching for three authored scenes."""
import bpy, os, json, math, struct
from mathutils import Vector
P=os.path.dirname(os.path.abspath(__file__))
manifest_path=os.path.join(P,'lumen_asset_manifest.json')
manifest=json.load(open(manifest_path))
bpy.context.view_layer.update()
def ray_on_object(o,origin,dir,max_dist):
    inv=o.matrix_world.inverted()
    local_origin=inv@Vector(origin); local_direction=inv.to_3x3()@Vector(dir)
    local_len=local_direction.length
    if local_len<=1e-9:return None
    ok,hit,norm,idx=o.ray_cast(local_origin,local_direction.normalized(),distance=max_dist*local_len)
    if not ok:return None
    w=o.matrix_world@hit
    dist=(w-Vector(origin)).length
    return (dist,w,o.name) if dist<=max_dist+.001 else None
def cast(objs,origin,d,max_dist):
    hits=[x for o in objs if (x:=ray_on_object(o,origin,d,max_dist))]
    return min(hits,key=lambda x:x[0]) if hits else None
def rectproxy(data,x,y,expected):
    obs=[]
    for p in data['collision_proxies']:
        if p['type']!='walkable':continue
        c=p['blender_center'];s=p['blender_size_xyz']
        if abs(x-c[0])<=s[0]/2+1e-5 and abs(y-c[1])<=s[1]/2+1e-5 and abs(c[2]+s[2]/2-expected)<.034:obs.append(p['node'])
    return obs
report={'schema':1,'walk_geometry':{},'orbital_flight':{},'batching':{},'limitations':['Sampled point ray contact and overhead checks; not character capsule or device benchmarking. Flight lane checked across static obstacles, runtime flight and recovery not evaluated.']}
# sample center and side points. Avoid authored visible handrails and interactions.
checks={'M09_Observatory':[], 'M04_PrismGate':[]}
for y,z in [(-15.7,2.20),(-14,2.20),(-12,2.20),(-10,2.20),(-8,2.20),(-6,2.20),(-4.01,2.20)]:
 for x in (-1.25,0,1.25):checks['M09_Observatory'].append((x,y,z))
for i in range(8):
 y=-4+(i+.5)*.525;z=2.20+(i+1)*.21
 for x in (-1.25,0,1.25):checks['M09_Observatory'].append((x,y,z))
for y in [.205,1.8,3.95,4.3,4.65,5.2,6.6,7.35]:
 for x in (-1.25,0,1.25):checks['M09_Observatory'].append((x,y,3.88))
for y in [-15.5,-14,-12.05,-10.10,-8.15,-6.20,-4.25,-2.30,-.35,1.60,2.0,3.55,5.5,7.45,9.4,11.27,11.40,12.0,13.4]:
 for x in (-1.25,0,1.25):checks['M04_PrismGate'].append((x,y,4.3))
for name,samples in checks.items():
    objects=list(bpy.data.collections[name+'_Beauty'].objects)
    records=[]
    for x,y,z in samples:
        down=cast(objects,(x,y,z+.12),(0,0,-1),.24)
        overhead=cast(objects,(x,y,z+.065),(0,0,1),1.74)
        pr=rectproxy(manifest['scenes'][name],x,y,z)
        delta=abs(down[1][2]-z) if down else None
        ok=bool(down and delta<.055 and not overhead and pr)
        records.append({'xyz':[x,y,z],'pass':ok,'surface':down[2] if down else None,'surface_delta':None if delta is None else round(delta,5),'overhead':overhead[2] if overhead else None,'proxy':pr})
    report['walk_geometry'][name]={'passed':sum(r['pass'] for r in records),'total':len(records),'failed':[r for r in records if not r['pass']],'all_samples':records}
# validate unobstructed central lane using conservative proxy extents plus actual nearby vertices (scene transforms)
name='M13_M16_OrbitalCrystals'
problems=[];min_clear=1e6
for p in manifest['scenes'][name]['collision_proxies']:
 if p['type']!='obstacle':continue
 c=Vector(p['blender_center']);size=p['blender_size_xyz']
 clearance=abs(c.x)-size[0]/2;min_clear=min(min_clear,clearance)
 if clearance<4.5:problems.append({'proxy':p['node'],'clear':clearance})
mesh_clear=1e6; vis_problems=[]
for o in bpy.data.collections[name+'_Beauty'].objects:
 if o.name.startswith(('P_LumenColdMoon','P_LumenWarmMoon','M13_OrbitGuideDecor','M13_StarsFar')):continue
 vs=[o.matrix_world@v.co for v in o.data.vertices]
 lo=min(v.x for v in vs);hi=max(v.x for v in vs)
 clearance= min(abs(lo),abs(hi)) if lo*hi>0 else 0
 mesh_clear=min(mesh_clear,clearance)
 if clearance<4.5:vis_problems.append({'node':o.name,'clear':round(clearance,3)})
report['orbital_flight']={'target_clear_half_width_m':4.5,'proxy_min_clearance_m':round(min_clear,4),'actual_visual_min_clearance_m':round(mesh_clear,4),'proxy_failures':problems,'visual_failures':vis_problems,'pass':not problems and not vis_problems}
# per-zone merge all opaque static nodes by material in one mesh; retain interactable star map and armillary separate.
def glb_stats(path):
    b=open(path,'rb').read(); magic,version,length=struct.unpack_from('<4sII',b,0);assert magic==b'glTF' and version==2 and length==len(b)
    n,typ=struct.unpack_from('<II',b,12); assert typ==0x4e4f534a
    data=json.loads(b[20:20+n]);nodes=data.get('nodes',[]);meshes=data.get('meshes',[]);acc=data['accessors'];all_prims=[p for m in meshes for p in m['primitives']]
    def tris(m):return sum(acc[p['indices']]['count']//3 for p in m['primitives'])
    for p in all_prims:assert p.get('mode',4)==4 and acc[p['indices']]['count']%3==0
    return {'bytes':len(b),'mesh_nodes':sum('mesh' in n for n in nodes),'mesh_definitions':len(meshes),'materials':len(data.get('materials',[])),'unique_primitives':len(all_prims),'node_primitives':sum(len(meshes[n['mesh']]['primitives']) for n in nodes if 'mesh' in n),'scene_triangles':sum(tris(meshes[n['mesh']]) for n in nodes if 'mesh' in n)}
def select_export(path,objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_extras=True,export_apply=False,export_yup=True)
for scene_name,d in manifest['scenes'].items():
    src=list(bpy.data.collections[scene_name+'_Beauty'].objects)
    c=bpy.data.collections.new(scene_name+'_ZoneBatches');bpy.context.scene.collection.children.link(c)
    groups={};keep=[]
    for o in src:
        if o.name.startswith(('P_LumenStarMap','P_LumenArmillary')):keep.append(o);continue
        if o.name.startswith(('M13_StarsFar','P_LumenColdMoon','P_LumenWarmMoon','M13_OrbitGuideDecor')):zone='FarSky'
        else:
            # Walkable path / corridor remains physically identical; split front and rear by level axis.
            zone='Near' if o.matrix_world.translation.y<0 else 'Mid' if o.matrix_world.translation.y<12 else 'Far'
        groups.setdefault(zone,[]).append(o)
    merged=[]
    for zone,items in groups.items():
        vs=[];fs=[];indices=[];mats=[];sources=[]
        for o in items:
            sources.append(o.name);offs=len(vs);vs += [tuple(o.matrix_world@v.co) for v in o.data.vertices]
            for p in o.data.polygons:
                fs.append(tuple(offs+i for i in p.vertices))
                mat=o.data.materials[p.material_index]
                if mat not in mats:mats.append(mat)
                indices.append(mats.index(mat))
        md=bpy.data.meshes.new(scene_name+'_Batch_'+zone)
        md.from_pydata(vs,[],fs);md.update()
        for material in mats:md.materials.append(material)
        for p,i in zip(md.polygons,indices):p.material_index=i
        ob=bpy.data.objects.new(scene_name+'_Batch_'+zone,md);c.objects.link(ob)
        ob['batch_zone']=zone;ob['source_count']=len(sources);ob['source_nodes']=','.join(sources)
        merged.append(ob)
    fn=d['scene'].replace('_scene.glb','_batched.glb')
    select_export(os.path.join(P,fn),merged+keep)
    d['batched_scene']=fn
    d['raw_stats']=glb_stats(os.path.join(P,d['scene']))
    d['batched_stats']=glb_stats(os.path.join(P,fn))
    d['collision_stats']=glb_stats(os.path.join(P,d['collision']))
    assert d['raw_stats']['scene_triangles']==d['batched_stats']['scene_triangles'], (scene_name,d['raw_stats'],d['batched_stats'])
    report['batching'][scene_name]={'source':d['raw_stats'],'batched':d['batched_stats'],'collision':d['collision_stats'],'triangles_preserved':True}
manifest['modular_kit_stats']=glb_stats(os.path.join(P,'lumen_modular_kit.glb'))
manifest['status']='validated static geometry and export; runtime/device testing pending'
report['all_static_tests_pass']=all(x['passed']==x['total'] for x in report['walk_geometry'].values()) and report['orbital_flight']['pass']
open(manifest_path,'w').write(json.dumps(manifest,indent=2));open(os.path.join(P,'lumen_validation.json'),'w').write(json.dumps(report,indent=2))
print('QA SUMMARY',[(k,v['passed'],v['total']) for k,v in report['walk_geometry'].items()],report['orbital_flight'],[(k,v['source']['node_primitives'],v['batched']['node_primitives']) for k,v in report['batching'].items()])
