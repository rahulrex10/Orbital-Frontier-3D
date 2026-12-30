# Aegis-One + Null-Veil Carrier — original proposed entity bases v001

Approved S02_3 artwork (master bible v3 atlas S02-04) depicts Aegis-One as a blue slab-armored biped and Null-Veil Carrier as a dark-robed apparition. Neither exact name exists in verified story.js enemy phases or docs/manifest.json. No mission assigned in this package; avoid inventing canon or assigning ship classes based on the name “Carrier.” Related mapping is retained in Mirror_Ace_Character_and_Enemy_Ledger_v001.

- Aegis-One uses a rigid-joint humanoid machine rig with a separately hideable decorative slab mesh, independently articulated limbs and a short noncombat guard idle.
- Null-Veil uses a distinct nonhumanoid float-core/hood/veil-sector rig, no arms or legs, with individually articulated floating fragment geometry separated as a hideable skinned mesh. A short suspension tell is a base animation, not a scripted encounter.
- Separate collision capsules represent provisional visual envelopes excluding decorative attachments and fragments, not project runtime hitboxes. 
- Editable Blender scenes, actual front/side/back/pose renders, game-facing GLBs, manifests and validation included. Blender -Y forward, Z up; glTF +Z forward and +Y up.

Reproduce `blender -b -t 2 -P generate_entities.py` (append `-- --skip-render` to omit rendering). Three.js checks: `node validate_entities.mjs` requires local pinned r180 package from sibling m02_preview. Structural checks and ZIP: `python validate_package.py` (NumPy/Pillow). No paid models, imported meshes, dynamic cloth simulation, weapons, game code edits, runtime encounter, APK, or device performance claims. 
