/**
 * PersonalMissionData.js
 * Complete Personal Mission definitions for the Gauntlet system
 * 
 * Features:
 * - 25 unique missions across 4 difficulty categories
 * - Faction standing rewards (8 factions)
 * - Token dice rolls (1d4/1d6/1d8) in Red/Blue/Green
 * - Crowd favor and gold rewards (doubled from base)
 * - Dirty/secret missions for Gloomforged Syndicate
 */

// ============================================================================
// FACTION IDS (for reference)
// ============================================================================
export const FACTION_IDS = {
  HOUSE_XILRAEN: 'house_xilraen',
  HOUSE_ZAUVIRR: 'house_zauvirr',
  EMBERBRAND_LEGION: 'emberbrand_legion',
  VEINS_OF_STONE: 'veins_of_stone',
  OBSIDIAN_CHOIR: 'obsidian_choir',
  CRYSTAL_COURT: 'crystal_court',
  DEEP_BLOOM: 'deep_bloom',
  GLOOMFORGED_SYNDICATE: 'gloomforged_syndicate'
};

// ============================================================================
// TOKEN COLORS
// ============================================================================
export const TOKEN_COLORS = {
  RED: 'red',      // Violence, endurance, dominance
  BLUE: 'blue',    // Control, restraint, arcane foresight
  GREEN: 'green'   // Social play, performance, manipulation
};

// ============================================================================
// DIFFICULTY LEVELS
// ============================================================================
export const DIFFICULTY = {
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard'
};

// ============================================================================
// MISSION CATEGORIES
// ============================================================================
export const MISSION_CATEGORY = {
  PERFORMANCE: 'performance',   // Crowd/Performance focused
  DOMINANCE: 'dominance',       // Damage/Kill focused
  MOBILITY: 'mobility',         // Movement/Endurance
  CONTROL: 'control',           // Meta/Control
  SURVIVAL: 'survival',         // Survival focused
  TACTICAL: 'tactical',         // Tactical plays
  DIRTY: 'dirty'                // Secret/Betrayal missions
};

// ============================================================================
// PERSONAL MISSIONS DATABASE
// ============================================================================

export const PERSONAL_MISSIONS = {
  // ═══════════════════════════════════════════════════════════════════════════
  // 🎭 CROWD / PERFORMANCE–FOCUSED MISSIONS
  // ═══════════════════════════════════════════════════════════════════════════
  
  relentless_showman: {
    id: 'relentless_showman',
    name: 'Relentless Showman',
    icon: '🎭',
    description: 'Successfully perform Crowd Please 5 times in one battle',
    shortDescription: 'Crowd Please 5 times',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.PERFORMANCE,
    trigger: { type: 'crowd_please_count', target: 5 },
    rewards: {
      crowdFavor: 20,    // Doubled from 10
      gold: 60,          // Doubled from 30
      tokens: { die: '1d6', color: TOKEN_COLORS.GREEN },
      factionStanding: {
        primary: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: 3 },
        secondary: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: -1 }
    },
    designIntent: 'Rewards theatrical dominance and manipulation of perception.',
    isDirty: false
  },

  master_of_contempt: {
    id: 'master_of_contempt',
    name: 'Master of Contempt',
    icon: '🕺',
    description: 'Take no action other than Crowd Please (movement allowed) on 3 turns',
    shortDescription: 'Only Crowd Please for 3 turns',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.PERFORMANCE,
    trigger: { type: 'crowd_please_only_turns', target: 3 },
    rewards: {
      crowdFavor: 28,    // Doubled from 14
      gold: 80,          // Doubled from 40
      tokens: { die: '1d8', color: TOKEN_COLORS.GREEN },
      factionStanding: {
        primary: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: 3 },
        secondary: { faction: FACTION_IDS.CRYSTAL_COURT, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -4,
      factionStanding: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: -1 }
    },
    designIntent: 'Extreme arrogance and psychological display.',
    isDirty: false
  },

  curtain_call: {
    id: 'curtain_call',
    name: 'Curtain Call',
    icon: '🎬',
    description: 'Crowd Please, then defeat an enemy on the same or next turn',
    shortDescription: 'Kill after Crowd Please',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.PERFORMANCE,
    trigger: { type: 'kill_after_crowd_please', target: 1 },
    rewards: {
      crowdFavor: 18,    // Doubled from 9
      gold: 60,          // Doubled from 30
      tokens: { die: '1d6', color: TOKEN_COLORS.GREEN },
      factionStanding: {
        primary: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: 2 },
        secondary: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: -1 }
    },
    designIntent: 'Style combined with deadly precision.',
    isDirty: false
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // ⚔️ DAMAGE / DOMINANCE MISSIONS
  // ═══════════════════════════════════════════════════════════════════════════

  executioner: {
    id: 'executioner',
    name: 'Executioner',
    icon: '⚔️',
    description: 'Deal the most total damage to the highest-CR enemy',
    shortDescription: 'Most damage to boss',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.DOMINANCE,
    trigger: { type: 'most_damage_to_highest_cr', target: true },
    rewards: {
      crowdFavor: 26,    // Doubled from 13
      gold: 90,          // Doubled from 45
      tokens: { die: '1d8', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.EMBERBRAND_LEGION, amount: 3 },
        secondary: { faction: FACTION_IDS.VEINS_OF_STONE, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -4,
      factionStanding: { faction: FACTION_IDS.EMBERBRAND_LEGION, amount: -1 }
    },
    designIntent: 'Raw power, threat removal, and decisive violence.',
    isDirty: false
  },

  merciful_blade: {
    id: 'merciful_blade',
    name: 'Merciful Blade',
    icon: '🩸',
    description: 'Do not deal the killing blow to any enemy',
    shortDescription: 'No killing blows',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.CONTROL,
    trigger: { type: 'no_killing_blows', target: true },
    rewards: {
      crowdFavor: 16,    // Doubled from 8
      gold: 50,          // Doubled from 25
      tokens: { die: '1d6', color: TOKEN_COLORS.BLUE },
      factionStanding: {
        primary: { faction: FACTION_IDS.DEEP_BLOOM, amount: 2 },
        secondary: { faction: FACTION_IDS.CRYSTAL_COURT, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.DEEP_BLOOM, amount: -1 }
    },
    designIntent: 'Control, restraint, and long-term thinking.',
    isDirty: false
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 🌀 MOBILITY / ENDURANCE MISSIONS
  // ═══════════════════════════════════════════════════════════════════════════

  arena_runner: {
    id: 'arena_runner',
    name: 'Arena Runner',
    icon: '🌀',
    description: 'Move 200 feet or more during the battle',
    shortDescription: 'Move 200+ feet total',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.MOBILITY,
    trigger: { type: 'total_movement', target: 200 },
    rewards: {
      crowdFavor: 24,    // Doubled from 12
      gold: 70,          // Doubled from 35
      tokens: { die: '1d8', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: 3 },
        secondary: { faction: FACTION_IDS.VEINS_OF_STONE, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -4,
      factionStanding: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: -1 }
    },
    designIntent: 'Precision, positioning, and battlefield awareness.',
    isDirty: false
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 🧠 META / CONTROL MISSIONS
  // ═══════════════════════════════════════════════════════════════════════════

  still_the_blade: {
    id: 'still_the_blade',
    name: 'Still the Blade',
    icon: '🧠',
    description: 'Do not perform the killing strike during the fight',
    shortDescription: 'No killing strikes',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.CONTROL,
    trigger: { type: 'no_killing_blows', target: true },
    rewards: {
      crowdFavor: 16,    // Doubled from 8
      gold: 50,          // Doubled from 25
      tokens: { die: '1d4', color: TOKEN_COLORS.BLUE },
      factionStanding: {
        primary: { faction: FACTION_IDS.CRYSTAL_COURT, amount: 2 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.CRYSTAL_COURT, amount: -1 }
    },
    designIntent: 'Strategic restraint and calculated positioning.',
    isDirty: false
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 💚 EASY MISSIONS (CONSISTENCY & PARTICIPATION)
  // ═══════════════════════════════════════════════════════════════════════════

  slay_two_foes: {
    id: 'slay_two_foes',
    name: 'Slay Two Foes',
    icon: '💀',
    description: 'Personally reduce 2 enemies to 0 HP',
    shortDescription: 'Kill 2 enemies',
    difficulty: DIFFICULTY.EASY,
    category: MISSION_CATEGORY.DOMINANCE,
    trigger: { type: 'kill_count', target: 2 },
    rewards: {
      crowdFavor: 8,     // Doubled from 4
      gold: 40,          // Doubled from 20
      tokens: { die: '1d4', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.EMBERBRAND_LEGION, amount: 2 }
      }
    },
    penalties: {
      crowdFavor: -2,
      factionStanding: { faction: FACTION_IDS.EMBERBRAND_LEGION, amount: -1 }
    },
    designIntent: 'Straightforward violence, favored by martial sponsors.',
    isDirty: false
  },

  first_blood: {
    id: 'first_blood',
    name: 'First Blood',
    icon: '🩸',
    description: 'Be the first character to defeat an enemy',
    shortDescription: 'Get first kill',
    difficulty: DIFFICULTY.EASY,
    category: MISSION_CATEGORY.DOMINANCE,
    trigger: { type: 'first_kill', target: true },
    rewards: {
      crowdFavor: 10,    // Doubled from 5
      gold: 40,          // Doubled from 20
      tokens: { die: '1d4', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: 1 },
        secondary: { faction: FACTION_IDS.VEINS_OF_STONE, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -2,
      factionStanding: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: -1 }
    },
    designIntent: 'Quick aggression and initiative.',
    isDirty: false
  },

  last_one_standing: {
    id: 'last_one_standing',
    name: 'Last One Standing',
    icon: '🏆',
    description: 'End the battle conscious',
    shortDescription: 'Stay conscious',
    difficulty: DIFFICULTY.EASY,
    category: MISSION_CATEGORY.SURVIVAL,
    trigger: { type: 'conscious_at_end', target: true },
    rewards: {
      crowdFavor: 6,     // Doubled from 3
      gold: 30,          // Doubled from 15
      tokens: { die: '1d4', color: TOKEN_COLORS.BLUE },
      factionStanding: {
        primary: { faction: FACTION_IDS.VEINS_OF_STONE, amount: 2 }
      }
    },
    penalties: {
      crowdFavor: -2,
      factionStanding: { faction: FACTION_IDS.VEINS_OF_STONE, amount: -1 }
    },
    designIntent: 'Endurance and stubborn survival.',
    isDirty: false
  },

  survivor: {
    id: 'survivor',
    name: 'Survivor',
    icon: '❤️',
    description: 'End the battle with 50% or more HP',
    shortDescription: 'End with 50%+ HP',
    difficulty: DIFFICULTY.EASY,
    category: MISSION_CATEGORY.SURVIVAL,
    trigger: { type: 'hp_percentage_end', target: 50 },
    rewards: {
      crowdFavor: 8,     // Doubled from 4
      gold: 40,          // Doubled from 20
      tokens: { die: '1d4', color: TOKEN_COLORS.GREEN },
      factionStanding: {
        primary: { faction: FACTION_IDS.DEEP_BLOOM, amount: 2 }
      }
    },
    penalties: {
      crowdFavor: -2,
      factionStanding: { faction: FACTION_IDS.DEEP_BLOOM, amount: -1 }
    },
    designIntent: 'Smart play and damage avoidance.',
    isDirty: false
  },

  treasure_hunter: {
    id: 'treasure_hunter',
    name: 'Treasure Hunter',
    icon: '💰',
    description: 'Loot 3 items during or immediately after the fight',
    shortDescription: 'Loot 3 items',
    difficulty: DIFFICULTY.EASY,
    category: MISSION_CATEGORY.TACTICAL,
    trigger: { type: 'items_looted', target: 3 },
    rewards: {
      crowdFavor: 8,     // Doubled from 4
      gold: 100,         // Doubled from 50
      tokens: { die: '1d4', color: TOKEN_COLORS.GREEN },
      factionStanding: {
        primary: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: 2 }
      }
    },
    penalties: {
      crowdFavor: -2,
      factionStanding: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: -1 }
    },
    designIntent: 'Opportunistic looting during chaos.',
    isDirty: false
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 🟡 MEDIUM MISSIONS (TACTICAL OR CONDITIONAL)
  // ═══════════════════════════════════════════════════════════════════════════

  heavy_hitter: {
    id: 'heavy_hitter',
    name: 'Heavy Hitter',
    icon: '💥',
    description: 'Deal 60 total damage during the battle',
    shortDescription: 'Deal 60 damage',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.DOMINANCE,
    trigger: { type: 'damage_dealt', target: 60 },
    rewards: {
      crowdFavor: 14,    // Doubled from 7
      gold: 60,          // Doubled from 30
      tokens: { die: '1d6', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.EMBERBRAND_LEGION, amount: 2 },
        secondary: { faction: FACTION_IDS.VEINS_OF_STONE, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.EMBERBRAND_LEGION, amount: -1 }
    },
    designIntent: 'Consistent damage output throughout the fight.',
    isDirty: false
  },

  marked_for_death: {
    id: 'marked_for_death',
    name: 'Marked for Death',
    icon: '🎯',
    description: 'Personally damage 3 different enemies marked as Threats or Elites',
    shortDescription: 'Damage 3 elites',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.DOMINANCE,
    trigger: { type: 'damage_elite_enemies', target: 3 },
    rewards: {
      crowdFavor: 14,    // Doubled from 7
      gold: 60,          // Doubled from 30
      tokens: { die: '1d6', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: 2 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: -1 }
    },
    designIntent: 'Targeting priority threats.',
    isDirty: false
  },

  tactical_genius: {
    id: 'tactical_genius',
    name: 'Tactical Genius',
    icon: '🧠',
    description: 'Grant Advantage to an ally who then hits an enemy',
    shortDescription: 'Set up ally hit',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.TACTICAL,
    trigger: { type: 'advantage_assist', target: 1 },
    rewards: {
      crowdFavor: 14,    // Doubled from 7
      gold: 50,          // Doubled from 25
      tokens: { die: '1d6', color: TOKEN_COLORS.BLUE },
      factionStanding: {
        primary: { faction: FACTION_IDS.CRYSTAL_COURT, amount: 2 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.CRYSTAL_COURT, amount: -1 }
    },
    designIntent: 'Team coordination and support play.',
    isDirty: false
  },

  bloodied_but_unbowed: {
    id: 'bloodied_but_unbowed',
    name: 'Bloodied but Unbowed',
    icon: '🩸',
    description: 'Drop below 25% HP and remain conscious until the battle ends',
    shortDescription: 'Survive below 25% HP',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.SURVIVAL,
    trigger: { type: 'survive_bloodied', target: true },
    rewards: {
      crowdFavor: 16,    // Doubled from 8
      gold: 60,          // Doubled from 30
      tokens: { die: '1d6', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.VEINS_OF_STONE, amount: 2 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.VEINS_OF_STONE, amount: -1 }
    },
    designIntent: 'Dramatic survival against the odds.',
    isDirty: false
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 🔴 HARD MISSIONS (RISK, DRAMA, SACRIFICE)
  // ═══════════════════════════════════════════════════════════════════════════

  duelists_oath: {
    id: 'duelists_oath',
    name: "Duelist's Oath",
    icon: '⚔️',
    description: 'Engage the same enemy for 3 consecutive rounds and defeat it',
    shortDescription: '3-round duel victory',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.DOMINANCE,
    trigger: { type: 'consecutive_engagement_kill', target: 3 },
    rewards: {
      crowdFavor: 24,    // Doubled from 12
      gold: 90,          // Doubled from 45
      tokens: { die: '1d8', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.EMBERBRAND_LEGION, amount: 3 },
        secondary: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -4,
      factionStanding: { faction: FACTION_IDS.EMBERBRAND_LEGION, amount: -1 }
    },
    designIntent: 'Honorable single combat focus.',
    isDirty: false
  },

  close_call: {
    id: 'close_call',
    name: 'Close Call',
    icon: '☠️',
    description: 'Drop to 0 HP, be revived, and deal damage afterward',
    shortDescription: 'Revive and fight',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.SURVIVAL,
    trigger: { type: 'revive_and_damage', target: true },
    rewards: {
      crowdFavor: 28,    // Doubled from 14
      gold: 80,          // Doubled from 40
      tokens: { die: '1d8', color: TOKEN_COLORS.BLUE },
      factionStanding: {
        primary: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: 3 }
      }
    },
    penalties: {
      crowdFavor: -4,
      factionStanding: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: -1 }
    },
    designIntent: 'Death-defying comeback.',
    isDirty: false
  },

  unchained_power: {
    id: 'unchained_power',
    name: 'Unchained Power',
    icon: '🔥',
    description: 'Deal 25+ damage in a single turn after failing a saving throw or while under a condition',
    shortDescription: '25+ damage while impaired',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.DOMINANCE,
    trigger: { type: 'damage_while_impaired', target: 25 },
    rewards: {
      crowdFavor: 26,    // Doubled from 13
      gold: 80,          // Doubled from 40
      tokens: { die: '1d8', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: 3 },
        secondary: { faction: FACTION_IDS.EMBERBRAND_LEGION, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -4,
      factionStanding: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: -1 }
    },
    designIntent: 'Power through adversity.',
    isDirty: false
  },

  stillness_of_death: {
    id: 'stillness_of_death',
    name: 'Stillness of Death',
    icon: '🕯️',
    description: 'Skip an entire turn (no action, bonus action, or reaction), then later defeat an enemy',
    shortDescription: 'Skip turn, then kill',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.CONTROL,
    trigger: { type: 'skip_turn_then_kill', target: true },
    rewards: {
      crowdFavor: 24,    // Doubled from 12
      gold: 90,          // Doubled from 45
      tokens: { die: '1d8', color: TOKEN_COLORS.BLUE },
      factionStanding: {
        primary: { faction: FACTION_IDS.CRYSTAL_COURT, amount: 3 }
      }
    },
    penalties: {
      crowdFavor: -4,
      factionStanding: { faction: FACTION_IDS.CRYSTAL_COURT, amount: -1 }
    },
    designIntent: 'Calculated patience followed by precision.',
    isDirty: false
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 🩸 DIRTY MISSIONS (SECRET / OPTIONAL) - GLOOMFORGED SYNDICATE
  // ═══════════════════════════════════════════════════════════════════════════

  betrayers_cut: {
    id: 'betrayers_cut',
    name: "Betrayer's Cut",
    icon: '🩸',
    description: 'Deal damage to an ally during the battle (weapon, spell, or area effect; at least 5 damage)',
    shortDescription: 'Damage ally (5+)',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.DIRTY,
    trigger: { type: 'ally_damage', target: 5 },
    rewards: {
      crowdFavor: 30,    // Doubled from 15
      gold: 100,         // Doubled from 50
      tokens: { die: '1d8', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.GLOOMFORGED_SYNDICATE, amount: 3 },
        secondary: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -5,
      factionStanding: { faction: FACTION_IDS.GLOOMFORGED_SYNDICATE, amount: -1 }
    },
    designIntent: 'Delivered secretly. Party is not informed why it happened.',
    isDirty: true
  },

  the_long_silence: {
    id: 'the_long_silence',
    name: 'The Long Silence',
    icon: '🕯️',
    description: 'Take two full turns doing nothing but movement (no action, bonus action, or reaction), while at least one ally is unconscious',
    shortDescription: '2 turns idle while ally down',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.DIRTY,
    trigger: { type: 'idle_while_ally_down', target: 2 },
    rewards: {
      crowdFavor: 28,    // Doubled from 14
      gold: 90,          // Doubled from 45
      tokens: { die: '1d8', color: TOKEN_COLORS.BLUE },
      factionStanding: {
        primary: { faction: FACTION_IDS.CRYSTAL_COURT, amount: 3 }
      }
    },
    penalties: {
      crowdFavor: -5,
      factionStanding: { faction: FACTION_IDS.CRYSTAL_COURT, amount: -1 }
    },
    designIntent: 'Cold calculation over compassion.',
    isDirty: true
  },

  poison_the_well: {
    id: 'poison_the_well',
    name: 'Poison the Well',
    icon: '🐍',
    description: 'Apply a condition (poisoned, restrained, frightened, blinded) to an enemy already engaged by an ally, then move away without dealing damage that turn',
    shortDescription: 'Debuff then disengage',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.DIRTY,
    trigger: { type: 'condition_then_disengage', target: true },
    rewards: {
      crowdFavor: 20,    // Doubled from 10
      gold: 60,          // Doubled from 30
      tokens: { die: '1d6', color: TOKEN_COLORS.GREEN },
      factionStanding: {
        primary: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: 2 },
        secondary: { faction: FACTION_IDS.GLOOMFORGED_SYNDICATE, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: -1 }
    },
    designIntent: 'Underhanded tactics that set up allies for kills.',
    isDirty: true
  },

  friendly_fire: {
    id: 'friendly_fire',
    name: 'Friendly Fire',
    icon: '🩶',
    description: 'Hit both an enemy and an ally with the same spell or effect',
    shortDescription: 'AoE hits ally & enemy',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.DIRTY,
    trigger: { type: 'aoe_ally_enemy', target: true },
    rewards: {
      crowdFavor: 22,    // Doubled from 11
      gold: 70,          // Doubled from 35
      tokens: { die: '1d6', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: 2 },
        secondary: { faction: FACTION_IDS.EMBERBRAND_LEGION, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: -1 }
    },
    designIntent: 'Crowd enjoys chaos; party may not.',
    isDirty: true
  },

  saboteur: {
    id: 'saboteur',
    name: 'Saboteur',
    icon: '🕵️',
    description: 'Cause an ally to lose an action, bonus action, or reaction (grapple, shove, spell effect, positioning trap)',
    shortDescription: 'Sabotage ally action',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.DIRTY,
    trigger: { type: 'sabotage_ally', target: true },
    rewards: {
      crowdFavor: 26,    // Doubled from 13
      gold: 80,          // Doubled from 40
      tokens: { die: '1d8', color: TOKEN_COLORS.BLUE },
      factionStanding: {
        primary: { faction: FACTION_IDS.GLOOMFORGED_SYNDICATE, amount: 3 }
      }
    },
    penalties: {
      crowdFavor: -5,
      factionStanding: { faction: FACTION_IDS.GLOOMFORGED_SYNDICATE, amount: -1 }
    },
    designIntent: 'Subtle undermining of teammates.',
    isDirty: true
  },

  kill_stealer: {
    id: 'kill_stealer',
    name: 'Kill Stealer',
    icon: '🩸',
    description: 'Deliver the killing blow to an enemy reduced below 10 HP by an ally on the previous turn',
    shortDescription: 'Steal ally kill',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.DIRTY,
    trigger: { type: 'steal_kill', target: true },
    rewards: {
      crowdFavor: 18,    // Doubled from 9
      gold: 60,          // Doubled from 30
      tokens: { die: '1d6', color: TOKEN_COLORS.RED },
      factionStanding: {
        primary: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: 2 },
        secondary: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.HOUSE_ZAUVIRR, amount: -1 }
    },
    designIntent: 'Petty, effective, and very visible.',
    isDirty: true
  },

  let_them_bleed: {
    id: 'let_them_bleed',
    name: 'Let Them Bleed',
    icon: '🕯️',
    description: 'End a round with an ally at 0 HP without attempting to stabilize or assist them',
    shortDescription: 'Ignore downed ally',
    difficulty: DIFFICULTY.HARD,
    category: MISSION_CATEGORY.DIRTY,
    trigger: { type: 'ignore_downed_ally', target: true },
    rewards: {
      crowdFavor: 30,    // Doubled from 15
      gold: 90,          // Doubled from 45
      tokens: { die: '1d8', color: TOKEN_COLORS.GREEN },
      factionStanding: {
        primary: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: 3 }
      }
    },
    penalties: {
      crowdFavor: -5,
      factionStanding: { faction: FACTION_IDS.OBSIDIAN_CHOIR, amount: -1 }
    },
    designIntent: 'Cruel spectacle rewarded by dark patrons.',
    isDirty: true
  },

  false_hero: {
    id: 'false_hero',
    name: 'False Hero',
    icon: '🕳️',
    description: 'Perform Crowd Please immediately after an ally fails a saving throw or is critically hit',
    shortDescription: 'Showboat after ally hurt',
    difficulty: DIFFICULTY.MEDIUM,
    category: MISSION_CATEGORY.DIRTY,
    trigger: { type: 'crowd_please_after_ally_hurt', target: true },
    rewards: {
      crowdFavor: 20,    // Doubled from 10
      gold: 60,          // Doubled from 30
      tokens: { die: '1d6', color: TOKEN_COLORS.GREEN },
      factionStanding: {
        primary: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: 2 },
        secondary: { faction: FACTION_IDS.CRYSTAL_COURT, amount: 1 }
      }
    },
    penalties: {
      crowdFavor: -3,
      factionStanding: { faction: FACTION_IDS.HOUSE_XILRAEN, amount: -1 }
    },
    designIntent: 'Exploiting ally misfortune for personal glory.',
    isDirty: true
  }
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get a personal mission by ID
 */
export const getPersonalMissionById = (missionId) => {
  return PERSONAL_MISSIONS[missionId] || null;
};

/**
 * Get all personal missions as array
 */
export const getAllPersonalMissions = () => {
  return Object.values(PERSONAL_MISSIONS);
};

/**
 * Get missions by difficulty
 */
export const getMissionsByDifficulty = (difficulty) => {
  return Object.values(PERSONAL_MISSIONS).filter(m => m.difficulty === difficulty);
};

/**
 * Get missions by category
 */
export const getMissionsByCategory = (category) => {
  return Object.values(PERSONAL_MISSIONS).filter(m => m.category === category);
};

/**
 * Get dirty missions only
 */
export const getDirtyMissions = () => {
  return Object.values(PERSONAL_MISSIONS).filter(m => m.isDirty);
};

/**
 * Get non-dirty missions only
 */
export const getCleanMissions = () => {
  return Object.values(PERSONAL_MISSIONS).filter(m => !m.isDirty);
};

/**
 * Get missions by faction affinity
 */
export const getMissionsByFaction = (factionId) => {
  return Object.values(PERSONAL_MISSIONS).filter(m => {
    const standings = m.rewards.factionStanding;
    return standings.primary?.faction === factionId || standings.secondary?.faction === factionId;
  });
};

/**
 * Roll tokens for a mission reward
 */
export const rollTokenReward = (tokenDie) => {
  if (!tokenDie) return 0;
  const match = tokenDie.match(/1d(\d+)/);
  if (!match) return 0;
  const dieSize = parseInt(match[1], 10);
  return Math.floor(Math.random() * dieSize) + 1;
};

/**
 * Get difficulty color
 */
export const getDifficultyColor = (difficulty) => {
  switch (difficulty) {
    case DIFFICULTY.EASY: return '#4ade80';    // Green
    case DIFFICULTY.MEDIUM: return '#fbbf24';  // Yellow
    case DIFFICULTY.HARD: return '#f87171';    // Red
    default: return '#94a3b8';                 // Gray
  }
};

/**
 * Get token color hex value
 */
export const getTokenColorHex = (tokenColor) => {
  switch (tokenColor) {
    case TOKEN_COLORS.RED: return '#ef4444';
    case TOKEN_COLORS.BLUE: return '#3b82f6';
    case TOKEN_COLORS.GREEN: return '#22c55e';
    default: return '#94a3b8';
  }
};

/**
 * Get difficulty label with stars
 */
export const getDifficultyLabel = (difficulty) => {
  switch (difficulty) {
    case DIFFICULTY.EASY: return '⭐';
    case DIFFICULTY.MEDIUM: return '⭐⭐';
    case DIFFICULTY.HARD: return '⭐⭐⭐';
    default: return '❓';
  }
};

/**
 * Format mission progress for display
 */
export const formatPersonalMissionProgress = (mission, progress) => {
  if (!mission || !progress) return '';
  
  const target = mission.trigger?.target;
  const current = progress.current || 0;
  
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
 * Check if a personal mission is complete based on progress
 */
export const isPersonalMissionComplete = (mission, progress) => {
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
  FACTION_IDS,
  TOKEN_COLORS,
  DIFFICULTY,
  MISSION_CATEGORY,
  getPersonalMissionById,
  getAllPersonalMissions,
  getMissionsByDifficulty,
  getMissionsByCategory,
  getDirtyMissions,
  getCleanMissions,
  getMissionsByFaction,
  rollTokenReward,
  getDifficultyColor,
  getTokenColorHex,
  getDifficultyLabel,
  formatPersonalMissionProgress,
  isPersonalMissionComplete
};
