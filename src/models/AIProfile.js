/**
 * AI Profiles
 *
 * Defines the AI profiles referenced in the design document.
 */

import { getProfileById, getProfileByIdAsync, findBestProfileAsync } from '../utils/AIProfileLoader';

export const AI_ROLES = {
  SKIRMISHER: 'skirmisher',
  BRUTE: 'brute',
  CASTER: 'caster',
  CONTROLLER: 'controller',
  LEADER: 'leader'
};

export const DEFAULT_PROFILES = {

  goblin_basic_v1: {
    id: "goblin_basic_v1",
    behavior_tree: "goblin_br_follow_attack_bt",
    role: AI_ROLES.SKIRMISHER,
    weights: {
      damage: 1.0,
      survivability: 1.2, // Cares about surviving
      tactical: 0.8,
      risk: 1.5,         // Avoids risk
      resource: 1.0
    },
    tactics: {
      target_priorities: ["recent_attacker", "closest", "low_hp"],
      retreat_threshold: 0.25,
      preferred_distance: 1, // Melee
      avoid_oas: true
    },
    aggro: { investigate: true, patrol: true }
  },

  zombie_brute_v1: {
    id: "zombie_brute_v1",
    behavior_tree: "zombie_attack_bt",
    role: AI_ROLES.BRUTE,
    weights: {
      damage: 1.5,
      survivability: 0.1, // Brainless
      tactical: 0.2,
      risk: 0.1,          // Ignores risk
      resource: 0.0
    },
    tactics: {
      target_priorities: ["closest"],
      retreat_threshold: 0.0,
      preferred_distance: 1,
      avoid_oas: false
    },
    aggro: { investigate: true, patrol: false }
  },

  lich_v1: {
    id: "lich_v1",
    behavior_tree: "caster_root_bt",
    role: AI_ROLES.CASTER,
    weights: {
      damage: 1.2,
      survivability: 1.5,
      tactical: 2.0, // Very tactical
      risk: 1.2,
      resource: 0.5  // Willing to spend resources
    },
    tactics: {
      target_priorities: ["spellcaster", "closest", "low_hp"],
      preferred_distance: 6, // Ranged
      retreat_threshold: 0.3,
      use_legendary_to_interrupt: true
    },
    aggro: { investigate: true, patrol: true }
  },

  // New profiles for Gauntlet encounters
  spider_hunter_v1: {
    id: "spider_hunter_v1",
    behavior_tree: "spider_hunter_bt",
    role: AI_ROLES.CONTROLLER,
    weights: {
      damage: 0.8,
      survivability: 1.0,
      tactical: 1.8, // Web control
      risk: 1.0,
      resource: 1.2
    },
    tactics: {
      target_priorities: ["isolated", "closest", "low_hp"],
      retreat_threshold: 0.4,
      preferred_distance: 3, // Mid-range for web
      use_web: true
    },
    aggro: { investigate: true, patrol: true }
  },

  drow_scout_v1: {
    id: "drow_scout_v1",
    behavior_tree: "drow_scout_bt",
    role: AI_ROLES.SKIRMISHER,
    weights: {
      damage: 1.1,
      survivability: 1.3,
      tactical: 1.5,
      risk: 1.2,
      resource: 1.1
    },
    tactics: {
      target_priorities: ["spellcaster", "low_hp", "closest"],
      retreat_threshold: 0.3,
      preferred_distance: 4, // Ranged preference
      use_darkness: true
    },
    aggro: { investigate: true, patrol: true }
  },

  undead_leader_v1: {
    id: "undead_leader_v1",
    behavior_tree: "undead_leader_bt",
    role: AI_ROLES.LEADER,
    weights: {
      damage: 1.0,
      survivability: 1.4,
      tactical: 1.6,
      risk: 0.8,
      resource: 0.8
    },
    tactics: {
      target_priorities: ["healer", "closest"],
      retreat_threshold: 0.2,
      preferred_distance: 5,
      protect_minions: true
    },
    aggro: { investigate: false, patrol: false }
  },

  demon_swarm_v1: {
    id: "demon_swarm_v1",
    behavior_tree: "demon_swarm_bt",
    role: AI_ROLES.BRUTE,
    weights: {
      damage: 1.4,
      survivability: 0.5,
      tactical: 0.4,
      risk: 0.3,
      resource: 0.0
    },
    tactics: {
      target_priorities: ["closest", "low_hp"],
      retreat_threshold: 0.0,
      preferred_distance: 1,
      swarm_allies: true
    },
    aggro: { investigate: true, patrol: false }
  },

  devil_strike_v1: {
    id: "devil_strike_v1",
    behavior_tree: "devil_strike_bt",
    role: AI_ROLES.SKIRMISHER,
    weights: {
      damage: 1.2,
      survivability: 1.1,
      tactical: 1.4,
      risk: 1.0,
      resource: 1.0
    },
    tactics: {
      target_priorities: ["isolated", "recent_attacker"],
      retreat_threshold: 0.35,
      preferred_distance: 2,
      coordinated_attack: true
    },
    aggro: { investigate: true, patrol: true }
  }
};

export function getAIProfile(profileId) {
  // Try loading from JSON files first (synchronous - cached only)
  const loadedProfile = getProfileById(profileId);
  if (loadedProfile) {
    return loadedProfile;
  }

  // Fallback to legacy hardcoded profiles
  return DEFAULT_PROFILES[profileId] || DEFAULT_PROFILES.goblin_basic_v1;
}

/**
 * Get AI profile asynchronously (loads from file if not cached)
 * Use this when adding monsters to the battlefield for lazy loading.
 * @param {string} profileId - The profile ID to load
 * @returns {Promise<Object>} The AI profile
 */
export async function getAIProfileAsync(profileId) {
  // Try loading from JSON files first (async - will load if not cached)
  const loadedProfile = await getProfileByIdAsync(profileId);
  if (loadedProfile) {
    return loadedProfile;
  }

  // Fallback to legacy hardcoded profiles
  return DEFAULT_PROFILES[profileId] || DEFAULT_PROFILES.goblin_basic_v1;
}

/**
 * Load AI profile for a monster when it's added to the battlefield.
 * This is the preferred method for lazy loading monster AI profiles.
 * @param {Object} monsterData - The monster data (with name, type, aiProfileId)
 * @returns {Promise<Object>} The best matching AI profile
 */
export async function loadAIProfileForMonster(monsterData) {
  // Try to find the best profile match for this monster
  const profile = await findBestProfileAsync(monsterData);
  if (profile) {
    return profile;
  }
  
  // If monster has a specific aiProfile ID set, try that
  if (monsterData.aiProfileId) {
    return getAIProfileAsync(monsterData.aiProfileId);
  }
  
  // Final fallback to default goblin profile
  return DEFAULT_PROFILES.goblin_basic_v1;
}
