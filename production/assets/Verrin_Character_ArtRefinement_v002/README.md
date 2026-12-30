# Verrin Sal — face/art direction v002
A separate refinement of the user-owned Vanguard-based Verrin v001. Existing protagonist identity retained: original human face, optional helmet, copper belt icon, ivory suit, teal scarf; restrained dark swept hair. Facial geometry deliberately refit for a slightly more adult jaw and readable brow, calmer eye color and matte skin with no scars, tattoos or texture noise. Original face and hair topology, skin weights, exact ordered 59 joints, rest TRS and inverse bind matrices are preserved. No copied manga character or exact panel; original actual 3D geometry. 

* Verrin_v002.blend is editable source with original textures and demonstration actions.
* Verrin_v002_Base.glb is static compatible asset candidate; no authored animation channels. 
* Verrin_v002_PosePreview.glb contains the four prior demonstration clips, not live game animation.
* face_refinement_manifest.json records precise edited vertex counts/material changes and sampled deformation.
* validation.json records compatibility. 
* Verrin_v002_Visual_Review.png is the real Blender studio face / helmet / full character visual review. The scarf drape is a render-only pose; stock rest skin and rig exports remain unchanged.
* source/ contains exact preserved v001 input BLEND/GLB to reproduce via Blender 4.3.2: blender -b source/Verrin_Base_Rig_v001.blend -t 5 --python-exit-code 1 -P refine_face_v002.py ; python validate_v002.py.

No v001 overwrite, game repository changes, motion capture, runtime integration or Android FPS claims. This is an art refinement of the established geometry, not a wholly new likeness or full facial animation rig. Further hand-painted texture accents, face expression sculpting and LOD/foot-contact refinement remain recommended. 
