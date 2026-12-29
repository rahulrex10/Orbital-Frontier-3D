# Shattered Orbit — current playable candidate coverage

**Snapshot: v016**, exact tested local commit `18182780fd196258ba72397249c6fb774b335283`. 267/267 independent Node tests + stock suite passed. 18 original source missions remain; 17 missions have additional optional engine hooks, not 18 fully redesigned missions. No Android APK/browser/device benchmark or GitHub push. All features are default-off and source rewards/flags remain unchanged.

[Source archive]([private archive reference omitted]) · [Web/lab]([private archive reference omitted]) · [Independent QA]([private archive reference omitted])

| Mission | What is integrated (optional) | What is *not* done |
|---|---|---|
| M01 | Dock Three alignment/latch | Original transit not replaced |
| M02 | Canyon reach + paper glider | Stock reach remains |
| M03 | Convoy approach + relay preview | Actual choice/defend unchanged |
| M04 | Standalone only | No source-safe prephase |
| M05 | Anomaly safe passage/rescue | Dogfight unchanged; on-foot not installed |
| M06 | Shelter survey/guide marker | No physical carrying |
| M07 | Post-Gate Sentinel ring interaction | No new boss victory |
| M08 | Bike fork/track + boarding cursor/dawn | No full character mounting/IK |
| M09 | Terrace walk/map/Astronomer | No real touchdown |
| M10 | Passenger transfer miniature plan | No driving/boarding animation |
| M11 | Rock ledges + scripted hops/jet | No free-flight or new boss combat |
| M12 | Dry/wet channel switches | No water sim/player traversal |
| M13 | Grav-car S-bend/drift | No AI/swept body collisions; chart separate |
| M14 | Upper/lower stair route + Verrin walking | No free roam, NPC rescue or fight |
| M15 | Workshop inspect/repair miniature | No physical upgrade/chase |
| M16 | Mirror gates + echo/route cursor | Stock dogfight and boss remain |
| M17 | Post-Vayan core/evacuation markers | No physical running/collapse sim |
| M18 | Post-victory hopeful finale | No final boss replacement/free departure |

**Next:** M04 source-safe entry and physical layout; then browser/Android tests, real controls and frame-time profiling. No claim of complete reworked campaign. All pending gameplay depth remains explicitly documented in the JSON/CSV and earlier master guide.
