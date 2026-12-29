# Shattered Orbit — Lira and Alien Astronomer base v001

These are **original, editable Blender-authored character base meshes**, not concept-image billboards, unmodified third-party characters or final art. The exact approved S02_1 character sheet and M09_3 observatory portrait were used as visual references. Lira is the red-haired, goggled mechanic in muted teal cloth workwear with chest pockets, small repair patch, working boots, leather gloves and a utility spanner. The Alien Astronomer is a distinct original lavender-skinned nonhuman scholar with swept cranial ridges, pointed ear anatomy, gold-trimmed blue robe, constellation embroidery, and a small handheld astrological instrument. The faces are modeled original geometry with eye, lid, brow, nose, mouth and hair/crest detail.

## Contents

- `Lira_base_v001.glb`: 14,106 triangles, one skinned mesh, 25 material primitives, 23 joints.
- `AlienAstronomer_base_v001.glb`: 10,212 triangles, one skinned mesh, 20 material primitives, 23 joints.
- `Lira_Astronomer_CharacterBase_v001.blend`: original editable geometry, weights, two separate armatures, animation actions, studio-only cameras and lighting.
- `Lira_Astronomer_Character_Preview_v001.png`: contact sheet of eight inspected front/side/back and face close-up Blender renders; all original individual PNGs also included.
- `character_manifest.json`: exact mesh bounds, stable IDs, names, bones with head/tail and parent, artist references and status.
- `character_deformation_qa.json`, `character_export_qa.json`, `character_reimport_qa.json`: actual source-weight/deformation checks, binary export checks, and fresh Blender GLB import performance-independent smoke checks.
- `generate_characters.py`, `validate_character_exports.py`, `import_pose_smoke.py`: deterministic creation, export, validation and Blender GLB reimport scripts.

## Rig and actual export

Blender coordinates: ground z=0, +Z up / +Y character forward, meters. GLTF export converts to +Y up / −Z forward. Each mesh has an independent 23-joint labelled custom humanoid, including Root, Hips, Spine/Spine1/Spine2, Neck, Head, Left/RightShoulder, Arm, ForeArm, Hand, UpLeg, Leg, Foot and ToeBase. Labels match the custom avatar conventions from the repository's read-only docs/VANGUARD.md (commit cb443892); this is **not the stock 59-bone Vanguard rig** and is not asserted drop-in compatible. The existing repo names are Lira and Astronomer. These new base files don't replace or alter those prior assets.

Two original 2.5-second in-place named clips (Idle, Gesture) are exported as NLA tracks at 24 FPS. Every source and exported vertex has normalized weights; GLB v2 headers, indexed triangles, inverse bind matrices, weight sums, joint indices, and finite varying action tracks validated. Both GLBs were freshly imported into Blender and sampled at Idle frame 16 and Gesture frame 31. Gesture maximum displacement measured 0.250 m Lira, 0.295 m Astronomer. This is not a gameplay or full-motion quality claim.

## Reproduce

```sh
blender -b -t 3 --python-exit-code 1 -P generate_characters.py
python validate_character_exports.py
blender -b -t 2 --python-exit-code 1 -P import_pose_smoke.py
```

Base skin and garments use original matte material-color palettes, not yet painted UV texture atlases. Some layered panels and garment components intentionally overlap and are not final continuous retopology; no facial expression bones, individual finger articulation, cloth physics, full body walk/combat action library, collision capsule, Android loading or device performance have been claimed. The Astronomer's flared robe is hips-bound for base poses, needs an authored cloth/leg retarget pass later. Review character likeness against the reference again during art polish. No paid service, repo changes, or pushes were made.

All eight individual images show actual rendered geometry. Model facing and action names are ready for future instrumentation/retargeting; game integration remains a separate stage.
