# Shattered Orbit — Red-Wing Pilot and faction captain base v001

Two original editable Blender models, based on exact approved S02_2 pilot artwork and the restrained bronze armor palette from S02_3. Red-Wing is a human aviator with muted red flight jacket, exposed stylized face, goggles, cap, ear protection, textile harness, practical pockets and boots. Faction Captain is a proposed original mature human antagonist variant, with bronze-rimmed helmet exposing the face, dark under-armor, ceremonial geometrical badge, cheek scar, beard, and partitioned shoulder/arm armor. The variant is not an established roster name and does not replace an existing boss.

**Thorn classification:** repository source `tools/wayfinder.py` lines 242–260 explicitly calls it a radial proximity mine; manifest `Thorn.glb` has 35,420 triangles, sizeXYZ [1.9073, 2.62, 1.9073] m. Commit cb443892f4c947bdf0bbefca613dbf1e9610ee4e. It is a fictional mechanism, not a humanoid. Deferred to game-only mechanism/art inventory; no functional weapon specifications supplied. Neither humanoid is named Thorn.

## Delivered
- RedWingPilot_base_v001.glb: 10,530 triangles, 23 material primitives.
- FactionCaptain_base_v001.glb: 9,974 triangles, 18 material primitives.
- RedWing_FactionCaptain_CharacterBase_v001.blend: two independent skinned meshes, rig data, editable material surfaces, keys and studio cameras.
- Eight actual front, side, back and face close-up renders and preview contact sheet.
- Source reference artwork S02_2 and S02_3 (not generated new), deterministic generator, verification scripts, joint hierarchy, suggested collision capsules, QA reports.

Blender +Z up, +Y forward; exports glTF +Y up, -Z forward, metre scale. Each original labelled humanoid has 23 joints, NOT the stock 59-joint Vanguard. Idle and Gesture clips are 2.5 seconds each at 24 fps; weights, joints, matrices, GLB structure and animated sample deformation independently verified by binary checks and fresh Blender import. Reimport Gesture displacement: 0.250m (pilot), 0.248m (captain). No runtime, retarget, broad combat, device, collision or FPS claim.

Suggested collision capsule sizes are planning metadata only, not collision-test results. Matte material colors are a base, not final UV/hand-painted art; layered meshes need production deformation and full-body motion review, facial/finger rig refinement, attachment refinement, animation/contact checks and Android optimization later. No paid models, repo edits or pushes.

Reproduce: blender -b -t 3 --python-exit-code 1 -P generate_characters.py; python validate_character_exports.py; blender -b -t 2 --python-exit-code 1 -P import_pose_smoke.py; python package_characters.py.
