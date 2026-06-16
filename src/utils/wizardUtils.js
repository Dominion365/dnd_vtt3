/**
 * Wizard Utilities - XPHB 2024 Rules
 * Handles Spellbook, Arcane Recovery, and Subclass features (Abjurer, Diviner, Evoker, Illusionist)
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// ========================================================================
// LEVEL & CLASS DETECTION
// ========================================================================

/**
 * Get Wizard level from character
 * @param {Object} character - Character object
 * @returns {number} - Wizard level
 */
export function getWizardLevel(character) {
  if (!character) return 0;
  const className = (character.class || '').toLowerCase();
  if (className === 'wizard') {
    return character.level || 1;
  }
  // Multiclass: check classLevels
  return character.classLevels?.wizard || 0;
}

/**
 * Check if character is a Wizard
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function isWizard(character) {
  if (!character) return false;
  const className = (character.class || '').toLowerCase();
  return className === 'wizard' || (character.classLevels?.wizard || 0) > 0;
}

/**
 * Get character's Arcane Tradition (subclass)
 * @param {Object} character - Character object
 * @returns {string|null} - Subclass ID
 */
export function getSubclass(character) {
  if (!character) return null;
  
  const subclass = (character.subclass || character.arcaneTradition || '').toLowerCase();
  
  if (subclass.includes('abjur')) return 'abjurer';
  if (subclass.includes('divin')) return 'diviner';
  if (subclass.includes('evoc') || subclass.includes('evok')) return 'evoker';
  if (subclass.includes('illus')) return 'illusionist';
  
  return null;
}

// ========================================================================
// SPELLCASTING & SPELLBOOK
// ========================================================================

/**
 * Get max prepared spells for Wizard
 * Prepared = INT mod + Wizard level (minimum of 1)
 * @param {Object} character - Character object
 * @returns {number} - Max prepared spells
 */
export function getMaxPreparedSpells(character) {
  if (!character) return 1;
  
  const level = getWizardLevel(character);
  const intScore = getTotalAbilityScore(character.abilityScores?.intelligence) || 10;
  const intMod = calculateAbilityModifier(intScore);
  
  return Math.max(1, intMod + level);
}

/**
 * Get all spells in the spellbook
 * @param {Object} character - Character object
 * @returns {Array} - Array of spell IDs/objects in spellbook
 */
export function getSpellbookSpells(character) {
  if (!character) return [];
  
  return character.spellbook || character.spellcasting?.spellbook || [];
}

/**
 * Get Wizard spell save DC
 * DC = 8 + Proficiency + INT modifier
 * @param {Object} character - Character object
 * @returns {number} - Spell save DC
 */
export function getWizardSpellDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const intScore = getTotalAbilityScore(character.abilityScores?.intelligence) || 10;
  const intMod = calculateAbilityModifier(intScore);
  
  return 8 + profBonus + intMod;
}

/**
 * Get Wizard spell attack bonus
 * Bonus = Proficiency + INT modifier
 * @param {Object} character - Character object
 * @returns {number} - Spell attack bonus
 */
export function getWizardSpellAttackBonus(character) {
  if (!character) return 0;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const intScore = getTotalAbilityScore(character.abilityScores?.intelligence) || 10;
  const intMod = calculateAbilityModifier(intScore);
  
  return profBonus + intMod;
}

/**
 * Check if a spell can be copied to spellbook
 * Must be a Wizard spell of a level you can cast
 * @param {Object} character - Character object
 * @param {Object} spell - Spell to copy
 * @returns {Object} - { canCopy: boolean, reason: string|null, cost: number, time: number }
 */
export function canCopySpell(character, spell) {
  if (!character || !spell) return { canCopy: false, reason: 'Invalid input', cost: 0, time: 0 };
  
  const level = getWizardLevel(character);
  if (level < 1) return { canCopy: false, reason: 'Not a Wizard', cost: 0, time: 0 };
  
  // Check spell level (cantrips not copied)
  const spellLevel = spell.level || 0;
  if (spellLevel === 0) return { canCopy: false, reason: 'Cannot copy cantrips', cost: 0, time: 0 };
  
  // Check if wizard can cast this level
  const maxSpellLevel = Math.min(9, Math.ceil(level / 2));
  if (spellLevel > maxSpellLevel) {
    return { canCopy: false, reason: `Cannot copy level ${spellLevel} spells yet`, cost: 0, time: 0 };
  }
  
  // Check if already in spellbook
  const spellbook = getSpellbookSpells(character);
  const spellId = spell.id || spell.name?.toLowerCase().replace(/\s+/g, '-');
  if (spellbook.includes(spellId) || spellbook.some(s => s.id === spellId)) {
    return { canCopy: false, reason: 'Already in spellbook', cost: 0, time: 0 };
  }
  
  // Base cost: 50gp per spell level, 2 hours per level
  let cost = spellLevel * 50;
  let time = spellLevel * 2;
  
  // Savant feature: half cost/time for school specialty
  const subclass = getSubclass(character);
  const spellSchool = (spell.school || '').toLowerCase();
  
  if (subclass === 'abjurer' && spellSchool === 'abjuration') {
    cost = Math.floor(cost / 2);
    time = Math.floor(time / 2);
  } else if (subclass === 'diviner' && spellSchool === 'divination') {
    cost = Math.floor(cost / 2);
    time = Math.floor(time / 2);
  } else if (subclass === 'evoker' && spellSchool === 'evocation') {
    cost = Math.floor(cost / 2);
    time = Math.floor(time / 2);
  } else if (subclass === 'illusionist' && spellSchool === 'illusion') {
    cost = Math.floor(cost / 2);
    time = Math.floor(time / 2);
  }
  
  return { canCopy: true, reason: null, cost, time };
}

// ========================================================================
// ARCANE RECOVERY
// ========================================================================

/**
 * Get max spell slot levels recoverable via Arcane Recovery
 * Level = Wizard level / 2 (rounded up), no 6th+ level slots
 * @param {number} level - Wizard level
 * @returns {number} - Max combined slot levels
 */
export function getArcaneRecoverySlots(level) {
  if (level < 1) return 0;
  return Math.ceil(level / 2);
}

/**
 * Check if Arcane Recovery is available
 * 1/Long Rest, usable during Short Rest
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null, maxSlots: number }
 */
export function canUseArcaneRecovery(character) {
  if (!character) return { canUse: false, reason: 'No character', maxSlots: 0 };
  
  const level = getWizardLevel(character);
  if (level < 1) return { canUse: false, reason: 'Requires Wizard level 1', maxSlots: 0 };
  
  const arcaneRecovery = character.arcaneRecovery || character.classResources?.arcaneRecovery;
  if (arcaneRecovery?.used) {
    return { canUse: false, reason: 'Already used (Long Rest)', maxSlots: getArcaneRecoverySlots(level) };
  }
  
  return { canUse: true, reason: null, maxSlots: getArcaneRecoverySlots(level) };
}

// ========================================================================
// MEMORIZE SPELL (Level 5+)
// ========================================================================

/**
 * Check if Memorize Spell is available (Level 5+)
 * 1/Short Rest, swap one prepared spell
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseMemorizeSpell(character) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getWizardLevel(character);
  if (level < 5) return { canUse: false, reason: 'Requires level 5' };
  
  const memorizeSpell = character.memorizeSpell || character.classResources?.memorizeSpell;
  if (memorizeSpell?.used) {
    return { canUse: false, reason: 'Already used (Short Rest)' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// ABJURER SUBCLASS
// ========================================================================

/**
 * Get max Arcane Ward HP
 * Max = (Wizard level × 2) + INT modifier
 * @param {Object} character - Character object
 * @returns {number} - Max ward HP
 */
export function getArcaneWardMax(character) {
  if (!character) return 0;
  
  const level = getWizardLevel(character);
  const intScore = getTotalAbilityScore(character.abilityScores?.intelligence) || 10;
  const intMod = calculateAbilityModifier(intScore);
  
  return (level * 2) + intMod;
}

/**
 * Get current Arcane Ward HP
 * @param {Object} character - Character object
 * @returns {Object} - { current: number, max: number }
 */
export function getArcaneWard(character) {
  if (!character) return { current: 0, max: 0 };
  
  const subclass = getSubclass(character);
  if (subclass !== 'abjurer') return { current: 0, max: 0 };
  
  const max = getArcaneWardMax(character);
  const ward = character.arcaneWard || character.classResources?.arcaneWard || {};
  const current = ward.current ?? max;
  
  return { current, max };
}

/**
 * Calculate ward recharge amount when casting an abjuration spell
 * Recharge = spell level × 2
 * @param {number} spellLevel - Level of abjuration spell cast
 * @returns {number} - HP to recharge
 */
export function getWardRechargeAmount(spellLevel) {
  return spellLevel * 2;
}

/**
 * Check if Projected Ward can be used (Level 6+)
 * Reaction: protect ally within 30ft using ward HP
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseProjectedWard(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getWizardLevel(character);
  if (level < 6) return { canUse: false, reason: 'Requires level 6' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'abjurer') return { canUse: false, reason: 'Requires Abjurer subclass' };
  
  if (turnState.reactionUsed) return { canUse: false, reason: 'Reaction already used' };
  
  const ward = getArcaneWard(character);
  if (ward.current <= 0) return { canUse: false, reason: 'Arcane Ward depleted' };
  
  return { canUse: true, reason: null };
}

/**
 * Check if Spell Resistance is active (Level 14+)
 * Advantage on saves vs spells, resistance to spell damage
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasSpellResistance(character) {
  if (!character) return false;
  
  const level = getWizardLevel(character);
  const subclass = getSubclass(character);
  
  return level >= 14 && subclass === 'abjurer';
}

// ========================================================================
// DIVINER SUBCLASS
// ========================================================================

/**
 * Get number of Portent dice (2, or 3 at level 14+)
 * @param {number} level - Wizard level
 * @returns {number} - Number of portent dice
 */
export function getPortentDiceCount(level) {
  if (level < 3) return 0;
  return level >= 14 ? 3 : 2;
}

/**
 * Roll Portent dice (at long rest)
 * @param {number} count - Number of dice to roll
 * @returns {Array<number>} - Array of d20 results
 */
export function rollPortentDice(count = 2) {
  const dice = [];
  for (let i = 0; i < count; i++) {
    dice.push(Math.floor(Math.random() * 20) + 1);
  }
  return dice;
}

/**
 * Get current Portent dice values
 * @param {Object} character - Character object
 * @returns {Array<number>} - Stored portent values
 */
export function getPortentDice(character) {
  if (!character) return [];
  
  const subclass = getSubclass(character);
  if (subclass !== 'diviner') return [];
  
  return character.portentDice || character.classResources?.portentDice || [];
}

/**
 * Check if Expert Divination can proc (Level 6+)
 * When casting L2+ divination: regain lower slot on success
 * @param {Object} character - Character object
 * @param {number} spellLevel - Level of divination spell cast
 * @returns {Object} - { canProc: boolean, slotToRegain: number }
 */
export function checkExpertDivination(character, spellLevel) {
  if (!character) return { canProc: false, slotToRegain: 0 };
  
  const level = getWizardLevel(character);
  if (level < 6) return { canProc: false, slotToRegain: 0 };
  
  const subclass = getSubclass(character);
  if (subclass !== 'diviner') return { canProc: false, slotToRegain: 0 };
  
  if (spellLevel < 2) return { canProc: false, slotToRegain: 0 };
  
  // Regain a slot one level lower than cast
  return { canProc: true, slotToRegain: spellLevel - 1 };
}

/**
 * Third Eye options (Level 10+)
 */
export const THIRD_EYE_OPTIONS = {
  'darkvision': {
    id: 'darkvision',
    name: 'Darkvision',
    description: 'See 60 feet in darkness',
    icon: '👁️'
  },
  'seeinvisible': {
    id: 'seeinvisible',
    name: 'See Invisible',
    description: 'See invisible creatures within 10 feet',
    icon: '👻'
  },
  'detectevil': {
    id: 'detectevil',
    name: 'Detect Evil',
    description: 'Know location of aberrations, celestials, fiends, undead within 60 feet',
    icon: '😈'
  }
};

/**
 * Check if Third Eye can be used (Level 10+)
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null, activeEye: string|null }
 */
export function canUseThirdEye(character) {
  if (!character) return { canUse: false, reason: 'No character', activeEye: null };
  
  const level = getWizardLevel(character);
  if (level < 10) return { canUse: false, reason: 'Requires level 10', activeEye: null };
  
  const subclass = getSubclass(character);
  if (subclass !== 'diviner') return { canUse: false, reason: 'Requires Diviner subclass', activeEye: null };
  
  const thirdEye = character.thirdEye || character.classResources?.thirdEye;
  if (thirdEye?.active) {
    return { canUse: false, reason: 'Already active', activeEye: thirdEye.type };
  }
  
  return { canUse: true, reason: null, activeEye: null };
}

// ========================================================================
// EVOKER SUBCLASS
// ========================================================================

/**
 * Get number of allies that can be protected by Sculpt Spells
 * Count = 1 + spell level
 * @param {number} spellLevel - Level of spell being cast
 * @returns {number} - Number of creatures to protect
 */
export function getSculptSpellCount(spellLevel) {
  return 1 + Math.max(0, spellLevel);
}

/**
 * Check if Potent Cantrip applies (Level 6+)
 * Cantrips deal half damage on successful save
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasPotentCantrip(character) {
  if (!character) return false;
  
  const level = getWizardLevel(character);
  const subclass = getSubclass(character);
  
  return level >= 6 && subclass === 'evoker';
}

/**
 * Get Empowered Evocation bonus (Level 10+)
 * Add INT mod to evocation damage
 * @param {Object} character - Character object
 * @returns {number} - Bonus damage
 */
export function getEmpoweredEvocationBonus(character) {
  if (!character) return 0;
  
  const level = getWizardLevel(character);
  const subclass = getSubclass(character);
  
  if (level < 10 || subclass !== 'evoker') return 0;
  
  const intScore = getTotalAbilityScore(character.abilityScores?.intelligence) || 10;
  return calculateAbilityModifier(intScore);
}

/**
 * Check if Overchannel can be used (Level 14+)
 * Maximize damage of L5 or lower evocation spell
 * First use free, subsequent uses deal necrotic damage
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null, useCount: number, selfDamage: number }
 */
export function canUseOverchannel(character) {
  if (!character) return { canUse: false, reason: 'No character', useCount: 0, selfDamage: 0 };
  
  const level = getWizardLevel(character);
  if (level < 14) return { canUse: false, reason: 'Requires level 14', useCount: 0, selfDamage: 0 };
  
  const subclass = getSubclass(character);
  if (subclass !== 'evoker') return { canUse: false, reason: 'Requires Evoker subclass', useCount: 0, selfDamage: 0 };
  
  const overchannel = character.overchannel || character.classResources?.overchannel || {};
  const useCount = overchannel.useCount || 0;
  
  // First use is free, subsequent uses deal 2d12 necrotic per previous use
  const selfDamage = useCount > 0 ? useCount * 2 * 12 : 0; // 2d12 max per use
  
  return { canUse: true, reason: null, useCount, selfDamage };
}

// ========================================================================
// ILLUSIONIST SUBCLASS
// ========================================================================

/**
 * Check if Improved Minor Illusion is active (Level 3+)
 * Can create both sound and image with Minor Illusion
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasImprovedMinorIllusion(character) {
  if (!character) return false;
  
  const level = getWizardLevel(character);
  const subclass = getSubclass(character);
  
  return level >= 3 && subclass === 'illusionist';
}

/**
 * Check if Malleable Illusions can be used (Level 6+)
 * Action: change nature of active illusion
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseMalleableIllusions(character) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getWizardLevel(character);
  if (level < 6) return { canUse: false, reason: 'Requires level 6' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'illusionist') return { canUse: false, reason: 'Requires Illusionist subclass' };
  
  // Check if there's an active illusion
  const activeIllusions = character.activeIllusions || character.classResources?.activeIllusions || [];
  if (activeIllusions.length === 0) {
    return { canUse: false, reason: 'No active illusions' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if Illusory Self can be used (Level 10+)
 * Reaction: cause attack to miss, 1/SR
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseIllusorySelf(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getWizardLevel(character);
  if (level < 10) return { canUse: false, reason: 'Requires level 10' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'illusionist') return { canUse: false, reason: 'Requires Illusionist subclass' };
  
  if (turnState.reactionUsed) return { canUse: false, reason: 'Reaction already used' };
  
  const illusorySelf = character.illusorySelf || character.classResources?.illusorySelf;
  if (illusorySelf?.used) {
    return { canUse: false, reason: 'Already used (Short Rest)' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if Illusory Reality can be used (Level 14+)
 * Bonus Action: make one object in illusion real for 1 minute
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseIllusoryReality(character) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getWizardLevel(character);
  if (level < 14) return { canUse: false, reason: 'Requires level 14' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'illusionist') return { canUse: false, reason: 'Requires Illusionist subclass' };
  
  // Check if there's an active illusion
  const activeIllusions = character.activeIllusions || character.classResources?.activeIllusions || [];
  if (activeIllusions.length === 0) {
    return { canUse: false, reason: 'No active illusions' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// HIGH LEVEL FEATURES
// ========================================================================

/**
 * Get Spell Mastery spells (Level 18+)
 * Two at-will spells: one L1 and one L2
 * @param {Object} character - Character object
 * @returns {Object} - { level1: string|null, level2: string|null }
 */
export function getSpellMasterySpells(character) {
  if (!character) return { level1: null, level2: null };
  
  const level = getWizardLevel(character);
  if (level < 18) return { level1: null, level2: null };
  
  const spellMastery = character.spellMastery || character.classResources?.spellMastery;
  return {
    level1: spellMastery?.level1 || null,
    level2: spellMastery?.level2 || null
  };
}

/**
 * Check if a spell is a Spell Mastery spell (cast at will)
 * @param {Object} character - Character object
 * @param {string} spellId - Spell ID to check
 * @returns {boolean}
 */
export function isSpellMasterySpell(character, spellId) {
  const mastery = getSpellMasterySpells(character);
  return mastery.level1 === spellId || mastery.level2 === spellId;
}

/**
 * Get Signature Spells (Level 20)
 * Two L3 spells, each can be cast 1/SR for free
 * @param {Object} character - Character object
 * @returns {Object} - { spell1: { id, used }, spell2: { id, used } }
 */
export function getSignatureSpells(character) {
  if (!character) return { spell1: null, spell2: null };
  
  const level = getWizardLevel(character);
  if (level < 20) return { spell1: null, spell2: null };
  
  const signature = character.signatureSpells || character.classResources?.signatureSpells;
  return {
    spell1: signature?.spell1 || null,
    spell2: signature?.spell2 || null
  };
}

/**
 * Check if a Signature Spell can be cast for free
 * @param {Object} character - Character object
 * @param {string} spellId - Spell ID to check
 * @returns {Object} - { isSignature: boolean, canCastFree: boolean }
 */
export function checkSignatureSpell(character, spellId) {
  const signature = getSignatureSpells(character);
  
  if (signature.spell1?.id === spellId) {
    return { isSignature: true, canCastFree: !signature.spell1.used };
  }
  if (signature.spell2?.id === spellId) {
    return { isSignature: true, canCastFree: !signature.spell2.used };
  }
  
  return { isSignature: false, canCastFree: false };
}

// ========================================================================
// SUBCLASS DEFINITIONS
// ========================================================================

/**
 * Arcane Tradition subclass definitions
 */
export const WIZARD_SUBCLASSES = {
  'abjurer': {
    id: 'abjurer',
    name: 'School of Abjuration',
    description: 'Masters of protective magic and counter-spells.',
    color: '#0288d1', // Shield blue
    features: {
      3: [{
        id: 'abjuration-savant',
        name: 'Abjuration Savant',
        description: 'Half time/cost to copy abjuration spells.',
        actionType: 'passive'
      }, {
        id: 'arcane-ward',
        name: 'Arcane Ward',
        description: 'Create protective ward that absorbs damage.',
        actionType: 'passive'
      }],
      6: [{
        id: 'projected-ward',
        name: 'Projected Ward',
        description: 'Reaction: Use ward to protect ally within 30ft.',
        actionType: 'reaction'
      }],
      10: [{
        id: 'improved-abjuration',
        name: 'Improved Abjuration',
        description: 'L3+ abjuration spells recharge ward more.',
        actionType: 'passive'
      }],
      14: [{
        id: 'spell-resistance',
        name: 'Spell Resistance',
        description: 'Advantage on saves vs spells, resistance to spell damage.',
        actionType: 'passive'
      }]
    }
  },
  'diviner': {
    id: 'diviner',
    name: 'School of Divination',
    description: 'Seers who glimpse fate and manipulate destiny.',
    color: '#ffc107', // Eye gold
    features: {
      3: [{
        id: 'divination-savant',
        name: 'Divination Savant',
        description: 'Half time/cost to copy divination spells.',
        actionType: 'passive'
      }, {
        id: 'portent',
        name: 'Portent',
        description: 'Roll 2d20 at long rest, use to replace any d20 roll.',
        actionType: 'special'
      }],
      6: [{
        id: 'expert-divination',
        name: 'Expert Divination',
        description: 'L2+ divination: regain lower spell slot.',
        actionType: 'passive'
      }],
      10: [{
        id: 'the-third-eye',
        name: 'The Third Eye',
        description: 'Bonus action: gain darkvision, see invisible, or detect evil.',
        actionType: 'bonus'
      }],
      14: [{
        id: 'greater-portent',
        name: 'Greater Portent',
        description: 'Roll 3d20 for Portent instead of 2.',
        actionType: 'passive'
      }]
    }
  },
  'evoker': {
    id: 'evoker',
    name: 'School of Evocation',
    description: 'Masters of elemental destruction and raw magical power.',
    color: '#ff5722', // Fire orange
    features: {
      3: [{
        id: 'evocation-savant',
        name: 'Evocation Savant',
        description: 'Half time/cost to copy evocation spells.',
        actionType: 'passive'
      }, {
        id: 'sculpt-spells',
        name: 'Sculpt Spells',
        description: 'Protect allies from your evocation AoE spells.',
        actionType: 'special'
      }],
      6: [{
        id: 'potent-cantrip',
        name: 'Potent Cantrip',
        description: 'Cantrips deal half damage on successful save.',
        actionType: 'passive'
      }],
      10: [{
        id: 'empowered-evocation',
        name: 'Empowered Evocation',
        description: 'Add INT modifier to evocation damage.',
        actionType: 'passive'
      }],
      14: [{
        id: 'overchannel',
        name: 'Overchannel',
        description: 'Maximize damage of L5- evocation spell.',
        actionType: 'special'
      }]
    }
  },
  'illusionist': {
    id: 'illusionist',
    name: 'School of Illusion',
    description: 'Tricksters who bend reality with false images.',
    color: '#90a4ae', // Shimmer silver
    features: {
      3: [{
        id: 'illusion-savant',
        name: 'Illusion Savant',
        description: 'Half time/cost to copy illusion spells.',
        actionType: 'passive'
      }, {
        id: 'improved-minor-illusion',
        name: 'Improved Minor Illusion',
        description: 'Create both sound and image with Minor Illusion.',
        actionType: 'passive'
      }],
      6: [{
        id: 'malleable-illusions',
        name: 'Malleable Illusions',
        description: 'Action: change nature of active illusion.',
        actionType: 'action'
      }],
      10: [{
        id: 'illusory-self',
        name: 'Illusory Self',
        description: 'Reaction: cause attack to miss. 1/SR.',
        actionType: 'reaction'
      }],
      14: [{
        id: 'illusory-reality',
        name: 'Illusory Reality',
        description: 'Bonus action: make one illusion object real for 1 min.',
        actionType: 'bonus'
      }]
    }
  }
};

// ========================================================================
// RESOURCE INITIALIZATION & RESET
// ========================================================================

/**
 * Initialize Wizard resources for a character
 * @param {Object} character - Character object
 * @returns {Object} - Wizard-specific resources
 */
export function initializeWizardResources(character) {
  const level = getWizardLevel(character);
  const subclass = getSubclass(character);
  
  const resources = {
    arcaneRecovery: {
      used: false,
      maxSlots: getArcaneRecoverySlots(level),
      reset: 'longRest'
    }
  };
  
  // Level 5+: Memorize Spell
  if (level >= 5) {
    resources.memorizeSpell = {
      used: false,
      reset: 'shortRest'
    };
  }
  
  // Level 18+: Spell Mastery
  if (level >= 18) {
    resources.spellMastery = {
      level1: null,
      level2: null
    };
  }
  
  // Level 20: Signature Spells
  if (level >= 20) {
    resources.signatureSpells = {
      spell1: null,
      spell2: null
    };
  }
  
  // Subclass-specific resources
  if (subclass === 'abjurer') {
    resources.arcaneWard = {
      max: getArcaneWardMax(character),
      current: getArcaneWardMax(character)
    };
  }
  
  if (subclass === 'diviner') {
    const diceCount = getPortentDiceCount(level);
    resources.portentDice = rollPortentDice(diceCount);
    
    if (level >= 10) {
      resources.thirdEye = {
        active: false,
        type: null
      };
    }
  }
  
  if (subclass === 'evoker' && level >= 14) {
    resources.overchannel = {
      useCount: 0,
      reset: 'longRest'
    };
  }
  
  if (subclass === 'illusionist') {
    resources.activeIllusions = [];
    
    if (level >= 10) {
      resources.illusorySelf = {
        used: false,
        reset: 'shortRest'
      };
    }
  }
  
  return resources;
}

/**
 * Reset Wizard resources on short rest
 * @param {Object} character - Character object
 * @returns {Object} - Updated resources
 */
export function resetWizardResourcesOnShortRest(character) {
  const level = getWizardLevel(character);
  const subclass = getSubclass(character);
  const updates = {};
  
  // Memorize Spell (L5+)
  if (level >= 5) {
    updates.memorizeSpell = { used: false, reset: 'shortRest' };
  }
  
  // Illusory Self (Illusionist L10+)
  if (subclass === 'illusionist' && level >= 10) {
    updates.illusorySelf = { used: false, reset: 'shortRest' };
  }
  
  // Signature Spells (L20)
  if (level >= 20) {
    const current = character.signatureSpells || character.classResources?.signatureSpells || {};
    updates.signatureSpells = {
      spell1: current.spell1 ? { ...current.spell1, used: false } : null,
      spell2: current.spell2 ? { ...current.spell2, used: false } : null
    };
  }
  
  return updates;
}

/**
 * Reset Wizard resources on long rest
 * @param {Object} character - Character object
 * @returns {Object} - Updated resources
 */
export function resetWizardResourcesOnLongRest(character) {
  const level = getWizardLevel(character);
  const subclass = getSubclass(character);
  
  // Include short rest resets
  const updates = resetWizardResourcesOnShortRest(character);
  
  // Arcane Recovery
  updates.arcaneRecovery = {
    used: false,
    maxSlots: getArcaneRecoverySlots(level),
    reset: 'longRest'
  };
  
  // Subclass resets
  if (subclass === 'abjurer') {
    // Arcane Ward fully restores on long rest
    updates.arcaneWard = {
      max: getArcaneWardMax(character),
      current: getArcaneWardMax(character)
    };
  }
  
  if (subclass === 'diviner') {
    // Roll new Portent dice
    const diceCount = getPortentDiceCount(level);
    updates.portentDice = rollPortentDice(diceCount);
    
    // Reset Third Eye
    if (level >= 10) {
      updates.thirdEye = {
        active: false,
        type: null
      };
    }
  }
  
  if (subclass === 'evoker' && level >= 14) {
    updates.overchannel = {
      useCount: 0,
      reset: 'longRest'
    };
  }
  
  return updates;
}

// ========================================================================
// FEATURE GENERATION
// ========================================================================

/**
 * Get all Wizard features for a given level
 * @param {number} level - Wizard level
 * @param {string} subclass - Subclass ID
 * @returns {Array} - Array of feature objects
 */
export function getWizardFeaturesForLevel(level, subclass = null) {
  const features = [];
  
  // Level 1: Spellcasting, Ritual Adept, Arcane Recovery
  if (level >= 1) {
    features.push({
      id: 'spellcasting',
      name: 'Spellcasting',
      description: 'Cast wizard spells using Intelligence.',
      level: 1,
      actionType: 'special'
    });
    features.push({
      id: 'ritual-adept',
      name: 'Ritual Adept',
      description: 'Cast ritual spells from spellbook without preparing.',
      level: 1,
      actionType: 'passive'
    });
    features.push({
      id: 'arcane-recovery',
      name: 'Arcane Recovery',
      description: `Regain up to ${getArcaneRecoverySlots(level)} levels of spell slots during short rest. 1/LR.`,
      level: 1,
      actionType: 'special'
    });
  }
  
  // Level 2: Scholar
  if (level >= 2) {
    features.push({
      id: 'scholar',
      name: 'Scholar',
      description: 'Expertise in one Intelligence skill.',
      level: 2,
      actionType: 'passive'
    });
  }
  
  // Level 5: Memorize Spell
  if (level >= 5) {
    features.push({
      id: 'memorize-spell',
      name: 'Memorize Spell',
      description: 'Replace one prepared spell during short rest. 1/SR.',
      level: 5,
      actionType: 'special'
    });
  }
  
  // Level 18: Spell Mastery
  if (level >= 18) {
    features.push({
      id: 'spell-mastery',
      name: 'Spell Mastery',
      description: 'Choose one L1 and one L2 spell to cast at will.',
      level: 18,
      actionType: 'special'
    });
  }
  
  // Level 20: Signature Spells
  if (level >= 20) {
    features.push({
      id: 'signature-spells',
      name: 'Signature Spells',
      description: 'Two L3 spells, cast each 1/SR for free.',
      level: 20,
      actionType: 'special'
    });
  }
  
  // Add subclass features
  if (subclass && WIZARD_SUBCLASSES[subclass]) {
    const subclassData = WIZARD_SUBCLASSES[subclass];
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
  // Level & Class
  getWizardLevel,
  isWizard,
  getSubclass,
  // Spellcasting
  getMaxPreparedSpells,
  getSpellbookSpells,
  getWizardSpellDC,
  getWizardSpellAttackBonus,
  canCopySpell,
  // Arcane Recovery
  getArcaneRecoverySlots,
  canUseArcaneRecovery,
  // Memorize Spell
  canUseMemorizeSpell,
  // Abjurer
  getArcaneWardMax,
  getArcaneWard,
  getWardRechargeAmount,
  canUseProjectedWard,
  hasSpellResistance,
  // Diviner
  getPortentDiceCount,
  rollPortentDice,
  getPortentDice,
  checkExpertDivination,
  THIRD_EYE_OPTIONS,
  canUseThirdEye,
  // Evoker
  getSculptSpellCount,
  hasPotentCantrip,
  getEmpoweredEvocationBonus,
  canUseOverchannel,
  // Illusionist
  hasImprovedMinorIllusion,
  canUseMalleableIllusions,
  canUseIllusorySelf,
  canUseIllusoryReality,
  // High Level
  getSpellMasterySpells,
  isSpellMasterySpell,
  getSignatureSpells,
  checkSignatureSpell,
  // Subclass Data
  WIZARD_SUBCLASSES,
  // Resource Management
  initializeWizardResources,
  resetWizardResourcesOnShortRest,
  resetWizardResourcesOnLongRest,
  // Features
  getWizardFeaturesForLevel
};
