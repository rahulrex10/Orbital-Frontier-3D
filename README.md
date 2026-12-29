# Orbital Frontier 3D · Shattered Orbit

**[Download Android APK](https://github.com/rahulrex10/Orbital-Frontier-3D/releases/download/apk-main/Orbital-Frontier-3D-debug.apk)** · [All branch builds](https://github.com/rahulrex10/Orbital-Frontier-3D/releases) · [Build status](https://github.com/rahulrex10/Orbital-Frontier-3D/actions/workflows/build-game.yml)

The download is the latest successful `main` debug build for Android 8.0 or later. No GitHub sign-in is needed.

Play as courier Verrin across 18 missions. Run, fly with twin boot jets, switch between a pistol, paired blasters and a sword, or chain three sabre cuts. Take the white-and-red Kestrel into the flight corridor in missions 1 and 9, or choose **Kestrel Flight** from the title screen for practice.

![Verrin on the Nocturne terrace](docs/vanguard.jpg)

[Walker finisher](docs/walker-duel.mp4) · [Portrait HUD](docs/portrait.jpg) · [Portrait aim](docs/portrait-aim.jpg) · [Animated GLB](assets/characters/Verrin-Draco.glb) · [Character guide](docs/VANGUARD.md)

[Kestrel flight](docs/kestrel.mp4) · [Blender fleet render](docs/flight-line.png) · [Mesh library](docs/MESHES.md) · [Fleet dimensions](docs/manifest.json)

The Android app packages the Three.js game in a local WebView. The captures use Chromium with a fixed 50 ms simulation step. Their playback speed does not measure device performance.

## Play it

```sh
npm ci            # three.js + esbuild
npm run serve:game   # builds game/dist and serves on http://127.0.0.1:8040
```

Open the printed address in a WebGL2 browser. The following commands build and test the game.

```sh
npm run build:game   # -> game/dist
npm run test:game    # campaign, flight, combat, rig, camera, input and asset-inventory tests
# Optional integration tests require Python Playwright and /usr/bin/chromium
python tools/smoke_action.py --relay  # Sunstone touch hover, landing and HUD bounds
python tools/smoke_action.py
python tools/smoke_action.py --portrait
python tools/capture_duel.py
python tools/check_audio.py
```

The game is fully self-contained in `game/dist` — serve that folder from any static
host and it runs offline. Progress (unlocked missions, credits, upgrades, ranks,
settings) saves to `localStorage`.

## Controls

| Action | Keyboard + mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD, hold C to walk | Left stick | Drag from the lower left |
| Sprint | Hold left Ctrl | Push fully forward | Drag above the chevron, lift to cruise, tap to stop |
| Camera | Mouse or right drag | Right stick | Swipe right half |
| Switch weapons | R or 1 / 2 / 3 | L3, Y / Triangle, D-pad left or right | Tap the weapon below FIRE |
| Fire or swing | Left mouse | RT / R2 | FIRE or SLASH |
| Aim | Right mouse | LT / L2 | AIM toggles |
| Toggle hover | Space | A / Cross | JET / LAND |
| Dash | Shift | B / Circle | DASH |
| Lock | Q / Tab / middle-click | R3 | LOCK |
| Change locked target | Release and reacquire | Flick right stick sideways | Flick sideways |
| Quick cut or parry | E | RB / R1 | CUT |
| Pulse cannon | Hold F, release to fire | Hold LB / L1 | Hold PULSE |
| Pause | Esc / P | Start / Options | ❚❚ button |

The Gamepad API must expose a standard mapping. Use the D-pad to navigate menus, A / Cross to confirm and B / Circle to return. Start skips a cutscene. Controller prompts switch when a supported pad sends input.

In **Kestrel Flight**, steer horizontally and vertically with WASD or the stick. The ship advances automatically. Hold fire to intercept approaching craft. Dash spends boost energy and briefly shields the hull. Stay inside at least three rings and survive to the end. Close approaches to moons bend the route. The corridor uses softened gravity, drag and assisted steering at 120 Hz.

### Combat in 0.7

Tap **JET** once to rise about four metres above the deck. Drag to aim while hovering. Tap **LAND** or dash backward to descend. Hover costs ten energy per second and each elimination restores fifteen, up to the energy cap. **Settings → Auto-fire on target** is off by default. Enable it for pistol or dual fire on visible targets near the reticle while airborne, aiming or locked on.

In Sunstone, the top bar shows relay health. A pulsing red chevron marks each visible attacker for 1.6 seconds after it hits the relay.

- **Walker finisher** · Stay on the same level as a staggered Walker or one with at most 38% health. Cut from within 3.65 m to trigger the paired jet kick and slash.
- **Pilot model** · Use Settings to toggle the helmet, load the bundled animated Verrin (the Draco action library ships with the game — Settings → Pilot model → **Animated**, no file picker needed), or try a local GLB or VRM for this session. Reset returns to Verrin.

- **Weapon swap** · The single pistol gives you more time before overheating. Dual mode alternates muzzle sockets at 1.64 times the base firing rate and heats up faster. Hold attack in sword mode to chain cuts. A swap requested during a swing happens at recovery.
- **Camera** · The right-shoulder camera has five views with vertical fields of view of 70° on foot, 52° while aiming, 76° in the air, 81° during ground boosts and 73° for melee or lock. Air framing takes priority over aim. Portrait screens use wider lenses. A 25 cm clearance sweep checks the shoulder and boom against arena colliders.
- **Aim assist** · Look speed slows by up to 35% near visible enemies. Strafing follows a fraction of target motion. Soft projectile correction is capped at 3° from the hip, 4° while aiming and 5° while airborne or locked.

- **Sword** · Close the gap and tap melee three times. The first two cuts sweep opposite diagonals and the finisher spins. An input up to 145 ms before recovery ends is buffered. The game tests the moving blade against each target once per swing. Cut into an incoming shot to parry it and recover four energy. A timed cut also interrupts a Walker lunge.
- **Blaster** · Aim down sights for lower sensitivity and less kick. Fire in bursts to control climb and let the weapon cool. The cyan diamond marks a soft target and gold indicates manual lock. Settings lets you disable both soft targeting and aim assist. Manual lock remains available. Cover immediately blocks assisted tracking and shots. Lock expires after 1.5 seconds out of sight.
- **Pulse** · Hold for up to 0.6 seconds, then release. A full charge costs 40 energy. Blast damage falls with distance, including elevation. Solid cover blocks the blast. Stand back from explosive barrels. Shoot the bottom of a crate stack to drop the upper box.
- **Kestrel** · Shoot a red Thorn mine to set off others within 6.5 metres. Moons intercept bolts. Contact deflects the fighter and can cost 23 hull. The moons remain intact.

Verrin uses a continuous 11,800-triangle flight suit on a 59-bone Blender rig. The complete asset includes additional armor, hair, a face, helmet and weapons. The legs follow distance traveled while the upper body aims independently. Each pistol converges at the reticle depth. Cover can still block the barrel and projectiles have travel time.

## The campaign

The first 12 operations are adapted from the original *Hollow Gate* story (`assets/story.json`):
escape the observatory, escort Atlas, defend relays and shelters, rescue terrace
crews, and face the Relay Warden, Gate Sentinel, Cael's Warden Prime and finally the
**Hollow Warden**. Each mission has an intro/outro cutscene, multi-objective phases
(waves, reaches, relay/shelter defences, rescues, boss fights), radio chatter, a
rank (C/B/A/S) and salvage-credit rewards. Between missions, spend credits in the
**Hangar** on six permanent upgrade tracks (blaster power, plating, jetpack cells,
pulse cannon, servo legs, salvage magnet).

Enemies: **Patrol Drones** (hover-strafe gun-eyes), **Rift Walkers** (quadruped
gun-beasts that lunge), **Sentry Turrets** (burst-fire), and **Warden brutes/bosses**
(slam shockwaves, telegraphed charges you can bait into a stun, boss-only cannon
barrages, enrage phases).

## Graphics v2 — what's under the hood

All real-time 3D, no AI-generated images anywhere. Techniques implemented in-engine:

- **PBR materials** — canvas-generated color + roughness + Sobel **normal maps** for ground/buildings; metalness/roughness tuned per surface (stone uses a subtle damp sheen, roads semi-gloss)
- **Image-based lighting** — a PMREM environment is generated from each district's sky (gradient dome + HDR sun) and lights every PBR surface
- **Emissive + HDR bloom** — lanterns, cores, engine glow and boost chevrons exceed bloom threshold and bleed light (UnrealBloom, toggleable)
- **Volumetric light cones** — additive gradient cones under lamps/gates sell dusty light shafts
- **Planar-reflection look** — a roughness mask limits the plaza probe to faint highlights on damp stone
- **GPU particles** — 650 shader-driven petals/embers/motes drift over the arena (position computed in the vertex shader, zero CPU cost)
- **Contact shadows** — real shadow-mapped sun shadows **plus** blob AO shadows under hero, enemies, trees, towers and props (they ground everything even in PS2 mode)
- **Clearcoat paint** — hero jacket/hair/ship paint uses physical clearcoat materials
- **Motion/speed blur** — afterimage pass kicks in on dashes and boost pads, with FOV stretch
- **Optimization set** — frustum culling (engine), instanced lantern strings, pooled bolts/particles/damage numbers, trim-sheet texture atlas, tree-shaken esbuild bundle, synthesized audio, seeded procedural districts (whole arenas from a number)
- **Resilient asset packs** — each GLB pack (frontier, frontier-v2, wayfinder, foundry, vanguard) loads independently at boot; a missing pack degrades to procedural scenery or the built-in fallback pilot (`hero.js`) instead of blocking the title screen, world disposal never frees shared template geometry, a Node asset-inventory test (`game/test/assets.test.mjs`, part of `npm run test:game`) guards every template name the code looks up, and `?debug=1` exposes `window.assetStatus()` (pack status, pilot mode, live template registry, draw calls) for playtests
- **Physics & movement** — camera-relative acceleration curves, toggle hover, terrain-relative altitude control, i-frame dashes, knockback, landing squash, step-up platforms, circle/AABB colliders

### Blender assets (`tools/models_v2.py`)

A complete Blender 4.x Python script builds the stylish v2 set — **VXShip** (ivory/orange
hero ship), **RiftShip** (gunmetal/crimson enemy interceptor), **OrbitalGate** (torii-style
lantern gate), **BlossomTree**, **LanternPylon**, **SkyTower** — with Principled PBR
materials (clearcoat paint, emissive windows/lanterns/engine glow). Run it in Blender:

```sh
blender -b -t 4 --python-exit-code 1 -P tools/models_v2.py
# writes blender/FrontierV2.blend + web/frontier-v2.glb
npm run build:game   # bundle picks up frontier-v2.glb automatically
```

The game prefers these Blender models for parked ships, gates, trees, pylons and skyline
towers (plus RiftShip/VXShip ambient flybys), and falls back to built-in procedural
equivalents when the GLB hasn't been generated yet — regenerate the GLB to see the authored designs.
The parked pool (VXShip, Finch, Meridian, Pathfinder, RiftShip, Skiff, Atlas) rotates by
mission seed, so every ship template renders somewhere in the campaign.

## Studio-stack upgrade — the 10-repo playbook, web edition

The game stays a single Three.js/WebGL build (runs in browser + Android WebView), so each
AAA-stack repo was adopted as its **web-native equivalent or a faithful reimplementation** —
same algorithms, no Godot/C++ binaries vendored into the bundle:

| Repo (concept) | What shipped here |
|---|---|
| WickedEngine — ray-traced studio look | PMREM IBL + shadow-mapped sun key + hemisphere fill + horizon **rim light** per district; **true planar reflections** in the plaza (mirrored Reflector under a wet overlay; PS2 mode disables it). Hardware RT isn't available in WebGL2 — planar + IBL is the web-feasible equivalent |
| Jolt Physics — rigid bodies | `game/src/physics.js`: semi-implicit Euler bodies with substeps, restitution, ground friction and sleep, driving all debris |
| Effekseer — particle FX | pooled additive GPU particles + new pooled **smoke billboards** (grow/drift/fade) and voxel bursts layered into every explosion |
| Terrain3D — sculpted terrain | procedural **heightfield** (118×118) rising beyond the fence: ridged fBm hills, distant mountain ring, height/slope-blended vertex colors, instanced rocks + alien trees |
| Voxel Tools — destructible world | crates/barrels/enemies **crumble into physics voxel chunks** (3×3×3 grids on rigid bodies, bounce/settle/sleep); smashed crates also free their nav cells |
| Material Maker — procedural PBR | ground color/height/roughness now generated from **tileable seeded noise fields** (coherent shading, wet puddles where the wetness field is low) → Sobel normals, seamless at repeat |
| Recast Navigation — NPC pathfinding | `game/src/nav.js`: clearance-grid **A\*** with corner-cut prevention + line-of-sight string pulling; walkers/brutes/boss steer along paths around cover (replans as the hero moves) |
| ozz-animation — blended animation | `game/src/animation.js` PoseBlender: idle/run/air layers crossfade at different rates + attack envelope, used by the legacy procedural rig. The current pilot uses damped joint transforms in `wayfinder.js` |
| meshoptimizer — mesh compression | `npm run optimize:glb` (tools/optimize-glb.mjs) compresses `web/frontier.glb` 3.4 MB → **846 KB** (`frontier-opt.glb`, quantization + EXT_meshopt_compression); loader uses three's MeshoptDecoder |
| FastNoise Lite — procedural noise | `game/src/noise.js`: seeded gradient noise (fbm/ridged) for terrain + tileable value-noise fBm for textures — deterministic worlds on every device |

Pure systems (noise/nav/physics/animation) have no three.js imports and are covered by
`npm run test:game`.

## Interactive graphics pass — the 10 render terms, implemented

| Term | What it does in-game |
|---|---|
| Mesh Detail | Hero, enemies, cover blocks and crates rebuilt with **rounded/beveled geometry** (`RoundedBoxGeometry`) so edges catch rim light instead of flat corners |
| Texture Mapping | Ring road now has a generated **asphalt PBR set** (aggregate speckle, fBm cracks, worn paint flecks, normal + roughness maps) instead of flat gray |
| GPU Instancing | Terrain scatter scaled up: **850 clustered trees, 420 rocks, 1,400 grass tufts** + lantern strings, plaza runway lights and voxel debris — each a single instanced draw call |
| Raymarched Clouds | Sky shader marches a **volumetric cloud slab** (6 steps, fBm density, wind drift) with sunlit edges and a **moonlight glint** reflected off the cloud plane, per district |
| PBR Materials | Already the base pipeline; road/plaza/buildings gained coherent roughness (wet puddles reflect, dry asphalt stays matte) |
| Emissive Maps | Building window emissive maps burn brighter (bloom threshold), plus new **emissive runway lights** ringing the plaza; enemy eyes/cores flare when charging |
| Light Falloff | Point lights switched to **physical inverse-square decay (2.0)** with distance cutoffs — explosion flash and the relay core now dim realistically with range |
| GPU Particles | Ambient shader motes up to 1,100; dashing/jetting now emits **drift smoke** at the feet, hard landings kick up dust clouds, brute charges churn smoke |
| Trail Renderers | Persistent **ground trail ribbon**: dash/jet skid marks and brute-charge furrows that fade over ~6 s (single draw call, per-point width/color/alpha) |
| Motion Blur | Afterimage streaking is now **speed-proportional** (`speedBlurDamp`): sprint-speed smear, full streaks on dash/boost, zero at a standstill |

**Bonus (steering rigging):** the hero's torso roll and scarf lag are driven by actual yaw rate,
and every enemy body **banks into turns** proportional to its turning speed — the rig follows the steering.

## Atmosphere & filmic grade pass — jet + neon-city prompts, gap-filled

Two community prompt lists (a flight/"Top Gun" set and a hard-surface neon-city set)
were audited against what the game already shipped; only the genuine gaps were built,
one at a time, each verified by tests/build/preview:

| Prompt idea | Already shipped | New gap-fill in this pass |
|---|---|---|
| Procedural terrain, forests, real jet | Heightfield + instanced scatter; flybys from Blender GLBs | **Procedural fighter jet** (`buildFighter` in `world.js`: clearcoat hull, glass canopy, twin engines, swept wings) used for parked/flyby ships whenever no GLB template is present |
| PBR rock/snow/paint | Noise-field PBR ground/asphalt; clearcoat hero paint | **Rock-detail texture** (strata + fBm grain) multiplied into terrain vertex colours; sharper **snowline** on a taller, jagged **peak ring** (up to ~155 m); hero/enemy paint gained a **scratched-paint roughness map** |
| Atmospheric scattering | Gradient sky shader + linear fog | **Exponential `FogExp2` haze** per district, colour-matched to the sky horizon so distant peaks fade into the sky; Sunstone's sun lowered toward a physical ~26° sky |
| Volumetric clouds to fly through | Raymarched cloud slab in the sky | **44 drifting valley cloud billboards + 5 mist sheets** over the hills at flyby altitude — you can dive through them |
| GPU particles (missile smoke/sparks) | Pooled GPU particles, smoke, trail ribbon | Heavy bolts are now **missiles**: smoke puffs + ember/spark trails; normal bolts leave a faint tracer wake |
| Motion blur + colour grading at speed | Speed-proportional afterimage blur, ACES tone mapping | **Filmic grade pass**: per-district split-tone, contrast, lifted blacks, vignette, animated grain, and **speed-scaled chromatic aberration** (toggleable in Settings, auto-off in PS2 mode) |
| Soft shadows | PCF shadow map, ±44 m player-following frustum | **PCFSoftShadowMap** for softer contact edges |
| Hard-surface city / wet reflections / bloom | Instancing, planar plaza reflections, HDR bloom, emissive windows | Covered previously — no duplicate work |

Also vendored for this pass: the `game-visuals`, `create-game-assets` and
`fps-shooter` skills from `awesome-gamedev-agent-skills` (see `.agents/skills/`).

## Act II, difficulty ramp & hardening pass

- **Longer campaign:** 4 new missions (13–16, "Blank Spots on the Chart" →
  "The Last Blank Spot") continue the story past the Hollow Warden into the
  Hollow Choir arc, mixing wave/reach/defend/rescue/boss phases — roughly a
  third more playtime, with the finale boss rebalanced for maxed upgrades.
- **Progressive toughness (`threatForMission` in `tuning.js`):** enemy damage
  (+2.4%/mission), speed and fire-rate pressure grow with mission index but
  are all **capped** (hard, never impossible). From mission 7, **elite**
  variants (bigger, +70% HP, +35% damage, 1.5× rewards) roll into spawns;
  bosses gain a second enrage below 25% HP. Skill mapping: `game-ai`
  (perceive→decide→steer layering kept), `fps-shooter`, `game-feel`.
- **Animated storyboards:** cutscenes are now film panels, not text cards —
  each line gets a camera shot (orbit/dolly/crane/low-angle/drift by speaker),
  the hero turns to face the lens, the dialogue box cuts in with a portrait
  pop, progress pips track the scene, and lines **auto-play** (hold a beat,
  then cut) with click/Enter/Skip still available. All animation is the live
  3D scene — no pictures, and nothing blocks gameplay for long.
- **Exception handling everywhere (`game-feel`/`physics-tuning`/`input-systems`
  skills):** a `finite()` firewall in the pure math so NaN/Infinity from a
  corrupt save, bad touch delta or div-by-zero collider can never poison game
  state; `sanitizeSaveData` validates loaded saves per-field; debris bodies
  heal poisoned state and cap velocity (CCD-lite, no tunnelling); nav returns
  null/false on non-finite input so steering falls back instead of crashing;
  touch/gamepad handlers guard pointer-capture/getGamepads failures and clear
  held inputs on blur/cancel; the frame loop isolates each system and each
  enemy with throttled `safeStep` logging plus a NaN-transform watchdog, so a
  single fault can never freeze the loop or soft-lock a mission; lost WebGL
  contexts surface a reload notice instead of a black screen.
- **Race-condition guards:** a per-run generation token invalidates stale
  timers (relay-restart, death screen, outro cutscene) whenever the mission
  or phase restarts, so an old timer can never resurrect the wrong phase.
  Colliders push dead-centre entities out deterministically (no NaN, no stuck).
- **Environment:** seeded sky-shard ring (60 instanced floating rocks with
  parallax beyond the fence) and 90 emissive crystal clusters in the district
  horizon hue ring the arena — visual depth with zero collider/perf cost.

- **Incursion finale (mission 17, "When the Sky Falls In"):** the campaign now
  ends with a plotted event, not a random one — the Choir's song (mission 14)
  carries a fading "sister verse" from Vale Prime, the mission-16 outro
  reveals its magnetosphere collapsing, and mission 17 is the response: fight
  through infalling wreckage, hold the Shield Core (600 HP defend), then face
  **S-9 VAYAN — THE SKYSHACKLE** — an original magnetic robo-boss (no franchise assets)
  that owns metal: a polarity shield that eats 70% of damage, a telegraphed
  magnetic pull you break by dashing, and 5-bolt shard storms. Every freed
  voice in the chorus ties the incursion back to missions 1–16 — but it is **not** the finale: breaking the Skyshackle's chains opens the Hollow Gate itself, and mission 18 (*The Last Road*) is the true last mission, ending at the Hollow Warden with the epilogue beats from the design bible (the two records side by side, the declined insignia, the glider). Missions 1–12's storyboard is unchanged.
- **Incursion chapter build (assets/logic):** mission 17 is a full chapter,
  not a reskin — a 4-phase structure (wreckage wave → reach the Shield Core
  console → 600 HP Core defend with a scripted **Incursion Surge** event at
  55% integrity → Skyshackle) in its own environment: Vale Prime's gas-band
  limb filling the northern horizon, two shattered magnetosphere rings, a
  pulsing shield dome over the arena, 420 streaking wreckage points and 36
  tumbling chunks being pulled skyward, basalt monolith cover with live
  colliders, and denser storm haze. During the boss, sky-collapse strikes
  keep dropping wreckage around you, and the Skyshackle wears a spinning
  gyroscope ring rig with a core light so it reads as its own machine.

## Per-mission variance pass — no two missions share an arena

Early builds reused one layout with palette swaps (the "flash level" feel).
Missions now differ structurally, all procedurally from the mission seed:

- **Seeded cover layouts:** every mission reshuffles 5–7 tactical cover
  clusters (some standable, some L-shaped corners) plus 2 extra terraces,
  kept clear of spawn/objective/relay points — stealth routes and sightlines
  change per mission, and the nav grid + colliders follow automatically.
- **Per-mission lighting mood:** sun elevation (low/noon/high) and fog
  density cycle by mission, applied to the sky shader, shadow light and haze
  together; terrain tint shifts subtly per mission seed.
- **District set pieces:** Sunstone gains a launch gantry over the gate road;
  Nocturne (previously flavorless) gains 8 lit archive-vault slabs; Lumen
  gains a slow-turning ring of 16 floating crystal islets above the fence.
- **Exploration dressing (`props.js`):** every arena also gains district houses with lit windows, market stalls with glowing valances, plaza lamps/benches/signposts, a landed Kestrel on a glowing launch pad, hover-reachable terrace stash Lockboxes, and on Lumen a floating-islet chain — seeded per mission, collider/nav registered, and kept clear of spawn, relay and gate-road points. Defend relays also wear a district accent (Sunstone gold arch, Nocturne violet fins, Lumen crown crystal).
- **Explore mode (free roam):** the title screen's EXPLORE button opens a district picker — each district loads as a fixed-seed free-roam arena with no waves or timers. Violet **lore shards** hover at deterministic dressing anchors (launch pad, house doorsteps, terrace stashes, Lumen islets); collecting them persists in the save (`shards`, `explored`) with a HUD counter, radar diamonds and a guidance arrow. Wayfinder cast clones staff the market stalls: one merchant per district trades rotating gossip lines and points you at the nearest shard (E to talk), the rest wander the plaza. Dying on a stroll respawns you at the plaza with shards intact. Explore rosters run nine locals (district-lead merchant, pad greeter, stall wanderers, plaza ring-roamers and a gate watcher — all talkable with **E**), four **OrbitalGate quarter dividers** swing open against the rim as your campaign record grows, and banked sky-traffic lanes circle every arena (denser in Nocturne and Lumen). Each Explore district also tracks three **mini-objectives** (smash the stashes, talk to the locals, recover shards — salvage per completion, a district-clear bonus for all three), and the Hangar's **Lore Archive** pays escalating salvage tiers at 3/6/10/15/24 shards — the top tier grants the Archivist Sigil (+25 hull, +15 energy). An authored **Archive Obelisk** (`web/exploration.glb`, optional pack) crowns the plaza ring with a shard crystal; a procedural twin appears if the pack is absent.
- **District enemy variants:** Lumen drones roll 30% **Hunters** (smaller,
  faster, fragile), Nocturne walkers roll 30% **Sieges** (bigger, tanky,
  heavy-hitting) — same rigs/brains, distinct stats, silhouettes, damage
  ratios and rewards (`variantFor` in `tuning.js`).
- **Concept-art set pieces (from the production design bible imagery):**
  Sunstone gets a two-tier canyon aqueduct plus a circling convoy of blocky
  haulers with blue engine bells (`buildHauler`); Nocturne gets a ruined
  aqueduct ridge and a crashed hauler nose-down in a reflective puddle with
  rubble and a flickering beacon; Lumen gets a giant ringed planet on the
  horizon and translucent crystal falls under its floating islets. Every
  district's gate now carries the cracked, gold-veined **gate-cube** hovering
  over its halo.
- **Villain re-identity:** the magnetic boss is now **S-9 VAYAN — THE
  SKYSHACKLE**, an original masked machine-priest (faceless mask, spinning
  halo rings) — no resemblance to any existing franchise character, name or
  design, and explicitly *not* the final boss (see mission 18 above).

## Android APK

The Android shell in `mobile/` is a thin WebView host (secure local origin, no
network) that now serves the new game from `game/dist`.

[GitHub Releases](https://github.com/rahulrex10/Orbital-Frontier-3D/releases) hosts public APKs. The [main download](https://github.com/rahulrex10/Orbital-Frontier-3D/releases/download/apk-main/Orbital-Frontier-3D-debug.apk) keeps the same URL. For another branch, find **Android debug · branch name** and choose the APK under **Assets**. Each release shows its source commit, build log and SHA-256.

[Build game + APK](https://github.com/rahulrex10/Orbital-Frontier-3D/actions/workflows/build-game.yml) runs on branch pushes and pull requests. After the web tests and Android verification pass, the current branch head replaces its previous release. Branches other than `main` get prereleases. A branch needs this workflow on it. Use **Run workflow** to rebuild a branch manually.

On same-repository pull requests, the bot updates one comment with the public branch link and the tested merge artifact. Fork pull requests only produce Actions artifacts. To download an older run, sign in and open **Actions → Build game + APK → run → Artifacts**. APK artifacts are retained for up to 90 days.

These are debug builds. A fresh runner can use a different signing key. If Android reports a signature conflict, uninstalling the old build will erase its local saves.

For a local build with JDK 17 and Android SDK 35, run `npm ci --ignore-scripts`, `npm run build:game` and `cd mobile && ./gradlew :app:assembleStockDebug :app:assemblePreviewDebug`. The outputs are:
- Stock (`io.orbital.frontier`, launches `/index.html`): `mobile/app/build/outputs/apk/stock/debug/app-stock-debug.apk`
- Preview (`io.orbital.frontier.preview`, side-by-side install, launches `?shatteredOrbitPreview=1&m17Escape=1`): `mobile/app/build/outputs/apk/preview/debug/app-preview-debug.apk`

If Maven Central rate-limits Gradle with HTTP 429, pass `--init-script` pointing to the official Google Maven Central mirror (`https://maven-central.storage-download.googleapis.com/maven2/`).

Touch controls appear automatically. The APK includes the game assets for offline play.

## Settings worth knowing

Use **Settings** to adjust master, music and effects levels independently. The combat mix uses short attack ramps, filtering, compression and a soft output ceiling. M toggles mute. Actual listening volume depends on your device.

Touch players can enable a second fire button on the left and gyroscope aim for ADS only or all play. Motion requires a secure origin and sensor support. Some browsers request permission. Camera sensitivity, invert Y, aim assist and screen shake are adjustable independently.

Sound design follows Peter Gostev's *Night Shift* (MIT, `petergpt/cpp-3d-styles`): the jetpack
"engine" is a firing-pulse wavetable with a turbo whistle, surface noise tracks your speed through
resonant bands, and the ring road's rumble bars fire front/rear-axle impact pairs exactly like the
film's `f.impact(at+.078, ...)` — all synthesized live, no audio files.

## How it's built

- `game/src/game.js` — renderer, third-person camera, combat, enemy AI, missions, HUD, menus, saves.
- `game/src/wayfinder.js`, `game/src/enemies.js` — articulated models with procedural animation (run cycles, jetpack, melee swings, boss telegraphs…). `game/src/hero.js` is the procedural fallback pilot used only if `vanguard.glb` fails to load.
- `game/src/world.js` — three districts, sky/fog/planet, PBR+normal+roughness canvas textures, trim-sheet atlas, volumetric cones, GPU ambient particles, orbital gates, blossom trees, boost pads, colliders, terraces, breakable crates, explosive barrels; reuses Blender GLBs (`web/frontier.glb`, optional `web/frontier-v2.glb` from `tools/models_v2.py`) for skylines, ships, gates, trees and the moon.
- `game/src/effects.js` — pooled particles, energy bolts, shockwaves, slash arcs.
- `game/src/audio.js` — 100% synthesized WebAudio SFX and a mood-aware synth soundtrack; no audio files.
- `game/src/story.js` / `tuning.js` — the 18-mission campaign and pure game math (logic-tested).
- `game/src/shoulder.js` — camera collision, lens easing and targeting cones.
- `game/src/input.js` — keyboard/mouse, gamepad and touch through one poll API.
- `tools/build-game.mjs` bundles everything with esbuild into `game/dist/`.

Nocturne uses an indigo shadow key, warm windows, cyan weapon lights and height-dependent haze beyond 37 m. Dry and damp stone vary reflectivity across the plaza. Touch devices use a lower resolution cap and update a selective 256 px planar reflection every other render. Shadows default on. HDR bloom defaults off on touch and can be enabled in Settings. PS2 mode skips reflections and bloom. Actual frame rate depends on GPU and WebView support.

## Legacy: the original flight prototype

Before *Shattered Orbit*, this repo was an orthographic 2D-plane orbital flight game
(Flutter UI + Three.js scene, `lib/`, `scene/renderer.js`, Blender models in
`tools/models.py`). That prototype is preserved unchanged for reference; the new
action game supersedes it as the playable experience. The Flutter build
(`npm run build`) still targets the old flight game and is not needed for *Shattered
Orbit*. Story assets (`assets/story.json`), characters and districts carry over.

Three.js license: `web/THREE-LICENSE.txt`. Fonts: `assets/` (Barlow, Roboto — OFL).
All characters, names and art are original to this project; the game is
*inspired by* the PS2-era action style, not affiliated with any existing franchise.
