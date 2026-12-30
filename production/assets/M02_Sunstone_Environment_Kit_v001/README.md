# M02 Sunstone canyon — environment asset prototype v001

Original assets made locally with Blender 4.3.2. No image-to-mesh service, third-party models, external textures, paid credits, or repo changes. This is an **environment production blockout with actual reusable 3D geometry**, not a playable game, final artwork parity, or Android benchmark.

## Files

| File | Use |
|---|---|
| `m02_sunstone_modular_kit.glb` | 17 named reusable low-poly meshes, 4,603 triangles in total. Local origins at base centers, kit nodes placed in a preview grid. |
| `m02_sunstone_scene.glb` | Authored canyon composition with walkway, stairs, river, layered mesas, arches, doors, railing and foliage. 378 scene mesh nodes, 158 shared mesh definitions, 119,771 triangles. |
| `m02_sunstone_collisions.glb` | 32 separately exported collision/debug proxies, 896 triangles, including 17 walkable volumes. Exclude from beauty rendering. |
| `m02_sunstone.blend` | Editable local source scene with separate Kit, BeautyScene, CollisionProxies, render-only ScaleGuides and Lighting collections. |
| `generate_sunstone.py` | Deterministic geometry/export/render generator. |
| `m02_asset_manifest.json` | Names, scale, dimensions, per-asset triangle counts, collision types/boxes, suggested spawn/targets and limitations. |
| `m02_matched_angle.png` | Render from the right-side canyon shelf, using real geometry and original environment materials; render-only scale figures are not exported. |
| `m02_asset_turnarounds.png` | Actual front/side/top mesh projections for all 17 named assets, not AI imagery. |
| `validate_m02.py` / `m02_validation.json` | Reproducible GLB v2 integrity/index, triangle parity, asset inventory and continuous authored shelf/step-contact tests. |
| `m02_contact_validation.json` | Blender geometry ray checks of the thirteen main walkway/stair centers, including downward contact and overhead obstruction. |
| `environment_library/` | Stable category/ID scheme for future environment kits and Sunstone assets catalog. |

## Load and reuse

- All dimensions are meters. Blender authoring is Z-up; glTF export is Y-up. Conversion is `(x,y,z) Blender → (x,z,-y) glTF`.
- Load the GLB with the existing project's Three.js GLTFLoader. For the modular kit, traverse named nodes by `userData.asset_id` or name; clone the mesh; reset location, rotation and scale relative to the target asset origin; then place in the scene. Use the combined scene as the authored blockout, not as an image background.
- Importing whole scene uses the authored node transforms and material data. Keep existing game loader and 3-step cel treatment; it may change the look versus this Cycles render. No texture dependency.
- Build collision from named proxy node transforms or its manifest's `gltf_center`, `gltf_size_xyz`, `rotation_about_y`. The `reset_volume` is **not** a walkable floor. Treat `barrier` separately. Do not render proxy geometry during gameplay.
- Test start position `[9.65,4.12,13.9]`; upper walkway target `[9.9,6.11,-9.5]`; glider interaction target `[-5.25,5.16,-0.5]` in glTF coordinates. The right shelf and stairs have continuous authored contact; a finished gameplay route to the left terrace needs a later jump/bridge traversal adapter. Other scenery is not assumed walkable.
- Regenerate: `blender -b -t 6 --python-exit-code 1 -P generate_sunstone.py` (requires Blender 4.3.2). The generator uses original Python mesh primitives and material palettes. This Blender build lacks OpenImageDenoise, so the beauty render uses CPU Cycles without denoising.
- QA: `python validate_m02.py` needs NumPy and Pillow. For ray/contact checks: `blender -b m02_sunstone.blend -t 2 --python-exit-code 1 -P validate_blender_contacts.py`.

## Production pipeline status

1. Reference and mesh turnarounds: approved M02 art studied; all 17 actual three-view turnarounds generated.
2. Base mesh: deterministic local procedural models; image-to-mesh optional, not used/needed for this stage.
3. Refinement: shared flat-facet sandstone with warm, muted matte material values; bank/canal and rail silhouette; final painted texture atlas/LOD pass pending.
4. Rig/motion capture: not applicable to static environment; use existing Vanguard for playable character and handle separately.
5. Contact: static geometry and 12 continuous walkway transitions plus 13 main walking/surface ray checks validated. Full capsule, body contact and locomotion testing still pending in actual engine.
6. Anticipation, hit-stop, impact and shockwave: not relevant to quiet M02; do not introduce combat filler. Future feedback for footstep, landing, glider pickup and return should be subtle and readable.
7. Environment physics: collision proxy geometry, regular step heights and reset volume supplied. Full gravity leap, fall recovery, mobile controls and animation are not yet implemented.
8. Lighting/color: warm cliff palette, muted turquoise canal and cool atmospheric distance approved reference-inspired layout. Real render is a blockout, not final concept-image visual parity.
9. Fun feedback and five-minute run: must happen after integration. Verify actual playable route, camera clearance, checkpoint restoration and touch handling before declaring M02 finished.

The next environment-first stage should expand this single reusable environment library: terrain and modular world structures first, objects and orbital geometry next, then characters and vehicles as separate production stages. Do not duplicate materials or scale conventions for each mission.

