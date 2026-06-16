/**
 * PersonalMissionGenerator.js
 * Generates randomized pools of 8 personal missions for each player
 * 
 * Features:
 * - Ensures faction diversity (covers multiple factions)
 * - Mixes difficulties (2 Easy, 4 Medium, 2 Hard default)
 * - Dirty missions have configurable spawn chance
 * - Never duplicates within a player's pool
 * - Regenerates each time players enter rest phase
 */

import {
  PERSONAL_MISSIONS,
  DIFFICULTY,
  getMissionsByDifficulty,
  getDirtyMissions,
  getCleanMissions,
  getAllPersonalMissions
} from './PersonalMissionData';

// ============================================================================
// CONFIGURATION
// ============================================================================

/**
 * Default distribution of mission difficulties in an 8-mission pool
 */
export const DEFAULT_POOL_DISTRIBUTION = {
  easy: 2,
  medium: 4,
  hard: 2
};

/**
 * Chance for dirty missions to appear in the pool (0-1)
 * At 0.3, roughly 30% chance per potential dirty slot
 */
export const DIRTY_MISSION_CHANCE = 0.3;

/**
 * Maximum dirty missions allowed in a single pool
 */
export const MAX_DIRTY_MISSIONS = 2;

/**
 * Pool size - always 8 missions
 */
export const POOL_SIZE = 8;

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Shuffle an array using Fisher-Yates algorithm
 */
const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

/**
 * Get a random subset of an array
 */
const getRandomSubset = (array, count) => {
  const shuffled = shuffleArray(array);
  return shuffled.slice(0, Math.min(count, shuffled.length));
};

/**
 * Check if a mission set has good faction diversity
 * Returns the number of unique factions represented
 */
const getFactionDiversity = (missions) => {
  const factions = new Set();
  missions.forEach(mission => {
    if (mission.rewards?.factionStanding?.primary?.faction) {
      factions.add(mission.rewards.factionStanding.primary.faction);
    }
    if (mission.rewards?.factionStanding?.secondary?.faction) {
      factions.add(mission.rewards.factionStanding.secondary.faction);
    }
  });
  return factions.size;
};

// ============================================================================
// MAIN GENERATOR
// ============================================================================

/**
 * Generate a pool of 8 random personal missions for a player
 * 
 * @param {Object} options - Generation options
 * @param {Object} options.factionStandings - Player's faction standings (for potential weighting)
 * @param {string} options.characterClass - Character's class (for potential filtering)
 * @param {Array} options.excludeMissionIds - Mission IDs to exclude (e.g., recently completed)
 * @param {Object} options.distribution - Custom difficulty distribution
 * @param {number} options.dirtyChance - Override dirty mission chance
 * @returns {Array} Array of 8 mission objects
 */
export const generateMissionPool = (options = {}) => {
  const {
    factionStandings = {},
    characterClass = null,
    excludeMissionIds = [],
    distribution = DEFAULT_POOL_DISTRIBUTION,
    dirtyChance = DIRTY_MISSION_CHANCE
  } = options;

  const pool = [];
  const usedIds = new Set(excludeMissionIds);
  let dirtyCount = 0;

  // Get missions by difficulty (excluding already used)
  const getAvailableMissions = (difficulty, excludeDirty = false) => {
    return getMissionsByDifficulty(difficulty).filter(m => {
      if (usedIds.has(m.id)) return false;
      if (excludeDirty && m.isDirty) return false;
      return true;
    });
  };

  // Get dirty missions by difficulty
  const getDirtyByDifficulty = (difficulty) => {
    return getDirtyMissions().filter(m => 
      m.difficulty === difficulty && !usedIds.has(m.id)
    );
  };

  // Process each difficulty tier
  Object.entries(distribution).forEach(([difficulty, count]) => {
    for (let i = 0; i < count; i++) {
      // Decide if this slot should be dirty
      const shouldBeDirty = 
        dirtyCount < MAX_DIRTY_MISSIONS && 
        Math.random() < dirtyChance;

      let selectedMission = null;

      if (shouldBeDirty) {
        // Try to get a dirty mission of this difficulty
        const dirtyOptions = getDirtyByDifficulty(difficulty);
        if (dirtyOptions.length > 0) {
          selectedMission = dirtyOptions[Math.floor(Math.random() * dirtyOptions.length)];
          dirtyCount++;
        }
      }

      // If no dirty mission selected, get a clean one
      if (!selectedMission) {
        const cleanOptions = getAvailableMissions(difficulty, true);
        if (cleanOptions.length > 0) {
          selectedMission = cleanOptions[Math.floor(Math.random() * cleanOptions.length)];
        }
      }

      // Fallback: any available mission of this difficulty
      if (!selectedMission) {
        const anyOptions = getAvailableMissions(difficulty, false);
        if (anyOptions.length > 0) {
          selectedMission = anyOptions[Math.floor(Math.random() * anyOptions.length)];
        }
      }

      // Add to pool if found
      if (selectedMission) {
        pool.push(selectedMission);
        usedIds.add(selectedMission.id);
      }
    }
  });

  // If we don't have enough missions, fill with any available
  while (pool.length < POOL_SIZE) {
    const allAvailable = getAllPersonalMissions().filter(m => !usedIds.has(m.id));
    if (allAvailable.length === 0) break;
    
    const randomMission = allAvailable[Math.floor(Math.random() * allAvailable.length)];
    pool.push(randomMission);
    usedIds.add(randomMission.id);
  }

  // Shuffle the final pool so difficulties aren't in order
  return shuffleArray(pool);
};

/**
 * Generate mission pools for all players in the party
 * 
 * @param {Array} playerIds - Array of player character IDs
 * @param {Object} globalOptions - Options to apply to all pools
 * @returns {Object} Map of characterId -> mission pool array
 */
export const generateMissionPoolsForParty = (playerIds, globalOptions = {}) => {
  const pools = {};
  
  playerIds.forEach(playerId => {
    pools[playerId] = generateMissionPool({
      ...globalOptions,
      // Each player gets their own random pool
    });
  });

  return pools;
};

/**
 * Generate a mission pool with guaranteed faction coverage
 * Tries to ensure at least 6 different factions are represented
 * 
 * @param {Object} options - Same as generateMissionPool
 * @returns {Array} Array of 8 mission objects
 */
export const generateDiversePool = (options = {}) => {
  const maxAttempts = 10;
  let bestPool = null;
  let bestDiversity = 0;

  for (let i = 0; i < maxAttempts; i++) {
    const pool = generateMissionPool(options);
    const diversity = getFactionDiversity(pool);
    
    if (diversity > bestDiversity) {
      bestPool = pool;
      bestDiversity = diversity;
    }
    
    // If we hit 6+ factions, that's good enough
    if (diversity >= 6) break;
  }

  return bestPool;
};

/**
 * Initialize mission progress tracking for a selected mission
 * 
 * @param {Object} mission - The mission object
 * @returns {Object} Initial progress state
 */
export const initializePersonalMissionProgress = (mission) => {
  if (!mission?.trigger) {
    return { current: 0, target: 0, completed: false };
  }

  const { type, target } = mission.trigger;

  // Base progress structure
  const progress = {
    missionId: mission.id,
    current: 0,
    target: typeof target === 'number' ? target : 1,
    completed: false,
    startedAt: Date.now(),
    
    // Additional tracking based on mission type
    tracking: {}
  };

  // Add specific tracking fields based on trigger type
  switch (type) {
    case 'crowd_please_count':
      progress.tracking.crowdPleaseCount = 0;
      break;
      
    case 'crowd_please_only_turns':
      progress.tracking.crowdPleaseOnlyTurns = 0;
      progress.tracking.currentTurnActions = [];
      break;
      
    case 'kill_after_crowd_please':
      progress.tracking.lastCrowdPleaseTurn = null;
      progress.tracking.killAfterCrowdPlease = false;
      break;
      
    case 'most_damage_to_highest_cr':
      progress.tracking.damageToHighestCR = 0;
      progress.tracking.highestCRTargetId = null;
      break;
      
    case 'total_movement':
      progress.tracking.totalMovement = 0;
      break;
      
    case 'consecutive_engagement_kill':
      progress.tracking.engagedTargetId = null;
      progress.tracking.consecutiveRounds = 0;
      progress.tracking.killedEngagedTarget = false;
      break;
      
    case 'revive_and_damage':
      progress.tracking.wasKnockedOut = false;
      progress.tracking.wasRevived = false;
      progress.tracking.dealtDamageAfterRevive = false;
      break;
      
    case 'damage_while_impaired':
      progress.tracking.isImpaired = false;
      progress.tracking.damageWhileImpaired = 0;
      progress.tracking.maxSingleTurnDamage = 0;
      break;
      
    case 'skip_turn_then_kill':
      progress.tracking.skippedTurn = false;
      progress.tracking.killedAfterSkip = false;
      break;
      
    case 'survive_bloodied':
      progress.tracking.droppedBelow25 = false;
      progress.tracking.survivedToEnd = false;
      break;
      
    case 'ally_damage':
      progress.tracking.damageToAllies = 0;
      break;
      
    case 'idle_while_ally_down':
      progress.tracking.idleTurnsWhileAllyDown = 0;
      break;
      
    case 'aoe_ally_enemy':
      progress.tracking.hitAllyAndEnemy = false;
      break;
      
    case 'steal_kill':
      progress.tracking.stoleKill = false;
      break;
      
    case 'ignore_downed_ally':
      progress.tracking.ignoredDownedAlly = false;
      break;
      
    case 'crowd_please_after_ally_hurt':
      progress.tracking.allyJustHurt = false;
      progress.tracking.crowdPleasedAfterHurt = false;
      break;
      
    default:
      // No special tracking needed
      break;
  }

  return progress;
};

/**
 * Get a summary of mission pool contents for display
 * 
 * @param {Array} pool - Array of mission objects
 * @returns {Object} Summary statistics
 */
export const getMissionPoolSummary = (pool) => {
  if (!pool || !Array.isArray(pool)) {
    return {
      total: 0,
      byDifficulty: { easy: 0, medium: 0, hard: 0 },
      dirtyCount: 0,
      factionDiversity: 0,
      factions: []
    };
  }

  const byDifficulty = {
    easy: pool.filter(m => m.difficulty === DIFFICULTY.EASY).length,
    medium: pool.filter(m => m.difficulty === DIFFICULTY.MEDIUM).length,
    hard: pool.filter(m => m.difficulty === DIFFICULTY.HARD).length
  };

  const dirtyCount = pool.filter(m => m.isDirty).length;
  
  const factions = new Set();
  pool.forEach(m => {
    if (m.rewards?.factionStanding?.primary?.faction) {
      factions.add(m.rewards.factionStanding.primary.faction);
    }
  });

  return {
    total: pool.length,
    byDifficulty,
    dirtyCount,
    factionDiversity: factions.size,
    factions: Array.from(factions)
  };
};

export default {
  generateMissionPool,
  generateMissionPoolsForParty,
  generateDiversePool,
  initializePersonalMissionProgress,
  getMissionPoolSummary,
  DEFAULT_POOL_DISTRIBUTION,
  DIRTY_MISSION_CHANCE,
  MAX_DIRTY_MISSIONS,
  POOL_SIZE
};
