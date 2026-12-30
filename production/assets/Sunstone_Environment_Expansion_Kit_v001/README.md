# Shattered Orbit — Sunstone Expansion Environment Kit v001

**Original procedural environment production blockout, not playable or repository-integrated.** Uses the same metre scale, base palette/mesh names and low-poly geometry from M02. No paid service or generated audio, no characters, no vehicle or gameplay implementation, no repository edits.

## Scope

- **M03 — canyon convoy route:** large sandstone convoy gateway, service deck, beacon tower, freight bundles and ledger; reused base canyon walls and water.
- **M06 — industrial underbelly:** dark lattice gantries, continuous catwalk and three accessible refuge bays, pipe run, utility light, damaged beams, supplies, relay signage.
- **M12 — ring dam:** a broken annular structure, seven modular sectors, stone buttress, three independent shutters and resonance consoles; authored dry canal versus restored turquoise waterfall and stream state. Collision proxy geometry is exactly identical in dry/wet versions. Shutter panels each raise by 4.09 m in the wet state and remain independent named nodes.
- **M15 — restored community:** garden plots, flowering trees, reconstructed bridge deck, market counter, repair canopy, bench, rack and vehicle service platform; no vehicle mesh or gameplay logic.

The expansion adds **33 unique new mesh IDs**, 11,720 combined triangles; it does **not include a second copy of the 17 M02 kit assets** in the new modular GLB. Standalone assembled scene exports necessarily embed the referenced reused mesh definitions; the combined environment asset catalogue lists 50 distinct IDs, with M02 base names mapped to the separate base kit.

## File structure and use

- `sunstone_expansion_modular_kit.glb` — new reusable models arranged on a preview grid. Local origin conventions in `sunstone_expansion_manifest.json`. Extract named meshes and reset their preview transform; do not treat grid locations as gameplay locations.
- `m03_convoy_scene.glb`, `m06_underbelly_scene.glb`, `m12_dam_dry_scene.glb`, `m12_dam_wet_scene.glb`, `m15_restored_community_scene.glb`: **spatial/material-batched static scene exports** for a renderer-oriented candidate. Separate named interactables and shutter components preserved.
- `*_named_scene.glb`: same geometric triangle count, named editable instances, shared mesh definitions, best artist edit/reference. `*_layout.json`: individual object IDs and authored Blender transforms before batching.
- `*_collisions.glb`: separate debug proxy meshes; NEVER show in beauty rendering. Proxy data also in manifest including converted glTF center/size and rotation. Collision classes distinguish walkable, barriers and reset volumes; outside the authored route, additional collision work remains.
- `sunstone_expansion.blend`: editable Blender scene collection and materials for all sample states. Named and batched collections are preserved; batched geometry is hidden in beauty previews. 
- `generate_sunstone_expansion.py` + `mesh_core.py`: deterministic original generator; `rerender_expansion.py` updates only camera/preview pass.
- `sunstone_expansion_manifest.json`: geometry catalog/triangle counts, references, collision and scene mapping. `environment_library_catalog_sunstone_v001.json`: combined 17-base + 33-new asset registry, no duplicate canonical IDs. 
- `sunstone_expansion_scene_previews.png` plus five individual real Blender render previews and two front/side/top contact sheets of **actual exported mesh geometry**, not AI image artwork.
- `validate_expansion.py`, `validate_visible_contacts.py`, `sunstone_expansion_validation.json`, `sunstone_visible_contact_validation.json`: exact structural and static contact evidence.

## Coordinates, dependency and regeneration

1 meter per Blender unit. Blender Z-up, glTF +Y up. Position conversion `(x,y,z) -> (x,z,-y)`. Runtime Three.js can load GLBs with GLTFLoader, preserving their material and node metadata. For source regeneration, obtain existing M02 base archive from the same project folder, unzip its `m02_sunstone_modular_kit.glb`, and set `SUNSTONE_BASE_KIT` to its absolute path if not in sibling `m02_prototype/`. The supplied expansion .blend and assembled GLBs are inspectable independently; generator deliberately links the base dependency instead of copying its geometry into the new kit.

```sh
SUNSTONE_BASE_KIT=/path/to/m02_sunstone_modular_kit.glb blender -b -t 5 --python-exit-code 1 -P generate_sunstone_expansion.py
python validate_expansion.py
blender -b sunstone_expansion.blend -t 2 --python-exit-code 1 -P validate_visible_contacts.py
python make_preview_sheets.py
```

Set `SUNSTONE_RENDER=0` to regenerate GLBs without rendering. CPU Cycles generated all five images using Blender 4.3.2; bundled build lacks denoiser, so material previews are matte/blockout quality and may show sampling noise. This is intentionally not a final hand-painted texture or exact concept-art fidelity claim.

## Material batching and device-performance caveat

| Environment | Triangles | Named primitives | Batched scene primitives | Collision nodes |
|---|---:|---:|---:|---:|
| M03 convoy | 32,464 | 658 | 76 | 3 |
| M06 underbelly | 27,108 | 531 | 96 | 22 |
| M12 dry dam | 23,328 | 625 | 139 | 5 |
| M12 wet dam | 22,020 | 648 | 153 | 5 |
| M15 restored community | 38,980 | 867 | 179 | 6 |

Static polygons are combined by **30m spatial grid and material**, preserving exact triangle parity, with separate interactable nodes. Lower primitive counts are an estimated renderer-submission improvement versus the named export, not measured Three.js/WebView FPS, memory or actual draw calls; grouping duplicates vertex data otherwise shared by instanced mesh definitions, so named GLBs are smaller. Further culling/instancing/material atlas/LOD work must be measured in the target engine on Android. Use either named or batched export in a scene; do not render both.

## Validation and limitations

- All 16 GLB files (new kit + artist scene, batched scene and collision export for each of five states) pass GLBv2 container length, accessor/index bounds, finite position and triangle/material count tests.
- 33 expansion names validated against manifest; 17 M02 names excluded from new kit; all 50 combined canonical catalog IDs unique.
- 24 intended walkway proxy adjacency transitions pass; 29 authored walkable proxy modules each have at least one valid actual visible-surface/headroom ray test (261 tested points total); sample tests are **static point QA**, not a fully simulated character capsule. Some samples are intentionally blocked by visible static props.
- M12 dry and wet collision geometry parity and exact independent shutter-height changes verified.
- Render previews visually inspected; no black frames. Final restoration floor and underfill are physical geometry, not painted backdrop.

Next stage: environment catalog consolidation across all worlds first. Then implementation of complete collision hulls, real walk and flight controllers, interaction and checkpoints, contact/animation, material paint and atmosphere, in-engine lighting, and 5-minute device playtests. No level is represented as game-ready merely because its assets were exported.

