/**
 * Barbarian Utilities - XPHB 2024 Rules
 * Handles Rage, Rage Damage, Reckless Attack, Brutal Strike, Relentless Rage, and subclass features
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// ========================================================================
// RAGE
// ========================================================================

/**
 * Get max Rage uses by level (XPHB 2024)
 * Level 1-2: 2 uses
 * Level 3-5: 3 uses
 * Level 6-11: 4 uses
 * Level 12-16: 5 uses
 * Level 17+: 6 uses
 * Reset: 1 per short rest, all on long rest
 * 
 * @param {number} level - Barbarian level
 * @returns {number} - Max Rage uses
 */
export function getMaxRageUses(level) {
  if (level < 1) return 0;
  if (level >= 17) return 6;
  if (level >= 12) return 5;
  if (level >= 6) return 4;
  if (level >= 3) return 3;
  return 2;
}

/**
 * Get Rage damage bonus by level (XPHB 2024)
 * Level 1-8: +2
 * Level 9-15: +3
 * Level 16+: +4
 * 
 * @param {number} level - Barbarian level
 * @returns {number} - Rage damage bonus
 */
export function getRageDamageBonus(level) {
  if (level >= 16) return 4;
  if (level >= 9) return 3;
  return 2;
}

/**
 * Check if character is wearing heavy armor
 * Rage cannot be used while wearing heavy armor
 * 
 * @param {Object} character - Character object
 * @returns {boolean} - True if wearing heavy armor
 */
export function isWearingHeavyArmor(character) {
  if (!character?.equipment?.armor) return false;
  
  const armor = character.equipment.armor;
  const heavyArmorTypes = ['heavy', 'plate', 'splint', 'chain mail', 'ring mail'];
  
  return heavyArmorTypes.some(type => 
    armor.type?.toLowerCase().includes(type) || 
    armor.name?.toLowerCase().includes(type)
  );
}

/**
 * Check if Rage can be activated
 * Cannot be raging, cannot be wearing heavy armor
 * 
 * @param {Object} character - Character object
 * @returns {Object} - { canRage: boolean, reason: string|null }
 */
export function canActivateRage(character) {
  if (!character) return { canRage: false, reason: 'No character' };
  
  // Check for existing rage
  if (character.conditions?.includes('raging')) {
    return { canRage: false, reason: 'Already raging' };
  }
  
  // Check for heavy armor
  if (isWearingHeavyArmor(character)) {
    return { canRage: false, reason: 'Cannot rage in heavy armor' };
  }
  
  // Check for rage uses
  const rageFeature = character.features?.find(f => 
    f.id === 'rage' || f.name?.toLowerCase() === 'rage'
  );
  
  if (rageFeature?.uses && rageFeature.uses.current <= 0) {
    return { canRage: false, reason: 'No rage uses remaining' };
  }
  
  return { canRage: true, reason: null };
}

/**
 * Get Rage benefits for a character
 * @param {Object} character - Character object
 * @returns {Object} - Rage benefits
 */
export function getRageBenefits(character) {
  if (!character) return null;
  
  const level = character.level || 1;
  const damageBonus = getRageDamageBonus(level);
  
  return {
    damageBonus,
    resistances: ['bludgeoning', 'piercing', 'slashing'],
    advantageOnStrChecks: true,
    advantageOnStrSaves: true,
    cannotCastSpells: true,
    cannotConcentrate: true,
    duration: 10, // rounds (1 minute)
    maxDuration: 100 // 10 minutes max
  };
}

// ========================================================================
// RECKLESS ATTACK
// ========================================================================

/**
 * Check if Reckless Attack is available
 * Must be first attack of turn, using STR-based melee attack
 * 
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseRecklessAttack(character, turnState) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  // Check if character is Barbarian level 2+
  const level = character.level || 1;
  if (level < 2) return { canUse: false, reason: 'Requires Barbarian level 2' };
  
  // Check if it's the first attack of the turn
  if (turnState?.attacksMadeThisTurn > 0) {
    return { canUse: false, reason: 'Must be first attack of turn' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// BRUTAL STRIKE (Level 9+)
// ========================================================================

/**
 * Brutal Strike effect options
 */
export const BRUTAL_STRIKE_EFFECTS = {
  'forceful-blow': {
    id: 'forceful-blow',
    name: 'Forceful Blow',
    description: 'Push target 15ft away. You can move up to half your speed toward the target without provoking opportunity attacks.',
    level: 9,
    pushDistance: 15,
    followUp: true
  },
  'hamstring-blow': {
    id: 'hamstring-blow',
    name: 'Hamstring Blow',
    description: 'Target\'s speed is reduced by 15ft until the start of your next turn.',
    level: 9,
    speedReduction: 15,
    duration: 1
  },
  'staggering-blow': {
    id: 'staggering-blow',
    name: 'Staggering Blow',
    description: 'Target has disadvantage on saving throws until the start of your next turn and cannot take reactions.',
    level: 13,
    disadvantageOnSaves: true,
    noReactions: true,
    duration: 1
  },
  'sundering-blow': {
    id: 'sundering-blow',
    name: 'Sundering Blow',
    description: 'Your next attack against the target gains a +5 bonus to hit.',
    level: 13,
    nextAttackBonus: 5
  }
};

/**
 * Get available Brutal Strike effects based on level
 * @param {number} level - Barbarian level
 * @returns {Array} - Available effects
 */
export function getAvailableBrutalStrikeEffects(level) {
  if (level < 9) return [];
  
  const effects = [];
  Object.values(BRUTAL_STRIKE_EFFECTS).forEach(effect => {
    if (level >= effect.level) {
      effects.push(effect);
    }
  });
  
  return effects;
}

/**
 * Get Brutal Strike damage dice
 * Level 9-16: 1d10
 * Level 17+: 2d10
 * 
 * @param {number} level - Barbarian level
 * @returns {string} - Damage dice
 */
export function getBrutalStrikeDamage(level) {
  if (level >= 17) return '2d10';
  if (level >= 9) return '1d10';
  return '0';
}

/**
 * Get number of Brutal Strike effects that can be chosen
 * Level 9-16: 1 effect
 * Level 17+: 2 effects
 * 
 * @param {number} level - Barbarian level
 * @returns {number} - Number of effects
 */
export function getBrutalStrikeEffectCount(level) {
  if (level >= 17) return 2;
  if (level >= 9) return 1;
  return 0;
}

/**
 * Check if Brutal Strike can be used
 * Requires Reckless Attack (but forgo advantage on one attack)
 * 
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseBrutalStrike(character, turnState) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = character.level || 1;
  if (level < 9) return { canUse: false, reason: 'Requires Barbarian level 9' };
  
  // Must be using Reckless Attack this turn
  if (!turnState?.recklessAttackActive) {
    return { canUse: false, reason: 'Requires Reckless Attack to be active' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// RELENTLESS RAGE (Level 11+)
// ========================================================================

/**
 * Calculate Relentless Rage DC
 * Starts at DC 10, increases by 5 each use
 * Resets on short/long rest
 * 
 * @param {number} usesThisCombat - Number of times used this combat/rest
 * @returns {number} - Save DC
 */
export function getRelentlessRageDC(usesThisCombat = 0) {
  return 10 + (usesThisCombat * 5);
}

/**
 * Calculate HP restored on successful Relentless Rage
 * HP restored = Barbarian level × 2
 * 
 * @param {number} level - Barbarian level
 * @returns {number} - HP restored
 */
export function getRelentlessRageHP(level) {
  return level * 2;
}

/**
 * Check if Relentless Rage can be triggered
 * Requires being raging and dropping to 0 HP
 * 
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseRelentlessRage(character) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = character.level || 1;
  if (level < 11) return { canUse: false, reason: 'Requires Barbarian level 11' };
  
  // Must be raging
  if (!character.conditions?.includes('raging')) {
    return { canUse: false, reason: 'Must be raging' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// UNARMORED DEFENSE
// ========================================================================

/**
 * Calculate Barbarian's Unarmored Defense AC
 * AC = 10 + DEX mod + CON mod (no armor, shield OK)
 * 
 * @param {Object} character - Character object
 * @returns {number|null} - AC or null if wearing armor
 */
export function getBarbarianUnarmoredDefenseAC(character) {
  if (!character) return null;
  
  // Check if wearing armor (shield is OK)
  if (character.equipment?.armor && 
      character.equipment.armor.type !== 'clothing' &&
      character.equipment.armor.type !== 'none') {
    return null;
  }
  
  const dexScore = getTotalAbilityScore(character.abilityScores?.dexterity) || 10;
  const conScore = getTotalAbilityScore(character.abilityScores?.constitution) || 10;
  const dexMod = calculateAbilityModifier(dexScore);
  const conMod = calculateAbilityModifier(conScore);
  
  let ac = 10 + dexMod + conMod;
  
  // Add shield bonus if equipped
  if (character.equipment?.shield) {
    ac += character.equipment.shield.acBonus || 2;
  }
  
  return ac;
}

// ========================================================================
// FAST MOVEMENT (Level 5+)
// ========================================================================

/**
 * Get Fast Movement bonus
 * +10ft speed when not wearing heavy armor
 * 
 * @param {Object} character - Character object
 * @returns {number} - Speed bonus
 */
export function getFastMovementBonus(character) {
  if (!character) return 0;
  
  const level = character.level || 1;
  if (level < 5) return 0;
  
  if (isWearingHeavyArmor(character)) return 0;
  
  return 10;
}

// ========================================================================
// FERAL INSTINCT (Level 7+)
// ========================================================================

/**
 * Check if character has Feral Instinct (advantage on initiative)
 * @param {number} level - Barbarian level
 * @returns {boolean}
 */
export function hasFeralInstinct(level) {
  return level >= 7;
}

// ========================================================================
// INSTINCTIVE POUNCE (Level 7+)
// ========================================================================

/**
 * Get Instinctive Pounce movement (when entering rage)
 * Move up to half speed as part of the Rage bonus action
 * 
 * @param {Object} character - Character object
 * @returns {number} - Movement distance
 */
export function getInstinctivePounceMovement(character) {
  if (!character) return 0;
  
  const level = character.level || 1;
  if (level < 7) return 0;
  
  const baseSpeed = typeof character.speed === 'object' 
    ? (character.speed.walk || 30) 
    : (character.speed || 30);
  
  return Math.floor(baseSpeed / 2);
}

// ========================================================================
// PERSISTENT RAGE (Level 15+)
// ========================================================================

/**
 * Check if character has Persistent Rage
 * Rage lasts full 10 minutes, only ends if unconscious or entering heavy armor
 * On initiative with no Rage uses, regain 1 use (1/LR)
 * 
 * @param {number} level - Barbarian level
 * @returns {boolean}
 */
export function hasPersistentRage(level) {
  return level >= 15;
}

// ========================================================================
// INDOMITABLE MIGHT (Level 18+)
// ========================================================================

/**
 * Check if character has Indomitable Might
 * STR check/save result cannot be lower than STR score
 * 
 * @param {number} level - Barbarian level
 * @returns {boolean}
 */
export function hasIndomitableMight(level) {
  return level >= 18;
}

/**
 * Apply Indomitable Might to a STR check/save
 * @param {number} roll - The actual roll result
 * @param {Object} character - Character object
 * @returns {number} - Adjusted result
 */
export function applyIndomitableMight(roll, character) {
  if (!character) return roll;
  
  const level = character.level || 1;
  if (level < 18) return roll;
  
  const strScore = getTotalAbilityScore(character.abilityScores?.strength) || 10;
  return Math.max(roll, strScore);
}

// ========================================================================
// PRIMAL CHAMPION (Level 20)
// ========================================================================

/**
 * Get Primal Champion bonuses
 * STR and CON +4, max increases to 25
 * 
 * @param {number} level - Barbarian level
 * @returns {Object|null} - Bonuses or null if not applicable
 */
export function getPrimalChampionBonuses(level) {
  if (level < 20) return null;
  
  return {
    strengthBonus: 4,
    constitutionBonus: 4,
    newMax: 25
  };
}

// ========================================================================
// SUBCLASS DEFINITIONS
// ========================================================================

export const BARBARIAN_SUBCLASSES = {
  'path-of-the-berserker': {
    id: 'path-of-the-berserker',
    name: 'Path of the Berserker',
    features: {
      3: [{
        id: 'frenzy',
        name: 'Frenzy',
        description: 'While raging, you can make one extra attack as a bonus action on each of your turns.',
        actionType: 'bonus',
        requiresRage: true
      }],
      6: [{
        id: 'mindless-rage',
        name: 'Mindless Rage',
        description: 'While raging, you can\'t be charmed or frightened. If you are charmed or frightened when you enter rage, the effect is suspended.',
        actionType: 'passive'
      }],
      10: [{
        id: 'retaliation',
        name: 'Retaliation',
        description: 'When a creature within 5ft hits you with a melee attack, you can use your reaction to make a melee weapon attack against that creature.',
        actionType: 'reaction'
      }],
      14: [{
        id: 'intimidating-presence',
        name: 'Intimidating Presence',
        description: 'As a bonus action, one creature within 30ft must make a WIS save or be frightened for 1 minute. Can repeat save each turn.',
        actionType: 'bonus',
        saveDC: 'barbarian',
        saveAbility: 'wisdom'
      }]
    }
  },
  'path-of-the-wild-heart': {
    id: 'path-of-the-wild-heart',
    name: 'Path of the Wild Heart',
    features: {
      3: [{
        id: 'animal-speaker',
        name: 'Animal Speaker',
        description: 'You can cast Beast Sense and Speak with Animals at will.',
        actionType: 'action'
      }, {
        id: 'rage-of-the-wilds',
        name: 'Rage of the Wilds',
        description: 'Choose an animal aspect when you rage: Bear (resistance to all damage except Psychic), Eagle (Dash as bonus), Wolf (allies have advantage on melee vs enemies within 5ft of you).',
        actionType: 'free',
        requiresRage: true,
        choices: ['bear', 'eagle', 'wolf']
      }],
      6: [{
        id: 'aspect-of-the-wilds',
        name: 'Aspect of the Wilds',
        description: 'Choose: Owl (darkvision 60ft, advantage on Perception), Panther (climbing speed = walking speed), Salmon (swimming speed = walking speed).',
        actionType: 'passive',
        choices: ['owl', 'panther', 'salmon']
      }],
      10: [{
        id: 'nature-speaker',
        name: 'Nature Speaker',
        description: 'You can cast Commune with Nature as a ritual.',
        actionType: 'action',
        ritual: true
      }],
      14: [{
        id: 'power-of-the-wilds',
        name: 'Power of the Wilds',
        description: 'While raging, one ally within 30ft gains your current animal aspect benefit.',
        actionType: 'free',
        requiresRage: true
      }]
    }
  },
  'path-of-the-world-tree': {
    id: 'path-of-the-world-tree',
    name: 'Path of the World Tree',
    features: {
      3: [{
        id: 'vitality-of-the-tree',
        name: 'Vitality of the Tree',
        description: 'When you rage, you gain temp HP = Barbarian level. When your rage ends, one creature within 10ft gains temp HP = Barbarian level.',
        actionType: 'free',
        requiresRage: true
      }],
      6: [{
        id: 'branches-of-the-tree',
        name: 'Branches of the Tree',
        description: 'While raging, as a bonus action teleport up to 60ft to an unoccupied space you can see within 5ft of an ally or enemy.',
        actionType: 'bonus',
        requiresRage: true,
        teleportRange: 60
      }],
      10: [{
        id: 'battering-roots',
        name: 'Battering Roots',
        description: 'While raging, when you hit with a weapon attack, the target must succeed on a STR save or be pushed 10ft and knocked prone.',
        actionType: 'free',
        requiresRage: true,
        saveDC: 'barbarian',
        saveAbility: 'strength'
      }],
      14: [{
        id: 'travel-along-the-tree',
        name: 'Travel Along the Tree',
        description: 'Once per long rest, cast Transport via Plants without components.',
        actionType: 'action',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }]
    }
  },
  'path-of-the-zealot': {
    id: 'path-of-the-zealot',
    name: 'Path of the Zealot',
    features: {
      3: [{
        id: 'divine-fury',
        name: 'Divine Fury',
        description: 'While raging, the first creature you hit on each turn takes extra 1d6 + half Barbarian level Necrotic or Radiant damage (your choice).',
        actionType: 'free',
        requiresRage: true,
        damageType: ['necrotic', 'radiant']
      }, {
        id: 'warrior-of-the-gods',
        name: 'Warrior of the Gods',
        description: 'Spells to restore you to life don\'t need material components.',
        actionType: 'passive'
      }],
      6: [{
        id: 'fanatical-focus',
        name: 'Fanatical Focus',
        description: 'While raging, if you fail a saving throw, you can reroll it. You must use the new roll. 1/rage.',
        actionType: 'free',
        requiresRage: true,
        uses: { max: 1, current: 1, resetOn: 'rage' }
      }],
      10: [{
        id: 'zealous-presence',
        name: 'Zealous Presence',
        description: 'As a bonus action, allies within 60ft have advantage on attack rolls and saves until your next turn. 1/long rest.',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }],
      14: [{
        id: 'rage-of-the-gods',
        name: 'Rage of the Gods',
        description: 'While raging, once per turn when you deal damage, deal extra 1d6 Radiant/Necrotic to each creature within 10ft of the target.',
        actionType: 'free',
        requiresRage: true,
        areaOfEffect: 10
      }]
    }
  }
};

/**
 * Get subclass features for a given subclass and level
 * @param {string} subclassId - Subclass ID
 * @param {number} level - Character level
 * @returns {Array} - Array of feature objects
 */
export function getBarbarianSubclassFeatures(subclassId, level) {
  const subclass = BARBARIAN_SUBCLASSES[subclassId];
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
 * Get all Barbarian features for a given level
 * @param {number} level - Barbarian level
 * @param {string} subclass - Subclass ID (optional)
 * @returns {Array} - Array of feature objects
 */
export function getBarbarianFeaturesForLevel(level, subclass = null) {
  const features = [];
  
  // Level 1
  if (level >= 1) {
    features.push({
      id: 'rage',
      name: 'Rage',
      description: `Bonus action to enter rage. ${getMaxRageUses(level)} uses, regain 1 on short rest, all on long rest. While raging: +${getRageDamageBonus(level)} damage to STR melee attacks, resistance to BPS damage, advantage on STR checks/saves.`,
      level: 1,
      uses: { max: getMaxRageUses(level), current: getMaxRageUses(level), resetOn: 'short rest' },
      actionType: 'bonus'
    });
    features.push({
      id: 'unarmored-defense-barbarian',
      name: 'Unarmored Defense',
      description: 'AC = 10 + DEX mod + CON mod (no armor, shield OK)',
      level: 1,
      actionType: 'passive'
    });
    features.push({
      id: 'weapon-mastery',
      name: 'Weapon Mastery',
      description: 'You can use mastery properties of 2 Simple or Martial melee weapons.',
      level: 1,
      actionType: 'passive'
    });
  }
  
  // Level 2
  if (level >= 2) {
    features.push({
      id: 'danger-sense',
      name: 'Danger Sense',
      description: 'Advantage on DEX saves against effects you can see (not blinded, deafened, or incapacitated).',
      level: 2,
      actionType: 'passive'
    });
    features.push({
      id: 'reckless-attack',
      name: 'Reckless Attack',
      description: 'On first attack of your turn, you can attack recklessly. You have advantage on STR melee attacks this turn, but enemies have advantage on attacks against you until your next turn.',
      level: 2,
      actionType: 'free'
    });
  }
  
  // Level 3
  if (level >= 3) {
    features.push({
      id: 'primal-knowledge',
      name: 'Primal Knowledge',
      description: 'Gain proficiency in one skill. While raging, you can use STR instead of the normal ability for Acrobatics, Intimidation, Perception, Stealth, or Survival checks.',
      level: 3,
      actionType: 'passive'
    });
  }
  
  // Level 5
  if (level >= 5) {
    features.push({
      id: 'extra-attack',
      name: 'Extra Attack',
      description: 'Attack twice when you take the Attack action.',
      level: 5,
      actionType: 'passive'
    });
    features.push({
      id: 'fast-movement',
      name: 'Fast Movement',
      description: '+10ft speed when not wearing heavy armor.',
      level: 5,
      actionType: 'passive'
    });
  }
  
  // Level 7
  if (level >= 7) {
    features.push({
      id: 'feral-instinct',
      name: 'Feral Instinct',
      description: 'Advantage on Initiative rolls.',
      level: 7,
      actionType: 'passive'
    });
    features.push({
      id: 'instinctive-pounce',
      name: 'Instinctive Pounce',
      description: 'When you rage, you can move up to half your speed as part of the bonus action.',
      level: 7,
      actionType: 'free'
    });
  }
  
  // Level 9
  if (level >= 9) {
    features.push({
      id: 'brutal-strike',
      name: 'Brutal Strike',
      description: `When using Reckless Attack, you can forgo advantage on one attack to deal extra ${getBrutalStrikeDamage(level)} damage and apply ${getBrutalStrikeEffectCount(level)} effect(s).`,
      level: 9,
      actionType: 'free'
    });
  }
  
  // Level 11
  if (level >= 11) {
    features.push({
      id: 'relentless-rage',
      name: 'Relentless Rage',
      description: `When you drop to 0 HP while raging, make a CON save (DC 10, +5 per use) to drop to ${getRelentlessRageHP(level)} HP instead. DC resets on short/long rest.`,
      level: 11,
      actionType: 'free'
    });
  }
  
  // Level 15
  if (level >= 15) {
    features.push({
      id: 'persistent-rage',
      name: 'Persistent Rage',
      description: 'Rage lasts full 10 minutes (only ends early if unconscious or don heavy armor). When you roll initiative with 0 rage uses, regain 1 use (1/long rest).',
      level: 15,
      actionType: 'passive'
    });
  }
  
  // Level 18
  if (level >= 18) {
    features.push({
      id: 'indomitable-might',
      name: 'Indomitable Might',
      description: 'If your total for a STR check or save is less than your STR score, you can use your STR score instead.',
      level: 18,
      actionType: 'passive'
    });
  }
  
  // Level 20
  if (level >= 20) {
    features.push({
      id: 'primal-champion',
      name: 'Primal Champion',
      description: 'Your STR and CON scores increase by 4, to a maximum of 25.',
      level: 20,
      actionType: 'passive'
    });
  }
  
  // Add subclass features
  if (subclass) {
    features.push(...getBarbarianSubclassFeatures(subclass, level));
  }
  
  return features;
}

/**
 * Calculate Barbarian ability save DC (for subclass features)
 * DC = 8 + Proficiency + STR or CON (whichever is higher)
 * 
 * @param {Object} character - Character object
 * @returns {number} - Save DC
 */
export function getBarbarianSaveDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const strScore = getTotalAbilityScore(character.abilityScores?.strength) || 10;
  const conScore = getTotalAbilityScore(character.abilityScores?.constitution) || 10;
  const strMod = calculateAbilityModifier(strScore);
  const conMod = calculateAbilityModifier(conScore);
  
  // Use CON for most Barbarian saves (like Intimidating Presence)
  return 8 + profBonus + Math.max(strMod, conMod);
}

/**
 * Get Divine Fury damage for Zealot Barbarian
 * @param {number} level - Barbarian level
 * @returns {Object} - { dice, bonus, formula }
 */
export function getDivineFuryDamage(level) {
  const bonus = Math.floor(level / 2);
  return {
    dice: '1d6',
    bonus,
    formula: `1d6 + ${bonus}`
  };
}

export default {
  // Rage
  getMaxRageUses,
  getRageDamageBonus,
  isWearingHeavyArmor,
  canActivateRage,
  getRageBenefits,
  // Reckless Attack
  canUseRecklessAttack,
  // Brutal Strike
  BRUTAL_STRIKE_EFFECTS,
  getAvailableBrutalStrikeEffects,
  getBrutalStrikeDamage,
  getBrutalStrikeEffectCount,
  canUseBrutalStrike,
  // Relentless Rage
  getRelentlessRageDC,
  getRelentlessRageHP,
  canUseRelentlessRage,
  // Unarmored Defense
  getBarbarianUnarmoredDefenseAC,
  // Fast Movement
  getFastMovementBonus,
  // Feral Instinct
  hasFeralInstinct,
  // Instinctive Pounce
  getInstinctivePounceMovement,
  // Persistent Rage
  hasPersistentRage,
  // Indomitable Might
  hasIndomitableMight,
  applyIndomitableMight,
  // Primal Champion
  getPrimalChampionBonuses,
  // Subclasses
  BARBARIAN_SUBCLASSES,
  getBarbarianSubclassFeatures,
  // Feature generation
  getBarbarianFeaturesForLevel,
  getBarbarianSaveDC,
  getDivineFuryDamage
};
