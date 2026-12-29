# Shattered Orbit / Large Fleet Visual Bases • v001

Four **original, decorative fictional spacecraft** visual base variants of the verified stock Foundry classes. Current repo baseline (read-only source audit) is commit `cb443892f4c947bdf0bbefca613dbf1e9610ee4e`, `tools/foundry.py`, `docs/manifest.json`, and `docs/MESHES.md`. User-approved visual reference 171741.png and prior Stitch plates S03_1, S03_2 guided clear silhouettes, restrained materials, original cargo/command/rescue shape language.

| Stock class | Original recorded glTF X/Y/Z extents, m | Proposed art direction |
|---|---|---|
| Freighter | 8.8996 / 2.608 / 3.78 | Atlas cargo transport: stacked painted crate blocks, rusty belt trim, rear exterior marker pods |
| Bulwark | 7.1596 / 2.83 / 3.78 | Defense corvette: chunky blunt reinforced prow, recessed-looking decorative plate banks, low command module |
| Dreadnought | 13.6296 / 3.3514 / 5.46 | Capital vessel: long bifurcated swept prow, layered dark slate hull sections, dorsal command silhouette |
| Shuttle | 5.8996 / 2.5695 / 3.78 | Passenger/rescue: boxy teal cabin, dark glazed bands, passenger door marking, restrained rescue logo |

These are **proposed original visual variants**, not the current stock meshes or proof of an existing new game build. They preserve exact source template dimensions and +X forward in glTF, using source-based sectional hull language and original low-poly modeling. Nothing in the repository was written or pushed. Stock dimensions are game-space sizes, not claims of realistic spacecraft engineering. No functional weapons, weapon internals, guidance, propulsion engineering or actual defensive system implemented. Exterior tail caps and marker anchors are fictional render details only.

## Package

- `large_fleet_visual_bases.blend`: editable centered asset source mesh objects and separately hidden rest-box proxies, plus preview-only lineup. Source geometry is intentionally hidden when viewing lineup, unhide collection for editing.
- Four `*_ArtBase_v001.glb`: original actual individual exports with exact centered pivot, +X nose, scale 1, and five named child attachment empties per craft. Anchors are only cosmetic FX or future interaction references and not runtime systems. All meshes can be loaded independently.
- Four `*_BoundsProxy_v001.glb`: coarse exact axis-aligned boxes matching the visual rest envelope, not dynamic per-part collision. **Do not render as beauty geometry**.
- `large_fleet_manifest.json`: asset ID, original stock template name, source links/commit, old and new triangle counts, exact coordinate system, and attachment coordinates.
- `threejs_validation.json`: actual Three.js r180 GLTFLoader checks for geometry, finite normals/positions, triangle/primitive counts, exact dimensions, centered pivot, and all attachment positions; all eight files loaded. No Android FPS or subjective flight quality claims.
- Actual orthographic lineup views of top, side and nose, plus angled lineup and four individual hero views. Reference image is not used as texture/input geometry, not duplicated in archive.

Materials are simple shared painted slate, rust, brass, and teal. No texture maps or high-cost rendering effects; tiny markers use subdued emission. Final surface art, textures, advanced LODs, animations, ship controller, mission event integration, gameplay collisions, and on-device test remain future steps, separate from this foundation.

## Reproduce

```
blender -b -t 2 --python build_large_fleet.py
THREE_PACKAGE=/absolute/path/to/three@0.180.0/package node validate_fleet.mjs
python make_preview_sheet.py
```
No paid tools, no network dependency for generator, no third-party assets, no runtime repo edits.
