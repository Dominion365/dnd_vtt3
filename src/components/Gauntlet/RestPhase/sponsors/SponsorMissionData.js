/**
 * SponsorMissionData.js - Enhanced Mission System with Tiers and Random Selection
 * 
 * Features:
 * - 2 random missions per sponsor (base)
 * - 3 missions at 30+ standing
 * - Tier-2 missions unlock at 60+ standing
 * - Group missions with voting system
 * - Standing gain/loss preview
 */

// ═══════════════════════════════════════════════════════════════════════════════
// MISSION TIERS CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

export const MISSION_TIERS = {
  tier1: {
    id: 'tier1',
    name: 'Standard Missions',
    requiredStanding: 0,
    missionsShown: 2,
    standingModifier: 1.0,
    color: '#4a90d9'
  },
  tier1_bonus: {
    id: 'tier1_bonus',
    name: 'Standard Missions (Bonus)',
    requiredStanding: 30,
    missionsShown: 3, // +1 extra choice
    standingModifier: 1.0,
    color: '#4a90d9'
  },
  tier2: {
    id: 'tier2',
    name: 'Elite Missions',
    requiredStanding: 60,
    missionsShown: 2, // Plus regular missions
    standingModifier: 1.5, // 50% higher rewards AND penalties
    color: '#ffd700',
    bonusRewards: true
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// TIER 1 MISSION POOLS (By Category)
// ═══════════════════════════════════════════════════════════════════════════════

export const TIER1_MISSIONS = {
  kill: [
    {
      id: 'marked_target',
      name: 'The Marked Target',
      description: 'Land the killing blow on the strongest enemy',
      trigger: 'kill_highest_cr',
      difficulty: 'medium',
      standingGain: 15,
      standingLoss: 5,
      rewards: { gold: 25 }
    },
    {
      id: 'first_blood',
      name: 'First Blood',
      description: 'Deal the first damage in combat',
      trigger: 'first_damage',
      difficulty: 'easy',
      standingGain: 8,
      standingLoss: 3,
      rewards: { gold: 10 }
    },
    {
      id: 'executioner',
      name: 'The Executioner',
      description: 'Kill 3 or more enemies personally',
      trigger: 'kill_count_3',
      difficulty: 'hard',
      standingGain: 20,
      standingLoss: 6,
      rewards: { gold: 40 }
    },
    {
      id: 'monster_slayer',
      name: 'Monster Slayer',
      description: 'Slay a creature with CR higher than your level',
      trigger: 'kill_higher_cr',
      difficulty: 'hard',
      standingGain: 18,
      standingLoss: 5,
      rewards: { gold: 35 }
    },
    {
      id: 'double_kill',
      name: 'Double Kill',
      description: 'Kill two enemies in the same round',
      trigger: 'kills_same_round_2',
      difficulty: 'hard',
      standingGain: 16,
      standingLoss: 5,
      rewards: { gold: 30 }
    }
  ],

  survival: [
    {
      id: 'blood_offering',
      name: 'Blood Offering',
      description: 'Take 50% or more of your max HP in damage and survive',
      trigger: 'damage_taken_50_percent',
      difficulty: 'medium',
      standingGain: 12,
      standingLoss: 4,
      rewards: { item: 'potion_healing' }
    },
    {
      id: 'untouchable',
      name: 'The Untouchable',
      description: 'Finish combat without taking any damage',
      trigger: 'no_damage_taken',
      difficulty: 'very_hard',
      standingGain: 25,
      standingLoss: 8,
      rewards: { gold: 60 }
    },
    {
      id: 'last_standing',
      name: 'Last One Standing',
      description: 'Be the last party member conscious at any point',
      trigger: 'last_conscious',
      difficulty: 'situational',
      standingGain: 10,
      standingLoss: 3,
      rewards: { crowdFavor: 5 }
    },
    {
      id: 'death_defied',
      name: 'Death Defied',
      description: 'Drop to 0 HP and be revived during combat',
      trigger: 'revived_from_zero',
      difficulty: 'risky',
      standingGain: 15,
      standingLoss: 5,
      rewards: { gold: 30 }
    },
    {
      id: 'iron_will',
      name: 'Iron Will',
      description: 'Succeed on 3 or more saving throws in combat',
      trigger: 'saves_succeeded_3',
      difficulty: 'medium',
      standingGain: 10,
      standingLoss: 3,
      rewards: { gold: 20 }
    }
  ],

  style: [
    {
      id: 'showman',
      name: 'The Showman',
      description: 'Use the Showboat action 3 times during combat',
      trigger: 'showboat_count_3',
      difficulty: 'easy',
      standingGain: 10,
      standingLoss: 3,
      rewards: { crowdFavor: 10 }
    },
    {
      id: 'critical_moment',
      name: 'Critical Moment',
      description: 'Land a critical hit on an attack',
      trigger: 'critical_hit',
      difficulty: 'luck',
      standingGain: 8,
      standingLoss: 2,
      rewards: { gold: 15 }
    },
    {
      id: 'flawless_form',
      name: 'Flawless Form',
      description: 'Never miss an attack roll during combat',
      trigger: 'no_missed_attacks',
      difficulty: 'hard',
      standingGain: 18,
      standingLoss: 6,
      rewards: { gold: 30 }
    },
    {
      id: 'crowd_pleaser',
      name: 'Crowd Pleaser',
      description: 'End combat with crowd favor above 75',
      trigger: 'high_crowd_favor',
      difficulty: 'medium',
      standingGain: 12,
      standingLoss: 4,
      rewards: { crowdFavor: 8 }
    },
    {
      id: 'finishing_blow',
      name: 'Finishing Blow',
      description: 'Deal the final blow of the entire combat',
      trigger: 'last_kill',
      difficulty: 'medium',
      standingGain: 10,
      standingLoss: 3,
      rewards: { gold: 20 }
    }
  ],

  tactical: [
    {
      id: 'long_battle',
      name: 'The Long Watch',
      description: 'Extend combat to 10 or more rounds',
      trigger: 'combat_rounds_10',
      difficulty: 'team_dependent',
      standingGain: 15,
      standingLoss: 5,
      rewards: { item: 'resistance_potion' }
    },
    {
      id: 'quick_victory',
      name: 'Swift Justice',
      description: 'End combat in 3 rounds or fewer',
      trigger: 'combat_rounds_max_3',
      difficulty: 'team_dependent',
      standingGain: 15,
      standingLoss: 5,
      rewards: { gold: 35 }
    },
    {
      id: 'protector',
      name: 'The Protector',
      description: 'Use Help, Dodge, or healing on an ally',
      trigger: 'support_action',
      difficulty: 'easy',
      standingGain: 8,
      standingLoss: 2,
      rewards: { crowdFavor: 3 }
    },
    {
      id: 'spell_master',
      name: 'Spell Master',
      description: 'Cast 5 or more spells during combat',
      trigger: 'spells_cast_5',
      difficulty: 'medium',
      standingGain: 12,
      standingLoss: 4,
      rewards: { gold: 20 }
    },
    {
      id: 'opportunity_seeker',
      name: 'Opportunity Seeker',
      description: 'Hit with 2 or more opportunity attacks',
      trigger: 'opportunity_hits_2',
      difficulty: 'situational',
      standingGain: 10,
      standingLoss: 3,
      rewards: { gold: 15 }
    }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════
// TIER 2 MISSION POOLS (Elite - Higher Stakes)
// ═══════════════════════════════════════════════════════════════════════════════

export const TIER2_MISSIONS = {
  elite: [
    {
      id: 'perfect_warrior',
      name: 'The Perfect Warrior',
      description: 'Win combat without missing any attack AND without taking damage',
      trigger: 'perfect_combat',
      difficulty: 'legendary',
      standingGain: 40,
      standingLoss: 15,
      rewards: { gold: 100, item: 'rare_weapon' },
      tier: 2
    },
    {
      id: 'crowd_champion',
      name: 'Crowd Champion',
      description: 'End combat with 100% crowd favor',
      trigger: 'max_crowd_favor',
      difficulty: 'very_hard',
      standingGain: 35,
      standingLoss: 12,
      rewards: { gold: 80, crowdFavor: 20 },
      tier: 2
    },
    {
      id: 'one_shot_wonder',
      name: 'One-Shot Wonder',
      description: 'Kill an enemy with a single hit that deals 50+ damage',
      trigger: 'one_shot_50_damage',
      difficulty: 'hard',
      standingGain: 30,
      standingLoss: 10,
      rewards: { gold: 60 },
      tier: 2
    },
    {
      id: 'solo_warrior',
      name: 'Solo Warrior',
      description: 'Deal more damage than all other party members combined',
      trigger: 'damage_majority',
      difficulty: 'very_hard',
      standingGain: 35,
      standingLoss: 12,
      rewards: { gold: 75 },
      tier: 2
    },
    {
      id: 'mercy_killer',
      name: 'Mercy Killer',
      description: 'Land the killing blow on every enemy that dies',
      trigger: 'all_kills',
      difficulty: 'legendary',
      standingGain: 45,
      standingLoss: 18,
      rewards: { gold: 120, item: 'trophy' },
      tier: 2
    },
    {
      id: 'immortal_guardian',
      name: 'Immortal Guardian',
      description: 'Keep all party members above 50% HP throughout combat',
      trigger: 'party_above_half_hp',
      difficulty: 'very_hard',
      standingGain: 30,
      standingLoss: 10,
      rewards: { gold: 50, item: 'healing_item' },
      tier: 2
    }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════
// FACTION-SPECIFIC MISSIONS (Unlock at 25+ standing)
// ═══════════════════════════════════════════════════════════════════════════════

export const FACTION_SPECIFIC_MISSIONS = {
  xilraen: [
    {
      id: 'shadows_grace',
      name: "Shadow's Grace",
      description: 'Win without taking any opportunity attacks',
      trigger: 'no_opportunity_attacks_taken',
      difficulty: 'medium',
      standingGain: 15,
      standingLoss: 5,
      rewards: { gold: 25, item: 'boots_elvenkind' },
      factionOnly: 'xilraen'
    },
    {
      id: 'poison_master',
      name: 'Venomous Victory',
      description: 'Kill an enemy with poison damage',
      trigger: 'poison_kill',
      difficulty: 'medium',
      standingGain: 12,
      standingLoss: 4,
      rewards: { gold: 20 },
      factionOnly: 'xilraen'
    }
  ],
  zauvirr: [
    {
      id: 'perfect_duel',
      name: 'Perfect Duel',
      description: 'Defeat an enemy in single combat (no ally damage to that enemy)',
      trigger: 'solo_kill',
      difficulty: 'hard',
      standingGain: 18,
      standingLoss: 6,
      rewards: { gold: 30 },
      factionOnly: 'zauvirr'
    },
    {
      id: 'graceful_victory',
      name: 'Graceful Victory',
      description: 'Win without using any consumables',
      trigger: 'no_consumables',
      difficulty: 'medium',
      standingGain: 12,
      standingLoss: 4,
      rewards: { gold: 20 },
      factionOnly: 'zauvirr'
    }
  ],
  emberbrand: [
    {
      id: 'blazing_oath',
      name: 'Blazing Oath',
      description: 'Deal fire damage at least once during combat',
      trigger: 'fire_damage_dealt',
      difficulty: 'easy',
      standingGain: 12,
      standingLoss: 3,
      rewards: { gold: 20, item: 'alchemist_fire' },
      factionOnly: 'emberbrand'
    },
    {
      id: 'honorable_combat',
      name: 'Honorable Combat',
      description: 'Win without attacking any flanked or prone enemies',
      trigger: 'no_advantage_attacks',
      difficulty: 'hard',
      standingGain: 20,
      standingLoss: 7,
      rewards: { gold: 40 },
      factionOnly: 'emberbrand'
    }
  ],
  gloomforged: [
    {
      id: 'efficient_victory',
      name: 'Efficient Victory',
      description: 'Win while spending less than 20 gold worth of resources',
      trigger: 'low_resource_usage',
      difficulty: 'medium',
      standingGain: 15,
      standingLoss: 5,
      rewards: { gold: 50 },
      factionOnly: 'gloomforged'
    },
    {
      id: 'salvage_expert',
      name: 'Salvage Expert',
      description: 'Loot 3 or more items from enemies',
      trigger: 'items_looted_3',
      difficulty: 'situational',
      standingGain: 10,
      standingLoss: 3,
      rewards: { gold: 25 },
      factionOnly: 'gloomforged'
    }
  ],
  deepbloom: [
    {
      id: 'natures_wrath',
      name: "Nature's Wrath",
      description: 'Deal poison or acid damage',
      trigger: 'nature_damage',
      difficulty: 'easy',
      standingGain: 12,
      standingLoss: 3,
      rewards: { item: 'antitoxin' },
      factionOnly: 'deepbloom'
    },
    {
      id: 'peaceful_resolution',
      name: 'Peaceful Resolution',
      description: 'Cause an enemy to flee or surrender',
      trigger: 'enemy_fled',
      difficulty: 'hard',
      standingGain: 18,
      standingLoss: 6,
      rewards: { gold: 30 },
      factionOnly: 'deepbloom'
    }
  ],
  obsidian: [
    {
      id: 'deaths_harvest',
      name: "Death's Harvest",
      description: 'Be present when 5 or more creatures die',
      trigger: 'witness_deaths_5',
      difficulty: 'medium',
      standingGain: 15,
      standingLoss: 5,
      rewards: { gold: 25 },
      factionOnly: 'obsidian'
    },
    {
      id: 'necrotic_touch',
      name: 'Necrotic Touch',
      description: 'Deal necrotic damage to an enemy',
      trigger: 'necrotic_damage',
      difficulty: 'medium',
      standingGain: 12,
      standingLoss: 4,
      rewards: { gold: 20 },
      factionOnly: 'obsidian'
    }
  ],
  crystal: [
    {
      id: 'psychic_dominance',
      name: 'Psychic Dominance',
      description: 'Deal psychic damage or impose a mental condition',
      trigger: 'psychic_effect',
      difficulty: 'medium',
      standingGain: 15,
      standingLoss: 5,
      rewards: { gold: 30 },
      factionOnly: 'crystal'
    },
    {
      id: 'tactical_genius',
      name: 'Tactical Genius',
      description: 'Win combat without any party member falling unconscious',
      trigger: 'flawless_victory',
      difficulty: 'hard',
      standingGain: 20,
      standingLoss: 7,
      rewards: { gold: 45 },
      factionOnly: 'crystal'
    }
  ],
  veins: [
    {
      id: 'immovable_object',
      name: 'Immovable Object',
      description: 'End combat in the same position you started',
      trigger: 'no_movement',
      difficulty: 'hard',
      standingGain: 15,
      standingLoss: 5,
      rewards: { gold: 25 },
      factionOnly: 'veins'
    },
    {
      id: 'endurance_test',
      name: 'Endurance Test',
      description: 'Take more than 100 total damage and survive',
      trigger: 'damage_taken_100',
      difficulty: 'risky',
      standingGain: 18,
      standingLoss: 6,
      rewards: { gold: 35 },
      factionOnly: 'veins'
    }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════
// GROUP MISSIONS (Party-wide, requires voting)
// ═══════════════════════════════════════════════════════════════════════════════

export const GROUP_MISSIONS = {
  xilraen: [
    {
      id: 'group_shadow_strike',
      name: 'Shadow Strike Protocol',
      description: 'Party deals 50% of total damage from sneak attacks or surprise',
      trigger: 'party_stealth_damage',
      difficulty: 'hard',
      standingGain: 25,
      standingLoss: 10,
      rewards: { gold: 100, partyItem: 'cloak_of_shadows' },
      isGroupMission: true,
      factionId: 'xilraen'
    }
  ],
  zauvirr: [
    {
      id: 'group_perfect_form',
      name: 'Perfect Formation',
      description: 'No party member misses more than one attack',
      trigger: 'party_accuracy',
      difficulty: 'very_hard',
      standingGain: 30,
      standingLoss: 12,
      rewards: { gold: 120, partyItem: 'banner_of_perfection' },
      isGroupMission: true,
      factionId: 'zauvirr'
    }
  ],
  emberbrand: [
    {
      id: 'group_blazing_victory',
      name: 'Blazing Victory',
      description: 'Party collectively deals 100+ fire damage',
      trigger: 'party_fire_damage',
      difficulty: 'medium',
      standingGain: 20,
      standingLoss: 8,
      rewards: { gold: 80, partyItem: 'fire_resistance_rings' },
      isGroupMission: true,
      factionId: 'emberbrand'
    }
  ],
  gloomforged: [
    {
      id: 'group_efficient_combat',
      name: 'Efficient Operations',
      description: 'Party wins using less than 50 gold worth of consumables total',
      trigger: 'party_resource_efficiency',
      difficulty: 'medium',
      standingGain: 20,
      standingLoss: 8,
      rewards: { gold: 150 },
      isGroupMission: true,
      factionId: 'gloomforged'
    }
  ],
  deepbloom: [
    {
      id: 'group_nature_harmony',
      name: 'Nature\'s Harmony',
      description: 'Party collectively heals 200+ HP during combat',
      trigger: 'party_healing',
      difficulty: 'medium',
      standingGain: 20,
      standingLoss: 8,
      rewards: { gold: 80, partyItem: 'regeneration_mushroom' },
      isGroupMission: true,
      factionId: 'deepbloom'
    }
  ],
  obsidian: [
    {
      id: 'group_deaths_choir',
      name: "Death's Choir",
      description: 'Party kills all enemies - none flee or surrender',
      trigger: 'total_annihilation',
      difficulty: 'medium',
      standingGain: 22,
      standingLoss: 9,
      rewards: { gold: 90, partyItem: 'soul_gem' },
      isGroupMission: true,
      factionId: 'obsidian'
    }
  ],
  crystal: [
    {
      id: 'group_mental_fortress',
      name: 'Mental Fortress',
      description: 'Party succeeds on all Wisdom and Intelligence saves',
      trigger: 'party_mental_saves',
      difficulty: 'hard',
      standingGain: 25,
      standingLoss: 10,
      rewards: { gold: 100, partyItem: 'psionic_amplifier' },
      isGroupMission: true,
      factionId: 'crystal'
    }
  ],
  veins: [
    {
      id: 'group_unyielding',
      name: 'The Unyielding Wall',
      description: 'Party absorbs 500+ total damage and no one falls unconscious',
      trigger: 'party_endurance',
      difficulty: 'very_hard',
      standingGain: 30,
      standingLoss: 12,
      rewards: { gold: 120, partyItem: 'stone_skin_scroll' },
      isGroupMission: true,
      factionId: 'veins'
    }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════
// SEEDED RANDOM NUMBER GENERATOR
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Simple seeded random number generator (Mulberry32)
 */
export const createSeededRandom = (seed) => {
  let t = seed + 0x6D2B79F5;
  return () => {
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};

/**
 * Generate a deterministic seed from character, wave, and faction
 */
export const generateMissionSeed = (characterId, waveNumber, factionId) => {
  // Simple string hash
  const str = `${characterId}-${waveNumber}-${factionId}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
};

/**
 * Shuffle array with seeded random
 */
export const shuffleWithSeed = (array, seed) => {
  const random = createSeededRandom(seed);
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// ═══════════════════════════════════════════════════════════════════════════════
// MISSION SELECTION UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get all tier 1 missions as a flat array
 */
export const getAllTier1Missions = () => {
  const missions = [];
  Object.values(TIER1_MISSIONS).forEach(category => {
    missions.push(...category);
  });
  return missions;
};

/**
 * Get all tier 2 missions
 */
export const getAllTier2Missions = () => {
  return TIER2_MISSIONS.elite;
};

/**
 * Get faction-specific missions for a faction
 */
export const getFactionMissions = (factionId) => {
  return FACTION_SPECIFIC_MISSIONS[factionId] || [];
};

/**
 * Get group mission for a faction
 */
export const getGroupMission = (factionId) => {
  return GROUP_MISSIONS[factionId]?.[0] || null;
};

/**
 * Get available missions for a player at a specific faction
 * @param {string} characterId - Player character ID
 * @param {string} factionId - Faction ID
 * @param {number} standing - Current standing with faction
 * @param {number} waveNumber - Current wave number
 * @returns {Object} Object with tier1, tier2, and factionSpecific missions
 */
export const getAvailableMissionsForPlayer = (characterId, factionId, standing, waveNumber) => {
  const seed = generateMissionSeed(characterId, waveNumber, factionId);

  // Determine how many missions to show based on standing
  let tier1Count = 2;
  if (standing >= 30) {
    tier1Count = 3; // Bonus mission at 30+ standing
  }

  // Get and shuffle tier 1 missions
  const allTier1 = getAllTier1Missions();
  const shuffledTier1 = shuffleWithSeed(allTier1, seed);
  const selectedTier1 = shuffledTier1.slice(0, tier1Count);

  // Get tier 2 missions if standing >= 60
  let selectedTier2 = [];
  if (standing >= 60) {
    const allTier2 = getAllTier2Missions();
    const shuffledTier2 = shuffleWithSeed(allTier2, seed + 1000); // Different seed
    selectedTier2 = shuffledTier2.slice(0, 2);
  }

  // Get faction-specific missions if standing >= 25
  let factionMissions = [];
  if (standing >= 25) {
    factionMissions = getFactionMissions(factionId);
    // Shuffle and pick one
    if (factionMissions.length > 0) {
      const shuffledFaction = shuffleWithSeed(factionMissions, seed + 2000);
      factionMissions = [shuffledFaction[0]];
    }
  }

  return {
    tier1: selectedTier1,
    tier2: selectedTier2,
    factionSpecific: factionMissions,
    totalAvailable: selectedTier1.length + selectedTier2.length + factionMissions.length
  };
};

/**
 * Get mission by ID from all pools
 */
export const getMissionById = (missionId) => {
  // Check tier 1
  for (const category of Object.values(TIER1_MISSIONS)) {
    const mission = category.find(m => m.id === missionId);
    if (mission) return { ...mission, tier: 1 };
  }

  // Check tier 2
  const tier2Mission = TIER2_MISSIONS.elite.find(m => m.id === missionId);
  if (tier2Mission) return { ...tier2Mission, tier: 2 };

  // Check faction-specific
  for (const [factionId, missions] of Object.entries(FACTION_SPECIFIC_MISSIONS)) {
    const mission = missions.find(m => m.id === missionId);
    if (mission) return { ...mission, tier: 1, factionSpecific: true };
  }

  // Check group missions
  for (const [factionId, missions] of Object.entries(GROUP_MISSIONS)) {
    const mission = missions.find(m => m.id === missionId);
    if (mission) return { ...mission, tier: 'group' };
  }

  return null;
};

/**
 * Get difficulty color
 */
export const getDifficultyColor = (difficulty) => {
  switch (difficulty) {
    case 'easy': return '#4ade80';
    case 'medium': return '#fbbf24';
    case 'hard': return '#f87171';
    case 'very_hard': return '#dc143c';
    case 'legendary': return '#a855f7';
    case 'luck': return '#a78bfa';
    case 'situational': return '#60a5fa';
    case 'team_dependent': return '#34d399';
    case 'risky': return '#fb923c';
    default: return '#9ca3af';
  }
};

/**
 * Get difficulty label
 */
export const getDifficultyLabel = (difficulty) => {
  return difficulty.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
};

export default {
  MISSION_TIERS,
  TIER1_MISSIONS,
  TIER2_MISSIONS,
  FACTION_SPECIFIC_MISSIONS,
  GROUP_MISSIONS,
  createSeededRandom,
  generateMissionSeed,
  shuffleWithSeed,
  getAllTier1Missions,
  getAllTier2Missions,
  getFactionMissions,
  getGroupMission,
  getAvailableMissionsForPlayer,
  getMissionById,
  getDifficultyColor,
  getDifficultyLabel
};
