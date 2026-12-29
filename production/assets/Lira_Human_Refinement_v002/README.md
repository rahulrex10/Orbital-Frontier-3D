# Lira — human anatomy visual refinement v002

Independent visual candidate based on the exact original game artwork and Lira v001 editable model. This is a geometry/material refinement, not a replacement character rig, not a new gameplay build.

## Art changes
Softened shoulder caps and upper-arm transition, flattened toy-like rectangular knee pads into trousers, improved thigh/calf taper and skin/cloth material separation, moderated head/eye/goggle proportions and hair silhouette. Retains Lira's original mechanic identity and matte teal workwear. Still a stylized mesh assembled from original connected components; continuous human retopology, finger/face animation and advanced animation remain future work.

## Actual verification
14,106 triangles, 25 material primitives, 7,976 exported vertices, exactly 23 source custom rig joints. Source/candidate rig rest transforms, inverse bind matrices, parent hierarchy, vertex weight layouts on all 25 primitives and original Idle/Gesture animation clip contracts unchanged. Actual Three GLTFLoader loaded both files; 230 joint world-position samples across both clips produced zero movement difference. Blender preserves 1,272 hand/boot contact vertices in sampled poses, no nonfinite deformations, zero return-to-rest error. Separate manual elbow-bend proof confirms actual skeleton deformation. See JSON reports. Not stock Vanguard-59-compatible and no full runtime retarget or physical Android performance claim.

## Assets
- Lira_Human_Refinement_v002.blend — editable source for Lira only.
- Lira_human_v002.glb — actual skinned candidate, 509636 bytes, SHA256 57a76de76d15b24c63bff8555562e4fe158c97f63282c3ec0e908533c14a3828.
- Lira_Before_After_v002.png — archived original Blender front/face vs actual new Blender front/face.
- Lira_Rig_Deformation_Proof_v002.png — actual projected bones over new mesh and source-compatible manual elbow diagnostic.
- source/Lira_base_v001.glb — exact original comparison GLB, SHA256 94a05675b70d5804b8e401661aea8c47f7ce4aab86b9c7c95af58d80e0302b5d.
- Original archive in private project Library: Lira_Astronomer_Character_Base_v001.zip, Library id libfile_fde3_f-2972aea0c05481919b3151893bc31af1_52b57ca4def88191a58d847d0c5330dc, SHA256 0cced0fa9bfd934a137a3c3fd97140b31a79ed6d5fff309bbf2587666492cb16. Preserve this archive.

## Reproduction
Open new .blend directly in Blender 4.3.2. To rerun the source sculpt, extract the original file Lira_Astronomer_CharacterBase_v001.blend from the v001 original ZIP into source/; run blender -b -t 4 -P refine_lira.py. This writes the new local candidate. Run blender -b -t 4 -P pose_proof.py for a diagnostic, then npm install and node verify_lira.mjs from this folder with Three 0.180.0. Reports and actual renders are supplied; no third-party model weights or paid tools used. This is private project material and has not modified the repository.
