# Verrin and the Sentinel patrols

## Play

Open **Settings → Verrin’s helmet** to switch between the sculpted head and star visor. The setting persists with your pilot record. To try an alternate character, choose **Settings → Pilot model → Load**. Pick a self-contained binary GLB or VRM up to 64 MB. The model stays local for the session. **Reset** returns to the stock character. To ship an alternate by default, put it in `web/verrin.glb` and rebuild.

Try [the compressed action library](../assets/characters/Verrin-Draco.glb) in the picker. It contains 20 actions. The picker recognizes all 20 states, including four diagonal jogs. The animated sample has an exposed face. The helmet setting applies to the stock character.

The web build also ships the library as `verrin.glb` (`tools/build-game.mjs` copies `assets/characters/Verrin-Draco.glb` into `game/dist`), so **Settings → Pilot model → Animated** loads it in one tap with no file picker. It is intentionally not auto-loaded: the stock pilot and its helmet toggle remain the default. (Placing a file at `web/verrin.glb` before building keeps the older behaviour — auto-load as the default pilot.)

## Animation and compatibility

The game loads [Vanguard](../web/vanguard.glb) with GLTFLoader. The stock character uses a live pose solver in `game/src/wayfinder.js`. It drives the hips from distance traveled, plants each ankle against the collision surface, solves two-bone leg and arm chains, and turns the clavicles, chest and wrists independently. A five-joint scarf and two fringe bones use damped springs. The arm solver accounts for the offset between the wrist and the bore. A blocked weapon or moving target can still cause a miss.

For custom actors, use a standing humanoid with labelled hips, head, both hands and feet. Mixamo-style joint names, standard VRM bone mappings and the supplied rig are supported. Include animation tracks bound to the same skeleton. For predictable transitions use in-place clips named `Idle`, `Walk`, `RunForward`, `RunBack`, `StrafeLeft`, `StrafeRight`, `Sprint`, `AimFire`, `MeleeCombo1` to `MeleeCombo3`, `Dash`, `JetHover`, `HitReact`, `Fall` and `RisingKick`. See `game/src/avatar.js` for aliases. Three.js AnimationMixer blends clips over 150 ms. Ground transitions match stride phase. The spine and its descendants can aim, flinch or swing while the lower body continues to move. Diagonal actions use the names `JogFrontLeft`, `JogFrontRight`, `JogBackLeft` and `JogBackRight`. Missing actions use reference limb motion. Models with different proportions may need grip, hair, or stance adjustments. The loader reads VRM as glTF with humanoid bone metadata and uses standard materials. VRM-specific expressions, MToon shading and secondary physics are outside its scope.

The supplied actions sample the live rig solver at 30 Hz. They use no third-party motion capture. The game builds seven enemy variants from four base rigs. `game/src/sentinels.js` adds armor by moving joint and overlays directional hit reactions. The paired finisher applies to grounded Walker encounters.

## Edit and export

The source rig in [Vanguard.blend](../blender/Vanguard.blend) has 59 bones. FlightSuit is a single connected 11,800-triangle surface. The full GLB has 57,592 triangles across all parts, including mutually exclusive head options. Cycles bakes tangent normals and occlusion. The 1024 × 1024 maps include procedural weave and packed occlusion, roughness and metallic channels.

The stock GLB faces local −Z. Preview either Helmet or Unmasked plus Crown. The game mounts Sidearm on HandR, Sabre on HandL and clones the pistol for dual fire. The muzzle sits at (0, −0.295, −0.096) in the gun frame. Preserve the armature names and local axes when editing.

Using Blender 4.3.2 and Node from the repository root, run the following commands. The first Blender command regenerates the source and stock GLB, overwriting manual edits. Skip it when baking actions from the checked-in rig.

```sh
npm ci
blender -b -t 4 --python-exit-code 1 -P tools/vanguard.py
python3 tools/check_meshes.py
node tools/pose_library.mjs
blender -b -t 4 --python-exit-code 1 -P tools/bake_actions.py
npx --yes @gltf-transform/cli@4.5.1 draco build/vanguard/Verrin-animated.glb assets/characters/Verrin-Draco.glb
```

Open `build/vanguard/Verrin-animated.blend` and select the Vanguard armature. Choose an action in the Action Editor. Guard is active initially. The other actions are stashed in muted NLA tracks. Reveal Sabre for the sword actions. Game-controlled placement and visibility are separate from the in-place animation tracks.
