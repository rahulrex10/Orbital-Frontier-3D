from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,zipfile,hashlib
P=Path(__file__).resolve().parent
m=json.loads((P/'character_manifest.json').read_text());q=json.loads((P/'character_export_qa.json').read_text());ri=json.loads((P/'character_reimport_qa.json').read_text())
names=['RedWingPilot','FactionCaptain']
m['source_classification']={'Thorn':{'file':'Thorn.glb','class':'fictional radial proximity mechanism (not humanoid)','source':'tools/wayfinder.py lines 242–260, docs/manifest.json at cb443892f4c947bdf0bbefca613dbf1e9610ee4e','triangle_count_current':35420,'boundsXYZ_m_current':[1.9073,2.62,1.9073],'action':'deferred to future game-only art mechanism inventory, no weapon functionality supplied'},'RedWingPilot':{'class':'human opposing faction pilot in exact S02_2 reference','status':'original proposed humanoid implementation asset; no claim of existing repo mesh name'},'FactionCaptain':{'class':'original proposed human antagonist variant, mature face and restrained bronze armor','status':'not a canon roster name, not any boss in S02_3'}}
for n in names:
 assert m['characters'][n]['triangles']==q[n]['triangles'];assert ri[n]['joint_count']==q[n]['joint_count']==m['characters'][n]['bone_count']==23
 m['characters'][n]['export_qa']=q[n];m['characters'][n]['reimport_qa']=ri[n]
 bd=m['characters'][n]['bounds_xyz_m_blender'];m['characters'][n]['proposed_collision_capsule']={'height_m':round(bd[2][1],3),'radius_m':.30 if n=='RedWingPilot' else .34,'ground_origin_z_m':0,'note':'runtime capsule suggestion, not integrated or collision-tested; arm/extremity contact requires separate checks'}
(P/'character_manifest.json').write_text(json.dumps(m,indent=2))
W,H=1660,1360;sheet=Image.new('RGB',(W,H),'#101A26');d=ImageDraw.Draw(sheet)
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';plainpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
title=ImageFont.truetype(fontpath,35);head=ImageFont.truetype(fontpath,23);small=ImageFont.truetype(plainpath,18);tag=ImageFont.truetype(fontpath,17)
d.text((24,20),'RED-WING PILOT + FACTION CAPTAIN | ORIGINAL BASES v001',font=title,fill='#DCE8EC')
d.text((26,65),'Actual Blender 3D turnarounds • custom 23-joint rigs • original Idle + Gesture • captain is proposed',font=small,fill='#96B8C4')
for row,(n,label) in enumerate(zip(names,['RED-WING — Opposing human pilot','FACTION CAPTAIN — Proposed human antagonist variant'])):
 y=105+row*618;d.text((24,y),label,font=head,fill='#D8BC8F')
 d.text((955,y+3),f"{q[n]['triangles']:,} tri  |  {q[n]['material_primitives']} material primitives  |  23 joints",font=small,fill='#9AC4C9')
 for i,v in enumerate(['front','side','back','face']):
  x=24+i*408;im=Image.open(P/(n+'_'+v+'.png')).convert('RGB').resize((395,536),Image.Resampling.LANCZOS);sheet.paste(im,(x,y+38));d.text((x+8,y+578),v.upper(),font=tag,fill='#AFC6CB')
sheet.save(P/'RedWing_FactionCaptain_Character_Preview_v001.png',optimize=True)
readme=f"""# Shattered Orbit — Red-Wing Pilot and faction captain base v001

Two original editable Blender models, based on exact approved S02_2 pilot artwork and the restrained bronze armor palette from S02_3. Red-Wing is a human aviator with muted red flight jacket, exposed stylized face, goggles, cap, ear protection, textile harness, practical pockets and boots. Faction Captain is a proposed original mature human antagonist variant, with bronze-rimmed helmet exposing the face, dark under-armor, ceremonial geometrical badge, cheek scar, beard, and partitioned shoulder/arm armor. The variant is not an established roster name and does not replace an existing boss.

**Thorn classification:** repository source `tools/wayfinder.py` lines 242–260 explicitly calls it a radial proximity mine; manifest `Thorn.glb` has 35,420 triangles, sizeXYZ [1.9073, 2.62, 1.9073] m. Commit cb443892f4c947bdf0bbefca613dbf1e9610ee4e. It is a fictional mechanism, not a humanoid. Deferred to game-only mechanism/art inventory; no functional weapon specifications supplied. Neither humanoid is named Thorn.

## Delivered
- RedWingPilot_base_v001.glb: {q['RedWingPilot']['triangles']:,} triangles, {q['RedWingPilot']['material_primitives']} material primitives.
- FactionCaptain_base_v001.glb: {q['FactionCaptain']['triangles']:,} triangles, {q['FactionCaptain']['material_primitives']} material primitives.
- RedWing_FactionCaptain_CharacterBase_v001.blend: two independent skinned meshes, rig data, editable material surfaces, keys and studio cameras.
- Eight actual front, side, back and face close-up renders and preview contact sheet.
- Source reference artwork S02_2 and S02_3 (not generated new), deterministic generator, verification scripts, joint hierarchy, suggested collision capsules, QA reports.

Blender +Z up, +Y forward; exports glTF +Y up, -Z forward, metre scale. Each original labelled humanoid has 23 joints, NOT the stock 59-joint Vanguard. Idle and Gesture clips are 2.5 seconds each at 24 fps; weights, joints, matrices, GLB structure and animated sample deformation independently verified by binary checks and fresh Blender import. Reimport Gesture displacement: {ri['RedWingPilot']['actions']['Gesture']['max_displacement_m']:.3f}m (pilot), {ri['FactionCaptain']['actions']['Gesture']['max_displacement_m']:.3f}m (captain). No runtime, retarget, broad combat, device, collision or FPS claim.

Suggested collision capsule sizes are planning metadata only, not collision-test results. Matte material colors are a base, not final UV/hand-painted art; layered meshes need production deformation and full-body motion review, facial/finger rig refinement, attachment refinement, animation/contact checks and Android optimization later. No paid models, repo edits or pushes.

Reproduce: blender -b -t 3 --python-exit-code 1 -P generate_characters.py; python validate_character_exports.py; blender -b -t 2 --python-exit-code 1 -P import_pose_smoke.py; python package_characters.py.
"""
(P/'README.md').write_text(readme)
files=['README.md','RedWingPilot_base_v001.glb','FactionCaptain_base_v001.glb','RedWing_FactionCaptain_CharacterBase_v001.blend','RedWing_FactionCaptain_Character_Preview_v001.png','character_manifest.json','character_deformation_qa.json','character_export_qa.json','character_reimport_qa.json','generate_characters.py','validate_character_exports.py','import_pose_smoke.py','package_characters.py','S02_2_reference.jpg','S02_3_reference.jpg']+[n+'_'+v+'.png' for n in names for v in ['front','side','back','face']]
checks={f:hashlib.sha256((P/f).read_bytes()).hexdigest() for f in files};(P/'character_archive_checksums.json').write_text(json.dumps(checks,indent=2));files.append('character_archive_checksums.json')
z=P/'RedWing_FactionCaptain_Character_Base_v001.zip'
with zipfile.ZipFile(z,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as out:
 for f in files:out.write(P/f,f)
with zipfile.ZipFile(z) as check:assert check.testzip() is None
print('ZIP PASS',len(files),'files',z.stat().st_size,hashlib.sha256(z.read_bytes()).hexdigest())
