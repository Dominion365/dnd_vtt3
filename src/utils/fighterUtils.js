/**
 * Fighter Utilities - XPHB 2024 Rules
 * Handles Second Wind, Action Surge, Extra Attack, Indomitable, and subclass features
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

/**
 * Get max Second Wind uses by level (XPHB 2024)
 * Level 1-8: 2 uses
 * Level 9+: 3 uses
 * Reset: 1 per short rest, all on long rest
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Max Second Wind uses
 */
export function getMaxSecondWindUses(level) {
  if (level < 1) return 0;
  if (level >= 9) return 3;
  return 2;
}

/**
 * Calculate Second Wind healing
 * Healing = 1d10 + Fighter level
 * 
 * @param {number} level - Fighter level
 * @returns {Object} - { dice, level, formula, average }
 */
export function getSecondWindHealing(level) {
  return {
    dice: '1d10',
    level: level,
    formula: `1d10 + ${level}`,
    average: 5.5 + level
  };
}

/**
 * Calculate Tactical Shift bonus (Level 5+)
 * When using Second Wind, move up to half speed without provoking OA
 * 
 * @param {Object} character - Character object
 * @returns {number|null} - Movement bonus in feet, or null if not available
 */
export function getTacticalShiftSpeed(character) {
  if (!character || (character.level || 1) < 5) return null;
  
  const baseSpeed = typeof character.speed === 'object' 
    ? (character.speed.walk || 30) 
    : (character.speed || 30);
  
  return Math.floor(baseSpeed / 2);
}

/**
 * Get max Action Surge uses by level (XPHB 2024)
 * Level 2-16: 1 use
 * Level 17+: 2 uses
 * Reset: Short/Long rest, 1 use per turn
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Max Action Surge uses
 */
export function getMaxActionSurgeUses(level) {
  if (level < 2) return 0;
  if (level >= 17) return 2;
  return 1;
}

/**
 * Get number of attacks per Attack action (Extra Attack progression)
 * Level 1-4: 1 attack
 * Level 5-10: 2 attacks
 * Level 11-19: 3 attacks
 * Level 20: 4 attacks
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Number of attacks
 */
export function getExtraAttackCount(level) {
  if (level >= 20) return 4;
  if (level >= 11) return 3;
  if (level >= 5) return 2;
  return 1;
}

/**
 * Get max Indomitable uses by level (XPHB 2024)
 * Level 9: 1 use
 * Level 13: 2 uses
 * Level 17: 3 uses
 * Reset: Long rest
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Max Indomitable uses
 */
export function getMaxIndomitableUses(level) {
  if (level < 9) return 0;
  if (level >= 17) return 3;
  if (level >= 13) return 2;
  return 1;
}

/**
 * Get Indomitable bonus (level bonus added to reroll)
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Bonus to add to save reroll
 */
export function getIndomitableBonus(level) {
  return level;
}

/**
 * Get number of Weapon Masteries by level
 * Level 1: 3 masteries
 * Level 4: 4 masteries
 * Level 10: 5 masteries
 * Level 16: 6 masteries
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Number of weapon masteries
 */
export function getWeaponMasteryCount(level) {
  if (level >= 16) return 6;
  if (level >= 10) return 5;
  if (level >= 4) return 4;
  return 3;
}

// ========================================================================
// BATTLE MASTER SUBCLASS
// ========================================================================

/**
 * Get Superiority Dice count by level
 * Level 3: 4 dice
 * Level 7: 5 dice
 * Level 15: 6 dice
 * Reset: Short/Long rest
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Number of superiority dice
 */
export function getSuperiorityDiceCount(level) {
  if (level < 3) return 0;
  if (level >= 15) return 6;
  if (level >= 7) return 5;
  return 4;
}

/**
 * Get Superiority Die size by level
 * Level 3-9: d8
 * Level 10-17: d10
 * Level 18+: d12
 * 
 * @param {number} level - Fighter level
 * @returns {string} - Die type (e.g., "d8")
 */
export function getSuperiorityDieType(level) {
  if (level >= 18) return 'd12';
  if (level >= 10) return 'd10';
  return 'd8';
}

/**
 * Get Superiority Die size (for calculations)
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Die size (8, 10, or 12)
 */
export function getSuperiorityDieSize(level) {
  if (level >= 18) return 12;
  if (level >= 10) return 10;
  return 8;
}

/**
 * Get number of known Maneuvers by level
 * Level 3: 3 maneuvers
 * Level 7: 5 maneuvers
 * Level 10: 7 maneuvers
 * Level 15: 9 maneuvers
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Number of known maneuvers
 */
export function getManeuverCount(level) {
  if (level < 3) return 0;
  if (level >= 15) return 9;
  if (level >= 10) return 7;
  if (level >= 7) return 5;
  return 3;
}

/**
 * Calculate Maneuver save DC
 * DC = 8 + Proficiency + STR or DEX (whichever is higher)
 * 
 * @param {Object} character - Character object
 * @returns {number} - Maneuver save DC
 */
export function getManeuverSaveDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const strScore = getTotalAbilityScore(character.abilityScores?.strength) || 10;
  const dexScore = getTotalAbilityScore(character.abilityScores?.dexterity) || 10;
  const strMod = calculateAbilityModifier(strScore);
  const dexMod = calculateAbilityModifier(dexScore);
  
  return 8 + profBonus + Math.max(strMod, dexMod);
}

/**
 * Battle Master Maneuvers list
 */
export const BATTLE_MASTER_MANEUVERS = {
  'ambush': {
    id: 'ambush',
    name: 'Ambush',
    description: 'Add superiority die to Stealth check or Initiative roll.',
    trigger: 'initiative_or_stealth',
    effect: 'add_die'
  },
  'bait-and-switch': {
    id: 'bait-and-switch',
    name: 'Bait and Switch',
    description: 'Switch places with ally within 5ft. One of you gains AC bonus equal to superiority die until start of your next turn.',
    trigger: 'on_turn',
    effect: 'ac_bonus'
  },
  'commanders-strike': {
    id: 'commanders-strike',
    name: "Commander's Strike",
    description: 'Forgo attack. Ally uses reaction to attack with bonus damage equal to superiority die.',
    trigger: 'attack',
    effect: 'ally_attack'
  },
  'commanding-presence': {
    id: 'commanding-presence',
    name: 'Commanding Presence',
    description: 'Add superiority die to Intimidation, Performance, or Persuasion check.',
    trigger: 'skill_check',
    effect: 'add_die'
  },
  'disarming-attack': {
    id: 'disarming-attack',
    name: 'Disarming Attack',
    description: 'On hit, add superiority die to damage. Target must make STR save or drop held item.',
    trigger: 'on_hit',
    effect: 'damage_and_disarm'
  },
  'distracting-strike': {
    id: 'distracting-strike',
    name: 'Distracting Strike',
    description: 'On hit, add superiority die to damage. Next attack against target has advantage.',
    trigger: 'on_hit',
    effect: 'damage_and_advantage'
  },
  'evasive-footwork': {
    id: 'evasive-footwork',
    name: 'Evasive Footwork',
    description: 'When moving, add superiority die to AC until you stop moving.',
    trigger: 'on_move',
    effect: 'ac_bonus'
  },
  'feinting-attack': {
    id: 'feinting-attack',
    name: 'Feinting Attack',
    description: 'Bonus action: Gain advantage on next attack this turn. On hit, add superiority die.',
    trigger: 'bonus_action',
    effect: 'advantage_and_damage'
  },
  'goading-attack': {
    id: 'goading-attack',
    name: 'Goading Attack',
    description: 'On hit, add superiority die to damage. Target has disadvantage on attacks against others.',
    trigger: 'on_hit',
    effect: 'damage_and_goad'
  },
  'grappling-strike': {
    id: 'grappling-strike',
    name: 'Grappling Strike',
    description: 'On hit, add superiority die to grapple attempt as bonus action.',
    trigger: 'on_hit',
    effect: 'grapple_bonus'
  },
  'lunging-attack': {
    id: 'lunging-attack',
    name: 'Lunging Attack',
    description: 'Increase reach by 5ft for this attack. On hit, add superiority die to damage.',
    trigger: 'attack',
    effect: 'reach_and_damage'
  },
  'maneuvering-attack': {
    id: 'maneuvering-attack',
    name: 'Maneuvering Attack',
    description: 'On hit, add superiority die to damage. Ally can move half speed as reaction without OA.',
    trigger: 'on_hit',
    effect: 'damage_and_ally_move'
  },
  'menacing-attack': {
    id: 'menacing-attack',
    name: 'Menacing Attack',
    description: 'On hit, add superiority die to damage. WIS save or Frightened.',
    trigger: 'on_hit',
    effect: 'damage_and_frighten'
  },
  'parry': {
    id: 'parry',
    name: 'Parry',
    description: 'Reaction when hit: Reduce damage by superiority die + DEX modifier.',
    trigger: 'reaction_hit',
    effect: 'damage_reduction'
  },
  'precision-attack': {
    id: 'precision-attack',
    name: 'Precision Attack',
    description: 'Add superiority die to attack roll. Can use after roll but before knowing result.',
    trigger: 'attack_roll',
    effect: 'add_to_attack'
  },
  'pushing-attack': {
    id: 'pushing-attack',
    name: 'Pushing Attack',
    description: 'On hit, add superiority die to damage. Large or smaller: STR save or pushed 15ft.',
    trigger: 'on_hit',
    effect: 'damage_and_push'
  },
  'quick-toss': {
    id: 'quick-toss',
    name: 'Quick Toss',
    description: 'Bonus action: Make ranged attack with thrown weapon, add superiority die to damage.',
    trigger: 'bonus_action',
    effect: 'thrown_attack'
  },
  'rally': {
    id: 'rally',
    name: 'Rally',
    description: 'Bonus action: Ally gains temp HP equal to superiority die + CHA modifier.',
    trigger: 'bonus_action',
    effect: 'ally_temp_hp'
  },
  'riposte': {
    id: 'riposte',
    name: 'Riposte',
    description: 'Reaction when enemy misses you: Make melee attack, add superiority die to damage.',
    trigger: 'reaction_miss',
    effect: 'counter_attack'
  },
  'sweeping-attack': {
    id: 'sweeping-attack',
    name: 'Sweeping Attack',
    description: 'On hit, target another creature within 5ft. Deal superiority die damage if attack would hit.',
    trigger: 'on_hit',
    effect: 'cleave'
  },
  'tactical-assessment': {
    id: 'tactical-assessment',
    name: 'Tactical Assessment',
    description: 'Add superiority die to History, Insight, or Investigation check.',
    trigger: 'skill_check',
    effect: 'add_die'
  },
  'trip-attack': {
    id: 'trip-attack',
    name: 'Trip Attack',
    description: 'On hit, add superiority die to damage. Large or smaller: STR save or prone.',
    trigger: 'on_hit',
    effect: 'damage_and_prone'
  }
};

// ========================================================================
// CHAMPION SUBCLASS
// ========================================================================

/**
 * Get critical hit range for Champion
 * Level 3-9: 19-20 (Improved Critical)
 * Level 10-14: 18-20 (Heroic Warrior)
 * Level 15+: 17-20 (Superior Critical)
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Minimum roll for critical hit
 */
export function getChampionCritRange(level) {
  if (level < 3) return 20;
  if (level >= 15) return 17;
  if (level >= 10) return 18;
  return 19;
}

/**
 * Calculate Survivor healing (Level 18+)
 * At start of turn if below half HP: Regain level + CON modifier HP
 * 
 * @param {Object} character - Character object
 * @returns {Object|null} - { level, conMod, total } or null if not available
 */
export function getSurvivorHealing(character) {
  if (!character || (character.level || 1) < 18) return null;
  
  const level = character.level;
  const conScore = getTotalAbilityScore(character.abilityScores?.constitution) || 10;
  const conMod = calculateAbilityModifier(conScore);
  
  return {
    level,
    conMod,
    total: level + conMod
  };
}

// ========================================================================
// PSI WARRIOR SUBCLASS
// ========================================================================

/**
 * Get Psionic Energy dice count by level
 * Level 3: 4 dice
 * Level 5: 6 dice
 * Level 9: 8 dice
 * Level 11: 8 dice
 * Level 13: 10 dice
 * Level 17+: 12 dice
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Number of Psionic Energy dice
 */
export function getPsionicEnergyDiceCount(level) {
  if (level < 3) return 0;
  if (level >= 17) return 12;
  if (level >= 13) return 10;
  if (level >= 9) return 8;
  if (level >= 5) return 6;
  return 4;
}

/**
 * Get Psionic Energy Die size by level
 * Level 3-4: d6
 * Level 5-10: d8
 * Level 11-16: d10
 * Level 17+: d12
 * 
 * @param {number} level - Fighter level
 * @returns {string} - Die type (e.g., "d6")
 */
export function getPsionicEnergyDieType(level) {
  if (level >= 17) return 'd12';
  if (level >= 11) return 'd10';
  if (level >= 5) return 'd8';
  return 'd6';
}

/**
 * Get Psionic Energy Die size (for calculations)
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Die size (6, 8, 10, or 12)
 */
export function getPsionicEnergyDieSize(level) {
  if (level >= 17) return 12;
  if (level >= 11) return 10;
  if (level >= 5) return 8;
  return 6;
}

/**
 * Calculate Psi Warrior ability save DC
 * DC = 8 + Proficiency + INT modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Psionic save DC
 */
export function getPsionicSaveDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const intScore = getTotalAbilityScore(character.abilityScores?.intelligence) || 10;
  const intMod = calculateAbilityModifier(intScore);
  
  return 8 + profBonus + intMod;
}

// ========================================================================
// ELDRITCH KNIGHT SUBCLASS
// ========================================================================

/**
 * Get Eldritch Knight spell slots (1/3 caster)
 * Uses Fighter level for calculation
 * 
 * @param {number} level - Fighter level
 * @returns {Object} - Spell slots by level
 */
export function getEldritchKnightSpellSlots(level) {
  if (level < 3) return {};
  
  // 1/3 caster progression
  const casterLevel = Math.floor(level / 3);
  
  const slots = {
    1: 0,
    2: 0,
    3: 0,
    4: 0
  };
  
  if (casterLevel >= 1) slots[1] = 2;
  if (casterLevel >= 2) slots[1] = 3;
  if (casterLevel >= 3) { slots[1] = 4; slots[2] = 2; }
  if (casterLevel >= 4) slots[2] = 3;
  if (casterLevel >= 5) { slots[2] = 3; slots[3] = 2; }
  if (casterLevel >= 6) slots[3] = 3;
  if (casterLevel >= 7) { slots[3] = 3; slots[4] = 1; }
  
  return slots;
}

/**
 * Get number of known cantrips for Eldritch Knight
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Number of cantrips known
 */
export function getEldritchKnightCantripsKnown(level) {
  if (level < 3) return 0;
  if (level >= 10) return 3;
  return 2;
}

/**
 * Get number of spells known for Eldritch Knight
 * 
 * @param {number} level - Fighter level
 * @returns {number} - Number of spells known
 */
export function getEldritchKnightSpellsKnown(level) {
  if (level < 3) return 0;
  if (level >= 20) return 13;
  if (level >= 19) return 12;
  if (level >= 16) return 11;
  if (level >= 14) return 10;
  if (level >= 13) return 9;
  if (level >= 11) return 8;
  if (level >= 10) return 7;
  if (level >= 8) return 6;
  if (level >= 7) return 5;
  if (level >= 4) return 4;
  return 3;
}

// ========================================================================
// FIGHTER FEATURE GENERATION
// ========================================================================

/**
 * Get all Fighter features for a given level
 * @param {number} level - Fighter level
 * @param {string} subclass - Subclass ID (optional)
 * @returns {Array} - Array of feature objects
 */
export function getFighterFeaturesForLevel(level, subclass = null) {
  const features = [];
  
  // Level 1
  if (level >= 1) {
    features.push({
      id: 'second-wind',
      name: 'Second Wind',
      description: `Bonus action: Regain 1d10 + ${level} HP. ${getMaxSecondWindUses(level)} uses, regain 1 on short rest, all on long rest.`,
      level: 1,
      uses: { max: getMaxSecondWindUses(level), current: getMaxSecondWindUses(level), resetOn: 'short rest' },
      actionType: 'bonus'
    });
    features.push({
      id: 'fighting-style',
      name: 'Fighting Style',
      description: 'You have adopted a particular fighting style as your specialty.',
      level: 1,
      actionType: 'passive'
    });
    features.push({
      id: 'weapon-mastery',
      name: 'Weapon Mastery',
      description: `You can use mastery properties of ${getWeaponMasteryCount(level)} weapons.`,
      level: 1,
      actionType: 'passive'
    });
  }
  
  // Level 2
  if (level >= 2) {
    features.push({
      id: 'action-surge',
      name: 'Action Surge',
      description: `Free action: Take an additional action this turn (not Magic action). ${getMaxActionSurgeUses(level)} uses, regain on short/long rest.`,
      level: 2,
      uses: { max: getMaxActionSurgeUses(level), current: getMaxActionSurgeUses(level), resetOn: 'short rest' },
      actionType: 'free'
    });
    features.push({
      id: 'tactical-mind',
      name: 'Tactical Mind',
      description: 'When you fail an ability check, expend a Second Wind use to add 1d10 to the roll (instead of healing).',
      level: 2,
      actionType: 'passive'
    });
  }
  
  // Level 5
  if (level >= 5) {
    features.push({
      id: 'extra-attack',
      name: 'Extra Attack',
      description: `Attack ${getExtraAttackCount(level)} times when you take the Attack action.`,
      level: 5,
      actionType: 'passive'
    });
    features.push({
      id: 'tactical-shift',
      name: 'Tactical Shift',
      description: `When you use Second Wind, move up to ${getTacticalShiftSpeed({ level, speed: 30 })}ft without provoking opportunity attacks.`,
      level: 5,
      actionType: 'passive'
    });
  }
  
  // Level 9
  if (level >= 9) {
    features.push({
      id: 'indomitable',
      name: 'Indomitable',
      description: `Reroll a failed saving throw with +${level} bonus. ${getMaxIndomitableUses(level)} uses per long rest.`,
      level: 9,
      uses: { max: getMaxIndomitableUses(level), current: getMaxIndomitableUses(level), resetOn: 'long rest' },
      actionType: 'reaction'
    });
    features.push({
      id: 'tactical-master',
      name: 'Tactical Master',
      description: 'When you attack with a mastery weapon, you can replace its mastery property with Push, Sap, or Slow.',
      level: 9,
      actionType: 'passive'
    });
  }
  
  // Level 13
  if (level >= 13) {
    features.push({
      id: 'studied-attacks',
      name: 'Studied Attacks',
      description: 'When you miss with a weapon attack, you have advantage on your next attack roll against that target before the end of your next turn.',
      level: 13,
      actionType: 'passive'
    });
  }
  
  // Add subclass features
  if (subclass) {
    features.push(...getFighterSubclassFeatures(subclass, level));
  }
  
  return features;
}

/**
 * Fighter subclass definitions
 */
export const FIGHTER_SUBCLASSES = {
  'battle-master': {
    id: 'battle-master',
    name: 'Battle Master',
    features: {
      3: [{
        id: 'combat-superiority',
        name: 'Combat Superiority',
        description: 'You have superiority dice to fuel maneuvers.',
        actionType: 'resource',
        isSuperiority: true
      }],
      7: [{
        id: 'know-your-enemy',
        name: 'Know Your Enemy',
        description: 'Study a creature for 10 minutes: Learn if equal/superior/inferior in two characteristics.',
        actionType: 'utility'
      }],
      15: [{
        id: 'relentless',
        name: 'Relentless',
        description: 'When you roll initiative with 0 superiority dice, regain 1 die.',
        actionType: 'passive'
      }]
    }
  },
  'champion': {
    id: 'champion',
    name: 'Champion',
    features: {
      3: [{
        id: 'improved-critical',
        name: 'Improved Critical',
        description: 'Your weapon attacks score a critical hit on a roll of 19 or 20.',
        actionType: 'passive',
        critRange: 19
      }],
      7: [{
        id: 'additional-fighting-style',
        name: 'Additional Fighting Style',
        description: 'You can choose a second Fighting Style option.',
        actionType: 'passive'
      }],
      10: [{
        id: 'heroic-warrior',
        name: 'Heroic Warrior',
        description: 'Your weapon attacks score a critical hit on a roll of 18-20.',
        actionType: 'passive',
        critRange: 18
      }],
      15: [{
        id: 'superior-critical',
        name: 'Superior Critical',
        description: 'Your weapon attacks score a critical hit on a roll of 17-20.',
        actionType: 'passive',
        critRange: 17
      }],
      18: [{
        id: 'survivor',
        name: 'Survivor',
        description: 'At start of turn, if below half HP, regain HP equal to Fighter level + CON modifier.',
        actionType: 'passive'
      }]
    }
  },
  'eldritch-knight': {
    id: 'eldritch-knight',
    name: 'Eldritch Knight',
    features: {
      3: [{
        id: 'spellcasting-ek',
        name: 'Spellcasting',
        description: 'You can cast wizard spells using Intelligence.',
        actionType: 'passive'
      }, {
        id: 'war-magic',
        name: 'War Magic',
        description: 'When you use your action to cast a cantrip, you can make one weapon attack as a bonus action.',
        actionType: 'passive'
      }],
      7: [{
        id: 'eldritch-strike',
        name: 'Eldritch Strike',
        description: 'When you hit with a weapon attack, the target has disadvantage on saves against your spells until end of your next turn.',
        actionType: 'passive'
      }],
      10: [{
        id: 'arcane-charge',
        name: 'Arcane Charge',
        description: 'When you use Action Surge, you can teleport up to 30ft to an unoccupied space.',
        actionType: 'passive'
      }],
      15: [{
        id: 'improved-war-magic',
        name: 'Improved War Magic',
        description: 'When you use your action to cast a spell, you can make one weapon attack as a bonus action.',
        actionType: 'passive'
      }],
      18: [{
        id: 'arcane-charge-improved',
        name: 'Arcane Charge (Improved)',
        description: 'When you use Action Surge, you can teleport and cast a spell of 3rd level or lower.',
        actionType: 'passive'
      }]
    }
  },
  'psi-warrior': {
    id: 'psi-warrior',
    name: 'Psi Warrior',
    features: {
      3: [{
        id: 'psionic-power',
        name: 'Psionic Power',
        description: 'You have Psionic Energy dice to fuel abilities: Protective Field, Psionic Strike, Telekinetic Movement.',
        actionType: 'resource',
        isPsionicEnergy: true
      }],
      7: [{
        id: 'telekinetic-adept',
        name: 'Telekinetic Adept',
        description: 'Psionic Strike can push 10ft. Telekinetic Movement is bonus action.',
        actionType: 'passive'
      }],
      10: [{
        id: 'guarded-mind',
        name: 'Guarded Mind',
        description: 'Resistance to psychic damage. Advantage on saves vs being charmed or frightened.',
        actionType: 'passive'
      }],
      15: [{
        id: 'bulwark-of-force',
        name: 'Bulwark of Force',
        description: 'Reaction: Grant half cover to allies within 30ft until start of your next turn. Costs 1 Psionic Energy die.',
        actionType: 'reaction'
      }],
      18: [{
        id: 'telekinetic-master',
        name: 'Telekinetic Master',
        description: 'Cast Telekinesis without components, using INT. Once per long rest, or by spending 2 Psionic Energy dice.',
        actionType: 'action'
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
export function getFighterSubclassFeatures(subclassId, level) {
  const subclass = FIGHTER_SUBCLASSES[subclassId];
  if (!subclass) return [];
  
  const features = [];
  Object.entries(subclass.features).forEach(([featureLevel, featureList]) => {
    if (level >= parseInt(featureLevel)) {
      featureList.forEach(feature => {
        // Add level-specific data for resource features
        if (feature.isSuperiority) {
          features.push({
            ...feature,
            superiorityDice: {
              count: getSuperiorityDiceCount(level),
              die: getSuperiorityDieType(level),
              current: getSuperiorityDiceCount(level)
            }
          });
        } else if (feature.isPsionicEnergy) {
          features.push({
            ...feature,
            psionicDice: {
              count: getPsionicEnergyDiceCount(level),
              die: getPsionicEnergyDieType(level),
              current: getPsionicEnergyDiceCount(level)
            }
          });
        } else {
          features.push(feature);
        }
      });
    }
  });
  
  return features;
}

export default {
  // Second Wind
  getMaxSecondWindUses,
  getSecondWindHealing,
  getTacticalShiftSpeed,
  // Action Surge
  getMaxActionSurgeUses,
  // Extra Attack
  getExtraAttackCount,
  // Indomitable
  getMaxIndomitableUses,
  getIndomitableBonus,
  // Weapon Mastery
  getWeaponMasteryCount,
  // Battle Master
  getSuperiorityDiceCount,
  getSuperiorityDieType,
  getSuperiorityDieSize,
  getManeuverCount,
  getManeuverSaveDC,
  BATTLE_MASTER_MANEUVERS,
  // Champion
  getChampionCritRange,
  getSurvivorHealing,
  // Psi Warrior
  getPsionicEnergyDiceCount,
  getPsionicEnergyDieType,
  getPsionicEnergyDieSize,
  getPsionicSaveDC,
  // Eldritch Knight
  getEldritchKnightSpellSlots,
  getEldritchKnightCantripsKnown,
  getEldritchKnightSpellsKnown,
  // Feature generation
  getFighterFeaturesForLevel,
  getFighterSubclassFeatures,
  FIGHTER_SUBCLASSES
};
