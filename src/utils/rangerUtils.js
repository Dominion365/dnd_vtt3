/**
 * Ranger Utilities - XPHB 2024 Rules
 * Handles Hunter's Mark, Favored Enemy, Tireless, Nature's Veil, and subclass features
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// ========================================================================
// HUNTER'S MARK / FAVORED ENEMY
// ========================================================================

/**
 * Get max Hunter's Mark uses (XPHB 2024 Favored Enemy)
 * Uses (free cast without spell slot):
 * Level 1-8: 2 uses
 * Level 9-12: 3 uses
 * Level 13+: Unlimited (∞)
 * Reset: Long Rest
 * 
 * @param {number} level - Ranger level
 * @returns {number} - Max uses (-1 means unlimited)
 */
export function getHuntersMarkUses(level) {
  if (level < 1) return 0;
  if (level >= 13) return -1; // Unlimited
  if (level >= 9) return 3;
  return 2;
}

/**
 * Check if Hunter's Mark uses are unlimited (Level 13+ Relentless Hunter)
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasUnlimitedHuntersMark(level) {
  return level >= 13;
}

/**
 * Get Hunter's Mark damage die (XPHB 2024)
 * Base: 1d6
 * Level 20 (Foe Slayer): 1d10
 * 
 * @param {number} level - Ranger level
 * @returns {string} - Damage die ('d6' or 'd10')
 */
export function getHuntersMarkDamageDie(level) {
  if (level >= 20) return 'd10';
  return 'd6';
}

/**
 * Check if Relentless Hunter is available (Level 13+)
 * Damage can't break concentration on Hunter's Mark
 * 
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasRelentlessHunter(level) {
  return level >= 13;
}

/**
 * Check if Precise Hunter is available (Level 17+)
 * Advantage on attacks vs marked target
 * 
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasPreciseHunter(level) {
  return level >= 17;
}

/**
 * Check if Foe Slayer is available (Level 20)
 * Hunter's Mark deals d10 instead of d6
 * 
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasFoeSlayer(level) {
  return level >= 20;
}

// ========================================================================
// ROVING (Level 6+)
// ========================================================================

/**
 * Check if Roving is available (Level 6+)
 * +10ft speed (no heavy armor), climb/swim = walk speed
 * 
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasRoving(level) {
  return level >= 6;
}

/**
 * Get Roving speed bonus
 * @param {number} level - Ranger level
 * @returns {number} - Speed bonus (10 or 0)
 */
export function getRovingSpeedBonus(level) {
  return level >= 6 ? 10 : 0;
}

// ========================================================================
// TIRELESS (Level 10+)
// ========================================================================

/**
 * Check if Tireless is available (Level 10+)
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasTireless(level) {
  return level >= 10;
}

/**
 * Get max Tireless uses (WIS modifier, min 1)
 * Reset: Long Rest
 * 
 * @param {Object} character - Character object
 * @returns {number} - Max uses
 */
export function getTirelessUses(character) {
  if (!character) return 1;
  const wisMod = getWisdomModifier(character);
  return Math.max(1, wisMod);
}

// ========================================================================
// NATURE'S VEIL (Level 14+)
// ========================================================================

/**
 * Check if Nature's Veil is available (Level 14+)
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasNaturesVeil(level) {
  return level >= 14;
}

/**
 * Get max Nature's Veil uses (WIS modifier, min 1)
 * Reset: Long Rest
 * 
 * @param {Object} character - Character object
 * @returns {number} - Max uses
 */
export function getNaturesVeilUses(character) {
  if (!character) return 1;
  const wisMod = getWisdomModifier(character);
  return Math.max(1, wisMod);
}

// ========================================================================
// FERAL SENSES (Level 18+)
// ========================================================================

/**
 * Check if Feral Senses is available (Level 18+)
 * Blindsight 30ft
 * 
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasFeralSenses(level) {
  return level >= 18;
}

// ========================================================================
// ABILITY SCORES & SAVE DC
// ========================================================================

/**
 * Calculate Ranger's spell save DC
 * DC = 8 + Proficiency Bonus + Wisdom Modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Save DC
 */
export function getRangerSaveDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const wisScore = getTotalAbilityScore(character.abilityScores?.wisdom) || 10;
  const wisMod = calculateAbilityModifier(wisScore);
  
  return 8 + profBonus + wisMod;
}

/**
 * Get Wisdom modifier for a character
 * @param {Object} character - Character object
 * @returns {number} - Wisdom modifier
 */
export function getWisdomModifier(character) {
  if (!character) return 0;
  const wisScore = getTotalAbilityScore(character.abilityScores?.wisdom) || 10;
  return calculateAbilityModifier(wisScore);
}

/**
 * Get Ranger level from character
 * @param {Object} character - Character object
 * @returns {number} - Ranger level
 */
export function getRangerLevel(character) {
  if (!character) return 0;
  
  // Check if it's a multiclass character
  if (character.classes) {
    const rangerClass = character.classes.find(c => 
      c.name?.toLowerCase() === 'ranger' || c.class?.toLowerCase() === 'ranger'
    );
    return rangerClass?.level || 0;
  }
  
  // Single class - check if it's a Ranger
  if (character.class?.toLowerCase() === 'ranger') {
    return character.level || 1;
  }
  
  return 0;
}

/**
 * Get Ranger subclass
 * @param {Object} character - Character object
 * @returns {string|null} - Subclass name or null
 */
export function getRangerSubclass(character) {
  if (!character) return null;
  return character.subclass || null;
}

// ========================================================================
// SUBCLASS: BEAST MASTER
// ========================================================================

/**
 * Check if Beast Master subclass (Level 3+)
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function isBeastMaster(character) {
  const subclass = getRangerSubclass(character)?.toLowerCase() || '';
  return subclass.includes('beast') || subclass.includes('beastmaster');
}

/**
 * Get Beast Companion stats based on Ranger level
 * @param {Object} character - Character object
 * @returns {Object|null} - Companion stats
 */
export function getBeastCompanionStats(character) {
  if (!isBeastMaster(character)) return null;
  
  const level = getRangerLevel(character);
  const profBonus = calculateProficiencyBonus(level);
  
  return {
    ac: 13 + profBonus,
    hp: 5 + (level * 4),
    attackBonus: profBonus + 3, // Assuming +3 from beast's ability
    damageBonus: profBonus,
    multiattack: level >= 11, // Bestial Fury at L11
    shareSpells: level >= 15 // Share Spells at L15
  };
}

// ========================================================================
// SUBCLASS: GLOOM STALKER
// ========================================================================

/**
 * Check if Gloom Stalker subclass
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function isGloomStalker(character) {
  const subclass = getRangerSubclass(character)?.toLowerCase() || '';
  return subclass.includes('gloom') || subclass.includes('gloomstalker');
}

/**
 * Get Dread Ambusher bonus (Level 3+)
 * First turn: +10ft speed, extra attack with +2d8 damage
 * 
 * @param {Object} character - Character object
 * @returns {Object|null} - Dread Ambusher details
 */
export function getDreadAmbusherDetails(character) {
  if (!isGloomStalker(character)) return null;
  
  const level = getRangerLevel(character);
  if (level < 3) return null;
  
  const wisMod = getWisdomModifier(character);
  
  return {
    initiativeBonus: wisMod,
    speedBonus: 10,
    extraAttackDamage: '2d8',
    available: true
  };
}

/**
 * Check for Stalker's Flurry (Level 11+)
 * On miss, can make extra attack
 * 
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasStalkersFlurry(level) {
  return level >= 11;
}

/**
 * Check for Shadowy Dodge (Level 15+)
 * Reaction: Force disadvantage on attack
 * 
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasShadowyDodge(level) {
  return level >= 15;
}

// ========================================================================
// SUBCLASS: HUNTER
// ========================================================================

/**
 * Check if Hunter subclass
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function isHunter(character) {
  const subclass = getRangerSubclass(character)?.toLowerCase() || '';
  return subclass.includes('hunter') && !subclass.includes('gloom');
}

/**
 * Get Hunter's Prey choice (Level 3+)
 * Options: Colossus Slayer, Giant Killer, Horde Breaker
 * 
 * @param {Object} character - Character object
 * @returns {string|null} - Hunter's Prey choice
 */
export function getHuntersPreyChoice(character) {
  if (!isHunter(character)) return null;
  
  // Check for stored choice
  const hunterPrey = character.features?.find(f => 
    f.id?.includes('hunters-prey') || 
    f.name?.toLowerCase().includes("hunter's prey") ||
    f.id?.includes('colossus') ||
    f.id?.includes('giant-killer') ||
    f.id?.includes('horde-breaker')
  );
  
  if (hunterPrey?.id?.includes('colossus') || hunterPrey?.choice === 'colossus') return 'colossus-slayer';
  if (hunterPrey?.id?.includes('giant') || hunterPrey?.choice === 'giant') return 'giant-killer';
  if (hunterPrey?.id?.includes('horde') || hunterPrey?.choice === 'horde') return 'horde-breaker';
  
  return character.huntersPreyChoice || 'colossus-slayer'; // Default
}

/**
 * Get Defensive Tactics choice (Level 7+)
 * Options: Escape the Horde, Multiattack Defense, Steel Will
 * 
 * @param {Object} character - Character object
 * @returns {string|null}
 */
export function getDefensiveTacticsChoice(character) {
  if (!isHunter(character)) return null;
  
  const level = getRangerLevel(character);
  if (level < 7) return null;
  
  return character.defensiveTacticsChoice || 'multiattack-defense'; // Default
}

/**
 * Check for Hunter's Evasion (Level 15+)
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasHunterEvasion(level) {
  return level >= 15;
}

/**
 * Check if Hunter has Escape the Horde (Level 7+)
 */
export function hasEscapeTheHorde(character) {
  if (!isHunter(character)) return false;
  const level = getRangerLevel(character) || character?.level || 1;
  const tacticsChoice = getDefensiveTacticsChoice(character);
  return level >= 7 && tacticsChoice === 'escape-horde';
}

/**
 * Check if Hunter has Steel Will (Level 7+)
 */
export function hasSteelWill(character) {
  if (!isHunter(character)) return false;
  const level = getRangerLevel(character) || character?.level || 1;
  const tacticsChoice = getDefensiveTacticsChoice(character);
  return level >= 7 && tacticsChoice === 'steel-will';
}

/**
 * Check if Gloom Stalker has Iron Mind (Level 7+)
 */
export function hasIronMind(character) {
  if (!isGloomStalker(character)) return false;
  const level = getRangerLevel(character) || character?.level || 1;
  return level >= 7;
}

/**
 * Check if Hunter has Volley (Level 11+)
 */
export function hasVolley(character) {
  if (!isHunter(character)) return false;
  const level = getRangerLevel(character) || character?.level || 1;
  const multiattackChoice = character.hunterMultiattackChoice || character.multiattackChoice;
  return level >= 11 && multiattackChoice === 'volley';
}

/**
 * Check if Hunter has Whirlwind Attack (Level 11+)
 */
export function hasWhirlwindAttack(character) {
  if (!isHunter(character)) return false;
  const level = getRangerLevel(character) || character?.level || 1;
  const multiattackChoice = character.hunterMultiattackChoice || character.multiattackChoice;
  return level >= 11 && multiattackChoice === 'whirlwind';
}

/**
 * Check if Hunter has Stand Against the Tide (Level 15+)
 */
export function hasStandAgainstTide(character) {
  if (!isHunter(character)) return false;
  const level = getRangerLevel(character) || character?.level || 1;
  const superiorChoice = character.hunterSuperiorChoice || character.superiorDefenseChoice;
  return level >= 15 && superiorChoice === 'stand-against-tide';
}

/**
 * Check if Hunter has Uncanny Dodge (Level 15+)
 */
export function hasUncannyDodge(character) {
  if (!isHunter(character)) return false;
  const level = getRangerLevel(character) || character?.level || 1;
  const superiorChoice = character.hunterSuperiorChoice || character.superiorDefenseChoice;
  return level >= 15 && superiorChoice === 'uncanny-dodge';
}

/**
 * Check if Beast Master has Share Spells (Level 15+)
 */
export function hasShareSpells(character) {
  if (!isBeastMaster(character)) return false;
  const level = getRangerLevel(character) || character?.level || 1;
  return level >= 15;
}

/**
 * Get Hunter's Multiattack choice (L11)
 */
export function getMultiattackChoice(character) {
  if (!isHunter(character)) return null;
  const level = getRangerLevel(character) || character?.level || 1;
  if (level < 11) return null;
  return character.hunterMultiattackChoice || character.multiattackChoice || null;
}

/**
 * Get Hunter's Superior Defense choice (L15)
 */
export function getSuperiorDefenseChoice(character) {
  if (!isHunter(character)) return null;
  const level = getRangerLevel(character) || character?.level || 1;
  if (level < 15) return null;
  return character.hunterSuperiorChoice || character.superiorDefenseChoice || null;
}

// ========================================================================
// SUBCLASS: FEY WANDERER
// ========================================================================

/**
 * Check if Fey Wanderer subclass
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function isFeyWanderer(character) {
  const subclass = getRangerSubclass(character)?.toLowerCase() || '';
  return subclass.includes('fey') || subclass.includes('wanderer');
}

/**
 * Get Dreadful Strikes damage (Level 3+)
 * +1d4 Psychic per target per turn
 * 
 * @param {Object} character - Character object
 * @returns {Object|null}
 */
export function getDreadfulStrikesDetails(character) {
  if (!isFeyWanderer(character)) return null;
  
  const level = getRangerLevel(character);
  if (level < 3) return null;
  
  return {
    damageDice: '1d4',
    damageType: 'psychic',
    perTargetPerTurn: true
  };
}

/**
 * Check for Beguiling Twist (Level 11+)
 * Redirect charm/frighten failed saves
 * 
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasBeguilingTwist(level) {
  return level >= 11;
}

/**
 * Check for Misty Wanderer (Level 15+)
 * Free Misty Step 1/LR, can bring ally
 * 
 * @param {number} level - Ranger level
 * @returns {boolean}
 */
export function hasMistyWanderer(level) {
  return level >= 15;
}

// ========================================================================
// SPELLCASTING
// ========================================================================

/**
 * Get max prepared spells for Ranger
 * Prepared = half level (rounded up) + WIS modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Max prepared spells
 */
export function getMaxPreparedSpells(character) {
  if (!character) return 1;
  
  const level = getRangerLevel(character) || character.level || 1;
  const wisMod = getWisdomModifier(character);
  
  return Math.max(1, Math.ceil(level / 2) + wisMod);
}

/**
 * Get Ranger spell slots (half-caster)
 * @param {number} level - Ranger level
 * @returns {Object} - Spell slots by level
 */
export function getRangerSpellSlots(level) {
  // Half-caster progression
  const slots = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  
  if (level >= 2) slots[1] = 2;
  if (level >= 3) slots[1] = 3;
  if (level >= 5) { slots[1] = 4; slots[2] = 2; }
  if (level >= 7) slots[2] = 3;
  if (level >= 9) { slots[2] = 3; slots[3] = 2; }
  if (level >= 11) slots[3] = 3;
  if (level >= 13) slots[4] = 1;
  if (level >= 15) slots[4] = 2;
  if (level >= 17) { slots[4] = 3; slots[5] = 1; }
  if (level >= 19) slots[5] = 2;
  
  return slots;
}

// ========================================================================
// SUBCLASS SPELL LISTS
// ========================================================================

/**
 * Ranger subclass spell lists (always prepared)
 */
export const SUBCLASS_SPELLS = {
  'beast-master': {
    // Beast Master has no additional spells
  },
  'gloom-stalker': {
    3: ['disguise-self'],
    5: ['rope-trick'],
    9: ['fear'],
    13: ['greater-invisibility'],
    17: ['seeming']
  },
  'hunter': {
    // Hunter has no additional spells
  },
  'fey-wanderer': {
    3: ['charm-person'],
    5: ['misty-step'],
    9: ['dispel-magic'],
    13: ['dimension-door'],
    17: ['mislead']
  }
};

/**
 * Get subclass spells for a level
 * @param {string} subclassId - Subclass ID
 * @param {number} level - Ranger level
 * @returns {Array} - Array of spell IDs
 */
export function getSubclassSpells(subclassId, level) {
  const normalizedId = subclassId?.toLowerCase()
    .replace('ranger:', '')
    .replace(/ /g, '-')
    .trim();
  
  const subSpells = SUBCLASS_SPELLS[normalizedId];
  if (!subSpells) return [];
  
  const spells = [];
  Object.entries(subSpells).forEach(([spellLevel, spellList]) => {
    if (level >= parseInt(spellLevel)) {
      spells.push(...spellList);
    }
  });
  
  return spells;
}

// ========================================================================
// SUBCLASS DEFINITIONS
// ========================================================================

/**
 * Ranger subclass definitions
 */
export const RANGER_SUBCLASSES = {
  'beast-master': {
    id: 'beast-master',
    name: 'Beast Master',
    features: {
      3: [{
        id: 'rangers-companion',
        name: "Ranger's Companion",
        description: 'Summon a beast companion that acts on your turn.',
        actionType: 'action'
      }],
      7: [{
        id: 'exceptional-training',
        name: 'Exceptional Training',
        description: 'Companion gains bonus skills and proficiencies.',
        actionType: 'passive'
      }],
      11: [{
        id: 'bestial-fury',
        name: 'Bestial Fury',
        description: 'Companion gains multiattack.',
        actionType: 'passive'
      }],
      15: [{
        id: 'share-spells',
        name: 'Share Spells',
        description: 'Self-targeting spells can affect companion.',
        actionType: 'passive'
      }]
    }
  },
  'gloom-stalker': {
    id: 'gloom-stalker',
    name: 'Gloom Stalker',
    features: {
      3: [{
        id: 'dread-ambusher',
        name: 'Dread Ambusher',
        description: '+WIS to initiative, +10ft speed first turn, extra attack with +2d8 damage.',
        actionType: 'passive'
      }, {
        id: 'umbral-sight',
        name: 'Umbral Sight',
        description: 'Invisible to creatures relying on darkvision.',
        actionType: 'passive'
      }],
      7: [{
        id: 'iron-mind',
        name: 'Iron Mind',
        description: 'Proficiency in Wisdom saving throws.',
        actionType: 'passive'
      }],
      11: [{
        id: 'stalkers-flurry',
        name: "Stalker's Flurry",
        description: 'On miss, make an extra attack.',
        actionType: 'passive'
      }],
      15: [{
        id: 'shadowy-dodge',
        name: 'Shadowy Dodge',
        description: 'Reaction: Force disadvantage on an attack against you.',
        actionType: 'reaction'
      }]
    }
  },
  'hunter': {
    id: 'hunter',
    name: 'Hunter',
    features: {
      3: [{
        id: 'hunters-prey',
        name: "Hunter's Prey",
        description: 'Choose: Colossus Slayer (+1d8 vs wounded), Giant Killer (reaction attack), Horde Breaker (extra attack).',
        actionType: 'choice',
        choices: ['colossus-slayer', 'giant-killer', 'horde-breaker']
      }],
      7: [{
        id: 'defensive-tactics',
        name: 'Defensive Tactics',
        description: 'Choose: Escape the Horde (disengage bonus), Multiattack Defense (+4 AC), Steel Will (advantage vs frightened).',
        actionType: 'choice',
        choices: ['escape-horde', 'multiattack-defense', 'steel-will']
      }],
      11: [{
        id: 'superior-hunters-prey',
        name: "Superior Hunter's Prey",
        description: 'Choose: Volley (attack all in 10ft) or Whirlwind Attack (attack all in reach).',
        actionType: 'choice',
        choices: ['volley', 'whirlwind-attack']
      }],
      15: [{
        id: 'superior-hunters-defense',
        name: "Superior Hunter's Defense",
        description: 'Choose: Evasion, Stand Against the Tide, or Uncanny Dodge.',
        actionType: 'choice',
        choices: ['evasion', 'stand-against-tide', 'uncanny-dodge']
      }]
    }
  },
  'fey-wanderer': {
    id: 'fey-wanderer',
    name: 'Fey Wanderer',
    features: {
      3: [{
        id: 'dreadful-strikes',
        name: 'Dreadful Strikes',
        description: '+1d4 Psychic damage per target per turn.',
        actionType: 'passive'
      }, {
        id: 'otherworldly-glamour',
        name: 'Otherworldly Glamour',
        description: '+WIS to Charisma checks.',
        actionType: 'passive'
      }],
      7: [{
        id: 'beguiling-twist',
        name: 'Beguiling Twist',
        description: 'Advantage on saves vs charm/frighten. Reaction to redirect failed saves.',
        actionType: 'reaction'
      }],
      11: [{
        id: 'fey-reinforcements',
        name: 'Fey Reinforcements',
        description: 'Cast Summon Fey once per long rest without a spell slot.',
        actionType: 'action'
      }],
      15: [{
        id: 'misty-wanderer',
        name: 'Misty Wanderer',
        description: 'Free Misty Step 1/long rest, can bring an ally within 5ft.',
        actionType: 'bonus'
      }]
    }
  }
};

/**
 * Get subclass features for a given subclass and level
 * @param {string} subclassId - Subclass ID
 * @param {number} level - Character level
 * @param {Object} character - Character object for calculations
 * @returns {Array} - Array of feature objects
 */
export function getRangerSubclassFeatures(subclassId, level, character = null) {
  // Normalize subclass ID
  const normalizedId = subclassId?.toLowerCase()
    .replace('ranger:', '')
    .replace(/ /g, '-')
    .trim();
  
  const subclass = RANGER_SUBCLASSES[normalizedId];
  if (!subclass) return [];
  
  const features = [];
  Object.entries(subclass.features).forEach(([featureLevel, featureList]) => {
    if (level >= parseInt(featureLevel)) {
      features.push(...featureList);
    }
  });
  
  return features;
}

// ========================================================================
// FEATURE GENERATION
// ========================================================================

/**
 * Get all Ranger features for a given level
 * @param {number} level - Ranger level
 * @param {string} subclass - Subclass ID (optional)
 * @param {Object} character - Character object for calculations
 * @returns {Array} - Array of feature objects
 */
export function getRangerFeaturesForLevel(level, subclass = null, character = null) {
  const features = [];
  const wisMod = character ? getWisdomModifier(character) : 2;
  const saveDC = character ? getRangerSaveDC(character) : 13;
  
  // Level 1: Favored Enemy (Hunter's Mark)
  if (level >= 1) {
    const uses = getHuntersMarkUses(level);
    const damageDie = getHuntersMarkDamageDie(level);
    
    features.push({
      id: 'favored-enemy',
      name: 'Favored Enemy',
      description: `Hunter's Mark is always prepared. Cast ${uses === -1 ? 'unlimited times' : `${uses} times`} without a spell slot per long rest.`,
      level: 1,
      actionType: 'passive',
      uses: uses === -1 ? null : { max: uses, current: uses, resetOn: 'long rest' },
      damageDie
    });
    
    features.push({
      id: 'spellcasting-ranger',
      name: 'Spellcasting',
      description: 'Cast Ranger spells using Wisdom. Prepare spells from the Ranger spell list.',
      level: 1,
      actionType: 'passive'
    });
    
    features.push({
      id: 'weapon-mastery-ranger',
      name: 'Weapon Mastery',
      description: 'You can use mastery properties of 2 proficient weapons. Change on long rest.',
      level: 1,
      actionType: 'passive'
    });
  }
  
  // Level 2: Deft Explorer, Fighting Style
  if (level >= 2) {
    features.push({
      id: 'deft-explorer',
      name: 'Deft Explorer',
      description: 'Expertise in 1 skill, know 2 additional languages.',
      level: 2,
      actionType: 'passive'
    });
    
    features.push({
      id: 'fighting-style-ranger',
      name: 'Fighting Style',
      description: 'Choose a Fighting Style feat or Druidic Warrior (+2 Druid cantrips).',
      level: 2,
      actionType: 'passive',
      requiresChoice: true
    });
  }
  
  // Level 5: Extra Attack
  if (level >= 5) {
    features.push({
      id: 'extra-attack-ranger',
      name: 'Extra Attack',
      description: 'Attack twice when you take the Attack action.',
      level: 5,
      actionType: 'passive'
    });
  }
  
  // Level 6: Roving
  if (level >= 6) {
    features.push({
      id: 'roving',
      name: 'Roving',
      description: '+10ft speed (no heavy armor). Climb/swim speed equals walking speed.',
      level: 6,
      actionType: 'passive',
      speedBonus: 10
    });
  }
  
  // Level 9: Deft Explorer improvement
  if (level >= 9) {
    features.push({
      id: 'deft-explorer-9',
      name: 'Deft Explorer (Improved)',
      description: 'Expertise in 2 additional skills.',
      level: 9,
      actionType: 'passive'
    });
  }
  
  // Level 10: Tireless
  if (level >= 10) {
    const tirelessUses = getTirelessUses(character);
    
    features.push({
      id: 'tireless',
      name: 'Tireless',
      description: `Magic action: Gain 1d8 + ${wisMod} temp HP. ${tirelessUses} uses per long rest. Reduce exhaustion by 1 on short rest.`,
      level: 10,
      actionType: 'magic',
      uses: { max: tirelessUses, current: tirelessUses, resetOn: 'long rest' }
    });
  }
  
  // Level 13: Relentless Hunter
  if (level >= 13) {
    features.push({
      id: 'relentless-hunter',
      name: 'Relentless Hunter',
      description: 'Damage cannot break your concentration on Hunter\'s Mark. Unlimited free casts.',
      level: 13,
      actionType: 'passive'
    });
  }
  
  // Level 14: Nature's Veil
  if (level >= 14) {
    const veilUses = getNaturesVeilUses(character);
    
    features.push({
      id: 'natures-veil',
      name: "Nature's Veil",
      description: `Bonus action: Become invisible until end of your next turn. ${veilUses} uses per long rest.`,
      level: 14,
      actionType: 'bonus',
      uses: { max: veilUses, current: veilUses, resetOn: 'long rest' }
    });
  }
  
  // Level 17: Precise Hunter
  if (level >= 17) {
    features.push({
      id: 'precise-hunter',
      name: 'Precise Hunter',
      description: 'Advantage on attack rolls against creatures marked by your Hunter\'s Mark.',
      level: 17,
      actionType: 'passive'
    });
  }
  
  // Level 18: Feral Senses
  if (level >= 18) {
    features.push({
      id: 'feral-senses',
      name: 'Feral Senses',
      description: 'Blindsight 30ft.',
      level: 18,
      actionType: 'passive'
    });
  }
  
  // Level 20: Foe Slayer
  if (level >= 20) {
    features.push({
      id: 'foe-slayer',
      name: 'Foe Slayer',
      description: 'Hunter\'s Mark deals 1d10 instead of 1d6.',
      level: 20,
      actionType: 'passive'
    });
  }
  
  // Add subclass features
  if (subclass && level >= 3) {
    features.push(...getRangerSubclassFeatures(subclass, level, character));
  }
  
  return features;
}

export default {
  // Hunter's Mark / Favored Enemy
  getHuntersMarkUses,
  hasUnlimitedHuntersMark,
  getHuntersMarkDamageDie,
  hasRelentlessHunter,
  hasPreciseHunter,
  hasFoeSlayer,
  // Roving
  hasRoving,
  getRovingSpeedBonus,
  // Tireless
  hasTireless,
  getTirelessUses,
  // Nature's Veil
  hasNaturesVeil,
  getNaturesVeilUses,
  // Feral Senses
  hasFeralSenses,
  // Ability Scores & DC
  getRangerSaveDC,
  getWisdomModifier,
  getRangerLevel,
  getRangerSubclass,
  // Beast Master
  isBeastMaster,
  getBeastCompanionStats,
  hasShareSpells,
  // Gloom Stalker
  isGloomStalker,
  getDreadAmbusherDetails,
  hasStalkersFlurry,
  hasShadowyDodge,
  hasIronMind,
  // Hunter
  isHunter,
  getHuntersPreyChoice,
  getDefensiveTacticsChoice,
  hasHunterEvasion,
  hasEscapeTheHorde,
  hasSteelWill,
  hasVolley,
  hasWhirlwindAttack,
  hasStandAgainstTide,
  hasUncannyDodge,
  getMultiattackChoice,
  getSuperiorDefenseChoice,
  // Fey Wanderer
  isFeyWanderer,
  getDreadfulStrikesDetails,
  hasBeguilingTwist,
  hasMistyWanderer,
  // Spellcasting
  getMaxPreparedSpells,
  getRangerSpellSlots,
  // Subclass Spells
  SUBCLASS_SPELLS,
  getSubclassSpells,
  // Subclasses
  RANGER_SUBCLASSES,
  getRangerSubclassFeatures,
  // Feature generation
  getRangerFeaturesForLevel
};
