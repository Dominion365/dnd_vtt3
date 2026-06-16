/**
 * ContestSystem.js
 * 
 * Implements Phase 3 of COMBAT_SYSTEM_SHOWBOATING_PLAN.md:
 * - Attack Resolution (with advantage/disadvantage)
 * - Saving Throws
 * - Contested Checks (Grapple, Shove, etc.)
 * - Passive Checks
 * 
 * D&D 5e Rules Implementation
 * 
 * Supports 3D dice rolling when enabled:
 * - Player characters: Check hudSettings.diceMode === 'digital'
 * - Monsters/enemies: Check state.settings.use3DDice
 */

import { rollDice } from '../utils/dice';
import { calculateAbilityModifier } from '../models/PlayerCharacter';

// ============================================================================
// CONSTANTS
// ============================================================================

export const ABILITY_SCORES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const SKILL_TO_ABILITY = {
  // Strength
  athletics: 'str',
  // Dexterity
  acrobatics: 'dex',
  sleightOfHand: 'dex',
  stealth: 'dex',
  // Intelligence
  arcana: 'int',
  history: 'int',
  investigation: 'int',
  nature: 'int',
  religion: 'int',
  // Wisdom
  animalHandling: 'wis',
  insight: 'wis',
  medicine: 'wis',
  perception: 'wis',
  survival: 'wis',
  // Charisma
  deception: 'cha',
  intimidation: 'cha',
  performance: 'cha',
  persuasion: 'cha'
};

export const CONTEST_TYPES = {
  GRAPPLE: 'grapple',
  SHOVE: 'shove',
  HIDE_VS_SEARCH: 'hide_vs_search',
  DECEPTION_VS_INSIGHT: 'deception_vs_insight',
  INTIMIDATION: 'intimidation',
  CUSTOM: 'custom'
};

export const CONTEST_CONFIGS = {
  [CONTEST_TYPES.GRAPPLE]: {
    initiatorSkill: 'athletics',
    defenderSkills: ['athletics', 'acrobatics'], // Defender chooses
    description: 'Grapple attempt',
    successEffect: 'grappled',
    failureEffect: null
  },
  [CONTEST_TYPES.SHOVE]: {
    initiatorSkill: 'athletics',
    defenderSkills: ['athletics', 'acrobatics'], // Defender chooses
    description: 'Shove attempt',
    successEffect: 'prone_or_pushed',
    failureEffect: null
  },
  [CONTEST_TYPES.HIDE_VS_SEARCH]: {
    initiatorSkill: 'stealth',
    defenderSkills: ['perception'],
    description: 'Hide vs Search',
    successEffect: 'hidden',
    failureEffect: 'detected'
  },
  [CONTEST_TYPES.DECEPTION_VS_INSIGHT]: {
    initiatorSkill: 'deception',
    defenderSkills: ['insight'],
    description: 'Deception vs Insight',
    successEffect: 'deceived',
    failureEffect: 'seen_through'
  },
  [CONTEST_TYPES.INTIMIDATION]: {
    initiatorSkill: 'intimidation',
    defenderSkills: ['insight'], // Or Wisdom save in some cases
    description: 'Intimidation attempt',
    successEffect: 'frightened',
    failureEffect: 'unimpressed'
  }
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get ability score value from character
 * @param {Object} character - Character object
 * @param {string} ability - Ability name (str, dex, con, int, wis, cha)
 * @returns {number} Ability score value
 */
export function getAbilityScore(character, ability) {
  const abilityLower = ability.toLowerCase();
  
  // Handle different character data structures
  if (character.abilities) {
    return character.abilities[abilityLower] || 10;
  }
  if (character.stats) {
    // Map short names to full names if needed
    const statMap = {
      str: 'strength',
      dex: 'dexterity',
      con: 'constitution',
      int: 'intelligence',
      wis: 'wisdom',
      cha: 'charisma'
    };
    const fullName = statMap[abilityLower] || abilityLower;
    return character.stats[fullName] || character.stats[abilityLower] || 10;
  }
  
  // Direct property access
  return character[abilityLower] || 10;
}

/**
 * Get ability modifier from character
 * @param {Object} character - Character object
 * @param {string} ability - Ability name
 * @returns {number} Ability modifier
 */
export function getAbilityModifier(character, ability) {
  const score = getAbilityScore(character, ability);
  return Math.floor((score - 10) / 2);
}

/**
 * Get proficiency bonus based on character level
 * @param {Object} character - Character object
 * @returns {number} Proficiency bonus
 */
export function getProficiencyBonus(character) {
  const level = character.level || character.cr || 1;
  
  // D&D 5e proficiency bonus progression
  if (level >= 17) return 6;
  if (level >= 13) return 5;
  if (level >= 9) return 4;
  if (level >= 5) return 3;
  return 2;
}

/**
 * Check if character is proficient in a skill
 * @param {Object} character - Character object
 * @param {string} skillName - Skill name
 * @returns {boolean} True if proficient
 */
export function isProficientInSkill(character, skillName) {
  const skillLower = skillName.toLowerCase();
  
  // Check skillProficiencies array
  if (character.skillProficiencies?.includes(skillLower)) {
    return true;
  }
  
  // Check skills object with proficiency flag
  if (character.skills?.[skillLower]?.proficient) {
    return true;
  }
  
  // Check proficiencies object
  if (character.proficiencies?.skills?.includes(skillLower)) {
    return true;
  }
  
  return false;
}

/**
 * Check if character has expertise in a skill (double proficiency)
 * @param {Object} character - Character object
 * @param {string} skillName - Skill name
 * @returns {boolean} True if has expertise
 */
export function hasExpertise(character, skillName) {
  const skillLower = skillName.toLowerCase();
  
  if (character.expertise?.includes(skillLower)) {
    return true;
  }
  
  if (character.skills?.[skillLower]?.expertise) {
    return true;
  }
  
  return false;
}

/**
 * Check if character is proficient in a saving throw
 * @param {Object} character - Character object
 * @param {string} ability - Ability name
 * @returns {boolean} True if proficient
 */
export function isProficientInSave(character, ability) {
  const abilityLower = ability.toLowerCase();
  
  // Check savingThrowProficiencies array
  if (character.savingThrowProficiencies?.includes(abilityLower)) {
    return true;
  }
  
  // Check saves object with proficiency flag
  if (character.saves?.[abilityLower]?.proficient) {
    return true;
  }
  
  // Check proficiencies object
  if (character.proficiencies?.savingThrows?.includes(abilityLower)) {
    return true;
  }
  
  return false;
}

/**
 * Get total skill modifier for a character
 * @param {Object} character - Character object
 * @param {string} skillName - Skill name
 * @returns {number} Total skill modifier
 */
export function getSkillModifier(character, skillName) {
  const skillLower = skillName.toLowerCase();
  const ability = SKILL_TO_ABILITY[skillLower] || 'dex';
  
  let modifier = getAbilityModifier(character, ability);
  
  // Add proficiency bonus if proficient
  if (isProficientInSkill(character, skillLower)) {
    const profBonus = getProficiencyBonus(character);
    modifier += hasExpertise(character, skillLower) ? profBonus * 2 : profBonus;
  }
  
  // Check for additional skill bonuses
  if (character.skills?.[skillLower]?.bonus) {
    modifier += character.skills[skillLower].bonus;
  }
  
  return modifier;
}

/**
 * Get total saving throw modifier for a character
 * @param {Object} character - Character object
 * @param {string} ability - Ability name
 * @returns {number} Total save modifier
 */
export function getSaveModifier(character, ability) {
  const abilityLower = ability.toLowerCase();
  
  let modifier = getAbilityModifier(character, abilityLower);
  
  // Add proficiency bonus if proficient
  if (isProficientInSave(character, abilityLower)) {
    modifier += getProficiencyBonus(character);
  }
  
  // Check for additional save bonuses (e.g., from magic items, spells)
  if (character.saves?.[abilityLower]?.bonus) {
    modifier += character.saves[abilityLower].bonus;
  }
  
  return modifier;
}

// ============================================================================
// DICE ROLLING FUNCTIONS
// ============================================================================

/**
 * Roll a d20 with optional advantage or disadvantage (synchronous version)
 * @param {string} rollType - 'normal', 'advantage', or 'disadvantage'
 * @returns {Object} Roll result with both dice and final value
 */
export function rollD20(rollType = 'normal') {
  const roll1 = Math.floor(Math.random() * 20) + 1;
  const roll2 = Math.floor(Math.random() * 20) + 1;
  
  let finalRoll;
  let rolls = [roll1];
  
  switch (rollType) {
    case 'advantage':
      finalRoll = Math.max(roll1, roll2);
      rolls = [roll1, roll2];
      break;
    case 'disadvantage':
      finalRoll = Math.min(roll1, roll2);
      rolls = [roll1, roll2];
      break;
    default:
      finalRoll = roll1;
  }
  
  return {
    rolls,
    finalRoll,
    rollType,
    isCrit: finalRoll === 20,
    isFumble: finalRoll === 1
  };
}

/**
 * Roll a d20 using 3D dice system (async version)
 * @param {Function} dispatch - Redux dispatch function
 * @param {string} rollType - 'normal', 'advantage', or 'disadvantage'
 * @param {Object} options - Additional options for 3D dice display
 * @returns {Promise<Object>} Roll result with both dice and final value
 */
export function rollD20With3DDice(dispatch, rollType = 'normal', options = {}) {
  return new Promise((resolve) => {
    const {
      rollerId = null,
      rollerName = 'Unknown',
      rollerToken = null,
      rollLabel = 'Roll',
      position = 'center',
      diceColor = '#9b59b6',
      diceScale = 6
    } = options;
    
    // Determine dice notation based on roll type
    const notation = rollType === 'normal' ? '1d20' : '2d20';
    
    dispatch({
      type: 'SHOW_3D_DICE',
      payload: {
        notation,
        autoRoll: true,
        position,
        rollerId,
        rollerName,
        rollerToken,
        rollType: 'contest',
        rollLabel,
        diceColor,
        diceScale,
        showPopup: true,
        popupDuration: 3000,
        onComplete: (result) => {
          let finalRoll;
          let rolls = result.rolls || [result.total];
          
          if (rollType === 'advantage') {
            finalRoll = Math.max(...rolls);
          } else if (rollType === 'disadvantage') {
            finalRoll = Math.min(...rolls);
          } else {
            finalRoll = rolls[0];
          }
          
          resolve({
            rolls,
            finalRoll,
            rollType,
            isCrit: finalRoll === 20,
            isFumble: finalRoll === 1
          });
        }
      }
    });
  });
}

/**
 * Determine if 3D dice should be used for an entity
 * @param {Object} entity - Character or monster entity
 * @param {Object} gameState - Current game state
 * @param {string} hudCorner - HUD corner for player characters (optional)
 * @returns {boolean} True if 3D dice should be used
 */
export function shouldUse3DDice(entity, gameState, hudCorner = null) {
  // Check if entity is a player character
  const isPlayerCharacter = entity?.isPlayerCharacter || 
    entity?.type === 'player' || 
    gameState?.playerCharacters?.has(entity?.id);
  
  if (isPlayerCharacter && hudCorner) {
    // Player characters use per-HUD setting
    const hudSettings = gameState?.gauntletHudSettings?.[hudCorner] || {};
    return hudSettings.diceMode === 'digital';
  } else if (!isPlayerCharacter) {
    // Monsters use global setting
    return gameState?.settings?.use3DDice || false;
  }
  
  // Default to global setting
  return gameState?.settings?.use3DDice || false;
}

// ============================================================================
// ATTACK RESOLUTION
// ============================================================================

/**
 * Resolve an attack roll against a target
 * @param {Object} attacker - Attacking character/entity
 * @param {Object} target - Target character/entity
 * @param {Object} options - Attack options
 * @returns {Object} Attack result
 */
export function resolveAttackRoll(attacker, target, options = {}) {
  const {
    attackBonus = 0,
    advantage = false,
    disadvantage = false,
    targetAC = null,
    damageFormula = '1d8',
    damageBonus = 0,
    damageType = 'slashing',
    critRange = 20, // Nat 20 by default, some abilities lower this
    attackName = 'Attack'
  } = options;
  
  // Determine roll type (advantage cancels disadvantage)
  let rollType = 'normal';
  if (advantage && !disadvantage) rollType = 'advantage';
  if (disadvantage && !advantage) rollType = 'disadvantage';
  
  // Roll to hit
  const d20Result = rollD20(rollType);
  const totalAttack = d20Result.finalRoll + attackBonus;
  
  // Get target's AC
  const ac = targetAC ?? getTargetAC(target);
  
  // Determine hit/miss/crit
  const isCrit = d20Result.finalRoll >= critRange;
  const isFumble = d20Result.isFumble;
  const isHit = !isFumble && (isCrit || totalAttack >= ac);
  
  // Calculate damage if hit
  let damage = 0;
  let damageRolls = [];
  
  if (isHit) {
    // Roll damage
    let finalDamageFormula = damageFormula;
    
    // Double dice on critical hit
    if (isCrit) {
      const diceMatch = damageFormula.match(/(\d+)d(\d+)/);
      if (diceMatch) {
        const doubledDice = parseInt(diceMatch[1]) * 2;
        finalDamageFormula = damageFormula.replace(/(\d+)d(\d+)/, `${doubledDice}d${diceMatch[2]}`);
      }
    }
    
    const damageResult = rollDice(finalDamageFormula);
    damage = Math.max(1, damageResult.total + damageBonus);
    damageRolls = damageResult.rolls;
  }
  
  return {
    attackName,
    attacker: attacker.name || attacker.role,
    target: target.name || target.role,
    attackRoll: {
      rolls: d20Result.rolls,
      finalRoll: d20Result.finalRoll,
      modifier: attackBonus,
      total: totalAttack,
      rollType
    },
    targetAC: ac,
    isHit,
    isCrit,
    isFumble,
    damage: isHit ? damage : 0,
    damageRolls,
    damageFormula,
    damageType,
    message: generateAttackMessage(attacker, target, isHit, isCrit, isFumble, damage, damageType, attackName)
  };
}

/**
 * Get target's AC
 * @param {Object} target - Target entity
 * @returns {number} AC value
 */
function getTargetAC(target) {
  if (typeof target.ac === 'object') {
    return target.ac.ac || target.ac.value || 10;
  }
  return target.ac || 10;
}

/**
 * Generate attack result message
 */
function generateAttackMessage(attacker, target, isHit, isCrit, isFumble, damage, damageType, attackName) {
  const attackerName = attacker.name || attacker.role || 'Attacker';
  const targetName = target.name || target.role || 'Target';
  
  if (isFumble) {
    return `${attackerName} uses ${attackName} on ${targetName} - CRITICAL MISS!`;
  }
  
  if (isCrit) {
    return `${attackerName} uses ${attackName} on ${targetName} - CRITICAL HIT! Deals ${damage} ${damageType} damage!`;
  }
  
  if (isHit) {
    return `${attackerName} uses ${attackName} on ${targetName} - Hit! Deals ${damage} ${damageType} damage.`;
  }
  
  return `${attackerName} uses ${attackName} on ${targetName} - Miss.`;
}

// ============================================================================
// SAVING THROWS
// ============================================================================

/**
 * Resolve a saving throw (synchronous version)
 * @param {Object} character - Character making the save
 * @param {string} ability - Ability for the save (str, dex, con, int, wis, cha)
 * @param {number} dc - Difficulty Class to beat
 * @param {Object} options - Save options
 * @returns {Object} Save result
 */
export function resolveSavingThrow(character, ability, dc, options = {}) {
  const {
    advantage = false,
    disadvantage = false,
    bonusMod = 0, // Additional modifiers (e.g., from spells)
    source = 'Effect',
    autoSuccess = false, // For abilities like Legendary Resistance
    autoFail = false
  } = options;
  
  // Handle auto results
  if (autoSuccess) {
    return {
      success: true,
      autoResult: true,
      message: `${character.name || character.role} automatically succeeds on the ${ability.toUpperCase()} save!`
    };
  }
  
  if (autoFail) {
    return {
      success: false,
      autoResult: true,
      message: `${character.name || character.role} automatically fails the ${ability.toUpperCase()} save!`
    };
  }
  
  // Determine roll type
  let rollType = 'normal';
  if (advantage && !disadvantage) rollType = 'advantage';
  if (disadvantage && !advantage) rollType = 'disadvantage';
  
  // Roll the save
  const d20Result = rollD20(rollType);
  const saveModifier = getSaveModifier(character, ability) + bonusMod;
  const total = d20Result.finalRoll + saveModifier;
  
  // Nat 20 always succeeds, Nat 1 always fails (for death saves, at least)
  const success = d20Result.isCrit || (!d20Result.isFumble && total >= dc);
  
  return {
    character: character.name || character.role,
    ability,
    dc,
    roll: {
      rolls: d20Result.rolls,
      finalRoll: d20Result.finalRoll,
      modifier: saveModifier,
      total,
      rollType
    },
    isCrit: d20Result.isCrit,
    isFumble: d20Result.isFumble,
    success,
    source,
    message: generateSaveMessage(character, ability, dc, total, success, d20Result.isCrit, d20Result.isFumble, source)
  };
}

/**
 * Resolve a saving throw with 3D dice support (async version)
 * Used for concentration checks, death saves, and other saves
 * @param {Object} character - Character making the save
 * @param {string} ability - Ability for the save (str, dex, con, int, wis, cha)
 * @param {number} dc - Difficulty Class to beat
 * @param {Object} options - Save options including 3D dice settings
 * @returns {Promise<Object>} Save result
 */
export async function resolveSavingThrowWith3DDice(character, ability, dc, options = {}) {
  const {
    advantage = false,
    disadvantage = false,
    bonusMod = 0,
    source = 'Effect',
    autoSuccess = false,
    autoFail = false,
    // 3D dice options
    dispatch,
    gameState,
    hudCorner = null,
    rollLabel = null,
    diceColor = null
  } = options;
  
  // Handle auto results
  if (autoSuccess) {
    return {
      success: true,
      autoResult: true,
      message: `${character.name || character.role} automatically succeeds on the ${ability.toUpperCase()} save!`
    };
  }
  
  if (autoFail) {
    return {
      success: false,
      autoResult: true,
      message: `${character.name || character.role} automatically fails the ${ability.toUpperCase()} save!`
    };
  }
  
  // Determine roll type
  let rollType = 'normal';
  if (advantage && !disadvantage) rollType = 'advantage';
  if (disadvantage && !advantage) rollType = 'disadvantage';
  
  // Check if we should use 3D dice
  const use3D = dispatch && shouldUse3DDice(character, gameState, hudCorner);
  
  let d20Result;
  if (use3D) {
    d20Result = await rollD20With3DDice(dispatch, rollType, {
      rollerId: character.id,
      rollerName: character.name || character.role || 'Character',
      rollerToken: character.images?.token || character.tokenPath,
      rollLabel: rollLabel || `${ability.toUpperCase()} Save vs ${source}`,
      position: hudCorner || 'center',
      diceColor: diceColor || '#e74c3c' // Red for saves
    });
  } else {
    d20Result = rollD20(rollType);
  }
  
  const saveModifier = getSaveModifier(character, ability) + bonusMod;
  const total = d20Result.finalRoll + saveModifier;
  
  // Nat 20 always succeeds, Nat 1 always fails
  const success = d20Result.isCrit || (!d20Result.isFumble && total >= dc);
  
  return {
    character: character.name || character.role,
    ability,
    dc,
    roll: {
      rolls: d20Result.rolls,
      finalRoll: d20Result.finalRoll,
      modifier: saveModifier,
      total,
      rollType
    },
    isCrit: d20Result.isCrit,
    isFumble: d20Result.isFumble,
    success,
    source,
    message: generateSaveMessage(character, ability, dc, total, success, d20Result.isCrit, d20Result.isFumble, source)
  };
}

/**
 * Resolve a death saving throw with 3D dice support
 * Death saves have special rules: Nat 20 = stabilize + 1 HP, Nat 1 = 2 failures
 * @param {Object} character - Character making the death save
 * @param {Object} options - Options including 3D dice settings
 * @returns {Promise<Object>} Death save result
 */
export async function resolveDeathSaveWith3DDice(character, options = {}) {
  const {
    advantage = false,
    disadvantage = false,
    bonusMod = 0,
    dispatch,
    gameState,
    hudCorner = null
  } = options;
  
  // Determine roll type
  let rollType = 'normal';
  if (advantage && !disadvantage) rollType = 'advantage';
  if (disadvantage && !advantage) rollType = 'disadvantage';
  
  // Check if we should use 3D dice
  const use3D = dispatch && shouldUse3DDice(character, gameState, hudCorner);
  
  let d20Result;
  if (use3D) {
    d20Result = await rollD20With3DDice(dispatch, rollType, {
      rollerId: character.id,
      rollerName: character.name || character.role || 'Character',
      rollerToken: character.images?.token || character.tokenPath,
      rollLabel: 'Death Save',
      position: hudCorner || 'center',
      diceColor: '#2c3e50' // Dark color for death saves
    });
  } else {
    d20Result = rollD20(rollType);
  }
  
  const total = d20Result.finalRoll + bonusMod;
  
  // Death save special rules
  const isNat20 = d20Result.finalRoll === 20;
  const isNat1 = d20Result.finalRoll === 1;
  const success = total >= 10;
  
  let result = {
    character: character.name || character.role,
    roll: {
      rolls: d20Result.rolls,
      finalRoll: d20Result.finalRoll,
      modifier: bonusMod,
      total,
      rollType
    },
    isNat20,
    isNat1,
    success,
    successCount: 0,
    failureCount: 0
  };
  
  // Apply death save results
  if (isNat20) {
    // Nat 20: Regain 1 HP, stabilize
    result.successCount = 3; // Instantly stabilize
    result.regainHP = 1;
    result.message = `${character.name || character.role} rolls a NAT 20 on death save! They regain 1 HP and are conscious!`;
  } else if (isNat1) {
    // Nat 1: 2 failures
    result.failureCount = 2;
    result.message = `${character.name || character.role} rolls a NAT 1 on death save! Two death save failures!`;
  } else if (success) {
    result.successCount = 1;
    result.message = `${character.name || character.role} succeeds on death save (${total})!`;
  } else {
    result.failureCount = 1;
    result.message = `${character.name || character.role} fails death save (${total}).`;
  }
  
  return result;
}

/**
 * Resolve a concentration check with 3D dice support
 * DC is either 10 or half the damage taken, whichever is higher
 * @param {Object} character - Character making the concentration check
 * @param {number} damageTaken - Amount of damage that triggered the check
 * @param {Object} options - Options including 3D dice settings
 * @returns {Promise<Object>} Concentration check result
 */
export async function resolveConcentrationCheckWith3DDice(character, damageTaken, options = {}) {
  const dc = Math.max(10, Math.floor(damageTaken / 2));
  
  const result = await resolveSavingThrowWith3DDice(character, 'con', dc, {
    ...options,
    source: 'Concentration',
    rollLabel: `Concentration (DC ${dc})`,
    diceColor: '#3498db' // Blue for concentration
  });
  
  return {
    ...result,
    damageTaken,
    concentrationMaintained: result.success,
    message: result.success 
      ? `${character.name || character.role} maintains concentration! (${result.roll.total} vs DC ${dc})`
      : `${character.name || character.role} loses concentration! (${result.roll.total} vs DC ${dc})`
  };
}

/**
 * Generate saving throw result message
 */
function generateSaveMessage(character, ability, dc, total, success, isCrit, isFumble, source) {
  const charName = character.name || character.role || 'Character';
  const abilityUpper = ability.toUpperCase();
  
  if (isCrit) {
    return `${charName} rolls a NAT 20 on ${abilityUpper} save vs ${source}! Automatic success!`;
  }
  
  if (isFumble) {
    return `${charName} rolls a NAT 1 on ${abilityUpper} save vs ${source}! Critical failure!`;
  }
  
  if (success) {
    return `${charName} succeeds on ${abilityUpper} save vs ${source} (${total} vs DC ${dc})!`;
  }
  
  return `${charName} fails ${abilityUpper} save vs ${source} (${total} vs DC ${dc}).`;
}

// ============================================================================
// CONTESTED CHECKS
// ============================================================================

/**
 * Resolve a contested check between two characters (synchronous version)
 * @param {Object} initiator - Character initiating the contest
 * @param {Object} defender - Character defending
 * @param {string} contestType - Type of contest (from CONTEST_TYPES)
 * @param {Object} options - Contest options
 * @returns {Object} Contest result
 */
export function resolveContestedCheck(initiator, defender, contestType, options = {}) {
  const config = CONTEST_CONFIGS[contestType] || options.customConfig;
  
  if (!config) {
    console.error(`Unknown contest type: ${contestType}`);
    return { success: false, error: 'Unknown contest type' };
  }
  
  const {
    initiatorAdvantage = false,
    initiatorDisadvantage = false,
    defenderAdvantage = false,
    defenderDisadvantage = false,
    defenderSkillChoice = null, // If defender has choice, which skill they pick
    bonusInitiator = 0,
    bonusDefender = 0
  } = options;
  
  // Get initiator's skill and modifier
  const initiatorSkill = config.initiatorSkill;
  const initiatorMod = getSkillModifier(initiator, initiatorSkill) + bonusInitiator;
  
  // Get defender's skill and modifier
  let defenderSkill;
  if (config.defenderSkills.length === 1) {
    defenderSkill = config.defenderSkills[0];
  } else if (defenderSkillChoice && config.defenderSkills.includes(defenderSkillChoice)) {
    defenderSkill = defenderSkillChoice;
  } else {
    // Auto-select best skill for defender
    defenderSkill = config.defenderSkills.reduce((best, skill) => {
      const skillMod = getSkillModifier(defender, skill);
      const bestMod = getSkillModifier(defender, best);
      return skillMod > bestMod ? skill : best;
    }, config.defenderSkills[0]);
  }
  
  const defenderMod = getSkillModifier(defender, defenderSkill) + bonusDefender;
  
  // Determine roll types
  let initiatorRollType = 'normal';
  if (initiatorAdvantage && !initiatorDisadvantage) initiatorRollType = 'advantage';
  if (initiatorDisadvantage && !initiatorAdvantage) initiatorRollType = 'disadvantage';
  
  let defenderRollType = 'normal';
  if (defenderAdvantage && !defenderDisadvantage) defenderRollType = 'advantage';
  if (defenderDisadvantage && !defenderAdvantage) defenderRollType = 'disadvantage';
  
  // Check for prerolled values (from 3D dice)
  const { prerolledInitiatorRoll, prerolledDefenderRoll } = options;
  
  // Roll for both sides (use prerolled values if provided)
  let initiatorD20;
  if (prerolledInitiatorRoll !== undefined) {
    initiatorD20 = {
      rolls: [prerolledInitiatorRoll],
      finalRoll: prerolledInitiatorRoll,
      rollType: initiatorRollType,
      isCrit: prerolledInitiatorRoll === 20,
      isFumble: prerolledInitiatorRoll === 1
    };
  } else {
    initiatorD20 = rollD20(initiatorRollType);
  }
  
  let defenderD20;
  if (prerolledDefenderRoll !== undefined) {
    defenderD20 = {
      rolls: [prerolledDefenderRoll],
      finalRoll: prerolledDefenderRoll,
      rollType: defenderRollType,
      isCrit: prerolledDefenderRoll === 20,
      isFumble: prerolledDefenderRoll === 1
    };
  } else {
    defenderD20 = rollD20(defenderRollType);
  }
  
  const initiatorTotal = initiatorD20.finalRoll + initiatorMod;
  const defenderTotal = defenderD20.finalRoll + defenderMod;
  
  // Determine winner (ties go to defender - status quo maintained)
  const initiatorWins = initiatorTotal > defenderTotal;
  
  return {
    contestType,
    description: config.description,
    initiator: {
      name: initiator.name || initiator.role,
      skill: initiatorSkill,
      roll: {
        rolls: initiatorD20.rolls,
        finalRoll: initiatorD20.finalRoll,
        modifier: initiatorMod,
        total: initiatorTotal,
        rollType: initiatorRollType
      }
    },
    defender: {
      name: defender.name || defender.role,
      skill: defenderSkill,
      roll: {
        rolls: defenderD20.rolls,
        finalRoll: defenderD20.finalRoll,
        modifier: defenderMod,
        total: defenderTotal,
        rollType: defenderRollType
      }
    },
    initiatorWins,
    isTie: initiatorTotal === defenderTotal,
    effect: initiatorWins ? config.successEffect : config.failureEffect,
    message: generateContestMessage(
      initiator, defender, 
      initiatorSkill, defenderSkill,
      initiatorTotal, defenderTotal,
      initiatorWins, config.description
    )
  };
}

/**
 * Resolve a contested check with 3D dice support (async version)
 * @param {Object} initiator - Character initiating the contest
 * @param {Object} defender - Character defending
 * @param {string} contestType - Type of contest (from CONTEST_TYPES)
 * @param {Object} options - Contest options including 3D dice settings
 * @returns {Promise<Object>} Contest result
 */
export async function resolveContestedCheckWith3DDice(initiator, defender, contestType, options = {}) {
  const config = CONTEST_CONFIGS[contestType] || options.customConfig;
  
  if (!config) {
    console.error(`Unknown contest type: ${contestType}`);
    return { success: false, error: 'Unknown contest type' };
  }
  
  const {
    initiatorAdvantage = false,
    initiatorDisadvantage = false,
    defenderAdvantage = false,
    defenderDisadvantage = false,
    defenderSkillChoice = null,
    bonusInitiator = 0,
    bonusDefender = 0,
    // 3D dice options
    dispatch,
    gameState,
    initiatorHudCorner = null,
    defenderHudCorner = null
  } = options;
  
  // Get initiator's skill and modifier
  const initiatorSkill = config.initiatorSkill;
  const initiatorMod = getSkillModifier(initiator, initiatorSkill) + bonusInitiator;
  
  // Get defender's skill and modifier
  let defenderSkill;
  if (config.defenderSkills.length === 1) {
    defenderSkill = config.defenderSkills[0];
  } else if (defenderSkillChoice && config.defenderSkills.includes(defenderSkillChoice)) {
    defenderSkill = defenderSkillChoice;
  } else {
    defenderSkill = config.defenderSkills.reduce((best, skill) => {
      const skillMod = getSkillModifier(defender, skill);
      const bestMod = getSkillModifier(defender, best);
      return skillMod > bestMod ? skill : best;
    }, config.defenderSkills[0]);
  }
  
  const defenderMod = getSkillModifier(defender, defenderSkill) + bonusDefender;
  
  // Determine roll types
  let initiatorRollType = 'normal';
  if (initiatorAdvantage && !initiatorDisadvantage) initiatorRollType = 'advantage';
  if (initiatorDisadvantage && !initiatorAdvantage) initiatorRollType = 'disadvantage';
  
  let defenderRollType = 'normal';
  if (defenderAdvantage && !defenderDisadvantage) defenderRollType = 'advantage';
  if (defenderDisadvantage && !defenderAdvantage) defenderRollType = 'disadvantage';
  
  // Determine if each participant should use 3D dice
  const initiatorUse3D = dispatch && shouldUse3DDice(initiator, gameState, initiatorHudCorner);
  const defenderUse3D = dispatch && shouldUse3DDice(defender, gameState, defenderHudCorner);
  
  // Roll for initiator
  let initiatorD20;
  if (initiatorUse3D) {
    initiatorD20 = await rollD20With3DDice(dispatch, initiatorRollType, {
      rollerId: initiator.id,
      rollerName: initiator.name || initiator.role || 'Initiator',
      rollerToken: initiator.images?.token || initiator.tokenPath,
      rollLabel: `${config.description}: ${initiatorSkill}`,
      position: initiatorHudCorner || 'center'
    });
  } else {
    initiatorD20 = rollD20(initiatorRollType);
  }
  
  // Small delay between rolls for visual clarity
  if (initiatorUse3D || defenderUse3D) {
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Roll for defender
  let defenderD20;
  if (defenderUse3D) {
    defenderD20 = await rollD20With3DDice(dispatch, defenderRollType, {
      rollerId: defender.id,
      rollerName: defender.name || defender.role || 'Defender',
      rollerToken: defender.images?.token || defender.tokenPath,
      rollLabel: `${config.description}: ${defenderSkill}`,
      position: defenderHudCorner || 'center'
    });
  } else {
    defenderD20 = rollD20(defenderRollType);
  }
  
  const initiatorTotal = initiatorD20.finalRoll + initiatorMod;
  const defenderTotal = defenderD20.finalRoll + defenderMod;
  
  // Determine winner (ties go to defender)
  const initiatorWins = initiatorTotal > defenderTotal;
  
  return {
    contestType,
    description: config.description,
    initiator: {
      name: initiator.name || initiator.role,
      skill: initiatorSkill,
      roll: {
        rolls: initiatorD20.rolls,
        finalRoll: initiatorD20.finalRoll,
        modifier: initiatorMod,
        total: initiatorTotal,
        rollType: initiatorRollType
      }
    },
    defender: {
      name: defender.name || defender.role,
      skill: defenderSkill,
      roll: {
        rolls: defenderD20.rolls,
        finalRoll: defenderD20.finalRoll,
        modifier: defenderMod,
        total: defenderTotal,
        rollType: defenderRollType
      }
    },
    initiatorWins,
    isTie: initiatorTotal === defenderTotal,
    effect: initiatorWins ? config.successEffect : config.failureEffect,
    message: generateContestMessage(
      initiator, defender, 
      initiatorSkill, defenderSkill,
      initiatorTotal, defenderTotal,
      initiatorWins, config.description
    )
  };
}

/**
 * Generate contested check result message
 */
function generateContestMessage(initiator, defender, initSkill, defSkill, initTotal, defTotal, initiatorWins, description) {
  const initName = initiator.name || initiator.role || 'Initiator';
  const defName = defender.name || defender.role || 'Defender';
  
  const initSkillCap = initSkill.charAt(0).toUpperCase() + initSkill.slice(1);
  const defSkillCap = defSkill.charAt(0).toUpperCase() + defSkill.slice(1);
  
  if (initiatorWins) {
    return `${description}: ${initName}'s ${initSkillCap} (${initTotal}) beats ${defName}'s ${defSkillCap} (${defTotal})! ${initName} succeeds!`;
  }
  
  if (initTotal === defTotal) {
    return `${description}: ${initName}'s ${initSkillCap} (${initTotal}) ties ${defName}'s ${defSkillCap} (${defTotal}). Tie goes to defender - ${defName} wins!`;
  }
  
  return `${description}: ${initName}'s ${initSkillCap} (${initTotal}) vs ${defName}'s ${defSkillCap} (${defTotal}). ${defName} resists!`;
}

// ============================================================================
// GRAPPLE & SHOVE SPECIFIC
// ============================================================================

/**
 * Attempt to grapple a target (synchronous version)
 * @param {Object} grappler - Character attempting grapple
 * @param {Object} target - Target to grapple
 * @param {Object} options - Grapple options
 * @returns {Object} Grapple result
 */
export function attemptGrapple(grappler, target, options = {}) {
  // Size check - can't grapple creatures more than one size larger
  const sizeOrder = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
  const grapplerSizeIndex = sizeOrder.indexOf((grappler.size || 'medium').toLowerCase());
  const targetSizeIndex = sizeOrder.indexOf((target.size || 'medium').toLowerCase());
  
  if (targetSizeIndex - grapplerSizeIndex > 1) {
    return {
      success: false,
      canAttempt: false,
      message: `${grappler.name || grappler.role} cannot grapple ${target.name || target.role} - target is too large!`
    };
  }
  
  const result = resolveContestedCheck(grappler, target, CONTEST_TYPES.GRAPPLE, options);
  
  return {
    ...result,
    canAttempt: true,
    success: result.initiatorWins,
    condition: result.initiatorWins ? 'grappled' : null
  };
}

/**
 * Attempt to grapple a target with 3D dice support (async version)
 * @param {Object} grappler - Character attempting grapple
 * @param {Object} target - Target to grapple
 * @param {Object} options - Grapple options including 3D dice settings
 * @returns {Promise<Object>} Grapple result
 */
export async function attemptGrappleWith3DDice(grappler, target, options = {}) {
  // Size check - can't grapple creatures more than one size larger
  const sizeOrder = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
  const grapplerSizeIndex = sizeOrder.indexOf((grappler.size || 'medium').toLowerCase());
  const targetSizeIndex = sizeOrder.indexOf((target.size || 'medium').toLowerCase());
  
  if (targetSizeIndex - grapplerSizeIndex > 1) {
    return {
      success: false,
      canAttempt: false,
      message: `${grappler.name || grappler.role} cannot grapple ${target.name || target.role} - target is too large!`
    };
  }
  
  const result = await resolveContestedCheckWith3DDice(grappler, target, CONTEST_TYPES.GRAPPLE, options);
  
  return {
    ...result,
    canAttempt: true,
    success: result.initiatorWins,
    condition: result.initiatorWins ? 'grappled' : null
  };
}

/**
 * Attempt to shove a target (synchronous version)
 * @param {Object} shover - Character attempting shove
 * @param {Object} target - Target to shove
 * @param {string} shoveType - 'prone' or 'push'
 * @param {Object} options - Shove options
 * @returns {Object} Shove result
 */
export function attemptShove(shover, target, shoveType = 'prone', options = {}) {
  // Size check - can't shove creatures more than one size larger
  const sizeOrder = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
  const shoverSizeIndex = sizeOrder.indexOf((shover.size || 'medium').toLowerCase());
  const targetSizeIndex = sizeOrder.indexOf((target.size || 'medium').toLowerCase());
  
  if (targetSizeIndex - shoverSizeIndex > 1) {
    return {
      success: false,
      canAttempt: false,
      message: `${shover.name || shover.role} cannot shove ${target.name || target.role} - target is too large!`
    };
  }
  
  const result = resolveContestedCheck(shover, target, CONTEST_TYPES.SHOVE, options);
  
  let effect = null;
  if (result.initiatorWins) {
    effect = shoveType === 'push' ? 'pushed_5ft' : 'prone';
  }
  
  return {
    ...result,
    canAttempt: true,
    success: result.initiatorWins,
    shoveType,
    condition: effect
  };
}

/**
 * Attempt to shove a target with 3D dice support (async version)
 * @param {Object} shover - Character attempting shove
 * @param {Object} target - Target to shove
 * @param {string} shoveType - 'prone' or 'push'
 * @param {Object} options - Shove options including 3D dice settings
 * @returns {Promise<Object>} Shove result
 */
export async function attemptShoveWith3DDice(shover, target, shoveType = 'prone', options = {}) {
  // Size check - can't shove creatures more than one size larger
  const sizeOrder = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
  const shoverSizeIndex = sizeOrder.indexOf((shover.size || 'medium').toLowerCase());
  const targetSizeIndex = sizeOrder.indexOf((target.size || 'medium').toLowerCase());
  
  if (targetSizeIndex - shoverSizeIndex > 1) {
    return {
      success: false,
      canAttempt: false,
      message: `${shover.name || shover.role} cannot shove ${target.name || target.role} - target is too large!`
    };
  }
  
  const result = await resolveContestedCheckWith3DDice(shover, target, CONTEST_TYPES.SHOVE, options);
  
  let effect = null;
  if (result.initiatorWins) {
    effect = shoveType === 'push' ? 'pushed_5ft' : 'prone';
  }
  
  return {
    ...result,
    canAttempt: true,
    success: result.initiatorWins,
    shoveType,
    condition: effect
  };
}

/**
 * Attempt to escape a grapple
 * @param {Object} grappled - Character trying to escape
 * @param {Object} grappler - Character holding the grapple
 * @param {Object} options - Escape options
 * @returns {Object} Escape result
 */
export function attemptEscapeGrapple(grappled, grappler, options = {}) {
  const {
    useAcrobatics = null, // null = auto-pick best, true = acrobatics, false = athletics
    ...restOptions
  } = options;
  
  // Determine which skill the escapee uses
  let defenderSkillChoice;
  if (useAcrobatics === true) {
    defenderSkillChoice = 'acrobatics';
  } else if (useAcrobatics === false) {
    defenderSkillChoice = 'athletics';
  }
  // null = let resolveContestedCheck auto-pick
  
  // For escape, the grappled creature is the "initiator" of the contest
  // and the grappler is the "defender"
  const result = resolveContestedCheck(grappled, grappler, CONTEST_TYPES.GRAPPLE, {
    ...restOptions,
    defenderSkillChoice
  });
  
  return {
    ...result,
    success: result.initiatorWins,
    escaped: result.initiatorWins,
    message: result.initiatorWins 
      ? `${grappled.name || grappled.role} escapes the grapple!`
      : `${grappled.name || grappled.role} fails to escape the grapple.`
  };
}

// ============================================================================
// PASSIVE CHECKS
// ============================================================================

/**
 * Calculate passive check score
 * Formula: 10 + skill modifier + special bonuses
 * @param {Object} character - Character object
 * @param {string} skillName - Skill name
 * @param {Object} options - Options for passive check
 * @returns {number} Passive check value
 */
export function getPassiveScore(character, skillName, options = {}) {
  const {
    advantageBonus = 0, // +5 if character has advantage on this check
    disadvantageBonus = 0, // -5 if character has disadvantage
    additionalBonus = 0 // Other bonuses (e.g., Observant feat)
  } = options;
  
  const skillMod = getSkillModifier(character, skillName);
  
  return 10 + skillMod + advantageBonus + disadvantageBonus + additionalBonus;
}

/**
 * Get passive Perception score
 * @param {Object} character - Character object
 * @param {Object} options - Options
 * @returns {number} Passive Perception
 */
export function getPassivePerception(character, options = {}) {
  // Check for Observant feat
  const hasObservant = character.feats?.some(f => 
    f.name?.toLowerCase() === 'observant' || f.toLowerCase?.() === 'observant'
  );
  
  return getPassiveScore(character, 'perception', {
    ...options,
    additionalBonus: (options.additionalBonus || 0) + (hasObservant ? 5 : 0)
  });
}

/**
 * Get passive Investigation score
 * @param {Object} character - Character object
 * @param {Object} options - Options
 * @returns {number} Passive Investigation
 */
export function getPassiveInvestigation(character, options = {}) {
  // Check for Observant feat
  const hasObservant = character.feats?.some(f => 
    f.name?.toLowerCase() === 'observant' || f.toLowerCase?.() === 'observant'
  );
  
  return getPassiveScore(character, 'investigation', {
    ...options,
    additionalBonus: (options.additionalBonus || 0) + (hasObservant ? 5 : 0)
  });
}

/**
 * Get passive Insight score
 * @param {Object} character - Character object
 * @param {Object} options - Options
 * @returns {number} Passive Insight
 */
export function getPassiveInsight(character, options = {}) {
  return getPassiveScore(character, 'insight', options);
}

/**
 * Check if an active roll beats a passive score
 * @param {number} activeRoll - Result of active check
 * @param {number} passiveScore - Passive score to beat
 * @returns {boolean} True if active roll wins
 */
export function activeBeatsPassive(activeRoll, passiveScore) {
  return activeRoll >= passiveScore;
}

// ============================================================================
// SKILL CHECK RESOLUTION
// ============================================================================

/**
 * Resolve a skill check against a DC
 * @param {Object} character - Character making the check
 * @param {string} skillName - Skill to use
 * @param {number} dc - Difficulty Class
 * @param {Object} options - Check options
 * @returns {Object} Skill check result
 */
export function resolveSkillCheck(character, skillName, dc, options = {}) {
  const {
    advantage = false,
    disadvantage = false,
    bonusMod = 0,
    source = 'Check'
  } = options;
  
  // Determine roll type
  let rollType = 'normal';
  if (advantage && !disadvantage) rollType = 'advantage';
  if (disadvantage && !advantage) rollType = 'disadvantage';
  
  // Roll the check
  const d20Result = rollD20(rollType);
  const skillMod = getSkillModifier(character, skillName) + bonusMod;
  const total = d20Result.finalRoll + skillMod;
  
  // Nat 20 is often treated as auto-success in skill checks (DM discretion)
  // Nat 1 is not necessarily auto-fail for skill checks
  const success = total >= dc;
  
  return {
    character: character.name || character.role,
    skill: skillName,
    dc,
    roll: {
      rolls: d20Result.rolls,
      finalRoll: d20Result.finalRoll,
      modifier: skillMod,
      total,
      rollType
    },
    isCrit: d20Result.isCrit,
    isFumble: d20Result.isFumble,
    success,
    source,
    message: `${character.name || character.role} rolls ${skillName}: ${total} vs DC ${dc} - ${success ? 'Success!' : 'Failure.'}`
  };
}

// ============================================================================
// ABILITY CHECK RESOLUTION
// ============================================================================

/**
 * Resolve a raw ability check (no skill proficiency)
 * @param {Object} character - Character making the check
 * @param {string} ability - Ability to use
 * @param {number} dc - Difficulty Class
 * @param {Object} options - Check options
 * @returns {Object} Ability check result
 */
export function resolveAbilityCheck(character, ability, dc, options = {}) {
  const {
    advantage = false,
    disadvantage = false,
    bonusMod = 0,
    source = 'Check'
  } = options;
  
  // Determine roll type
  let rollType = 'normal';
  if (advantage && !disadvantage) rollType = 'advantage';
  if (disadvantage && !advantage) rollType = 'disadvantage';
  
  // Roll the check
  const d20Result = rollD20(rollType);
  const abilityMod = getAbilityModifier(character, ability) + bonusMod;
  const total = d20Result.finalRoll + abilityMod;
  
  const success = total >= dc;
  
  return {
    character: character.name || character.role,
    ability,
    dc,
    roll: {
      rolls: d20Result.rolls,
      finalRoll: d20Result.finalRoll,
      modifier: abilityMod,
      total,
      rollType
    },
    isCrit: d20Result.isCrit,
    isFumble: d20Result.isFumble,
    success,
    source,
    message: `${character.name || character.role} rolls ${ability.toUpperCase()} check: ${total} vs DC ${dc} - ${success ? 'Success!' : 'Failure.'}`
  };
}

// ============================================================================
// EXPORT DEFAULT
// ============================================================================

export default {
  // Constants
  ABILITY_SCORES,
  SKILL_TO_ABILITY,
  CONTEST_TYPES,
  CONTEST_CONFIGS,
  
  // Utility functions
  getAbilityScore,
  getAbilityModifier,
  getProficiencyBonus,
  isProficientInSkill,
  hasExpertise,
  isProficientInSave,
  getSkillModifier,
  getSaveModifier,
  shouldUse3DDice,
  
  // Dice rolling
  rollD20,
  rollD20With3DDice,
  
  // Attack resolution
  resolveAttackRoll,
  
  // Saving throws
  resolveSavingThrow,
  resolveSavingThrowWith3DDice,
  resolveDeathSaveWith3DDice,
  resolveConcentrationCheckWith3DDice,
  
  // Contested checks
  resolveContestedCheck,
  resolveContestedCheckWith3DDice,
  attemptGrapple,
  attemptGrappleWith3DDice,
  attemptShove,
  attemptShoveWith3DDice,
  attemptEscapeGrapple,
  
  // Passive checks
  getPassiveScore,
  getPassivePerception,
  getPassiveInvestigation,
  getPassiveInsight,
  activeBeatsPassive,
  
  // Skill/Ability checks
  resolveSkillCheck,
  resolveAbilityCheck
};
