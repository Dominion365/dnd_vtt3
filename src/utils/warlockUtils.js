/**
 * Warlock Utilities - XPHB 2024 Rules
 * Handles Pact Magic, Eldritch Blast, Invocations, Mystic Arcanum, and Patron features
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// ========================================================================
// PACT MAGIC SLOTS
// ========================================================================

/**
 * Get Pact Magic slot level by Warlock level
 * All Pact slots are the same level (unlike other casters)
 * 
 * @param {number} level - Warlock level
 * @returns {number} - Slot level (1-5)
 */
export function getPactSlotLevel(level) {
  if (level < 1) return 0;
  if (level <= 2) return 1;
  if (level <= 4) return 2;
  if (level <= 6) return 3;
  if (level <= 8) return 4;
  return 5; // Level 9+
}

/**
 * Get number of Pact Magic slots by level
 * 
 * @param {number} level - Warlock level
 * @returns {number} - Number of slots (1-4)
 */
export function getPactSlotCount(level) {
  if (level < 1) return 0;
  if (level === 1) return 1;
  if (level <= 10) return 2;
  if (level <= 16) return 3;
  return 4; // Level 17+
}

/**
 * Get Pact Magic slot info
 * @param {number} level - Warlock level
 * @returns {Object} - { level: number, count: number }
 */
export function getPactSlotInfo(level) {
  return {
    level: getPactSlotLevel(level),
    count: getPactSlotCount(level)
  };
}

// ========================================================================
// ELDRITCH BLAST
// ========================================================================

/**
 * Get Eldritch Blast beam count by character level
 * Scales with character level (not class level) like other cantrips
 * 
 * @param {number} level - Character level
 * @returns {number} - Number of beams (1-4)
 */
export function getEldritchBlastBeams(level) {
  if (level < 1) return 0;
  if (level <= 4) return 1;
  if (level <= 10) return 2;
  if (level <= 16) return 3;
  return 4; // Level 17+
}

/**
 * Calculate Eldritch Blast damage formula
 * @param {number} level - Character level
 * @param {boolean} hasAgonizingBlast - Whether character has Agonizing Blast invocation
 * @param {number} chaMod - Charisma modifier
 * @returns {Object} - { beams, dicePerBeam, bonusPerBeam, formula }
 */
export function calculateEldritchBlastDamage(level, hasAgonizingBlast = false, chaMod = 0) {
  const beams = getEldritchBlastBeams(level);
  const dicePerBeam = '1d10';
  const bonusPerBeam = hasAgonizingBlast ? Math.max(0, chaMod) : 0;
  
  let formula = `${beams}×(${dicePerBeam}`;
  if (bonusPerBeam > 0) {
    formula += `+${bonusPerBeam}`;
  }
  formula += ')';
  
  return {
    beams,
    dicePerBeam,
    bonusPerBeam,
    formula,
    damageType: 'force',
    range: 120 // Default range, can be extended by Eldritch Spear
  };
}

// ========================================================================
// ELDRITCH INVOCATIONS
// ========================================================================

/**
 * Available Eldritch Invocations
 */
export const ELDRITCH_INVOCATIONS = {
  // Eldritch Blast Modifiers
  'agonizing-blast': {
    id: 'agonizing-blast',
    name: 'Agonizing Blast',
    description: 'Add CHA modifier to Eldritch Blast damage.',
    prerequisite: null,
    modifiesEldritchBlast: true,
    effect: 'addChaToDamage'
  },
  'repelling-blast': {
    id: 'repelling-blast',
    name: 'Repelling Blast',
    description: 'Push target 10ft on Eldritch Blast hit.',
    prerequisite: null,
    modifiesEldritchBlast: true,
    effect: 'push10ft'
  },
  'eldritch-spear': {
    id: 'eldritch-spear',
    name: 'Eldritch Spear',
    description: 'Eldritch Blast range becomes 300ft.',
    prerequisite: null,
    modifiesEldritchBlast: true,
    effect: 'range300ft'
  },
  'grasp-of-hadar': {
    id: 'grasp-of-hadar',
    name: 'Grasp of Hadar',
    description: 'Pull target 10ft toward you on Eldritch Blast hit (once per turn).',
    prerequisite: null,
    modifiesEldritchBlast: true,
    effect: 'pull10ft',
    oncePerTurn: true
  },
  'lance-of-lethargy': {
    id: 'lance-of-lethargy',
    name: 'Lance of Lethargy',
    description: 'Reduce target speed by 10ft on Eldritch Blast hit (once per turn).',
    prerequisite: null,
    modifiesEldritchBlast: true,
    effect: 'reduceSpeed10ft',
    oncePerTurn: true
  },
  
  // Defensive Invocations
  'armor-of-shadows': {
    id: 'armor-of-shadows',
    name: 'Armor of Shadows',
    description: 'Cast Mage Armor on yourself at will.',
    prerequisite: null,
    effect: 'atWillMageArmor'
  },
  'devils-sight': {
    id: 'devils-sight',
    name: "Devil's Sight",
    description: 'See normally in magical and nonmagical darkness to 120ft.',
    prerequisite: null,
    effect: 'darkvision120Magical'
  },
  'eldritch-mind': {
    id: 'eldritch-mind',
    name: 'Eldritch Mind',
    description: 'Advantage on Constitution saves for concentration.',
    prerequisite: null,
    effect: 'concentrationAdvantage'
  },
  'fiendish-vigor': {
    id: 'fiendish-vigor',
    name: 'Fiendish Vigor',
    description: 'Cast False Life on yourself at will as a 1st-level spell.',
    prerequisite: null,
    effect: 'atWillFalseLife'
  },
  
  // Pact-Specific (basic ones)
  'thirsting-blade': {
    id: 'thirsting-blade',
    name: 'Thirsting Blade',
    description: 'Attack twice with pact weapon.',
    prerequisite: 'pact-of-the-blade',
    levelRequired: 5,
    effect: 'extraAttack'
  },
  'lifedrinker': {
    id: 'lifedrinker',
    name: 'Lifedrinker',
    description: 'Pact weapon deals extra necrotic damage equal to CHA mod.',
    prerequisite: 'pact-of-the-blade',
    levelRequired: 12,
    effect: 'addChaNecrotic'
  },
  'voice-of-the-chain-master': {
    id: 'voice-of-the-chain-master',
    name: 'Voice of the Chain Master',
    description: 'Communicate telepathically with familiar and perceive through its senses.',
    prerequisite: 'pact-of-the-chain',
    effect: 'familiarTelepathy'
  },
  'book-of-ancient-secrets': {
    id: 'book-of-ancient-secrets',
    name: 'Book of Ancient Secrets',
    description: 'Inscribe rituals from any class into your Book of Shadows.',
    prerequisite: 'pact-of-the-tome',
    effect: 'ritualCasting'
  }
};

/**
 * Get number of invocations by level
 * @param {number} level - Warlock level
 * @returns {number} - Number of invocations
 */
export function getInvocationCount(level) {
  if (level < 1) return 0;
  if (level === 1) return 1;
  if (level <= 4) return 2;
  if (level <= 6) return 3;
  if (level <= 8) return 4;
  if (level <= 11) return 5;
  if (level <= 14) return 6;
  if (level <= 17) return 7;
  return 8; // Level 18+
}

/**
 * Check if character has a specific invocation
 * @param {Object} character - Character object
 * @param {string} invocationId - Invocation ID
 * @returns {boolean}
 */
export function hasInvocation(character, invocationId) {
  const invocations = character.invocations || character.warlockInvocations || [];
  return invocations.includes(invocationId) || 
         invocations.some(inv => inv?.id === invocationId || inv?.toLowerCase?.() === invocationId);
}

// ========================================================================
// MYSTIC ARCANUM (Level 11+)
// ========================================================================

/**
 * Get available Mystic Arcanum spell levels by Warlock level
 * @param {number} level - Warlock level
 * @returns {Array<number>} - Available spell levels (6-9)
 */
export function getMysticArcanumSlots(level) {
  const slots = [];
  if (level >= 11) slots.push(6);
  if (level >= 13) slots.push(7);
  if (level >= 15) slots.push(8);
  if (level >= 17) slots.push(9);
  return slots;
}

/**
 * Check if Mystic Arcanum is available at a specific level
 * @param {number} level - Warlock level
 * @param {number} spellLevel - Spell level to check
 * @returns {boolean}
 */
export function hasMysticArcanum(level, spellLevel) {
  return getMysticArcanumSlots(level).includes(spellLevel);
}

// ========================================================================
// PATRON-SPECIFIC FEATURES
// ========================================================================

/**
 * Calculate Healing Light pool size (Celestial Patron)
 * Pool = 1 + Warlock level d6 dice
 * 
 * @param {number} level - Warlock level
 * @returns {number} - Number of d6 dice in pool
 */
export function getHealingLightPool(level) {
  if (level < 3) return 0; // Patron feature at level 3
  return 1 + level;
}

/**
 * Calculate Dark One's Blessing temp HP (Fiend Patron)
 * Temp HP = CHA modifier + Warlock level
 * 
 * @param {Object} character - Character object
 * @returns {number} - Temp HP gained on kill
 */
export function calculateDarkOnesBlessing(character) {
  if (!character) return 0;
  
  const level = character.level || 1;
  if (level < 3) return 0; // Patron feature at level 3
  
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  return Math.max(1, chaMod + level);
}

/**
 * Check if Fey Presence is available (Archfey Patron)
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseFeyPresence(character, turnState) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = character.level || 1;
  if (level < 3) return { canUse: false, reason: 'Requires level 3' };
  
  const patron = getPatron(character);
  if (patron !== 'archfey') return { canUse: false, reason: 'Requires Archfey patron' };
  
  const feyPresence = character.feyPresence || character.classResources?.feyPresence;
  if (feyPresence?.used) {
    return { canUse: false, reason: 'Already used (recharge on short rest)' };
  }
  
  if (turnState?.actionUsed) {
    return { canUse: false, reason: 'Action already used' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if Entropic Ward is available (Great Old One Patron)
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseEntropicWard(character, turnState) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = character.level || 1;
  if (level < 6) return { canUse: false, reason: 'Requires level 6' };
  
  const patron = getPatron(character);
  if (patron !== 'great-old-one' && patron !== 'greatoldone' && patron !== 'goo') {
    return { canUse: false, reason: 'Requires Great Old One patron' };
  }
  
  const entropicWard = character.entropicWard || character.classResources?.entropicWard;
  if (entropicWard?.used) {
    return { canUse: false, reason: 'Already used (recharge on short rest)' };
  }
  
  if (turnState?.reactionUsed) {
    return { canUse: false, reason: 'Reaction already used' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if Healing Light is available (Celestial Patron)
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null, poolRemaining: number }
 */
export function canUseHealingLight(character, turnState) {
  if (!character) return { canUse: false, reason: 'No character', poolRemaining: 0 };
  
  const level = character.level || 1;
  if (level < 3) return { canUse: false, reason: 'Requires level 3', poolRemaining: 0 };
  
  const patron = getPatron(character);
  if (patron !== 'celestial') {
    return { canUse: false, reason: 'Requires Celestial patron', poolRemaining: 0 };
  }
  
  const healingLight = character.healingLight || character.classResources?.healingLight;
  const current = healingLight?.pool?.current ?? getHealingLightPool(level);
  
  if (current < 1) {
    return { canUse: false, reason: 'No dice remaining in pool', poolRemaining: 0 };
  }
  
  if (turnState?.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used', poolRemaining: current };
  }
  
  return { canUse: true, reason: null, poolRemaining: current };
}

// ========================================================================
// MAGICAL CUNNING
// ========================================================================

/**
 * Check if Magical Cunning is available
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null, slotsToRestore: number }
 */
export function canUseMagicalCunning(character) {
  if (!character) return { canUse: false, reason: 'No character', slotsToRestore: 0 };
  
  const level = character.level || 1;
  if (level < 2) return { canUse: false, reason: 'Requires level 2', slotsToRestore: 0 };
  
  const magicalCunning = character.magicalCunning || character.classResources?.magicalCunning;
  if (magicalCunning?.used) {
    return { canUse: false, reason: 'Already used (recharge on long rest)', slotsToRestore: 0 };
  }
  
  const maxSlots = getPactSlotCount(level);
  // Level 20: Eldritch Master restores ALL slots
  const slotsToRestore = level >= 20 ? maxSlots : Math.ceil(maxSlots / 2);
  
  return { canUse: true, reason: null, slotsToRestore };
}

// ========================================================================
// HEX SPELL TRACKING
// ========================================================================

/**
 * Get Hex spell info
 * @param {Object} character - Character object
 * @returns {Object} - { active: boolean, targetId, ability, concentration }
 */
export function getHexInfo(character) {
  if (!character) return { active: false, targetId: null, ability: null, concentration: false };
  
  const hexTarget = character.hexTarget || character.classResources?.hexTarget;
  const hexAbility = character.hexAbility || character.classResources?.hexAbility;
  
  return {
    active: !!hexTarget,
    targetId: hexTarget,
    ability: hexAbility,
    concentration: true
  };
}

// ========================================================================
// PATRON DETECTION
// ========================================================================

/**
 * Get character's patron (subclass)
 * @param {Object} character - Character object
 * @returns {string|null} - Patron ID
 */
export function getPatron(character) {
  if (!character) return null;
  
  const subclass = character.subclass?.toLowerCase?.() || 
                   character.patron?.toLowerCase?.() || '';
  
  if (subclass.includes('archfey') || subclass.includes('fey')) return 'archfey';
  if (subclass.includes('celestial')) return 'celestial';
  if (subclass.includes('fiend')) return 'fiend';
  if (subclass.includes('great old one') || subclass.includes('goo') || subclass.includes('greatoldone')) return 'great-old-one';
  
  return null;
}

/**
 * Patron subclass definitions
 */
export const WARLOCK_PATRONS = {
  'archfey': {
    id: 'archfey',
    name: 'The Archfey',
    description: 'Your patron is a lord or lady of the fey, a being of immense power.',
    features: {
      3: [{
        id: 'fey-presence',
        name: 'Fey Presence',
        description: 'Charm or frighten creatures in a 10ft cube (WIS save). 1/short rest.',
        actionType: 'action',
        uses: { max: 1, current: 1, resetOn: 'short rest' }
      }],
      6: [{
        id: 'misty-escape',
        name: 'Misty Escape',
        description: 'When damaged, use reaction to turn invisible and teleport 60ft. 1/short rest.',
        actionType: 'reaction',
        uses: { max: 1, current: 1, resetOn: 'short rest' }
      }],
      10: [{
        id: 'beguiling-defenses',
        name: 'Beguiling Defenses',
        description: 'Immune to being charmed. Redirect charm attempts back at attacker.',
        actionType: 'passive'
      }],
      14: [{
        id: 'bewitching-magic',
        name: 'Bewitching Magic',
        description: 'Once per long rest, one creature auto-fails save vs charm/frighten.',
        actionType: 'passive',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }]
    },
    color: '#50c878' // Fey green
  },
  'celestial': {
    id: 'celestial',
    name: 'The Celestial',
    description: 'Your patron is a powerful being of the Upper Planes.',
    features: {
      3: [{
        id: 'healing-light',
        name: 'Healing Light',
        description: 'Bonus action heal using d6 pool. Pool = 1 + level.',
        actionType: 'bonus'
      }],
      6: [{
        id: 'radiant-soul',
        name: 'Radiant Soul',
        description: 'Resistance to radiant damage. Add CHA to radiant/fire damage.',
        actionType: 'passive'
      }],
      10: [{
        id: 'celestial-resilience',
        name: 'Celestial Resilience',
        description: 'Gain temp HP when finishing a short/long rest. You and up to 5 allies.',
        actionType: 'passive'
      }],
      14: [{
        id: 'searing-vengeance',
        name: 'Searing Vengeance',
        description: 'When making death saves, can spring back with half HP and blind/damage enemies.',
        actionType: 'reaction'
      }]
    },
    color: '#ffd700' // Celestial gold
  },
  'fiend': {
    id: 'fiend',
    name: 'The Fiend',
    description: 'You have made a pact with a fiend from the lower planes of existence.',
    features: {
      3: [{
        id: 'dark-ones-blessing',
        name: "Dark One's Blessing",
        description: 'Gain temp HP (CHA mod + level) when reducing a hostile to 0 HP.',
        actionType: 'passive'
      }],
      6: [{
        id: 'dark-ones-own-luck',
        name: "Dark One's Own Luck",
        description: 'Add d10 to ability check or saving throw. 1/short rest.',
        actionType: 'free',
        uses: { max: 1, current: 1, resetOn: 'short rest' }
      }],
      10: [{
        id: 'fiendish-resilience',
        name: 'Fiendish Resilience',
        description: 'Choose one damage type to resist (changes on short/long rest).',
        actionType: 'passive'
      }],
      14: [{
        id: 'hurl-through-hell',
        name: 'Hurl Through Hell',
        description: 'On hit, banish target. When they return, take 10d10 psychic. 1/long rest.',
        actionType: 'free',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }]
    },
    color: '#ff4500' // Fiend orange-red
  },
  'great-old-one': {
    id: 'great-old-one',
    name: 'The Great Old One',
    description: 'Your patron is a mysterious entity from the Far Realm.',
    features: {
      3: [{
        id: 'awakened-mind',
        name: 'Awakened Mind',
        description: 'Telepathy 30ft with any creature that shares a language.',
        actionType: 'passive'
      }],
      6: [{
        id: 'entropic-ward',
        name: 'Entropic Ward',
        description: 'Reaction: impose disadvantage on attack. If miss, gain advantage on next attack.',
        actionType: 'reaction',
        uses: { max: 1, current: 1, resetOn: 'short rest' }
      }],
      10: [{
        id: 'thought-shield',
        name: 'Thought Shield',
        description: 'Resist psychic damage. Thoughts cannot be read.',
        actionType: 'passive'
      }],
      14: [{
        id: 'create-thrall',
        name: 'Create Thrall',
        description: 'Touch an incapacitated humanoid to charm them permanently.',
        actionType: 'action'
      }]
    },
    color: '#9932cc' // GOO purple
  }
};

// ========================================================================
// RESOURCE INITIALIZATION & RESET
// ========================================================================

/**
 * Initialize Warlock resources for a character
 * @param {Object} character - Character object
 * @returns {Object} - Warlock-specific resources
 */
export function initializeWarlockResources(character) {
  const level = character?.level || 1;
  const patron = getPatron(character);
  
  const resources = {
    pactMagicSlots: {
      level: getPactSlotLevel(level),
      max: getPactSlotCount(level),
      current: getPactSlotCount(level),
      reset: 'shortRest'
    },
    invocations: character.invocations || [],
    magicalCunning: {
      used: false,
      reset: 'longRest'
    },
    mysticArcanum: {},
    hexTarget: null,
    hexAbility: null
  };
  
  // Initialize Mystic Arcanum (Level 11+)
  getMysticArcanumSlots(level).forEach(spellLevel => {
    resources.mysticArcanum[spellLevel] = {
      spell: null,
      used: false
    };
  });
  
  // Patron-specific resources
  if (patron === 'celestial') {
    resources.healingLight = {
      pool: {
        max: getHealingLightPool(level),
        current: getHealingLightPool(level)
      }
    };
  }
  
  if (patron === 'archfey') {
    resources.feyPresence = {
      used: false,
      reset: 'shortRest'
    };
  }
  
  if (patron === 'great-old-one' && level >= 6) {
    resources.entropicWard = {
      used: false,
      reset: 'shortRest',
      hasAdvantage: false
    };
  }
  
  return resources;
}

/**
 * Reset Warlock resources on short rest
 * @param {Object} character - Character object
 * @returns {Object} - Updated resources
 */
export function resetWarlockResourcesOnShortRest(character) {
  const level = character?.level || 1;
  const patron = getPatron(character);
  
  const updates = {
    pactMagicSlots: {
      ...character.pactMagicSlots,
      current: getPactSlotCount(level)
    }
  };
  
  // Reset patron abilities that recharge on short rest
  if (patron === 'archfey') {
    updates.feyPresence = { used: false, reset: 'shortRest' };
  }
  
  if (patron === 'great-old-one' && level >= 6) {
    updates.entropicWard = { used: false, reset: 'shortRest', hasAdvantage: false };
  }
  
  if (patron === 'fiend' && level >= 6) {
    updates.darkOnesOwnLuck = { used: false, reset: 'shortRest' };
  }
  
  return updates;
}

/**
 * Reset Warlock resources on long rest
 * @param {Object} character - Character object
 * @returns {Object} - Updated resources
 */
export function resetWarlockResourcesOnLongRest(character) {
  const level = character?.level || 1;
  const patron = getPatron(character);
  
  // Include all short rest resets
  const updates = resetWarlockResourcesOnShortRest(character);
  
  // Reset Magical Cunning
  updates.magicalCunning = { used: false, reset: 'longRest' };
  
  // Reset Mystic Arcanum
  const arcanumSlots = getMysticArcanumSlots(level);
  if (arcanumSlots.length > 0) {
    updates.mysticArcanum = {};
    arcanumSlots.forEach(spellLevel => {
      updates.mysticArcanum[spellLevel] = {
        spell: character.mysticArcanum?.[spellLevel]?.spell || null,
        used: false
      };
    });
  }
  
  // Reset Celestial Healing Light pool
  if (patron === 'celestial') {
    updates.healingLight = {
      pool: {
        max: getHealingLightPool(level),
        current: getHealingLightPool(level)
      }
    };
  }
  
  return updates;
}

// ========================================================================
// SPELL SAVE DC
// ========================================================================

/**
 * Calculate Warlock spell save DC
 * DC = 8 + Proficiency + CHA modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Spell save DC
 */
export function getWarlockSpellDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  return 8 + profBonus + chaMod;
}

/**
 * Calculate Warlock spell attack bonus
 * Bonus = Proficiency + CHA modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Spell attack bonus
 */
export function getWarlockSpellAttackBonus(character) {
  if (!character) return 0;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  return profBonus + chaMod;
}

// ========================================================================
// FEATURE GENERATION
// ========================================================================

/**
 * Get all Warlock features for a given level
 * @param {number} level - Warlock level
 * @param {string} patron - Patron ID
 * @returns {Array} - Array of feature objects
 */
export function getWarlockFeaturesForLevel(level, patron = null) {
  const features = [];
  
  // Level 1: Pact Magic
  if (level >= 1) {
    const slotInfo = getPactSlotInfo(level);
    features.push({
      id: 'pact-magic',
      name: 'Pact Magic',
      description: `${slotInfo.count} Pact slot(s) at ${slotInfo.level}${getOrdinal(slotInfo.level)} level. Recover on short rest.`,
      level: 1,
      actionType: 'passive'
    });
    features.push({
      id: 'eldritch-invocations',
      name: 'Eldritch Invocations',
      description: `You know ${getInvocationCount(level)} invocations.`,
      level: 1,
      actionType: 'passive'
    });
  }
  
  // Level 2: Magical Cunning
  if (level >= 2) {
    features.push({
      id: 'magical-cunning',
      name: 'Magical Cunning',
      description: `1 minute ritual to regain ${level >= 20 ? 'all' : 'half'} Pact slots. 1/long rest.`,
      level: 2,
      actionType: 'ritual',
      uses: { max: 1, current: 1, resetOn: 'long rest' }
    });
  }
  
  // Level 9: Contact Patron
  if (level >= 9) {
    features.push({
      id: 'contact-patron',
      name: 'Contact Patron',
      description: 'Contact Other Plane always prepared. Auto-succeed save 1/long rest.',
      level: 9,
      actionType: 'passive'
    });
  }
  
  // Level 11+: Mystic Arcanum
  const arcanumSlots = getMysticArcanumSlots(level);
  if (arcanumSlots.length > 0) {
    features.push({
      id: 'mystic-arcanum',
      name: 'Mystic Arcanum',
      description: `Cast ${arcanumSlots.map(l => l + getOrdinal(l)).join(', ')} level spell(s) 1/long rest each.`,
      level: 11,
      actionType: 'special'
    });
  }
  
  // Level 20: Eldritch Master
  if (level >= 20) {
    features.push({
      id: 'eldritch-master',
      name: 'Eldritch Master',
      description: 'Magical Cunning now restores all Pact slots.',
      level: 20,
      actionType: 'passive'
    });
  }
  
  // Add patron features
  if (patron && WARLOCK_PATRONS[patron]) {
    const patronData = WARLOCK_PATRONS[patron];
    Object.entries(patronData.features).forEach(([featureLevel, featureList]) => {
      if (level >= parseInt(featureLevel)) {
        features.push(...featureList);
      }
    });
  }
  
  return features;
}

// Helper function for ordinal suffixes
function getOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

// ========================================================================
// DEFAULT EXPORT
// ========================================================================

export default {
  // Pact Magic
  getPactSlotLevel,
  getPactSlotCount,
  getPactSlotInfo,
  // Eldritch Blast
  getEldritchBlastBeams,
  calculateEldritchBlastDamage,
  // Invocations
  ELDRITCH_INVOCATIONS,
  getInvocationCount,
  hasInvocation,
  // Mystic Arcanum
  getMysticArcanumSlots,
  hasMysticArcanum,
  // Patron Features
  getHealingLightPool,
  calculateDarkOnesBlessing,
  canUseFeyPresence,
  canUseEntropicWard,
  canUseHealingLight,
  // Magical Cunning
  canUseMagicalCunning,
  // Hex
  getHexInfo,
  // Patron Detection
  getPatron,
  WARLOCK_PATRONS,
  // Resource Management
  initializeWarlockResources,
  resetWarlockResourcesOnShortRest,
  resetWarlockResourcesOnLongRest,
  // Spell DC
  getWarlockSpellDC,
  getWarlockSpellAttackBonus,
  // Features
  getWarlockFeaturesForLevel
};
