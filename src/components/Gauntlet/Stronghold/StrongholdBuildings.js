import { getStrongholdTierRule } from './StrongholdUpgradeRules';

/**
 * StrongholdBuildings.js - Building definitions for Player Stronghold/Base
 * 
 * Buildings provide permanent buffs and benefits to the party.
 * Max 10 buildings per run.
 * Some buildings are mutually exclusive.
 * Buildings have upgrade tiers.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// BUILDING DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════════

const BUILDINGS = {
  // ═══════════════════════════════════════════════════════════════════════════
  // TIER 1: FREE UNLOCK - Basic Buildings
  // ═══════════════════════════════════════════════════════════════════════════
  
  shady_broker: {
    id: 'shady_broker',
    name: 'The Shady Broker',
    type: 'npc',
    description: 'A nervous deep gnome fixer who knows everyone and trusts no one.',
    primaryResource: 'gold',
    tier: 1,
    maxTier: 3,
    icon: '🤝',
    slot: 'merchant_1',
    mutuallyExclusiveWith: ['gem_cutters_workshop', 'merchants_alliance'],
    cost: {
      gold: 100,
      green: 0,
      blue: 0,
      red: 0
    },
    unlockCondition: {
      type: 'free'
    },
    effects: [
      { 
        type: 'tokenExchange', 
        description: 'Trade tokens for gold at poor but reliable rates',
        data: { 
          redToGold: 2,     // 2 red tokens = 1 gold
          blueToGold: 3,   // 3 blue tokens = 1 gold
          greenToGold: 4   // 4 green tokens = 1 gold
        }
      },
      {
        type: 'specialEvent',
        description: 'Occasional under-the-table deals during rest',
        frequency: 0.15 // 15% chance per rest phase
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 200, green: 5, blue: 5, red: 0 },
        effects: [
          {
            type: 'tokenExchange',
            data: {
              redToGold: 1.5,
              blueToGold: 2,
              greenToGold: 3
            }
          }
        ]
      },
      3: {
        cost: { gold: 400, green: 10, blue: 10, red: 5 },
        effects: [
          {
            type: 'tokenExchange',
            data: {
              redToGold: 1,
              blueToGold: 1.5,
              greenToGold: 2
            }
          }
        ]
      }
    }
  },

  shrine_unbroken_oath: {
    id: 'shrine_unbroken_oath',
    name: 'Shrine of the Unbroken Oath',
    type: 'shrine',
    description: 'A battered altar reclaimed by the party, dedicated to endurance rather than mercy.',
    primaryResource: 'green',
    tier: 1,
    maxTier: 3,
    icon: '⛪',
    slot: 'shrine_1',
    mutuallyExclusiveWith: ['chapel_quickened', 'sanctum_shared_fate'],
    cost: {
      gold: 50,
      green: 10,
      blue: 0,
      red: 0
    },
    unlockCondition: {
      type: 'free'
    },
    effects: [
      {
        type: 'combatBuff',
        description: 'Party gains 1 free Inspiration (reroll) per battle',
        data: {
          inspirationPerBattle: 1,
          effectType: 'passive'
        }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 100, green: 15, blue: 5, red: 0 },
        effects: [
          {
            type: 'combatBuff',
            data: {
              inspirationPerBattle: 2
            }
          }
        ]
      },
      3: {
        cost: { gold: 200, green: 25, blue: 10, red: 5 },
        effects: [
          {
            type: 'combatBuff',
            data: {
              inspirationPerBattle: 2,
              advantageOnDeathSave: true
            }
          }
        ]
      }
    }
  },

  arcanum_library: {
    id: 'arcanum_library',
    name: 'The Arcanum Library',
    type: 'building',
    description: 'Recovered tomes, spell slates, and fragments of forbidden research.',
    primaryResource: 'blue',
    tier: 1,
    maxTier: 3,
    icon: '📚',
    slot: 'magic_1',
    mutuallyExclusiveWith: ['scrying_pool', 'summoning_circle'],
    cost: {
      gold: 75,
      green: 0,
      blue: 15,
      red: 0
    },
    unlockCondition: {
      type: 'free'
    },
    effects: [
      {
        type: 'combatBuff',
        description: 'Spellcasters gain +1 level 1 spell slot per battle',
        data: {
          bonusSpellSlot: 1,
          slotLevel: 1,
          effectType: 'passive',
          target: 'spellcasters'
        }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 150, green: 5, blue: 20, red: 0 },
        effects: [
          {
            type: 'combatBuff',
            data: {
              bonusSpellSlot: 2
            }
          }
        ]
      },
      3: {
        cost: { gold: 300, green: 10, blue: 30, red: 5 },
        effects: [
          {
            type: 'combatBuff',
            data: {
              bonusSpellSlot: 2,
              spellSaveDC: 1 // +1 to spell save DC
            }
          }
        ]
      }
    }
  },

  apothecary_black_vial: {
    id: 'apothecary_black_vial',
    name: 'Apothecary of the Black Vial',
    type: 'npc',
    description: 'Run by a masked herbalist with questionable ethics and excellent results.',
    primaryResource: 'green',
    tier: 1,
    maxTier: 3,
    icon: '⚗️',
    slot: 'healing_1',
    mutuallyExclusiveWith: ['healers_haven', 'quartermasters_vault'],
    cost: {
      gold: 60,
      green: 12,
      blue: 0,
      red: 0
    },
    unlockCondition: {
      type: 'free'
    },
    effects: [
      {
        type: 'healingBoost',
        description: 'Healing potions restore +1 die of healing',
        data: {
          bonusHealingDice: 1,
          appliesTo: ['potions', 'spells']
        }
      },
      {
        type: 'consumableBuff',
        description: 'Antitoxins last 1 extra round',
        data: {
          antitoxinBonusRounds: 1
        }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 120, green: 20, blue: 5, red: 0 },
        effects: [
          {
            type: 'healingBoost',
            data: {
              bonusHealingDice: 2
            }
          }
        ]
      },
      3: {
        cost: { gold: 250, green: 35, blue: 10, red: 5 },
        effects: [
          {
            type: 'healingBoost',
            data: {
              bonusHealingDice: 2,
              halfHpOnHeal: true // Healing always heals at least half max HP
            }
          }
        ]
      }
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // TIER 2: COMBAT UNLOCK - Battle Requirements
  // ═══════════════════════════════════════════════════════════════════════════

  arena_war_table: {
    id: 'arena_war_table',
    name: "Tactician's War Table",
    type: 'building',
    description: 'A scale model of the arena where scouts and champions plan their opening deployment.',
    primaryResource: 'red',
    tier: 1,
    maxTier: 3,
    icon: 'WT',
    slot: 'tactics_1',
    mutuallyExclusiveWith: [],
    cost: {
      gold: 120,
      green: 0,
      blue: 5,
      red: 10
    },
    unlockCondition: {
      type: 'free'
    },
    effects: [
      {
        type: 'deployment',
        description: 'Choose the party formation before each arena battle.',
        data: { placementChoices: ['corners', 'cluster-random', 'center'] }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 250, green: 0, blue: 10, red: 20 },
        effects: [
          {
            type: 'deployment',
            description: 'Adds precise formations and reveals enemy deployment zones.',
            data: { revealEnemySpawns: true }
          }
        ]
      },
      3: {
        cost: { gold: 500, green: 10, blue: 20, red: 35 },
        effects: [
          {
            type: 'deployment',
            description: 'Each hero may move once, up to 30 feet, before initiative.',
            data: { preCombatMoveFeet: 30 }
          }
        ]
      }
    }
  },

  training_ring: {
    id: 'training_ring',
    name: 'The Training Ring',
    type: 'building',
    description: 'A sparring circle where champions hone their skills.',
    primaryResource: 'red',
    tier: 2,
    maxTier: 3,
    icon: '⚔️',
    slot: 'combat_1',
    mutuallyExclusiveWith: ['arena_forge', 'war_room'],
    cost: {
      gold: 150,
      green: 0,
      blue: 0,
      red: 20
    },
    unlockCondition: {
      type: 'battleCount',
      battlesWon: 3,
      withoutFleeing: true
    },
    effects: [
      {
        type: 'combatBuff',
        description: 'Once per battle, one player gains Advantage on an attack',
        data: {
          advantageAttacks: 1,
          perBattle: true,
          effectType: 'active'
        }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 300, green: 10, blue: 0, red: 30 },
        effects: [
          {
            type: 'combatBuff',
            data: {
              advantageAttacks: 2
            }
          }
        ]
      },
      3: {
        cost: { gold: 600, green: 20, blue: 10, red: 50 },
        effects: [
          {
            type: 'combatBuff',
            data: {
              advantageAttacks: 2,
              rerollDamage: 1 // Can reroll one damage die per battle
            }
          }
        ]
      }
    }
  },

  pactstone: {
    id: 'pactstone',
    name: 'The Pactstone',
    type: 'building',
    description: 'A mystical stone infused with arcane power.',
    primaryResource: 'blue',
    tier: 2,
    maxTier: 3,
    icon: '🔮',
    slot: 'magic_2',
    mutuallyExclusiveWith: ['scrying_pool', 'summoning_circle'],
    cost: {
      gold: 200,
      green: 5,
      blue: 25,
      red: 0
    },
    unlockCondition: {
      type: 'factionStanding',
      factionId: 'arcane',
      minimumStanding: 30
    },
    effects: [
      {
        type: 'combatBuff',
        description: 'Start next battle with random 3-round level 1 buff',
        data: {
          randomBuff: true,
          buffDuration: 3,
          buffLevel: 1,
          possibleBuffs: ['bless', 'protectionFromEvilAndGood', 'shieldOfFaith']
        }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 400, green: 10, blue: 40, red: 5 },
        effects: [
          {
            type: 'combatBuff',
            data: {
              buffDuration: 5,
              buffLevel: 2
            }
          }
        ]
      },
      3: {
        cost: { gold: 800, green: 20, blue: 60, red: 10 },
        effects: [
          {
            type: 'combatBuff',
            data: {
              buffDuration: 5,
              buffLevel: 2,
              chooseBuff: true // Players can choose the buff
            }
          }
        ]
      }
    }
  },

  quartermasters_vault: {
    id: 'quartermasters_vault',
    name: 'The Quartermaster\'s Vault',
    type: 'building',
    description: 'A well-stocked supply vault.',
    primaryResource: 'gold',
    tier: 2,
    maxTier: 3,
    icon: '📦',
    slot: 'resource_1',
    mutuallyExclusiveWith: ['apothecary_black_vial', 'healers_haven'],
    cost: {
      gold: 250,
      green: 0,
      blue: 0,
      red: 5
    },
    unlockCondition: {
      type: 'restEncounter',
      encounterId: 'quartermaster',
      successRequired: true
    },
    effects: [
      {
        type: 'combatStart',
        description: 'Start each battle with 1 free healing potion (random)',
        data: {
          freePotionPerBattle: 1,
          randomPotion: true
        }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 500, green: 15, blue: 5, red: 10 },
        effects: [
          {
            type: 'combatStart',
            data: {
              freePotionPerBattle: 2
            }
          }
        ]
      },
      3: {
        cost: { gold: 1000, green: 30, blue: 15, red: 20 },
        effects: [
          {
            type: 'combatStart',
            data: {
              freePotionPerBattle: 2,
              bonusGoldPerWave: 50
            }
          }
        ]
      }
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // TIER 2: SPECIAL UNLOCK - Secret Goals
  // ═══════════════════════════════════════════════════════════════════════════

  travelling_bard: {
    id: 'travelling_bard',
    name: 'The Travelling Bard',
    type: 'npc',
    description: 'A charismatic performer who joins the party\'s cause.',
    primaryResource: 'gold',
    tier: 2,
    maxTier: 3,
    icon: '🎭',
    slot: 'social_1',
    mutuallyExclusiveWith: [],
    cost: {
      gold: 100,
      green: 5,
      blue: 5,
      red: 5
    },
    unlockCondition: {
      type: 'secretGoal',
      goalId: 'recruit_bard'
    },
    effects: [
      {
        type: 'skillBonus',
        description: '+5 to all performance checks at tavern and random events',
        data: {
          skillBonus: 5,
          skills: ['performance'],
          contexts: ['tavern', 'randomEvents']
        }
      },
      {
        type: 'combatBuff',
        description: 'Bardic Inspiration: Once per battle, give +1d4 to one ability check, attack roll, or saving throw',
        data: {
          inspirationPerBattle: 1,
          inspirationBonus: '1d4'
        }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 200, green: 15, blue: 10, red: 10 },
        effects: [
          {
            type: 'skillBonus',
            data: {
              inspirationBonus: '1d6'
            }
          }
        ]
      },
      3: {
        cost: { gold: 400, green: 30, blue: 20, red: 20 },
        effects: [
          {
            type: 'skillBonus',
            data: {
              inspirationPerBattle: 2,
              inspirationBonus: '1d8',
              skillBonus: 10
            }
          }
        ]
      }
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // TIER 3: HIGH REPUTATION UNLOCK
  // ═══════════════════════════════════════════════════════════════════════════

  sanctum_shared_fate: {
    id: 'sanctum_shared_fate',
    name: 'Sanctum of Shared Fate',
    type: 'shrine',
    description: 'A powerful altar that binds the party\'s destinies together.',
    primaryResource: 'mixed',
    tier: 3,
    maxTier: 3,
    icon: '🌟',
    slot: 'shrine_2',
    mutuallyExclusiveWith: ['shrine_unbroken_oath', 'chapel_quickened'],
    cost: {
      gold: 500,
      green: 20,
      blue: 20,
      red: 20
    },
    unlockCondition: {
      type: 'highReputation',
      minimumReputation: 70 // Any faction at 70+ standing
    },
    effects: [
      {
        type: 'combatBuff',
        description: 'First character to reach 0 HP reawakens with 1/2 total HP next round',
        data: {
          effectType: 'passive',
          reviveCondition: 'firstToZeroHp',
          reviveHpPercent: 0.5,
          roundDelay: 1
        }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 1000, green: 40, blue: 40, red: 40 },
        effects: [
          {
            type: 'combatBuff',
            data: {
              reviveHpPercent: 0.75
            }
          }
        ]
      },
      3: {
        cost: { gold: 2000, green: 60, blue: 60, red: 60 },
        effects: [
          {
            type: 'combatBuff',
            data: {
              reviveHpPercent: 1.0,
              revivePerBattle: 2 // Two revives per battle
            }
          }
        ]
      }
    }
  },

  hall_of_triumph: {
    id: 'hall_of_triumph',
    name: 'Hall of Triumph',
    type: 'building',
    description: 'A grand hall celebrating the party\'s victories.',
    primaryResource: 'red',
    tier: 3,
    maxTier: 3,
    icon: '🏆',
    slot: 'prestige_1',
    mutuallyExclusiveWith: [],
    cost: {
      gold: 400,
      green: 10,
      blue: 10,
      red: 40
    },
    unlockCondition: {
      type: 'crowdFavor',
      minimumFavor: 70 // Crowd favor at 70+
    },
    effects: [
      {
        type: 'crowdFavor',
        description: 'Crowd Favor decays slower',
        data: {
          decayReduction: 0.5 // 50% slower decay
        }
      },
      {
        type: 'rewardBonus',
        description: 'Extra rewards after difficult fights',
        data: {
          bonusGoldOnVictory: 50,
          bonusTokenOnVictory: 2
        }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 800, green: 20, blue: 20, red: 60 },
        effects: [
          {
            type: 'crowdFavor',
            data: {
              decayReduction: 0.75
            }
          },
          {
            type: 'rewardBonus',
            data: {
              bonusGoldOnVictory: 100,
              bonusTokenOnVictory: 4
            }
          }
        ]
      },
      3: {
        cost: { gold: 1600, green: 40, blue: 40, red: 100 },
        effects: [
          {
            type: 'crowdFavor',
            data: {
              decayReduction: 1.0 // No decay
            }
          },
          {
            type: 'rewardBonus',
            data: {
              bonusGoldOnVictory: 200,
              bonusTokenOnVictory: 8,
              rareLootChance: 0.25 // 25% chance for rare item
            }
          }
        ]
      }
    }
  },

  gong_of_cyrelei: {
    id: 'gong_of_cyrelei',
    name: 'The Gong of Cyrelei',
    type: 'building',
    description: 'A mysterious gong that resonates with the arena\'s energy.',
    primaryResource: 'mixed',
    tier: 3,
    maxTier: 3,
    icon: '🔔',
    slot: 'prestige_2',
    mutuallyExclusiveWith: [],
    cost: {
      gold: 350,
      green: 15,
      blue: 25,
      red: 15
    },
    unlockCondition: {
      type: 'battleCount',
      battlesWon: 5
    },
    effects: [
      {
        type: 'randomEvent',
        description: '10% chance a random item is thrown from the stands into the arena each turn',
        data: {
          chancePerTurn: 0.10,
          itemQuality: 'random'
        }
      }
    ],
    upgrades: {
      2: {
        cost: { gold: 700, green: 30, blue: 40, red: 30 },
        effects: [
          {
            type: 'randomEvent',
            data: {
              chancePerTurn: 0.15,
              itemQuality: 'uncommon_or_better'
            }
          }
        ]
      },
      3: {
        cost: { gold: 1400, green: 50, blue: 70, red: 50 },
        effects: [
          {
            type: 'randomEvent',
            data: {
              chancePerTurn: 0.20,
              itemQuality: 'rare_or_better',
              twoItemsPerEvent: 0.5 // 50% chance for 2 items
            }
          }
        ]
      }
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get all buildings
 */
export const getAllBuildings = () => {
  return Object.values(BUILDINGS);
};

/**
 * Get building by ID
 */
export const getBuilding = (buildingId) => {
  return BUILDINGS[buildingId] || null;
};

/**
 * Get buildings by tier
 */
export const getBuildingsByTier = (tier) => {
  return getAllBuildings().filter(b => b.tier === tier);
};

/**
 * Get buildings by type
 */
export const getBuildingsByType = (type) => {
  return getAllBuildings().filter(b => b.type === type);
};

/**
 * Check if a building is unlocked based on conditions
 */
export const isBuildingUnlocked = (buildingId, gameState) => {
  const building = getBuilding(buildingId);
  if (!building) return false;
  
  const condition = building.unlockCondition;
  
  switch (condition.type) {
    case 'free':
      return true;
      
    case 'factionStanding':
      return gameState.factionStandings?.[condition.factionId] >= condition.minimumStanding;
      
    case 'battleCount':
      if (condition.withoutFleeing) {
        return gameState.battlesWonWithoutFleeing >= condition.battlesWon;
      }
      return gameState.battlesWon >= condition.battlesWon;
      
    case 'secretGoal':
      return gameState.completedSecretGoals?.includes(condition.goalId);
      
    case 'restEncounter':
      return gameState.completedRestEncounters?.[condition.encounterId]?.success;
      
    case 'highReputation':
      return Object.values(gameState.factionStandings || {}).some(
        standing => standing >= condition.minimumReputation
      );
      
    case 'crowdFavor':
      return gameState.crowdFavor >= condition.minimumFavor;
      
    default:
      return false;
  }
};

/**
 * Get buildings that are mutually exclusive with a given building
 */
export const getMutuallyExclusiveBuildings = (buildingId) => {
  const building = getBuilding(buildingId);
  if (!building || !building.mutuallyExclusiveWith) {
    return [];
  }
  
  return building.mutuallyExclusiveWith.map(id => getBuilding(id)).filter(Boolean);
};

/**
 * Get all available buildings (unlocked and not built)
 */
export const getAvailableBuildings = (gameState, builtBuildingIds = []) => {
  return getAllBuildings().filter(building => {
    // Not already built
    if (builtBuildingIds.includes(building.id)) return false;
    
    // Must be unlocked
    if (!isBuildingUnlocked(building.id, gameState)) return false;
    
    // Cannot be mutually exclusive with a built building
    const conflictingBuildings = getMutuallyExclusiveBuildings(building.id);
    if (conflictingBuildings.some(b => builtBuildingIds.includes(b.id))) {
      return false;
    }
    
    return true;
  });
};

/**
 * Get locked buildings (show requirements)
 */
export const getLockedBuildings = (gameState) => {
  return getAllBuildings().filter(building => {
    return !isBuildingUnlocked(building.id, gameState);
  });
};

/**
 * Check if player can upgrade a building
 */
export const canUpgradeBuilding = (buildingId, currentTier, gameState) => {
  const building = getBuilding(buildingId);
  if (!building) return false;
  
  const maxTier = building.maxTier;
  if (currentTier >= maxTier) return false;
  
  const upgrade = building.upgrades[currentTier + 1];
  if (!upgrade) return false;
  
  // Check if can afford
  const { gold, green, blue, red } = upgrade.cost;
  const tokens = gameState.sponsorTokens || {};
  
  return (
    gameState.partyGold >= gold &&
    (tokens.green || 0) >= green &&
    (tokens.blue || 0) >= blue &&
    (tokens.red || 0) >= red
  );
};

/**
 * Calculate total cost of a building at a specific tier
 */
export const getBuildingCost = (buildingId, tier = 1) => {
  const building = getBuilding(buildingId);
  if (!building) return null;
  
  if (tier === 1) {
    return building.cost;
  }
  
  return building.upgrades[tier]?.cost || null;
};

/**
 * Get all effects of a building at a specific tier
 */
export const getBuildingEffects = (buildingId, tier = 1) => {
  const building = getBuilding(buildingId);
  if (!building) return [];

  const rule = getStrongholdTierRule(buildingId, tier);
  if (rule) {
    return [{
      type: rule.name,
      description: rule.summary,
      data: rule.mechanics
    }];
  }

  return building.effects;
};

export default BUILDINGS;
