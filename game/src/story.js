// Campaign storyboard: 18 missions in two acts + Vale Prime incursion + finale.
// Interleaves ground action, gravitational slingshot races, convoy escorts,
// orbital dogfights, rescues, relay defences, and boss encounters so missions
// never feel like repetitive higher-level reskins.
export const DISTRICTS = [
  { name: 'SUNSTONE', sub: 'Lower terraces & canyon yard', sky: 0 },
  { name: 'NOCTURNE', sub: 'Archive terraces · night', sky: 1 },
  { name: 'LUMEN SKY', sub: 'Crystal platforms · deep sky', sky: 2 },
];

export const MISSIONS = [
  {
    title: 'The Last Order', district: 1, reward: 120, type: 'INFILTRATION', biome: 1,
    brief: 'Escape the observatory with an unedited log. Clear the terrace patrols, then launch the Kestrel through the Nocturne orbital rings.',
    intro: [
      ['JORA', 'The record belongs here, Verrin.'],
      ['VERRIN', 'The record belongs to what happened.'],
      ['JORA', 'If you take it, I can\'t protect you.'],
      ['VERRIN', 'I know.'],
      ['LIRA / RADIO', 'Dock three. I\'ve left the light on.'],
      ['VERRIN', 'Don\'t wait for me.'],
    ],
    outro: [
      ['LIRA / RADIO', 'Got it. Dock three, moving now.'],
      ['VERRIN', 'Then we\'re fugitives. Both of us.'],
    ],
    gravPads: [[-14, 0, 0.3, -0.95, 18], [14, 0, -0.3, -0.95, 18]],
    phases: [
      { type: 'wave', text: 'Clear the observatory terrace patrols', groups: [['walker', 1], ['drone', 2], ['drone', 3]], openingGuard: [0, 5] },
      { type: 'reach', pos: [0, -38], text: 'Reach extraction at the north gate', marker: 'Extraction' },
      { type: 'crossing', mode: 'transit', biome: 1, label: 'DOCK THREE ESCAPE', text: 'Fly the Kestrel out through three rings' },
    ],
  },
  {
    title: 'The Paper Glider', district: 0, reward: 150, type: 'GRAV RACE', biome: 0,
    brief: 'Outrun the patrol couriers through Sunstone\'s canyon gravity wells! Slingshot around moons to build boost, then deliver the survey beacons.',
    intro: [
      ['TARO', 'It keeps falling.'],
      ['VERRIN', 'It\'s folded too tightly. See?'],
      ['JORA', 'Your report was supposed to be on my desk.'],
      ['VERRIN', 'The southern beacon was dead. I went to see why.'],
      ['JORA', 'Good. Next time take a spare battery. Here — a navigator\'s compass. It\'s yours.'],
    ],
    outro: [
      ['TARO', 'Look. It flies now.'],
      ['VERRIN', 'Then let\'s keep it flying.'],
    ],
    gravPads: [[-16, -6, 0.5, -0.87, 19], [16, -6, -0.5, -0.87, 19]],
    phases: [
      { type: 'crossing', mode: 'race', biome: 0, label: 'SUNSTONE SLINGSHOT', text: 'Beat the couriers through the canyon gravity wells' },
      { type: 'wave', text: 'Protect the survey crews — clear the terrace', groups: [['drone', 4], ['walker', 1]] },
      { type: 'reach', pos: [34, 20], text: 'Deliver the beacon to the east terrace', marker: 'East beacon' },
    ],
  },
  {
    title: 'Sunstone Pass', district: 0, reward: 180, type: 'CONVOY ESCORT', biome: 0,
    brief: 'Fly escort alongside the Atlas freighter through raiders and minefields, then hold the ground relay until it finishes syncing.',
    intro: [
      ['CAEL', 'Why is the southern relay written twice?'],
      ['VERRIN', 'One line is the old language. Five stations still speak it.'],
      ['LIRA / RADIO', 'Shuttle offline. Two aboard. Atlas goes first — hold the lane!'],
      ['VERRIN', 'I can reach both. Keep the lane open.'],
    ],
    outro: [
      ['JORA / RETURN', 'You brought the network back. Both of you.'],
    ],
    gravPads: [[-18, 4, 0.55, -0.84, 19], [18, 4, -0.55, -0.84, 19], [0, -24, 0, 1, 20]],
    disruption: { kind: 'canyon_gust', phaseIdx: 1, intervalSec: 16, warnSec: 2.5, label: 'CANYON UPDRAFT', bark: 'Thermal updraft hitting! Ride the grav-pads.' },
    choice: {
      id: 'ch03_shuttle', phaseIdx: 1,
      titleA: 'Save Stranded Shuttle', titleB: 'Boost Atlas Freighter',
      flagA: 'saved_shuttle', flagB: 'boosted_atlas',
      zoneA: [-16, -4], zoneB: [16, -4],
      timeoutSec: 15, defaultBranch: 'A', rewardA: 75, rewardB: 90,
      barkA: 'Shuttle crew pulled clear! Holding relay now.',
      barkB: 'Atlas capacitor linked! Relay shields surging.',
    },
    phases: [
      { type: 'crossing', mode: 'escort', biome: 0, label: 'ATLAS CONVOY RUN', text: 'Shield the Atlas freighter through the raider trench' },
      { type: 'defend', text: 'Hold the relay while Atlas restores it', targetName: 'Relay', hp: 420, groups: [['drone', 4], ['walker', 2], ['drone', 5]] },
    ],
  },
  {
    title: 'The New Map', district: 2, reward: 220, type: 'BOSS', biome: 2,
    brief: 'Calibrate three relays on the upper platforms. The Relay Warden — a rogue gate guardian — has gone hostile.',
    intro: [
      ['JORA', 'Cael handles the new route assignments. Use his chart.'],
      ['VERRIN', 'There\'s a branch missing. People are still using it.'],
      ['CAEL', 'We\'re standardizing. It won\'t matter.'],
      ['VERRIN', 'Then why is the Warden shooting at me?'],
      ['LIRA / RADIO', 'Gate guardian offline-pattern. Verrin — it\'s armed.'],
    ],
    outro: [
      ['VERRIN', 'One chain of command. One missing branch. Noted.'],
    ],
    gravPads: [[-20, 4, 0.5, -0.87, 21], [20, 4, -0.5, -0.87, 21], [0, -18, 0, -1, 19], [-12, -30, 0.71, 0.71, 20], [12, -30, -0.71, 0.71, 20]],
    disruption: { kind: 'prism_pulse', phaseIdx: 1, intervalSec: 14, warnSec: 2.5, label: 'PRISM GRAV SURGE', bark: 'Grav-rings surging! Hit sling pads to evade.' },
    choice: {
      id: 'ch04_chart', phaseIdx: 0,
      titleA: 'Keep Old Branch Open', titleB: 'Lock Standard Route',
      flagA: 'kept_old_branch', flagB: 'locked_standard',
      zoneA: [-18, -10], zoneB: [18, -10],
      timeoutSec: 14, defaultBranch: 'A', rewardA: 80, rewardB: 100,
      barkA: 'Old branch kept on chart. Five stations copy.',
      barkB: 'Standard route locked. Watch the Warden!',
    },
    choiceReactions: {
      ch03_shuttle: {
        saved_shuttle: ['LIRA / RADIO', 'Shuttle crew made orbit. Good call.'],
        boosted_atlas: ['CAEL', 'Atlas freight arrived ahead of clock.'],
      },
    },
    phases: [
      { type: 'wave', text: 'Drive off the platform sentries', groups: [['turret', 2], ['drone', 4]] },
      { type: 'boss', kind: 'brute', name: 'RELAY WARDEN', text: 'Destroy the rogue Relay Warden' },
    ],
  },
  {
    title: 'Broken Relay', district: 1, reward: 240, type: 'DOGFIGHT', biome: 1,
    brief: 'Sentry turrets guard the archive relay. Silence them, then intercept the enemy interceptor wing trying to scrub the timestamped signal!',
    intro: [
      ['CAEL', 'The relay\'s complete. Look at it.'],
      ['VERRIN', 'That\'s from now. I recorded it at 02:14 — look at the time.'],
      ['JORA', 'Not in front of the whole fleet.'],
      ['VERRIN', 'Then where? I need the board to trust the gate. So do I.'],
    ],
    outro: [
      ['VERRIN', 'Both records. Original timestamps. I\'ve got them.'],
    ],
    gravPads: [[-18, -2, 0.6, -0.8, 20], [18, -2, -0.6, -0.8, 20], [0, 20, 0, -1, 19], [0, -30, 0, 1, 20]],
    disruption: { kind: 'archive_emp', phaseIdx: 0, intervalSec: 15, warnSec: 2.5, label: 'RELAY STATIC PULSE', bark: 'Archive relay venting static! Boost clear.' },
    choice: {
      id: 'ch05_timestamp', phaseIdx: 0,
      titleA: 'Broadcast Raw 02:14 Log', titleB: 'Seal Timestamped Vault',
      flagA: 'broadcast_raw', flagB: 'sealed_vault',
      zoneA: [-15, -12], zoneB: [15, -12],
      timeoutSec: 14, defaultBranch: 'A', rewardA: 90, rewardB: 85,
      barkA: 'Raw 02:14 timestamp sent! Raiders inbound.',
      barkB: 'Original log sealed in vault. Clear deck!',
    },
    choiceReactions: {
      ch04_chart: {
        kept_old_branch: ['LIRA / RADIO', 'Southern stations still read us loud.'],
        locked_standard: ['CAEL', 'Fleet grid synced cleanly. Watch flanks.'],
      },
    },
    phases: [
      { type: 'wave', text: 'Silence the archive sentries', groups: [['turret', 3], ['drone', 4]] },
      { type: 'crossing', mode: 'dogfight', biome: 1, label: 'SIGNAL INTERCEPT', text: 'Dogfight the interceptor wing & destroy their Ace' },
      { type: 'reach', pos: [0, -40], text: 'Recover the original signal at the archive relay', marker: 'Archive relay' },
    ],
  },
  {
    title: 'The Unmarked Dead', district: 0, reward: 260, type: 'RESCUE', biome: 0,
    brief: 'Find the missing lower-terrace service crew. The names are in the evacuation ledger — and someone is guarding the terraces.',
    intro: [
      ['LIRA', 'You thought it was us, didn\'t you?'],
      ['VERRIN', 'I thought someone was interfering with the gate. Someone was. Not the people down here.'],
      ['LIRA', 'Read the evacuation ledger. The names are there.'],
      ['VERRIN', 'Why aren\'t they in the fleet report?'],
      ['LIRA', 'Ask who wrote it.'],
    ],
    outro: [
      ['LIRA', 'Crew located. All three shelters. They made it down.'],
      ['VERRIN', 'Then the report lied. We fix that next.'],
    ],
    gravPads: [[-20, -12, 0.71, -0.71, 19], [20, -12, -0.71, -0.71, 19], [0, 20, 0, -1, 18]],
    phases: [
      { type: 'wave', text: 'Clear the terrace guards', groups: [['walker', 2], ['drone', 4]] },
      { type: 'rescue', text: 'Reach each survivor shelter', points: [[30, -28], [-32, 6], [6, 34]] },
    ],
  },
  {
    title: 'The Hollow Gate', district: 2, reward: 290, type: 'BOSS', biome: 2,
    brief: 'Trace the power routes inside the ancient ring. It isn\'t a weapon — it\'s a distribution map. Hold the chamber.',
    intro: [
      ['VERRIN', 'It\'s not a weapon.'],
      ['LIRA', 'No. It\'s a distribution map.'],
      ['VERRIN', 'The city would\'ve fallen.'],
      ['LIRA', 'Maybe. What about the terraces? She signed it.'],
      ['LIRA', 'You\'ll want to hear her say it.'],
    ],
    outro: [
      ['VERRIN', 'I think I already have.'],
    ],
    gravPads: [[-22, 0, 0.6, -0.8, 21], [22, 0, -0.6, -0.8, 21], [0, -24, 0, 1, 20]],
    disruption: { kind: 'ring_resonance', phaseIdx: 1, intervalSec: 15, warnSec: 2.5, label: 'RING RESONANCE', bark: 'Gate ring pulsing! Ride pads above shock.' },
    phases: [
      { type: 'wave', text: 'Hold the copper chamber', groups: [['drone', 5], ['turret', 2], ['walker', 2]] },
      { type: 'boss', kind: 'brute', name: 'GATE SENTINEL', text: 'Break the Gate Sentinel' },
    ],
  },
  {
    title: 'The Price of Loyalty', district: 1, reward: 340, type: 'BOSS + RACE', biome: 1,
    brief: 'Break past Cael\'s Warden Prime on the observatory deck, then burn out of Nocturne in a high-speed gravitational escape race!',
    intro: [
      ['JORA', 'I read your first record. You were right about the time. Then publish it.'],
      ['CAEL', 'If the board removes me now, we lose the migration.'],
      ['VERRIN', 'Give the board both records.'],
      ['JORA', 'Stay. Take the upper deck. You won\'t answer to him.'],
      ['VERRIN', 'What happens the next time?'],
      ['JORA', 'The record belongs here.'],
      ['VERRIN', 'The record belongs to what happened. I know the price.'],
    ],
    outro: [
      ['LIRA / RADIO', 'Dock three. Light\'s on. Move, Verrin.'],
      ['VERRIN', 'Moving.'],
    ],
    gravPads: [[-18, -8, 0.5, -0.87, 20], [18, -8, -0.5, -0.87, 20], [0, 22, 0, -1, 19]],
    disruption: { kind: 'observatory_sweep', phaseIdx: 1, intervalSec: 14, warnSec: 2.5, label: 'WARDEN SWEEP', bark: 'Deck lockdown sweep! Vault onto upper arcs.' },
    phases: [
      { type: 'wave', text: 'Break through the observatory deck guards', groups: [['walker', 2], ['drone', 5]] },
      { type: 'boss', kind: 'boss', name: 'WARDEN PRIME — CAEL\'S GUARD', text: 'Defeat Cael\'s Warden Prime' },
      { type: 'crossing', mode: 'race', biome: 1, label: 'NOCTURNE BREAKOUT', text: 'Outrun the pursuit squad through the gravity wells' },
    ],
  },
  {
    title: 'Beyond the Known Sky', district: 2, reward: 380, type: 'MOON TRANSIT', biome: 2,
    brief: 'Chart the unknown moon and make contact at its crystal observatory. The gravity wells here bend every approach.',
    intro: [
      ['LIRA', 'Nobody\'s checking our flight plan. Turn it off.'],
      ['ASTRONOMER / TRANSLATION', 'Three paths. One may close. Always leave the others open.'],
      ['VERRIN', 'You built the gates?'],
      ['ASTRONOMER', 'We kept the roads. Many hands built them.'],
      ['LIRA', 'Home signal. They\'re losing lift. Put it on.'],
    ],
    outro: [
      ['VERRIN', 'Three roads. Keep them all open. That\'s the plan.'],
    ],
    gravPads: [[-16, 0, 0.45, -0.89, 20], [16, 0, -0.45, -0.89, 20]],
    phases: [
      { type: 'wave', text: 'Clear the observatory approach', groups: [['drone', 5], ['walker', 2]] },
      { type: 'crossing', mode: 'transit', biome: 2, label: 'MOON SLINGSHOT', text: 'Chart a passage around the moons' },
      { type: 'reach', pos: [0, -42], text: 'Reach the crystal observatory', marker: 'Observatory' },
    ],
  },
  {
    title: 'A City on Loan', district: 0, reward: 420, type: 'CONVOY EVAC', biome: 0,
    brief: 'Escort the evacuation freighter through the ambush trench, then defend the remaining ground shelters until every shuttle clears dock.',
    intro: [
      ['JORA', 'Verrin. We need your ship. How many people are still in the lower deck?'],
      ['CAEL', 'We don\'t have a count. Get to the central regulator — there\'s no time.'],
      ['VERRIN', 'Send every ship to the three shelters first.'],
      ['LIRA', 'We\'ve got a route. Look at the damn chart.'],
      ['JORA', 'Cael. Open the shelters.'],
    ],
    outro: [
      ['JORA', 'Shelters open. All three roads move.'],
    ],
    gravPads: [[-20, 0, 0.55, -0.84, 20], [20, 0, -0.55, -0.84, 20], [0, -26, 0, 1, 20]],
    disruption: { kind: 'evac_crosscurrent', phaseIdx: 1, intervalSec: 16, warnSec: 2.5, label: 'THRUSTER BACKWASH', bark: 'Evac shuttle wash! Use pads to cross fast.' },
    phases: [
      { type: 'crossing', mode: 'escort', biome: 0, label: 'EVACUATION CORRIDOR', text: 'Guard the evac freighter through the minefield' },
      { type: 'defend', text: 'Defend Shelter Alpha', targetName: 'Shelter Alpha', hp: 380, groups: [['drone', 5], ['walker', 1]] },
      { type: 'defend', text: 'Defend Shelter Bravo', targetName: 'Shelter Bravo', hp: 420, groups: [['drone', 6], ['walker', 2]] },
    ],
  },
  {
    title: 'Three Roads', district: 2, reward: 480, type: 'DOGFIGHT', biome: 2,
    brief: 'Hold the orbital sky lane in a fierce Lumen Prism dogfight while Cael and Lira lock the poles, then break the Convergence Warden.',
    intro: [
      ['CAEL', 'The outer deck has to go. We were told to cut it.'],
      ['VERRIN', 'There are three roads. We can keep all of them open.'],
      ['JORA / PUBLIC CHANNEL', 'I\'m releasing both records. The emergency diversion was my order. The renewal was mine too.'],
      ['CAEL', 'I\'ll hold the north station.'],
      ['LIRA', 'I\'ll hold the south.'],
      ['VERRIN', 'Stay there until I say it\'s stable.'],
    ],
    outro: [
      ['LIRA', 'Readout?'],
      ['VERRIN', 'Final. We\'re clear.'],
    ],
    gravPads: [[-18, -6, 0.5, -0.87, 21], [18, -6, -0.5, -0.87, 21], [0, 20, 0, -1, 20]],
    phases: [
      { type: 'crossing', mode: 'dogfight', biome: 2, label: 'PRISM INTERCEPT', text: 'Clear the raider wing locking down the crystal road' },
      { type: 'boss', kind: 'brute', name: 'CONVERGENCE WARDEN', text: 'Break the Convergence Warden' },
    ],
  },
  {
    title: 'The Open Horizon', district: 0, reward: 600, type: 'ACT I FINALE', biome: 0,
    brief: 'One peaceful departure flight — earned the hard way. The Hollow Warden itself rises over the rebuilt terrace.',
    intro: [
      ['JORA', 'I thought I was keeping the city together. I would like you back.'],
      ['VERRIN', 'I won\'t come back to work for you.'],
      ['JORA', 'Where will you go?'],
      ['VERRIN', 'I haven\'t decided. Chart\'s full of blank spots.'],
      ['TARO', 'Look. It flies now.'],
      ['LIRA', 'Then let\'s start with one. Warden signature — north gate. Go.'],
    ],
    outro: [
      ['JORA', 'The gates hold. All three roads open.'],
      ['VERRIN', 'Then let\'s start with one blank spot.'],
      ['CHILD', 'Look — it flies now.'],
      ['LIRA', 'He\'s got a chart full of blank spots.'],
      ['VERRIN', 'Let\'s start with one.'],
    ],
    gravPads: [[-22, -6, 0.6, -0.8, 21], [22, -6, -0.6, -0.8, 21], [0, 20, 0, -1, 20]],
    disruption: { kind: 'horizon_shear', phaseIdx: 1, intervalSec: 14, warnSec: 2.5, label: 'HOLLOW SHEAR', bark: 'Warden warping gravity! Hit the sling pads!' },
    phases: [
      { type: 'wave', text: 'Clear the rebuilt terrace', groups: [['drone', 6], ['walker', 2], ['turret', 2]] },
      { type: 'boss', kind: 'boss', name: 'THE HOLLOW WARDEN', text: 'Destroy the Hollow Warden' },
    ],
  },
  {
    title: 'Blank Spots on the Chart', district: 2, reward: 660, type: 'GRAV RACE', biome: 2,
    brief: 'Race past rival scouts through Lumen\'s unmapped crystal gravity wells to plant the chart beacon before the spur seals!',
    intro: [
      ['LIRA', 'Flight plan says nowhere. Good. That\'s where we\'re going.'],
      ['VERRIN', 'Three roads are open. This spur was never on any of them.'],
      ['ASTRONOMER / TRANSLATION', 'You kept the roads open. Now walk where roads end.'],
      ['TARO', 'Look — it flies now. Even the blank spots fly.'],
      ['VERRIN', 'Then we chart them. All of them.'],
    ],
    outro: [
      ['LIRA', 'Spur charted. But Verrin — something answered the beacon.'],
      ['VERRIN', 'Something below the archive. I heard it sing.'],
    ],
    gravPads: [[-16, -8, 0.5, -0.87, 20], [16, -8, -0.5, -0.87, 20]],
    phases: [
      { type: 'crossing', mode: 'race', biome: 2, label: 'CRYSTAL GRAND PRIX', text: 'Slingshot around the Lumen wells and place first' },
      { type: 'reach', pos: [0, -42], text: 'Reach the spur observatory and plant the chart beacon', marker: 'Observatory' },
      { type: 'wave', text: 'Hold the spur while the chart uploads', groups: [['turret', 2], ['drone', 6], ['walker', 2]] },
    ],
  },
  {
    title: 'The Choir Below', district: 1, reward: 720, type: 'SIEGE + BOSS', biome: 1,
    brief: 'A signal is singing up from the archive vaults — the erased branch, still running. Hold the archive relay while Lira pulls the original recording.',
    intro: [
      ['LIRA / RADIO', 'That\'s not noise. That\'s a loop. Voices, layered. The erased branch kept singing.'],
      ['VERRIN', 'Then we record it before the Wardens bury it again.'],
      ['JORA / RETURN', 'Both records held. Whatever sings below, the city hears it this time.'],
      ['CAEL', 'I\'ll hold the north vault door. Sing loud, Lira.'],
    ],
    outro: [
      ['LIRA', 'Got it. The whole song — every voice they cut.'],
      ['VERRIN', 'Then the last road is the one below.'],
      ['ASTRONOMER / TRANSLATION', 'Listen longer. The song has a sister verse — far away. Fading.'],
    ],
    gravPads: [[-18, 0, 0.5, -0.87, 21], [18, 0, -0.5, -0.87, 21], [0, -26, 0, 1, 21]],
    disruption: { kind: 'choir_harmonic', phaseIdx: 1, intervalSec: 15, warnSec: 2.5, label: 'CHOIR HARMONIC', bark: 'Vault signal peaking! Keep moving off floor.' },
    choice: {
      id: 'ch14_choir', phaseIdx: 1,
      titleA: 'Broadcast Choir Live', titleB: 'Archive Master Log',
      flagA: 'broadcast_choir', flagB: 'archived_choir',
      zoneA: [-14, -14], zoneB: [18, -4],
      timeoutSec: 15, defaultBranch: 'A', rewardA: 120, rewardB: 140,
      barkA: 'Every cut voice is live on open channels!',
      barkB: 'Choir master copy locked in archive core.',
    },
    choiceReactions: {
      ch05_timestamp: {
        broadcast_raw: ['JORA / RETURN', 'The fleet heard 02:14. Keep singing.'],
        sealed_vault: ['LIRA / RADIO', 'Pulling the sealed 02:14 key now.'],
      },
    },
    phases: [
      { type: 'wave', text: 'Silence the vault sentries', groups: [['turret', 2], ['drone', 5], ['walker', 2]] },
      { type: 'defend', text: 'Hold the archive relay while Lira records the Choir', targetName: 'Archive Relay', hp: 520, groups: [['drone', 6], ['walker', 2], ['drone', 6]] },
      { type: 'boss', kind: 'brute', name: 'CHOIR WARDEN', text: 'Break the Choir Warden guarding the vault' },
    ],
  },
  {
    title: 'Three Roads, Rebuilt', district: 0, reward: 820, type: 'HOMECOMING', biome: 0,
    brief: 'Escort the airborne settlement convoy back to Sunstone through ambush mines, then clear the Roadkeeper on the terrace.',
    intro: [
      ['JORA', 'The terraces again. Every shelter that fled now flies home.'],
      ['VERRIN', 'Three roads. I\'ll walk the middle one myself.'],
      ['LIRA', 'Shelters Alpha to Charlie, all airborne. Keep the lane open, keeper.'],
      ['TARO', 'It flies now, Verrin. All of it flies now.'],
    ],
    outro: [
      ['JORA', 'Home. All three settlements. Because someone kept the roads open.'],
      ['VERRIN', 'One blank spot left. The Choir\'s door.'],
    ],
    gravPads: [[-20, -4, 0.55, -0.84, 21], [20, -4, -0.55, -0.84, 21], [0, 20, 0, -1, 20]],
    phases: [
      { type: 'crossing', mode: 'escort', biome: 0, label: 'HOMECOMING ESCORT', text: 'Protect the returning settlement freighter' },
      { type: 'rescue', text: 'Guide each shelter home', points: [[30, -28], [-32, 6], [6, 34]] },
      { type: 'boss', kind: 'brute', name: 'ROADKEEPER', text: 'Destroy the Roadkeeper blocking the middle road' },
    ],
  },
  {
    title: 'The Last Blank Spot', district: 2, reward: 1000, type: 'RIFT DOGFIGHT', biome: 4,
    brief: 'Punch through the crimson Hollow Rift interceptor screen with homing missiles, step through the last gate, and confront the Hollow Choir.',
    intro: [
      ['ASTRONOMER / TRANSLATION', 'The last blank spot. You kept the other roads open. Enter, and close none of them.'],
      ['VERRIN', 'The record belongs to what happened. All of it. Even this.'],
      ['LIRA / RADIO', 'I\'ve got every voice on the chart now. Bring us home, Verrin.'],
      ['JORA / PUBLIC CHANNEL', 'Whatever is behind that door — the city hears it. Together.'],
    ],
    outro: [
      ['LIRA', 'The Choir is quiet. Every voice on the chart, Verrin. Every single one.'],
      ['VERRIN', 'Then the map is finished. No more blank spots.'],
      ['TARO', 'Look. It flies now. All of it flies now.'],
      ['JORA', 'The gates hold. All three roads open — and open beneath, too.'],
      ['ASTRONOMER / TRANSLATION', 'Every freed voice joins the chorus. But one sky still falls — Vale Prime sings the same song, weaker.'],
      ['LIRA', 'Magnetosphere collapsing. The whole planet\'s sky is being pulled down. Verrin — that\'s our next road.'],
    ],
    gravPads: [[-18, -8, 0.5, -0.87, 22], [18, -8, -0.5, -0.87, 22], [0, 20, 0, -1, 21]],
    phases: [
      { type: 'crossing', mode: 'dogfight', biome: 4, label: 'HOLLOW RIFT SCREEN', text: 'Break the crimson rift squadron & their Ace' },
      { type: 'reach', pos: [-30, -30], text: 'Step through the last gate', marker: 'The Last Gate' },
      { type: 'boss', kind: 'boss', name: 'THE HOLLOW CHOIR', text: 'Face the Hollow Choir — set every voice free' },
    ],
  },
  {
    title: 'When the Sky Falls In', district: 2, reward: 1200, incursion: true, type: 'INCURSION', biome: 3,
    brief: 'Incursion on Vale Prime: its magnetosphere — the shield that holds its sky up — is collapsing into the core, and every piece of metal on the planet is being pulled upward. Hold the Shield Core, break the SKYSHACKLE\'s grip, and give a whole planet its sky back.',
    intro: [
      ['LIRA', 'Vale Prime, orbital approach. Their sky is raining upward — ships, towers, everything metal.'],
      ['ASTRONOMER / TRANSLATION', 'The sister verse was a distress call. The falling sky sings it still.'],
      ['VERRIN', 'Something is pulling their magnetosphere into the core. A machine that owns metal.'],
      ['JORA / PUBLIC CHANNEL', 'Then the first city that ever flew shows them how. All channels open, Verrin — we\'re with you.'],
      ['CAEL', 'A machine that owns metal? Then don\'t bring it ours. Bring it yours — your fists.'],
      ['VERRIN', 'Hold the Shield Core. Break the Skyshackle. Vale Prime keeps its sky.'],
    ],
    outro: [
      ['LIRA', 'Core stable. Sky rising again — look at that sunrise, Verrin. It\'s coming back.'],
      ['ASTRONOMER / TRANSLATION', 'The sister planet sings in full voice now. The chorus is complete.'],
      ['VERRIN', 'Vale Prime keeps its sky. But breaking the shackles just opened the Hollow Gate itself.'],
      ['TARO', 'Look. It flies now. All of it flies now.'],
    ],
    gravPads: [[-20, -6, 0.6, -0.8, 22], [20, -6, -0.6, -0.8, 22], [0, 20, 0, -1, 22]],
    disruption: { kind: 'magnetosphere_pull', phaseIdx: 2, intervalSec: 13, warnSec: 2.5, label: 'SKYSHACKLE PULL', bark: 'Magnetosphere tearing! Ride the grav-pads!' },
    phases: [
      { type: 'wave', text: 'Fight through the infalling wreckage above Vale Prime', groups: [['drone', 6], ['walker', 2], ['turret', 1]] },
      { type: 'reach', pos: [-20, 10], text: 'Reach the Shield Core console and restart it', marker: 'Shield Core' },
      { type: 'defend', text: 'Hold the Shield Core while the magnetosphere re-inflates', targetName: 'Shield Core', hp: 600, surge: true, groups: [['drone', 6], ['walker', 3], ['drone', 6]] },
      { type: 'boss', kind: 'boss', name: 'S-9 VAYAN — THE SKYSHACKLE', text: 'Break S-9 Vayan — the machine holding Vale Prime\'s sky hostage', skyshackle: true },
    ],
  },
  {
    title: 'The Last Road', district: 0, reward: 1500, type: 'FINALE', biome: 4,
    brief: 'The Skyshackle is broken — and its chains were the only thing holding the Hollow Gate shut. Beyond it waits the Warden the system built to guard the choice. Break it, open every road, and leave by your own heading.',
    intro: [
      ['LIRA', 'Gate signature just went vertical. Verrin — the Hollow Gate is OPEN, and something huge is coming through.'],
      ['ASTRONOMER / TRANSLATION', 'The final ward. Every voice the gate ever erased, it wears as armor.'],
      ['VERRIN', 'Then we take the armor off. All of it.'],
      ['JORA / PUBLIC CHANNEL', 'Every ship that can fly is on this channel. The record is open, Verrin. Finish it — your way.'],
      ['CAEL', 'North station is yours. I\'ll hold the road behind you.'],
    ],
    outro: [
      ['JORA', 'The two records stand side by side now, in equal view. This was my order. Mine to answer for.'],
      ['VERRIN', 'I\'m not coming back to work for you, Jora. But the roads stay open. All of them.'],
      ['CHILD', 'Look. It flies now.'],
      ['LIRA', 'Chart\'s full of blank spots — and now every one of them has a road.'],
      ['VERRIN', 'Then let\'s start with one.'],
    ],
    gravPads: [[-22, 0, 0.5, -0.87, 22], [22, 0, -0.5, -0.87, 22], [0, -28, 0, 1, 22]],
    disruption: { kind: 'gate_rupture', phaseIdx: 2, intervalSec: 13, warnSec: 2.5, label: 'GATE RUPTURE', bark: 'Final ward rupturing! Ride pads to flank!' },
    choiceReactions: {
      ch03_shuttle: {
        saved_shuttle: ['LIRA / RADIO', 'Every shuttle you saved is flying cover.'],
        boosted_atlas: ['CAEL', 'Atlas relays are holding the north lane.'],
      },
      ch14_choir: {
        broadcast_choir: ['ASTRONOMER', 'Every freed voice answers your heading.'],
        archived_choir: ['JORA / PUBLIC CHANNEL', 'The archive stands open beside the gate.'],
      },
    },
    phases: [
      { type: 'wave', text: 'Clear the gate-wardens from the rebuilt terrace', groups: [['drone', 6], ['walker', 3], ['turret', 2]] },
      { type: 'reach', pos: [0, -42], text: 'Stand before the Hollow Gate', marker: 'The Hollow Gate' },
      { type: 'boss', kind: 'boss', name: 'THE HOLLOW WARDEN', text: 'Destroy the Hollow Warden — the last guard of the choice' },
    ],
  },
];
