# Shattered Orbit — Meridian / Nocturne Environment Kit v001

**Original procedural Blender geometry, not a playable mission.** Built from the approved M01 docking, M05 archive, M08 orbital skyway, M10 rescue and Meridian floating-city concept references (see reference.jpg). This is the first coherent base environment kit, not final cinematic surface detail or textures.

## Contents and loading

- `generate_meridian.py` — deterministic source, Blender 4.x, meters, authoring +Z up, glTF +Y up.
- `meridian_environment.blend` — original editable scene. Kit, source scene, collision proxies, batched variant and preview-only lighting/planet/cameras are in separate collections.
- `meridian_modular_kit.glb` — 22 named reusable mesh nodes. Reset each grid transform when cloning. Geometry origins at base center except curved track midpoint, underspire top and overhead truss (high Z). All assets are original, not third-party.
- `meridian_assembled_scene.glb` — source 201-node scene, reusable identity and individual asset properties preserved.
- `meridian_mobile_batched.glb` — equivalent static geometry grouped by region and material; eight interactive latches/consoles/beacons remain separate nodes. Use this for runtime rendering instead of duplicating the source assembly. Keep the reusable kit and editable scene for authoring.
- `meridian_collision_proxies.glb` — separate invisible proxies. Use node extras role (walkable, barrier, static); do not render in gameplay. No physics engine or rigidbody setup included.
- `meridian_catalog.json`, `meridian_asset_manifest.json` — exact IDs, mesh names, physical sizes, material slots, triangle counts, missions, proxy names, source and coordinate contract. Merge catalog by stable ID into the shared environment library without overwriting Sunstone.
- `meridian_overview.png`, `meridian_skyway_preview.png` — real Blender rendered views (preview-only planets/light are not game geometry).
- `meridian_asset_turnarounds.png` — actual GLB front/side/top projections in equal per-row scale.
- `meridian_contact_validation.json`, `meridian_validation.json`, `validate_meridian.py` — measured base geometry QA, separate from game playtesting.

## Physical scene conventions

Two-lane straight skyway uses 8 m modules, 7.2 m width, top height z=.36 m. 15° sectors of radius 24 m compose a 90° curve. Source scene begins at x=0, y=-16, then advances to y=40, curves eastern to x=24,y=64 and continues x=48. A left service bridge at y=0 joins archive catwalk (x=-8.7) and market pad. The M10 rescue deck joins the road at x=3.6. M01 docking ring is a separate exterior approach (center x=-22,y=-3,z=6.5), 9.4 m interior opening; it is not a walkable tunnel, and docking flight trigger, actual ship alignment/collision must be authored later. Array placements are Blender XYZ; glTF converts axes (+Y up) automatically.

## Verified base geometry

- 22 modular assets; 8,456 triangles.
- Source assembled scene: 201 mesh nodes, 22 unique mesh definitions, 17 materials, 58,768 triangles, 743 renderable primitive instances.
- Batched mobile scene: 76 mesh nodes (68 static material/region batches and eight independently retained interactive nodes), 17 materials, exactly 58,768 triangles and 103 renderable primitive instances. 86.14% reduction in primitive instance count compared to source. This is a structural GPU draw-call proxy, not measured FPS.
- Collision export: 105 nodes/1,620 triangles.
- 300/300 sampled floor rays match the visible deck within 5.5 cm and proxy top height within 1 cm; 204/204 sampled main route overhead rays clear. Two decorative raised strips were flattened after QA exposed inconsistencies. No character controller, capsule sweep, actual docking, race, rescue, Android frame time or five-minute gameplay test is claimed.
- Independent GLB structure, accessors, triangle indices, manifest names, triangles-by-material parity validated.

## Reproduce / next steps

From this folder: `blender -b -t 3 --python-exit-code 1 -P generate_meridian.py`, then `python validate_meridian.py` (NumPy + Pillow). The source does not install tools, access networks, use paid models, or modify the existing game repository. For runtime, load GLBs locally via the game's existing GLTFLoader; retain the current controller and test capsules, falls/restarts, branching and docking independently. Add LODs/textures, bespoke architectural trims, atmospheric materials, console interactivity, procedural destruction and lighting optimization only after the base library is complete. Avoid combining collision into the mobile render mesh or baking active components into static batches. Render-only stars/planet/moon require separately implemented runtime equivalents.
