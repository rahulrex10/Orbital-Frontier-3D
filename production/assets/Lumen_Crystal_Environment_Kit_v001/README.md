# Lumen Crystal / Prism Gate — environment kit v001

**Original Blender 4.3.2 procedural blockout**, informed by the ten approved game concept frames. No AI imagery, downloaded models, external textures, purchased credits or character/vehicle models used. This is a base asset production archive, not final concept-art fidelity or a playable Android mission.

## Included

- `lumen_modular_kit.glb`: 24 stable named asset IDs, 7,176 triangles, 115 mesh primitives across its named reusable meshes. Reset each node's preview-grid translation before placement.
- `lumen_environment.blend`: editable source, separate kit, three authored beauty collections, collision collections, and render-only lighting.
- `generate_lumen.py`: deterministic geometry and actual CPU Cycles export/render generator; requires installed Blender 4.3.2.
- `validate_and_batch.py`: exact mesh/material batching and ray/proxy geometry checks.
- `lumen_asset_manifest.json`, `lumen_environment_catalog.json`, `lumen_validation.json`: names, geometry scale, origins, candidate collisions, measured export counts, route samples, and validation.
- Three independently modeled assembled scene variants, collision-only GLBs, and corresponding real Blender PNG renders:

- **M09_Observatory** — 12,736 triangles, 443 → 56 node primitives; 36 collision proxies. Editable unbatched: `m09_lumen_observatory_scene.glb`; game-assembly candidate: `m09_lumen_observatory_batched.glb`; physics-only: `m09_lumen_observatory_collisions.glb`; preview: `m09_lumen_observatory_preview.png`.
- **M04_PrismGate** — 7,800 triangles, 272 → 39 node primitives; 22 collision proxies. Editable unbatched: `m04_prism_gate_scene.glb`; game-assembly candidate: `m04_prism_gate_batched.glb`; physics-only: `m04_prism_gate_collisions.glb`; preview: `m04_prism_gate_preview.png`.
- **M13_M16_OrbitalCrystals** — 9,316 triangles, 233 → 50 node primitives; 16 collision proxies. Editable unbatched: `m13_m16_orbital_crystals_scene.glb`; game-assembly candidate: `m13_m16_orbital_crystals_batched.glb`; physics-only: `m13_m16_orbital_crystals_collisions.glb`; preview: `m13_m16_orbital_crystals_preview.png`.

## Source and coordinate standard

ENV.LUMEN_CRYSTAL.<category>.<asset>@v001 IDs follow the ENV.SUNSTONE library convention. Scene units are meters. Blender authoring uses Z-up; glTF exports Y-up, with (x,y,z) → (x,z,-y). Asset origins are base-centered; imported kit nodes intentionally arranged in a display grid. Source images M04_0, M09_0/2/3, M13_3, M16_0/1/2, S01_4, S01_6 informed the design. Concept art is archived separately; exported assets are original three-dimensional meshes.

Load a scene with GLTFLoader (not integrated in this package). Versioned asset IDs appear in node extras; use the unbatched composition for editable per-instance transforms, or the batched version as a static rendering foundation with the same triangles. M09 interactable armillary and star-map nodes retained individually in batched GLB. Zone batching reduces primitive instances, **not a proven Android frame-rate measurement**. Collision GLB is debug/physics geometry only; do not draw it over beauty. Route and prop interaction coordinates are in the manifest. Use collision types walkable / barrier / static / interact / obstacle / reset_volume; never make reset volume a floor.

## Validation

- GLB v2 headers, indexed triangle primitives, and byte lengths validated. Batched variants preserve exact scene triangle counts.
- M09: 69/69 sampled static downward actual-geometry contacts, associated walkable proxies and overhead-clearance checks passed. Includes stairs and the terrace-to-observatory disk connection.
- M04: 57/57 sampled static actual-geometry contacts, walkable proxies and overhead-clearance checks passed. Causeway passes through clear gate aperture onto the landing disk.
- M13–M16: static corridor clear half-width is at least 5.7406 m against measured nearby mesh vertices and 5.9622 m against proxy extents, exceeding 4.5 m target. Moons and far-sky guides are noncolliding.
- No character capsule test, dynamic gravity/ship control, touch test, FPS, APK or final look parity claimed. Outside authored path terrain is scenery. Refine hand-painted atlas, LODs, collision and visual fidelity after all base world assets archived.

## Reproduce

```sh
blender -b -t 3 --python-exit-code 1 -P generate_lumen.py
blender -b lumen_environment.blend -t 2 --python-exit-code 1 -P validate_and_batch.py
```

The editable blend opens showing M09; inspect other Beauty collections and manually toggle visibility for editing. Render camera/lights are not included in exported runtime GLBs. Three final PNGs inspected for actual scene geometry, composition and readability; the combined preview simply arranges those renders.
