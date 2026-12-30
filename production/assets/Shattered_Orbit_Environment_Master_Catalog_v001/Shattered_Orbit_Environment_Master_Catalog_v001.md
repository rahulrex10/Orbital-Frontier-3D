# Shattered Orbit — Environment Master Catalog v001

**Verified milestone: environment production baseline, not a finished game.** This register indexes original reusable static environment/prop geometry for the 18 existing campaign IDs. Characters, people, villains, rigging, spaceship/car/bike objects, combat, mission code, animations, music and gameplay implementation are outside this batch.

**6 packs · 143 unique stable asset IDs · 52,203 modular-kit triangles · 15 scene samples · 18/18 mission IDs mapped to authored dedicated/shared environment samples.**

The sample count is not the mission count: M01/M05/M08/M10 share the Meridian station; M13/M16 share the crystal corridor; M12 has separate dry and wet samples. All 18 mission numbers now have an exported sample environment, not a full playable environment or a complete set of every story object.

[Private project Drive folder](https://drive.google.com/drive/folders/1HC2EojJhlirfsC9uoHACzzSUN4drPYKB) · [Master game bible (PDF)](https://drive.google.com/file/d/1bjrL_70IGd9EkKo27TYn7ahN4c4Iwc3j/view?usp=drivesdk)

## 1. Archive index — download the exact kits, not another model copy

| Pack | Original stable IDs | Exported kit triangles | Local archive → verified private Drive | Archive content verification |
|---|---:|---:|---|---|
| Sunstone canyon / M02 | 17 | 4,603 | [M02_Sunstone_Environment_Kit_v001.zip](https://drive.google.com/file/d/1KX35PtOhxxiI6wE0znU8iZh8g0ps6ztM/view?usp=drivesdk) | PASS: 12 exact critical files |
| Sunstone convoy, underbelly, dam and community | 33 | 11,720 | [Sunstone_Environment_Expansion_Kit_v001.zip](https://drive.google.com/file/d/1p3f4rfwQL8BS3qmDfyuHMMMkWnybHe_W/view?usp=drivesdk) | PASS: 36 exact critical files |
| Meridian / Nocturne | 22 | 8,456 | [Meridian_Nocturne_Environment_Kit_v001.zip](https://drive.google.com/file/d/1rX8Uc3DYdrHdgCKqyCCR99hcCcIyxbMv/view?usp=drivesdk) | PASS: 12 exact critical files |
| Lumen crystal moon / Prism Gate | 24 | 7,176 | [Lumen_Crystal_Environment_Kit_v001.zip](https://drive.google.com/file/d/1lC9al-QuUP8-Q-cJZHJjkXq3SQ3ZNAwp/view?usp=drivesdk) | PASS: 19 exact critical files |
| Orbital debris / relays / Wayfinder | 20 | 5,818 | [Orbital_Debris_Relay_Wayfinder_Environment_Kit_v001.zip](https://drive.google.com/file/d/1vwtPIDywk_NvLiSPA6HjiYbIiFc63GG6/view?usp=drivesdk) | PASS: 13 exact critical files |
| Choir / Vale Prime / Wayfinder | 27 | 14,430 | [Vale_Wayfinder_Environment_Kit_v001.zip](https://drive.google.com/file/d/1WxBHizDneDnvbn1a3S0JVi4I3Q2EM3bE/view?usp=drivesdk) | PASS: 23 exact critical files |

Each kit contains its editable Blender source, original Python generation scripts, source manifest, GLB models, separate collision GLBs, actual renders and QA reports. This catalog stores filenames, exact SHA-256 values, file sizes and archive links, rather than duplicating large GLBs again. Critical-source/archive hashes were verified against the actual local exported files; Drive links were looked up in the private project folder.

## 2. Exact environmental layout coverage and structural optimization

| Scene sample / mission IDs | Named GLB | Batched GLB | Collision GLB | Triangles | Renderable primitives raw → batch | Actual Blender render |
|---|---|---|---|---:|---:|---|
| M02_Sunstone / M02 | `m02_sunstone_scene.glb` | — | `m02_sunstone_collisions.glb` | 119,771 | 2,024 → **not batched** | `m02_matched_angle.png` |
| M03_CONVOY / M03 | `m03_convoy_named_scene.glb` | `m03_convoy_scene.glb` | `m03_convoy_collisions.glb` | 32,464 | 658 → 76 | `m03_convoy_preview.png` |
| M06_UNDERBELLY / M06 | `m06_underbelly_named_scene.glb` | `m06_underbelly_scene.glb` | `m06_underbelly_collisions.glb` | 27,108 | 531 → 96 | `m06_underbelly_preview.png` |
| M12_DAM_DRY / M12 | `m12_dam_dry_named_scene.glb` | `m12_dam_dry_scene.glb` | `m12_dam_dry_collisions.glb` | 23,328 | 625 → 139 | `m12_dam_dry_preview.png` |
| M12_DAM_WET / M12 | `m12_dam_wet_named_scene.glb` | `m12_dam_wet_scene.glb` | `m12_dam_wet_collisions.glb` | 22,020 | 648 → 153 | `m12_dam_wet_preview.png` |
| M15_RESTORED_COMMUNITY / M15 | `m15_restored_community_named_scene.glb` | `m15_restored_community_scene.glb` | `m15_restored_community_collisions.glb` | 38,980 | 867 → 179 | `m15_restored_community_preview.png` |
| Meridian_Combined / M01, M05, M08, M10 | `meridian_assembled_scene.glb` | `meridian_mobile_batched.glb` | `meridian_collision_proxies.glb` | 58,768 | 743 → 103 | `meridian_overview.png` |
| M09_Observatory / M09 | `m09_lumen_observatory_scene.glb` | `m09_lumen_observatory_batched.glb` | `m09_lumen_observatory_collisions.glb` | 12,736 | 443 → 56 | `m09_lumen_observatory_preview.png` |
| M04_PrismGate / M04 | `m04_prism_gate_scene.glb` | `m04_prism_gate_batched.glb` | `m04_prism_gate_collisions.glb` | 7,800 | 272 → 39 | `m04_prism_gate_preview.png` |
| M13_M16_OrbitalCrystals / M13, M16 | `m13_m16_orbital_crystals_scene.glb` | `m13_m16_orbital_crystals_batched.glb` | `m13_m16_orbital_crystals_collisions.glb` | 9,316 | 233 → 50 | `m13_m16_orbital_crystals_preview.png` |
| ShatteredRing_Sample / M11 | `orbital_sample_scene.glb` | `orbital_sample_batched.glb` | `orbital_collision_proxies.glb` | 23,370 | 774 → 72 | `orbital_matched_angle.png` |
| M07_HollowGate / M07 | `m07_hollow_gate_scene.glb` | `m07_hollow_gate_batched_scene.glb` | `m07_hollow_gate_collisions.glb` | 19,740 | 269 → 45 | `m07_hollow_gate_preview.png` |
| M14_ChoirBelow / M14 | `m14_choir_below_scene.glb` | `m14_choir_below_batched_scene.glb` | `m14_choir_below_collisions.glb` | 134,884 | 542 → 37 | `m14_choir_below_preview.png` |
| M17_ValePrime / M17 | `m17_vale_prime_scene.glb` | `m17_vale_prime_batched_scene.glb` | `m17_vale_prime_collisions.glb` | 24,374 | 341 → 48 | `m17_vale_prime_preview.png` |
| M18_Wayfinder / M18 | `m18_wayfinder_scene.glb` | `m18_wayfinder_batched_scene.glb` | `m18_wayfinder_collisions.glb` | 13,364 | 118 → 19 | `m18_wayfinder_preview.png` |

Raw named GLBs are for editing/placement inspection. Static materials and spatial chunks are batched where exported; named interactables may require separate handling at integration. Collision meshes must not be rendered as beauty geometry. Renderable primitive counts are static draw-submission proxies, not observed draw calls or actual Android FPS. **M02 still has 2,024 renderable mesh primitives and no batched scene.** It is an explicit priority before mobile integration. M14 has 134,884 scene triangles even after primitive consolidation, so visibility/LOD and frame-time work are still needed. The raw mesh totals count instances; modular kit triangles above count original definitions.

## 3. Coverage register for all 18 missions

Mission titles were read directly from current GitHub `game/src/story.js` (blob 705161e7e4d713a92e3986c2e50475b98cefbfde). The environment samples follow the approved redesigned game bible, not the older repetitive runtime phases.

| ID / current title | Environment sample | Static status | Missing or planned |
|---|---|---|---|
| M01 · The Last Order | Meridian_Combined | shared static sample | Docking alignment logic, exterior-to-interior route and animation remain planned. |
| M02 · The Paper Glider | M02_Sunstone | dedicated static sample | Connection to left glider terrace, completed glider interaction and in-game controller remain planned. |
| M03 · Sunstone Pass | M03_CONVOY | dedicated static sample | Convoy/ship encounter, dynamic route and rescue gameplay remain planned. |
| M04 · The New Map | M04_PrismGate | dedicated static sample | Gate mechanism interactions, guardian, playable movement/flight remain planned. |
| M05 · Broken Relay | Meridian_Combined | shared static sample | Dedicated archive/relay obstruction layout and full traversal/investigation route remain planned. |
| M06 · The Unmarked Dead | M06_UNDERBELLY | dedicated static sample | Full traversal and rescue interactions, NPCs and event handling remain planned. |
| M07 · The Hollow Gate | M07_HollowGate | dedicated static sample | Ring mechanics, resonance interactions, gameplay and runtime QA remain planned; dedicated chamber environment is exported. |
| M08 · The Price of Loyalty | Meridian_Combined | shared static sample | Full track route, banked curve testing, rider/bike and race input remain planned. |
| M09 · Beyond the Known Sky | M09_Observatory | dedicated static sample | Astronomer/cast, map interaction and full walking/flight remain planned. |
| M10 · A City on Loan | Meridian_Combined | shared static sample | Full city-to-canyon evacuation route, passengers, utility rover/vehicles and transitions remain planned. |
| M11 · Three Roads | ShatteredRing_Sample | dedicated static sample | Masswright, actual zero-G stepping/jump physics, combat and recovery remain planned. |
| M12 · The Open Horizon | M12_DAM_DRY, M12_DAM_WET | dedicated static sample | Dry/wet state changes, animated sluices and narrative/event integration remain planned. |
| M13 · Blank Spots on the Chart | M13_M16_OrbitalCrystals | shared static sample | Full dedicated racing layout, car/grav-car and dynamic flight/track transition remain planned. |
| M14 · The Choir Below | M14_ChoirBelow | dedicated static sample | Choir actors, fight, vault traversal and rescue interaction remain planned. |
| M15 · Three Roads, Rebuilt | M15_RESTORED_COMMUNITY | dedicated static sample | Community NPCs, repair/refit system and world-state gameplay remain planned. |
| M16 · The Last Blank Spot | M13_M16_OrbitalCrystals | shared static sample | Final mirror-labyrinth routes, rival AI, escort and combat remain planned. |
| M17 · When the Sky Falls In | M17_ValePrime | dedicated static sample | Destruction, collapse, rescue NPCs, Vayan encounter and flight escape remain planned. |
| M18 · The Last Road | M18_Wayfinder | dedicated static sample | Harmonic Sovereign, ring alignment, epilogue and gameplay remain planned. |

Static story-prop gap: the copper compass and a separately approved handheld broken-ring keepsake are not standalone modules in these six exports. Existing ring fragments, dam sectors and the paper glider are geometry, not substitutes for a reviewed symbolic prop or completed scripted payoff. Author those and any unlisted small prop separately before asset-lock approval. Two exported modules (OrbitalTrackStraight and ValePlatformHatch) were not observed in the named samples; their stable IDs remain in the library.

## 4. QA evidence — specific tests, not playability

- Sunstone M02: 13/13 visible surface samples; 12 authored contact pairs. [Separate actual Three.js import/isolated movement QA ZIP](https://drive.google.com/file/d/1P5yiR299NT7G2gFMkKm0ZMG-X8a1ISbs/view?usp=drivesdk): three GLBs parsed; 32 proxy transforms verified; seven standalone numerical movement tests passed. WebGL rendering/Android FPS unavailable.
- Sunstone expansion: 29/29 authored modules had at least one unobstructed surface contact, 237/261 individual points passed, and 24 adjacent-contact checks; dry/wet collision parity verified. This is not all points clear or a character capsule test. The 24 nonpassing sampled points are M03: 3; M06: 6; M12 dry: 3; M12 wet: 3; M15: 9. The source records cargo, tower, cliff, console, repair plate, garden plots and shrub obstructions; one M06 point hit cliff geometry 1.6418 m from the expected surface without an explicit obstruction label. The source certificate only requires at least one valid point per module. Do not assume blocked points are intentionally safe; collision footprints and character capsule clearance must be reviewed during integration. Exact point positions, hit object and height errors are preserved in JSON.
- Meridian: 300/300 floor and 204/204 overhead clearance samples passed.
- Lumen: 126/126 static walking samples; orbital corridor clearance passed (minimum actual visual clearance 5.7406 m vs target half-width 4.5 m).
- Shattered Ring: 378/378 authored visible/proxy ray contact points passed.
- Vale / Wayfinder / Hollow Gate: 525/525 visible/proxy raycast and headroom samples passed across four scenes; 13 GLBs structurally verified.

## 5. Identity, dependency and version rules

- All 143 stable IDs are unique. Every individual kit node was matched from the actual GLB by embedded stable ID or original exact node name. Use `id + glb pack + actual_kit_node`; the CSV includes both manifest node and exported node (notably Vale kit nodes append `_KIT`).
- Bare source name collision `P_RelayTerminal`: `ENV.SUNSTONE.INTERACT.RELAYTERMINAL@v001`, `ENV.SHATTERED_RING.RELAY.TERMINAL@v001`. Keep variants distinct; do not load global objects by bare node name.
- Bare source name collision `P_ResonanceConsole`: `ENV.SUNSTONE.INTERACT.RESONANCECONSOLE@v001`, `ENV.VALE_WAYFINDER.CHOIR.P_RESONANCECONSOLE@v001`. Keep variants distinct; do not load global objects by bare node name.
- Verified discrepancy `ENV.SHATTERED_RING.PROP.MIRROR_SHARD@v001`: source metadata lists 36 triangles; actual kit mesh has 18. Consolidated counts use actual exported triangles, preserving the source count in the record and leaving source files unchanged. The orbital total is 5,818 exported vs 5,836 declared.
- The Sunstone expansion reuses existing M02 base geometry with disjoint modular-kit node sets. Its named scenes embed reused instances for inspection; load one canonical reusable ID, not duplicate base definitions. Exact reused stable IDs are in the JSON dependency ledger.
- All indexed GLBs have no external buffer/image URI except embedded data. All kits provide original authored geometry. Existing project models and user concept artwork are source references, not counted as new 3D modules.
- Units: metres. Blender Z-up; glTF +Y-up; authoring (x,y,z) becomes runtime (x,z,-y). Preserve asset pivots and collision conventions. Manifest dimensions preserve source axis ordering.

## 6. Files inside this master index ZIP

- `Shattered_Orbit_Environment_Master_Catalog_v001.json` — lossless normalized index, source and observed triangle counts, asset identities, actual meshes, scenes, checksums, exact filenames, QA summaries, archive links and mission gaps.
- `Assets.csv` — 143 stable ID records including actual kit node names and authored/observed scene coverage; import into a spreadsheet/database.
- `Scenes.csv` — 15 scene rows with named/batched/proxy GLB filenames, triangle/primitive counts and render reference.
- `Mission_Coverage.csv` — all 18 missions, dedicated/shared environment sample and remaining design/implementation requirements.
- `generate_catalog.py` — reproducible master catalog generator for the six restored sibling source folders; this package intentionally links large source kits rather than re-archiving them.

## 7. Before integration

Preserve this asset baseline; review final renders and prop gaps. Fix any source metadata discrepancy via a new version instead of overwriting prior artifacts. Optimize M02 batching, evaluate all packs on target Android devices for frame-time/memory/visibility, then implement each actual phase scene and collision/mission adapter in the existing Three.js project. Verify touch controls, real character/vehicle physics, save/retry and distinct narrative objectives. No repository changes, paid services, APK or device benchmark were made by this catalog task.
