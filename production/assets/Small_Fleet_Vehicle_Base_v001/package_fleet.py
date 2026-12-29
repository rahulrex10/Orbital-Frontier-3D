from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,zipfile,hashlib
P=Path(__file__).resolve().parent;names=['Kestrel','Firewing','Nightjar','Wisp']
m=json.loads((P/'vehicle_manifest.json').read_text());q=json.loads((P/'vehicle_export_qa.json').read_text());ri=json.loads((P/'vehicle_reimport_qa.json').read_text())
for n in names:
 a=m['assets'][n];e=q[n];r=ri[n]
 assert a['source_triangles']==e['model']['triangles']==r['model']['triangles']
 assert a['collision_triangles']==e['collision']['triangles']==r['collision']['triangles']
 assert all(abs(x-y)<1e-4 for ar,br in zip(a['bounds_blender_m'],r['model']['blender_world_bounds_m']) for x,y in zip(ar,br))
 a['export_qa']=e;a['reimport_qa']=r
 a['collision_note']='Simple coarse polygon proxy, separately exported; not an exact hull, not runtime checked. Integration must choose appropriately scaled collision shapes and test actual contact.'
(P/'vehicle_manifest.json').write_text(json.dumps(m,indent=2))
W,H=1500,1760;im=Image.new('RGB',(W,H),'#101B26');d=ImageDraw.Draw(im)
fb='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';fp='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
title=ImageFont.truetype(fb,34);head=ImageFont.truetype(fb,25);body=ImageFont.truetype(fp,18)
d.text((26,20),'SHATTERED ORBIT | SMALL FLEET BASE v001',font=title,fill='#E4E9EA')
d.text((27,65),'Actual Blender geometry renders • three views per vessel • original game art and separate collision meshes',font=body,fill='#ADC6CD')
for j,n in enumerate(names):
 y=108+j*410;a=m['assets'][n];stats=q[n]['model'];d.text((25,y),n.upper(),font=head,fill='#D7C29C')
 d.text((660,y+3),f"{stats['triangles']:,} tri | {stats['material_primitives']} primitives | {stats['unique_materials']} materials",font=body,fill='#A9C6CB')
 for i,v in enumerate(['threequarter','top','side']):
  x=25+i*490;pic=Image.open(P/(n+'_'+v+'.png')).convert('RGB').resize((470,342),Image.Resampling.LANCZOS);im.paste(pic,(x,y+32));d.text((x+6,y+379),v.upper().replace('THREEQUARTER','THREE-QUARTER'),font=body,fill='#ADC6CD')
im.save(P/'Small_Fleet_Vehicle_Preview_v001.png',optimize=True)
lines=[]
for n in names:
 a=m['assets'][n];s=q[n]['model'];co=q[n]['collision'];di=a['dimensions_blender_m'];lines.append(f"| {n} | {s['triangles']:,} | {s['material_primitives']} / {s['unique_materials']} | {co['triangles']} | {di[0]:.3f} × {di[1]:.3f} × {di[2]:.3f} |")
(P/'README.md').write_text("""# Shattered Orbit — Small fleet vehicle base v001

Original low-poly stylized fictional game-art geometry, developed from the approved 171741 fleet, 171742 Kestrel and S03_0 visual references and the existing foundry source conventions. No reference-image reprojection as geometry, no external paid models. The existing repository's tools/foundry.py and docs/manifest.json at commit cb443892f4c947bdf0bbefca613dbf1e9610ee4e were inspected read-only and the source +X nose retained. They define the Kestrel, Firewing, Nightjar and Wisp; this package is a proposed art-base redesign, not a replacement of those source files.

- Kestrel: clean ivory swept triangle, muted red painted stripe, dark cockpit and single warm visual-emission cap.
- Firewing: burnt red angular stepped swept silhouette, separate canards, twin rear silhouette caps and dorsal fins.
- Nightjar: muted slate broad cropped-kite silhouette, jade edges, dark cockpit and twin dorsal shapes.
- Wisp: compact original fictional sensor drone with amber face disk and small silhouette wings.

| Model | Render triangles | Material primitives / unique materials | Collision triangles | Blender dimensions in metres (X/Y/Z) |
|---|---:|---:|---:|---|
"""+'\n'.join(lines)+"""

## Files
- Four individual visual GLBs and four collision GLBs.
- Editable Blender source, named mesh groups and root pivots, separate visual cockpit/canopy where relevant; uniquely prefixed cockpit/lens, engine-visual-effect and nav markers.
- Twelve real actual Blender renders and a combined preview. Decals are geometry clipped/projection-mapped to real mesh exterior surfaces, not floating picture planes.
- Vehicle manifest, binary accessors/joints-free GLB report, fresh loader smoke-test report, original generator/validators, source-art references, and SHA checksums.

## Coordinate and integration notes
Blender +X nose, +Z up, metres; glTF +X nose, +Y up. Root at model center, not a measured center of gravity. Named anchor coordinates are purely visual-effect attachment placeholders; no actual propulsion, avionics, weapon, targeting or payload function. Collision meshes are simplified approximate geometry only, not validated gameplay colliders. No flight behavior, safety, Android performance or game integration claim.

The meshes use a controlled matte palette, faceted surfaces, clean relative silhouettes; this is the **base asset stage**, with no final surface-detail hand paint, UV texture atlas, dynamic effects, runtime LOD/instancing or cinematic final polish. Game-side collision, environment clearance, motion, art fidelity and Android playtest remain future steps. No repository edits or pushes, no paid tools.

Reproduce: blender -b -t 3 --python-exit-code 1 -P generate_small_fleet.py; python validate_vehicle_exports.py; blender -b -t 2 --python-exit-code 1 -P smoke_import_vehicle.py; python package_fleet.py.
""")
files=['README.md','Small_Fleet_VehicleBase_v001.blend','Small_Fleet_Vehicle_Preview_v001.png','vehicle_manifest.json','vehicle_export_qa.json','vehicle_reimport_qa.json','generate_small_fleet.py','validate_vehicle_exports.py','smoke_import_vehicle.py','package_fleet.py','171741.png','171742.png','S03_0_reference.jpg']+[n+'_'+v+'_v001.glb' for n in names for v in ['base','collision']]+[n+'_'+v+'.png' for n in names for v in ['threequarter','top','side']]
d={f:hashlib.sha256((P/f).read_bytes()).hexdigest() for f in files};(P/'vehicle_archive_checksums.json').write_text(json.dumps(d,indent=2));files.append('vehicle_archive_checksums.json')
z=P/'Small_Fleet_Vehicle_Base_v001.zip'
with zipfile.ZipFile(z,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as out:
 for f in files:out.write(P/f,f)
with zipfile.ZipFile(z) as r:assert r.testzip() is None
print('ZIP PASS',len(files),'files',z.stat().st_size,hashlib.sha256(z.read_bytes()).hexdigest())
