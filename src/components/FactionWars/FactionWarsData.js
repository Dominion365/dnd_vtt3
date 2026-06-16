/**
 * FactionWarsData.js — Static Data for the Calimport Faction Wars
 * 
 * Defines all factions, districts, relationship matrix, and game constants.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// FACTIONS
// ═══════════════════════════════════════════════════════════════════════════════

export const FACTIONS = {
    merchants: {
        id: 'merchants',
        name: 'The Merchant Consortium',
        shortName: 'Merchants',
        icon: '/assets/campaign/Calimshan_adventure/calimshan_faction_wars/faction_icons/The_Merchant_Consortium.png',
        color: '#D4A937',
        accentColor: '#F0D060',
        leadership: 'Oligarchic Trade Council',
        leader: 'Sahim al-Razid',
        leaderTitle: 'Shipmaster & Trade Magnate',
        motto: 'Wealth above ideology',
        description: 'Controls harbor trade, caravans, and spice routes. Power is weighted by shipping volume and capital.',
        motivation: 'Economic Dominion — make Calimport indispensable to all southern trade.',
        endgame: 'The Gilded Cage — hyper-capitalist trade empire, mercenary companies institutionalized.',
        homeDistrict: 'harbor',
        startingStanding: 0,
        startingInfluence: 5,
    },
    nobles: {
        id: 'nobles',
        name: 'Noble Houses of Noble Heights',
        shortName: 'Nobles',
        icon: '/assets/campaign/Calimshan_adventure/calimshan_faction_wars/faction_icons/Noble Houses of Noble Heights.png',
        color: '#8B3A8B',
        accentColor: '#B060D0',
        leadership: 'Feudal Hierarchy',
        leader: 'Lord Basir Valmoran & Lady Yasmine Dareth',
        leaderTitle: 'Trade Prince & Social Manipulator',
        motto: 'Rule is birthright',
        description: 'Political authority, private armies, social power. Each house autonomous under a weak High Pasha.',
        motivation: 'Aristocratic Supremacy — trade should serve nobility.',
        endgame: 'Increased taxation, martial enforcement, merchant freedoms curtailed.',
        homeDistrict: 'noble_heights',
        startingStanding: 0,
        startingInfluence: 5,
    },
    temple: {
        id: 'temple',
        name: 'Temple Concordance',
        shortName: 'Temple',
        icon: '/assets/campaign/Calimshan_adventure/calimshan_faction_wars/faction_icons/faction_Temple_Concordance.png',
        color: '#E0C050',
        accentColor: '#FFE080',
        leadership: 'Theocratic Council',
        leader: 'High Priestess Amara el-Keth',
        leaderTitle: 'Charismatic Leader',
        motto: 'Moral Purification',
        description: 'Religious authority and divine legitimacy. Multiple temples united under consensus, but prophecy can override votes.',
        motivation: 'Moral Purification — Calimport is spiritually diseased.',
        endgame: 'The Burning Sun Decree — religious courts, public penance, suppression of arcane trade.',
        homeDistrict: 'temple_quarter',
        startingStanding: 0,
        startingInfluence: 5,
    },
    underworld: {
        id: 'underworld',
        name: 'The Veiled Market',
        shortName: 'Underworld',
        icon: '/assets/campaign/Calimshan_adventure/calimshan_faction_wars/faction_icons/faction_The_Veiled_Market.png',
        color: '#4A0E4E',
        accentColor: '#8030A0',
        leadership: 'Decentralized Cell Network',
        leader: 'Nura of the Crimson Ledger',
        leaderTitle: 'Dockside Accountant',
        motto: 'Profit through chaos',
        description: 'Smuggling, assassins, blackmail. No visible boss — coordinated through coded ledgers. Power is transactional.',
        motivation: 'Perpetual Instability — chaos ensures demand for their services.',
        endgame: 'Shadow City — officials secretly owned, open warfare replaced by quiet corruption.',
        homeDistrict: 'bazaar',
        startingStanding: 0,
        startingInfluence: 4,
    },
    archive: {
        id: 'archive',
        name: 'The Silent Archive',
        shortName: 'Archive',
        icon: '/assets/campaign/Calimshan_adventure/calimshan_faction_wars/faction_icons/faction_The_Silent_Archive.png',
        color: '#2D6B8A',
        accentColor: '#4090B0',
        leadership: 'Curated Inner Circle',
        leader: 'Rasha the Archivist',
        leaderTitle: 'Keeper of Forbidden Maps',
        motto: 'Preserve hidden truths',
        description: 'Historians, spies, tomb-delvers. Membership by invitation only. Knowledge is currency.',
        motivation: 'Preservation of Balance — fear Calimport repeating ancient collapse.',
        endgame: 'Hidden puppet governance, subtle long-term manipulation.',
        homeDistrict: 'old_city',
        startingStanding: 0,
        startingInfluence: 3,
    },
    iron_serpents: {
        id: 'iron_serpents',
        name: 'The Iron Serpents',
        shortName: 'Iron Serpents',
        icon: '/assets/campaign/Calimshan_adventure/calimshan_faction_wars/faction_icons/faction_ironserpents.png',
        color: '#4A4A4A',
        accentColor: '#808080',
        leadership: 'Militarized Hierarchy (Hidden Coil shadow)',
        leader: 'Vargus Krell',
        leaderTitle: 'Field Commander — The Iron Head',
        motto: 'Strength creates order',
        description: 'Militarized Trade Syndicate. Public face: caravan security. True power: the Hidden Coil. Krell plans to overthrow them.',
        motivation: 'Military Rule — Order through Strength.',
        endgame: 'The Iron Dominion — martial governance, public executions, end of subtle politics.',
        homeDistrict: 'harbor',
        startingStanding: -1,
        startingInfluence: 4,
    },
};

export const FACTION_IDS = Object.keys(FACTIONS);

// ═══════════════════════════════════════════════════════════════════════════════
// RELATIONSHIP MATRIX (initial values, −2 to +2)
// ═══════════════════════════════════════════════════════════════════════════════

export const INITIAL_RELATIONSHIPS = {
    merchants: { merchants: 0, nobles: 1, temple: 0, underworld: -1, archive: 0, iron_serpents: 1 },
    nobles: { merchants: 1, nobles: 0, temple: -1, underworld: 1, archive: -1, iron_serpents: 1 },
    temple: { merchants: 0, nobles: -1, temple: 0, underworld: -2, archive: 1, iron_serpents: -1 },
    underworld: { merchants: -1, nobles: 1, temple: -2, underworld: 0, archive: 0, iron_serpents: -1 },
    archive: { merchants: 0, nobles: -1, temple: 1, underworld: 0, archive: 0, iron_serpents: -1 },
    iron_serpents: { merchants: 1, nobles: 1, temple: -1, underworld: -1, archive: -1, iron_serpents: 0 },
};

// ═══════════════════════════════════════════════════════════════════════════════
// DISTRICTS
// ═══════════════════════════════════════════════════════════════════════════════

export const DISTRICTS = {
    harbor: {
        id: 'harbor',
        name: 'The Grand Harbor & Trade Ward',
        shortName: 'Harbor',
        tone: 'Wealth, maritime politics, smuggling',
        icon: '⚓',
        // Approximate positions on the calimport-map.webp (percentage-based for responsiveness)
        mapPosition: { x: 25, y: 70 },
        dominantFaction: 'merchants',
        npcs: ['Sahim al-Razid', 'Captain Veleth Marr', 'Nura of the Crimson Ledger'],
        activities: [
            { id: 'secure_cargo', name: 'Secure Cargo Contract', skill: 'Persuasion', dc: 15, description: 'Negotiate a profitable trade deal at the docks.', rewards: { gold: 50, merchantTrust: 1 }, consequences: { merchants: 1 } },
            { id: 'investigate_smuggling', name: 'Investigate Smuggling', skill: 'Investigation', dc: 14, description: 'Probe the shadowy networks running illicit goods through the harbor.', rewards: { underworldAttention: 1 }, consequences: { underworld: -1, merchants: 1 } },
            { id: 'guard_shipment', name: 'Guard Shipment', skill: 'Combat', dc: 0, description: 'Defend a merchant shipment from dockside thugs.', rewards: { streetRep: 1, gold: 30 }, consequences: { merchants: 1, iron_serpents: -1 } },
            { id: 'broker_trade', name: 'Broker Trade Deal', skill: 'Insight', dc: 14, secondarySkill: 'Persuasion', secondaryDc: 13, description: 'Mediate between rival merchants to broker a lucrative arrangement.', rewards: { gold: 75, merchantTrust: 2 }, consequences: { merchants: 1, nobles: -1 } },
        ],
    },
    bazaar: {
        id: 'bazaar',
        name: 'The Golden Bazaar District',
        shortName: 'Bazaar',
        tone: 'Colorful, chaotic, intrigue',
        icon: '🏪',
        mapPosition: { x: 50, y: 45 },
        dominantFaction: 'underworld',
        npcs: ['Zareen the Silk Matron', 'Ishad the Perfumer', 'Rafiq & Harun (Twin Jewelers)'],
        activities: [
            { id: 'gambling', name: 'Gambling', skill: 'Sleight of Hand', dc: 13, description: 'Test your luck and dexterity at the bazaar gambling dens.', rewards: { gold: 40, streetRep: 1 }, consequences: {} },
            { id: 'rare_item_hunt', name: 'Rare Item Hunt', skill: 'Investigation', dc: 14, description: 'Scour the stalls for hidden treasures and magical curiosities.', rewards: { item: true }, consequences: {} },
            { id: 'black_market', name: 'Black Market Contact', skill: 'Stealth', dc: 13, secondarySkill: 'Persuasion', secondaryDc: 14, description: 'Slip into the hidden alleys to establish connections with the black market.', rewards: { underworldAttention: 1 }, consequences: { underworld: 1 } },
            { id: 'commission_magic', name: 'Commission Magic Item', skill: 'Arcana', dc: 15, description: 'Hire an enchanter to craft a bespoke magical item.', rewards: { item: true, gold: -100 }, consequences: {} },
        ],
    },
    temple_quarter: {
        id: 'temple_quarter',
        name: 'Temple Quarter',
        shortName: 'Temple Quarter',
        tone: 'Piety, prophecy, divine politics',
        icon: '🕌',
        mapPosition: { x: 60, y: 25 },
        dominantFaction: 'temple',
        npcs: ['High Priestess Amara el-Keth', 'Brother Talif', 'Masked Oracle'],
        activities: [
            { id: 'divine_guidance', name: 'Seek Divine Guidance', skill: 'Religion', dc: 13, description: 'Pray at the temples for divine insight into your path.', rewards: { religiousFavor: 1 }, consequences: { temple: 1 } },
            { id: 'donate_temple', name: 'Donate to Temple', skill: null, dc: 0, description: 'Make a donation to gain the temple\'s favor.', rewards: { religiousFavor: 2, gold: -25 }, consequences: { temple: 1 } },
            { id: 'debate_theology', name: 'Debate Theology', skill: 'Persuasion', dc: 14, description: 'Engage the priests in philosophical discourse to gain their respect.', rewards: { religiousFavor: 1, nobleSuspicion: -1 }, consequences: { temple: 1, nobles: -1 } },
            { id: 'remove_curse', name: 'Remove Curse', skill: 'Arcana', dc: 15, description: 'Assist the temple in cleansing a corrupted relic.', rewards: { religiousFavor: 2 }, consequences: { temple: 2 } },
        ],
    },
    noble_heights: {
        id: 'noble_heights',
        name: 'Noble Heights',
        shortName: 'Noble Heights',
        tone: 'Political intrigue, manipulation',
        icon: '🏛️',
        mapPosition: { x: 75, y: 30 },
        dominantFaction: 'nobles',
        npcs: ['Lord Basir Valmoran', 'Lady Yasmine Dareth', 'Advisor Malreth'],
        activities: [
            { id: 'attend_gala', name: 'Attend Gala', skill: 'Performance', dc: 14, description: 'Navigate a glittering noble event full of hidden agendas.', rewards: { nobleSuspicion: -1 }, consequences: { nobles: 1 } },
            { id: 'spy_noble', name: 'Spy on Noble', skill: 'Stealth', dc: 15, secondarySkill: 'Investigation', secondaryDc: 14, description: 'Gather compromising information on a powerful noble house.', rewards: { nobleSuspicion: 2 }, consequences: { nobles: -1, archive: 1 } },
            { id: 'secure_patronage', name: 'Secure Patronage', skill: 'Persuasion', dc: 18, description: 'Convince a powerful lord to sponsor your endeavors.', rewards: { gold: 100, nobleSuspicion: -2 }, consequences: { nobles: 2 } },
            { id: 'forge_alliance', name: 'Forge Alliance', skill: 'Insight', dc: 14, secondarySkill: 'Deception', secondaryDc: 15, description: 'Play the game of houses to forge a political alliance.', rewards: { nobleSuspicion: -1 }, consequences: { nobles: 1, merchants: -1 } },
        ],
    },
    old_city: {
        id: 'old_city',
        name: 'The Old City',
        shortName: 'Old City',
        tone: 'Secrets, history, underground movements',
        icon: '🏚️',
        mapPosition: { x: 40, y: 65 },
        dominantFaction: 'archive',
        npcs: ['Rasha the Archivist', 'Blind Beggar Samir', 'Underground Cell Leader'],
        activities: [
            { id: 'research_ruins', name: 'Research Ancient Ruins', skill: 'History', dc: 13, description: 'Delve into forgotten archives to uncover secrets of old Calimport.', rewards: { lore: true }, consequences: { archive: 1 } },
            { id: 'map_tunnels', name: 'Map Forgotten Tunnels', skill: 'Survival', dc: 14, description: 'Navigate the crumbling tunnels beneath the old city.', rewards: { streetRep: 1 }, consequences: { archive: 1, underworld: 1 } },
            { id: 'gather_rumors', name: 'Gather Rumors', skill: 'Persuasion', dc: 12, description: 'Listen to the whispers of beggars and street-dwellers.', rewards: { event: true }, consequences: {} },
            { id: 'infiltrate_cult', name: 'Infiltrate Cult', skill: 'Deception', dc: 15, description: 'Disguise yourself to penetrate a secretive underground cult.', rewards: { underworldAttention: 2 }, consequences: { temple: -1, archive: 1 } },
        ],
    },
};

export const DISTRICT_IDS = Object.keys(DISTRICTS);

// ═══════════════════════════════════════════════════════════════════════════════
// CITY STABILITY SCALE
// ═══════════════════════════════════════════════════════════════════════════════

export const STABILITY_TIERS = [
    { min: 18, max: 20, name: 'Golden Veil', color: '#FFD700', description: 'Orderly, wealthy, confident city. Crime hidden. Politics stable.' },
    { min: 14, max: 17, name: 'Controlled Tension', color: '#90EE90', description: 'Rumors, rivalry, economic maneuvering. Manageable unrest.' },
    { min: 10, max: 13, name: 'Strained Balance', color: '#FFA500', description: 'Riots possible. Assassinations more common. Guards stretched.' },
    { min: 6, max: 9, name: 'Fractured', color: '#FF6347', description: 'Districts operate independently. Open street violence.' },
    { min: 3, max: 5, name: 'Collapse', color: '#DC143C', description: 'Factional warfare. Markets failing. Nobles fleeing.' },
    { min: 0, max: 2, name: 'Shattered Calimport', color: '#8B0000', description: 'Coup, invasion, planar disaster, or regime overthrow.' },
];

export function getStabilityTier(stability) {
    return STABILITY_TIERS.find(t => stability >= t.min && stability <= t.max) || STABILITY_TIERS[STABILITY_TIERS.length - 1];
}

// ═══════════════════════════════════════════════════════════════════════════════
// REPUTATION METERS
// ═══════════════════════════════════════════════════════════════════════════════

export const REPUTATION_METERS = {
    streetRep: { id: 'streetRep', name: 'Street Reputation', icon: '🗡️', min: 0, max: 10, default: 1 },
    merchantTrust: { id: 'merchantTrust', name: 'Merchant Trust', icon: '💰', min: 0, max: 10, default: 2 },
    religiousFavor: { id: 'religiousFavor', name: 'Religious Favor', icon: '🕯️', min: 0, max: 10, default: 1 },
    underworldAttention: { id: 'underworldAttention', name: 'Underworld Attention', icon: '🕷️', min: 0, max: 10, default: 0 },
    nobleSuspicion: { id: 'nobleSuspicion', name: 'Noble Suspicion', icon: '👑', min: 0, max: 10, default: 0 },
};

// ═══════════════════════════════════════════════════════════════════════════════
// CAMPAIGN PHASES
// ═══════════════════════════════════════════════════════════════════════════════

export const CAMPAIGN_PHASES = [
    { id: 'act1', name: 'Act I — Arrival & Embers', levels: '1–4', theme: 'Establishment & Tension', stabilityRange: [13, 20] },
    { id: 'act2', name: 'Act II — Fracture', levels: '5–8', theme: 'Lines Are Drawn', stabilityRange: [6, 14] },
    { id: 'act3', name: 'Act III — The Coil Breaks', levels: '9–13', theme: 'Regime Change', stabilityRange: [0, 10] },
];

// ═══════════════════════════════════════════════════════════════════════════════
// SKILL LIST (for skill checks)
// ═══════════════════════════════════════════════════════════════════════════════

export const SKILLS = [
    'Acrobatics', 'Animal Handling', 'Arcana', 'Athletics', 'Deception',
    'History', 'Insight', 'Intimidation', 'Investigation', 'Medicine',
    'Nature', 'Perception', 'Performance', 'Persuasion', 'Religion',
    'Sleight of Hand', 'Stealth', 'Survival',
];
