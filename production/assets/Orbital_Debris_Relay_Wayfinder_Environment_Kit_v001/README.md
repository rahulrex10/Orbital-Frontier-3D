# Shattered Orbit — Orbital Debris, Relay, Track & Wayfinder Environment Kit v001

**Original environment foundation — ENV.SHATTERED_RING@v001**, for M03/M11/M13/M16/M18 visual prototyping. This is actual generated three-dimensional polygon geometry authored in free Blender, not a backdrop image, a character, a game integration, or a tested Android APK. No third-party meshes, textures or paid tools are used. Source visual references: M11_0, M11_MASSWRIGHT_0, M13_0, M16_0, M18_0, S01_5, S01_6, S01_9 from Rahul's approved artwork archive.

## Deliverables
- `orbital_modular_kit.glb`: 20 named reusable, individually addressable modular models with shared colour and material conventions. Stored on a kit grid; reset object transforms and place by documented origin when instancing.
- `orbital_sample_scene.glb`: editable-node instance arrangement showcasing three service bridges, four broad asteroid ledges, relay pylons, ancient ring debris, a remote curved track and an open Wayfinder Gate.
- `orbital_sample_batched.glb`: optional static-zone material batch for renderer testing. Four world-coordinate meshes preserve the same scene triangles, but no original per-object identities or animation transforms. Use individual assets for interactables, destruction or moving geometry; don't load both visual scenes together.
- `orbital_collision_proxies.glb`: separate simplified named proxy meshes for the main continuous landing/bridge route, separate rail barriers and gate feet. In the engine, import as collision-only (do not render the red proxy material). Walkable flags are stored in glTF extras.
- `orbital_environment.blend`: editable source scene, separate modular kit, visual instance arrangement, collision and batched collections; render-only planet/starfield/lighting excluded from runtime GLB.
- `generate_orbital.py`: deterministic generation, GLB export, route-sampling checks and actual scene render; run `blender -b -t 2 --python-exit-code 1 -P generate_orbital.py` in Blender 4.3.2 or equivalent compatible Python environment.
- `orbital_asset_turnarounds.png`: labelled orthographic three-quarter projections of all 20 actual exported GLB assets (single viewpoint contact sheet). Source `render_asset_sheet.py`.
- `orbital_matched_angle.png`: rendered preview of actual Blender geometry from oblique viewpoint; no generated image substitution. No in-game benchmark.
- `orbital_asset_manifest.json`: names, dimensions, categories, collision role, references, route and file mapping.
- `environment_library/catalog.json`: shared catalog-style stable namespace IDs matching earlier ENV.SUNSTONE convention (this independent pack is intended for later catalog merge).
- `orbital_contact_validation.json` and `orbital_validation.json`: geometric collision and GLB container/index validation. `validate_orbital.py` reproduces GLB checks.

## Units and coordinate conventions
All authored units are metres. Blender Z-up, glTF +Y up: Blender (x,y,z) converts to glTF (x,z,-y). No unexplained scale factor. Orbital ledge origins sit on exact planar walkable tops; bridge local X is the span, local Z=0 is its deck; RingFragment pivot is its missing ring's centre; curve track origin is mean ring centre, 12 m radius, 45° arc; Wayfinder Gate origin is local base centre. Modular asset collision hints are catalog fields; collisions explicitly modeled for the sample's main traverse only.

Measured structural counts: 20 named kit assets, 5,818 kit triangles; 128 instance nodes, 23,370 scene triangles, 774 renderable primitives, 21 materials; optional static batch: 4 meshes, same 23,370 triangles, 72 primitives (90.7% lower count); 21 collision proxies, 588 triangles.

Four main ledge centres (Blender meters) are (0,-14,0), (1,-2,0), (-1.7,10.2,0), (0.2,22.5,0). The portal threshold is centred slightly forward of the final ledge at (0.2,25.0,0.012). Bridge decks are lifted 0.018 m above the main ledges to reduce coplanar overlap. Asset rendering does not imply the game can traverse in zero-G; implementation and player/capsule QA are future work. Remote track sections and detached scenery are not part of this continuous walkway. Retain the gate opening for a later controlled portal or resonance mechanic; no portal shader or combat system included.

## Quality controls
Raycast against the real visual and collision surfaces across the continuous route at three lateral offsets (0, ±0.55 m) at ~0.33m increments; all 378 sample points passed within the 0.045m vertical tolerance. This validates sampled geometry contacts only, not game runtime constraints. GLB v2 headers, byte lengths, primitive mode, index ranges, catalog nodes, glTF scene/kit/proxy sizes, and identical triangle counts between instance/batch scenes checked. Primitive estimates don't equal measured FPS; device profiling and deep art/performance refinements are reserved for after complete asset foundations.

## Integration next steps (not applied)
When the production library is complete, import a chosen visual scene through Three.js GLTFLoader and preserve actual meter/Y-up coordinates. Keep separate collision geometry hidden and map walkable extras to movement fixtures, then test camera clearance, route-to-gate traversal, checkpoint recovery, and Android performance. Add authored collision for the remote track, floating rubble/relay interactions and bespoke mission configurations only when game implementation begins. Dynamic orbital track racing and moving platforms need their own controllers/validation; the GLBs are visual and modular geometry, not an engine game.

**No game repository writes, character model changes, runtime deployment or APK generated.**
