# Shattered Orbit — Masswright Character Base v001

**M11 original antagonist — CHAR.MASSWRIGHT.BASE@v001.** Not M17 Vayan, and not a franchise character. This is an actual editable, skinned 3D character base generated with free Blender 4.3.2. It is not a finished sculpt, cinematic, combat encounter, playable mission, integrated APK or a game performance benchmark.

## Direction and source

Approved visual boards: S06_0 and S06_1 and M11_MASSWRIGHT_0–4 in the existing original Shattered Orbit Stitch archive. This sculpt is original low-poly geometry with a stern human face, cropped dark hair/grey temples and beard, weathered asymmetric layered bronze/ivory armor, teal tabards and a two-tail rear drape, no helmet, no weapon, no copied franchise costume. Five separate faceted stones represent the approved M11 floating fragments; the field gesture does **not** simulate gravity or stone physics.

## Files

- `masswright_character_base.blend` — editable source: one skinned character mesh; 59 deforming skeletal joints; seven nondeforming socket empties; stored Idle and FieldGesture actions; separate collections for stones, collision and studio lighting.
- `masswright_character_base.glb` — Y-up glTF binary, forward −Z, metre scale, origin at foot plane. One skin with 59 named joints, geometry 11,368 triangles / 26 material primitives; includes Idle and FieldGesture clips and seven bone-parented sockets. No hero asset or existing enemy was overwritten.
- `masswright_orbit_stones.glb` — five separately named/identified reusable original faceted rock meshes, grid-staged (reset placement and assign to visual sockets).
- `masswright_collision_capsule.glb` — separate hidden-at-runtime coarse humanoid capsule, diameter .73m, height 2.285m; not a limb/combat hitbox, no controller or movement test.
- `masswright_character_manifest.json` — source references, every joint name/parent/rest transform in Blender and glTF, socket offsets, clip lengths, collision dimensions and limitations. All 59 names and parent graph follow the stock Vanguard convention from verified `docs/VANGUARD.md` and `tools/vanguard.py` at cb443892f4c947bdf0bbefca613dbf1e9610ee4e; altered Masswright proportions, custom A-pose, different cloth/finger placement. Stock game pose solver parity and retargeting are **not** verified. Do not replace existing Vanguard source.
- `masswright_skin_validation.json` — Blender evaluated modifier QA, rest versus FieldGesture frame 28.
- `masswright_threejs_validation.json` — official Three.js r180 GLTFLoader + AnimationMixer and actual transformed skin samples.
- `masswright_preview_sheet.png` — actual Blender-rendered front, side, face and gesture views, assembled into a labeled sheet (no concept art substitution).
- `masswright_front.png`, `masswright_side.png`, `masswright_face.png`, `masswright_field_pose.png` — separate full-resolution orthographic Blender renders.
- `build_masswright.py` — deterministic mesh, bones, skin weights, separate sockets/rocks/collision, animation, export, renders.
- `preview_gesture.py` — reproducible render-only placement/framing of orbit-rock pose, no change to base skin.
- `smoke_masswright.mjs` — reproducible official Three.js loader/mixer test. Set `THREE_PACKAGE` to the absolute directory of installed three@0.180.0; it defaults to the workspace's existing r180 vendor package. No network or GPU necessary for this test.

## Verified

- Blender evaluated 6,215 vertices, 100% weighted, at most two nonzero influences, max weight-sum error 0.00006277; no nonfinite positions. FieldGesture moves 4,746/6,215 vertices by >5mm, both feet remain stationary.
- Three.js GLTFLoader parses actual exported GLB bytes; verified all 59 names and parent links, exact seven socket parent links plus glTF rest transforms within 0.00000011m. Geometry 13,652 exported vertex instances, 26 skinned primitives, 11,368 triangles, normalized weights to 0.00000003. Both clips 2 seconds and 177 tracks each.
- AnimationMixer on actual exported skin: hands move 0.80m and 0.79m during the measured gesture, planted foot bones move 0m; 1,410 of 1,893 sampled transformed skin vertices move >5mm. Five separate stones and collision capsule load. This demonstrates real skin deformation, **not** full pose/mesh intersection, boss choreography or Android performance.
- Actual rendered orthographic front/side/face and one gesture pose inspected. Separate stones are manually staged for the render only, not baked into the character skin.

## Next stages (not applied)

Matte procedural material base only, no texture maps, facial expressions, detailed sculpt refinement, LOD or production collision/hit-window tuning yet. Prepare real character UVs, normal/occlusion and texture maps later; retarget the curated stock action library carefully to this custom proportion set; validate turn, walk, stance and all procedural foot/hand lock cases. Keep stones separate so their orbit/telegraph motion can be authored independently from character skin. Build the actual M11 encounter and test in-engine, including Android, only after the production base asset phase is complete. No files were written to the game repository.

## Reproduce

```sh
blender -b -t 3 --python-exit-code 1 -P build_masswright.py
blender -b masswright_character_base.blend -t 3 --python-exit-code 1 -P preview_gesture.py
THREE_PACKAGE=/absolute/path/to/three node smoke_masswright.mjs
```

The character uses original programmatic geometry, no external model or paid generator.
