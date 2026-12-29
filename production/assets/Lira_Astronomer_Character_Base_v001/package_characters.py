from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,zipfile,hashlib
P=Path(__file__).resolve().parent
m=json.loads((P/'character_manifest.json').read_text())
q=json.loads((P/'character_export_qa.json').read_text())
ri=json.loads((P/'character_reimport_qa.json').read_text())
for n in ('Lira','AlienAstronomer'):
 assert m['characters'][n]['triangles']==q[n]['triangles']
 assert ri[n]['joint_count']==q[n]['joint_count']==m['characters'][n]['bone_count']==23
 m['characters'][n]['repo_catalog_name']='Astronomer' if n=='AlienAstronomer' else 'Lira'
 m['characters'][n]['export_qa']=q[n]
 m['characters'][n]['reimport_qa']=ri[n]
(P/'character_manifest.json').write_text(json.dumps(m,indent=2))
W,H=1660,1360;sheet=Image.new('RGB',(W,H),'#101A26');d=ImageDraw.Draw(sheet)
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';plainpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
title=ImageFont.truetype(fontpath,35);head=ImageFont.truetype(fontpath,23);small=ImageFont.truetype(plainpath,18);tag=ImageFont.truetype(fontpath,17)
d.text((24,20),'LIRA + ALIEN ASTRONOMER | ORIGINAL 3D BASES v001',font=title,fill='#DCE8EC')
d.text((26,65),'23-joint custom humanoids • real Blender renders • Idle + Gesture clips • editable source and GLB',font=small,fill='#96B8C4')
for row,(n,label) in enumerate([('Lira','LIRA — Human mechanic'),('AlienAstronomer','ALIEN ASTRONOMER — Nonhuman scholar')]):
 y=105+row*618
 d.text((24,y),label,font=head,fill='#D8BC8F');stats=q[n]
 d.text((810,y+3),f"{stats['triangles']:,} tri  |  {stats['material_primitives']} material primitives  |  23 joints",font=small,fill='#9AC4C9')
 for i,v in enumerate(['front','side','back','face']):
  x=24+i*408
  a=Image.open(P/(n+'_'+v+'.png')).convert('RGB')
  # original 560x760, resized exactly; no image manipulation beyond scale
  a=a.resize((395,536),Image.Resampling.LANCZOS);sheet.paste(a,(x,y+38))
  d.text((x+8,y+578),v.upper(),font=tag,fill='#AFC6CB')
sheet.save(P/'Lira_Astronomer_Character_Preview_v001.png',optimize=True)
readme=f"""# Shattered Orbit — Lira and Alien Astronomer base v001

These are **original, editable Blender-authored character base meshes**, not concept-image billboards, unmodified third-party characters or final art. The exact approved S02_1 character sheet and M09_3 observatory portrait were used as visual references. Lira is the red-haired, goggled mechanic in muted teal cloth workwear with chest pockets, small repair patch, working boots, leather gloves and a utility spanner. The Alien Astronomer is a distinct original lavender-skinned nonhuman scholar with swept cranial ridges, pointed ear anatomy, gold-trimmed blue robe, constellation embroidery, and a small handheld astrological instrument. The faces are modeled original geometry with eye, lid, brow, nose, mouth and hair/crest detail.

## Contents

- `Lira_base_v001.glb`: {q['Lira']['triangles']:,} triangles, one skinned mesh, {q['Lira']['material_primitives']} material primitives, 23 joints.
- `AlienAstronomer_base_v001.glb`: {q['AlienAstronomer']['triangles']:,} triangles, one skinned mesh, {q['AlienAstronomer']['material_primitives']} material primitives, 23 joints.
- `Lira_Astronomer_CharacterBase_v001.blend`: original editable geometry, weights, two separate armatures, animation actions, studio-only cameras and lighting.
- `Lira_Astronomer_Character_Preview_v001.png`: contact sheet of eight inspected front/side/back and face close-up Blender renders; all original individual PNGs also included.
- `character_manifest.json`: exact mesh bounds, stable IDs, names, bones with head/tail and parent, artist references and status.
- `character_deformation_qa.json`, `character_export_qa.json`, `character_reimport_qa.json`: actual source-weight/deformation checks, binary export checks, and fresh Blender GLB import performance-independent smoke checks.
- `generate_characters.py`, `validate_character_exports.py`, `import_pose_smoke.py`: deterministic creation, export, validation and Blender GLB reimport scripts.

## Rig and actual export

Blender coordinates: ground z=0, +Z up / +Y character forward, meters. GLTF export converts to +Y up / −Z forward. Each mesh has an independent 23-joint labelled custom humanoid, including Root, Hips, Spine/Spine1/Spine2, Neck, Head, Left/RightShoulder, Arm, ForeArm, Hand, UpLeg, Leg, Foot and ToeBase. Labels match the custom avatar conventions from the repository's read-only docs/VANGUARD.md (commit cb443892); this is **not the stock 59-bone Vanguard rig** and is not asserted drop-in compatible. The existing repo names are Lira and Astronomer. These new base files don't replace or alter those prior assets.

Two original 2.5-second in-place named clips (Idle, Gesture) are exported as NLA tracks at 24 FPS. Every source and exported vertex has normalized weights; GLB v2 headers, indexed triangles, inverse bind matrices, weight sums, joint indices, and finite varying action tracks validated. Both GLBs were freshly imported into Blender and sampled at Idle frame 16 and Gesture frame 31. Gesture maximum displacement measured {ri['Lira']['actions']['Gesture']['max_displacement_m']:.3f} m Lira, {ri['AlienAstronomer']['actions']['Gesture']['max_displacement_m']:.3f} m Astronomer. This is not a gameplay or full-motion quality claim.

## Reproduce

```sh
blender -b -t 3 --python-exit-code 1 -P generate_characters.py
python validate_character_exports.py
blender -b -t 2 --python-exit-code 1 -P import_pose_smoke.py
```

Base skin and garments use original matte material-color palettes, not yet painted UV texture atlases. Some layered panels and garment components intentionally overlap and are not final continuous retopology; no facial expression bones, individual finger articulation, cloth physics, full body walk/combat action library, collision capsule, Android loading or device performance have been claimed. The Astronomer's flared robe is hips-bound for base poses, needs an authored cloth/leg retarget pass later. Review character likeness against the reference again during art polish. No paid service, repo changes, or pushes were made.

All eight individual images show actual rendered geometry. Model facing and action names are ready for future instrumentation/retargeting; game integration remains a separate stage.
"""
(P/'README.md').write_text(readme)
files=['README.md','Lira_base_v001.glb','AlienAstronomer_base_v001.glb','Lira_Astronomer_CharacterBase_v001.blend','Lira_Astronomer_Character_Preview_v001.png','character_manifest.json','character_deformation_qa.json','character_export_qa.json','character_reimport_qa.json','generate_characters.py','validate_character_exports.py','import_pose_smoke.py','package_characters.py']
files += [n+'_'+v+'.png' for n in ['Lira','AlienAstronomer'] for v in ['front','side','back','face']]
checks={f:hashlib.sha256((P/f).read_bytes()).hexdigest() for f in files};(P/'character_archive_checksums.json').write_text(json.dumps(checks,indent=2));files.append('character_archive_checksums.json')
z=P/'Lira_Astronomer_Character_Base_v001.zip'
with zipfile.ZipFile(z,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as out:
 for f in files:out.write(P/f,f)
with zipfile.ZipFile(z) as check:assert check.testzip() is None
print('ZIP PASS',len(files),'files',z.stat().st_size,hashlib.sha256(z.read_bytes()).hexdigest())
