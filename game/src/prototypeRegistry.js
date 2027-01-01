/* Single candidate feature registry. Current default and legacy save semantics are intentionally unchanged.
 * Runtime adapters are explicitly enabled only via query flags. Staged modules are never selected
 * as live game modes; their independent module/test harness has no authority over campaign state. */
const id=(missionIndex,phaseIndex)=>Number.isInteger(missionIndex)&&missionIndex>=0&&missionIndex<18&&Number.isInteger(phaseIndex)&&phaseIndex>=0 ? Object.freeze({mission:'M'+String(missionIndex+1).padStart(2,'0'),canonical:'M'+String(missionIndex+1).padStart(2,'0')+'.C'+String(phaseIndex+1).padStart(2,'0'),indexAlias:'M'+String(missionIndex+1).padStart(2,'0')+'.P'+String(phaseIndex).padStart(2,'0')}) : null;
const flags=search=>new URLSearchParams(search||'');
export const PROTOTYPES=Object.freeze({
 m02Canyon:Object.freeze({mode:'runtime-opt-in',flag:'m02Canyon',phase:'M02.C03',type:'reach',assets:['m02_sunstone_scene.glb','m02_sunstone_collisions.glb','m02_asset_manifest.json'],module:'m02Canyon.js'}),
 m02Glider:Object.freeze({mode:'runtime-opt-in',flag:'m02Glider',requires:'m02Canyon',phase:'M02.C03',type:'reach',assets:['glider_route_addendum.json','m02_glider_extension_visual_v002.glb','m02_glider_extension_collision_v002.glb'],module:'m02GliderMode.js'}),
 m02Terrace:Object.freeze({mode:'runtime-opt-in',flag:'m02Terrace',preset:false,phase:'M02.C03',type:'physical-terrace-glider-prelude',assets:['m02_sunstone_scene.glb','m02_sunstone_collisions.glb','m02_asset_manifest.json','glider_route_addendum.json','m02_glider_extension_visual_v002.glb','m02_glider_extension_collision_v002.glb','Verrin_v002_PosePreview.glb','TaroVance_base_v001.glb'],module:'m02TerraceRuntime.js'}),
 m02QuietSurvey:Object.freeze({mode:'runtime-opt-in',flag:'m02QuietSurvey',requires:'m02Terrace',preset:false,phase:'M02.C02',type:'physical-quiet-survey-alternative',assets:['m02_sunstone_scene.glb','m02_sunstone_collisions.glb','m02_asset_manifest.json','glider_route_addendum.json','m02_glider_extension_visual_v002.glb','m02_glider_extension_collision_v002.glb','Verrin_v002_PosePreview.glb','TaroVance_base_v001.glb'],module:'m02TerraceRuntime.js'}),
 verrinHuman:Object.freeze({mode:'runtime-opt-in',flag:'verrinHuman',preset:false,phase:null,type:'atomic-human-visual-family',assets:['Verrin_v003_Base.glb','Verrin_v003_PosePreview.glb','Verrin_v003_Visual_Locomotion_v004.glb'],module:'verrinHumanFamily.js'}),
 verrinV002:Object.freeze({mode:'runtime-opt-in',flag:'verrinV002',phase:null,type:'boot-visual-only',assets:['Verrin_v002_Base.glb'],module:'verrinVisual.js'}),
 joraQuietExpression:Object.freeze({mode:'runtime-opt-in',flag:'joraQuietExpression',requires:'joraHumanV004',requiresAll:['joraVisualLab'],preset:false,phase:null,type:'named-cutscene-eye-expression-only',assets:['Jora_v004_Expression_Trial.glb'],module:'joraVisual.mjs'}),
 joraHumanV004:Object.freeze({mode:'runtime-opt-in',flag:'joraHumanV004',requires:'joraVisualLab',preset:false,phase:null,type:'cutscene-visual-revision',assets:['Jora_v004_Base.glb'],module:'joraVisual.mjs'}),
 joraVisualLab:Object.freeze({mode:'runtime-opt-in',flag:'joraVisualLab',phase:null,type:'cutscene-visual-only',assets:['Jora_v002_Base.glb'],module:'joraVisual.mjs'}),
 taroVisualLab:Object.freeze({mode:'runtime-opt-in',flag:'taroVisualLab',preset:false,phase:null,type:'adult-named-cutscene-native-wave',assets:['TaroVance_base_v001.glb'],module:'taroVisual.mjs'}),
 liraVisualLab:Object.freeze({mode:'runtime-opt-in',flag:'liraVisualLab',preset:false,phase:null,type:'named-cutscene-native-gesture',assets:['Lira_human_v002.glb'],module:'liraVisual.mjs'}),
 caelVisualLab:Object.freeze({mode:'runtime-opt-in',flag:'caelVisualLab',preset:false,phase:null,type:'cutscene-visual-only',assets:['Cael_base_v001.glb'],module:'caelVisual.mjs'}),
 kestrelVisual:Object.freeze({mode:'runtime-opt-in',flag:'kestrelVisual',preset:false,phase:null,type:'source-flight-visual-only',assets:['Kestrel_base_v001.glb'],module:'kestrelVisual.mjs'}),
 verrinRecoil:Object.freeze({mode:'runtime-opt-in',flag:'verrinRecoil',preset:false,phase:null,type:'accepted-hit-render-only',module:'verrinRecoil.mjs'}),
 combatFeel:Object.freeze({mode:'runtime-opt-in',flag:'combatFeel',phase:null,type:'ground-combat',module:'impactfeel.js'}),
 gridOverdrive:Object.freeze({mode:'runtime-opt-in',flag:'gridOverdrive',phase:null,preset:false,type:'open-world-district-circuit-arena',module:'gridOverdrive.js'}),
 missionLab:Object.freeze({mode:'runtime-opt-in',flag:'missionLab',phase:null,type:'in-memory-shadow-observer',module:'missionLabBridge.js'}),
 m01Dock:Object.freeze({mode:'runtime-opt-in',flag:'m01Dock',phase:'M01.C03',type:'crossing-prelude',assets:['m01_dock_station.glb','m01_dock_kestrel.glb'],module:'dockingRuntime.js'}),
 docking:Object.freeze({mode:'staged-test-only',phase:'M01.C03',module:'prototypes/docking/docking_state.mjs'}),
 m03GroundOperations:Object.freeze({mode:'runtime-opt-in',flag:'m03GroundOperations',preset:false,phase:'M03.C02',type:'native-ground-convoy-choice-consequences',assets:['m05_shuttle.glb','m05_freighter.glb','Basin_Civilian_Preview.glb','Sky_Civilian_Preview.glb'],module:'m03GroundOperations.js'}),
 m03Convoy:Object.freeze({mode:'runtime-opt-in',flag:'m03Convoy',phase:'M03.C01',type:'crossing-rehearsal',assets:['m03_convoy_scene.glb','m01_dock_kestrel.glb','m05_freighter.glb','m05_shuttle.glb'],module:'missionVariantRuntime.js'}),
 m16MirrorPursuit:Object.freeze({mode:'runtime-opt-in',flag:'m16MirrorPursuit',preset:false,phase:'M16.C01',type:'physical-mirror-pursuit',assets:['Kestrel_base_v001.glb','frontier-v2.glb','m13_m16_orbital_crystals_batched.glb','m05_freighter.glb'],module:'m16MirrorPursuit.js'}),
 m16Mirror:Object.freeze({mode:'runtime-opt-in',flag:'m16Mirror',phase:'M16.C01',type:'crossing-rehearsal',assets:['m13_m16_orbital_crystals_batched.glb','lumen_modular_kit.glb','RiftShip_base_v001.glb','m01_dock_kestrel.glb'],module:'missionVariantRuntime.js'}),
 m16ChoirEcho:Object.freeze({mode:'runtime-opt-in',flag:'m16ChoirEcho',preset:false,phase:'M16.C03',type:'native-movement-pattern-encounter',module:'m16ChoirRuntime.js'}),
 m16LastGate:Object.freeze({mode:'runtime-opt-in',flag:'m16LastGate',preset:false,phase:'M16.C02',type:'ground-reach-last-gate',assets:['m07_hollow_gate_scene.glb','m07_hollow_gate_collisions.glb','m13_m16_orbital_crystals_batched.glb','AlienAstronomer_base_v001.glb'],module:'m16LastGate.js'}),
 m04GateCalibration:Object.freeze({mode:'runtime-opt-in',flag:'m04GateCalibration',preset:false,phase:'M04.C01',type:'native-prism-gate-calibration',assets:['lumen_modular_kit.glb','m04_prism_gate_scene.glb','m04_prism_gate_collisions.glb'],module:'m04GateCalibration.js'}),
 m04Prelude:Object.freeze({mode:'runtime-opt-in',flag:'m04Prelude',phase:'M04.C01',type:'wave-prelude-causeway',assets:['lumen_asset_manifest.json','m04_prism_gate_scene.glb','m04_prism_gate_batched.glb','m04_prism_gate_collisions.glb','Verrin_v002_PosePreview.glb'],module:'m04Prelude.js'}),
 convoyChoice:Object.freeze({mode:'staged-test-only',phase:'M03.C02',module:'prototypes/convoy/mission-variants.mjs'}),
 m06Shelter:Object.freeze({mode:'runtime-opt-in',flag:'m06Shelter',phase:'M06.C02',type:'rescue-prelude-marker',assets:['m06_underbelly_named_scene.glb','m06_underbelly_collisions.glb'],module:'shelterDamRuntime.js'}),
 m06ShelterWalk:Object.freeze({mode:'runtime-opt-in',flag:'m06ShelterWalk',preset:false,phase:'M06.C02',type:'physical-rescue-prelude',assets:['m06_underbelly_named_scene.glb','m06_underbelly_collisions.glb','Verrin_v002_PosePreview.glb'],module:'m06ShelterWalk.js'}),
 m06ResidentRescue:Object.freeze({mode:'runtime-opt-in',flag:'m06ResidentRescue',requires:'m06ShelterWalk',requiresAll:['m06CivilianNative'],preset:false,phase:'M06.C02',type:'physical-three-resident-source-rescue',module:'m06ShelterWalk.js'}),
 m06CivilianNative:Object.freeze({mode:'runtime-opt-in',flag:'m06CivilianNative',requires:'m06ShelterWalk',preset:false,phase:'M06.C02',type:'native-civilian-quality',assets:['Basin_Civilian_Preview.glb','Sky_Civilian_Preview.glb'],module:'prototypes/shelter/native/m06NativeCrew.mjs'}),
 m12TerraceSurvey:Object.freeze({mode:'runtime-opt-in',flag:'m12TerraceSurvey',preset:false,phase:'M12.C01',type:'native-dry-conduit-survey',assets:['m02_sunstone_modular_kit.glb','m12_dam_dry_named_scene.glb'],module:'m12TerraceSurvey.js'}),
 m12PeacefulFarewell:Object.freeze({mode:'runtime-opt-in',flag:'m12PeacefulFarewell',requiresAll:['m12Dam','m12Physical'],preset:false,phase:'M12.C02',type:'physical-peaceful-farewell-alternative',assets:['Verrin_v002_PosePreview.glb','Verrin_v003_PosePreview.glb','m12_dam_dry_named_scene.glb','m12_dam_dry_collisions.glb','m12_dam_wet_named_scene.glb','m12_dam_wet_collisions.glb','Jora_v004_Base.glb','TaroVance_base_v001.glb','m02_sunstone_scene.glb'],module:'m12PeacefulFarewell.js'}),
 m12Physical:Object.freeze({mode:'runtime-opt-in',flag:'m12Physical',requires:'m12Dam',preset:false,phase:'M12.C02',type:'physical-water-restoration-prelude',assets:['Verrin_v002_PosePreview.glb','Verrin_v003_PosePreview.glb','m12_dam_dry_named_scene.glb','m12_dam_dry_collisions.glb','m12_dam_wet_named_scene.glb','m12_dam_wet_collisions.glb'],module:'prototypes/shelter/runtime/m12PhysicalHost.mjs'}),
 m12Dam:Object.freeze({mode:'runtime-opt-in',flag:'m12Dam',phase:'M12.C02',type:'boss-prelude-marker',assets:['m12_dam_dry_named_scene.glb','m12_dam_dry_collisions.glb','m12_dam_wet_named_scene.glb','m12_dam_wet_collisions.glb'],module:'shelterDamRuntime.js'}),
 shelter:Object.freeze({mode:'staged-test-only',phase:'M06.C02',module:'prototypes/shelter/shelter_dam.mjs'}),
 damRestore:Object.freeze({mode:'staged-test-only',phase:'M12.C02',module:'prototypes/shelter/shelter_dam.mjs'}),
 mirrorAce:Object.freeze({mode:'staged-test-only',phase:'M16.C01',module:'prototypes/convoy/mission-variants.mjs'}),
 cameraPolicy:Object.freeze({mode:'staged-test-only',phase:null,module:'prototypes/camera/camera_policy.mjs'}),
 missionState:Object.freeze({mode:'staged-test-only',phase:null,module:'prototypes/mission/mission_state.mjs'}),
 m09QuietDiscovery:Object.freeze({mode:'runtime-opt-in',flag:'m09QuietDiscovery',preset:false,phase:'M09.C01',type:'quiet-discovery-approach',assets:['m09_lumen_observatory_scene.glb','m09_lumen_observatory_batched.glb','m09_lumen_observatory_collisions.glb','m09_arrival_visual_v002.glb','m09_arrival_collision_v002.glb','lumen_asset_manifest.json','m09_arrival_addendum.json','lumen_modular_kit.glb'],module:'m09QuietDiscovery.js'}),
 m09Observatory:Object.freeze({mode:'runtime-opt-in',flag:'m09Observatory',phase:'M09.C03',type:'reach',assets:['m09_lumen_observatory_scene.glb','m09_lumen_observatory_batched.glb','m09_lumen_observatory_collisions.glb','m09_arrival_visual_v002.glb','m09_arrival_collision_v002.glb','lumen_asset_manifest.json','m09_arrival_addendum.json','lumen_modular_kit.glb'],module:'m09Observatory.js'}),
 m05Anomaly:Object.freeze({mode:'runtime-opt-in',flag:'m05Anomaly',phase:'M05.C02',type:'crossing-prelude',assets:['m05_relay_anomaly.glb','m05_safe_boundary.glb','m01_dock_kestrel.glb','m05_freighter.glb','m05_shuttle.glb'],module:'anomalyRuntime.js'}),
 anomalyFlight:Object.freeze({mode:'staged-test-only',phase:'M05.C02',module:'prototypes/anomaly/anomaly-flight.mjs'}),
 m07Distribution:Object.freeze({mode:'runtime-opt-in',flag:'m07Distribution',requires:'m07Resonance',preset:false,phase:'M07.C02',type:'physical-distribution-restraint',assets:['m07_hollow_gate_scene.glb','m07_hollow_gate_collisions.glb','Verrin_v002_PosePreview.glb','Verrin_v003_PosePreview.glb'],module:'m07Distribution.js'}),
 m07ResonanceFx:Object.freeze({mode:'runtime-opt-in',flag:'m07ResonanceFx',requires:'m07Resonance',preset:false,phase:'M07.C02',type:'native-decorative-lock-cue',assets:[],module:'prototypes/encounter/effects/m07ResonanceFx.mjs'}),
 m07Resonance:Object.freeze({mode:'runtime-opt-in',flag:'m07Resonance',phase:'M07.C02',type:'post-source-boss',assets:['m07_hollow_gate_scene.glb','m07_hollow_gate_collisions.glb'],module:'finalEncounterRuntime.js'}),
 m17Incursion:Object.freeze({mode:'runtime-opt-in',flag:'m17Incursion',phase:'M17.C04',type:'post-source-boss-route-markers',assets:['m17_vale_prime_scene.glb','m17_vale_prime_collisions.glb'],module:'finalEncounterRuntime.js'}),
 m17CoreStabilization:Object.freeze({mode:'runtime-opt-in',flag:'m17CoreStabilization',preset:false,phase:'M17.C02',type:'physical-core-service-channels',assets:['m17_vale_prime_scene.glb','m17_vale_prime_collisions.glb','Verrin_v002_PosePreview.glb','Verrin_v003_PosePreview.glb'],module:'m17CoreStabilization.js'}),
 escortRelay:Object.freeze({mode:'runtime-opt-in',flag:'escortRelay',preset:false,phase:'M03.C01/M10.C01',type:'convoy-relay-guidance',assets:[],module:'escortRelay.js'}),
 m09SurveyFlyby:Object.freeze({mode:'runtime-opt-in',flag:'m09SurveyFlyby',preset:false,phase:'M09.C02',type:'moon-survey-flyby',assets:[],module:'moonSurveyRuntime.js'}),
 m17Escape:Object.freeze({mode:'runtime-opt-in',flag:'m17Escape',preset:false,phase:'M17.C04',type:'post-source-boss-collision-escape',assets:['m17_vale_prime_scene.glb','m17_vale_prime_collisions.glb','Verrin_v002_PosePreview.glb','Verrin_v003_PosePreview.glb','Kestrel_base_v001.glb','m05_shuttle.glb'],module:'m17EscapeRuntime.js'}),
 resonance:Object.freeze({mode:'staged-test-only',phase:'M07.C02',module:'prototypes/encounter/encounter_state.mjs'}),
 m08StationAccess:Object.freeze({mode:'runtime-opt-in',flag:'m08StationAccess',preset:false,phase:'M08.C01',type:'native-station-security-access',assets:['M08_meridian_modular_kit.glb','m01_dock_station.glb','m01_dock_kestrel.glb','lumen_modular_kit.glb'],module:'m08StationAccess.js'}),
 m08Hoverbike:Object.freeze({mode:'runtime-opt-in',flag:'m08Hoverbike',requires:'m08Bike',preset:false,phase:'M08.C03',type:'physical-hoverbike-boarding',assets:['M08_AethelMagBike_base.glb','M08_meridian_modular_kit.glb','m01_dock_kestrel.glb','Verrin_v002_PosePreview.glb','Verrin_v003_PosePreview.glb'],module:'m08Hoverbike.js'}),
 m08Bike:Object.freeze({mode:'runtime-opt-in',flag:'m08Bike',phase:'M08.C03',type:'crossing-prelude',assets:['M08_AethelMagBike_base.glb','M08_meridian_modular_kit.glb','m01_dock_kestrel.glb'],module:'loyaltyRuntime.js'}),
 bike:Object.freeze({mode:'staged-test-only',phase:'M08.C03',module:'prototypes/vehicle/vehicle-controls.mjs'}),
 m13BinarySurvey:Object.freeze({mode:'runtime-opt-in',flag:'m13BinarySurvey',requires:'m13Chart',preset:false,phase:'M13.C03',type:'native-binary-moon-survey',assets:['m13_spur_visual.glb','foundry.glb','frontier-v2.glb'],module:'chapterFlight.js'}),
 m13Chart:Object.freeze({mode:'runtime-opt-in',flag:'m13Chart',preset:false,phase:'M13.C02',type:'ground-reach-chart-spur',assets:['m13_spur_visual.glb','m13_spur_collisions.glb','m13_spur_manifest.json'],module:'m13Chart.js'}),
 m05Pursuit:Object.freeze({mode:'runtime-opt-in',flag:'m05Pursuit',preset:false,phase:'M05.C02',type:'physical-market-witness-pursuit',assets:['meridian_asset_manifest.json','meridian_contact_validation.json','meridian_mobile_batched.glb','meridian_collision_proxies.glb','m05_archive_trim_additive_colliders.glb','route_extension_manifest.json','route_extension_validation.json','Sky_Civilian_Preview.glb','Verrin_v002_PosePreview.glb','Verrin_v003_PosePreview.glb'],module:'m05Pursuit.js'}),
 m05ArchiveWalk:Object.freeze({mode:'runtime-opt-in',flag:'m05ArchiveWalk',preset:false,phase:'M05.C01',type:'wave-prelude-archive-route',assets:['meridian_asset_manifest.json','meridian_contact_validation.json','meridian_mobile_batched.glb','meridian_collision_proxies.glb','m05_archive_trim_additive_colliders.glb','route_extension_manifest.json','route_extension_validation.json','Verrin_v002_PosePreview.glb'],module:'onfootRuntime.js'}),
 choirMovement:Object.freeze({mode:'runtime-opt-in',flag:'choirMovement',requires:'choirHop',requiresAll:['onfootRoute'],preset:false,phase:'M14.C01',type:'authored-route-locomotion',assets:['Verrin_v004_Locomotion.glb'],module:'onfootRuntime.js'}),
 choirHop:Object.freeze({mode:'runtime-opt-in',flag:'choirHop',requires:'onfootRoute',preset:false,phase:'M14.C01',type:'bounded-upper-hop-visual',assets:['Verrin_v003_HopAir.glb'],module:'onfootRuntime.js'}),
 m14WorkerRescue:Object.freeze({mode:'runtime-opt-in',flag:'m14WorkerRescue',preset:false,phase:'M14.C01',type:'native-worker-guide',assets:['Basin_Civilian_Preview.glb','m14_choir_below_batched_scene.glb','m14_choir_below_collisions.glb','m14_choir_lower_route_additive_visual.glb','m14_choir_lower_route_additive_colliders.glb'],module:'m14WorkerRescue.js'}),
 m14RelayPulse:Object.freeze({mode:'runtime-opt-in',flag:'m14RelayPulse',preset:false,phase:'M14.C02',type:'native-relay-rhythm',assets:['m14_choir_below_batched_scene.glb','m14_choir_below_collisions.glb','m14_choir_lower_route_additive_visual.glb','m14_choir_lower_route_additive_colliders.glb'],module:'m14RelayPulse.js'}),
 onfootRoute:Object.freeze({mode:'runtime-opt-in',flag:'onfootRoute',phase:'M14.C01',type:'wave-prelude-path-follow',assets:['m14_choir_below_batched_scene.glb','m14_choir_below_collisions.glb','m14_choir_lower_route_additive_visual.glb','m14_choir_lower_route_additive_colliders.glb','environment_catalog.json','collision_path_qa.json','route_extension_manifest.json','route_extension_validation.json','Verrin_v002_PosePreview.glb'],module:'onfootRuntime.js'}),
 m15CommunityRecovery:Object.freeze({mode:'runtime-opt-in',flag:'m15CommunityRecovery',requires:'m15Community',preset:false,phase:'M15.C02',type:'physical-community-source-completion',assets:['Lira_human_v002.glb','TaroVance_base_v001.glb'],module:'m15CommunityRuntime.js'}),
 m15CabinClosure:Object.freeze({mode:'runtime-opt-in',flag:'m15CabinClosure',preset:false,phase:'M15.C03',type:'native-quiet-cabin-departure',assets:['Lira_human_v002.glb','TaroVance_base_v001.glb','Kestrel_base_v001.glb','m02_sunstone_scene.glb','BasinRescueRover_base.glb'],module:'m15CabinClosure.js'}),
 m15Community:Object.freeze({mode:'runtime-opt-in',flag:'m15Community',preset:false,phase:'M15.C02',type:'physical-community-prelude',assets:['m15_restored_community_named_scene.glb','m15_restored_community_scene.glb','m15_restored_community_collisions.glb','BasinRescueRover_base.glb','Kestrel_base_v001.glb','FinKit_base_v001.glb','Plating_base_v001.glb','FluxCell_base_v001.glb','Verrin_v002_PosePreview.glb'],module:'m15CommunityRuntime.js'}),
 m10EvacFlight:Object.freeze({mode:'runtime-opt-in',flag:'m10EvacFlight',requires:'m10RoverDrive',preset:false,phase:'M10.C01',type:'physical-three-freighter-airlift',assets:['Kestrel_base_v001.glb','m05_freighter.glb','meridian_mobile_batched.glb'],module:'m10EvacFlight.js'}),
 m10RoverDrive:Object.freeze({mode:'runtime-opt-in',flag:'m10RoverDrive',preset:false,phase:'M10.C01',type:'physical-evacuation-prelude',assets:['meridian_assembled_scene.glb','meridian_mobile_batched.glb','meridian_collision_proxies.glb','BasinRescueRover_base.glb','BasinRescueRover_collision.glb','Verrin_v002_PosePreview.glb','Basin_Civilian_Preview.glb','Sky_Civilian_Preview.glb'],module:'m10RoverDrive.js'}),
 roverWorkshopLab:Object.freeze({mode:'runtime-opt-in',flag:'roverWorkshopLab',phase:'M10.C01/M15.C02',type:'local-miniature-prelude',assets:['meridian_assembled_scene.glb','meridian_mobile_batched.glb','meridian_collision_proxies.glb','BasinRescueRover_base.glb','BasinRescueRover_collision.glb','m15_restored_community_named_scene.glb','m15_restored_community_scene.glb','m15_restored_community_collisions.glb','Kestrel_base_v001.glb','FinKit_base_v001.glb','Plating_base_v001.glb','TwinBoost_base_v001.glb','FluxCell_base_v001.glb','Railguns_SocketCover_base_v001.glb','MissileRack_SocketCover_base_v001.glb'],module:'roverWorkshopRuntime.js'}),
 rover:Object.freeze({mode:'staged-test-only',phase:'M10.C02',module:'prototypes/vehicle/vehicle-controls.mjs'}),
 m11PrismRelay:Object.freeze({mode:'runtime-opt-in',flag:'m11PrismRelay',preset:false,phase:'M11.C01',type:'physical-prism-relay-intercept',assets:['Kestrel_base_v001.glb','frontier-v2.glb','masswright_orbit_stones.glb','orbital_m11_mobile_v003.glb'],module:'m11PrismRelay.js'}),
 masswrightRoute:Object.freeze({mode:'runtime-opt-in',flag:'masswrightRoute',phase:'M11.C02',type:'boss-prelude',assets:['Verrin_v002_PosePreview.glb','masswright_character_base.glb','masswright_character_manifest.json','masswright_orbit_stones.glb','orbital_asset_manifest.json','orbital_collision_proxies.glb','orbital_m11_mobile.glb'],module:'masswrightRuntime.js'}),
 m11MasswrightResolve:Object.freeze({mode:'runtime-opt-in',flag:'m11MasswrightResolve',requires:'masswrightRoute',preset:false,phase:'M11.C02',type:'physical-anchor-nonlethal-resolution',assets:['Verrin_v002_PosePreview.glb','masswright_character_base.glb','masswright_character_manifest.json','masswright_orbit_stones.glb','orbital_asset_manifest.json','orbital_collision_proxies.glb','orbital_m11_mobile.glb'],module:'masswrightRuntime.js'}),
 masswright:Object.freeze({mode:'staged-test-only',phase:'M11.C02',module:'prototypes/masswright/masswright-traversal.mjs'}),
 m13NativeCarRace:Object.freeze({mode:'runtime-opt-in',flag:'m13NativeCarRace',requires:'gravCarRoute',preset:false,phase:'M13.C01',type:'physical-native-race',assets:['M13_AethelGravCar_base.glb','M13_AethelGravCar_collision.glb','M13_orbital_vehicle_manifest.json','M08_meridian_modular_kit.glb'],module:'m13CarRace.js'}),
 gravCarRoute:Object.freeze({mode:'runtime-opt-in',flag:'gravCarRoute',phase:'M13.C01',type:'crossing-prelude',assets:['M13_AethelGravCar_base.glb','M13_AethelGravCar_collision.glb','M13_orbital_vehicle_manifest.json','M08_meridian_modular_kit.glb'],module:'gravCarRuntime.js'}),
 car:Object.freeze({mode:'staged-test-only',phase:'M13.C01',module:'prototypes/vehicle/vehicle-controls.mjs'}),
 m18Nonlethal:Object.freeze({mode:'runtime-opt-in',flag:'m18Nonlethal',requiresAll:['m18Finale','m18FinaleWalk'],preset:false,phase:'M18.C03',type:'physical-alternate-resolution',assets:['GliderChild_base_v001.glb','Harmonic_Sovereign_Base.glb','m02_sunstone_modular_kit.glb','m18_wayfinder_collisions.glb','m18_wayfinder_scene.glb','Verrin_v002_PosePreview.glb'],module:'m18FinaleWalk.js'}),
 m18FinaleWalk:Object.freeze({mode:'runtime-opt-in',flag:'m18FinaleWalk',requires:'m18Finale',preset:false,phase:'M18.C03',type:'post-source-physical-wayfinder',assets:['GliderChild_base_v001.glb','Harmonic_Sovereign_Base.glb','m02_sunstone_modular_kit.glb','m18_wayfinder_collisions.glb','m18_wayfinder_scene.glb','Verrin_v002_PosePreview.glb'],module:'m18FinaleWalk.js'}),
 m18Finale:Object.freeze({mode:'runtime-opt-in',flag:'m18Finale',phase:'M18.C03',type:'post-source-victory',assets:['GliderChild_base_v001.glb','Harmonic_Sovereign_Base.glb','m02_sunstone_modular_kit.glb','m18_wayfinder_collisions.glb','m18_wayfinder_scene.glb'],module:'finalePostRuntime.js'}),
 incursionEscape:Object.freeze({mode:'staged-test-only',phase:'M17.C04',module:'prototypes/encounter/encounter_state.mjs'}),
});
/** A one-click local review preset. Explicit per-flag query values always win.
 * No diagnostic observer or storage authority is enabled by this preset. */
export const PREVIEW_FLAG='shatteredOrbitPreview';
export const PREVIEW_FLAGS=Object.freeze(['m01Dock','m02Canyon','m02Glider','m03Convoy','m04Prelude','m05Anomaly','m06Shelter','m07Resonance','m08Bike','m09Observatory','roverWorkshopLab','masswrightRoute','m12Dam','gravCarRoute','onfootRoute','m16Mirror','m17Incursion','m18Finale','verrinV002','joraVisualLab','combatFeel']);
// Explicit accepted-profile candidate for ordinary campaign testing. Never grants QA
// access, changes localStorage, or derives the default set from the review preset.
export const CAMPAIGN_PROFILE='campaignProfile';
export const PRODUCTION_FLAGS=Object.freeze([
 'm01Dock','m02Canyon','m02Terrace','m02QuietSurvey','m03GroundOperations','m04GateCalibration','m05ArchiveWalk','m05Anomaly','m05Pursuit',
 'm06ShelterWalk','m06CivilianNative','m06ResidentRescue','m07Resonance','m07Distribution','m08StationAccess','m08Bike','m08Hoverbike',
 'm09QuietDiscovery','m09SurveyFlyby','m09Observatory','m10RoverDrive','m10EvacFlight','m11PrismRelay','masswrightRoute','m11MasswrightResolve',
 'm12TerraceSurvey','m12Dam','m12Physical','m12PeacefulFarewell','gravCarRoute','m13NativeCarRace','m13Chart','m13BinarySurvey','m14WorkerRescue','m14RelayPulse','onfootRoute','choirHop','choirMovement',
 'm15Community','m15CommunityRecovery','m16Mirror','m16MirrorPursuit','m16LastGate','m16ChoirEcho','m17CoreStabilization','m17Escape','m18Finale','m18FinaleWalk','m18Nonlethal',
 'verrinHuman','joraVisualLab','joraHumanV004','joraQuietExpression','liraVisualLab','taroVisualLab','caelVisualLab',
 'kestrelVisual','verrinRecoil','combatFeel','artV003','m13MaterialV002','escortRelay','chapterWorlds'
]);
export function productionCampaignEnabled(search=''){const q=flags(search);return q.get(CAMPAIGN_PROFILE)==='production'&&q.get('qaMissionSelect')!=='1';}
export function resolvePreviewSearch(search=''){
 const q=flags(search);
 if(productionCampaignEnabled(search)){
  for(const name of PRODUCTION_FLAGS)if(!q.has(name))q.set(name,'1');
  // Some individual owners read their direct query flags, so normalize disabled
  // dependency chains here as well as the registry gate. Explicit parent opt-out wins.
  let changed=true;while(changed){changed=false;for(const p of Object.values(PROTOTYPES)){
   if(p.mode!=='runtime-opt-in'||q.get(p.flag)!=='1')continue;
   const parents=[p.requires,...p.requiresAll||[]].filter(Boolean);
   if(parents.some(k=>q.get(k)!=='1')){q.set(p.flag,'0');changed=true;}
  }}
  return '?'+q.toString();
 }
 if(q.get(PREVIEW_FLAG)!=='1')return search;
 for(const name of PREVIEW_FLAGS)if(!q.has(name))q.set(name,'1');
 return '?'+q.toString();
}
export function sourcePhaseId(missionIndex,phaseIndex){return id(missionIndex,phaseIndex);}
// One bounded memo for the immutable boot query; never persist or expose params.
let lastRuntimeSearch,lastRuntimeParams;
export function enabledRuntimeFlag(key,search){const p=PROTOTYPES[key];if(p?.mode!=='runtime-opt-in')return false;
 const input=String(search??'');if(input!==lastRuntimeSearch){lastRuntimeSearch=input;lastRuntimeParams=flags(resolvePreviewSearch(input));}
 const q=lastRuntimeParams;return q.get(p.flag)==='1'&&(!p.requires||q.get(p.requires)==='1')&&(!p.requiresAll||p.requiresAll.every(k=>q.get(k)==='1'));
}
export function selectRuntimePhase(search,missionIndex,phaseIndex,type,assetReady){
 const current=id(missionIndex,phaseIndex);
 // Missing assets, incorrect phase, or wrong type always fall back to source game.
 if(current?.canonical===PROTOTYPES.m02Canyon.phase&&type==='reach'&&assetReady&&enabledRuntimeFlag('m02Canyon',search))return 'm02Canyon';
 return 'legacy';
}
