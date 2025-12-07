
/**
 * AI Profiles
 *
 * Defines the AI profiles referenced in the design document.
 */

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
  }
};

export function getAIProfile(profileId) {
  return DEFAULT_PROFILES[profileId] || DEFAULT_PROFILES.goblin_basic_v1;
}
