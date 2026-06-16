/**
 * Bard Utilities - XPHB 2024 Rules
 * Handles Bardic Inspiration, Font of Inspiration, Jack of All Trades, Expertise, and Subclass features
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// ========================================================================
// BARDIC INSPIRATION DIE
// ========================================================================

/**
 * Get Bard level from character
 * @param {Object} character - Character object
 * @returns {number} - Bard level
 */
export function getBardLevel(character) {
  if (!character) return 0;
  const className = (character.class || '').toLowerCase();
  if (className === 'bard') {
    return character.level || 1;
  }
  // Multiclass: check classLevels
  return character.classLevels?.bard || 0;
}

/**
 * Get Bardic Inspiration die size by level
 * @param {number} level - Bard level
 * @returns {string} - Die size ('d6', 'd8', 'd10', 'd12')
 */
export function getBardicInspirationDie(level) {
  if (level >= 15) return 'd12';
  if (level >= 10) return 'd10';
  if (level >= 5) return 'd8';
  return 'd6';
}

/**
 * Get max Bardic Inspiration uses (CHA modifier, min 1)
 * @param {Object} character - Character object
 * @returns {number} - Max uses
 */
export function getBardicInspirationUses(character) {
  if (!character) return 1;
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  return Math.max(1, chaMod);
}

/**
 * Check if character has Bardic Inspiration uses available
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasBardicInspiration(character) {
  if (!character) return false;
  const bardicInspiration = character.bardicInspiration || character.classResources?.bardicInspiration;
  return (bardicInspiration?.uses?.current ?? getBardicInspirationUses(character)) > 0;
}

/**
 * Check if character can give Bardic Inspiration
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canGiveBardicInspiration(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 1) return { canUse: false, reason: 'Requires Bard level 1' };
  
  const bardicInspiration = character.bardicInspiration || character.classResources?.bardicInspiration || {};
  const uses = bardicInspiration.uses || { max: getBardicInspirationUses(character), current: getBardicInspirationUses(character) };
  
  if (uses.current <= 0) {
    return { canUse: false, reason: 'No Bardic Inspiration uses remaining' };
  }
  
  if (turnState.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// FONT OF INSPIRATION (Level 5+)
// ========================================================================

/**
 * Check if character has Font of Inspiration
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasFontOfInspiration(character) {
  if (!character) return false;
  return getBardLevel(character) >= 5;
}

/**
 * Check if character can convert spell slot to Bardic Inspiration use
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseFontOfInspiration(character) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 5) return { canUse: false, reason: 'Requires level 5' };
  
  // Check if character has any spell slots
  const spellSlots = character.spellSlots || character.spellcasting?.slots || {};
  let hasSlot = false;
  for (let i = 1; i <= 9; i++) {
    const slotKey = `level${i}`;
    const current = spellSlots[slotKey]?.current ?? spellSlots[slotKey] ?? 0;
    if (current > 0) {
      hasSlot = true;
      break;
    }
  }
  
  if (!hasSlot) {
    return { canUse: false, reason: 'No spell slots available' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// COUNTERCHARM (Level 7+)
// ========================================================================

/**
 * Check if character has Countercharm
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasCountercharm(character) {
  if (!character) return false;
  return getBardLevel(character) >= 7;
}

/**
 * Check if character can use Countercharm reaction
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseCountercharm(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 7) return { canUse: false, reason: 'Requires level 7' };
  
  if (turnState.reactionUsed) {
    return { canUse: false, reason: 'Reaction already used' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// MAGICAL SECRETS (Level 10+)
// ========================================================================

/**
 * Check if character has Magical Secrets
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasMagicalSecrets(character) {
  if (!character) return false;
  return getBardLevel(character) >= 10;
}

// ========================================================================
// SUPERIOR INSPIRATION (Level 18+)
// ========================================================================

/**
 * Check if character has Superior Inspiration
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasSuperiorInspiration(character) {
  if (!character) return false;
  return getBardLevel(character) >= 18;
}

// ========================================================================
// JACK OF ALL TRADES
// ========================================================================

/**
 * Get Jack of All Trades bonus (half proficiency for non-proficient checks)
 * @param {Object} character - Character object
 * @returns {number} - Bonus to non-proficient ability checks
 */
export function getJackOfAllTradesBonus(character) {
  if (!character) return 0;
  
  const level = getBardLevel(character);
  if (level < 2) return 0;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  return Math.floor(profBonus / 2);
}

// ========================================================================
// EXPERTISE
// ========================================================================

/**
 * Get character's expertise skills
 * @param {Object} character - Character object
 * @returns {Array} - List of expertise skill keys
 */
export function getExpertiseSkills(character) {
  if (!character) return [];
  return character.expertise || character.classResources?.expertise || [];
}

// ========================================================================
// SUBCLASS DETECTION
// ========================================================================

/**
 * Get character's Bard College (subclass)
 * @param {Object} character - Character object
 * @returns {string|null} - Subclass ID ('dance', 'glamour', 'lore', 'valor')
 */
export function getSubclass(character) {
  if (!character) return null;
  
  const subclass = (character.subclass || character.bardCollege || '').toLowerCase();
  
  if (subclass.includes('dance')) return 'dance';
  if (subclass.includes('glamour')) return 'glamour';
  if (subclass.includes('lore')) return 'lore';
  if (subclass.includes('valor')) return 'valor';
  
  return null;
}

// ========================================================================
// SUBCLASS FEATURES
// ========================================================================

/**
 * Bard College subclass definitions
 */
export const BARD_SUBCLASSES = {
  'dance': {
    id: 'dance',
    name: 'College of Dance',
    description: 'You use graceful steps and inspiring movement in battle.',
    color: '#9b59b6', // Purple/graceful
    features: {
      3: [{
        id: 'dancing-steps',
        name: 'Dancing Steps',
        description: 'Bonus action: One ally within 30ft can move half speed without opportunity attacks.',
        actionType: 'bonus'
      }],
      6: [{
        id: 'leading-evasion',
        name: 'Leading Evasion',
        description: 'Take Dodge action as bonus action. One ally within 5ft can take Disengage.',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'short rest' }
      }],
      14: [{
        id: 'tandem-footwork',
        name: 'Tandem Footwork',
        description: 'When you take Dodge, up to CHA mod allies within 30ft gain half cover.',
        actionType: 'passive'
      }]
    }
  },
  'glamour': {
    id: 'glamour',
    name: 'College of Glamour',
    description: 'Your magic draws from the fey realm of beauty and enchantment.',
    color: '#f39c12', // Gold/glamorous
    features: {
      3: [{
        id: 'mantle-of-inspiration',
        name: 'Mantle of Inspiration',
        description: 'Bonus action, use Bardic Inspiration: Up to CHA mod allies gain 2×level temp HP and can move half speed without OA.',
        actionType: 'bonus'
      }],
      6: [{
        id: 'mantle-of-majesty',
        name: 'Mantle of Majesty',
        description: 'Bonus action: Cast Command as bonus action for 1 minute. 1/Long Rest.',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }],
      14: [{
        id: 'unbreakable-majesty',
        name: 'Unbreakable Majesty',
        description: 'Bonus action: For 1 minute, attacks against you have disadvantage unless attacker succeeds CHA save. 1/Short Rest.',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'short rest' }
      }]
    }
  },
  'lore': {
    id: 'lore',
    name: 'College of Lore',
    description: 'You collect knowledge from every source and use it to cut foes down.',
    color: '#3498db', // Blue/scholarly
    features: {
      3: [{
        id: 'cutting-words',
        name: 'Cutting Words',
        description: 'Reaction: When enemy within 60ft makes attack/ability/damage roll, subtract Bardic Inspiration die from result.',
        actionType: 'reaction'
      }],
      6: [{
        id: 'additional-magical-secrets',
        name: 'Additional Magical Secrets',
        description: 'Learn 2 spells from any class spell list.',
        actionType: 'passive'
      }],
      14: [{
        id: 'peerless-skill',
        name: 'Peerless Skill',
        description: 'When you make an ability check, you can add a Bardic Inspiration die to the roll.',
        actionType: 'passive'
      }]
    }
  },
  'valor': {
    id: 'valor',
    name: 'College of Valor',
    description: 'You are a warrior-poet who inspires courage on the battlefield.',
    color: '#c0392b', // Red/martial
    features: {
      3: [{
        id: 'bonus-proficiencies',
        name: 'Bonus Proficiencies',
        description: 'Gain proficiency with medium armor, shields, and martial weapons.',
        actionType: 'passive'
      }, {
        id: 'combat-inspiration',
        name: 'Combat Inspiration',
        description: 'Ally can add Bardic Inspiration die to weapon damage or AC against an attack.',
        actionType: 'passive'
      }],
      6: [{
        id: 'extra-attack',
        name: 'Extra Attack',
        description: 'Attack twice when you take the Attack action.',
        actionType: 'passive'
      }],
      14: [{
        id: 'battle-magic',
        name: 'Battle Magic',
        description: 'When you cast a spell with your action, you can make one weapon attack as a bonus action.',
        actionType: 'bonus'
      }]
    }
  }
};

// ========================================================================
// SUBCLASS-SPECIFIC CHECKS
// ========================================================================

/**
 * Check if character can use Cutting Words (Lore subclass)
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseCuttingWords(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 3) return { canUse: false, reason: 'Requires level 3' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'lore') return { canUse: false, reason: 'Requires College of Lore' };
  
  // Uses Bardic Inspiration
  if (!hasBardicInspiration(character)) {
    return { canUse: false, reason: 'No Bardic Inspiration uses remaining' };
  }
  
  if (turnState.reactionUsed) {
    return { canUse: false, reason: 'Reaction already used' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if character can use Mantle of Inspiration (Glamour subclass)
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseMantleOfInspiration(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 3) return { canUse: false, reason: 'Requires level 3' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'glamour') return { canUse: false, reason: 'Requires College of Glamour' };
  
  // Uses Bardic Inspiration
  if (!hasBardicInspiration(character)) {
    return { canUse: false, reason: 'No Bardic Inspiration uses remaining' };
  }
  
  if (turnState.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if character can use Mantle of Majesty (Glamour L6+)
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseMantleOfMajesty(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 6) return { canUse: false, reason: 'Requires level 6' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'glamour') return { canUse: false, reason: 'Requires College of Glamour' };
  
  const glamour = character.glamour || character.classResources?.glamour || {};
  if (glamour.mantleOfMajesty?.used) {
    return { canUse: false, reason: 'Already used (Long Rest)' };
  }
  
  if (turnState.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if character can use Dancing Steps (Dance subclass)
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseDancingSteps(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 3) return { canUse: false, reason: 'Requires level 3' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'dance') return { canUse: false, reason: 'Requires College of Dance' };
  
  const dance = character.dance || character.classResources?.dance || {};
  if (dance.dancingStepsUsed) {
    return { canUse: false, reason: 'Already used this turn' };
  }
  
  if (turnState.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if character can use Leading Evasion (Dance L6+)
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseLeadingEvasion(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 6) return { canUse: false, reason: 'Requires level 6' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'dance') return { canUse: false, reason: 'Requires College of Dance' };
  
  const dance = character.dance || character.classResources?.dance || {};
  if (dance.leadingEvasion?.used) {
    return { canUse: false, reason: 'Already used (Short Rest)' };
  }
  
  if (turnState.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if character has Extra Attack (Valor L6+)
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasExtraAttack(character) {
  if (!character) return false;
  
  const level = getBardLevel(character);
  if (level < 6) return false;
  
  const subclass = getSubclass(character);
  return subclass === 'valor';
}

/**
 * Check if character can use Battle Magic (Valor L14+)
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseBattleMagic(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 14) return { canUse: false, reason: 'Requires level 14' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'valor') return { canUse: false, reason: 'Requires College of Valor' };
  
  if (!turnState.spellCastThisTurn) {
    return { canUse: false, reason: 'Must cast a spell first' };
  }
  
  if (turnState.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if character can use Peerless Skill (Lore L14+)
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUsePeerlessSkill(character) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 14) return { canUse: false, reason: 'Requires level 14' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'lore') return { canUse: false, reason: 'Requires College of Lore' };
  
  // Uses Bardic Inspiration
  if (!hasBardicInspiration(character)) {
    return { canUse: false, reason: 'No Bardic Inspiration uses remaining' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if character can use Unbreakable Majesty (Glamour L14+)
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseUnbreakableMajesty(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getBardLevel(character);
  if (level < 14) return { canUse: false, reason: 'Requires level 14' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'glamour') return { canUse: false, reason: 'Requires College of Glamour' };
  
  const glamour = character.glamour || character.classResources?.glamour || {};
  if (glamour.unbreakableMajesty?.used) {
    return { canUse: false, reason: 'Already used (Short Rest)' };
  }
  
  if (turnState.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// INSPIRED ALLIES TRACKING
// ========================================================================

/**
 * Get list of allies with Bardic Inspiration from this Bard
 * @param {Object} character - Bard character object
 * @param {Object} allCharacters - Map of all characters
 * @returns {Array} - List of inspired ally objects
 */
export function getInspiredAllies(character, allCharacters) {
  if (!character || !allCharacters) return [];
  
  const inspiredAllies = [];
  const now = Date.now();
  
  // Iterate through all characters to find those with inspiration from this bard
  const iterate = allCharacters instanceof Map ? allCharacters.values() : Object.values(allCharacters);
  
  for (const ally of iterate) {
    if (ally.id === character.id) continue; // Skip the bard
    
    const inspiration = ally.bardicInspirationReceived || ally.classResources?.bardicInspirationReceived;
    if (inspiration && inspiration.grantedBy === character.id) {
      // Check if expired
      if (!inspiration.expiresAt || inspiration.expiresAt > now) {
        inspiredAllies.push({
          id: ally.id,
          name: ally.name,
          die: inspiration.die,
          expiresAt: inspiration.expiresAt
        });
      }
    }
  }
  
  return inspiredAllies;
}

// ========================================================================
// RESOURCE INITIALIZATION & RESET
// ========================================================================

/**
 * Initialize Bard resources for a character
 * @param {Object} character - Character object
 * @returns {Object} - Bard-specific resources
 */
export function initializeBardResources(character) {
  const level = getBardLevel(character);
  const subclass = getSubclass(character);
  const chaScore = getTotalAbilityScore(character?.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  const maxUses = Math.max(1, chaMod);
  const die = getBardicInspirationDie(level);
  
  const resources = {
    bardicInspiration: {
      die,
      uses: { 
        max: maxUses, 
        current: maxUses,
        reset: level >= 5 ? 'shortRest' : 'longRest'
      }
    },
    jackOfAllTrades: level >= 2,
    expertise: character.expertise || []
  };
  
  // Level 5+: Font of Inspiration
  if (level >= 5) {
    resources.fontOfInspiration = {
      shortRestRegain: true
    };
  }
  
  // Level 7+: Countercharm
  if (level >= 7) {
    resources.countercharm = true;
  }
  
  // Level 10+: Magical Secrets
  if (level >= 10) {
    resources.magicalSecrets = true;
  }
  
  // Level 18+: Superior Inspiration
  if (level >= 18) {
    resources.superiorInspiration = true;
  }
  
  // Subclass-specific resources
  if (subclass === 'dance') {
    resources.dance = {
      dancingStepsUsed: false,
      leadingEvasion: level >= 6 ? { used: false, reset: 'shortRest' } : null
    };
  }
  
  if (subclass === 'glamour') {
    resources.glamour = {
      mantleOfInspiration: true,
      mantleOfMajesty: level >= 6 ? { used: false, active: false, reset: 'longRest' } : null,
      unbreakableMajesty: level >= 14 ? { used: false, reset: 'shortRest' } : null
    };
  }
  
  if (subclass === 'lore') {
    resources.lore = {
      cuttingWords: true,
      additionalMagicalSecrets: level >= 6,
      peerlessSkill: level >= 14
    };
  }
  
  if (subclass === 'valor') {
    resources.valor = {
      bonusProficiencies: true,
      combatInspiration: true,
      extraAttack: level >= 6,
      battleMagic: level >= 14
    };
  }
  
  return resources;
}

/**
 * Reset Bard resources on short rest
 * @param {Object} character - Character object
 * @returns {Object} - Updated resources
 */
export function resetBardResourcesOnShortRest(character) {
  const level = getBardLevel(character);
  const subclass = getSubclass(character);
  const chaScore = getTotalAbilityScore(character?.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  const updates = {};
  
  // Font of Inspiration (L5+): Regain all uses on short rest
  if (level >= 5) {
    const maxUses = Math.max(1, chaMod);
    const die = getBardicInspirationDie(level);
    updates.bardicInspiration = {
      die,
      uses: { max: maxUses, current: maxUses, reset: 'shortRest' }
    };
  }
  
  // Subclass resets
  if (subclass === 'dance') {
    updates.dance = {
      dancingStepsUsed: false
    };
    if (level >= 6) {
      updates.dance.leadingEvasion = { used: false, reset: 'shortRest' };
    }
  }
  
  if (subclass === 'glamour' && level >= 14) {
    updates.glamour = {
      ...(character.glamour || {}),
      unbreakableMajesty: { used: false, reset: 'shortRest' }
    };
  }
  
  return updates;
}

/**
 * Reset Bard resources on long rest
 * @param {Object} character - Character object
 * @returns {Object} - Updated resources
 */
export function resetBardResourcesOnLongRest(character) {
  const level = getBardLevel(character);
  const subclass = getSubclass(character);
  const chaScore = getTotalAbilityScore(character?.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  // Include short rest resets
  const updates = resetBardResourcesOnShortRest(character);
  
  // Always reset Bardic Inspiration on long rest
  const maxUses = Math.max(1, chaMod);
  const die = getBardicInspirationDie(level);
  updates.bardicInspiration = {
    die,
    uses: { max: maxUses, current: maxUses, reset: level >= 5 ? 'shortRest' : 'longRest' }
  };
  
  // Subclass resets
  if (subclass === 'glamour') {
    updates.glamour = {
      mantleOfInspiration: true,
      mantleOfMajesty: level >= 6 ? { used: false, active: false, reset: 'longRest' } : null,
      unbreakableMajesty: level >= 14 ? { used: false, reset: 'shortRest' } : null
    };
  }
  
  return updates;
}

// ========================================================================
// SPELL DC & ATTACK BONUS
// ========================================================================

/**
 * Calculate Bard spell save DC
 * DC = 8 + Proficiency + CHA modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Spell save DC
 */
export function getBardSpellDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  return 8 + profBonus + chaMod;
}

/**
 * Calculate Bard spell attack bonus
 * Bonus = Proficiency + CHA modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Spell attack bonus
 */
export function getBardSpellAttackBonus(character) {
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
 * Get all Bard features for a given level
 * @param {number} level - Bard level
 * @param {string} subclass - Subclass ID
 * @returns {Array} - Array of feature objects
 */
export function getBardFeaturesForLevel(level, subclass = null) {
  const features = [];
  
  // Level 1: Bardic Inspiration
  if (level >= 1) {
    features.push({
      id: 'bardic-inspiration',
      name: 'Bardic Inspiration',
      description: `Bonus action: Give ally within 60ft a ${getBardicInspirationDie(level)} to add to a d20 roll. CHA mod uses/rest.`,
      level: 1,
      actionType: 'bonus',
      uses: { max: 'CHA mod', resetOn: level >= 5 ? 'short rest' : 'long rest' }
    });
  }
  
  // Level 2: Jack of All Trades, Expertise
  if (level >= 2) {
    features.push({
      id: 'jack-of-all-trades',
      name: 'Jack of All Trades',
      description: 'Add half proficiency bonus to non-proficient ability checks.',
      level: 2,
      actionType: 'passive'
    });
    features.push({
      id: 'expertise',
      name: 'Expertise',
      description: 'Double proficiency bonus for 2 skills.',
      level: 2,
      actionType: 'passive'
    });
  }
  
  // Level 5: Font of Inspiration
  if (level >= 5) {
    features.push({
      id: 'font-of-inspiration',
      name: 'Font of Inspiration',
      description: 'Regain Bardic Inspiration on Short Rest. Can spend spell slot to regain 1 use.',
      level: 5,
      actionType: 'passive'
    });
  }
  
  // Level 7: Countercharm
  if (level >= 7) {
    features.push({
      id: 'countercharm',
      name: 'Countercharm',
      description: 'Reaction: When ally within 30ft fails save vs charm/frighten, they reroll with Advantage.',
      level: 7,
      actionType: 'reaction'
    });
  }
  
  // Level 9: Expertise x2
  if (level >= 9) {
    features.push({
      id: 'expertise-2',
      name: 'Expertise (Additional)',
      description: 'Double proficiency bonus for 2 more skills.',
      level: 9,
      actionType: 'passive'
    });
  }
  
  // Level 10: Magical Secrets
  if (level >= 10) {
    features.push({
      id: 'magical-secrets',
      name: 'Magical Secrets',
      description: 'Learn 2 spells from any class spell list.',
      level: 10,
      actionType: 'passive'
    });
  }
  
  // Level 18: Superior Inspiration
  if (level >= 18) {
    features.push({
      id: 'superior-inspiration',
      name: 'Superior Inspiration',
      description: 'If you have 0 Bardic Inspiration uses when rolling initiative, regain 2 uses.',
      level: 18,
      actionType: 'passive'
    });
  }
  
  // Level 20: Words of Creation
  if (level >= 20) {
    features.push({
      id: 'words-of-creation',
      name: 'Words of Creation',
      description: 'When you roll Bardic Inspiration die, you can roll twice and use either number.',
      level: 20,
      actionType: 'passive'
    });
  }
  
  // Add subclass features
  if (subclass && BARD_SUBCLASSES[subclass]) {
    const subclassData = BARD_SUBCLASSES[subclass];
    Object.entries(subclassData.features).forEach(([featureLevel, featureList]) => {
      if (level >= parseInt(featureLevel)) {
        features.push(...featureList);
      }
    });
  }
  
  return features;
}

// ========================================================================
// DEFAULT EXPORT
// ========================================================================

export default {
  // Level & Die
  getBardLevel,
  getBardicInspirationDie,
  getBardicInspirationUses,
  hasBardicInspiration,
  canGiveBardicInspiration,
  // Font of Inspiration
  hasFontOfInspiration,
  canUseFontOfInspiration,
  // Countercharm
  hasCountercharm,
  canUseCountercharm,
  // Other features
  hasMagicalSecrets,
  hasSuperiorInspiration,
  getJackOfAllTradesBonus,
  getExpertiseSkills,
  // Subclass
  getSubclass,
  BARD_SUBCLASSES,
  // Subclass checks
  canUseCuttingWords,
  canUseMantleOfInspiration,
  canUseMantleOfMajesty,
  canUseDancingSteps,
  canUseLeadingEvasion,
  hasExtraAttack,
  canUseBattleMagic,
  canUsePeerlessSkill,
  canUseUnbreakableMajesty,
  // Inspired Allies
  getInspiredAllies,
  // Resource Management
  initializeBardResources,
  resetBardResourcesOnShortRest,
  resetBardResourcesOnLongRest,
  // Spell DC
  getBardSpellDC,
  getBardSpellAttackBonus,
  // Features
  getBardFeaturesForLevel
};
