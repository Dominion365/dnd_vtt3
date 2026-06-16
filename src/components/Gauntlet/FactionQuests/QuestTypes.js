/**
 * QuestTypes.js - Type Definitions and Constants for Faction Quest System
 * 
 * Contains all type definitions, enums, and constants used throughout
 * the Faction Quest Mission System.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// QUEST TIER SYSTEM
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Quest tiers with their requirements and characteristics
 */
export const QUEST_TIERS = {
    tier1: {
        id: 'tier1',
        name: 'Proving Ground',
        requiredStanding: 25,
        sceneCount: { min: 3, max: 5 },
        factionTax: 0.50, // 50% of rewards go to faction
        estimatedDuration: '10-20 minutes',
        complexity: 'Low',
        rewardQuality: 'Standard',
        description: 'Simple fetch, scout, or retrieval missions to prove worth',
        unlockText: 'The faction takes notice...'
    },
    tier2: {
        id: 'tier2',
        name: 'Trusted Operative',
        requiredStanding: 50,
        sceneCount: { min: 5, max: 8 },
        factionTax: 0.25, // 25% of rewards go to faction
        estimatedDuration: '20-35 minutes',
        complexity: 'Medium',
        rewardQuality: 'Elite',
        description: 'Strategic operations requiring skill and discretion',
        unlockText: "You've earned their trust..."
    },
    tier3: {
        id: 'tier3',
        name: "Champion's Gambit",
        requiredStanding: 80,
        sceneCount: { min: 8, max: 12 },
        factionTax: 0.10, // Only 10% to faction - you're almost equals now
        estimatedDuration: '35-50 minutes',
        complexity: 'High',
        rewardQuality: 'Legendary',
        description: 'Critical missions central to faction schemes',
        unlockText: 'You are their champions...'
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// SCENE TYPES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * All possible scene types in a faction quest
 */
export const SCENE_TYPES = {
    // Narrative scenes
    BRIEFING: 'BRIEFING',
    REVELATION: 'REVELATION',
    RESOLUTION: 'RESOLUTION',
    
    // Challenge scenes
    CHALLENGE_INDIVIDUAL: 'CHALLENGE_INDIVIDUAL',
    CHALLENGE_GROUP: 'CHALLENGE_GROUP',
    CHALLENGE_SEQUENTIAL: 'CHALLENGE_SEQUENTIAL',
    
    // Cooperative scenes
    JOINT_EFFORT: 'JOINT_EFFORT',
    BANTER: 'BANTER',
    
    // Choice scenes
    CHOICE_BRANCH: 'CHOICE_BRANCH',
    CHOICE_INDIVIDUAL: 'CHOICE_INDIVIDUAL',
    
    // Action scenes
    CLIMAX: 'CLIMAX',
    COMBAT_MINI: 'COMBAT_MINI'
};

/**
 * Scene type metadata
 */
export const SCENE_TYPE_INFO = {
    [SCENE_TYPES.BRIEFING]: {
        description: 'Mission introduction by faction leader',
        features: [
            'Faction leader dialogue with portrait',
            'Mission context and stakes explained',
            'Party can offer input based on class/skills',
            'Sets the scene and central meter type'
        ]
    },
    [SCENE_TYPES.REVELATION]: {
        description: 'Lore/story revelation, world-building',
        features: [
            'Faction secrets revealed',
            'World-building moments',
            'May unlock new dialogue options later',
            'Can trigger character reactions'
        ]
    },
    [SCENE_TYPES.RESOLUTION]: {
        description: 'Mission conclusion and rewards',
        features: [
            'Outcome based on success points',
            'Faction leader reaction dialogue',
            'Rewards distributed',
            'Standing changes applied'
        ]
    },
    [SCENE_TYPES.CHALLENGE_INDIVIDUAL]: {
        description: 'One character faces a test',
        features: [
            'Character selected or assigned',
            'Single skill/ability/save check',
            'Class-specific alternatives available',
            'Success/failure affects central meter'
        ]
    },
    [SCENE_TYPES.CHALLENGE_GROUP]: {
        description: 'All characters contribute to a shared goal',
        features: [
            'Every party member makes a check',
            'Threshold success (e.g., 3 of 4 must pass)',
            'Or cumulative DC (total must beat target)',
            'Major narrative beat'
        ]
    },
    [SCENE_TYPES.CHALLENGE_SEQUENTIAL]: {
        description: 'Characters act in sequence, building on each other',
        features: [
            'Turn order determined by initiative or narrative',
            'Previous success grants bonuses to next character',
            'Chain of events with escalating stakes',
            'Relay-style teamwork'
        ]
    },
    [SCENE_TYPES.JOINT_EFFORT]: {
        description: 'Two or more characters work together',
        features: [
            'Select 2-3 characters to participate',
            'Combined check mechanics',
            'Banter unlocked on success',
            'Unique interactions between specific class pairs'
        ]
    },
    [SCENE_TYPES.BANTER]: {
        description: 'Character interaction and bonding',
        features: [
            'Cross-party dialogue',
            'Class-specific reactions',
            'Builds team cohesion narrative',
            'No mechanical effect, pure roleplay'
        ]
    },
    [SCENE_TYPES.CHOICE_BRANCH]: {
        description: 'Party chooses between approaches',
        features: [
            'Multiple paths forward',
            'Some options require specific classes',
            'Each path has different challenges',
            'Affects subsequent scenes'
        ]
    },
    [SCENE_TYPES.CHOICE_INDIVIDUAL]: {
        description: 'One character makes a decision for the party',
        features: [
            'Moral or tactical dilemma',
            'Character personality matters',
            'May affect faction standing differently',
            'Other characters can react'
        ]
    },
    [SCENE_TYPES.CLIMAX]: {
        description: 'Final challenge, all hands on deck',
        features: [
            'Highest stakes checks',
            'All characters involved',
            'Multiple success paths',
            'Determines mission outcome tier'
        ]
    },
    [SCENE_TYPES.COMBAT_MINI]: {
        description: 'Brief combat encounter (not full arena fight)',
        features: [
            'Single round or quick resolution',
            'Attack rolls vs AC',
            'Quick tactical decisions',
            'Can be avoided with prior successes'
        ]
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHALLENGE TYPES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Types of challenges that can be presented in quests
 */
export const CHALLENGE_TYPES = {
    SKILL_CHECK: 'SKILL_CHECK',
    ABILITY_CHECK: 'ABILITY_CHECK',
    SAVING_THROW: 'SAVING_THROW',
    CONTEST: 'CONTEST',
    CLASS_FEATURE: 'CLASS_FEATURE',
    SPELL_CHECK: 'SPELL_CHECK',
    TOOL_PROFICIENCY: 'TOOL_PROFICIENCY',
    COMBAT_MINI: 'COMBAT_MINI',
    RESOURCE_SPEND: 'RESOURCE_SPEND',
    GROUP_CUMULATIVE: 'GROUP_CUMULATIVE'
};

/**
 * Joint effort types for cooperative challenges
 */
export const JOINT_EFFORT_TYPES = {
    COMBINED_CHECK: 'COMBINED_CHECK',
    RELAY_CHECK: 'RELAY_CHECK',
    COMPLEMENTARY_CHECK: 'COMPLEMENTARY_CHECK',
    ASSIST_CHAIN: 'ASSIST_CHAIN'
};

// ═══════════════════════════════════════════════════════════════════════════════
// DC SCALING
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * DC values by tier and difficulty
 */
export const DC_SCALING = {
    tier1: {
        easy: 10,
        medium: 12,
        hard: 14,
        veryHard: 16
    },
    tier2: {
        easy: 12,
        medium: 14,
        hard: 16,
        veryHard: 18
    },
    tier3: {
        easy: 14,
        medium: 16,
        hard: 18,
        veryHard: 20
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// METER TYPES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Central meter types for tracking quest progress
 */
export const METER_TYPES = {
    noise: {
        id: 'noise',
        label: 'Suspicion Level',
        icon: '🔊',
        min: 0,
        max: 10,
        direction: 'up_is_bad',
        failAt: 10,
        visualStyle: 'danger_bar',
        description: 'If suspicion reaches max, alarms trigger',
        thresholds: [
            { value: 3, effect: 'Guards become more alert' },
            { value: 6, effect: 'Patrols double, DC +2' },
            { value: 9, effect: 'One more mistake and alarms sound' }
        ]
    },
    collected: {
        id: 'collected',
        label: 'Items Retrieved',
        icon: '💎',
        min: 0,
        max: 8,
        direction: 'up_is_good',
        successAt: 8,
        visualStyle: 'progress_bar',
        description: 'Collect all required items for full reward',
        thresholds: [
            { value: 4, effect: 'Halfway there - bonus banter unlocked' },
            { value: 6, effect: 'Almost complete - final push' },
            { value: 8, effect: 'Perfect collection - bonus rewards' }
        ]
    },
    eliminated: {
        id: 'eliminated',
        label: 'Guards Neutralized',
        icon: '💀',
        min: 0,
        max: 6,
        direction: 'up_is_good',
        successAt: 6,
        visualStyle: 'kill_counter',
        description: 'Neutralize all guards before proceeding'
    },
    timer: {
        id: 'timer',
        label: 'Time Remaining',
        icon: '⏳',
        min: 0,
        max: 10,
        direction: 'down_is_bad',
        failAt: 0,
        visualStyle: 'countdown',
        description: 'Complete before time runs out',
        decrementOn: ['scene_complete', 'failure']
    },
    ritual: {
        id: 'ritual',
        label: 'Ritual Progress',
        icon: '🔮',
        min: 0,
        max: 100,
        direction: 'up_is_good',
        successAt: 100,
        visualStyle: 'percentage',
        description: 'Complete the ritual before interruption'
    },
    integrity: {
        id: 'integrity',
        label: 'Defenses Holding',
        icon: '🛡️',
        min: 0,
        max: 100,
        direction: 'down_is_bad',
        failAt: 0,
        visualStyle: 'health_bar',
        description: 'Keep defenses intact',
        decrementOn: ['enemy_action', 'failure']
    },
    distance: {
        id: 'distance',
        label: 'Distance to Target',
        icon: '🎯',
        min: 0,
        max: 10,
        direction: 'down_is_good',
        successAt: 0,
        visualStyle: 'chase_bar',
        description: 'Close the gap to catch the target'
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CLASS PROFILES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Class profiles for dynamic challenge generation
 */
export const CLASS_PROFILES = {
    barbarian: {
        name: 'Barbarian',
        icon: '⚔️',
        primaryStrengths: ['strength', 'constitution', 'intimidation'],
        questRoles: ['Breaker', 'Tank', 'Intimidator'],
        uniqueContributions: [
            'Break through obstacles with raw strength',
            'Endure environmental hazards',
            'Terrify enemies into submission',
            'Rage through pain'
        ],
        signatureChecks: [
            { skill: 'athletics', bonus: 'high' },
            { skill: 'intimidation', bonus: 'medium' },
            { save: 'strength', bonus: 'high' },
            { save: 'constitution', bonus: 'high' }
        ]
    },
    bard: {
        name: 'Bard',
        icon: '🎭',
        primaryStrengths: ['charisma', 'performance', 'deception', 'persuasion'],
        questRoles: ['Face', 'Distraction', 'Inspiration'],
        uniqueContributions: [
            'Talk your way through any situation',
            'Create distractions with performance',
            'Inspire allies with Bardic Inspiration',
            'Jack of all trades flexibility'
        ],
        signatureChecks: [
            { skill: 'performance', bonus: 'high' },
            { skill: 'persuasion', bonus: 'high' },
            { skill: 'deception', bonus: 'high' },
            { feature: 'bardic_inspiration' }
        ]
    },
    cleric: {
        name: 'Cleric',
        icon: '✝️',
        primaryStrengths: ['wisdom', 'religion', 'insight', 'medicine'],
        questRoles: ['Healer', 'Divine Authority', 'Undead Expert'],
        uniqueContributions: [
            'Heal and restore allies mid-mission',
            'Divine knowledge and religious authority',
            'Turn or destroy undead',
            'Blessings and protections'
        ],
        signatureChecks: [
            { skill: 'religion', bonus: 'high' },
            { skill: 'medicine', bonus: 'high' },
            { skill: 'insight', bonus: 'medium' },
            { feature: 'channel_divinity' }
        ]
    },
    druid: {
        name: 'Druid',
        icon: '🌿',
        primaryStrengths: ['wisdom', 'nature', 'animal_handling', 'survival'],
        questRoles: ['Scout (Wild Shape)', 'Nature Expert', 'Healer'],
        uniqueContributions: [
            'Wild Shape for infiltration and scouting',
            'Communicate with animals and plants',
            'Nature-based problem solving',
            'Healing and restoration'
        ],
        signatureChecks: [
            { skill: 'nature', bonus: 'high' },
            { skill: 'animal_handling', bonus: 'high' },
            { skill: 'survival', bonus: 'medium' },
            { feature: 'wild_shape' }
        ]
    },
    fighter: {
        name: 'Fighter',
        icon: '🛡️',
        primaryStrengths: ['strength', 'dexterity', 'athletics', 'combat'],
        questRoles: ['Warrior', 'Tactical Leader', 'Guardian'],
        uniqueContributions: [
            'Superior combat prowess',
            'Tactical assessment and planning',
            'Protect allies in dangerous situations',
            'Physical challenges and endurance'
        ],
        signatureChecks: [
            { skill: 'athletics', bonus: 'high' },
            { skill: 'intimidation', bonus: 'medium' },
            { combat: 'attack_roll', bonus: 'high' },
            { feature: 'action_surge' }
        ]
    },
    monk: {
        name: 'Monk',
        icon: '👊',
        primaryStrengths: ['dexterity', 'wisdom', 'acrobatics', 'stealth'],
        questRoles: ['Infiltrator', 'Speed Runner', 'Precision Striker'],
        uniqueContributions: [
            'Unmatched mobility and speed',
            'Stealth and infiltration',
            'Stunning strikes for quick takedowns',
            'Mental discipline and focus'
        ],
        signatureChecks: [
            { skill: 'acrobatics', bonus: 'high' },
            { skill: 'stealth', bonus: 'high' },
            { skill: 'insight', bonus: 'medium' },
            { feature: 'stunning_strike' }
        ]
    },
    paladin: {
        name: 'Paladin',
        icon: '⚜️',
        primaryStrengths: ['strength', 'charisma', 'persuasion', 'insight'],
        questRoles: ['Leader', 'Protector', 'Evil Detector'],
        uniqueContributions: [
            'Inspiring leadership presence',
            'Divine Sense to detect evil',
            'Lay on Hands for emergency healing',
            'Aura of protection for allies'
        ],
        signatureChecks: [
            { skill: 'persuasion', bonus: 'high' },
            { skill: 'insight', bonus: 'medium' },
            { feature: 'divine_sense' },
            { feature: 'lay_on_hands' }
        ]
    },
    ranger: {
        name: 'Ranger',
        icon: '🏹',
        primaryStrengths: ['dexterity', 'wisdom', 'survival', 'perception'],
        questRoles: ['Scout', 'Tracker', 'Trap Expert'],
        uniqueContributions: [
            'Track enemies and find hidden paths',
            'Spot traps and ambushes',
            'Navigate natural environments',
            'Ranged combat support'
        ],
        signatureChecks: [
            { skill: 'survival', bonus: 'high' },
            { skill: 'perception', bonus: 'high' },
            { skill: 'stealth', bonus: 'medium' },
            { feature: 'favored_enemy' }
        ]
    },
    rogue: {
        name: 'Rogue',
        icon: '🗡️',
        primaryStrengths: ['dexterity', 'stealth', 'thieves_tools', 'sleight_of_hand'],
        questRoles: ['Infiltrator', 'Lock Picker', 'Trap Disabler'],
        uniqueContributions: [
            'Master of stealth and shadows',
            'Open any lock, disable any trap',
            'Cunning Action for quick escapes',
            'Expertise in key skills'
        ],
        signatureChecks: [
            { skill: 'stealth', bonus: 'very_high' },
            { skill: 'thieves_tools', bonus: 'very_high' },
            { skill: 'sleight_of_hand', bonus: 'high' },
            { feature: 'cunning_action' }
        ]
    },
    sorcerer: {
        name: 'Sorcerer',
        icon: '✨',
        primaryStrengths: ['charisma', 'arcana', 'intimidation', 'metamagic'],
        questRoles: ['Raw Power', 'Magical Problem Solver', 'Blaster'],
        uniqueContributions: [
            'Raw magical power on demand',
            'Metamagic for flexible solutions',
            'Subtle spell for hidden casting',
            'Bloodline-specific abilities'
        ],
        signatureChecks: [
            { skill: 'arcana', bonus: 'high' },
            { skill: 'persuasion', bonus: 'medium' },
            { feature: 'metamagic' },
            { feature: 'sorcery_points' }
        ]
    },
    warlock: {
        name: 'Warlock',
        icon: '👁️',
        primaryStrengths: ['charisma', 'intimidation', 'arcana', 'deception'],
        questRoles: ['Dark Bargainer', 'Eldritch Power', 'Forbidden Lore'],
        uniqueContributions: [
            'Eldritch Invocations for unique solutions',
            'Patron connections for forbidden knowledge',
            'Intimidation through dark power',
            'Pact abilities (Tome, Chain, Blade)'
        ],
        signatureChecks: [
            { skill: 'intimidation', bonus: 'high' },
            { skill: 'arcana', bonus: 'high' },
            { skill: 'deception', bonus: 'medium' },
            { feature: 'eldritch_invocations' }
        ]
    },
    wizard: {
        name: 'Wizard',
        icon: '📚',
        primaryStrengths: ['intelligence', 'arcana', 'investigation', 'history'],
        questRoles: ['Knowledge', 'Ritual Caster', 'Counter-Magic'],
        uniqueContributions: [
            'Vast spell selection for any situation',
            'Ritual casting without spell slots',
            'Identify magic items and effects',
            'Historical and arcane knowledge'
        ],
        signatureChecks: [
            { skill: 'arcana', bonus: 'very_high' },
            { skill: 'investigation', bonus: 'high' },
            { skill: 'history', bonus: 'high' },
            { feature: 'ritual_casting' }
        ]
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// REWARD TABLES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Reward tables by tier
 */
export const REWARD_TABLES = {
    tier1: {
        gold: {
            base: { min: 40, max: 80 },
            perSuccess: { min: 5, max: 10 },
            greatBonus: 30
        },
        items: {
            guaranteed: 1,
            bonus: { threshold: 'great', count: 1 },
            rarity: ['common', 'uncommon'],
            rarityWeights: { common: 0.6, uncommon: 0.4 }
        },
        tokens: {
            base: 1,
            bonus: { threshold: 'great', count: 1 }
        },
        standing: {
            great: { min: 8, max: 12 },
            good: { min: 5, max: 7 },
            poor: { min: 2, max: 4 }
        }
    },
    tier2: {
        gold: {
            base: { min: 100, max: 200 },
            perSuccess: { min: 10, max: 20 },
            greatBonus: 100
        },
        items: {
            guaranteed: 2,
            bonus: { threshold: 'great', count: 2 },
            rarity: ['uncommon', 'rare'],
            rarityWeights: { uncommon: 0.6, rare: 0.4 }
        },
        tokens: {
            base: 2,
            bonus: { threshold: 'great', count: 2 }
        },
        standing: {
            great: { min: 15, max: 20 },
            good: { min: 10, max: 14 },
            poor: { min: 4, max: 8 }
        }
    },
    tier3: {
        gold: {
            base: { min: 250, max: 500 },
            perSuccess: { min: 25, max: 50 },
            greatBonus: 300
        },
        items: {
            guaranteed: 3,
            bonus: { threshold: 'great', count: 3 },
            rarity: ['rare', 'very_rare'],
            rarityWeights: { rare: 0.7, very_rare: 0.3 }
        },
        tokens: {
            base: 4,
            bonus: { threshold: 'great', count: 4 }
        },
        standing: {
            great: { min: 25, max: 35 },
            good: { min: 15, max: 24 },
            poor: { min: 8, max: 14 }
        },
        boons: {
            threshold: 'great',
            pool: 'faction_specific'
        }
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// QUEST OUTCOME TYPES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Possible quest outcomes
 */
export const QUEST_OUTCOMES = {
    GREAT: 'great',
    GOOD: 'good',
    POOR: 'poor',
    FAILED: 'failed'
};

/**
 * Success point thresholds for outcomes
 */
export const SUCCESS_THRESHOLDS = {
    great: 8,
    good: 5,
    poor: 0
};

// ═══════════════════════════════════════════════════════════════════════════════
// QUEST STATUS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Quest lifecycle states
 */
export const QUEST_STATUS = {
    AVAILABLE: 'available',
    IN_PROGRESS: 'in_progress',
    COMPLETED: 'completed',
    FAILED: 'failed',
    LOCKED: 'locked'
};

// ═══════════════════════════════════════════════════════════════════════════════
// BANTER TRIGGERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Events that can trigger banter between party members
 */
export const BANTER_TRIGGERS = {
    POST_COMBAT: 'post_combat',
    POST_SUCCESS: 'post_success',
    STEALTH_SUCCESS: 'stealth_success',
    STEALTH_JOINT_SUCCESS: 'stealth_joint_success',
    MAGIC_SUCCESS: 'magic_success',
    MORAL_CHOICE: 'moral_choice',
    INFILTRATION_SUCCESS: 'infiltration_success',
    VICTORY: 'victory',
    NATURE_SUCCESS: 'nature_success',
    LORE_REVELATION: 'lore_revelation'
};

// ═══════════════════════════════════════════════════════════════════════════════
// ALL 55 CLASS PAIRS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Complete list of all unique class pairs for banter system
 */
export const ALL_CLASS_PAIRS = [
    'barbarian_bard', 'barbarian_cleric', 'barbarian_druid', 'barbarian_fighter',
    'barbarian_monk', 'barbarian_paladin', 'barbarian_ranger', 'barbarian_rogue',
    'barbarian_sorcerer', 'barbarian_warlock', 'barbarian_wizard',
    'bard_cleric', 'bard_druid', 'bard_fighter', 'bard_monk', 'bard_paladin',
    'bard_ranger', 'bard_rogue', 'bard_sorcerer', 'bard_warlock', 'bard_wizard',
    'cleric_druid', 'cleric_fighter', 'cleric_monk', 'cleric_paladin',
    'cleric_ranger', 'cleric_rogue', 'cleric_sorcerer', 'cleric_warlock', 'cleric_wizard',
    'druid_fighter', 'druid_monk', 'druid_paladin', 'druid_ranger', 'druid_rogue',
    'druid_sorcerer', 'druid_warlock', 'druid_wizard',
    'fighter_monk', 'fighter_paladin', 'fighter_ranger', 'fighter_rogue',
    'fighter_sorcerer', 'fighter_warlock', 'fighter_wizard',
    'monk_paladin', 'monk_ranger', 'monk_rogue', 'monk_sorcerer', 'monk_warlock', 'monk_wizard',
    'paladin_ranger', 'paladin_rogue', 'paladin_sorcerer', 'paladin_warlock', 'paladin_wizard',
    'ranger_rogue', 'ranger_sorcerer', 'ranger_warlock', 'ranger_wizard',
    'rogue_sorcerer', 'rogue_warlock', 'rogue_wizard',
    'sorcerer_warlock', 'sorcerer_wizard',
    'warlock_wizard'
];

/**
 * Get the canonical key for a class pair (alphabetically sorted)
 */
export const getClassPairKey = (class1, class2) => {
    const sorted = [class1.toLowerCase(), class2.toLowerCase()].sort();
    return `${sorted[0]}_${sorted[1]}`;
};

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get the tier configuration for a quest
 */
export const getTierConfig = (tier) => {
    const tierKey = typeof tier === 'number' ? `tier${tier}` : tier;
    return QUEST_TIERS[tierKey] || QUEST_TIERS.tier1;
};

/**
 * Get DC for a given tier and difficulty
 */
export const getDC = (tier, difficulty = 'medium') => {
    const tierKey = typeof tier === 'number' ? `tier${tier}` : tier;
    return DC_SCALING[tierKey]?.[difficulty] || DC_SCALING.tier1.medium;
};

/**
 * Get class profile by class name
 */
export const getClassProfile = (className) => {
    const normalizedName = className?.toLowerCase().replace(/\s+/g, '') || '';
    return CLASS_PROFILES[normalizedName] || null;
};

/**
 * Check if a class matches a required class list
 */
export const classMatchesRequirement = (characterClass, requirement) => {
    if (!requirement) return true;
    
    const normalizedClass = characterClass?.toLowerCase().replace(/\s+/g, '') || '';
    
    if (Array.isArray(requirement)) {
        return requirement.some(req => normalizedClass.includes(req.toLowerCase()));
    }
    
    if (requirement.anyClass) {
        return requirement.anyClass.some(req => normalizedClass.includes(req.toLowerCase()));
    }
    
    if (requirement.hasClass) {
        return normalizedClass.includes(requirement.hasClass.toLowerCase());
    }
    
    return true;
};

/**
 * Determine quest outcome based on success points
 */
export const getQuestOutcome = (successPoints, thresholds = SUCCESS_THRESHOLDS) => {
    if (successPoints >= thresholds.great) return QUEST_OUTCOMES.GREAT;
    if (successPoints >= thresholds.good) return QUEST_OUTCOMES.GOOD;
    if (successPoints >= thresholds.poor) return QUEST_OUTCOMES.POOR;
    return QUEST_OUTCOMES.FAILED;
};

export default {
    QUEST_TIERS,
    SCENE_TYPES,
    SCENE_TYPE_INFO,
    CHALLENGE_TYPES,
    JOINT_EFFORT_TYPES,
    DC_SCALING,
    METER_TYPES,
    CLASS_PROFILES,
    REWARD_TABLES,
    QUEST_OUTCOMES,
    SUCCESS_THRESHOLDS,
    QUEST_STATUS,
    BANTER_TRIGGERS,
    ALL_CLASS_PAIRS,
    getClassPairKey,
    getTierConfig,
    getDC,
    getClassProfile,
    classMatchesRequirement,
    getQuestOutcome
};
