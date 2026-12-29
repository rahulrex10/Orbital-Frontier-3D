#!/usr/bin/env python3
"""Consolidate authored Shattered Orbit environment exports, no game edits."""
from pathlib import Path
import json,csv,struct,hashlib,collections,zipfile,re,sys
BASE=Path(__file__).resolve().parent.parent
OUT=Path(__file__).resolve().parent
drive=json.loads((OUT/'drive_archive_observed.json').read_text())
drive_by={x['title']:x for x in drive}
def J(p):return json.loads(p.read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def mission_ids(s):return sorted(set(re.findall(r'M(?:0[1-9]|1[0-8])',str(s))))
def glb(p):
 b=p.read_bytes()
 assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b)),p
 n,kind=struct.unpack_from('<II',b,12)
 assert kind==0x4e4f534a and 20+n<=len(b),p
 j=json.loads(b[20:20+n])
 ext=[x.get('uri') for x in j.get('buffers',[])+j.get('images',[]) if x.get('uri') and not x['uri'].startswith('data:')]
 nodes=[x for x in j.get('nodes',[]) if 'mesh' in x]
 def primitive_tri(pr):
  assert pr.get('mode',4)==4,(p,pr.get('mode'))
  count=j['accessors'][pr.get('indices',pr['attributes']['POSITION'])]['count']
  assert count%3==0,p
  return count//3
 tri=sum(sum(primitive_tri(pr) for pr in j['meshes'][x['mesh']]['primitives']) for x in nodes)
 return dict(bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),mesh_nodes=len(nodes),
  unique_mesh_definitions=len({x['mesh'] for x in nodes}),
  primitive_instances=sum(len(j['meshes'][x['mesh']]['primitives']) for x in nodes),
  triangles=tri,materials=len(j.get('materials',[])),external_uris=ext),j,nodes
specs=[
 ('SUNSTONE_BASE','m02_prototype','m02_asset_manifest.json','environment_library/catalog.json','m02_sunstone_modular_kit.glb','Sunstone canyon / M02'),
 ('SUNSTONE_EXPANSION','sunstone_expansion','sunstone_expansion_manifest.json','sunstone_expansion_manifest.json','sunstone_expansion_modular_kit.glb','Sunstone convoy, underbelly, dam and community'),
 ('MERIDIAN','meridian_prototype','meridian_asset_manifest.json','meridian_catalog.json','meridian_modular_kit.glb','Meridian / Nocturne'),
 ('LUMEN','lumen_prototype','lumen_asset_manifest.json','lumen_environment_catalog.json','lumen_modular_kit.glb','Lumen crystal moon / Prism Gate'),
 ('SHATTERED_RING','orbital_prototype','orbital_asset_manifest.json','environment_library/catalog.json','orbital_modular_kit.glb','Orbital debris / relays / Wayfinder'),
 ('VALE_WAYFINDER','vale_prototype','environment_catalog.json','environment_catalog.json','vale_wayfinder_modular_kit.glb','Choir / Vale Prime / Wayfinder'),
]
titles=['The Last Order','The Paper Glider','Sunstone Pass','The New Map','Broken Relay','The Unmarked Dead','The Hollow Gate','The Price of Loyalty','Beyond the Known Sky','A City on Loan','Three Roads','The Open Horizon','Blank Spots on the Chart','The Choir Below','Three Roads, Rebuilt','The Last Blank Spot','When the Sky Falls In','The Last Road']
packs={};assets=[];scene_index=[];asset_by={};node_cross=collections.defaultdict(list);unknown_dressing=collections.defaultdict(set);manifest_base={};triangle_discrepancies=[]
for key,d,m,c,kit,label in specs:
 p=BASE/d; mj=J(p/m); cj=J(p/c);manifest_base[key]=mj
 raw=cj['assets']; kit_stats,kit_json,kit_nodes=glb(p/kit)
 assert len(kit_nodes)==len(raw),(key,len(kit_nodes),len(raw))
 raw_nodes={a.get('node',a.get('id')) for a in raw}
 assert len({n['name'] for n in kit_nodes})==len(kit_nodes),key
 declared_triangle_total=sum(a['triangles'] for a in raw)
 # verify imported per-asset triangle counts from the actual kit rather than trusting manifest only
 by_name={n['name']:n for n in kit_nodes}; by_stable={n.get('extras',{}).get('asset_id'):n for n in kit_nodes}; matched_nodes=set()
 for a in raw:
  node=a.get('node',a.get('id'));n=by_stable.get(a['id']) or by_name.get(node)
  assert n is not None,(key,a['id'],node)
  assert n['name'] not in matched_nodes,(key,n['name'])
  matched_nodes.add(n['name'])
  actual=0
  for pr in kit_json['meshes'][n['mesh']]['primitives']:
   actual+=kit_json['accessors'][pr.get('indices',pr['attributes']['POSITION'])]['count']//3
  if actual!=a['triangles']:
   triangle_discrepancies.append({'pack':key,'asset_id':a['id'],'node':node,'source_triangles':a['triangles'],'actual_export_triangles':actual})
  aid=a['id']; assert aid not in asset_by,('duplicate stable ID',aid)
  enrich=dict(a)
  if key=='SUNSTONE_BASE':
   base=next(x for x in mj['assets'] if x['id']==node)
   enrich.setdefault('description',base['description'])
  enrich.update(id=aid,node=node,actual_kit_node=n['name'],actual_kit_extra_asset_id=n.get('extras',{}).get('asset_id'),pack=key,pack_label=label,version=a.get('version','v001'),
    glb=kit,source_manifest=m,source_catalog=c,source_triangles=a['triangles'],triangles=actual,asset_schema='stable ID + pack + kit node',named_scene_refs=[],observed_scene_missions=[])
  enrich['authored_missions']=a.get('missions',[])
  enrich['category']=a.get('category',aid.split('.')[2] if len(aid.split('.'))>=3 else '')
  if not enrich.get('coordinate'):
   enrich['coordinate']=mj.get('coordinate',mj.get('scale',mj.get('units','Blender Z-up / glTF Y-up, metres')))
  assets.append(enrich);asset_by[aid]=enrich;node_cross[node].append(aid)
 # Source and delivery evidence: no copied binary files in this master.
 fp=[]
 for f in sorted(p.iterdir()):
  if not f.is_file():continue
  if f.suffix.lower() not in ['.glb','.blend','.py','.json','.png','.zip','.md']:continue
  if f.name=='Shattered_Orbit_Artwork_Archive_v3.zip' or 'reference' in f.name.lower():continue
  if f.suffix=='.glb':
   s,_,_=glb(f)
   assert not s['external_uris'],(key,f.name,s['external_uris'])
   role='collision GLB' if 'collision' in f.name else 'batched scene GLB' if 'batched' in f.name or (key=='SUNSTONE_EXPANSION' and '_scene.glb' in f.name and '_named_' not in f.name) else 'modular kit GLB' if 'kit' in f.name else 'named scene GLB'
  else:
   s={'bytes':f.stat().st_size,'sha256':sha(f)}
   role='editable Blender source' if f.suffix=='.blend' else 'generation/validation source' if f.suffix=='.py' else 'geometry preview/turnarounds' if f.suffix=='.png' else 'asset archive' if f.suffix=='.zip' else 'manifest/verification/layout' if f.suffix=='.json' else 'README'
   if f.suffix=='.png':
    with f.open('rb') as fh: h=fh.read(24)
    assert h[:8]==b'\x89PNG\r\n\x1a\n',f
    s['image_px']=list(struct.unpack('>II',h[16:24]))
   if role=='asset archive':
    with zipfile.ZipFile(f) as z:
     assert z.testzip() is None,f
     s['zip_members']=len(z.namelist())
     s['contains_modular_kit']=any(Path(x).name==kit for x in z.namelist())
     s['contains_manifest']=any(Path(x).name==m for x in z.namelist())
  dl=drive_by.get(f.name)
  fp.append({'file':f.name,'role':role,**s,'drive_url':dl.get('url') if dl else None})
 for sub in [c]:
  if '/' in sub:
   f=p/sub;fp.append({'file':sub,'role':'source catalog','sha256':sha(f),'bytes':f.stat().st_size,'drive_url':None})
 aliases={a['node']:a['id'] for a in assets if a['pack']==key}
 packs[key]={'key':key,'label':label,'directory':d,'manifest':m,'catalog':c,'kit':kit,'asset_count':len(raw),'declared_triangle_total':declared_triangle_total,'kit_stats':kit_stats,'files':fp,
  'archives':[x for x in fp if x['role']=='asset archive'],'source_refs':mj.get('source_refs',mj.get('source_art',mj.get('source_references',mj.get('refs',mj.get('reference',[]))))),
  'source_notes':mj.get('limitations',mj.get('notes',mj.get('route_notes',[])))}
 # scene construction from actual rather than inferred filenames
 if key=='SUNSTONE_BASE':
  ss=[('M02_Sunstone',['M02'],[], 'm02_sunstone_scene.glb',None,'m02_sunstone_collisions.glb','m02_matched_angle.png',m)]
 elif key=='SUNSTONE_EXPANSION':
  ss=[(s['id'],mission_ids(s['id']),[],s['named_scene_file'],s['scene_file'],s['collision_file'],s['render'],s['layout_file']) for s in mj['scenes']]
 elif key=='MERIDIAN':
  ss=[('Meridian_Combined',['M01','M05','M08','M10'],['M13','M17'],'meridian_assembled_scene.glb',mj['mobile_variant']['file'],'meridian_collision_proxies.glb','meridian_overview.png',m)]
 elif key=='LUMEN':
  ss=[(sid,mission_ids(sid),[],s['scene'],s.get('batched_scene'),s['collision'],s['render'],m) for sid,s in mj['scenes'].items()]
 elif key=='SHATTERED_RING':
  ss=[('ShatteredRing_Sample',['M11'],['M03','M13','M16','M18'],mj['files']['scene'],mj['files']['batched_scene'],mj['files']['collision'],'orbital_matched_angle.png',m)]
 else:
  ss=[(s['scene'],mission_ids(s['scene']),[],s['visual'],s.get('batched_visual'),s['collision'],s['render'],m) for s in mj['sample_scenes']]
 for sid,direct,related,rawf,batched,collision,render,layout in ss:
  assert rawf and collision
  stats,_,n=glb(p/rawf)
  cs,_,_=glb(p/collision)
  bs=glb(p/batched)[0] if batched else None
  if bs:assert bs['triangles']==stats['triangles'],(key,sid)
  assert (p/render).is_file(),(key,render)
  assert (p/layout).is_file(),(key,layout)
  scene_key=key+':'+sid
  used=collections.Counter()
  for x in n:
   raw_id=x.get('extras',{}).get('asset_id')
   aid=raw_id if raw_id in asset_by else aliases.get(raw_id)
   if not aid and key=='SUNSTONE_EXPANSION':
    aid=next((a['id'] for a in assets if a['pack']=='SUNSTONE_BASE' and a['node']==raw_id),None)
   if aid:
    used[aid]+=1
    ae=asset_by[aid]
    if scene_key not in ae['named_scene_refs']:ae['named_scene_refs'].append(scene_key)
    ae['observed_scene_missions']=sorted(set(ae['observed_scene_missions']+direct))
   elif raw_id:
    unknown_dressing[key].add(raw_id)
  scene_index.append({'scene_id':scene_key,'pack':key,'label':sid,'layout_missions':direct,'supporting_missions':related,
    'layout_kind':'shared combined' if key=='MERIDIAN' or len(direct)>1 else 'authored sample',
    'named_glb':rawf,'batch_glb':batched,'collision_glb':collision,'render':render,'layout_or_manifest':layout,
    'named_stats':stats,'batch_stats':bs,'collision_stats':cs,'named_asset_instances':dict(used),
    'batch_primitive_reduction_pct':round(100*(1-bs['primitive_instances']/stats['primitive_instances']),1) if bs else None,
    'status':'exported environment geometry; no runtime/device/gameplay claim'})
# Exact dependencies: expansion's names refer to existing M02 asset namespace.
m02_by_node={a['node']:a['id'] for a in assets if a['pack']=='SUNSTONE_BASE'}
exp_by_node={a['node']:a['id'] for a in assets if a['pack']=='SUNSTONE_EXPANSION'}
assert not set(m02_by_node)&set(exp_by_node)
reuses=[]
for s in manifest_base['SUNSTONE_EXPANSION']['scenes']:
 used=s.get('reused_m02_asset_ids',[])
 assert set(used)<=set(m02_by_node),(s['id'],used)
 reuses.append({'scene':s['id'],'stable_base_ids':[m02_by_node[x] for x in used]})
# Separate cross-pack collisions from duplicate stable IDs.
dupes={n:ids for n,ids in node_cross.items() if len(ids)>1}
for a in assets:
 a['identity_rule']='Use stable asset ID and kit path; never search all GLBs by bare node name.'
 a['missions']=sorted(set(a['authored_missions']+a['observed_scene_missions']))
 if not a['missions']:
  a['mapping_note']='Exported reusable module, not observed in a named scene or assigned a mission by source catalog.'
 else:
  a['mapping_note']='Authored mission tags where provided; otherwise derived from named GLB scene presence (combined scenes are shared, not per-asset placement proof).'
# QA summaries with exact observed fields; full separate source reports remain in kit archives.
def pack_json(key,name):return J(BASE/packs[key]['directory']/name)
qa={}
m=pack_json('SUNSTONE_BASE','m02_validation.json');c=pack_json('SUNSTONE_BASE','m02_contact_validation.json')
qa['SUNSTONE_BASE']={'files':['m02_validation.json','m02_contact_validation.json'],'route_pair_checks':len(m['walkway_contact_checks']),'geometry_samples_passed':c['checked'] if c['result']=='PASS' else None,'geometry_samples_total':c['checked'],'result':c['result'],'limitations':[m['limitations'],c['limitation']],'additional_preview_validation_drive':drive_by.get('M02_Sunstone_GLTF_Validation_v001.zip',{}).get('url')}
a=pack_json('SUNSTONE_EXPANSION','sunstone_expansion_validation.json')
assert a['m02_base_names_reused_but_not_in_new_kit'] and a['dry_wet_collision_parity']
av=pack_json('SUNSTONE_EXPANSION','sunstone_visible_contact_validation.json')
assert av['passed_modules']==av['modules']
qa['SUNSTONE_EXPANSION']={'files':['sunstone_expansion_validation.json','sunstone_visible_contact_validation.json'],'visible_walkable_modules_pass':av['passed_modules'],'visible_walkable_modules_total':av['modules'],'unobstructed_point_samples':sum(x['valid_samples'] for x in av['records']),'tested_point_samples':av['tested_samples'],'visible_contact_criterion':av['limits'],'nonpassing_point_samples':[{'scene':r['scene'],'proxy':r['proxy'],'position':z['position'],'geometry':z.get('geometry'),'obstruction':z.get('obstruction'),'height_error_metres':z.get('height_error_metres')} for r in av['records'] for z in r['samples'] if not z['pass_contact']],'route_pair_checks':sum(len(t) for t in a['walkable_contact_pairs'].values()),'dry_wet_collision_parity':a['dry_wet_collision_parity'],'m02_dependency_reused':a['m02_base_names_reused_but_not_in_new_kit'],'result':'file/geometry/authoring QA passed; samples not runtime','limitations':[a['limits']]}
m=pack_json('MERIDIAN','meridian_validation.json')
qa['MERIDIAN']={'files':['meridian_validation.json','meridian_contact_validation.json'],'floor_pass':m['contact_checks']['floor_pass'],'floor_total':m['contact_checks']['floor_samples'],'clearance_pass':m['contact_checks']['route_clear_pass'],'clearance_total':m['contact_checks']['route_clear_samples'],'result':'PASS' if m['contact_checks']['floor_pass']==m['contact_checks']['floor_samples'] and m['contact_checks']['route_clear_pass']==m['contact_checks']['route_clear_samples'] else 'FAIL','limitations':[m['limitations']]}
m=pack_json('LUMEN','lumen_validation.json')
qa['LUMEN']={'files':['lumen_validation.json'],'walk_geometry':{k:{'passed':v['passed'],'total':v['total']} for k,v in m['walk_geometry'].items()},'orbit_clearance':m['orbital_flight'],'result':'PASS' if m['all_static_tests_pass'] else 'FAIL','limitations':m['limitations']}
m=pack_json('SHATTERED_RING','orbital_validation.json')
qa['SHATTERED_RING']={'files':['orbital_validation.json','orbital_contact_validation.json'],'geometry_samples_passed':m['route_passed'],'geometry_samples_total':m['route_sample_count'],'result':m['validation'],'limitations':m['notes']}
m=pack_json('VALE_WAYFINDER','collision_path_qa.json')
mv=pack_json('VALE_WAYFINDER','gltf_validation.json')
assert mv['verified'] and mv['route_passes']==mv['route_samples']
qa['VALE_WAYFINDER']={'files':['collision_path_qa.json','gltf_validation.json'],'verified_exports':len(mv['exports']),'route_passed':mv['route_passes'],'route_samples':mv['route_samples'],'walk_geometry':{a['scene']:{'passed':a['pass_count'],'total':a['sample_count']} for a in m['scenes']},'result':'PASS' if m['all_pass'] else 'FAIL','limitations':['Static visual/proxy raycast and authored seam checks, not character capsule, flight or real device test.']}
for k,p in packs.items():
 p['qa']=qa[k]
 # Confirm the archive actually holds every critical source/scene/QA file and its exact SHA.
 critical={p['manifest'],p['catalog'],p['kit'],*qa[k]['files']}
 critical.update(f['file'] for f in p['files'] if f['role']=='editable Blender source' or f['role']=='generation/validation source')
 for scene in scene_index:
  if scene['pack']==k:
   critical.update(v for v in [scene['named_glb'],scene['batch_glb'],scene['collision_glb'],scene['render'],scene['layout_or_manifest']] if v)
 archive_results=[]
 for a in p['archives']:
  zp=BASE/p['directory']/a['file'];missing=[];different=[];matched=[]
  with zipfile.ZipFile(zp) as z:
   names=z.namelist()
   for rel in sorted(critical):
    local=BASE/p['directory']/rel
    memb=[n for n in names if n==rel or n.endswith('/'+rel)]
    if not memb:
     missing.append(rel);continue
    if len(memb)>1:
     different.append(rel+' (ambiguous member)');continue
    if not local.is_file():
     different.append(rel+' (local file missing)');continue
    if hashlib.sha256(z.read(memb[0])).hexdigest()!=sha(local):different.append(rel)
    else:matched.append(rel)
  archive_results.append({'file':a['file'],'verified_critical_file_count':len(matched),'critical_missing':missing,'critical_hash_mismatches':different,'status':'PASS' if not missing and not different else 'CHECK'})
 p['archive_content_verification']=archive_results

# Coverage includes direct/shared static scenes, and candidate reuse only. No playable assertions.
gaps={
'M01':'Docking alignment logic, exterior-to-interior route and animation remain planned.',
'M02':'Connection to left glider terrace, completed glider interaction and in-game controller remain planned.',
'M03':'Convoy/ship encounter, dynamic route and rescue gameplay remain planned.',
'M04':'Gate mechanism interactions, guardian, playable movement/flight remain planned.',
'M05':'Dedicated archive/relay obstruction layout and full traversal/investigation route remain planned.',
'M06':'Full traversal and rescue interactions, NPCs and event handling remain planned.',
'M07':'Dedicated Hollow Gate chamber, multi-ring geometry and resonance interaction remain planned.',
'M08':'Full track route, banked curve testing, rider/bike and race input remain planned.',
'M09':'Astronomer/cast, map interaction and full walking/flight remain planned.',
'M10':'Full city-to-canyon evacuation route, passengers, utility rover/vehicles and transitions remain planned.',
'M11':'Masswright, actual zero-G stepping/jump physics, combat and recovery remain planned.',
'M12':'Dry/wet state changes, animated sluices and narrative/event integration remain planned.',
'M13':'Full dedicated racing layout, car/grav-car and dynamic flight/track transition remain planned.',
'M14':'Choir actors, fight, vault traversal and rescue interaction remain planned.',
'M15':'Community NPCs, repair/refit system and world-state gameplay remain planned.',
'M16':'Final mirror-labyrinth routes, rival AI, escort and combat remain planned.',
'M17':'Destruction, collapse, rescue NPCs, Vayan encounter and flight escape remain planned.',
'M18':'Harmonic Sovereign, ring alignment, epilogue and gameplay remain planned.',
}
covers=[]
for i,title in enumerate(titles,1):
 mid=f'M{i:02}'
 primary=[s['scene_id'] for s in scene_index if mid in s['layout_missions']]
 support=[s['scene_id'] for s in scene_index if mid in s['supporting_missions']]
 # M07 was reviewed as reuse-ready until actual chamber exists.
 if mid=='M07' and primary:
  gap='Ring mechanics, resonance interactions, gameplay and runtime QA remain planned; dedicated chamber environment is exported.'
 elif mid=='M07':
  support.extend(s['scene_id'] for s in scene_index if s['label'] in ['M04_PrismGate','ShatteredRing_Sample'])
  gap=gaps[mid]
 else:gap=gaps[mid]
 ckind='dedicated static sample' if any(s['scene_id'] in primary and s['layout_kind']=='authored sample' for s in scene_index) else 'shared static sample' if primary else 'candidate reuse only / dedicated layout not exported'
 ids=[a['id'] for a in assets if mid in a['authored_missions'] or mid in a['observed_scene_missions']]
 covers.append({'mission_id':mid,'current_repository_title':title,'environment_status':ckind,'primary_scene_ids':primary,'candidate_related_scene_ids':sorted(set(support)),'asset_ids_with_authored_or_observed_mapping':ids,'missing_or_planned':gap,'playable_status':'not implemented/tested in game by this production batch'})
summary={'packs':len(packs),'stable_asset_ids':len(assets),'unique_ids':len(asset_by),'modular_triangles':sum(a['triangles'] for a in assets),'authored_sample_scenes':len(scene_index),'missions_with_primary_sample':sum(bool(x['primary_scene_ids']) for x in covers),'missions_missing_primary_sample':[x['mission_id'] for x in covers if not x['primary_scene_ids']],'archives_verified_on_drive':sum(bool(a.get('drive_url')) for p in packs.values() for a in p['archives']),'distinct_cross_pack_node_collisions':len(dupes),'triangle_metadata_discrepancies':len(triangle_discrepancies)}
all_data={'schema':1,'project':'Shattered Orbit / Orbital Frontier 3D / The Hollow Gate','revision':'environment master catalog v001','game_source_snapshot':'main; story.js verified blob 705161e7e4d713a92e3986c2e50475b98cefbfde; mission title audit only; no repository write','scope':'original environment and static prop geometry, not characters, villains, vehicles, gameplay, physics simulation or playable APK','coordinate_rule':'Blender authoring Z-up in metres; glTF runtime +Y up; (x,y,z) -> (x,z,-y). Asset dimensions in source manifests preserve authoring order; do not assume runtime XYZ without converting.','summary':summary,'packs':list(packs.values()),'assets':assets,'scenes':scene_index,'mission_coverage':covers,
'dependency_checks':{'stable_ids_unique':len(asset_by)==len(assets),'triangle_metadata_discrepancies':triangle_discrepancies,'m02_expansion_modular_nodes_disjoint':True,'sunstone_expansion_reused_base_dependency':reuses,'bare_node_name_collisions_distinct_variants':dupes,'unregistered_scene_dressing_labels':{k:sorted(v) for k,v in unknown_dressing.items()},'external_uri_check':'All indexed GLBs contain no external buffer/image URI other than embedded data; no third-party textures or paid services.'}}
def out_json(n,v): (OUT/n).write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
out_json('Shattered_Orbit_Environment_Master_Catalog_v001.json',all_data)
with (OUT/'Assets.csv').open('w',encoding='utf-8-sig',newline='') as f:
 fields=['id','node','actual_kit_node','actual_kit_extra_asset_id','pack','category','version','glb','source_triangles','triangles','dimensions_xyz_m','coordinate','origin','collision','description','authored_missions','observed_scene_missions','named_scene_refs','missions','status']
 w=csv.DictWriter(f,fields,extrasaction='ignore');w.writeheader()
 for a in assets:
  row=dict(a);row.setdefault('collision',row.get('collision_hint',''));row.setdefault('origin',row.get('pivot',''))
  for n in ['dimensions_xyz_m','authored_missions','observed_scene_missions','named_scene_refs','missions']:row[n]='; '.join(map(str,row.get(n,[])))
  w.writerow(row)
with (OUT/'Mission_Coverage.csv').open('w',encoding='utf-8-sig',newline='') as f:
 fields=['mission_id','current_repository_title','environment_status','primary_scene_ids','candidate_related_scene_ids','asset_ids_with_authored_or_observed_mapping','missing_or_planned','playable_status']
 w=csv.DictWriter(f,fields);w.writeheader()
 for q in covers:
  x=dict(q)
  for n in ['primary_scene_ids','candidate_related_scene_ids','asset_ids_with_authored_or_observed_mapping']:x[n]='; '.join(x[n])
  w.writerow(x)
with (OUT/'Scenes.csv').open('w',encoding='utf-8-sig',newline='') as f:
 fields=['scene_id','pack','label','layout_missions','supporting_missions','named_glb','batch_glb','collision_glb','render','triangles','named_mesh_nodes','named_primitive_instances','batch_mesh_nodes','batch_primitive_instances','collision_nodes','collision_triangles','batch_primitive_reduction_pct','status']
 w=csv.DictWriter(f,fields,extrasaction='ignore');w.writeheader()
 for s in scene_index:
  n=s['named_stats'];b=s['batch_stats'] or {};c=s['collision_stats'];r={**s,'triangles':n['triangles'],'named_mesh_nodes':n['mesh_nodes'],'named_primitive_instances':n['primitive_instances'],'batch_mesh_nodes':b.get('mesh_nodes',''),'batch_primitive_instances':b.get('primitive_instances',''),'collision_nodes':c['mesh_nodes'],'collision_triangles':c['triangles']}
  for k in ['layout_missions','supporting_missions']:r[k]='; '.join(r[k])
  w.writerow(r)
print(json.dumps(summary,indent=2))
