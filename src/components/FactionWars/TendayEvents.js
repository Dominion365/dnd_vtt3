/**
 * TendayEvents.js — Weekly (tenday) random event pool for Faction Wars
 * 
 * Events fire at the start of each tenday. Selected based on city stability,
 * campaign phase, and current faction standings.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// CITY CONDITIONS / WEATHER IMAGES
// ═══════════════════════════════════════════════════════════════════════════════

const CONDITION_BASE = '/assets/campaign/Calimshan_adventure/calimshan_faction_wars/calimport_conditions_weather';

export const CITY_CONDITIONS = [
    { id: 'default', name: 'Clear Day', image: null, icon: '☀️', category: 'time' },
    { id: 'sunrise', name: 'Sunrise / Dawn', image: `${CONDITION_BASE}/calimport_sunrise.webp`, icon: '🌅', category: 'time' },
    { id: 'dusk', name: 'Dusk / Twilight', image: `${CONDITION_BASE}/calimport_dusk.webp`, icon: '🌇', category: 'time' },
    { id: 'night', name: 'Night', image: `${CONDITION_BASE}/calimport_night.webp`, icon: '🌙', category: 'time' },
    { id: 'cloudy', name: 'Cloudy', image: `${CONDITION_BASE}/calimport_cloudy.webp`, icon: '☁️', category: 'weather' },
    { id: 'rainy', name: 'Rainy', image: `${CONDITION_BASE}/calimport_rainy.webp`, icon: '🌧️', category: 'weather' },
    { id: 'dust_storm', name: 'Dust Storm', image: `${CONDITION_BASE}/calimport_dust_storm.webp`, icon: '🌪️', category: 'weather' },
    { id: 'lightning_storm', name: 'Magical Lightning Storm', image: `${CONDITION_BASE}/calimport_massive_lightning_storm.webp`, icon: '⛈️', category: 'event' },
    { id: 'parade', name: 'City Parade', image: `${CONDITION_BASE}/calimport_parade.webp`, icon: '🎉', category: 'event' },
    { id: 'cormyr_visit', name: 'Cormyr State Visit', image: `${CONDITION_BASE}/calimport_cormyr_visit.webp`, icon: '🏰', category: 'event' },
    { id: 'red_moon', name: 'Red Moon / Cormyr', image: `${CONDITION_BASE}/calimport_red_moon_cormyr.webp`, icon: '🌑', category: 'event' },
    { id: 'galleon', name: 'Iron Serpent Galleon', image: `${CONDITION_BASE}/calimport_galleon.webp`, icon: '⛵', category: 'event' },
    { id: 'galleon_burning', name: 'Galleon Burning', image: `${CONDITION_BASE}/calimport_galleon_burning.webp`, icon: '🔥', category: 'event' },
    { id: 'galleon_burnt', name: 'Galleon Wreckage', image: `${CONDITION_BASE}/calimport_galleon_burnt.webp`, icon: '💀', category: 'event' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// TENDAY EVENT POOL
// ═══════════════════════════════════════════════════════════════════════════════

export const TENDAY_EVENTS = [
    // ── TRADE EVENTS ──────────────────────────────────────────────────────────
    {
        id: 'caravan_arrival',
        title: 'Caravan from Memnon',
        narrative: 'A massive trade caravan has arrived from Memnon, laden with silks, spices, and exotic goods. The harbor bustles with activity as merchants jostle for the best deals. Captain Bahir is offering premium rates to those who help secure the cargo.',
        districtId: 'harbor',
        factionId: 'merchants',
        category: 'trade',
        stabilityRange: [8, 20],
        phases: ['act1', 'act2'],
        weatherOverride: null,
        choices: [
            { text: 'Help secure the cargo (earn merchant trust)', skill: 'Athletics', dc: 13, successText: 'You impress the merchants with your strength and reliability. Word spreads of your competence.', failureText: 'A crate slips and shatters. The merchants eye you with disappointment.', successConsequences: { factionChanges: { merchants: 1 }, reputationChanges: { merchantTrust: 1 } }, failureConsequences: {} },
            { text: 'Investigate the cargo for contraband', skill: 'Investigation', dc: 15, successText: 'You find hidden compartments of smuggled poison. The Merchants thank you—the Underworld does not.', failureText: 'You find nothing suspicious. The merchants think you were snooping.', successConsequences: { factionChanges: { merchants: 1, underworld: -1 }, reputationChanges: { merchantTrust: 1 } }, failureConsequences: { factionChanges: { merchants: -1 } } },
            { text: 'Ignore the commotion', successText: 'You stay out of it. Life in Calimport goes on.', successConsequences: {} },
        ],
    },
    {
        id: 'trade_embargo',
        title: 'Trade Embargo Threat',
        narrative: 'The Noble Houses threaten a trade embargo against the Merchant Consortium, citing unpaid tariffs. The harbor grows tense as armed guards block cargo shipments. Both sides seek intermediaries.',
        districtId: 'harbor',
        factionId: 'nobles',
        category: 'political',
        stabilityRange: [6, 15],
        phases: ['act1', 'act2'],
        choices: [
            { text: 'Negotiate on behalf of the Merchants', skill: 'Persuasion', dc: 16, successText: 'Your smooth words broker a temporary truce. Both sides owe you.', failureText: 'The nobles dismiss you as a merchant lackey.', successConsequences: { factionChanges: { merchants: 1, nobles: 1 }, stabilityChange: 1 }, failureConsequences: { factionChanges: { nobles: -1 } } },
            { text: 'Side with the Nobles', successText: 'You publicly support the embargo. The nobles approve.', successConsequences: { factionChanges: { nobles: 1, merchants: -1 } } },
            { text: 'Exploit the chaos for personal gain', skill: 'Deception', dc: 14, successText: 'You skim profits from both sides. Nobody suspects a thing.', failureText: 'Both sides catch wind of your schemes.', successConsequences: { reputationChanges: { streetRep: 1 } }, failureConsequences: { factionChanges: { merchants: -1, nobles: -1 } } },
        ],
    },
    {
        id: 'shipwreck_salvage',
        title: 'Shipwreck Off the Coast',
        narrative: 'A merchant vessel has broken apart on the rocks outside the harbor during rough seas. Salvageable goods float in the waves, and pirates circle like vultures. The Merchant Consortium is offering bounties for recovered cargo.',
        districtId: 'harbor',
        factionId: 'merchants',
        category: 'trade',
        stabilityRange: [5, 20],
        phases: ['act1', 'act2', 'act3'],
        weatherOverride: 'rainy',
        choices: [
            { text: 'Dive for salvage (Athletics)', skill: 'Athletics', dc: 14, successText: 'You pull crates worth a fortune from the waves! Bahir is impressed.', failureText: 'The currents are too strong. You nearly drown.', successConsequences: { factionChanges: { merchants: 1 }, reputationChanges: { merchantTrust: 1 } }, failureConsequences: {} },
            { text: 'Fight off the pirates', skill: 'Combat', dc: 0, successText: 'You drive the pirates back, earning respect from the harbor guard.', successConsequences: { factionChanges: { merchants: 1, iron_serpents: -1 }, reputationChanges: { streetRep: 1 } } },
            { text: 'Sneak salvage for yourself', skill: 'Stealth', dc: 15, successText: 'You pocket some valuables before anyone notices.', failureText: 'A harbor guard spots you. Your reputation takes a hit.', successConsequences: { reputationChanges: { underworldAttention: 1 } }, failureConsequences: { factionChanges: { merchants: -1 }, reputationChanges: { merchantTrust: -1 } } },
        ],
    },

    // ── POLITICAL EVENTS ──────────────────────────────────────────────────────
    {
        id: 'noble_duel',
        title: 'Noble Duel in the Heights',
        narrative: 'Two noble houses have declared a formal duel over a disputed trade contract. The entire city watches as champions are chosen. Lady Dareth hints that she needs a skilled combatant to represent House interests.',
        districtId: 'noble_heights',
        factionId: 'nobles',
        category: 'political',
        stabilityRange: [10, 20],
        phases: ['act1', 'act2'],
        choices: [
            { text: 'Champion the duel yourself', skill: 'Athletics', dc: 16, successText: 'Victory! You earn a noble title and the admiration of the Heights.', failureText: 'You are defeated. The shame is considerable but survivable.', successConsequences: { factionChanges: { nobles: 2 }, reputationChanges: { nobleSuspicion: -2 }, stabilityChange: 1 }, failureConsequences: { factionChanges: { nobles: -1 } } },
            { text: 'Bet on the outcome', skill: 'Insight', dc: 13, successText: 'You read the fighters well and win big.', failureText: 'Your pick loses. So does your coin purse.', successConsequences: { reputationChanges: { streetRep: 1 } }, failureConsequences: {} },
            { text: 'Sabotage one of the champions', skill: 'Stealth', dc: 17, successText: 'A carefully placed laxative ensures a humiliating defeat.', failureText: 'You are caught tampering!', successConsequences: { factionChanges: { underworld: 1, nobles: -1 }, reputationChanges: { underworldAttention: 1 } }, failureConsequences: { factionChanges: { nobles: -2 }, stabilityChange: -1 } },
        ],
    },
    {
        id: 'tax_decree',
        title: 'The High Pasha\'s Tax Decree',
        narrative: 'The High Pasha announces a new tax on all magical goods, doubling prices at the bazaar. The Merchants scream exploitation, the Temples demand exemption, and the Underworld smells opportunity.',
        districtId: 'noble_heights',
        factionId: 'nobles',
        category: 'political',
        stabilityRange: [6, 18],
        phases: ['act1', 'act2', 'act3'],
        choices: [
            { text: 'Petition the Pasha for merchant exemptions', skill: 'Persuasion', dc: 17, successText: 'Your eloquent appeal earns a partial exemption. The merchants are grateful.', failureText: 'The Pasha is unmoved. You wasted everyone\'s time.', successConsequences: { factionChanges: { merchants: 1, nobles: -1 } }, failureConsequences: {} },
            { text: 'Set up a black market route', skill: 'Deception', dc: 15, successText: 'You establish a smuggling channel. The Underworld approves.', failureText: 'Guards find your stash. Awkward.', successConsequences: { factionChanges: { underworld: 1 }, reputationChanges: { underworldAttention: 1, streetRep: 1 } }, failureConsequences: { factionChanges: { nobles: -1 }, stabilityChange: -1 } },
            { text: 'Support the tax publicly', successText: 'The Nobles appreciate your loyalty. Others notice.', successConsequences: { factionChanges: { nobles: 1, merchants: -1, underworld: -1 } } },
        ],
    },

    // ── RELIGIOUS EVENTS ──────────────────────────────────────────────────────
    {
        id: 'temple_festival',
        title: 'Festival of the Burning Sun',
        narrative: 'The Temple Concordance celebrates the Festival of the Burning Sun with public prayers, free healing, and dramatic sermons. High Priestess Amara invites the faithful to join a sacred procession through the Temple Quarter.',
        districtId: 'temple_quarter',
        factionId: 'temple',
        category: 'religious',
        stabilityRange: [10, 20],
        phases: ['act1'],
        weatherOverride: 'parade',
        choices: [
            { text: 'Join the procession devoutly', skill: 'Religion', dc: 12, successText: 'Your piety shines. The Temple notes your devotion.', failureText: 'You stumble on a prayer. The priests smile kindly but notice.', successConsequences: { factionChanges: { temple: 1 }, reputationChanges: { religiousFavor: 2 } }, failureConsequences: { reputationChanges: { religiousFavor: 1 } } },
            { text: 'Pickpocket the crowd', skill: 'Sleight of Hand', dc: 15, successText: 'The festival crowd is too distracted to notice your nimble fingers.', failureText: 'A temple guard catches your hand. Public humiliation ensues.', successConsequences: { reputationChanges: { underworldAttention: 1, streetRep: 1 } }, failureConsequences: { factionChanges: { temple: -1 }, reputationChanges: { religiousFavor: -1 } } },
            { text: 'Volunteer at the healing tents', successText: 'Your kindness is noted. Brother Talif offers you a discount at his shop.', successConsequences: { factionChanges: { temple: 1 }, reputationChanges: { religiousFavor: 1 } } },
        ],
    },
    {
        id: 'prophecy_oracle',
        title: 'The Masked Oracle Speaks',
        narrative: 'The Masked Oracle of the Temple Quarter has emerged from her sanctum—an event that happens only once a decade. She speaks of "a serpent coiling beneath the golden sands" and "flame that will remake the city." The city trembles with interpretation.',
        districtId: 'temple_quarter',
        factionId: 'temple',
        category: 'religious',
        stabilityRange: [4, 16],
        phases: ['act1', 'act2'],
        choices: [
            { text: 'Seek a private audience with the Oracle', skill: 'Persuasion', dc: 18, successText: 'The Oracle whispers a personal prophecy. You gain a cryptic advantage.', failureText: 'The Temple guards bar your path. The Oracle has spoken enough.', successConsequences: { factionChanges: { temple: 1 }, reputationChanges: { religiousFavor: 2 } }, failureConsequences: {} },
            { text: 'Investigate the prophecy\'s meaning', skill: 'History', dc: 14, successText: 'You connect the prophecy to the Iron Serpents and an ancient precedent. The Archive is interested.', failureText: 'The metaphors elude you.', successConsequences: { factionChanges: { archive: 1 } }, failureConsequences: {} },
            { text: 'Dismiss it as superstition', successText: 'The merchants appreciate your pragmatism. The temple does not.', successConsequences: { factionChanges: { merchants: 1, temple: -1 } } },
        ],
    },

    // ── UNDERWORLD EVENTS ─────────────────────────────────────────────────────
    {
        id: 'smuggling_bust',
        title: 'Smuggling Ring Exposed',
        narrative: 'City guards have raided a major smuggling operation in the Bazaar. Crates of exotic poisons and stolen relics lie exposed in the street. Nura of the Crimson Ledger is rumored to be reorganizing her networks. There\'s profit — and danger — in the aftermath.',
        districtId: 'bazaar',
        factionId: 'underworld',
        category: 'underworld',
        stabilityRange: [5, 18],
        phases: ['act1', 'act2', 'act3'],
        choices: [
            { text: 'Help the guard investigation', skill: 'Investigation', dc: 14, successText: 'You help identify key smugglers. The nobles take notice.', failureText: 'The evidence is too muddled.', successConsequences: { factionChanges: { underworld: -1, nobles: 1 }, stabilityChange: 1 }, failureConsequences: {} },
            { text: 'Salvage what you can from the bust', skill: 'Stealth', dc: 14, successText: 'You pocket valuable contraband before the guards destroy it.', failureText: 'A guard spots you!', successConsequences: { reputationChanges: { underworldAttention: 1, streetRep: 1 } }, failureConsequences: { factionChanges: { nobles: -1 }, reputationChanges: { nobleSuspicion: 1 } } },
            { text: 'Offer to help Nura rebuild', skill: 'Persuasion', dc: 15, successText: 'Nura accepts your help. Welcome to the shadows.', failureText: 'Nura doesn\'t trust you enough. Yet.', successConsequences: { factionChanges: { underworld: 2 }, reputationChanges: { underworldAttention: 2 } }, failureConsequences: {} },
        ],
    },
    {
        id: 'assassination_attempt',
        title: 'Assassination in Noble Heights',
        narrative: 'A noble advisor has been found dead in his chambers, poisoned with Drow venom. Suspicion falls on the Veiled Market, but whispers point to an inside job. The city holds its breath.',
        districtId: 'noble_heights',
        factionId: 'underworld',
        category: 'underworld',
        stabilityRange: [3, 14],
        phases: ['act2', 'act3'],
        choices: [
            { text: 'Investigate the murder', skill: 'Investigation', dc: 16, successText: 'You uncover evidence pointing to an internal noble conspiracy. Explosive information.', failureText: 'The trail goes cold.', successConsequences: { factionChanges: { archive: 1 }, reputationChanges: { nobleSuspicion: 1 } }, failureConsequences: {} },
            { text: 'Pin the blame on a rival faction', skill: 'Deception', dc: 17, successText: 'The frame job sticks. Chaos erupts between factions.', failureText: 'Your deception is exposed. Everyone is furious.', successConsequences: { stabilityChange: -2 }, failureConsequences: { factionChanges: { nobles: -2, underworld: -1 }, stabilityChange: -3 } },
            { text: 'Stay silent and watch', successText: 'You observe from the shadows. Information is its own reward.', successConsequences: { reputationChanges: { underworldAttention: 1 } } },
        ],
    },
    {
        id: 'gang_war',
        title: 'Gang War in the Bazaar',
        narrative: 'Two criminal gangs clash in an alley behind the Bazaar, fighting over territory. Innocent bystanders flee as blades clash and magic sparks. The guard is overwhelmed.',
        districtId: 'bazaar',
        factionId: 'underworld',
        category: 'underworld',
        stabilityRange: [2, 12],
        phases: ['act2', 'act3'],
        choices: [
            { text: 'Help the city guard restore order', skill: 'Combat', dc: 0, successText: 'You fight bravely. The guard thanks you and the streets are safer.', successConsequences: { factionChanges: { underworld: -1 }, stabilityChange: 1, reputationChanges: { streetRep: 2 } } },
            { text: 'Join one of the gangs', skill: 'Intimidation', dc: 14, successText: 'Your show of force wins the fight for your chosen side.', failureText: 'Both gangs turn on you as an outsider.', successConsequences: { factionChanges: { underworld: 1 }, reputationChanges: { underworldAttention: 2, streetRep: 1 } }, failureConsequences: { stabilityChange: -1 } },
            { text: 'Protect the bystanders', successText: 'You shield innocents from harm. The people remember.', successConsequences: { reputationChanges: { streetRep: 1, religiousFavor: 1 }, stabilityChange: 1 } },
        ],
    },

    // ── SPECIAL EVENTS ────────────────────────────────────────────────────────
    {
        id: 'galleon_sighting',
        title: 'The Iron Serpent Galleon',
        narrative: 'A massive warship bearing the Iron Serpent banner has anchored in the harbor. Its black hull bristles with siege weapons, and iron-masked soldiers patrol the docks. Commander Krell has arrived in Calimport with a show of force.',
        districtId: 'harbor',
        factionId: 'iron_serpents',
        category: 'special',
        stabilityRange: [5, 20],
        phases: ['act1', 'act2'],
        weatherOverride: 'galleon',
        choices: [
            { text: 'Board the galleon to parley with Krell', skill: 'Persuasion', dc: 16, successText: 'Krell respects your boldness. He shares some of his plans.', failureText: 'His soldiers bar your entry. "The Commander sees no one."', successConsequences: { factionChanges: { iron_serpents: 1 } }, failureConsequences: {} },
            { text: 'Spy on the galleon\'s cargo', skill: 'Stealth', dc: 17, successText: 'You discover weapons caches destined for a coup. Dangerous knowledge.', failureText: 'Iron Serpent marines catch you skulking. A beating follows.', successConsequences: { factionChanges: { archive: 1, iron_serpents: -1 } }, failureConsequences: { factionChanges: { iron_serpents: -1 } } },
            { text: 'Report the arrival to the Nobles', successText: 'The nobles reward your loyalty and begin preparations.', successConsequences: { factionChanges: { nobles: 1, iron_serpents: -1 }, reputationChanges: { nobleSuspicion: -1 } } },
        ],
    },
    {
        id: 'magical_storm',
        title: 'The Arcane Tempest',
        narrative: 'An unnatural lightning storm erupts over Calimport, shattering windows and setting fires. Arcane energy crackles through the streets. The Silent Archive claims it\'s a sign of ancient Netherese wards failing. The Temple says it\'s divine punishment.',
        districtId: 'old_city',
        factionId: 'archive',
        category: 'special',
        stabilityRange: [3, 16],
        phases: ['act2', 'act3'],
        weatherOverride: 'lightning_storm',
        choices: [
            { text: 'Help the Archive investigate the source', skill: 'Arcana', dc: 15, successText: 'You trace the storm to failing wards beneath the Old City. Critical information.', failureText: 'The arcane energies are beyond your comprehension.', successConsequences: { factionChanges: { archive: 2 } }, failureConsequences: {} },
            { text: 'Protect citizens from falling debris', skill: 'Athletics', dc: 13, successText: 'Your heroism saves lives. The people love you.', failureText: 'The storm is too fierce. You barely survive yourself.', successConsequences: { reputationChanges: { streetRep: 2 }, stabilityChange: 1 }, failureConsequences: {} },
            { text: 'Loot abandoned shops during the chaos', skill: 'Stealth', dc: 12, successText: 'Nobody notices in the storm. You profit.', failureText: 'A guard catches you red-handed.', successConsequences: { reputationChanges: { underworldAttention: 1 } }, failureConsequences: { factionChanges: { merchants: -1 }, reputationChanges: { merchantTrust: -1 } } },
        ],
    },
    {
        id: 'cormyr_envoy',
        title: 'The Cormyr State Visit',
        narrative: 'A delegation from Cormyr arrives under the banner of diplomacy, led by a War Wizard and a Purple Dragon Knight. They claim to seek trade agreements, but the Archive suspects espionage. The Red Moon marks their arrival with an ominous omen.',
        districtId: 'noble_heights',
        factionId: 'nobles',
        category: 'special',
        stabilityRange: [8, 20],
        phases: ['act1', 'act2'],
        weatherOverride: 'cormyr_visit',
        choices: [
            { text: 'Attend the diplomatic reception', skill: 'Performance', dc: 14, successText: 'Your charm impresses the Cormyreans. New allies abroad.', failureText: 'A social faux pas. The delegation politely ignores you.', successConsequences: { factionChanges: { nobles: 1 }, reputationChanges: { nobleSuspicion: -1 } }, failureConsequences: {} },
            { text: 'Spy on the War Wizard', skill: 'Stealth', dc: 18, successText: 'You overhear plans to undermine Calishite interests. The Archive pays well for this.', failureText: 'The War Wizard detects your scrying. Very dangerous.', successConsequences: { factionChanges: { archive: 2, nobles: -1 } }, failureConsequences: { factionChanges: { nobles: -2 } } },
            { text: 'Warn the Merchant Consortium', successText: 'The merchants prepare counter-measures. They owe you.', successConsequences: { factionChanges: { merchants: 1 } } },
        ],
    },
    {
        id: 'red_moon_omen',
        title: 'The Red Moon Rises',
        narrative: 'A blood-red moon hangs over Calimport, bathing the city in crimson light. The Temple cries apocalypse. The Archive mutters about the Netherese Cycle. In the bazaar, prices for holy water triple overnight.',
        districtId: 'temple_quarter',
        factionId: 'temple',
        category: 'special',
        stabilityRange: [3, 15],
        phases: ['act2', 'act3'],
        weatherOverride: 'red_moon',
        choices: [
            { text: 'Pray at the Temple for guidance', skill: 'Religion', dc: 12, successText: 'A vision comes: you see the path ahead with sudden clarity.', failureText: 'The gods are silent tonight.', successConsequences: { factionChanges: { temple: 1 }, reputationChanges: { religiousFavor: 2 } }, failureConsequences: { reputationChanges: { religiousFavor: 1 } } },
            { text: 'Study the moon with the Archive', skill: 'Arcana', dc: 15, successText: 'You identify magical resonance patterns. The Archive values your contribution.', failureText: 'The readings are inconclusive.', successConsequences: { factionChanges: { archive: 1 } }, failureConsequences: {} },
            { text: 'Profiteer from the panic', skill: 'Deception', dc: 13, successText: 'You sell "blessed" water at massive markup. Ka-ching.', failureText: 'A priest exposes your scam.', successConsequences: { reputationChanges: { streetRep: 1 } }, failureConsequences: { factionChanges: { temple: -1 }, reputationChanges: { religiousFavor: -2 } } },
        ],
    },
    {
        id: 'parade_celebration',
        title: 'Grand Parade of the Pasha',
        narrative: 'The High Pasha declares a day of celebration to mark Calimport\'s founding anniversary. Colorful floats wind through the streets, fire dancers perform, and free wine flows in the bazaar. A perfect cover for those with hidden agendas.',
        districtId: 'bazaar',
        factionId: 'merchants',
        category: 'special',
        stabilityRange: [12, 20],
        phases: ['act1'],
        weatherOverride: 'parade',
        choices: [
            { text: 'Enjoy the festivities', successText: 'A wonderful day. You feel refreshed and the city feels united.', successConsequences: { stabilityChange: 1 } },
            { text: 'Use the cover to meet underworld contacts', skill: 'Stealth', dc: 12, successText: 'The crowd hides your meeting perfectly.', failureText: 'A guard notices you slipping into the shadows.', successConsequences: { factionChanges: { underworld: 1 }, reputationChanges: { underworldAttention: 1 } }, failureConsequences: { reputationChanges: { nobleSuspicion: 1 } } },
            { text: 'Perform for the crowd', skill: 'Performance', dc: 13, successText: 'The crowd loves you! Tips rain down.', failureText: 'Tough crowd today.', successConsequences: { reputationChanges: { streetRep: 1 } }, failureConsequences: {} },
        ],
    },

    // ── ARCHIVE / OLD CITY EVENTS ─────────────────────────────────────────────
    {
        id: 'ancient_discovery',
        title: 'Ancient Tomb Unsealed',
        narrative: 'An earthquake has cracked open a sealed tomb beneath the Old City. Strange lights and whispers emanate from the breach. Rasha the Archivist urgently seeks brave explorers before the Underworld looters arrive.',
        districtId: 'old_city',
        factionId: 'archive',
        category: 'exploration',
        stabilityRange: [5, 20],
        phases: ['act1', 'act2', 'act3'],
        choices: [
            { text: 'Explore the tomb for the Archive', skill: 'Survival', dc: 14, successText: 'You delve deep and recover ancient texts. Rasha is ecstatic.', failureText: 'A cave-in nearly traps you. You escape with nothing.', successConsequences: { factionChanges: { archive: 2 }, reputationChanges: { streetRep: 1 } }, failureConsequences: {} },
            { text: 'Sell the location to the Underworld', skill: 'Persuasion', dc: 12, successText: 'Nura pays well for the tip. The Archive will never know... probably.', failureText: 'Nura is not interested.', successConsequences: { factionChanges: { underworld: 1, archive: -1 }, reputationChanges: { underworldAttention: 1 } }, failureConsequences: {} },
            { text: 'Guard the entrance until the Archive arrives', successText: 'You keep looters away. The Archive remembers reliable friends.', successConsequences: { factionChanges: { archive: 1 } } },
        ],
    },
    {
        id: 'cult_activity',
        title: 'Cult Sighted in the Undercity',
        narrative: 'Reports of hooded figures chanting in the tunnels beneath the Old City reach the surface. The Silent Archive suspects a revived cult of the dead god Myrkul. The Temple demands immediate purification.',
        districtId: 'old_city',
        factionId: 'archive',
        category: 'religious',
        stabilityRange: [3, 14],
        phases: ['act2', 'act3'],
        choices: [
            { text: 'Infiltrate the cult', skill: 'Deception', dc: 16, successText: 'You learn their plans: a ritual to raise an ancient lich. The city must be warned.', failureText: 'They see through your disguise and attack.', successConsequences: { factionChanges: { archive: 2, temple: 1 }, stabilityChange: 1 }, failureConsequences: { stabilityChange: -1 } },
            { text: 'Lead a temple raid on the cult', skill: 'Athletics', dc: 14, successText: 'The cult is scattered. Brother Talif hails you as a champion of light.', failureText: 'The cultists flee deeper underground. The problem persists.', successConsequences: { factionChanges: { temple: 2 }, reputationChanges: { religiousFavor: 2 }, stabilityChange: 1 }, failureConsequences: {} },
            { text: 'Report to the Nobles and let them handle it', successText: 'The nobles dispatch soldiers. Slow but effective.', successConsequences: { factionChanges: { nobles: 1 }, stabilityChange: 1 } },
        ],
    },

    // ── IRON SERPENT EVENTS ───────────────────────────────────────────────────
    {
        id: 'iron_serpent_recruitment',
        title: 'Iron Serpent Press Gang',
        narrative: 'Iron Serpent soldiers are openly recruiting in the harbor district—and not always taking "no" for an answer. Citizens report intimidation and threats. Commander Krell claims he\'s "restoring order through strength."',
        districtId: 'harbor',
        factionId: 'iron_serpents',
        category: 'political',
        stabilityRange: [4, 14],
        phases: ['act2', 'act3'],
        choices: [
            { text: 'Confront the press gang', skill: 'Intimidation', dc: 15, successText: 'The soldiers back down. The people cheer.', failureText: 'The soldiers laugh at you. One shoves you to the ground.', successConsequences: { factionChanges: { iron_serpents: -1, merchants: 1 }, reputationChanges: { streetRep: 2 }, stabilityChange: 1 }, failureConsequences: { factionChanges: { iron_serpents: -1 } } },
            { text: 'Join the Iron Serpents', successText: 'Krell welcomes useful tools. You gain access to their inner circle.', successConsequences: { factionChanges: { iron_serpents: 2 }, reputationChanges: { nobleSuspicion: 1 } } },
            { text: 'Report to the Noble Houses', successText: 'The nobles issue a formal complaint. The recruiting slows.', successConsequences: { factionChanges: { nobles: 1, iron_serpents: -1 }, stabilityChange: 1 } },
        ],
    },
    {
        id: 'galleon_raid',
        title: 'Raid the Iron Galleon',
        narrative: 'The Iron Serpent galleon sits vulnerable in harbor during a watch change. Resistance fighters plan a daring raid to sabotage the vessel\'s weapons and steal intelligence documents. Will you join the assault?',
        districtId: 'harbor',
        factionId: 'iron_serpents',
        category: 'special',
        stabilityRange: [2, 10],
        phases: ['act2', 'act3'],
        weatherOverride: 'galleon_burning',
        choices: [
            { text: 'Join the raid', skill: 'Stealth', dc: 16, successText: 'The raid succeeds! The galleon burns. Krell is furious but weakened.', failureText: 'Alarms sound. You barely escape with your life.', successConsequences: { factionChanges: { iron_serpents: -2, merchants: 1 }, stabilityChange: -1 }, failureConsequences: { factionChanges: { iron_serpents: -1 }, stabilityChange: -2 } },
            { text: 'Warn Krell about the raid', successText: 'Krell is grateful. The raiders are captured. Your hands aren\'t clean.', successConsequences: { factionChanges: { iron_serpents: 2, merchants: -1 }, reputationChanges: { streetRep: -1 } } },
            { text: 'Watch from a safe distance', successText: 'You witness history from afar.', successConsequences: {} },
        ],
    },
];

// ═══════════════════════════════════════════════════════════════════════════════
// EVENT SELECTION — pick a tenday event based on game state
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Select a tenday event based on current game state.
 * @param {number} tendayNumber 
 * @param {number} cityStability 
 * @param {string} campaignPhase - 'act1', 'act2', 'act3'
 * @param {string[]} completedEventIds - events already fired
 * @returns {Object|null} selected event or null
 */
export function selectTendayEvent(tendayNumber, cityStability, campaignPhase, completedEventIds = []) {
    // Filter eligible events
    const eligible = TENDAY_EVENTS.filter(e => {
        // Not on cooldown
        if (completedEventIds.includes(e.id)) return false;
        // Stability in range
        if (cityStability < e.stabilityRange[0] || cityStability > e.stabilityRange[1]) return false;
        // Phase match
        if (!e.phases.includes(campaignPhase)) return false;
        return true;
    });

    if (eligible.length === 0) return null;

    // Seeded selection based on tenday number
    let hash = tendayNumber;
    hash = ((hash << 5) - hash + 7919) & 0x7fffffff;
    const index = hash % eligible.length;
    return eligible[index];
}
