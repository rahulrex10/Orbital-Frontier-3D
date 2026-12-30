# Shattered Orbit M11 orbital environment refinement v003
Recovered from exact saved v001 archive (SHA256 2854ee5ab6c2e7141c507e1af6c680af5950e185916f118f1b042e6bffb25104) and v002 adapter archive (SHA256 e0e7a2784cada5d62ba0998aabb0c3132a5dfe3a395b4aa705e2f27c7fd8d143) after cloud disconnect. No lost local files assumed. Reference: approved M11_MASSWRIGHT_0 artwork from v3 archive.

Visual-only original hand-modeling: four asymmetrically extended angular stone undersides, deliberate planar contour bands and matte strata, selective existing rubble hierarchy. No raised new collision obstacles. Before and after actual Blender images use same camera and lights; actor meshes deliberately not rendered in environment comparison. Editable revised and baseline Blender files included; source deterministic script uses included baseline. Authoring scene also retains original hidden collections, only M11 visible subset batched for runtime. No game source or production assets overwritten.

V002 static 89 primitives / 9514 triangles -> v003 85 / 9594 (80 extra flat contour triangles, +0.84%); full renderable scene 184 primitives including unmodified actor/stones. Collision proxy, two actor model/animation GLBs, orbit stones and original route manifest hash identical. 1156 before/after actual dense unsupported-route-check rays landed exactly same elevation (max height difference 0m). Revised unbatched and batched ordered geometry: 28,782 vertices compared, max positional discrepancy 1.91 micrometers; 18 revised material values unchanged by batching. 20 physical landing validation rays, 395 airborne samples and exact 30/60FPS deterministic traversal, actual actor animation triggers, positive completion and fail-safe rollback tests passed. No Android/browser measured FPS; exact source gate remains opt-in, integration not claimed.

Run:
  blender -b -t 4 -P refine.py
  node build-batch.mjs
  node batch-geometry.test.mjs
  node route-parity.test.mjs
  node masswright-engine-adapter.test.mjs
  node masswright-fallback.test.mjs

Adapter differs from v002 only by revised environment asset hash. If regenerating GLB, verify SHA and update hash manifest only after validating geometry. Original v002 GLB retained in assets/orbital_m11_mobile_baseline.glb. This is a restrained pass, not final concept fidelity, cinematic FX or device-tested build.
