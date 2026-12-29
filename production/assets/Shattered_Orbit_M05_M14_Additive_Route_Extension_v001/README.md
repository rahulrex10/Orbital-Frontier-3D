# Shattered Orbit / M05 and M14 additive route extension v001

**Geometry-only patch.** Original source environment kits unchanged, no game repo edits. Editable Blender source and deterministic generator. Original GLB inputs copied into qa_inputs strictly for reproducing tests/context; do not add copies again to the game.

## M05 — Broken Relay
The actual supplied east catwalk bronze trim is x=-7.44, width .11m, four 4m sections, Blender Y −10..+6, top .46m and underside .36m. Additive m05_archive_trim_additive_colliders.glb contains four exact low step colliders with .015m bevel matching source geometry; original visible trim is preserved and not duplicated. Combined route now passes actual source visual/proxy checks. Remove synthetic visual foot offset when integrating a real step-aware physical controller to avoid double elevation. Actual source context render exposes an existing source bridge/catwalk coplanar visual overlap (black patch in original Blender render); it is not a hole in tested walkable collision route. This patch does not alter source visual overlap and it needs separate final polish.

## M14 — Choir Below
The original upper path at 2m remains fully unchanged and primary safe alternative. Additive optional lower route connects original unrailed upper module seam to 24 human-scale real stair treads, lower deck at −2m with worker assistance platform, low vault spur with same-height approach/land anchors, reversible stair route, and optional vertical ladder return. Actual upper seam visible 0.085m trims now have matching additive small step colliders at both entry/return. Narrow actual plate/proxy closes final stair landing seam. Stair rise 0.1667m, tread run 0.2792m, width 1.45m. Rails and supported floor proxies separate. 11 named anchors are in the visual GLB and manifest, including ladder top which is a **climb end anchor only**, not a standalone walkable floor until exit movement onto supported platform. Vault obstacle .588m tall. Do not treat ladder/vault as playable ability until actual continuous collision/controller/contact/IK validation and character animation. Original upper route remains available if lower route not enabled.

## Files
- m05_archive_trim_additive_colliders.glb (4 patch nodes, no visual duplication)
- m14_choir_lower_route_additive_visual.glb (7,064 triangles; 5 visual primitives, 11 anchors) and m14_choir_lower_route_additive_colliders.glb (1,876 triangles and 119 collision primitive instances).
- pursuit_choir_route_extension.blend, generate_route_extension.py, inspectable route_extension_manifest.json (Blender +Z up glTF +Y up, meters; position conversion x,z,-y).
- Actual Blender isolated/context renders. Original source files in qa_inputs are ONLY for contextual rendering and tests. Source kit files not modified.
- validate_extension.mjs uses actual Three.js GLTFLoader and raycasts against original + additive models, with minimal bundled Three.js r180 MIT library.

## QA
PASS with zero failures: M05 240 direct trim rays (max difference ~1.12e−8m), 205 combined route samples (max 0.024m). M14 72 stair ray samples, 756 route and vertical clearance samples including unchanged upper centerline, 6 raised upper seam samples, 2 vault floor endpoint rays, 72 source-only climb clearance samples, 11 actual named anchor transforms checked. Real lower stair/worker floor topology verified at samples; no claim of full capsule occupancy, continuous obstacle avoidance, actual climb/vault controller, Android performance, device FPS or integrated gameplay. M05 original visual overlap unchanged as noted. Node 20+: node validate_extension.mjs. Blender regenerate: blender -b -t 4 --python-exit-code 1 -P generate_route_extension.py. Build combined plate using Python Pillow script.
