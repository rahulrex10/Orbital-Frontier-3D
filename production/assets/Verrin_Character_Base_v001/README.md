# Verrin Sal — character base v001
Real Blender geometry derived from Rahul’s shipped Vanguard rig at commit cb443892. Source is included and Git-blob verified; the refit preserves the original stylized human face, asymmetrical hair, copper belt compass, silhouette, swappable helmet, armor, textile and skeletal structure. Refined materials are muted turquoise/navy cloth, brushed bronze and warm ivory. S02_0 and M02 concept panels guided the palette; S08 was not present in the supplied archive. No separate robotic scale dummy is the protagonist.

## Files
- Verrin_Base_Rig.blend: editable source including original rig, material refit, original packed textures and four newly keyed demonstration actions. Camera and lights are render-only, absent from this production source.
- Verrin_Base_Rig.glb: static bind-compatible replacement candidate; exact existing mesh node names, 59 joint order, original rest TRS, same triangle count and textures. Both head options and existing user-owned equipment meshes remain; runtime must toggle visibility as the current code does.
- Verrin_PosePreview.glb: separate four-action sample. Idle, Walk, Turn and LandContact are newly authored in-place demonstration clips, not mocap, game-ready contact, or integration. Do not substitute this animation-bearing GLB without reconciling the procedural solver. Avoid dual animation controllers. LandContact is illustrative, not collision validated.
- rig_manifest.json: full skeletal rest matrices, hierarchy, verified mesh groups, palette and evaluated deformation samples.
- validation.json: GLB parity and sample checks. Original source has 57,592 tris and 26 materials including both head options and stock equipment, not yet a low-LOD character.
- Character_Turnaround.png and Character_Closeups.png: real rendered geometry, no image-generated approximation.
- refine_verrin.py, render_verrin.py, validate_verrin.py: repeatable source refit, render setup and GLB verification. Run Blender 4.3.2 from the supplied source, e.g. blender -b source/Vanguard.blend -t 5 --python-exit-code 1 -P refine_verrin.py; then python validate_verrin.py. 
- source/: verified original character source and original static GLB, preserved unmodified.
  
No character additions beyond Verrin. No game integration, repository edits, paid assets, new weapon engineering or Android FPS claims. Next iteration: stylized texture accents and silhouette review, LODs/material consolidation, hand/foot contact corrections under actual gameplay controller, motion transitions, export/import test in target Android runtime. 

The scarf tail is deliberately extended horizontally in the original bind pose; this is not a final cloth-drape image. Preserve Silk0–4 for runtime cloth motion. Side turnaround shows the full tail rather than cropping it. Inverse bind matrix bytes are identical to the original GLB. The animated preview was re-imported into Blender successfully with 59 bones and all four actions.
