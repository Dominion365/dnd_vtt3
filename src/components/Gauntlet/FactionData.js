/**
 * FactionData.js - Complete Faction Database for "The Gauntlet in The Dark"
 * 
 * Contains all 8 factions with their themes, leaders, missions, images, and rivalries.
 * Designed for the Inter font and Glassmorphism UI theme.
 */

// Base path for faction images
const IMAGE_BASE_PATH = '/assets/campaign/gauntlet/story/webp/';

/**
 * All 8 Factions with complete data
 */
export const FACTIONS = {
    // ═══════════════════════════════════════════════════════════════════
    // HOUSE XIL'RAEN - Shadows & Forbidden Magic
    // ═══════════════════════════════════════════════════════════════════
    house_xilraen: {
        id: 'house_xilraen',
        name: "House Xil'raen",
        shortName: "Xil'raen",
        theme: 'Shadows, forbidden magic, precision cruelty',
        visualStyle: 'Black-lacquer armor, sapphire fire, spider motifs, spell-etched skin sigils',
        personality: 'Elegant, aloof, speaks with venomous calm. Every victory is leverage.',
        leader: {
            name: "Matron Nalyth Xil'raen",
            title: 'Matron',
            description: "A brilliant, cold matriarch whose mastery of shadow sorcery is legendary."
        },
        image: `${IMAGE_BASE_PATH}gauntlet_xilraen_1.webp`,
        rival: 'house_zauvirr',
        colors: {
            primary: '#1a0a2e',      // Deep shadow purple
            secondary: '#4169e1',    // Sapphire blue
            accent: '#9400d3',       // Dark violet
            glow: 'rgba(65, 105, 225, 0.4)'
        },
        missions: [
            {
                id: 'xilraen_shadows_grace',
                name: "Shadow's Grace",
                description: "Win without taking a single opportunity attack",
                trigger: 'no_opportunity_attacks',
                difficulty: 'medium',
                rewards: { gold: 35, tokens: 2, boon: 'shadow_step' }
            },
            {
                id: 'xilraen_silenced',
                name: "The Silenced",
                description: "Prevent a specific enemy from casting a spell (Counterspell, grapple, or kill)",
                trigger: 'interrupt_spell',
                difficulty: 'hard',
                rewards: { gold: 45, tokens: 3, item: 'silence_dust' }
            },
            {
                id: 'xilraen_matrons_favor',
                name: "Matron's Favor",
                description: "Use stealth or misdirection in the arena (Hide action or illusion)",
                trigger: 'use_stealth',
                difficulty: 'easy',
                rewards: { gold: 25, tokens: 1, boon: 'cloak_of_shadows' }
            },
            {
                id: 'xilraen_cut_in_dark',
                name: "A Cut in the Dark",
                description: "Deliver the killing blow to the strongest enemy",
                trigger: 'kill_marked_target',
                difficulty: 'medium',
                rewards: { gold: 40, tokens: 2, item: 'shadow_blade_oil' }
            }
        ],
        dialogue: {
            greeting: "You stand before House Xil'raen. We do not tolerate failure... or mediocrity.",
            missionAccept: "The shadows will watch your performance. Do not disappoint us.",
            missionComplete: "Adequate. The Matron notes your competence.",
            missionFailed: "Pathetic. We expected more from surface dwellers.",
            hostile: "You have chosen poorly. The darkness comes for you."
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // THE GLOOMFORGED SYNDICATE - Criminal Enterprise
    // ═══════════════════════════════════════════════════════════════════
    gloomforged_syndicate: {
        id: 'gloomforged_syndicate',
        name: "The Gloomforged Syndicate",
        shortName: "Gloomforged",
        theme: 'Deep-forged weapons, brutal pragmatism, criminal enterprise',
        visualStyle: 'Molten-edge blacksteel, glowing cracks like cooling magma, heavy chains',
        personality: 'Gruff, businesslike, completely transactional. Win = value. Lose = liability.',
        leader: {
            name: 'Forge-Boss Dranvek Malgrath',
            title: 'Forge-Boss',
            description: "A duergar crime lord with a beard of ember-ash who treats champions like living investments."
        },
        image: `${IMAGE_BASE_PATH}gauntlet_gloomforged_syndicate_1.webp`,
        rival: 'emberbrand_legion',
        colors: {
            primary: '#1a1a1a',      // Charcoal black
            secondary: '#ff4500',    // Molten orange
            accent: '#8b0000',       // Dark red
            glow: 'rgba(255, 69, 0, 0.4)'
        },
        missions: [
            {
                id: 'gloomforged_break_them',
                name: "Break Them",
                description: "Destroy an enemy's weapon or shield (Sunder or disarm)",
                trigger: 'destroy_equipment',
                difficulty: 'hard',
                rewards: { gold: 50, tokens: 3, item: 'adamantine_shard' }
            },
            {
                id: 'gloomforged_iron_tribute',
                name: "Iron Tribute",
                description: "Take heavy damage (50%+ HP lost) but remain standing at battle's end",
                trigger: 'survive_heavy_damage',
                difficulty: 'medium',
                rewards: { gold: 35, tokens: 2, boon: 'iron_skin' }
            },
            {
                id: 'gloomforged_right_tool',
                name: "Right Tool, Right Job",
                description: "Defeat an enemy using their elemental weakness",
                trigger: 'exploit_vulnerability',
                difficulty: 'medium',
                rewards: { gold: 40, tokens: 2, item: 'elemental_oil' }
            },
            {
                id: 'gloomforged_collection_run',
                name: "Collection Run",
                description: "Loot a fallen enemy during combat (use Interaction)",
                trigger: 'collect_item',
                difficulty: 'easy',
                rewards: { gold: 30, tokens: 1, item: 'random_loot' }
            }
        ],
        dialogue: {
            greeting: "Business or pleasure? Actually, don't care. What can you do for the Syndicate?",
            missionAccept: "Good. Don't make me regret this investment.",
            missionComplete: "Profitable. Here's your cut. Maybe we do business again.",
            missionFailed: "You cost me money. That's... unwise.",
            hostile: "You're a liability now. Time to collect."
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // CONSORTIUM OF THE DEEP BLOOM - Myconid Mysticism
    // ═══════════════════════════════════════════════════════════════════
    deep_bloom: {
        id: 'deep_bloom',
        name: "The Consortium of the Deep Bloom",
        shortName: "Deep Bloom",
        theme: 'Myconid mysticism, fungal growth, spore-based prophecy',
        visualStyle: 'Bioluminescent mushrooms, drifting spores, pale green and violet architecture',
        personality: 'Gentle, otherworldly, curious. Everything is "an experiment in growth."',
        leader: {
            name: "Sporemother Lyu'thaea",
            title: 'Sporemother',
            description: "A titanic myconid sovereign with a soothing telepathic voice that echoes as spores drift."
        },
        image: `${IMAGE_BASE_PATH}gauntlet_deep_bloom_1.webp`,
        rival: 'obsidian_choir',
        colors: {
            primary: '#0d2818',      // Deep forest green
            secondary: '#7cfc00',    // Bioluminescent green
            accent: '#9370db',       // Spore purple
            glow: 'rgba(124, 252, 0, 0.3)'
        },
        missions: [
            {
                id: 'bloom_observe',
                name: "Observe the Bloom",
                description: "Win using an unusual tactic (improvised weapon, environment, etc.)",
                trigger: 'unconventional_tactic',
                difficulty: 'medium',
                rewards: { gold: 35, tokens: 2, boon: 'spore_sight' }
            },
            {
                id: 'bloom_sporebound',
                name: "Sporebound",
                description: "Accept a symbiotic fungal buff before battle (grants advantage but poison vulnerability)",
                trigger: 'fungal_symbiosis',
                difficulty: 'easy',
                rewards: { gold: 25, tokens: 1, item: 'symbiote_cap' }
            },
            {
                id: 'bloom_adversity',
                name: "Growth Through Adversity",
                description: "Win while afflicted with poison, disease, or exhaustion",
                trigger: 'win_while_afflicted',
                difficulty: 'hard',
                rewards: { gold: 45, tokens: 3, boon: 'regeneration' }
            },
            {
                id: 'bloom_cycle',
                name: "The Cycle Turns",
                description: "Allow at least one enemy to be revived/healed before killing them again",
                trigger: 'defeat_revived_enemy',
                difficulty: 'medium',
                rewards: { gold: 40, tokens: 2, item: 'revival_spore' }
            }
        ],
        dialogue: {
            greeting: "Welcome, surface-walker. We sense... potential for growth in you.",
            missionAccept: "Fascinating. We shall observe your bloom with great interest.",
            missionComplete: "Beautiful. You have shown us new patterns of growth.",
            missionFailed: "A wilting... but from decay comes new life. Try again.",
            hostile: "You have rejected the cycle. We must... prune you."
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // CRYSTAL COURT OF DAZ'KUUR - Psionic Nobility
    // ═══════════════════════════════════════════════════════════════════
    crystal_court: {
        id: 'crystal_court',
        name: "The Crystal Court of Daz'Kuur",
        shortName: "Crystal Court",
        theme: 'Crystalline sorcery, refracted light, psionic nobility',
        visualStyle: 'Prismatic armor, fractured crystal growths, shimmering holographic sigils',
        personality: 'Detached, regal, mathematically precise. Aesthetic perfection is everything.',
        leader: {
            name: "Arch-Crystallier Thaelynn Daz'Kuur",
            title: 'Arch-Crystallier',
            description: "A psion-noble whose skin is veined with luminous quartz; speaks in measured, melodic statements."
        },
        image: `${IMAGE_BASE_PATH}gauntlet_crystalcourt_1.webp`,
        rival: 'veins_of_stone',
        colors: {
            primary: '#1a1a2e',      // Deep crystal blue
            secondary: '#e0ffff',    // Light cyan
            accent: '#ff69b4',       // Prismatic pink
            glow: 'rgba(224, 255, 255, 0.5)'
        },
        missions: [
            {
                id: 'crystal_refracted',
                name: "Refracted Victory",
                description: "Strike three different enemies in a single turn",
                trigger: 'hit_three_enemies_one_turn',
                difficulty: 'hard',
                rewards: { gold: 50, tokens: 3, item: 'prismatic_shard' }
            },
            {
                id: 'crystal_prism_dance',
                name: "Prism Dance",
                description: "Avoid being hit for an entire round (minimum 2 attacks targeting you)",
                trigger: 'dodge_all_attacks_round',
                difficulty: 'hard',
                rewards: { gold: 45, tokens: 3, boon: 'mirror_image' }
            },
            {
                id: 'crystal_fault_line',
                name: "Fault Line",
                description: "Attack the strongest enemy (highest CR) before any other target",
                trigger: 'attack_strongest_first',
                difficulty: 'easy',
                rewards: { gold: 30, tokens: 1, boon: 'precision_strike' }
            },
            {
                id: 'crystal_choice',
                name: "Crystal of Choice",
                description: "Perform a risky but stylish gambit (GM discretion for style points)",
                trigger: 'stylish_gambit',
                difficulty: 'medium',
                rewards: { gold: 35, tokens: 2, item: 'crystal_rose' }
            }
        ],
        dialogue: {
            greeting: "You enter the presence of perfection. State your worth in three words.",
            missionAccept: "The angles align. Show us geometric excellence.",
            missionComplete: "Exquisite. Your performance approaches... adequacy.",
            missionFailed: "Crude. Imprecise. Disappointing. Dismissed.",
            hostile: "Your flaws offend our symmetry. Shatter."
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // THE OBSIDIAN CHOIR - Necrotic Liturgy
    // ═══════════════════════════════════════════════════════════════════
    obsidian_choir: {
        id: 'obsidian_choir',
        name: "The Obsidian Choir",
        shortName: "Obsidian Choir",
        theme: 'Necrotic liturgy, resonant magic, doom-chant rituals',
        visualStyle: 'Black glass armor, floating obsidian shards, harmonic runes, deep violet glow',
        personality: 'Eerie, fanatical, speaks in choir-like plural pronouns.',
        leader: {
            name: 'Cantor-Prime Arruvien',
            title: 'Cantor-Prime',
            description: "A death-touched elf whose voice splits into multiple harmonics; believed to be partly undead."
        },
        image: `${IMAGE_BASE_PATH}gauntlet_obsidian_choir_1.webp`,
        rival: 'deep_bloom',
        colors: {
            primary: '#0a0a0a',      // Obsidian black
            secondary: '#4b0082',    // Indigo
            accent: '#8a2be2',       // Blue violet
            glow: 'rgba(75, 0, 130, 0.5)'
        },
        missions: [
            {
                id: 'choir_harmonic',
                name: "Harmonic Strike",
                description: "Score a killing blow exactly on round three of combat",
                trigger: 'kill_on_round_three',
                difficulty: 'medium',
                rewards: { gold: 40, tokens: 2, boon: 'death_ward' }
            },
            {
                id: 'choir_toll',
                name: "Choir's Toll",
                description: "Win the battle while suffering from a negative condition (frightened, blinded, etc.)",
                trigger: 'win_with_condition',
                difficulty: 'medium',
                rewards: { gold: 35, tokens: 2, item: 'obsidian_tear' }
            },
            {
                id: 'choir_dirge',
                name: "Dirge Echo",
                description: "Finish the last enemy using necrotic or thunder damage",
                trigger: 'kill_with_necrotic_thunder',
                difficulty: 'medium',
                rewards: { gold: 40, tokens: 2, item: 'resonant_crystal' }
            },
            {
                id: 'choir_voice',
                name: "A Voice for the Choir",
                description: "Make a Performance check during combat (Showboat action)",
                trigger: 'performance_check',
                difficulty: 'easy',
                rewards: { gold: 25, tokens: 1, boon: 'inspiring_presence' }
            }
        ],
        dialogue: {
            greeting: "We are many. We are one. We are the Choir. Sing with us.",
            missionAccept: "Your voice joins our harmony. Do not falter in the hymn.",
            missionComplete: "The resonance pleases us. Your note has been recorded.",
            missionFailed: "Dissonance. You have struck a false note. Atone.",
            hostile: "Your silence offends us. We shall make you a requiem."
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // HOUSE ZAUVIRR - Aristocratic Cruelty
    // ═══════════════════════════════════════════════════════════════════
    house_zauvirr: {
        id: 'house_zauvirr',
        name: "House Zauvirr",
        shortName: "Zauvirr",
        theme: 'Prestige, perfection of form, aristocratic cruelty',
        visualStyle: 'Silver filigree, violet silks, spider-lace patterns, immaculate armor',
        personality: 'Domineering, proud, flirtatious but deadly. Appearance matters as much as victory.',
        leader: {
            name: 'Lord Valas Zauvirr',
            title: 'Lord',
            description: "A charismatic duelist who treats the arena as theater; equal parts gentleman and executioner."
        },
        image: `${IMAGE_BASE_PATH}gauntlet_Zauvirr_1.webp`,
        rival: 'house_xilraen',
        colors: {
            primary: '#2d1b4e',      // Royal purple
            secondary: '#c0c0c0',    // Silver
            accent: '#dda0dd',       // Plum
            glow: 'rgba(192, 192, 192, 0.4)'
        },
        missions: [
            {
                id: 'zauvirr_fang',
                name: "Fang of Zauvirr",
                description: "Defeat an enemy with a critical hit (natural 20)",
                trigger: 'kill_with_crit',
                difficulty: 'medium',
                rewards: { gold: 40, tokens: 2, item: 'zauvirr_signet' }
            },
            {
                id: 'zauvirr_flawless',
                name: "Flawless Form",
                description: "Win without missing a single attack roll",
                trigger: 'no_missed_attacks',
                difficulty: 'hard',
                rewards: { gold: 50, tokens: 3, boon: 'true_strike' }
            },
            {
                id: 'zauvirr_pride',
                name: "House Pride",
                description: "Taunt or humiliate the final surviving enemy before killing them",
                trigger: 'taunt_last_enemy',
                difficulty: 'easy',
                rewards: { gold: 30, tokens: 1, boon: 'menacing_presence' }
            },
            {
                id: 'zauvirr_silken',
                name: "Silken Favor",
                description: "End the fight standing adjacent to a chosen ally",
                trigger: 'end_adjacent_to_ally',
                difficulty: 'easy',
                rewards: { gold: 25, tokens: 1, item: 'silk_favor' }
            }
        ],
        dialogue: {
            greeting: "Ah, fresh entertainment. Try not to bore us, darling.",
            missionAccept: "How delightful. Do make it look effortless, won't you?",
            missionComplete: "Bravo! You have earned a modicum of our respect.",
            missionFailed: "Tedious. We expected better. Perhaps we were wrong.",
            hostile: "You have embarrassed House Zauvirr. That demands blood."
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // THE EMBERBRAND LEGION - Oath-Bound Fire
    // ═══════════════════════════════════════════════════════════════════
    emberbrand_legion: {
        id: 'emberbrand_legion',
        name: "The Emberbrand Legion",
        shortName: "Emberbrand",
        theme: 'Flame, dominion, oath-bound power (Efreeti/Arabian flavor)',
        visualStyle: 'Molten brass, burning sigils, red-gold desert silks, smoke-like embers',
        personality: 'Proud, formal, intense. Treats warfare as honor and contract.',
        leader: {
            name: 'Ignivar Emberbrand',
            title: 'Commander',
            description: "A massive efreeti commander whose presence radiates waves of heat and regal command."
        },
        image: `${IMAGE_BASE_PATH}gauntlet_emberbrand_legion_1.webp`,
        rival: 'gloomforged_syndicate',
        colors: {
            primary: '#8b0000',      // Dark red
            secondary: '#ffd700',    // Gold
            accent: '#ff6347',       // Tomato/flame
            glow: 'rgba(255, 215, 0, 0.4)'
        },
        missions: [
            {
                id: 'emberbrand_blazing',
                name: "Blazing Oath",
                description: "Deal fire damage to an enemy during the fight",
                trigger: 'deal_fire_damage',
                difficulty: 'easy',
                rewards: { gold: 30, tokens: 1, item: 'ember_vial' }
            },
            {
                id: 'emberbrand_heat',
                name: "Heat of the Moment",
                description: "Deal damage on every single round of combat (no round without damage)",
                trigger: 'damage_every_round',
                difficulty: 'medium',
                rewards: { gold: 40, tokens: 2, boon: 'burning_blood' }
            },
            {
                id: 'emberbrand_burn',
                name: "Burn the Weakness",
                description: "Defeat an enemy vulnerable to fire using fire damage",
                trigger: 'exploit_fire_vulnerability',
                difficulty: 'hard',
                rewards: { gold: 45, tokens: 3, item: 'flame_tongue_oil' }
            },
            {
                id: 'emberbrand_trial',
                name: "Trial by Fire",
                description: "Enter the battle already wounded (below 75% HP)",
                trigger: 'start_wounded',
                difficulty: 'medium',
                rewards: { gold: 35, tokens: 2, boon: 'phoenix_spark' }
            }
        ],
        dialogue: {
            greeting: "You stand before the Emberbrand Legion. Honor or ashes—choose.",
            missionAccept: "The oath is sealed. Burn bright, or be consumed.",
            missionComplete: "The flames approve. You have earned our respect, warrior.",
            missionFailed: "Your fire has dimmed. Disappointing.",
            hostile: "You have broken faith. The Legion does not forgive."
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // THE VEINS OF STONE - Eternal Guardians
    // ═══════════════════════════════════════════════════════════════════
    veins_of_stone: {
        id: 'veins_of_stone',
        name: "The Veins of Stone",
        shortName: "Veins of Stone",
        theme: 'Mineral spirits, subterranean guardians, slow eternal power',
        visualStyle: 'Stone-flesh humanoids, glowing mineral veins, rune-carved monoliths',
        personality: 'Patient, impartial, ancient. They judge endurance over spectacle.',
        leader: {
            name: 'Boulder-Sage Haruum',
            title: 'Boulder-Sage',
            description: "A stoic stone giant mystic who speaks rarely, but when he does, he shakes the cavern."
        },
        image: `${IMAGE_BASE_PATH}gauntlet_veins_of_stone_1.webp`,
        rival: 'crystal_court',
        colors: {
            primary: '#2f2f2f',      // Stone gray
            secondary: '#cd853f',    // Peru/mineral brown
            accent: '#20b2aa',       // Light sea green (mineral glow)
            glow: 'rgba(205, 133, 63, 0.3)'
        },
        missions: [
            {
                id: 'stone_endurance',
                name: "Stone's Endurance",
                description: "Be targeted by enemy attacks for 3+ rounds and survive",
                trigger: 'survive_focused_attacks',
                difficulty: 'medium',
                rewards: { gold: 40, tokens: 2, boon: 'stoneskin' }
            },
            {
                id: 'stone_crushing',
                name: "Crushing Weight",
                description: "Successfully grapple and restrain a foe",
                trigger: 'grapple_enemy',
                difficulty: 'medium',
                rewards: { gold: 35, tokens: 2, item: 'boulder_band' }
            },
            {
                id: 'stone_fault',
                name: "Break the Fault",
                description: "Shove or knock an enemy prone into a hazard (lava, pit, etc.)",
                trigger: 'shove_into_hazard',
                difficulty: 'hard',
                rewards: { gold: 50, tokens: 3, item: 'tremor_stone' }
            },
            {
                id: 'stone_long_watch',
                name: "The Long Watch",
                description: "Extend the battle to 10 rounds or longer",
                trigger: 'battle_10_rounds',
                difficulty: 'hard',
                rewards: { gold: 45, tokens: 3, boon: 'mountain_stance' }
            }
        ],
        dialogue: {
            greeting: "...You come. We wait. Speak your purpose.",
            missionAccept: "...Acceptable. We shall observe. Endure.",
            missionComplete: "...Solid. You have proven... patience.",
            missionFailed: "...Crumbled. The mountain does not forget.",
            hostile: "...You erode our trust. Stone remembers."
        }
    }
};

/**
 * Get faction by ID
 */
export const getFaction = (factionId) => {
    return FACTIONS[factionId] || null;
};

/**
 * Get all factions as array
 */
export const getAllFactions = () => {
    return Object.values(FACTIONS);
};

/**
 * Get faction's rival
 */
export const getFactionRival = (factionId) => {
    const faction = FACTIONS[factionId];
    return faction ? FACTIONS[faction.rival] : null;
};

/**
 * Get all rivalry pairs
 */
export const getRivalryPairs = () => [
    { faction1: 'house_xilraen', faction2: 'house_zauvirr', theme: 'Drow noble houses competing for prestige' },
    { faction1: 'gloomforged_syndicate', faction2: 'emberbrand_legion', theme: 'Pragmatic criminals vs Honor-bound warriors' },
    { faction1: 'deep_bloom', faction2: 'obsidian_choir', theme: 'Life/growth vs Death/necrotic' },
    { faction1: 'crystal_court', faction2: 'veins_of_stone', theme: 'Speed/precision vs Endurance/patience' }
];

/**
 * Get a specific mission from a faction
 */
export const getMission = (factionId, missionId) => {
    const faction = FACTIONS[factionId];
    if (!faction) return null;
    return faction.missions.find(m => m.id === missionId) || null;
};

/**
 * Get all missions for a faction
 */
export const getFactionMissions = (factionId) => {
    const faction = FACTIONS[factionId];
    return faction ? faction.missions : [];
};

/**
 * Mission difficulty multipliers for rewards
 */
export const DIFFICULTY_MULTIPLIERS = {
    easy: 0.8,
    medium: 1.0,
    hard: 1.3
};

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * DUAL STANDING SYSTEM
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Individual Standing (-10 to +12): Per player relationship with each faction
 * Group Standing (-10 to 100): Party-wide reputation that determines sponsor access
 */

/**
 * Individual standing thresholds (-10 to +12 scale)
 * Used for personal boons and individual mission variety
 */
export const INDIVIDUAL_STANDING_THRESHOLDS = {
    CHAMPION: 10,     // Personal champion status
    FAVORED: 7,       // Personal favored status
    TRUSTED: 5,       // Personal trust
    FRIENDLY: 3,      // Personal friendliness
    NOTICED: 1,       // Personally noticed
    INDIFFERENT: 0,   // Default starting point
    DISMISSED: -1,    // Personally dismissed
    DESPISED: -4,     // Personally despised
    HOSTILE: -7       // Personally hostile
};

/**
 * Group standing thresholds (-10 to 100 scale)
 * Determines sponsor ACCESS and mission availability
 */
export const GROUP_STANDING_THRESHOLDS = {
    CHAMPIONS: 80,    // 👑 Hailed as Champions - full benefits, special rewards
    RESPECTED: 50,    // 🏆 Respect earned - full mission access
    INTERESTED: 25,   // 🤝 Interest awakens - small group missions unlock
    COLD: 10,         // ❄️ Cold reception - can meet, minimal info
    LOCKED: 0,        // 🔒 Cannot meet sponsors at all (below 10)
    HOSTILE: -5       // ⚔️ Actively working against you
};

/**
 * Group standing tier information for UI
 */
export const GROUP_STANDING_TIERS = {
    CHAMPIONS: {
        threshold: 80,
        label: 'Champions',
        icon: '👑',
        color: '#ffd700',
        description: 'Hailed as champions of the arena!'
    },
    RESPECTED: {
        threshold: 50,
        label: 'Respected',
        icon: '🏆',
        color: '#4ade80',
        description: 'The faction respects your prowess'
    },
    INTERESTED: {
        threshold: 25,
        label: 'Interested',
        icon: '🤝',
        color: '#60a5fa',
        description: 'The faction shows interest in your group'
    },
    COLD: {
        threshold: 10,
        label: 'Cold',
        icon: '❄️',
        color: '#94a3b8',
        description: 'A cold, minimal reception'
    },
    LOCKED: {
        threshold: 0,
        label: 'Unknown',
        icon: '🔒',
        color: '#64748b',
        description: 'Build reputation to meet this faction'
    },
    HOSTILE: {
        threshold: -5,
        label: 'Hostile',
        icon: '⚔️',
        color: '#ef4444',
        description: 'This faction opposes you'
    }
};

/**
 * Legacy standing thresholds (for backward compatibility)
 * @deprecated Use GROUP_STANDING_THRESHOLDS for sponsor access
 */
export const STANDING_THRESHOLDS = {
    CHAMPION: 9,      // Champion status with blessings
    FAVORED: 7,       // Elite missions, special shop items
    TRUSTED: 5,       // Bonus mission choices
    FRIENDLY: 3,      // Faction-specific missions
    NOTICED: 1,       // Face-to-face access (can meet)
    INDIFFERENT: 0,   // Default starting point
    DISMISSED: -1,    // Won't meet, must regain favor
    DESPISED: -4,     // Actively avoids you
    HOSTILE: -7       // Views you as a threat
};

/**
 * Default starting standing for all factions
 * Group starts at 0 (Unknown tier - build reputation to meet sponsors)
 * Individual starts at 0 (Indifferent)
 */
export const DEFAULT_STANDING = 0;
export const DEFAULT_GROUP_STANDING = 0;
export const DEFAULT_INDIVIDUAL_STANDING = 0;

/**
 * Individual standing bounds (-10 to +12)
 */
export const INDIVIDUAL_STANDING_BOUNDS = {
    MIN: -10,
    MAX: 12
};

/**
 * Group standing bounds (-10 to 100)
 */
export const GROUP_STANDING_BOUNDS = {
    MIN: -10,
    MAX: 100
};

/**
 * Legacy bounds (for backward compatibility)
 * @deprecated Use INDIVIDUAL_STANDING_BOUNDS or GROUP_STANDING_BOUNDS
 */
export const STANDING_BOUNDS = {
    MIN: -10,
    MAX: 10
};

/**
 * Ratio for converting individual standing gains to group standing
 * When an individual gains +2, the group gains +1 (0.5 ratio)
 */
export const INDIVIDUAL_TO_GROUP_RATIO = 0.5;

/**
 * Standing changes on mission completion
 * (Scaled for -10 to +10 range)
 */
export const STANDING_CHANGES = {
    MISSION_COMPLETE: 1,     // Gain with chosen faction
    MISSION_COMPLETE_HARD: 2, // Gain for hard mission
    RIVAL_PENALTY: -1,       // Loss with rival faction
    GIFT_SMALL: 1,           // Small gift to faction
    GIFT_LARGE: 2,           // Large/rare gift
    BETRAYAL: -3,            // Major offense against faction
    EVENT_SUCCESS: 1,        // Completed a faction event
    EVENT_CRITICAL: 2        // Critical success on event
};

/**
 * Check if a faction is dismissive (won't meet with party)
 */
export const isFactionDismissed = (standing) => {
    return standing <= STANDING_THRESHOLDS.INDIFFERENT;
};

/**
 * Check if party has face-to-face access
 */
export const hasFactionAccess = (standing) => {
    return standing >= STANDING_THRESHOLDS.NOTICED;
};

/**
 * Clamp standing to valid bounds
 */
export const clampStanding = (standing) => {
    return Math.max(STANDING_BOUNDS.MIN, Math.min(STANDING_BOUNDS.MAX, standing));
};

/**
 * Boon definitions (temporary buffs for next combat)
 */
export const BOONS = {
    shadow_step: {
        id: 'shadow_step',
        name: 'Shadow Step',
        description: 'Bonus action teleport 30ft to dim light or darkness once per combat',
        duration: 1 // 1 combat
    },
    cloak_of_shadows: {
        id: 'cloak_of_shadows',
        name: 'Cloak of Shadows',
        description: 'Advantage on Stealth checks for the next combat',
        duration: 1
    },
    iron_skin: {
        id: 'iron_skin',
        name: 'Iron Skin',
        description: 'Resistance to first 10 damage taken',
        duration: 1
    },
    spore_sight: {
        id: 'spore_sight',
        name: 'Spore Sight',
        description: 'Blindsight 10ft for the next combat',
        duration: 1
    },
    regeneration: {
        id: 'regeneration',
        name: 'Regeneration',
        description: 'Regain 2 HP at the start of each turn',
        duration: 1
    },
    mirror_image: {
        id: 'mirror_image',
        name: 'Mirror Image',
        description: 'Start combat with Mirror Image (3 duplicates)',
        duration: 1
    },
    precision_strike: {
        id: 'precision_strike',
        name: 'Precision Strike',
        description: '+2 to your first attack roll',
        duration: 1
    },
    death_ward: {
        id: 'death_ward',
        name: 'Death Ward',
        description: 'If reduced to 0 HP, drop to 1 HP instead (once)',
        duration: 1
    },
    inspiring_presence: {
        id: 'inspiring_presence',
        name: 'Inspiring Presence',
        description: 'Allies within 10ft gain +1 to saving throws',
        duration: 1
    },
    true_strike: {
        id: 'true_strike',
        name: 'True Strike',
        description: 'Advantage on your first attack roll',
        duration: 1
    },
    menacing_presence: {
        id: 'menacing_presence',
        name: 'Menacing Presence',
        description: 'First enemy you hit must make WIS save or be frightened for 1 round',
        duration: 1
    },
    burning_blood: {
        id: 'burning_blood',
        name: 'Burning Blood',
        description: 'When hit by melee attack, attacker takes 1d4 fire damage',
        duration: 1
    },
    phoenix_spark: {
        id: 'phoenix_spark',
        name: 'Phoenix Spark',
        description: 'If below 50% HP, deal +1d6 fire damage on attacks',
        duration: 1
    },
    stoneskin: {
        id: 'stoneskin',
        name: 'Stoneskin',
        description: 'Resistance to nonmagical bludgeoning, piercing, and slashing',
        duration: 1
    },
    mountain_stance: {
        id: 'mountain_stance',
        name: 'Mountain Stance',
        description: 'Cannot be moved against your will, advantage vs being knocked prone',
        duration: 1
    }
};

/**
 * Item rewards (consumables and trinkets)
 */
export const FACTION_ITEMS = {
    silence_dust: {
        id: 'silence_dust',
        name: 'Dust of Silence',
        description: 'Throw to create 10ft radius silence for 1 round',
        type: 'consumable',
        faction: 'house_xilraen'
    },
    shadow_blade_oil: {
        id: 'shadow_blade_oil',
        name: 'Shadow Blade Oil',
        description: 'Apply to weapon for +1d4 necrotic damage for 1 combat',
        type: 'consumable',
        faction: 'house_xilraen'
    },
    adamantine_shard: {
        id: 'adamantine_shard',
        name: 'Adamantine Shard',
        description: 'Can be used to deal guaranteed damage to objects',
        type: 'consumable',
        faction: 'gloomforged_syndicate'
    },
    elemental_oil: {
        id: 'elemental_oil',
        name: 'Elemental Oil',
        description: 'Choose element when applying, weapon deals that damage type',
        type: 'consumable',
        faction: 'gloomforged_syndicate'
    },
    symbiote_cap: {
        id: 'symbiote_cap',
        name: 'Symbiote Cap',
        description: 'Eat to gain advantage on CON saves but vulnerability to fire',
        type: 'consumable',
        faction: 'deep_bloom'
    },
    revival_spore: {
        id: 'revival_spore',
        name: 'Revival Spore',
        description: 'Stabilize a creature at 0 HP as a bonus action',
        type: 'consumable',
        faction: 'deep_bloom'
    },
    prismatic_shard: {
        id: 'prismatic_shard',
        name: 'Prismatic Shard',
        description: 'Throw to blind creatures in 5ft radius (CON save)',
        type: 'consumable',
        faction: 'crystal_court'
    },
    crystal_rose: {
        id: 'crystal_rose',
        name: 'Crystal Rose',
        description: 'Grants +2 to Performance and Persuasion for 1 hour',
        type: 'consumable',
        faction: 'crystal_court'
    },
    obsidian_tear: {
        id: 'obsidian_tear',
        name: 'Obsidian Tear',
        description: 'When dropped to 0 HP, deal 2d6 necrotic to nearest enemy',
        type: 'consumable',
        faction: 'obsidian_choir'
    },
    resonant_crystal: {
        id: 'resonant_crystal',
        name: 'Resonant Crystal',
        description: 'Throw to deal 2d6 thunder damage in 10ft radius',
        type: 'consumable',
        faction: 'obsidian_choir'
    },
    zauvirr_signet: {
        id: 'zauvirr_signet',
        name: 'Zauvirr Signet Ring',
        description: 'Show to gain advantage on Persuasion with Drow',
        type: 'trinket',
        faction: 'house_zauvirr'
    },
    silk_favor: {
        id: 'silk_favor',
        name: 'Silk Favor',
        description: 'A token of House Zauvirr; +1 AC when worn visibly',
        type: 'trinket',
        faction: 'house_zauvirr'
    },
    ember_vial: {
        id: 'ember_vial',
        name: 'Ember Vial',
        description: 'Throw to ignite a 5ft square for 3 rounds',
        type: 'consumable',
        faction: 'emberbrand_legion'
    },
    flame_tongue_oil: {
        id: 'flame_tongue_oil',
        name: 'Flame Tongue Oil',
        description: 'Apply to weapon for +1d6 fire damage for 1 combat',
        type: 'consumable',
        faction: 'emberbrand_legion'
    },
    boulder_band: {
        id: 'boulder_band',
        name: 'Boulder Band',
        description: 'Advantage on grapple checks while worn',
        type: 'trinket',
        faction: 'veins_of_stone'
    },
    tremor_stone: {
        id: 'tremor_stone',
        name: 'Tremor Stone',
        description: 'Throw to knock prone all creatures in 10ft (STR save)',
        type: 'consumable',
        faction: 'veins_of_stone'
    },
    random_loot: {
        id: 'random_loot',
        name: 'Syndicate Salvage',
        description: 'Random item from the Gloomforged stash',
        type: 'consumable',
        faction: 'gloomforged_syndicate'
    }
};

export default FACTIONS;
