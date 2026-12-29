# Harmonic Sovereign — original character base v001

Proposed visual reinterpretation of the existing Hollow Warden encounter in M18, not a new implemented antagonist. S02_4 and M18_0/1 original art informed the elongated ceremonial guardian and independently floating voice shards. Current repository uses the generic procedural boss class and has no dedicated Sovereign model. No source files changed, no APK or gameplay demonstration.

## Contents
Editable Blender 4.3.2 source, game-facing GLB, independent radius-2 / height-5 meter reference collision capsule, a 31-joint articulated rig, and a single seamless three-second noncombat resonance gesture. Optional voice fragments form a separately hideable mesh. Rigid one-influence armor and segmented vestments, not soft cloth simulation; no final texture maps, motion capture, or external paid models. Geometry and materials are original generated mesh work. Manifest describes axes, names, counts, source references, bone maps and limitations. Visual bounds include crest height 5.35m; capsule intentionally represents the existing source convention, not full decorative silhouette.

## Reproduction and verification
`blender -b -t 2 -P generate_sovereign.py` regenerates source and renders. The `-- --skip-render` argument excludes rendering. `node validate_sovereign.mjs` uses the sibling pinned local official Three.js r180 package under m02_preview/vendor/package (not bundled). `python validate_and_package.py` uses Python with NumPy and Pillow. Blender and independent Three.js actual exported skin evaluation, structure, weights, clip and collider checks are reported. These checks are not an Android performance, gameplay or integration validation.
