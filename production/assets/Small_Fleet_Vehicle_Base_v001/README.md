# Shattered Orbit — Small fleet vehicle base v001

Original low-poly stylized fictional game-art geometry, developed from the approved 171741 fleet, 171742 Kestrel and S03_0 visual references and the existing foundry source conventions. No reference-image reprojection as geometry, no external paid models. The existing repository's tools/foundry.py and docs/manifest.json at commit cb443892f4c947bdf0bbefca613dbf1e9610ee4e were inspected read-only and the source +X nose retained. They define the Kestrel, Firewing, Nightjar and Wisp; this package is a proposed art-base redesign, not a replacement of those source files.

- Kestrel: clean ivory swept triangle, muted red painted stripe, dark cockpit and single warm visual-emission cap.
- Firewing: burnt red angular stepped swept silhouette, separate canards, twin rear silhouette caps and dorsal fins.
- Nightjar: muted slate broad cropped-kite silhouette, jade edges, dark cockpit and twin dorsal shapes.
- Wisp: compact original fictional sensor drone with amber face disk and small silhouette wings.

| Model | Render triangles | Material primitives / unique materials | Collision triangles | Blender dimensions in metres (X/Y/Z) |
|---|---:|---:|---:|---|
| Kestrel | 868 | 9 / 9 | 108 | 6.001 × 6.520 × 1.282 |
| Firewing | 1,238 | 8 / 8 | 132 | 5.777 × 6.520 × 1.544 |
| Nightjar | 1,246 | 9 / 9 | 132 | 6.007 × 6.520 × 1.392 |
| Wisp | 560 | 7 / 7 | 68 | 1.308 × 1.000 × 0.745 |

## Files
- Four individual visual GLBs and four collision GLBs.
- Editable Blender source, named mesh groups and root pivots, separate visual cockpit/canopy where relevant; uniquely prefixed cockpit/lens, engine-visual-effect and nav markers.
- Twelve real actual Blender renders and a combined preview. Decals are geometry clipped/projection-mapped to real mesh exterior surfaces, not floating picture planes.
- Vehicle manifest, binary accessors/joints-free GLB report, fresh loader smoke-test report, original generator/validators, source-art references, and SHA checksums.

## Coordinate and integration notes
Blender +X nose, +Z up, metres; glTF +X nose, +Y up. Root at model center, not a measured center of gravity. Named anchor coordinates are purely visual-effect attachment placeholders; no actual propulsion, avionics, weapon, targeting or payload function. Collision meshes are simplified approximate geometry only, not validated gameplay colliders. No flight behavior, safety, Android performance or game integration claim.

The meshes use a controlled matte palette, faceted surfaces, clean relative silhouettes; this is the **base asset stage**, with no final surface-detail hand paint, UV texture atlas, dynamic effects, runtime LOD/instancing or cinematic final polish. Game-side collision, environment clearance, motion, art fidelity and Android playtest remain future steps. No repository edits or pushes, no paid tools.

Reproduce: blender -b -t 3 --python-exit-code 1 -P generate_small_fleet.py; python validate_vehicle_exports.py; blender -b -t 2 --python-exit-code 1 -P smoke_import_vehicle.py; python package_fleet.py.
