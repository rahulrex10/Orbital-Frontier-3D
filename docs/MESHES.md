# Orbital Frontier • Blender asset library

The 33 original library models are made from mesh geometry and material parameters using Blender 4.3.2 and Python. The original fleet and cast use material parameters. [Vanguard](VANGUARD.md) adds a skinned pilot with embedded baked maps. The flight-line preview is a Cycles render of the exported GLBs. Asset dimensions and triangle counts are in `manifest.json`. Scale in the studio preview is normalized per object.

| Source | Objects | In-game role |
| --- | --- | --- |
| Foundry | Kestrel, Firewing, Nightjar | Player interceptor, hostile interceptors, patrol flybys, landed launch-pad landmark (`props.js`) |
| Foundry | Dreadnought, Bulwark, Freighter, Shuttle, Wisp | Capital ship, defense craft, transport, courier and drone |
| Foundry | Heart, MeridianRing, EquatorRing, PolarRing | Animated crystal mechanism at the north gate |
| Foundry | Railguns, Plating, TwinBoost, MissileRack, FinKit, FluxCell | Rotating equipment previews in the hangar |
| Frontier pack | Finch, Meridian, Pathfinder, Skiff, Atlas, Patrol | Parked ships (seeded rotation across missions), ambient flyby (Patrol) |
| Frontier pack | Moon, Guardian, Sunstone, Nocturne, Lumen | Moon, north gate landmark, district skyline silhouettes |
| Vanguard | Verrin | Playable pilot |
| Wayfinder | Earlier Verrin, Jora, Cael, Lira, Astronomer, Taro | Studio reference and cinematic cast |
| Wayfinder | Thorn, Lockbox | Proximity mine and stacked breakable cargo |
| Wayfinder | Citadel | Suspended cathedral and arcades |
| FrontierV2 | VXShip, RiftShip, OrbitalGate, BlossomTree, LanternPylon, SkyTower | Flybys and district scenery |

## Import

1. Import an individual GLB as glTF 2.0. A unit is one metre. Blender Z-up exports to glTF Y-up. The individual files have their root translation reset. In the combined packs, reset the root translation after cloning to remove the studio layout offset.
2. Fighters point along local +X. For a chase camera facing -Z, rotate the ship +90° about Y. Mount the Kestrel exhaust at local (-2.78, 0, 0). Align all four orrery parts at a common centre and rotate the rings separately.
3. For the playable Verrin, use the [Vanguard rig](VANGUARD.md). The older Wayfinder Root remains available for the original studio renders. Supporting actors use separate head and arm pivots.
4. Preserve emissive, metallic, roughness and clearcoat settings. Use an environment light for the reflective surfaces. The playable corridor uses simplified hit spheres and distance tests. City dressing, the escort and distant flybys are decorative.

## Rebuild

Run from the project root. The generators replace the corresponding Blender and GLB files, so keep custom edits in a separate file.

```sh
blender -b --python-exit-code 1 -P tools/models_v2.py
blender -b --python-exit-code 1 -P tools/foundry.py
blender -b --python-exit-code 1 -P tools/wayfinder.py
blender -b --python-exit-code 1 -P tools/export_parts.py
blender -b --python-exit-code 1 -P tools/studio.py
SAMPLES=64 SIZE=100 blender -b --python-exit-code 1 -P tools/pilot_render.py
python3 tools/check_meshes.py
```

The individual exports and manifest go to `build/parts`. The runtime uses the combined packs in `web`. Each one is self-contained. The original Frontier pack provides the moon and Guardian gate. Keep `web/frontier-opt.glb` available when building the game.

## Provenance

The new models adapt the supplied fighter, equipment, cast, celestial mechanism and floating architecture reference sheets. FrontierV2 builds on the Arena branch's existing Blender generator. The source sheets are not redistributed here. No additional rights to third-party references are granted.
