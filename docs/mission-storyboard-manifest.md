# Orbital Frontier 3D — Storyboard & Asset Manifest

## Campaign Pacing (18 Missions)

| # | Title | Archetype | Biome | Flight / Ground Sequence |
|---|---|---|---|---|
| 01 | The Last Order | `INFILTRATION` | Nocturne Spires | Wave → North Gate → **Transit** (Dock Three Escape) |
| 02 | The Paper Glider | `GRAV RACE` | Sunstone Canyon | **Grav Race** (Sunstone Slingshot) → Wave → East Beacon |
| 03 | Sunstone Pass | `CONVOY ESCORT` | Sunstone Canyon | **Convoy Escort** (Atlas Run) → Defend Relay |
| 04 | The New Map | `BOSS` | Lumen Prism | Wave → Boss: Relay Warden |
| 05 | Broken Relay | `DOGFIGHT` | Nocturne Spires | Wave → **Dogfight** (Signal Intercept + Ace) → Reach Relay |
| 06 | The Unmarked Dead | `RESCUE` | Sunstone Canyon | Wave → Rescue 3 Shelters |
| 07 | The Hollow Gate | `BOSS` | Lumen Prism | Wave → Boss: Gate Sentinel |
| 08 | The Price of Loyalty | `BOSS + RACE` | Nocturne Spires | Wave → Boss: Warden Prime → **Grav Race** (Nocturne Breakout) |
| 09 | Beyond the Known Sky | `MOON TRANSIT` | Lumen Prism | Wave → **Transit** (Moon Slingshot) → Observatory |
| 10 | A City on Loan | `CONVOY EVAC` | Sunstone Canyon | **Convoy Escort** (Evac Corridor) → Defend Alpha → Defend Bravo |
| 11 | Three Roads | `DOGFIGHT` | Lumen Prism | **Dogfight** (Prism Intercept) → Boss: Convergence Warden |
| 12 | The Open Horizon | `ACT I FINALE` | Sunstone Canyon | Wave → Boss: The Hollow Warden |
| 13 | Blank Spots on the Chart | `GRAV RACE` | Lumen Prism | **Grav Race** (Crystal Grand Prix) → Spur Reach → Wave |
| 14 | The Choir Below | `SIEGE + BOSS` | Nocturne Spires | Wave → Defend Archive Relay → Boss: Choir Warden |
| 15 | Three Roads, Rebuilt | `HOMECOMING` | Sunstone Canyon | **Convoy Escort** (Homecoming) → Rescue → Boss: Roadkeeper |
| 16 | The Last Blank Spot | `RIFT DOGFIGHT` | Hollow Rift | **Dogfight** (Crimson Rift Screen) → Last Gate → Hollow Choir |
| 17 | When the Sky Falls In | `INCURSION` | Vale Incursion | Wreckage Wave → Reach Console → Defend Core (Surge) → S-9 Vayan |
| 18 | The Last Road | `FINALE` | Hollow Rift | Terrace Wave → Hollow Gate → Boss: The Hollow Warden |

## Flight Sector Biomes & Assets (`game/src/skyway.js`)

| Biome ID | Sector | Sky / Nebula | Obstacles | Gate Palette | Convoy Ship |
|---|---|---|---|---|---|
| `0` | Sunstone Canyon | Amber dusk / terracotta | Rough asteroids | Gold → Mint | `Freighter` |
| `1` | Nocturne Spires | Indigo night / violet | Basalt asteroids | Amber → Cyan | `Shuttle` |
| `2` | Lumen Prism | Teal nebula / biolum | Faceted crystals | Cyan → Gold | `Shuttle` |
| `3` | Vale Incursion | Storm blue / electric | Metallic debris | Electric Blue → Amber | `Freighter` |
| `4` | Hollow Rift | Crimson / molten gold | Rift monolith shards | Gold → Cyan | `Freighter` |

## New Shared Gameplay Assets

- **Boost / Race Gates**: Dual concentric torus chevrons with rotating inner rings (`ring`, `boost`, `finish`).
- **Gravity Slingshot Wells**: Textured moons ringed by pulsing capture bands that flare bright yellow-white inside the slingshot band.
- **AI Rival Racers (`VEX`, `KAI`, `NYX`)**: `Nightjar`, `Wisp`, and `Firewing` hulls with color-coded engine plumes & stun shake.
- **Convoy Escort Shield**: Wireframe pulsing spherical shield dome synced to convoy HP ratio.
- **Auto-Lock HUD**: Cyan auto-lock diamond (arena & flight), gold spinning hard-lock reticle, missile ready indicator, and live race position (`1ST/4`).
