# Orbital Frontier 3D — Storyboard & Asset Manifest

## Campaign Pacing (18 Missions)

| # | Title | Archetype | Biome | Flight / Ground Sequence | Live Choices, Disruptions & Arena Pads |
|---|---|---|---|---|---|
| 01 | The Last Order | `INFILTRATION` | Nocturne Spires | Wave → North Gate → **Transit** (Dock Three Escape) | `2` arena grav-pads |
| 02 | The Paper Glider | `GRAV RACE` | Sunstone Canyon | **Grav Race** (Sunstone Slingshot) → Wave → East Beacon | `2` arena grav-pads |
| 03 | Sunstone Pass | `CONVOY ESCORT` | Sunstone Canyon | **Convoy Escort** (Atlas Run) → Defend Relay | **Choice** `ch03_shuttle` (Save Shuttle / Boost Atlas, Phase 2) · Disruption: `CANYON UPDRAFT` · `3` grav-pads |
| 04 | The New Map | `BOSS` | Lumen Prism | Wave → Boss: Relay Warden (faceted brute rig) | **Choice** `ch04_chart` (Keep Old Branch / Lock Standard Route, Phase 1) · Disruption: `PRISM GRAV SURGE` · `5` grav-pads |
| 05 | Broken Relay | `DOGFIGHT` | Nocturne Spires | Wave → **Dogfight** (Signal Intercept + Ace) → Reach Relay | **Choice** `ch05_timestamp` (Broadcast Raw 02:14 / Seal Vault, Phase 1) · Disruption: `RELAY STATIC PULSE` · `4` grav-pads |
| 06 | The Unmarked Dead | `RESCUE` | Sunstone Canyon | Wave → Rescue 3 Shelters | `3` arena grav-pads |
| 07 | The Hollow Gate | `BOSS` | Lumen Prism | Wave → Boss: Gate Sentinel | Disruption: `RING RESONANCE` · `3` grav-pads |
| 08 | The Price of Loyalty | `BOSS + RACE` | Nocturne Spires | Wave → Boss: Warden Prime → **Grav Race** (Nocturne Breakout) | Disruption: `WARDEN SWEEP` · `3` grav-pads |
| 09 | Beyond the Known Sky | `MOON TRANSIT` | Lumen Prism | Wave → **Transit** (Moon Slingshot) → Observatory | `2` arena grav-pads |
| 10 | A City on Loan | `CONVOY EVAC` | Sunstone Canyon | **Convoy Escort** (Evac Corridor) → Defend Alpha → Defend Bravo | Disruption: `THRUSTER BACKWASH` · `3` grav-pads |
| 11 | Three Roads | `DOGFIGHT` | Lumen Prism | **Dogfight** (Prism Intercept) → Boss: Convergence Warden | `3` arena grav-pads |
| 12 | The Open Horizon | `ACT I FINALE` | Sunstone Canyon | Wave → Boss: The Hollow Warden | Disruption: `HOLLOW SHEAR` · `3` grav-pads |
| 13 | Blank Spots on the Chart | `GRAV RACE` | Lumen Prism | **Grav Race** (Crystal Grand Prix) → Spur Reach → Wave | `2` arena grav-pads |
| 14 | The Choir Below | `SIEGE + BOSS` | Nocturne Spires | Wave → Defend Archive Relay → Boss: Choir Warden | **Choice** `ch14_choir` (Broadcast Choir Live / Archive Master Log, Phase 2) · Disruption: `CHOIR HARMONIC` · `3` grav-pads |
| 15 | Three Roads, Rebuilt | `HOMECOMING` | Sunstone Canyon | **Convoy Escort** (Homecoming) → Rescue → Boss: Roadkeeper | `3` arena grav-pads |
| 16 | The Last Blank Spot | `RIFT DOGFIGHT` | Hollow Rift | **Dogfight** (Crimson Rift Screen) → Last Gate → Hollow Choir | `3` arena grav-pads |
| 17 | When the Sky Falls In | `INCURSION` | Vale Incursion | Wreckage Wave → Reach Console → Defend Core (Surge) → S-9 Vayan | Disruption: `SKYSHACKLE PULL` · `3` grav-pads |
| 18 | The Last Road | `FINALE` | Hollow Rift | Terrace Wave → Hollow Gate → Boss: The Hollow Warden | Disruption: `GATE RUPTURE` · `3` grav-pads · Choice reactions epilogue |

## Flight Sector Biomes & Assets (`game/src/skyway.js`, `game/src/crossing.js`)

| Biome ID | Sector | Sky / Nebula | Unique Landmark | Obstacles | Gate Palette | Convoy Ship |
|---|---|---|---|---|---|---|
| `0` | Sunstone Canyon | Amber dusk / terracotta | `SunstoneArch` (sandstone monolith arches + crest beacons) | Rough cel asteroids | Gold → Mint | `Freighter` |
| `1` | Nocturne Spires | Indigo night / violet | `NocturneSpire` (basalt needle spires + rotating data rings) | Basalt cel asteroids | Amber → Cyan | `Shuttle` |
| `2` | Lumen Prism | Teal nebula / biolum | `LumenPrism` (floating glass prism obelisks + shard halos) | Faceted cel crystals | Cyan → Gold | `Shuttle` |
| `3` | Vale Incursion | Storm blue / electric | `ValePylon` (shattered orbital ring pylons + mag-coils) | Metallic debris | Electric Blue → Amber | `Freighter` |
| `4` | Hollow Rift | Crimson / molten gold | `HollowMonolith` (split rift monoliths + molten gold cores) | Rift monolith shards | Gold → Cyan | `Freighter` |

### Flight Physics & Visual Feedback
- **Pure-Centripetal Gravity Slingshots (`crossing.js`)**: Non-transit modes (`race`, `dogfight`, `escort`) project radial well pull perpendicular to 3D velocity (`a_perp = g - (g · v̂)v̂`) with Hermite smoothstep entry, outward core repulsion cushion, Oberth exit/dash burst (`slingshotChain`, `+24` cells), and curved projectiles; `transit` remains deterministic.
- **Predictive Gravity Trajectory Ribbon (`skyway.js`)**: Dynamic pre-allocated vertex-colored cyan-to-gold ribbon projecting the curved flight arc ahead of the Kestrel whenever entering or approaching a gravity well.

## Ground District Architectural Kits (`game/src/world.js`)

- **District `0` — Sunstone**: Sandstone canyon monoliths (`InstancedMesh`), two-tier northern sandstone viaduct arches with water channel and circling hauler convoy, plus an elevated twin-pylon launch gantry framing the north road.
- **District `1` — Nocturne**: Vertical tiered archive spires with rotating holographic data rings, four sunken neon cistern pools with stepped octagonal curbs, ruined northern aqueduct piers, and a crashed hauler site.
- **District `2` — Lumen Sky**: Elevated sky-bridge walkways (playable elevated deck colliders), cantilevered floating crane gantries around the arena rim, translucent glass observatory arches, and six hovering crystal relay beacons with spinning halos.
- **Shared Arena Micro-Gravity Pads (`world.gravPads`)**: Interactive dual-ring sling pads with additive plume cones and ink-outlined bases that launch the player along mission-authored `[x, z, dirX, dirZ, power]` vectors to dodge environmental disruptions and flank bosses.
- **Render Budget Optimization**: Procedural trees, cover blocks, terraces, towers, lamp poles/bulbs/cones, and contact blobs are instanced (`<= 100` draw calls); `Reflector` wet-plaza mirror is disabled on mobile touch viewports.

## Cel-Shading, Character & Comic VFX Assets

- **3-Step Cel Shading & Ink Outlines (`game/src/toon.js`)**: DOM-free cached 3-step `DataTexture` (`NearestFilter`) toon gradient, stepped Fresnel rim lighting, Ben-Day halftone shadow band, and selective `BackSide` inverted-hull black ink outlines (`userData.isOutline = true`) on Verrin, cast, enemies, relays, grav-pads, and breakables. `FlightSuit` preserves PBR `normalMap`/`roughnessMap`/`aoMap` via cel `onBeforeCompile`.
- **Faceted Boss & Enemy Silhouettes (`game/src/enemies.js`)**: `buildBrute` (used by **Relay Warden** and **Gate Sentinel**) features beveled hexagonal chassis plates, angled shoulder pauldrons, collar guards, and a faceted core housing collar.
- **Stepped Pose Timing & Holstering (`game/src/wayfinder.js`, `game/src/avatar.js`)**: Optional 12fps stepped pose interpolation (`stepped12`) and `holstered: true` support during non-combat cutscenes (`Sabre` sheathed).
- **Comic VFX (`game/src/effects.js`)**: Replaces cube scatter with instanced faceted inked shard debris, 2D inked comic smoke puffs (`DataTexture`), and expanding comic ink starburst rings (`starburst()`).

## Shared Gameplay & HUD Systems (`game/index.html`, `game/style.css`, `game/src/game.js`)

- **Combat Clarity & Readability**:
  - `run.spawnGraceT = 2.0` opening/wave hold-fire grace window.
  - `#reticleHeat` radial SVG heat gauge around `#crosshair`, automatic `-45` heat venting on Dash and energy pickups, and priority alert queue (`Boss > Overheat > Wave`) with upper-left slide-in `#waveBadge`.
  - `#hitArcLayer` directional crimson hit chevrons rotated to attacker azimuth, floating `"+30 HULL"` emerald heal popups, `"TARGET OBSTRUCTED"` lock feedback, `#meleePrompt` (`"CUT!"`) finisher cue (`<= 6m`), and `#enemyEdgeArrow` + radar pulse when `<= 2` hostiles remain.
- **Upper-Left Radio Comms & Live Choices**:
  - `#radioBox` anchored in the upper-left safe strip (`rgba(15,23,42,0.85)` slate backdrop, faction-colored portrait badge for Verrin, Jora, Cael, Lira, Astronomer, and Taro), priority-queued with `2×36` char formatting, bandpass squelch SFX, and `-7.5 dB` (`setRadioDuck`) audio auto-ducking (`game/src/audio.js`).
  - `#choiceHud` non-blocking dual-option badge synced with emerald/amber arena beacons (`zoneA`/`zoneB`), timeout auto-resolution (`defaultBranch`), and persistent `save.choices` tracking.
- **Hangar / Results Loop**: `#resultScreen` displays clean `formatRankBonus` (`"A-Rank Bonus: +180 Salvage"`), Max Combo, Slingshots, Story Branch outcome, a `#btnResShop` (`HANGAR UPGRADES`) CTA with `shopReturn` state, and routes `#btnNextMission` through `openBrief()`.
- **Boost / Race Gates & Flight HUD**: Concentric torus chevrons (`ring`, `boost`, `finish`), pulsing gravity wells, AI rival racers (`VEX`, `KAI`, `NYX`), convoy shield dome, cyan/gold auto-lock diamonds, and live race placement (`1ST/4`).
