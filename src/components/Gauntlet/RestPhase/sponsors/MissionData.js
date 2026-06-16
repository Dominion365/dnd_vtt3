/**
 * MissionData.js
 * All mission definitions for the Gauntlet sponsor system
 * Personal missions (per character) and Group missions (party-wide)
 */

// ============================================================================
// PERSONAL MISSIONS
// ============================================================================

export const PERSONAL_MISSIONS = {
  // === KILL MISSIONS ===
  slay_three: {
    id: 'slay_three',
    name: 'Slay Three Foes',
    description: 'Personally defeat 3 enemies.',
    shortDescription: 'Kill 3 enemies',
    trigger: { type: 'kill_count', target: 3 },
    rewards: { crowdFavor: 5, gold: 20 },
    penalties: { crowdFavor: -5, factionStanding: -5 },
    difficulty: 'easy',
    icon: '💀',
    factionAffinity: ['obsidian_choir']
  },

  executioner: {
    id: 'executioner',
    name: 'The Executioner',
    description: 'Deliver the killing blow to 5 enemies.',
    shortDescription: 'Kill 5 enemies',
    trigger: { type: 'kill_count', target: 5 },
    rewards: { crowdFavor: 10, gold: 40 },
    penalties: { crowdFavor: -8, factionStanding: -8 },
    difficulty: 'medium',
    icon: '⚰️',
    factionAffinity: ['obsidian_choir', 'house_xilraen']
  },

  first_blood: {
    id: 'first_blood',
    name: 'First Blood',
    description: 'Be the first to kill an enemy in combat.',
    shortDescription: 'Get first kill',
    trigger: { type: 'first_kill', target: true },
    rewards: { crowdFavor: 6, gold: 25 },
    penalties: { crowdFavor: -4, factionStanding: -4 },
    difficulty: 'easy',
    icon: '🩸',
    factionAffinity: ['house_zauvirr', 'emberbrand_legion']
  },

  // === DAMAGE MISSIONS ===
  heavy_hitter: {
    id: 'heavy_hitter',
    name: 'Heavy Hitter',
    description: 'Deal at least 50 damage total.',
    shortDescription: 'Deal 50 damage',
    trigger: { type: 'damage_dealt', target: 50 },
    rewards: { crowdFavor: 6, gold: 25 },
    penalties: { crowdFavor: -4, factionStanding: -4 },
    difficulty: 'easy',
    icon: '💥',
    factionAffinity: ['emberbrand_legion']
  },

  devastating_force: {
    id: 'devastating_force',
    name: 'Devastating Force',
    description: 'Deal at least 100 damage total.',
    shortDescription: 'Deal 100 damage',
    trigger: { type: 'damage_dealt', target: 100 },
    rewards: { crowdFavor: 12, gold: 50 },
    penalties: { crowdFavor: -8, factionStanding: -8 },
    difficulty: 'medium',
    icon: '💢',
    factionAffinity: ['emberbrand_legion']
  },

  one_shot: {
    id: 'one_shot',
    name: 'One Shot',
    description: 'Deal 30 or more damage in a single attack.',
    shortDescription: 'Single attack 30+ dmg',
    trigger: { type: 'single_attack_damage', target: 30 },
    rewards: { crowdFavor: 8, gold: 35 },
    penalties: { crowdFavor: -5, factionStanding: -5 },
    difficulty: 'medium',
    icon: '🎯',
    factionAffinity: ['crystal_court', 'emberbrand_legion']
  },

  // === SURVIVAL MISSIONS ===
  untouchable: {
    id: 'untouchable',
    name: 'Untouchable',
    description: 'Take no damage during the entire combat.',
    shortDescription: 'Take 0 damage',
    trigger: { type: 'no_damage_taken', target: true },
    rewards: { crowdFavor: 15, gold: 60 },
    penalties: { crowdFavor: -10, factionStanding: -10 },
    difficulty: 'hard',
    icon: '✨',
    factionAffinity: ['crystal_court', 'house_zauvirr']
  },

  last_one_standing: {
    id: 'last_one_standing',
    name: 'Last One Standing',
    description: 'Be conscious when combat ends.',
    shortDescription: 'Stay conscious',
    trigger: { type: 'conscious_at_end', target: true },
    rewards: { crowdFavor: 4, gold: 15 },
    penalties: { crowdFavor: -3, factionStanding: -3 },
    difficulty: 'easy',
    icon: '🏆',
    factionAffinity: ['stone_covenant']
  },

  survivor: {
    id: 'survivor',
    name: 'Survivor',
    description: 'End combat with more than 50% of your HP.',
    shortDescription: 'End with 50%+ HP',
    trigger: { type: 'hp_percentage_end', target: 50 },
    rewards: { crowdFavor: 5, gold: 20 },
    penalties: { crowdFavor: -4, factionStanding: -4 },
    difficulty: 'easy',
    icon: '❤️',
    factionAffinity: ['stone_covenant']
  },

  // === STYLE MISSIONS ===
  critical_master: {
    id: 'critical_master',
    name: 'Critical Master',
    description: 'Land 3 critical hits.',
    shortDescription: 'Get 3 crits',
    trigger: { type: 'critical_hits', target: 3 },
    rewards: { crowdFavor: 12, gold: 45 },
    penalties: { crowdFavor: -7, factionStanding: -7 },
    difficulty: 'medium',
    icon: '⭐',
    factionAffinity: ['house_zauvirr', 'crystal_court']
  },

  showman: {
    id: 'showman',
    name: 'The Showman',
    description: 'Successfully perform 2 showboat actions.',
    shortDescription: 'Showboat 2x',
    trigger: { type: 'showboat_success', target: 2 },
    rewards: { crowdFavor: 10, gold: 30 },
    penalties: { crowdFavor: -6, factionStanding: -6 },
    difficulty: 'medium',
    icon: '🎭',
    factionAffinity: ['house_zauvirr']
  },

  no_misses: {
    id: 'no_misses',
    name: 'Perfect Precision',
    description: 'Don\'t miss a single attack roll.',
    shortDescription: 'No missed attacks',
    trigger: { type: 'no_misses', target: true },
    rewards: { crowdFavor: 14, gold: 55 },
    penalties: { crowdFavor: -9, factionStanding: -9 },
    difficulty: 'hard',
    icon: '🎯',
    factionAffinity: ['crystal_court']
  },

  // === TACTICAL MISSIONS ===
  controller: {
    id: 'controller',
    name: 'Battlefield Controller',
    description: 'Apply conditions (prone, grappled, etc.) to 3 different enemies.',
    shortDescription: 'Apply 3 conditions',
    trigger: { type: 'conditions_applied', target: 3 },
    rewards: { crowdFavor: 8, gold: 35 },
    penalties: { crowdFavor: -5, factionStanding: -5 },
    difficulty: 'medium',
    icon: '🕸️',
    factionAffinity: ['crystal_court', 'verdant_bloom']
  },

  protector: {
    id: 'protector',
    name: 'The Protector',
    description: 'No ally falls to 0 HP during combat.',
    shortDescription: 'No allies downed',
    trigger: { type: 'no_ally_downed', target: true },
    rewards: { crowdFavor: 10, gold: 40 },
    penalties: { crowdFavor: -8, factionStanding: -8 },
    difficulty: 'hard',
    icon: '🛡️',
    factionAffinity: ['stone_covenant', 'emberbrand_legion']
  },

  healer: {
    id: 'healer',
    name: 'Combat Medic',
    description: 'Heal allies for a total of 30 HP.',
    shortDescription: 'Heal 30 HP to allies',
    trigger: { type: 'healing_dealt', target: 30 },
    rewards: { crowdFavor: 7, gold: 30 },
    penalties: { crowdFavor: -5, factionStanding: -5 },
    difficulty: 'medium',
    icon: '💚',
    factionAffinity: ['verdant_bloom', 'stone_covenant']
  },

  // === MAGIC MISSIONS ===
  arcane_barrage: {
    id: 'arcane_barrage',
    name: 'Arcane Barrage',
    description: 'Cast 5 spells during combat.',
    shortDescription: 'Cast 5 spells',
    trigger: { type: 'spells_cast', target: 5 },
    rewards: { crowdFavor: 7, gold: 30 },
    penalties: { crowdFavor: -5, factionStanding: -5 },
    difficulty: 'medium',
    icon: '🌟',
    factionAffinity: ['crystal_court', 'verdant_bloom']
  },

  spell_slayer: {
    id: 'spell_slayer',
    name: 'Spell Slayer',
    description: 'Kill 2 enemies using spell damage.',
    shortDescription: 'Kill 2 with spells',
    trigger: { type: 'spell_kills', target: 2 },
    rewards: { crowdFavor: 9, gold: 35 },
    penalties: { crowdFavor: -6, factionStanding: -6 },
    difficulty: 'medium',
    icon: '⚡',
    factionAffinity: ['verdant_bloom', 'obsidian_choir']
  },

  // === STEALTH MISSIONS ===
  silent_killer: {
    id: 'silent_killer',
    name: 'Silent Killer',
    description: 'Kill an enemy while hidden.',
    shortDescription: 'Kill while hidden',
    trigger: { type: 'hidden_kill', target: 1 },
    rewards: { crowdFavor: 8, gold: 30 },
    penalties: { crowdFavor: -5, factionStanding: -5 },
    difficulty: 'medium',
    icon: '🗡️',
    factionAffinity: ['house_xilraen']
  },

  shadow_dancer: {
    id: 'shadow_dancer',
    name: 'Shadow Dancer',
    description: 'Enter hidden status 3 times during combat.',
    shortDescription: 'Hide 3 times',
    trigger: { type: 'times_hidden', target: 3 },
    rewards: { crowdFavor: 10, gold: 40 },
    penalties: { crowdFavor: -7, factionStanding: -7 },
    difficulty: 'hard',
    icon: '👤',
    factionAffinity: ['house_xilraen', 'gilded_syndicate']
  },

  // === GOLD MISSIONS ===
  treasure_hunter: {
    id: 'treasure_hunter',
    name: 'Treasure Hunter',
    description: 'Pick up at least 3 items from the ground during combat.',
    shortDescription: 'Loot 3 items',
    trigger: { type: 'items_looted', target: 3 },
    rewards: { crowdFavor: 4, gold: 50 },
    penalties: { crowdFavor: -3, factionStanding: -3 },
    difficulty: 'easy',
    icon: '💰',
    factionAffinity: ['gilded_syndicate']
  },

  efficient_killer: {
    id: 'efficient_killer',
    name: 'Efficient Killer',
    description: 'Kill 2 enemies without taking damage.',
    shortDescription: 'Kill 2 untouched',
    trigger: { type: 'kills_without_damage', target: 2 },
    rewards: { crowdFavor: 11, gold: 45 },
    penalties: { crowdFavor: -7, factionStanding: -7 },
    difficulty: 'hard',
    icon: '🎖️',
    factionAffinity: ['gilded_syndicate', 'house_xilraen']
  }
};

// ============================================================================
// GROUP MISSIONS (Party-wide)
// ============================================================================

export const GROUP_MISSIONS = {
  total_annihilation: {
    id: 'total_annihilation',
    name: 'Total Annihilation',
    description: 'Defeat all enemies before round 8.',
    shortDescription: 'Win by round 8',
    trigger: { type: 'all_enemies_dead_by_round', target: 8 },
    rewards: { partyGold: 100, crowdFavorAll: 8 },
    penalties: { crowdFavorAll: -5, factionStandingAll: -5 },
    difficulty: 'medium',
    icon: '⚔️',
    factionAffinity: ['emberbrand_legion', 'obsidian_choir']
  },

  endurance_match: {
    id: 'endurance_match',
    name: 'Endurance Match',
    description: 'Survive for 10 rounds.',
    shortDescription: 'Survive 10 rounds',
    trigger: { type: 'survive_rounds', target: 10 },
    rewards: { partyGold: 80, crowdFavorAll: 10 },
    penalties: { crowdFavorAll: -6, factionStandingAll: -6 },
    difficulty: 'medium',
    icon: '⏳',
    factionAffinity: ['stone_covenant']
  },

  flawless_victory: {
    id: 'flawless_victory',
    name: 'Flawless Victory',
    description: 'Win with no party members going down.',
    shortDescription: 'No KOs',
    trigger: { type: 'no_party_downed', target: true },
    rewards: { partyGold: 150, crowdFavorAll: 15 },
    penalties: { crowdFavorAll: -10, factionStandingAll: -10 },
    difficulty: 'hard',
    icon: '🏅',
    factionAffinity: ['crystal_court', 'house_zauvirr']
  },

  underdog: {
    id: 'underdog',
    name: 'Underdog Victory',
    description: 'Win with at least one party member at 10 HP or less.',
    shortDescription: 'Win with <10 HP member',
    trigger: { type: 'win_with_low_hp_member', target: 10 },
    rewards: { partyGold: 120, crowdFavorAll: 12 },
    penalties: { crowdFavorAll: -4, factionStandingAll: -4 },
    difficulty: 'medium',
    icon: '🔥',
    factionAffinity: ['house_zauvirr']
  },

  coordinated_assault: {
    id: 'coordinated_assault',
    name: 'Coordinated Assault',
    description: 'Have every party member deal damage to the same enemy in one round.',
    shortDescription: 'Focus fire in 1 round',
    trigger: { type: 'focus_fire_round', target: true },
    rewards: { partyGold: 90, crowdFavorAll: 8 },
    penalties: { crowdFavorAll: -5, factionStandingAll: -5 },
    difficulty: 'medium',
    icon: '🎯',
    factionAffinity: ['crystal_court', 'emberbrand_legion']
  },

  massacre: {
    id: 'massacre',
    name: 'Massacre',
    description: 'Kill 10 or more enemies as a party.',
    shortDescription: 'Kill 10+ enemies',
    trigger: { type: 'party_kill_count', target: 10 },
    rewards: { partyGold: 110, crowdFavorAll: 10 },
    penalties: { crowdFavorAll: -6, factionStandingAll: -6 },
    difficulty: 'medium',
    icon: '☠️',
    factionAffinity: ['obsidian_choir']
  },

  quick_finish: {
    id: 'quick_finish',
    name: 'Quick Finish',
    description: 'Win the combat in 5 rounds or less.',
    shortDescription: 'Win in 5 rounds',
    trigger: { type: 'win_by_round', target: 5 },
    rewards: { partyGold: 130, crowdFavorAll: 12 },
    penalties: { crowdFavorAll: -8, factionStandingAll: -8 },
    difficulty: 'hard',
    icon: '⚡',
    factionAffinity: ['gilded_syndicate']
  },

  no_magic: {
    id: 'no_magic',
    name: 'Steel & Skill',
    description: 'Win without casting any spells (cantrips allowed).',
    shortDescription: 'No spells (cantrips OK)',
    trigger: { type: 'no_leveled_spells', target: true },
    rewards: { partyGold: 100, crowdFavorAll: 9 },
    penalties: { crowdFavorAll: -5, factionStandingAll: -5 },
    difficulty: 'medium',
    icon: '⚔️',
    factionAffinity: ['emberbrand_legion', 'stone_covenant']
  }
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get a personal mission by ID
 */
export const getPersonalMission = (missionId) => {
  return PERSONAL_MISSIONS[missionId] || null;
};

/**
 * Get a group mission by ID
 */
export const getGroupMission = (missionId) => {
  return GROUP_MISSIONS[missionId] || null;
};

/**
 * Get any mission by ID (checks both personal and group)
 */
export const getMissionById = (missionId) => {
  return PERSONAL_MISSIONS[missionId] || GROUP_MISSIONS[missionId] || null;
};

/**
 * Get available personal missions based on faction standing
 * Higher standing unlocks harder missions
 */
export const getAvailablePersonalMissions = (factionStandings = {}) => {
  const allMissions = Object.values(PERSONAL_MISSIONS);
  
  // Filter by difficulty based on max standing across all factions
  const maxStanding = Math.max(0, ...Object.values(factionStandings));
  
  return allMissions.filter(mission => {
    if (mission.difficulty === 'hard' && maxStanding < 30) return false;
    if (mission.difficulty === 'medium' && maxStanding < 15) return false;
    return true;
  });
};

/**
 * Get available group missions based on faction standing
 */
export const getAvailableGroupMissions = (factionStandings = {}) => {
  const allMissions = Object.values(GROUP_MISSIONS);
  
  const maxStanding = Math.max(0, ...Object.values(factionStandings));
  
  return allMissions.filter(mission => {
    if (mission.difficulty === 'hard' && maxStanding < 40) return false;
    if (mission.difficulty === 'medium' && maxStanding < 20) return false;
    return true;
  });
};

/**
 * Get missions that match a faction's affinity
 */
export const getMissionsForFaction = (factionId, isGroup = false) => {
  const missions = isGroup ? GROUP_MISSIONS : PERSONAL_MISSIONS;
  
  return Object.values(missions).filter(mission => 
    mission.factionAffinity?.includes(factionId)
  );
};

/**
 * Get difficulty color
 */
export const getDifficultyColor = (difficulty) => {
  switch (difficulty) {
    case 'easy': return '#4ade80'; // Green
    case 'medium': return '#fbbf24'; // Yellow
    case 'hard': return '#f87171'; // Red
    default: return '#94a3b8'; // Gray
  }
};

/**
 * Get difficulty label
 */
export const getDifficultyLabel = (difficulty) => {
  switch (difficulty) {
    case 'easy': return '⭐';
    case 'medium': return '⭐⭐';
    case 'hard': return '⭐⭐⭐';
    default: return '❓';
  }
};

/**
 * Format mission progress for display
 */
export const formatMissionProgress = (mission, progress) => {
  if (!mission || !progress) return '';
  
  const current = progress.current || 0;
  const target = mission.trigger?.target;
  
  // Boolean triggers
  if (typeof target === 'boolean') {
    return progress.completed ? '✓ Complete' : '◯ In Progress';
  }
  
  // Numeric triggers
  if (typeof target === 'number') {
    return `${current}/${target}`;
  }
  
  return '';
};

/**
 * Check if mission is complete based on progress
 */
export const isMissionComplete = (mission, progress) => {
  if (!mission || !progress) return false;
  
  const target = mission.trigger?.target;
  const current = progress.current || 0;
  
  // Boolean triggers
  if (typeof target === 'boolean') {
    return progress.completed === true;
  }
  
  // Numeric triggers
  if (typeof target === 'number') {
    return current >= target;
  }
  
  return false;
};

export default {
  PERSONAL_MISSIONS,
  GROUP_MISSIONS,
  getPersonalMission,
  getGroupMission,
  getMissionById,
  getAvailablePersonalMissions,
  getAvailableGroupMissions,
  getMissionsForFaction,
  getDifficultyColor,
  getDifficultyLabel,
  formatMissionProgress,
  isMissionComplete
};
