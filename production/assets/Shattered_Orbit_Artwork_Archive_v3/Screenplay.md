# Chapter: Campaign screenplay, mission architecture and recovery

**Shattered Orbit — The Hollow Gate | Proposed production revision**

This chapter translates the eighteen-mission visual atlas into an expandable narrative campaign. It preserves the authoritative implemented source at commit `cb443892f4c947bdf0bbefca613dbf1e9610ee4e`, version 0.7.0, while distinguishing the richer proposed gameplay. All new dialogue and events below belong to the proposed screenplay. Original game dialogue remains in `game/src/story.js`; no new stages should be described as implemented until they are independently playable and tested.

## 1. Continuity and narrative arrangement

- **M01 is the future breakaway, not a second mentorship.** It opens on the confrontation with Jora shortly before the escape from Dock Three. The docking/welcome imagery in the First Vector storyboard is a brief recollection: the same approach geometry and porch light originally represented safety and Jora's confidence in Verrin. It is seen again during the escape, when Verrin leaves independently with Lira. M02 explicitly returns to the earlier period. M08 catches up to M01, filling in the choice left unresolved by the opening. The escape itself need not be replayed verbatim.
- **M02–M08:** The initial mentor relationship is genuine, not a fabricated friendship. Jora initially encourages curiosity, gives Verrin the copper compass, and values his competence. When the new hierarchy makes her vulnerable, she compromises her own principles. Cael's proximity to leadership and preference for standardization intensify the conflict; he is responsible for his choices but is not the architect of every injustice.
- **M09–M12:** Verrin learns that the system is larger than Jora, Cael or any one city. He discovers the original three-road architecture, protects both settlements without submitting to his mentor, confronts the independent Masswright, and earns a peaceful first reconciliation.
- **M13–M18:** Discovering the Choir and rescuing Vale Prime turns a local grievance into a civilization-wide question. The uneasy alliance becomes a practical team. Verrin does not obtain freedom by becoming the new monopolist.
- **M11 Masswright:** A new independent, embodied gravity guardian who appears in the middle of the game. His orbital traversal encounter is not a disguised fight against the existing M17 antagonist.
- **M17 S-9 Vayan — The Skyshackle:** The existing magnetic ground-arena antagonist belongs here. Retain his identity, distinctive machine-priest silhouette and incursion continuity. Vayan's coercive mechanism appropriates the same underlying ancient forces, but he and the Masswright have distinct designs, motives and gameplay.
- **M12 and M18 Warden duplication:** Both source missions currently use a Hollow Warden. In the proposed narrative, M12 culminates in restoring the three-road distribution system at the fractured dam and a peaceful farewell; M18 alone resolves the ancient central guardian. The new design name Harmonic Sovereign is a proposed final identity for the source's Hollow Warden, not a separately implemented character.
- **Jora's pronouns:** Existing source M07 uses *she*. Preserve the established game canon; Verrin and Cael's pronouns and appearances should follow the approved original character material, without importing real-person characteristics.
- **Taro and the child:** The existing game gives the glider motif to Taro in earlier scenes and to `CHILD` in its conclusion. Treat Taro as the named young helper and the Glider Child as a distinct resident in the expanded canon. Use visual design and dialogue to make that distinction unmistakable. Taro introduces the problem of the glider; another child carrying the tradition closes the narrative.
- **The 02:14 evidence:** Maintain its precise timestamp. The emotional turn depends on proving that an earlier failed system and a later repaired system can both be real. A later success does not erase the earlier failure.
- **Copper compass:** An analog gift in M02; a tool for discovering omitted roads in M04; a trace reference reconnecting records in M05–M07; a field reference in M11; a harmless personal keepsake again in M18. It is not a magical key that solves obstacles without player agency.
- **Broken ring:** Seen as damaged infrastructure, then symbol of suppressed routes, then repaired by independent communities.
- **Paper glider:** A tiny problem Verrin solves because he cares, rather than because a superior demanded it. It recurs in the evacuation and returns in the final image.
- **Scope:** Optional discoveries, brief conversations and travel should breathe. Do not fill every silent scene with enemies or mandatory dialogue. Space-western intimacy comes from cargo docks at closing time, shared repairs, a small cabin window, and characters observing immense places from ordinary human scale.

## 2. Player-readable encounter convention

Each scene is authored as an identifiable phase, using `Mnn.phase-key` rather than only an array index. It enters with a clear objective, accepts a player input or discovery interaction, presents an authored turning point, and exits through a verified success/failure transition. Save the stable phase ID, meaningful choice flags, collected evidence IDs and rewarded milestone IDs.

A checkpoint retry restores the playable scene without replaying a completed cutscene or paying its reward twice. Cinematic control handovers preserve the player's direction and camera orientation whenever possible. Optional mistakes can alter a line of dialogue, a rescue tally or an alternate route, but should not halt the campaign.

The original repository asset names below are exact. New model names prefixed `P_` are **proposed production identifiers**, not GLBs already present in the game.

---

## 3. Expanded campaign

### M01 — The Last Order / First Vector

**Current source:** Nocturne infiltration, ground patrol wave, north gate and Dock Three three-ring transit.  
**Proposed identity:** A kinetic opening whose central mystery is why a trusted mentor is now obstructing Verrin.

**ARRIVAL — `M01.record`**  
Rain on the observatory terrace. A hand holds a timestamped segment in a glass data case; another hand asks for it back. The camera stays close to the table before widening to reveal Jora and Verrin. Give the player movement control before every fact has been explained. Objective: secure the copied log and reach a maintenance corridor.

> **Jora:** “Leave the original here. We can discuss it before the next shift.”  
> **Verrin:** “That would leave only your version outside this room.”  
> **Jora:** “I can still keep this from becoming your problem.”  
> **Verrin:** “It already is.”

**TURN — `M01.breakaway`**  
A patrol closes the main terrace. Use the elevated catwalk, choose cover, or briefly engage blockers. The objective is escape, not eliminating everyone. Lira activates an old amber dock light.

> **Lira, radio:** “The central ramp is closed. Look beneath the station.”  
> **Verrin:** “That rail still runs?”  
> **Lira:** “You repaired it. Follow it.”

**EXIT — `M01.docking`**  
Enter Kestrel continuously from the ramp. Align it with a moving capture collar, match the station's relative motion, then secure the latch. An optional brief memory of Jora's earlier warm welcome plays at matching camera framing. When the memory ends, present an assisted unlatch/departure. The remembered welcome and present escape must use different lighting and clearly different time captions.

> **Jora, memory:** “You brought the courier in without scraping a single plate.”  
> **Verrin, memory:** “It was slower than the simulation.”  
> **Jora:** “Real work usually is.”  
> **Lira, present:** “Clear. Don't follow the old flight plan.”  
> **Verrin:** “I don't have one anymore.”

**Assets:** Verrin/Vanguard, Jora, Lira, Kestrel, Citadel, MeridianRing, LanternPylon; `P_DockCollar`, `P_ObservatoryWetKit`, `P_LogCase`, `P_CockpitSeat`.  
**Recovery:** Lost approach restores to visible approach gate; failed alignment displays an assisted retry rather than returning to the beginning. Preserve the copied log.  
**Milestone:** Introduce ground navigation, boarding and docking. Use the camera match to lead into M02.

---

### M02 — The Paper Glider

**Current source:** Sunstone grav race, survey-crew patrol, east beacon delivery.  
**Proposed identity:** An earlier warm expedition, with exploration and small acts of kindness rather than a mandatory battle. This is the origin of the mentor relationship and an approved environment benchmark.

**ARRIVAL — `M02.canyon`**  
Caption: **Earlier — Sunstone Lower Terraces.** Kestrel crosses the skyline. Switch naturally to Verrin on a terrace with warm ochre stone, dark archways and turquoise irrigation channels. The player walks, observes, and learns the basic ledge movement. Taro sits on a railing holding a tightly folded glider.

> **Taro:** “It goes straight down.”  
> **Verrin:** “You folded it like something you didn't want to lose.”  
> **Taro:** “I don't.”  
> **Verrin:** “Let's give it somewhere to go.”

**TURN — `M02.retrieve`**  
Wind catches the glider before Taro reaches it. It lands on a lower bridge. Traverse two broad ledges, descend the terrace and cross a visible canal route; the optional upper path provides a wider canyon view. Help Taro correct the fold and return the glider. Allow the player to try the throw.

> **Verrin:** “Less weight here. Leave both wings open.”  
> **Taro:** “Is that how a ship works?”  
> **Verrin:** “Sometimes. The hard part is knowing what not to add.”

**EXIT — `M02.compass`**  
Jora arrives in ordinary clothes, proud that Verrin located the dead survey beacon before being asked. She offers a copper compass bearing three notches. It does not point to a single commanded direction; it helps identify alternative alignment paths.

> **Jora:** “I sent you to survey one terrace. You repaired the next one as well.”  
> **Verrin:** “They needed it.”  
> **Jora:** “Keep that instinct. And take this. Three notches, three ways home.”  
> **Taro:** “Look. It flies now.”

A short optional thermal flight or terrace overlook concludes the level; there is no mandated hostile wave.

**Assets:** Taro, Verrin/Vanguard, Jora, Kestrel, BlossomTree, LanternPylon; `P_CopperCompass`, `P_PaperGlider`, `P_CanyonArch`, `P_CanalEdge`, `P_TerraceBridge`, `P_MarketCanopy`.  
**Recovery:** A missed ledge respawns at the last safe platform; glider travel is deterministic and cannot be permanently lost.  
**Milestone:** Navigation curiosity, momentum-aware movement and exploration. No artificial upgrade gate.

---

### M03 — Sunstone Pass

**Current source:** Atlas convoy escort, relay defense and `ch03_shuttle` choice.  
**Proposed identity:** A practical technical problem becomes a moral decision.

**ARRIVAL — `M03.convoy`**  
Escorting a transport down a canyon, the player sees raiders and terrain obstacles. Begin with clear flight objectives, then identify a stalled civilian shuttle alongside the designated freighter.

> **Cael:** “Why are two entries pointing at the same relay?”  
> **Verrin:** “One's the older language. Five stations still need it.”  
> **Lira:** “Atlas is drifting. There's a shuttle beyond the bend — two aboard.”

**TURN — `M03.choice`**  
Present the existing flags explicitly:
- **Save stranded shuttle** → `saved_shuttle`.
- **Assist Atlas freighter** → `boosted_atlas`.

The route to the shuttle uses a recognizable gentle gravity-assist arc, with a longer safe bypass. Escorting Atlas provides a different traversal objective. Neither choice is made morally worthless or blocks completion.

> **Verrin, rescue route:** “I can get there without closing Atlas's lane. Tell them to hold.”  
> **Lira:** “Clear corridor left. You'll have one pass.”  
> **Verrin, Atlas route:** “Bring Atlas clear first. Relay the shuttle coordinates.”  
> **Lira:** “Copy. Local recovery dispatched.”

**EXIT — `M03.manifest`**  
The freighter and relay arrive; Taro's hand-written manifest differs from the official count in a small, easy-to-notice detail that pays off in M06.

> **Taro:** “Should I erase the extra name?”  
> **Verrin:** “Is the person extra, or is the form wrong?”  
> **Taro:** “I'll keep the name.”  
> **Jora:** “The whole route is online. Good work.”

**Assets:** Kestrel, Freighter, Shuttle, Wisp, Sunstone terrain, OrbitalGate; `P_ManifestLedger`, `P_CivilianOccupant`, `P_RelayTerminal`.  
**Recovery:** A missed gravity lane allows a safe detour; failure to escort restarts at the latest buoy. Persist the choice and its reward once.  
**Milestone:** First earned navigator/protector specialization opportunity.

---

### M04 — The New Map

**Current source:** Lumen Prism sentry wave and Relay Warden; `ch04_chart`.  
**Proposed identity:** A structural puzzle exposes what a new standard has erased.

**ARRIVAL — `M04.portal`**  
A suspended bronze ring spans a luminous prism valley. The new chart shows a straight controlled lane; the old compass needle repeatedly tilts toward a secondary opening. Use two viewpoints to compare charts. Allow the player to inspect an old beacon rather than explain it in a long cutscene.

> **Jora:** “Cael handles assignments now. His chart is the new standard.”  
> **Verrin:** “This line ends here. The stations don't.”  
> **Cael:** “The new chart is cleaner.”  
> **Verrin:** “That's not the same as complete.”

**TURN — `M04.branch`**  
Choose `kept_old_branch` or `locked_standard`. Either produces playable consequences: the old branch gives a narrow alternate geometric route; the standard route remains controlled but loses alternate maneuver space. The old gate guardian responds to the mismatch. Its opening timing is visible on the actual ring.

**EXIT — `M04.guardian`**  
Move through alternating safe gaps while maintaining the selected route. Reuse the Relay Warden for a short encounter if needed, but the real objective is to establish passage.

> **Lira:** “The guardian never changed its instruction.”  
> **Verrin:** “We changed the road beneath it.”  
> **Cael:** “The migration goes ahead.”  
> **Verrin:** “Then keep the previous chart where people can see it.”

**Assets:** OrbitalGate, MeridianRing, EquatorRing, PolarRing, Kestrel, existing brute rig, SkyTower; `P_OldRouteBeacon`, `P_PrismPortalSegments`, `P_RouteChart`.  
**Recovery:** An interrupted passage reopens the previous safe gate. Timeout defaults to a documented choice flag.  
**Milestone:** Reading environmental communication and recognizing alternate routes.

---

### M05 — Broken Relay

**Current source:** Archive sentries, interceptor dogfight, archive relay reach; `ch05_timestamp`.  
**Proposed identity:** The technical dispute becomes an investigation and a social confrontation.

**ARRIVAL — `M05.intercept`**  
Follow a relay distress signal. During a short protective flight or ground encounter, recover the earlier failure timestamp **02:14**. Compare it with a later healthy record.

> **Cael:** “The response is valid. Look at the relay.”  
> **Verrin:** “It's valid now. My copy is stamped zero-two-fourteen.”  
> **Jora:** “Not in front of the fleet.”  
> **Verrin:** “Then where should the earlier failure exist?”

**TURN — `M05.pursuit`**  
A witness carrying an original relay copy runs through Meridian's dark market. On-foot pursuit includes visible market turns, low railing vaults, a service stair and a fork. Losing line of sight opens a trail of dropped relay seals, not instant failure. A final quiet evidence interaction allows `broadcast_raw` or `sealed_vault`. Preserve the original flag semantics.

> **Witness:** “They asked everyone to return the old instruments.”  
> **Verrin:** “Did someone ask what they measured?”  
> **Witness:** “No one asked me.”

**EXIT — `M05.council`**  
Verrin shows two logs side by side. Jora publicly sides with the migration, not by disproving the first log but by redirecting the discussion toward hierarchy. The room falls silent.

> **Jora:** “Both reports can be right. We can't stop everything tonight.”  
> **Verrin:** “I didn't ask you to stop everything. I asked you to keep both.”  
> **Cael:** “You can submit the proper record tomorrow.”  
> **Verrin:** “This is the proper record.”

**Assets:** Verrin, Jora, Cael, Lira, Wisp, Kestrel, VXShip, LanternPylon, Lockbox; `P_MeridianMarket`, `P_Witness`, `P_ArchiveTerminal`, `P_DataSeal`, `P_ServiceHatch`.  
**Recovery:** Witness movement pauses logically at recovery landmarks; a lost optional interception reduces salvage only. Evidence remains retrievable.  
**Milestone:** Running, vaulting, investigation and evidence handling, distinct from combat.

---

### M06 — The Unmarked Dead

**Current source:** Clear terrace guards and rescue three shelters.  
**Proposed identity:** Human consequences of an incomplete system record.

**ARRIVAL — `M06.underbelly`**  
Walk into the lower industrial terraces. Pipes, suspended gantries and abandoned cargo contrast with the floating city's clean chart. The official loss count does not include lower-sector residents.

> **Lira:** “You thought the interference started here.”  
> **Verrin:** “I thought someone was damaging the gate.”  
> **Lira:** “Someone was. You were just looking in the wrong direction.”

**TURN — `M06.rescue`**  
Locate an injured service pilot beside a crushed container. Retrieve a small paper glider from debris; he carries it for someone waiting at Shelter Bravo. Use three recognizable shelter markers and a rescue-carry interaction in at least one segment. Inspect the wreckage; the copper compass agrees with the obsolete route markers.

> **Pilot:** “The upper log says our shift ended.”  
> **Verrin:** “Did it?”  
> **Pilot:** “We're still here, aren't we?”

**EXIT — `M06.ledger`**  
Three shelters are located. Taro's earlier manifest becomes a key supporting discrepancy. Lira reads names into the player journal; do not reduce the people to floating achievement numbers.

> **Lira:** “All three shelters. Every name we found is here.”  
> **Verrin:** “Leave them on the page.”  
> **Lira:** “I wasn't planning to erase them.”

**Assets:** Verrin, Lira, Lockbox, Shuttle, LanternPylon; `P_InjuredPilot`, `P_ShelterKit`, `P_DamagedServiceGantry`, `P_PaperGlider`, `P_ManifestLedger`.  
**Recovery:** A damaged route opens a lower gantry alternative; a carried NPC resets at the most recent shelter. Optional evidence cannot disappear permanently.  
**Milestone:** Human care and exploration. Introduce practical protector abilities.

---

### M07 — The Hollow Gate

**Current source:** Copper chamber attack wave and Gate Sentinel.  
**Proposed identity:** The major revelation is architectural, visual and political.

**ARRIVAL — `M07.distribution`**  
Enter an enormous inverted ring nave. The gate's structure is mirrored by luminous conduits on the valley floor. Reassemble the three indicator channels; the route diagram becomes readable without a wall of exposition.

> **Verrin:** “I spent months thinking this was a defense system.”  
> **Lira:** “Read the arrows.”  
> **Verrin:** “They're not pointing out.”  
> **Lira:** “They're pointing up. From the terraces into the city.”

**TURN — `M07.resonance`**  
Traverse three ring platforms while adjusting the fictional resonance channels. The old emergency diversion was prolonged into a permanent burden. A Gate Sentinel attempts to restore the commanded configuration. Let the player divert it into a rest state or temporarily disable it while completing the objective.

> **Verrin:** “The first diversion saved the upper city.”  
> **Lira:** “The renewal was signed after it stabilized.”  
> **Verrin:** “Who signed it?”  
> **Lira:** “Jora.”

**EXIT — `M07.silence`**  
The ring goes silent, revealing the original balanced distribution. Do not imply the entire crisis is already solved; the player has discovered the proof and a possible alternative.

> **Verrin:** “She knew the other road existed.”  
> **Lira:** “We still have to make it usable.”

**Assets:** Heart, MeridianRing, EquatorRing, PolarRing, Citadel, Gate Sentinel/brute rig, Verrin, Lira; `P_DistributionMap`, `P_ResonanceConsole`, `P_SiphonChannels`.  
**Recovery:** Retain validated channels when the player falls or fails an adjoining platform sequence.  
**Milestone:** Controlled use of fictional gravity effects and a new approach to conflict: understand before destroy.

---

### M08 — The Price of Loyalty

**Current source:** Observatory guards, Warden Prime and Nocturne ship grav race.  
**Proposed identity:** The actual decision to leave. Original orbital hoverbike chase, boarding and departure.

**ARRIVAL — `M08.offer`**  
The luxury of the upper hangar makes the offer tangible: a separate office, unrestricted access and a future if Verrin returns to the chain of command.

> **Jora:** “I did read your original record. You were right about the time.”  
> **Verrin:** “Then publish it beside the other one.”  
> **Jora:** “Stay. You can manage the upper deck.”  
> **Verrin:** “And the next person with an earlier record?”  
> **Jora:** “I'll protect you.”  
> **Verrin:** “That isn't what I asked.”

The final exchange matches M01's opening. Preserve the idea that Jora wants to retain control and believes she is keeping everyone safe; she is not simply cruel.

**TURN — `M08.bike`**  
Ride an original ivory/copper hoverbike along a bounded orbital station track. Thin pale-cyan trail communicates movement; the surrounding planet and station supports establish physical geography. Include two cornering lessons and a fork: narrower maintenance route or broad exposed lane. It is not a transplanted spaceship chase.

> **Lira:** “The deck locks are closing. Take the outside rail.”  
> **Verrin:** “How much rail?”  
> **Lira:** “Enough if you stop looking at the drop.”

**EXIT — `M08.departure`**  
Transition from rail ramp to Kestrel. Return to the memorable Dock Three light without forcing a second full replay of M01. Depart into dawn.

> **Lira:** “I left the light on.”  
> **Verrin:** “I thought you'd gone.”  
> **Lira:** “I was finishing the repair.”

**Assets:** Jora, Cael, Verrin, Lira, Kestrel, Dreadnought, Citadel; `P_MagRailBike`, `P_OrbitalTrackCurve`, `P_TrackBarrier`, `P_ServiceRamp`, `P_StationRibs`.  
**Recovery:** Falling or missing a branch returns to previous safe gate, with the chase preserved. An accessible assist mode stabilizes steering.  
**Milestone:** Independent vehicle handling mastery; no late-game purchase required for essential controls.

---

### M09 — Beyond the Known Sky

**Current source:** Observatory approach wave, Moon Slingshot transit and crystal observatory reach.  
**Proposed identity:** Quiet discovery. This is a second approved environment benchmark and the emotional breath after M08.

**ARRIVAL — `M09.crater`**  
The Kestrel moves slowly over a living crystal moon. Descend into a broad landing area; use the same continuous landscape from ship view into third-person character view. Teal light, pale violet crystal forms and monumental shadowed stone communicate alien scale.

> **Lira:** “Nobody's reviewing our flight plan.”  
> **Verrin:** “It's strange.”  
> **Lira:** “You could turn it off.”  
> **Verrin:** “I think I will.”

**TURN — `M09.observatory`**  
Walk through crystal arches and carefully avoid fragile terraces. Discover the Astronomer at the immense observatory aperture. A world-model shows how three routes can share a load without requiring a single controller.

> **Astronomer:** “Your travelers arrive asking which road is correct.”  
> **Verrin:** “There has to be one.”  
> **Astronomer:** “There has to be room for another.”

**EXIT — `M09.fissure`**  
Reveal a star-map fissure and a distant broken-ring signal. Lira hears home reporting loss of lift. The player voluntarily chooses to return to help. Let the conversation breathe before the next objective appears.

> **Lira:** “Meridian is losing height.”  
> **Verrin:** “We can leave it behind.”  
> **Lira:** “We can.”  
> **Verrin:** “Turn us back.”

**Assets:** Kestrel, Astronomer, Verrin, Lira, OrbitalGate, Heart, SkyTower; `P_CrystalCliff`, `P_ObservatoryAperture`, `P_CraterLandingPad`, `P_LivingCrystal`, `P_StarMap`.  
**Recovery:** Landing alignment is assisted after repeated failure; missed optional discoveries are replayable. No combat wave.  
**Milestone:** Exploration expertise and the conceptual three-road solution.

---

### M10 — A City on Loan

**Current source:** Flight convoy evacuation, ground defense of shelters Alpha and Bravo.  
**Proposed identity:** Fast rescue under pressure. Distinct four-wheel utility rover and airborne escort.

**ARRIVAL — `M10.bridges`**  
Meridian's bridges fracture as lift declines; the lower terraces remain visible beneath. Board a practical four-wheel rescue rover with cargo rack and passenger seating. Initial drive route includes clear branching signage and wide loading stops.

> **Jora:** “We need your ship. The regulator's losing pressure.”  
> **Verrin:** “How many people are below it?”  
> **Cael:** “We haven't got the count.”  
> **Verrin:** “Then get the shelters open first.”

**TURN — `M10.rover`**  
Pick up evacuees before a fractured bridge blocks the next route. Choose alternative cargo ramp; optional extra pickup changes rescue tally, not mission viability. Call in Lira and Taro as dispatch support. Make passenger arrival and waiting behavior visible instead of teleporting crowds.

> **Taro:** “Bravo has three more people than the list.”  
> **Lira:** “We'll send a wider transport.”  
> **Verrin:** “Write the three names down.”

**EXIT — `M10.airlift`**  
Board the Kestrel and escort three departing freighters through readable evacuation checkpoints. The rover's last destination becomes a visible landmark from the air. Jora instructs Cael to open all three routes.

> **Jora:** “Cael. Open the shelters.”  
> **Cael:** “The regulator won't like it.”  
> **Jora:** “Open them anyway.”  
> **Verrin:** “That's one decision we agree on.”

**Assets:** Verrin, Jora, Cael, Lira, Taro, Kestrel, Freighter, Shuttle, Citadel; `P_RescueRover`, `P_UtilityCarrier`, `P_FoldingCargoRamp`, `P_BridgeBreak`, `P_CivilianVariants`.  
**Recovery:** A damaged rover becomes repairable or replaceable at a nearby loading stop; airborne failure restores from last escort checkpoint.  
**Milestone:** Vehicle rescue and escort mastery. S-9 Vayan is not present here.

---

### M11 — Three Roads / The Masswright

**Current source:** Prism Intercept dogfight and Convergence Warden.  
**Proposed identity:** The player's major original gravity-themed mid-campaign confrontation, using a new third-person zero-G traversal mode.

**ARRIVAL — `M11.relay`**  
A shattered orbital ring surrounds debris in dark indigo space. Navigate Kestrel through stable gaps, orient three drifting relay markers, and contend briefly with the rival VXShip. Cael and Lira take their respective stations. The third station's route is blocked by continuously repositioned masses, so Verrin disembarks.

> **Cael:** “The outer relay is beyond the safe line. We can cut that one.”  
> **Verrin:** “No. We know what that costs now.”  
> **Lira:** “North and south are ready. Take the middle.”

**TURN — `M11.masswright-crossing`**  
The **Masswright** appears as an independent guardian of the broken ring. His armor uses asymmetrical muted bronze and ivory segments, worn angular planes, exposed face framed by an original collar, and a collection of drifting stone fragments rather than a recognizable franchise costume.

He regards the broken ring as sacred evidence of a civilization that lost control. His manipulation is readable as a fictional gravity field, with consistent visual cues showing safe ledges and temporary movement windows.

1. Anchor on the ship's exterior disembark point.
2. Jet-hop to a broad stable asteroid ledge.
3. Observe a shift in the field, wait or choose another visible route.
4. Land at a relay anchor and establish a safe checkpoint.
5. Cross the rearranged debris field toward the Masswright.

> **Masswright:** “The last people who opened every road scattered their world into these stones.”  
> **Verrin:** “The people down there weren't given a road at all.”  
> **Masswright:** “One hand on the mechanism. One will. No collapse.”  
> **Verrin:** “I know what one hand can cost.”

**CLIMAX — `M11.masswright-confront`**  
The confrontation alternates between reach, anchor and readable field-shift phases rather than repeated health bars. The player reconnects separated relay anchors under the guardian's interference. A nonlethal resolution allows the field to stabilize with three independent paths. The guardian does not instantly become a friend.

> **Masswright:** “If you lose the third route, the others will follow.”  
> **Verrin:** “Then make sure they don't need the same hand.”  
> **Masswright:** “You would trust strangers with the ring?”  
> **Verrin:** “I would give them a way to leave it.”

**EXIT — `M11.broadcast`**  
The third relay comes online. Jora releases both records on the public channel, accepting responsibility for the diversion and its renewal. Some loyalists choose to help the evacuation.

> **Jora, broadcast:** “The emergency diversion was my order. And the renewal was mine too. Both records stay.”  
> **Cael:** “North station is stable.”  
> **Lira:** “South is holding.”  
> **Verrin:** “Don't close any road.”

**Assets:** Kestrel, VXShip, Verrin/Vanguard, Cael, Lira, Jora, MeridianRing, EquatorRing, OrbitalGate; `P_Masswright`, `P_OrbitRockA/B/C`, `P_RelayAnchor`, `P_AsteroidLandingMarker`, `P_GravityFieldFX`.  
**Recovery:** A missed jump returns Verrin to the last active anchor; bounded suit drift and accessible recovery assistance keep exploration fun. Save anchor completion and the field state independently. No exhausting full restart.  
**Milestone:** Jet-hop and gravitational traversal competence. The Masswright remains distinct from the magnetic machine-priest S-9 Vayan in M17.

---

### M12 — The Open Horizon

**Current source:** Rebuilt terrace wave and Hollow Warden.  
**Proposed identity:** Act I resolution, a playable restoration of the surrounding world. Relocate the conclusive Warden confrontation to M18.

**ARRIVAL — `M12.dam`**  
Approach a waterless ring dam at dawn. The physical broken-ring geometry, originally glimpsed in M02, is now unmistakable. The player walks among workers and sees three inactive conduits.

> **Lira:** “We can restart it from the upper control.”  
> **Verrin:** “And own all three routes again?”  
> **Lira:** “You're thinking of the other alignment.”  
> **Verrin:** “Let's try it here.”

**TURN — `M12.sync`**  
Restore three separated resonance controls, with one player-authorized route stable even if the others need adjustment. Each channel gives environmental feedback: water movement, worker lighting and wind-driven turbines.

**EXIT — `M12.farewell`**  
Water returns to the canal. A calm conversation occurs on a narrow terrace away from the cheering crowd. Jora asks Verrin to return as a colleague; he refuses without humiliating her.

> **Jora:** “I thought I was keeping the city together. I would like you back.”  
> **Verrin:** “I'll help keep the roads open. I'm not coming back to your deck.”  
> **Jora:** “Where will you go?”  
> **Verrin:** “I haven't decided.”  
> **Taro:** “There. It flies now.”

A violet tear appears at the extreme horizon; brief optional flight leads toward M13.

**Assets:** Verrin, Jora, Lira, Taro, Heart, OrbitalGate, three ring components, Sunstone kit; `P_DamWall`, `P_RestoredCanal`, `P_ResonanceControls`, `P_PaperGlider`.  
**Recovery:** Channels remain unlocked after individual retries; water state completes exactly once.  
**Milestone:** Successful restraint/restoration unlock, no duplicate final boss reward.

---

### M13 — Blank Spots on the Chart

**Current source:** Crystal Grand Prix spacecraft race, reach and chart-upload wave.  
**Proposed identity:** Expedition competition in a new four-wheel orbital grav-car followed by genuine gravity-assisted survey flight.

**ARRIVAL — `M13.track`**  
At a distant orbital asteroid station, enter a four-wheel grav-car race against independent scouts. A small field of original vehicles enters a physically curved track framed by twin moons and muted stellar light. Race objectives emphasize clean route selection and landmark recognition.

> **Lira:** “The survey team races to decide who plants the beacon.”  
> **Verrin:** “That seems inefficient.”  
> **Scout, radio:** “You're welcome to arrive last.”

**TURN — `M13.false-beacon`**  
A mimic beacon announces the wrong branch. The player may ignore the anomaly and race the main route, or inspect a suspicious fork. A wrong turn creates a recoverable detour. Reveal that the signal came from below the old archive, not the racing officials.

> **Lira:** “The beacon's moving with the station.”  
> **Verrin:** “It's supposed to mark a fixed point.”  
> **Lira:** “Then something's pretending to be one.”

**EXIT — `M13.survey-flight`**  
Recover the chart record, board Kestrel and execute a chained binary-moon gravity assist. Offer a safer route for players who cannot sustain the chain. The chart data contains the first audible trace of the Choir.

> **Verrin:** “I hear something beneath the signal.”  
> **Lira:** “Voices. All on the same frequency.”  
> **Verrin:** “That's a road, too.”

**Assets:** Kestrel, Lira, VXShip, OrbitalGate, Lumen Prism kit; `P_GravCar`, `P_RivalGravCars`, `P_AsteroidTrack`, `P_MovingBeacon`, `P_SurveyBeacon`.  
**Recovery:** Return to previous gate after route loss. Completing the slower route still advances story.  
**Milestone:** Distinct car drift and advanced flight navigation.

---

### M14 — The Choir Below

**Current source:** Vault wave, relay defense and Choir Warden; choice `ch14_choir`.  
**Proposed identity:** Athletic on-foot traversal and rescue through an inverted sandstone vault; the rhythmic puzzle gives it a particular mechanical signature.

**ARRIVAL — `M14.vault`**  
Descend a towering archive with readable suspended stairs, open maintenance shafts and carved stripes marking safe floor. Light pulses in groups, matching the voices. Introduce a guided climb, short running jump and wall-traverse.

> **Lira:** “That's not static. The erased branch kept a recording.”  
> **Verrin:** “How many people?”  
> **Lira:** “I can't tell where one voice ends yet.”

**TURN — `M14.worker`**  
Locate a trapped worker on a narrow catwalk. Reach them by climbing a maintenance frame or following the longer upper path. Carry, guide or stabilize the worker's passage, then open the relay access. Use clue-based progression rather than enemy volume.

> **Worker:** “I was told to turn the recording off years ago.”  
> **Verrin:** “Did you?”  
> **Worker:** “I turned the indicator off.”

**CLIMAX — `M14.choir`**  
The Choir Warden guards the record. Navigate its rhythmic influence using the visual pulses to move between stable positions. Preserve `broadcast_choir` or `archived_choir` choices; either retains the data, while the later broadcast reaction differs.

> **Jora, radio:** “Whatever is below, the city hears it this time.”  
> **Lira, broadcast route:** “Every cut voice is live.”  
> **Lira, archive route:** “The master copy is safe. Pulling the key.”

**EXIT — `M14.sister-verse`**  
A distant answering verse reveals Vale Prime and sets up the second major crisis.

> **Astronomer:** “Listen after the voices stop. That sound is a sister verse.”  
> **Verrin:** “It's fading.”  
> **Lira:** “Then we go before it disappears.”

**Assets:** Verrin/Vanguard, Lira, Jora, Cael, Astronomer, Citadel, LanternPylon, Lockbox, existing brute rig; `P_ArchiveVault`, `P_ClimbFrame`, `P_HarmonicRelay`, `P_TrappedArchivist`, `P_ChoirRecord`.  
**Recovery:** A missed wall jump returns to latest catwalk; archive data persists. Provide non-parkour alternate access.  
**Milestone:** Traversal/reflex and rescue mastery. M14 is not the Masswright encounter.

---

### M15 — Three Roads, Rebuilt

**Current source:** Homecoming escort, shelter rescue and Roadkeeper boss.  
**Proposed identity:** Quiet community recovery and a meaningful equipment upgrade, rather than another compulsory battle.

**ARRIVAL — `M15.market`**  
Return to a rebuilding Sunstone settlement. Previous mission choices alter a small visual detail: shuttle passengers have a market canopy, or Atlas cargo has supplied new bridge components. Three roads now visibly serve the surrounding communities.

> **Jora:** “All three settlements have a route home.”  
> **Verrin:** “None of them should need permission from the other two.”  
> **Taro:** “Look at the bridge. We built both sides together.”

**TURN — `M15.workshop`**  
Help Lira repair the rescue rover. The vehicle that carried survivors is now part of the community; allow the player to rotate an actual visible model and inspect its repair. In the adjacent hangar, choose a meaningful Kestrel refit: endurance, control or cargo/rescue support. All baseline features remain usable.

> **Lira:** “You could have the fastest ship here.”  
> **Verrin:** “Does fast get everyone home?”  
> **Lira:** “It depends where you put the weight. Come look.”

**EXIT — `M15.window`**  
Sit for a moment by the small cabin window, viewing the immense broken-but-repaired skyline. Taro releases a glider against the stars, while a distant violet fracture indicates a route still unresolved.

> **Verrin:** “For once, we have nowhere to be.”  
> **Lira:** “Enjoy it for thirty seconds.”  
> **Verrin:** “Twenty-nine?”  
> **Lira:** “Don't get ambitious.”

**Assets:** Kestrel, Taro, Lira, Jora, Freighter, BlossomTree, Railguns, Plating, TwinBoost, MissileRack, FinKit, FluxCell; `P_WorkshopBench`, `P_RebuiltBridge`, `P_RescueRover`, `P_CabinSeat`, `P_ModuleMounts`.  
**Recovery:** Default build always sufficient; refund/respec proposed in repair workshop. Module changes apply once without duplicate costs.  
**Milestone:** Consolidate specialization and show visible equipment change. Quiet optional exploration.

---

### M16 — The Last Blank Spot

**Current source:** Crimson/Hollow Rift dogfight, last gate and Hollow Choir boss.  
**Proposed identity:** A spatial pursuit against a rival that mimics decisions. Protect people rather than merely win a duel.

**ARRIVAL — `M16.mirrors`**  
Enter a maze of fractured mirror-crystal partitions. Reflection-like scenery should be achieved through inexpensive mirrored geometry or baked color rather than full-scene costly reflections. Maintain coherent landmarks and one reliable direction cue.

> **Lira:** “Our flight signature just appeared three times.”  
> **Verrin:** “One of those is not us.”  
> **Lira:** “Two, actually. Unless you've been keeping secrets.”

**TURN — `M16.pursuit`**  
VXShip observes and repeats the player's earlier route. Use changing paths and decoy geometry, preventing a generic arena replay. Lira's transport is damaged while sheltering a civilian crew. The objective shifts from winning the pursuit to keeping a civilian passage open.

> **Rival, radio:** “You cannot escape a route you keep choosing.”  
> **Verrin:** “Then I'll make a different one.”  
> **Lira:** “Don't do it alone. I've got an exit beacon.”

**EXIT — `M16.breach`**  
Hold the civilian lane long enough to open the orbital breach. More Choir voices come through, forming the coordinate of Vale Prime. Overcoming the rival leaves a path rather than needing a victory execution or elaborate speech.

> **Astronomer:** “The second world is still calling.”  
> **Verrin:** “How long?”  
> **Astronomer:** “Not long enough.”

**Assets:** Kestrel, VXShip, RiftShip, Lira, Freighter, Shuttle, OrbitalGate; `P_MirrorCrystalPanels`, `P_ExitBeacon`, `P_BreachAperture`, `P_RefractionProxy`.  
**Recovery:** Severe damage triggers the side-corridor evacuation route; restore the encounter at the latest safe route marker.  
**Milestone:** Advanced flight choice, escort and independent judgment.

---

### M17 — When the Sky Falls In

**Current source:** Vale Prime incursion, wreckage wave, Shield Core reach/defense surge and **S-9 Vayan — the Skyshackle**.  
**Proposed identity:** A continuous playable rescue, stabilization and collapsing-shaft escape; the existing magnetic antagonist remains the distinctive boss.

**ARRIVAL — `M17.vale`**  
The shield sky appears to rain upward. Towers, wreckage and metal fragments drift toward the dark core, with the land beneath clearly visible in the establishing shot. Begin on safe traverse geometry adjacent to the landing position; never communicate the route solely through overwhelming particle effects.

> **Lira:** “The sky isn't falling where we expected.”  
> **Verrin:** “It's being pulled inward.”  
> **Astronomer:** “A sister world sings alone.”

**TURN — `M17.rescue`**  
Traverse broken blackstone supports, rescue stranded crew and restart the Shield Core. Retain the source's live defense surge but integrate a noncombat stabilization objective: restore three service channels while Lira moves the evacuees to safety.

> **Cael:** “The shield's drawing everything toward the core.”  
> **Verrin:** “Get the people away from the loose supports.”  
> **Lira:** “I'll mark the remaining stable ledges. Follow the amber line.”

**CLIMAX — `M17.vayan`**  
S-9 Vayan's machine-priest design and coercive magnetic signature distinguish him from the Masswright. His role is enforcement, not the philosophical question of distributing stewardship posed in M11. The existing scripted pull/shield encounter is retained and visually adapted to the incursion environment.

> **Vayan:** “A world remains whole when everything returns to its center.”  
> **Verrin:** “A world is more than a center.”  
> **Vayan:** “Deviation is loss.”  
> **Verrin:** “No. Sometimes it's a way out.”

**ESCAPE — `M17.collapse`**  
After the core stabilizes, return through a collapsing route. The short on-foot section reaches Kestrel; from that point the player navigates a changing shaft with clearly visible milestones, falling scenery and a final opening. The camera must preserve orientation. An assisted wider escape route makes success possible without perfect reflexes.

> **Lira:** “Kestrel is below the next rib. The light's on.”  
> **Verrin:** “I see it.”  
> **Cael:** “All stations clear. We're with you.”  
> **Verrin:** “Then pull everyone through. Not just me.”

**EXIT — `M17.silence`**  
Silence after the escape. Hold a wide view of the recovered blue magnetosphere and tiny ships. Music or audio should not obscure the silence; use the project's original or appropriately licensed material only.

> **Lira:** “The sky is rising again.”  
> **Verrin:** “Let it.”

**Assets:** Verrin, Kestrel, Lira, Cael, Astronomer, Heart, OrbitalGate, existing Vayan implementation, Citadel, Freighter, Shuttle; `P_ValeBlackstoneKit`, `P_StabilityLedge`, `P_ShieldCoreConsole`, `P_RescueCrew`, `P_CollapseShaft`, `P_EscapeDoor`.  
**Recovery:** Separate checkpoints for crew rescue, core defense and escape. Restore a failed collapse segment without repeating Vayan or losing saved survivors.  
**Milestone:** Full campaign skill integration. Reserve the final thematic resolution for M18.

---

### M18 — The Last Road

**Current source:** Rebuilt terrace wave, Hollow Gate reach and final Hollow Warden.  
**Proposed identity:** Hope earned through action, not an unearned victory speech. The proposed Harmonic Sovereign is the original final guardian's new narrative and visual identity.

**ARRIVAL — `M18.gate`**  
A massive ancient Wayfinder gate opens beyond the stabilized Vale signal. Echo the dock geometry of M01, but widen the frame: hundreds of small routes are visible beyond a single institution. Approach and align three independent rings using the learned visual language, not a new unexplained control scheme.

> **Jora:** “The record is open. All of it.”  
> **Cael:** “I'll hold the north road.”  
> **Lira:** “South is clear.”  
> **Verrin:** “Leave the middle open.”

**TURN — `M18.sovereign`**  
The proposed Harmonic Sovereign, formerly described in source as Hollow Warden, appears to be the last guardian of the distribution system. It wears disconnected historical fragments like a burden. Players recognize the three recurring field patterns and the Choir's visual/audio rhythm. Instead of forcing an escalating final combat wave, resolve the opposing ring states, connect isolated voices, and release the final control channel.

> **Sovereign:** “One road must govern the others.”  
> **Verrin:** “That's not a road. That's a lock.”  
> **Lira:** “First ring is responding.”  
> **Verrin:** “Set the others free.”

Retain the stakes without making restraint an effortless button press; the player earns each stabilization through learned traversal, navigation and alignment.

**EXIT — `M18.freedom`**  
Jora's final accountability is public and concise. The repaired city and lower communities appear in the same shot without one eclipsing the other.

> **Jora:** “Both records remain. The diversion and its renewal were my orders. Mine to answer for.”  
> **Verrin:** “Then let someone else keep the next record.”  
> **Jora:** “Will you stay?”  
> **Verrin:** “Not here.”

Verrin rests the copper compass beside the broken-ring shard, then takes the compass back as a personal gift detached from obligation. He gives the new chart to the community but keeps a blank copy for himself. Taro watches as the distinct Glider Child lifts a paper glider into an open, luminous sky. Echo M02's tight shot and M09's sense of wonder.

> **Glider Child:** “Look. It flies now.”  
> **Lira:** “There's an awful lot of nothing on your chart.”  
> **Verrin:** “Not nothing. Just places we haven't been.”

Final playable free-flight departure; the player may stop, orbit the settlement, or continue toward the uncharted horizon. Credits can wait until the player reaches or chooses to leave this quiet final space.

**Assets:** Kestrel, Heart, MeridianRing, EquatorRing, PolarRing, OrbitalGate, Verrin, Jora, Cael, Lira, Astronomer, Taro, BlossomTree; `P_HarmonicSovereign`, `P_GliderChild`, `P_PaperGlider`, `P_CopperCompass`, `P_BrokenRingShard`, `P_OpenSkyDeparture`.  
**Recovery:** Checkpoint each stabilized ring and prevent repeating rewards. Completion accepts either earlier archive choice and each rescue branch. An interrupted epilogue remains replayable independently of final encounter.  
**Milestone:** The player completes the liberation by keeping routes open. No mandatory final revenge action, no required return to Jora.

---

## 4. Cross-mission consequence ledger

| State | First recorded | Payoff |
|---|---|---|
| `ch03_shuttle=saved_shuttle` | M03 | Optional passengers/canopy and rescue dialogue in M10/M15/M18. |
| `ch03_shuttle=boosted_atlas` | M03 | Freight delivery, improved relay stability and bridge supplies in M10/M15/M18. |
| `ch04_chart=kept_old_branch` | M04 | Southern station route preserved in M05 and discovered physical route in M07. |
| `ch04_chart=locked_standard` | M04 | A different viable pathway, later remedy in M07; no progression wall. |
| `ch05_timestamp=broadcast_raw` | M05 | Public awareness precedes M11 response; Jora's M14 reaction references the early broadcast. |
| `ch05_timestamp=sealed_vault` | M05 | Proof accessed from the vault; Lira's M14 reaction references retrieval. |
| `ch14_choir=broadcast_choir` | M14 | Collective public signal in M16 and M18. |
| `ch14_choir=archived_choir` | M14 | Master-copy evidence and stable archival access in M16 and M18. |
| Proposed `masswright_release` | M11 | Guardian allows independently controlled relays; orbital ring appears stable in M12 and M18, without rewriting existing choice IDs. |
| Proposed `vale_rescue_count` | M17 | Visible rescued transports and epilogue dialogue; counts optional rescues only, never blocks final story. |

## 5. Production continuity test

Every storyboard panel corresponds to a named phase, environment kit, actor and objective. Every new proposed asset has a catalog ID. Each choice must be carried through saves and later dialogue. The camera, mood and collision geometry should match approved visual targets, especially M02, M08, M09 and M11. A rendered screenshot without corresponding playable state does not pass acceptance.

Maintain the verified legacy source alongside these proposals until each mission's new phase passes playback, save/restore, reward deduplication, touch controls, performance, visual review and narrative continuity. The game should remain a living implementation, not an anthology of disconnected concept images.
