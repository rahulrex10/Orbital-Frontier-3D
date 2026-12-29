# S-9 Vayan — The Skyshackle | Character Base v001

**Status:** Original base mesh with editable rig and a short demonstrative idle. No gameplay installed, no battle logic, real mocap, full motion suite, UV/texture bake, Android rendering benchmark, physics integration or APK. No boss replacement on GitHub.

## Identity retained from existing game
Read-only repo inspection: M17 `story.js` names S-9 Vayan, the machine holding Vale Prime's sky hostage, with `skyshackle:true`; `game.js` labels the instance a masked machine-priest, reuses `buildBrute(true)` and sentinel armor, adds separately moving cyan rings; `enemies.js` defines hips/torso/head, paired shoulder/elbow/hip/knee pivots, a glowing orange chest core, and horned halo silhouette. `sentinels.js` dresses boss armor in red/iron/gold; `tuning.js` lists boss radius 2 and height 5. Current 33-source-asset `docs/manifest.json` has no standalone named Vayan GLB.

Design is a new original visual proposal preserving those cues (amber core, crimson plate and cyan orbit geometry) with blackened metal, ivory funeral-style machine mask, segmented halo and a priest's panelled tabard/robe. Approved S02_3/S02_4 and M17 panels provided artistic world context, not an instruction to copy other named designs. No Masswright or Harmonic Sovereign reuse, franchise character copy, or weapon mesh.

## Files
- `S9_Vayan_Skyshackle_Base.blend`: editable armature, rig, materials, noncombat idle clip, preview-camera studio.
- `S9_Vayan_Skyshackle_Base.glb`: one skinned body plus separately hideable optional magnetic-ring geometry, 4,672 + 720 triangles, 25 joints and one 2-second idle.
- `S9_Vayan_Collision.glb`: independent low-poly capsule reference with radius 2m, height 5m, named collision node. Do not render or silently overwrite existing runtime collider or model scale. Source board/chest ring visual extends slightly outside body collider by design.
- `vayan_asset_manifest.json`: bounds, material and triangle counts, joint names/rest transforms, parent relations, current procedural role map, reference source list.
- Actual Blender render front, side, back, face close-up, and idle mid-pose with optional cyan halo. Previews are real model imagery, not generated concept art.
- `vayan_validation.json` and `vayan_three_loader_qa.json`: GLB index, weights, joints and clip checks; independent Blender evaluated vertex movement and exact loop closure; official Three.js r180 GLTFLoader/AnimationMixer direct actual skinned vertex smoke test; standalone collider dimensions.
- Reproducible free Blender Python generator and validation scripts.

## Format
Units meters at source authored scale. Blender +Z up, -Y forward; glTF +Y up, +Z forward, matching source enemy convention. The body crown max height is ~5.20 m, feet at ground. Decorative external ring geometry and crown are not a physical collision envelope. Rigid armored pieces have one bone influence per vertex with exact normalized weight, intentionally avoiding fake soft-body deformation. Tabard/tassets/robe panels are joint-articulated, not simulated cloth. Idle operates in local bone channels, with no motion-captured performance or combat effects.

**Pipeline:** review render & distinct silhouette, then add actual rig/animation/contact adapter in an isolated test after character base phase. Existing model dispatch, enemy physics, animations, reward and combat state not modified. Align source units/bounds and verify real device before replacing procedural enemy.

## Rebuild
`blender -b -t 2 -P generate_vayan.py` using Blender 4.3.2 or compatible; optional `-- --skip-render`.
`node validate_vayan.mjs` assumes sibling earlier `m02_preview/vendor/package` contains verified Three.js r180; otherwise update imports to a local Three.js r180 installation. No network imports/downloads at runtime. Run `python validate_and_package.py` with NumPy and Pillow after successful loader test and renders.
