# Shattered Orbit M13 — luminous orbital race color revision v002
Independent material-only revision of M13 proposed grav-car approach. Approved own M13_0 and TRACK_0 reference included. Deliberate cool matte graphite/slate deck, existing warm amber edge guidance and ivory straight lane markers; original ceramic/bronze car with restrained jade lamps. No copied design, fake bloom, textures, new triangles, materials, nodes, pivots or geometry. Targeted color hierarchy improvement, not final environment or full race replacement. M08 remains unchanged.

Exact archived source Blender car and Meridian kit included with revised real GLB and baseline GLBs; editable preview scene has imported road path and car. recolor.py patches only material metadata, preserving every nonmaterial JSON field and exact binary GLB chunks including all meshes, indices, data, pivots, and transforms. Existing slots, not additional draw batches/shader textures. Original collision GLB/hash unchanged. This separate recolored kit must only be used for M13; do not replace shared game kit. Source hashes:
- M13 adapter a44e637bd54f61d16e3562151c32e7c7d39cbae37171a9b4bcdad9d01f122d88
- Vehicle e067db552e88f481d5b4c52276b2a18d0168507e168e06be22e62a25be06b10f
- Meridian b20f3f06703a6b6b30e19638fea4eecc4772b6593f347c1375f564eda4f1b669

Actual before/after same camera/light; no post glow. Appearance modestly clearer, not concept-art fidelity. Render shows seams/edge gaps; no geometry fix claimed. Existing adapter tests pass: 1023/1023 center/lane contacts, exact 30/60 state completion, four real wheel contact, drift/offlane, neutral/recovery, opt-in fallback. Additional densified seam test compared 15,750 original/recolored samples, 100% identical results, max supported height difference 0m; **191 exact module join ray misses in both original and variant, zero misses at +/- 1cm or wider**. Pre-existing shared-boundary ray degeneracy must be addressed by engine verified seam handling; no road geometry changed. Score local only, no legacy reward/progression. Actual host integration and Android/browser profiling pending.

Run:
- python recolor.py
- node adapter.test.mjs
- node seam-parity.mjs
- blender -b -t 4 -P render_m13.py

If regenerating, verify hash before integrating. asset-hashes.mjs locks exact variant files. Do not use variant with old hashes. Preserve original source race and gate ?gravCarRoute=1, mission 12 zero-based phase 0 crossing/race.
