# Choir Below • Vale Prime • Wayfinder
## Environment kit v001 — Shattered Orbit

**Status:** Original, untextured stylized matte geometry prototypes. No playable mission or APK, controller integration, characters, combat, motion, break physics, special effects or device performance measured. These are reusable production base objects and assembled environment samples generated locally with free Blender. Materials are deliberate simple matte colors; later UV/texture, LOD, damage and lighting polish are still pending.

### Included
- 27 uniquely named original mesh modules in `vale_wayfinder_modular_kit.glb` and editable `vale_wayfinder_environment.blend` (several scenes, source mesh data, cameras and lighting). Every model has stable `ENV.VALE_WAYFINDER.<CATEGORY>.<NAME>@v001` asset ID in GLB extras and the catalog. Kit modules are spaced for inspection; reset transforms when instantiating. The ring-sector pivots are intentionally their central ring origin; wedge and deck module local bounds are explicitly recorded in catalog.
- Independent samples: `m07_hollow_gate_scene.glb`, `m14_choir_below_scene.glb`, `m17_vale_prime_scene.glb`, `m18_wayfinder_scene.glb`. Hollow Gate is a separate M07 concentric triple-ring orbital chamber and causeway, Choir represents M14 warm vaulted ruins; Vale is M17's blackstone shaft/escape prototype with separate ledge and core-ring elements; Wayfinder presents a daylight gate and raised causeway. These do not claim full M07/M14/M17/M18 mission coverage.
- Each sample includes a separate `*_collisions.glb`: walkable deck/bridge proxies, rail and structural proxies and simple annular gate/shaft collision. Load separately and do **not** render. Only marked routes and nearby static proxies tested; decorative balconies, unsupported debris, terrain gaps, overhead rock and flight corridor behavior require additional logic and tests.
- Each sample includes a `*_batched_scene.glb` static render alternative: world-space meshes merged by material and 12 m lengthwise zones. This cuts node-material primitives, not triangles. Use modular scene for editing and moving/breaking parts; use batched render pieces only where truly static. Never load both visual alternatives simultaneously. Not optimized/verified in actual Android game.
- Four independently rendered real Blender samples, composite preview sheet, and orthographic front/side/top actual-mesh geometry audit sheet. Real models, not flat backdrops or edited art.
- `environment_catalog.json` contains IDs, dimensions, local AABBs, tri counts, material lists and schematic walk route coordinates.
- `gltf_validation.json` validates indices, finite vertices, scene selection, primitive/triangle/material counts, IDs, and batched triangle parity. `collision_path_qa.json` validates 525 geometry samples (126 Hollow Gate, 126 Choir, 168 Vale, 105 Wayfinder) and adjacent deck continuity: real render mesh versus separate walkable proxies to <=5.5 cm, with 1.9 m headroom at sampled positions. This is static geometry QA, not a gameplay, physics or navigation test.
- Reproducible Blender Python and pure Python QA/packaging scripts.

### Coordinate convention
Meters; Blender authoring +Z up, glTF +Y up, transform Blender (x,y,z) => glTF (x,z,-y). Deck visual top local z=.50. Each marked path has 3.6 m width and contiguous 6 m modules. For the scene proxies, use node extras `collision_kind=walkable`, `static`, `barrier`. Do not assume every visible mesh is collidable. Collider and visual files share world coordinates; do not independently recenter either.
  
### Rebuild
Run in this folder with Blender 4.3.2 or compatible:
`blender -b -t 2 -P generate_vale.py`
Preview render samples are intentionally CPU bounded. For exports only:
`blender -b -t 2 -P generate_vale.py -- --skip-render`
Then `python validate_and_package.py` (requires NumPy/Pillow) after finished previews exist.

### Next stage (after all environment packs)
Load one scene through Three.js GLTFLoader locally; compare the live path and geometry, configure collider extraction and actor capsule, measure Android draw time/triangles/memory against actual devices. Try static batched alternative for draw calls and split visible zones/LOD if needed. Author interactive pillar/console and detached panel state machines using separate modules. Do not bake existing camera/game logic or put the whole scene into the APK until actual gameplay and load checks pass. All geometry is original; approved concept references informed design but are not embedded in the game assets.
