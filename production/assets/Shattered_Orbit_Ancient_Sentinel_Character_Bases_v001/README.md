# Ancient Sentinel Cast Bases • v001

**Preproduction visual geometry, not an implemented encounter.** Source canon verified directly from `game/src/story.js` at commit `cb443892f4c947bdf0bbefca613dbf1e9610ee4e`:
- M04 The New Map: RELAY WARDEN (rogue gate guardian; kind brute).
- M07 The Hollow Gate: GATE SENTINEL (kind brute).
- M14 The Choir Below: CHOIR WARDEN (kind brute).

Design is original and based on *Shattered Orbit* approved Stitch visual plates S02_3/M04_0/M04_1/M07_0 (bronze monumental stone guardian), S02_4/M14_0 (slate obelisk, "The Choir Sentinel" artbook label). The M14 **Choir Sentinel** is a proposed visual ID associated with **CHOIR WARDEN**; no source renaming. Existing repository `Guardian` is a gate landmark, not a character asset. Do not replace it.

## Contents and integration mapping

| File | Role | Actual geometry |
|---|---|---|
| guardian_base.blend / guardian_base.glb | M04 Relay Warden | 16-bone rigid skin, 3,214 triangles, 8 skinned primitives |
| gate_sentinel_variant.glb | M07 Gate Sentinel | Same exact guardian rig/shape and different stone/bronze slate palette with amber seal; shared guardian source and generator |
| choir_base.blend / choir_base.glb | M14 Choir Warden visual: Choir Sentinel | original nonhumanoid ancient obelisk, 12-bone rigid skin, 808 triangles, 7 skinned primitives |
| guardian_collision.glb | M04/M07 collision proxy | coarse central body volume 1.42×3.30×1.42 m; intentionally excludes protruding arms; separate articulated hit volumes later |
| choir_collision.glb | M14 collision proxy | coarse rest pedestal/body envelope 1.58×3.30×1.58 m; opened panels extend beyond it, not dynamic collision |
| both manifest JSONs | source mission, proposed visual ID, dimensions, custom joint graph, clip and coordinate metadata | Blender evaluation QA |
| threejs_validation.json | actual Three.js r180 loader, clip and skin checks | all 3 visual exports PASS |
| PNG previews | actual geometry rendered, no generated concept images | rest front, side, back, Tell pose, variant |
| build_sentinels.py / mesh_primitives.py | deterministic editable generator | no paid dependencies; Blender 4.3.2 |
| smoke_sentinels.mjs | standalone GLTFLoader/AnimationMixer smoke test | Three.js revision 180 |

Both rigs are **custom non-player mechanical rigs**, not a Vanguard animation drop-in. Skin weights are genuinely exported (rigid per plate, not smooth cloth). Blender coordinate convention: metres, Z up and +Y forward; GLTF Y up and −Z forward; origin ground/pedestal plane. Each model's Idle and Tell clips are 2 seconds, returning to rest; "Tell" is only an authored visual pose, not a combat ability or actual interaction. M04/M07 chest, head and arms shift, ankles planted. M14 has four radially articulated profile shutters and crown panels that unfold, exposing the center amber element; pedestal remains planted. Variant is exported by deterministic material substitutions in generator; original editable guardian blend preserves bronze base. To create variant edits, use generator replacements or reassign Blender material slots.

No actual weapons modeled. No encounter scripting, damage, collision behavior, environment placement, controller tests, Android GPU timing, or APK integration performed. This is an approved-art-inspired stylized block-model foundation; surface wear, UV/texture maps, final poses, dynamic articulated collision, detailed proportions, real gameplay balancing, and all-device optimization are later tasks. Tiny accent emission is restrained and material-based, not postprocess bloom.

## Reproduce and test

From this directory:
```
blender -b -t 2 --python build_sentinels.py -- guardian
blender -b -t 2 --python build_sentinels.py -- choir
THREE_PACKAGE=/absolute/path/to/three@0.180.0/package node smoke_sentinels.mjs
```
The preview sheet generator needs Pillow. Do not render the collision proxies as beauty geometry. No external source meshes or paid tools were used.
