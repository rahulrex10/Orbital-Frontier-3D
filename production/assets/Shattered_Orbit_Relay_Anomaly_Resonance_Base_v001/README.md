# Localized Relay Anomaly / Resonance Apparatus • v001

Original stylized, lightweight **asset foundation**, not a playable event. User-supplied artwork 171734.png (damaged relay / dark vortex) and 171731.png (radiant crystal / rotating rings) inspired this separate geometry design. No exact comic panel, spacecraft, or scene recreation; no image used as a texture or backdrop.

## Mission mapping
- **M05 Broken Relay**: one localized fictional singularity appearance outside the relay debris zone. Scene core/rim/disc and drifting existing wreckage are independently editable. Keep navigation outside a separately proposed exclusion volume; never represent crossing a true event horizon and escaping. This is a visual-fiction concept and no actual gravitational dynamics are implemented.
- **M17**: an optional short visual echo during the existing incursion concept, not a duplicated generic hazard in every mission.
- **M07 The Hollow Gate**: separate resonance crystal apparatus; three independently rotated existing Lumen ring meshes and two reused spires with one new faceted teal core, not a black hole.

## Files and units
Blender metres, Z up; glTF metres, +Y up. The assembly pivot is the local center. No actual scale of an astronomical black hole is implied.

| File | Content |
|---|---|
| relay_anomaly_base.blend | editable original geometry with separate collections for M05/M17, M07, markers/proxy and preview |
| relay_anomaly_visual.glb | actual dark core, thin spiral ribbons, tilted artistic rim, dust stream, debris assembly: 11,954 triangles, 151 primitives, 2 independent animation clips |
| resonance_crystal_assembly.glb | reuse of 3 existing prism-gate ring mesh instances and 2 crystal-spire instances with a new luminous core: 4,592 triangles, 29 primitives, 4 independently animated visual clips |
| anomaly_safe_boundary_markers.glb | optional dashed R16 & R21 metre rings; visual guide geometry, no collision |
| anomaly_forbidden_volume_proxy.glb | 32m diameter spherical coarse exclusion proxy; render hidden in source; suggested integration-only guard volume |
| anomaly_manifest.json | exact catalog source IDs, mission IDs, scene assets and animation controls |
| threejs_validation.json | actual Three.js r180 GLTFLoader test of all four exports; finite positions, source reuse, independently rotating transforms, exact diameter of proxy |
| relay_anomaly_preview.png, resonance_crystal_preview.png | actual geometry render previews |
| build_relay_anomaly.py, rerender_resonance.py, validate_relay.mjs | deterministic source and smoke verification |

Particle ribbons are simple 3D mesh strips, not a volumetric fluid effect and not physical light-bending. Dark core is opaque geometry. Rim is a separate artistic arc. Colors and emission are deliberately muted to avoid synthetic gradients. Art gradients and physical lensing are neither required nor claimed. Animations are 4.033-second demonstration loops in GLTF, not orbital mechanics; slow via clip time scale (e.g., 0.08 as a suggested art-only starting point), pause and fade during authored mission beats. No shader dependency is mandatory; built-in material properties export into GLB. No collision enabling, route controller, failure recovery, force laws, live game integration, device FPS, or gameplay testing. The 151 visual primitives are a known future batching/performance-review item.

## Existing assets reused (do not copy as new catalog entries)
Previously archived orbital modular kit, exact node IDs and source paths in manifest: RingFragment A/B, HullDebris, FloatingRock A/B, RingTruss. Previously archived Lumen kit: PrismGateRing and CrystalSpire. Their actual mesh data is present in the assembled GLB and Blend; original meshes unchanged apart from local pivot recentering and instance transforms. Clone/source dependency IDs preserved in GLB extras. The ready-to-load exports and editable Blend are self-contained.

To reproduce generator from this folder, place the previously delivered original catalogs at `../orbital_prototype/orbital_modular_kit.glb` and `../lumen_prototype/lumen_modular_kit.glb`. Those catalogs are not duplicated in this ZIP; they're already in the user's private Drive:
- [Original orbital environment](https://drive.google.com/file/d/1vwtPIDywk_NvLiSPA6HjiYbIiFc63GG6/view?usp=drivesdk)
- [Original Lumen environment](https://drive.google.com/file/d/1lC9al-QuUP8-Q-cJZHJjkXq3SQ3ZNAwp/view?usp=drivesdk)

```
blender -b -t 2 --python build_relay_anomaly.py
THREE_PACKAGE=/absolute/path/to/three@0.180.0/package node validate_relay.mjs
```
All tools used are free; no paid credits or repository writes.
