# Free material-authoring assessment — Material Maker compatibility / Blender proof

## Official Material Maker status
Material Maker is a procedural texture graph and model-painting application, repository MIT except where specified: https://github.com/RodZill4/material-maker . Official latest release 1.8 returned by GitHub releases API: https://github.com/RodZill4/material-maker/releases/tag/1.8 . Linux release asset 98,932,563 bytes. The release history documents CLI export support. However the current host has no Material Maker binary, no /dev/dri graphics device and no Xvfb application. Current Godot is 4.8.stable.official.6b1d9928d. Upstream reports headless CLI instability: https://github.com/RodZill4/material-maker/issues/1506 . We did not download/run Material Maker; cannot claim its runtime/export works here. The evidence below is produced entirely in installed Blender.

## Actual project-compatible proof
A small original Blender node graph makes a 256 × 256 sRGB sandstone albedo via periodic 4D noise mapped through a UV torus, sine sediment bands, and muted sandstone color ramp. It replaces only the existing strata_painted.png slot on a separate M02 v003 copy; no runtime procedural shader, additional normal/roughness texture, extra material, or project engine migration. Actual matching-camera Blender scene comparison (before / after) and original/new tiles are supplied. The original artwork remains the default: new bands are more repetitive at high zoom and are an optional choice rather than an unconditional quality upgrade.

## Verified GLB experiment
m02_modular_kit_strata_trial.glb has same length 892,020 bytes, same 4,603 triangles, 75 render primitives, 19 materials and seven 256 × 256 textures as original. All 281 other glTF bufferViews unchanged byte-for-byte; JSON unchanged except selected image bufferView length. Additional estimated GPU texture bytes: zero. Actual Three GLTFLoader read both models. No Android FPS measured. Source geometry, UVs, collision and original asset unchanged. This is a local modular-kit proof only, not integrated source or full-level replacement. No project repo edits.

## Included files
Editable procedural node graph Blender file; full-scene independent Blender material candidate; rendered albedo tile; modular GLB trial; actual paired scene renders and comparison sheet; deterministic scripts and JSON reports. Use the exact archived M02 v003 source from the private project to reproduce: m02_canyon_refinement_v003 sibling directory. Run Blender 4.3.2 background with procedural_stone.py; Python swap_texture.py and node verify_actual_loader.mjs (three 0.180.0; Pillow available). make_comparison.py generates the comparison sheet. Source modular GLB SHA256 2360ca0cf673fb1bca9d82b2c126449724a9034c8912b31abdfb71cc1d4b457b, candidate bfcee4520e3cf2e3cba46c6128793ff91ddb38327fcc112ab002fec93bf4847c.

## Decision
Useful future free alternative when a graphics-enabled workstation is available; do not block current production or replace the original project material pipeline. Use static baked textures exported by known tools, checking color, consistency, scene appearance and unchanged memory budgets.
