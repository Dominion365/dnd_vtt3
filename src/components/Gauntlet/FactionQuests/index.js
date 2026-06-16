/**
 * FactionQuests/index.js - Central Registry and Exports
 * 
 * Main entry point for the Faction Quest Mission System.
 * Provides access to quest data, engine, and utilities.
 * 
 * Created: 2024-12-30
 * 
 * Files in this module:
 * - QuestTypes.js: Type definitions, constants, and class profiles
 * - QuestEngine.js: Core quest execution engine
 * - QuestChallenges.js: Challenge resolution system
 * - QuestBanterGenerator.js: Cross-party character banter (55 class pairs)
 * - QuestRewards.js: Reward generation and distribution
 * - QuestMeterManager.js: Central meter management
 * - QuestRegistry.js: Quest data storage and lookup
 */

// Core systems
export { default as QuestEngine, QuestEngine as QuestEngineClass } from './QuestEngine';

// Challenge system
export { 
    QuestChallenges, 
    resolveChallenge, 
    resolveCombatChallenge,
    resolveContest,
    resolveCombinedCheck,
    resolveRelayCheck,
    resolveComplementaryCheck,
    resolveAssistChain,
    resolveGroupCumulative,
    resolveGroupThreshold
} from './QuestChallenges';

// Rewards system
export { 
    QuestRewards, 
    generateRewards, 
    distributeRewards 
} from './QuestRewards';

// Meter management
export { 
    QuestMeterManager, 
    createMeterState, 
    applyMeterEffect, 
    checkMeterCondition 
} from './QuestMeterManager';

// Banter system
export { 
    QuestBanterGenerator, 
    getBanterForPair, 
    getRandomBanter,
    getAvailableTriggers
} from './QuestBanterGenerator';

// Types, constants, and utilities
export {
    // Tier system
    QUEST_TIERS,
    getTierConfig,
    
    // Scene types
    SCENE_TYPES,
    SCENE_TYPE_INFO,
    
    // Challenge types
    CHALLENGE_TYPES,
    JOINT_EFFORT_TYPES,
    
    // DC scaling
    DC_SCALING,
    getDC,
    
    // Meter types
    METER_TYPES,
    
    // Class profiles
    CLASS_PROFILES,
    getClassProfile,
    classMatchesRequirement,
    
    // Reward tables
    REWARD_TABLES,
    
    // Outcomes
    QUEST_OUTCOMES,
    SUCCESS_THRESHOLDS,
    getQuestOutcome,
    
    // Status
    QUEST_STATUS,
    
    // Banter
    BANTER_TRIGGERS,
    ALL_CLASS_PAIRS,
    getClassPairKey
} from './QuestTypes';

// Quest data loaders
export { 
    getQuest, 
    getQuestsByFaction,
    getQuestsByFaction as getQuestsForFaction, // Alias for compatibility
    getQuestsByTier, 
    getAvailableQuests,
    getAllQuests,
    registerQuest,
    Quests
} from './QuestRegistry';

// UI Components
export {
    QuestCentralDisplay,
    QuestPlayerHUD,
    QuestDialogue,
    QuestChallenge,
    QuestChoice,
    QuestBanter,
    QuestResolution
} from './components';
