# Reusable environment asset library — naming convention

Use this contract for all future environment packs. Sunstone v001 is the only completed kit in this delivery; other names below are planned namespaces, not generated content.

## Canonical paths

```
environment_library/
  catalog.json
  sunstone/v001/    [terrain, architecture, water, foliage, props; delivered GLB references]
  meridian/v001/    [planned: orbital urban terraces, wet market, archives, dock collar, station rails]
  lumen_crystal/v001/ [planned: living crystal moon, faceted cliffs, terraces, observatory aperture]
  shattered_ring/v001/ [planned: debris forms, asteroid ledges, relay anchors, rings, bounded field FX]
  vale_wayfinder/v001/ [planned: Vale Prime blackstone kit, core chamber, collapse shaft, Wayfinder gates/rings]
  shared/v001/      [planned: shared materials, lights, trim, collision, props]
```

## Asset ID

`ENV.<WORLD>.<CATEGORY>.<NAME>@v001` — world uppercase, category one of TERRAIN / ARCH / WATER / FOLIAGE / PROP / ORBIT / INTERACT; name stable uppercase snake case. Persist the ID across missions (do not embed mission number in reusable mesh name). GLB node/asset_id may use current source-convention `P_*`; catalog maps node name to canonical ID.

Each asset entry records: stable asset ID, version, exported node name, source file, units, dimensions, coordinate convention, triangle count, material keys, collision class, origin/pivot, source reference scope, QA status, and future usage. Distinguish unique mesh definitions from repeated scene instance count. Every new pack includes named render kit and optional collision GLB, manifest, original generator and three-view mesh contact sheet.

All packs share 1 meter per Blender unit, Blender Z-up → glTF Y-up, no paid tool dependencies, matte reusable materials and collision volumes outside beauty rendering. Separate static meshes from interactable props and animated articulated objects. Store scene placement transforms in a per-mission layout; individual asset origins remain local base centers. Keep license/provenance and LOD/performance evidence.

This M02 ZIP includes all files needed for Sunstone v001; to keep delivery lean the GLBs stay at package root. `catalog.json` maps them into this library without duplicate copies.

