# Shattered Orbit — Jora & Cael character base v001

This is an original Blender-authored asset-only **base** (not finished game animation or a playable build). Jora is the mature silver-haired woman depicted in v2 p.6 and M05/M08, rather than the conflicting elderly male in S02_0; canon uses she. Cael has a square commander silhouette, slate uniform, ruby/rank accents, cropped swept hair, a cheek scar, and jaw stubble. Existing concept sheets guided design; no pixel tracing or third-party generated 3D model was used.

- Rebuild: run Blender in background with `blender -b -t 3 --python-exit-code 1 -P generate_jora_cael.py`. Editable source scene included. Each GLB is origin-centred, meters, glTF Y-up and -Z forward.
- Two custom 22-bone skeletons with documented avatar.js aliases, NOT an exact stock 59-bone Vanguard skeleton. Nominal heights 1.74m/1.86m. Each has a real named in-place Idle clip (~2.03s exported), normalized skin weights, and one separate illustrative collision capsule.
- QA: Blender skin tests found zero unweighted vertices; actual Three.js r180 GLTFLoader and AnimationMixer independently verified deformed vertices, animation loop closure, material primitives, height and capsule dimensions. See jora_cael_gltf_smoke.json. The validator's default import refers to the project's adjacent m02_preview/vendor package; adjust path for a standalone Three.js r180 install.
- Jora: 15,304 triangles, 23 skinned primitive instances. Cael: 13,830 triangles, 25 skinned primitive instances. These are budget figures, not measured device FPS.
- Real rendered turnaround and face plates included. Reference continuity boards included separately.

Still pending: facial rig and expressions, IK/contact, locomotion and combat actions, cloth simulation, final material/texture quality, rig retarget to stock animations, game/Android integration and playtests.
