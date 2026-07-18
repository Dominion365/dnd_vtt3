/**
 * Rogue Utilities - XPHB 2024 Rules
 * Handles Sneak Attack, Cunning Action, Steady Aim, Cunning Strike, and subclass features
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// ========================================================================
// SNEAK ATTACK
// ========================================================================

/**
 * Get Sneak Attack dice count by level (XPHB 2024)
 * Dice = ceil(level / 2), meaning:
 * Level 1-2: 1d6
 * Level 3-4: 2d6
 * Level 5-6: 3d6
 * ... up to Level 19-20: 10d6
 * 
 * @param {number} level - Rogue level
 * @returns {number} - Number of d6 dice
 */
export function getSneakAttackDice(level) {
  if (level < 1) return 0;
  return Math.ceil(level / 2);
}

/**
 * Get Sneak Attack damage formula
 * @param {number} level - Rogue level
 * @returns {string} - Damage formula (e.g., "3d6")
 */
export function getSneakAttackFormula(level) {
  const dice = getSneakAttackDice(level);
  return dice > 0 ? `${dice}d6` : '0';
}

/**
 * Check if Sneak Attack can be used on an attack
 * Requirements:
 * - Finesse or Ranged weapon
 * - Has Advantage OR ally within 5ft of target
 * - Does NOT have Disadvantage
 * 
 * @param {Object} options - Attack options
 * @param {boolean} options.hasAdvantage - Whether attacker has advantage
 * @param {boolean} options.hasDisadvantage - Whether attacker has disadvantage
 * @param {boolean} options.allyNearTarget - Whether ally is within 5ft of target
 * @param {boolean} options.isFinesseOrRanged - Whether weapon is finesse or ranged
 * @param {boolean} options.usedThisTurn - Whether Sneak Attack was already used this turn
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseSneakAttack(options) {
  const { hasAdvantage, hasDisadvantage, allyNearTarget, isFinesseOrRanged, usedThisTurn } = options;
  
  if (usedThisTurn) {
    return { canUse: false, reason: 'Already used Sneak Attack this turn' };
  }
  
  if (!isFinesseOrRanged) {
    return { canUse: false, reason: 'Requires finesse or ranged weapon' };
  }
  
  if (hasDisadvantage) {
    return { canUse: false, reason: 'Cannot use with Disadvantage' };
  }
  
  if (!hasAdvantage && !allyNearTarget) {
    return { canUse: false, reason: 'Requires Advantage or ally within 5ft of target' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// CUNNING ACTION (Level 2+)
// ========================================================================

/**
 * Cunning Action options
 */
export const CUNNING_ACTION_OPTIONS = {
  'dash': {
    id: 'dash',
    name: 'Dash',
    description: 'Double your movement for this turn.',
    icon: '🏃',
    effect: 'movementDouble'
  },
  'disengage': {
    id: 'disengage',
    name: 'Disengage',
    description: 'Your movement doesn\'t provoke opportunity attacks for this turn.',
    icon: '🚫',
    effect: 'noOpportunityAttacks'
  },
  'hide': {
    id: 'hide',
    name: 'Hide',
    description: 'Make a Stealth check to become hidden.',
    icon: '👁️',
    effect: 'hidden',
    requiresCheck: true,
    checkType: 'stealth'
  }
};

/**
 * Check if Cunning Action is available
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseCunningAction(character, turnState) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = character.level || 1;
  if (level < 2) return { canUse: false, reason: 'Requires Rogue level 2' };
  
  if (turnState?.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// STEADY AIM (Level 3+)
// ========================================================================

/**
 * Check if Steady Aim can be used
 * Requirements:
 * - Level 3+
 * - No movement used this turn
 * - Bonus action available
 * 
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseSteadyAim(character, turnState) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = character.level || 1;
  if (level < 3) return { canUse: false, reason: 'Requires Rogue level 3' };
  
  if (turnState?.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  if (turnState?.movementUsed > 0) {
    return { canUse: false, reason: 'Cannot use after moving' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// CUNNING STRIKE (Level 5+)
// ========================================================================

/**
 * Cunning Strike effects (Level 5+)
 */
export const CUNNING_STRIKE_EFFECTS = {
  // Basic effects (Level 5)
  'poison': {
    id: 'poison',
    name: 'Poison',
    description: 'Target must make a CON save or be Poisoned for 1 minute.',
    cost: 1, // d6 cost
    level: 5,
    saveType: 'constitution',
    condition: 'poisoned',
    duration: 10, // rounds (1 minute)
    icon: '🧪',
    requiresPoisonersKit: true
  },
  'trip': {
    id: 'trip',
    name: 'Trip',
    description: 'Target must make a DEX save or be knocked Prone (Large or smaller only).',
    cost: 1,
    level: 5,
    saveType: 'dexterity',
    condition: 'prone',
    duration: 0, // instant
    icon: '🦶',
    sizeLimit: 'large'
  },
  'withdraw': {
    id: 'withdraw',
    name: 'Withdraw',
    description: 'Move up to half your speed without provoking opportunity attacks.',
    cost: 1,
    level: 5,
    saveType: null,
    effect: 'freeMovement',
    icon: '🏃'
  },
  
  // Devious effects (Level 14)
  'daze': {
    id: 'daze',
    name: 'Daze',
    description: 'Target can only take one action, move, OR bonus action on their next turn (not all three).',
    cost: 2,
    level: 14,
    saveType: 'constitution',
    condition: 'dazed',
    duration: 1,
    icon: '💫'
  },
  'knockout': {
    id: 'knockout',
    name: 'Knock Out',
    description: 'Target must make a CON save or be Unconscious for 1 minute.',
    cost: 6,
    level: 14,
    saveType: 'constitution',
    condition: 'unconscious',
    duration: 10,
    icon: '💤'
  },
  'obscure': {
    id: 'obscure',
    name: 'Obscure',
    description: 'Target must make a DEX save or be Blinded until the end of their next turn.',
    cost: 3,
    level: 14,
    saveType: 'dexterity',
    condition: 'blinded',
    duration: 1,
    icon: '🌑'
  }
};

/**
 * Get available Cunning Strike effects based on level
 * @param {number} level - Rogue level
 * @returns {Array} - Available effects
 */
export function getAvailableCunningStrikeEffects(level) {
  if (level < 5) return [];
  
  const effects = [];
  Object.values(CUNNING_STRIKE_EFFECTS).forEach(effect => {
    if (level >= effect.level) {
      effects.push(effect);
    }
  });
  
  return effects;
}

/**
 * Get max number of Cunning Strike effects per hit
 * Level 5-10: 1 effect
 * Level 11+: 2 effects (Improved Cunning Strike)
 * 
 * @param {number} level - Rogue level
 * @returns {number} - Max effects
 */
export function getMaxCunningStrikeEffects(level) {
  if (level >= 11) return 2;
  if (level >= 5) return 1;
  return 0;
}

/**
 * Check if Cunning Strike can be used
 * @param {Object} character - Character object
 * @param {number} sneakAttackDiceRemaining - Sneak Attack dice remaining after hit
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseCunningStrike(character, sneakAttackDiceRemaining) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = character.level || 1;
  if (level < 5) return { canUse: false, reason: 'Requires Rogue level 5' };
  
  if (sneakAttackDiceRemaining < 1) {
    return { canUse: false, reason: 'Not enough Sneak Attack dice remaining' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Calculate Cunning Strike save DC
 * DC = 8 + Proficiency + DEX modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Save DC
 */
export function getCunningStrikeDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const dexScore = getTotalAbilityScore(character.abilityScores?.dexterity) || 10;
  const dexMod = calculateAbilityModifier(dexScore);
  
  return 8 + profBonus + dexMod;
}

// ========================================================================
// UNCANNY DODGE (Level 5+)
// ========================================================================

/**
 * Check if Uncanny Dodge can be used
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @param {boolean} canSeeAttacker - Whether the rogue can see the attacker
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseUncannyDodge(character, turnState, canSeeAttacker = true) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = character.level || 1;
  if (level < 5) return { canUse: false, reason: 'Requires Rogue level 5' };
  
  if (turnState?.reactionUsed) {
    return { canUse: false, reason: 'Reaction already used' };
  }
  
  if (!canSeeAttacker) {
    return { canUse: false, reason: 'Must see the attacker' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// EVASION (Level 7+)
// ========================================================================

/**
 * Check if character has Evasion
 * @param {number} level - Rogue level
 * @returns {boolean}
 */
export function hasEvasion(level) {
  return level >= 7;
}

/**
 * Apply Evasion to a DEX save result
 * @param {boolean} savedSuccessfully - Whether the save was successful
 * @param {number} damage - Original damage amount
 * @returns {number} - Adjusted damage (0 on success, half on failure)
 */
export function applyEvasion(savedSuccessfully, damage) {
  if (savedSuccessfully) return 0;
  return Math.floor(damage / 2);
}

// ========================================================================
// RELIABLE TALENT (Level 7+)
// ========================================================================

/**
 * Check if character has Reliable Talent
 * @param {number} level - Rogue level
 * @returns {boolean}
 */
export function hasReliableTalent(level) {
  return level >= 7;
}

/**
 * Apply Reliable Talent to a skill roll
 * If roll is 9 or lower on proficient skill, treat as 10
 * 
 * @param {number} roll - The d20 roll result
 * @param {boolean} isProficient - Whether character is proficient in the skill
 * @returns {number} - Adjusted roll
 */
export function applyReliableTalent(roll, isProficient) {
  if (!isProficient) return roll;
  return Math.max(roll, 10);
}

// ========================================================================
// SLIPPERY MIND (Level 15+)
// ========================================================================

/**
 * Check if character has Slippery Mind
 * Grants proficiency in WIS and CHA saving throws
 * 
 * @param {number} level - Rogue level
 * @returns {boolean}
 */
export function hasSlipperyMind(level) {
  return level >= 15;
}

// ========================================================================
// ELUSIVE (Level 18+)
// ========================================================================

/**
 * Check if character has Elusive
 * No attack has advantage against you unless you are Incapacitated
 * 
 * @param {number} level - Rogue level
 * @returns {boolean}
 */
export function hasElusive(level) {
  return level >= 18;
}

/**
 * Check if Elusive negates advantage
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function elusiveNegatesAdvantage(character) {
  if (!character) return false;
  
  const level = character.level || 1;
  if (!hasElusive(level)) return false;
  
  // Check for incapacitated condition
  const conditions = character.conditions || [];
  const incapacitatingConditions = ['incapacitated', 'paralyzed', 'stunned', 'unconscious', 'petrified'];
  
  return !conditions.some(c => incapacitatingConditions.includes(c));
}

// ========================================================================
// STROKE OF LUCK (Level 20)
// ========================================================================

/**
 * Check if character has Stroke of Luck
 * @param {number} level - Rogue level
 * @returns {boolean}
 */
export function hasStrokeOfLuck(level) {
  return level >= 20;
}

/**
 * Get Stroke of Luck uses
 * @param {Object} character - Character object
 * @returns {Object} - { max: number, current: number }
 */
export function getStrokeOfLuckUses(character) {
  if (!character) return { max: 0, current: 0 };
  
  const level = character.level || 1;
  if (!hasStrokeOfLuck(level)) return { max: 0, current: 0 };
  
  const feature = character.features?.find(f => 
    f.id === 'stroke-of-luck' || f.name?.toLowerCase().includes('stroke of luck')
  );
  
  return {
    max: 1,
    current: feature?.uses?.current ?? 1
  };
}

// ========================================================================
// EXPERTISE
// ========================================================================

/**
 * Get Expertise skill count by level
 * Level 1: 2 skills
 * Level 6: +2 skills (4 total)
 * 
 * @param {number} level - Rogue level
 * @returns {number} - Number of Expertise skills
 */
export function getExpertiseCount(level) {
  if (level >= 6) return 4;
  if (level >= 1) return 2;
  return 0;
}

// ========================================================================
// SUBCLASS DEFINITIONS
// ========================================================================

export const ROGUE_SUBCLASSES = {
  'arcane-trickster': {
    id: 'arcane-trickster',
    name: 'Arcane Trickster',
    description: 'Some rogues enhance their fine-honed skills of stealth and agility with magic, learning tricks of enchantment and illusion.',
    spellcasting: true,
    spellcastingAbility: 'intelligence',
    features: {
      3: [{
        id: 'spellcasting-arcane-trickster',
        name: 'Spellcasting',
        description: 'You learn Wizard spells from the Enchantment and Illusion schools.',
        actionType: 'passive'
      }, {
        id: 'mage-hand-legerdemain',
        name: 'Mage Hand Legerdemain',
        description: 'Your Mage Hand is invisible. You can use it to pickpocket, plant items, or manipulate objects at range.',
        actionType: 'passive'
      }],
      9: [{
        id: 'magical-ambush',
        name: 'Magical Ambush',
        description: 'If you are hidden when you cast a spell, the target has disadvantage on saving throws against it.',
        actionType: 'passive'
      }],
      13: [{
        id: 'versatile-trickster',
        name: 'Versatile Trickster',
        description: 'You can cast spells with a range of 30 feet or less targeting objects using your Mage Hand.',
        actionType: 'passive'
      }],
      17: [{
        id: 'spell-thief',
        name: 'Spell Thief',
        description: 'When a creature casts a spell targeting you, you can use your reaction to force a save. On failure, you negate the spell and can cast it yourself.',
        actionType: 'reaction',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }]
    }
  },
  'assassin': {
    id: 'assassin',
    name: 'Assassin',
    description: 'You focus your training on the grim art of death, striking with deadly precision.',
    features: {
      3: [{
        id: 'assassinate',
        name: 'Assassinate',
        description: 'You have Advantage on attack rolls against surprised creatures. Hits against surprised targets are automatic Critical Hits.',
        actionType: 'passive'
      }],
      9: [{
        id: 'infiltration-expertise',
        name: 'Infiltration Expertise',
        description: 'You can create a false identity with 1 hour of work using a disguise kit.',
        actionType: 'passive'
      }],
      13: [{
        id: 'envenom-weapons',
        name: 'Envenom Weapons',
        description: 'Your poisons affect creatures normally immune to the Poisoned condition.',
        actionType: 'passive'
      }],
      17: [{
        id: 'death-strike',
        name: 'Death Strike',
        description: 'When you hit a surprised creature, it must make a CON save or take double damage from the attack.',
        actionType: 'passive',
        saveType: 'constitution'
      }]
    }
  },
  'soulknife': {
    id: 'soulknife',
    name: 'Soulknife',
    description: 'You are a warrior of psionic power, manifesting blades of mental energy.',
    psionicDice: true,
    features: {
      3: [{
        id: 'psionic-power',
        name: 'Psionic Power',
        description: 'You harbor a wellspring of psionic energy. Your Psionic Energy dice grow as you level.',
        actionType: 'passive'
      }, {
        id: 'psychic-blades',
        name: 'Psychic Blades',
        description: 'You can manifest blades of psychic energy. Main hand: 1d6+DEX psychic, Off-hand: 1d4+DEX psychic. Range: 60ft thrown.',
        actionType: 'free'
      }],
      9: [{
        id: 'soul-blades',
        name: 'Soul Blades',
        description: 'You can manifest two psychic blades simultaneously, and teleport when you hit with one.',
        actionType: 'passive'
      }],
      13: [{
        id: 'psychic-veil',
        name: 'Psychic Veil',
        description: 'As an action, become invisible for 1 hour or until you attack/force a save. 1/long rest or 1 Psionic Die.',
        actionType: 'action',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }],
      17: [{
        id: 'rend-mind',
        name: 'Rend Mind',
        description: 'When you hit with Psychic Blades Sneak Attack, target makes INT save or is Stunned for 1 minute and takes extra psychic damage.',
        actionType: 'passive',
        saveType: 'intelligence'
      }]
    }
  },
  'thief': {
    id: 'thief',
    name: 'Thief',
    description: 'You hone your skills in the larcenous arts, becoming a master burglar.',
    features: {
      3: [{
        id: 'fast-hands',
        name: 'Fast Hands',
        description: 'You can use your Cunning Action to make Sleight of Hand checks, use thieves\' tools, or take the Use an Object action.',
        actionType: 'passive'
      }],
      9: [{
        id: 'supreme-sneak',
        name: 'Supreme Sneak',
        description: 'You have advantage on Stealth checks if you move no more than half your speed on that turn.',
        actionType: 'passive'
      }],
      13: [{
        id: 'use-magic-device',
        name: 'Use Magic Device',
        description: 'You can use any magic item, ignoring class, race, and level requirements.',
        actionType: 'passive'
      }],
      17: [{
        id: 'thiefs-reflexes',
        name: 'Thief\'s Reflexes',
        description: 'You can use Uncanny Dodge twice per round, against attacks from two different creatures.',
        actionType: 'passive'
      }]
    }
  }
};

/**
 * Get Soulknife Psionic Energy dice by level
 * @param {number} level - Rogue level
 * @returns {Object} - { count: number, size: string }
 */
export function getPsionicEnergyDice(level) {
  if (level < 3) return { count: 0, size: 'd6' };
  if (level >= 17) return { count: 10, size: 'd12' };
  if (level >= 13) return { count: 8, size: 'd10' };
  if (level >= 9) return { count: 6, size: 'd8' };
  return { count: 4, size: 'd6' };
}

/**
 * Get Psychic Blade damage
 * @param {boolean} isOffhand - Whether this is the off-hand attack
 * @returns {Object} - { dice: string, damageType: string }
 */
export function getPsychicBladeDamage(isOffhand = false) {
  return {
    dice: isOffhand ? '1d4' : '1d6',
    damageType: 'psychic'
  };
}

/**
 * Get subclass features for a given subclass and level
 * @param {string} subclassId - Subclass ID
 * @param {number} level - Character level
 * @returns {Array} - Array of feature objects
 */
export function getRogueSubclassFeatures(subclassId, level) {
  const subclass = ROGUE_SUBCLASSES[subclassId];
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
 * Get all Rogue features for a given level
 * @param {number} level - Rogue level
 * @param {string} subclass - Subclass ID (optional)
 * @returns {Array} - Array of feature objects
 */
export function getRogueFeaturesForLevel(level, subclass = null) {
  const features = [];
  
  // Level 1
  if (level >= 1) {
    features.push({
      id: 'expertise',
      name: 'Expertise',
      description: `Choose ${getExpertiseCount(level)} skills for double proficiency bonus.`,
      level: 1,
      actionType: 'passive'
    });
    features.push({
      id: 'sneak-attack',
      name: 'Sneak Attack',
      description: `Deal ${getSneakAttackFormula(level)} extra damage with finesse/ranged when you have advantage or an ally is near the target.`,
      level: 1,
      actionType: 'passive',
      dice: getSneakAttackDice(level)
    });
    features.push({
      id: 'thieves-cant',
      name: "Thieves' Cant",
      description: 'You know the secret language of thieves.',
      level: 1,
      actionType: 'passive'
    });
    features.push({
      id: 'weapon-mastery',
      name: 'Weapon Mastery',
      description: 'You can use mastery properties of 2 weapons you are proficient with.',
      level: 1,
      actionType: 'passive'
    });
  }
  
  // Level 2
  if (level >= 2) {
    features.push({
      id: 'cunning-action',
      name: 'Cunning Action',
      description: 'Use a Bonus Action to Dash, Disengage, or Hide.',
      level: 2,
      actionType: 'bonus'
    });
  }
  
  // Level 3
  if (level >= 3) {
    features.push({
      id: 'steady-aim',
      name: 'Steady Aim',
      description: 'If you haven\'t moved, use a Bonus Action to gain Advantage on your next attack. Your speed becomes 0 until end of turn.',
      level: 3,
      actionType: 'bonus'
    });
  }
  
  // Level 5
  if (level >= 5) {
    features.push({
      id: 'cunning-strike',
      name: 'Cunning Strike',
      description: `On a Sneak Attack hit, forgo dice to apply effects. Max ${getMaxCunningStrikeEffects(level)} effect(s).`,
      level: 5,
      actionType: 'free'
    });
    features.push({
      id: 'uncanny-dodge',
      name: 'Uncanny Dodge',
      description: 'Use your Reaction when hit by an attack you can see to halve the damage.',
      level: 5,
      actionType: 'reaction'
    });
  }
  
  // Level 7
  if (level >= 7) {
    features.push({
      id: 'evasion',
      name: 'Evasion',
      description: 'When you make a DEX save for half damage, take no damage on success, half on failure.',
      level: 7,
      actionType: 'passive'
    });
    features.push({
      id: 'reliable-talent',
      name: 'Reliable Talent',
      description: 'When you make a skill check with proficiency, treat rolls of 9 or lower as 10.',
      level: 7,
      actionType: 'passive'
    });
  }
  
  // Level 11 (Improved Cunning Strike is built into getMaxCunningStrikeEffects)
  
  // Level 14 (Devious Strikes - more effects available via CUNNING_STRIKE_EFFECTS)
  
  // Level 15
  if (level >= 15) {
    features.push({
      id: 'slippery-mind',
      name: 'Slippery Mind',
      description: 'You gain proficiency in Wisdom and Charisma saving throws.',
      level: 15,
      actionType: 'passive'
    });
  }
  
  // Level 18
  if (level >= 18) {
    features.push({
      id: 'elusive',
      name: 'Elusive',
      description: 'No attack has Advantage against you unless you are Incapacitated.',
      level: 18,
      actionType: 'passive'
    });
  }
  
  // Level 20
  if (level >= 20) {
    features.push({
      id: 'stroke-of-luck',
      name: 'Stroke of Luck',
      description: 'If you fail a d20 Test, you can turn it into a natural 20. 1/short or long rest.',
      level: 20,
      actionType: 'free',
      uses: { max: 1, current: 1, resetOn: 'short rest' }
    });
  }
  
  // Add subclass features
  if (subclass) {
    features.push(...getRogueSubclassFeatures(subclass, level));
  }
  
  return features;
}

/**
 * Calculate Rogue ability save DC (for features)
 * DC = 8 + Proficiency + DEX modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Save DC
 */
export function getRogueSaveDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const dexScore = getTotalAbilityScore(character.abilityScores?.dexterity) || 10;
  const dexMod = calculateAbilityModifier(dexScore);
  
  return 8 + profBonus + dexMod;
}

/**
 * Check if weapon is eligible for Sneak Attack
 * @param {Object} weapon - Weapon object
 * @returns {boolean}
 */
export function isWeaponSneakAttackEligible(weapon) {
  if (!weapon) return false;
  
  const properties = weapon.properties || [];
  const property = weapon.property || [];
  const weaponType = weapon.type?.toLowerCase() || '';
  
  // Check for finesse property
  const hasFinesse = [...properties, ...property].some(p => {
    const normalized = p.toLowerCase();
    return normalized.includes('finesse') || normalized === 'f';
  });
  
  // Check for ranged weapon type
  const isRanged = weaponType.includes('ranged') ||
                   weapon.weaponType === 'ranged' ||
                   Boolean(weapon.range?.long) ||
                   [...properties, ...property].some(p => p.toLowerCase().includes('range'));
  
  return hasFinesse || isRanged;
}

// ========================================================================
// SNEAK ATTACK ELIGIBILITY CHECK (Combat Integration)
// ========================================================================

/**
 * Check if Sneak Attack is eligible for the current attack
 * @param {Object} attacker - The attacking character
 * @param {Object} target - The target creature
 * @param {Object} combatState - Current combat state
 * @returns {Object} - { eligible: boolean, reason: string }
 */
export function checkSneakAttackEligibility(attacker, target, combatState) {
  // Check if already used this turn
  if (combatState?.turnState?.sneakAttackUsed) {
    return { eligible: false, reason: 'Already used this turn' };
  }
  
  // Check for Steady Aim (grants advantage on next attack)
  if (combatState?.turnState?.steadyAimActive) {
    return { eligible: true, reason: 'Steady Aim active' };
  }
  
  // Check for advantage from other sources
  const attackerConditions = attacker?.conditions || [];
  const targetConditions = target?.conditions || [];
  
  // Hidden grants advantage
  if (attackerConditions.includes('hidden') || attackerConditions.includes('invisible')) {
    return { eligible: true, reason: 'Hidden/Invisible' };
  }
  
  // Target conditions that grant advantage
  if (targetConditions.includes('blinded') || 
      targetConditions.includes('paralyzed') ||
      targetConditions.includes('stunned') ||
      targetConditions.includes('unconscious') ||
      targetConditions.includes('restrained') ||
      targetConditions.includes('prone')) {
    return { eligible: true, reason: 'Target has disadvantage' };
  }
  
  // Check for ally adjacent to target
  const turnOrder = combatState?.turnOrder || [];
  const playerCharacters = combatState?.playerCharacters;
  
  // Get all allies that are adjacent to target (within 5ft/1 square)
  const targetX = target?.gridX;
  const targetY = target?.gridY;
  
  if (targetX !== undefined && targetY !== undefined) {
    for (const entity of turnOrder) {
      // Skip the attacker and the target
      if (entity.id === attacker?.id || entity.id === target?.id) continue;
      
      // Check if this is an ally (player character or friendly NPC)
      const isAlly = entity.isPlayer || 
                     (playerCharacters && playerCharacters.has && playerCharacters.has(entity.id));
      
      if (isAlly && entity.gridX !== undefined && entity.gridY !== undefined) {
        // Check if within 5ft (adjacent)
        const dx = Math.abs(entity.gridX - targetX);
        const dy = Math.abs(entity.gridY - targetY);
        if (dx <= 1 && dy <= 1 && !(dx === 0 && dy === 0)) {
          // Check ally is not incapacitated
          const allyConditions = entity.conditions || [];
          const isIncapacitated = allyConditions.some(c => 
            ['incapacitated', 'paralyzed', 'stunned', 'unconscious', 'petrified'].includes(c)
          );
          if (!isIncapacitated) {
            return { eligible: true, reason: `Ally (${entity.name}) adjacent to target` };
          }
        }
      }
    }
  }
  
  return { eligible: false, reason: 'No advantage or ally adjacent' };
}

/**
 * Get subclass from character data
 * @param {Object} character - Character object
 * @returns {string|null} - Subclass ID or null
 */
export function getSubclass(character) {
  if (!character) return null;
  
  const subclass = character.subclass || character.subclassId || character.subClass;
  if (subclass) {
    return typeof subclass === 'string' ? subclass.toLowerCase().replace(/\s+/g, '-') : subclass;
  }
  
  return null;
}

export default {
  // Sneak Attack
  getSneakAttackDice,
  getSneakAttackFormula,
  canUseSneakAttack,
  isWeaponSneakAttackEligible,
  checkSneakAttackEligibility,
  getSubclass,
  // Cunning Action
  CUNNING_ACTION_OPTIONS,
  canUseCunningAction,
  // Steady Aim
  canUseSteadyAim,
  // Cunning Strike
  CUNNING_STRIKE_EFFECTS,
  getAvailableCunningStrikeEffects,
  getMaxCunningStrikeEffects,
  canUseCunningStrike,
  getCunningStrikeDC,
  // Uncanny Dodge
  canUseUncannyDodge,
  // Evasion
  hasEvasion,
  applyEvasion,
  // Reliable Talent
  hasReliableTalent,
  applyReliableTalent,
  // Slippery Mind
  hasSlipperyMind,
  // Elusive
  hasElusive,
  elusiveNegatesAdvantage,
  // Stroke of Luck
  hasStrokeOfLuck,
  getStrokeOfLuckUses,
  // Expertise
  getExpertiseCount,
  // Subclasses
  ROGUE_SUBCLASSES,
  getPsionicEnergyDice,
  getPsychicBladeDamage,
  getRogueSubclassFeatures,
  // Feature generation
  getRogueFeaturesForLevel,
  getRogueSaveDC
};
