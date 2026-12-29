# Environmental encounter mechanisms — original proposed geometry and motion supplement v001

Three non-character scene modules based on approved artwork and screenplay. Each editable Blender source and GLB contains selected actual existing environment kit meshes reused locally (proven named module provenance), new original decorative components only where absent, named pivot hierarchy, and two-second synchronized decorative loops. In exported glTF, each pivot is a separate two-second clip; preview by playing all clips together. Colors and simple original styling remain within the shared art direction.

- Vale Anomaly: S02_4 floating purple crystal aggregate; proposed hazard graphic, not a coded named foe. 
- Hollow Choir: M16 currently THE HOLLOW CHOIR boss in story.js line 403; proposed distinct resonance obstruction with three voice fragments, gate ring and reused resonance pillars; do not conflate M14 Choir Warden.
- Roadkeeper: M15 current named brute at story.js line 379, redesign as moving route/bridge obstruction (Bible v3). Actual bridge, panel and posts reused from Sunstone kit; simple vertical animation demonstrates closed vs lifted visual state, not an implemented mission or physical mechanism.
- Thorn: actual stock named GLB in repository manifest; retained and deferred unchanged. No weapon redesign.

Reference collision GLBs are separate, nonanimating design bounds only; no live hit, hazard, traversal, collider sync, navigation or gameplay testing exists. The Roadkeeper panel reference represents the closed position only; runtime would require collider update and safe route logic, not implemented. All axes in meters, Z-up in Blender / Y-up glTF.

Reproduce via `blender -b -t 2 -P generate_mechanisms.py` (or append `-- --skip-render`). Earlier kits at sibling vale_prototype, lumen_prototype and sunstone_expansion paths are generator dependencies; actual selected meshes are embedded within editable source and GLBs. No external paid assets or service. Independent checks: `node validate_mechanisms.mjs` with pinned local Three.js r180 from sibling m02_preview; package structural verification `python validate_package.py`. No game code, APK, device FPS or performance claims.
