/**
 * rollHelpers.js
 * Unified roll interface that abstracts dice mode (auto, manual, 3D)
 * Provides standardized roll requests and results for the action system
 */

import { rollDice } from './dice';
import { calculateSkillModifier, calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter';
import { getTotalBonus, BONUS_TYPES } from '../systems/SpellEffectManager';

/**
 * Roll types for categorization
 */
export const ROLL_TYPES = {
  SKILL: 'skill',
  ABILITY: 'ability',
  ATTACK: 'attack',
  DAMAGE: 'damage',
  SAVE: 'save',
  INITIATIVE: 'initiative',
  CONTEST: 'contest'
};

/**
 * Dice modes matching HUD settings
 */
export const DICE_MODES = {
  AUTO: 'auto',           // Instant auto-roll
  DIGITAL: 'digital',     // 3D dice animation
  MANUAL_RAW: 'manual-raw',   // Manual input, add modifier
  MANUAL_TOTAL: 'manual-total' // Manual input, final total
};

/**
 * Create a standardized roll request
 * @param {Object} options - Roll options
 * @returns {Object} Roll request object
 */
export function createRollRequest({
  notation = '1d20',
  modifier = 0,
  rollType = ROLL_TYPES.SKILL,
  label = 'Roll',
  advantage = false,
  disadvantage = false,
  critRange = 20,
  rollerId = null,
  rollerName = 'Unknown',
  targetAC = null,
  targetDC = null
}) {
  return {
    notation,
    modifier,
    rollType,
    label,
    advantage,
    disadvantage,
    critRange,
    rollerId,
    rollerName,
    targetAC,
    targetDC,
    timestamp: Date.now()
  };
}

/**
 * Create a standardized roll result
 * @param {Object} options - Result options
 * @returns {Object} Roll result object
 */
export function createRollResult({
  total,
  rolls,
  modifier = 0,
  raw = null,
  isCrit = false,
  isFumble = false,
  mode = DICE_MODES.AUTO,
  success = null,
  rollType = ROLL_TYPES.SKILL,
  label = 'Roll'
}) {
  return {
    total,
    rolls: Array.isArray(rolls) ? rolls : [rolls],
    modifier,
    raw: raw !== null ? raw : (Array.isArray(rolls) ? rolls.reduce((a, b) => a + b, 0) : rolls),
    isCrit,
    isFumble,
    mode,
    success,
    rollType,
    label,
    timestamp: Date.now()
  };
}

/**
 * Execute an auto roll immediately
 * @param {Object} request - Roll request
 * @returns {Object} Roll result
 */
export function executeAutoRoll(request) {
  const { notation, modifier, advantage, disadvantage, critRange, targetAC, targetDC, rollType, label } = request;
  
  let rollResult;
  let rolls = [];
  let finalRoll;
  
  // Handle advantage/disadvantage
  if (advantage || disadvantage) {
    const roll1 = rollDice(notation);
    const roll2 = rollDice(notation);
    
    rolls = [roll1.total, roll2.total];
    
    if (advantage) {
      finalRoll = Math.max(roll1.total, roll2.total);
    } else {
      finalRoll = Math.min(roll1.total, roll2.total);
    }
    
    rollResult = { total: finalRoll, rolls };
  } else {
    rollResult = rollDice(notation);
    rolls = rollResult.rolls || [rollResult.total];
    finalRoll = rollResult.total;
  }
  
  const total = finalRoll + modifier;
  
  // Check for crit/fumble (only on d20 rolls)
  const isCrit = notation.includes('d20') && finalRoll >= critRange;
  const isFumble = notation.includes('d20') && finalRoll === 1;
  
  // Determine success
  let success = null;
  if (targetAC !== null) {
    success = total >= targetAC;
  } else if (targetDC !== null) {
    success = total >= targetDC;
  }
  
  return createRollResult({
    total,
    rolls,
    modifier,
    raw: finalRoll,
    isCrit,
    isFumble,
    mode: DICE_MODES.AUTO,
    success,
    rollType,
    label
  });
}

/**
 * Calculate skill check modifier for a character
 * @param {Object} character - Character object
 * @param {string} skill - Skill name
 * @returns {number} Total modifier
 */
export function getSkillModifier(character, skill) {
  if (!character) return 0;
  
  // Use the model function if available
  if (typeof calculateSkillModifier === 'function') {
    const result = calculateSkillModifier(character, skill);
    // calculateSkillModifier may return number or object with modifier property
    return typeof result === 'number' ? result : (result?.modifier || 0);
  }
  
  // Fallback calculation
  const skillConfig = SKILL_ABILITIES[skill.toLowerCase()];
  if (!skillConfig) return 0;
  
  const abilityScore = getTotalAbilityScore(character.abilityScores?.[skillConfig.ability]) || 10;
  const abilityMod = Math.floor((abilityScore - 10) / 2);
  
  const profBonus = calculateProficiencyBonus(character.level) || 2;
  const skillData = character.skills?.[skill];
  
  let total = abilityMod;
  if (skillData?.proficient) {
    total += profBonus;
  }
  if (skillData?.expertise) {
    total += profBonus; // Double proficiency
  }
  
  return total;
}

/**
 * Skill to ability mapping
 */
const SKILL_ABILITIES = {
  acrobatics: { ability: 'dexterity' },
  animalhandling: { ability: 'wisdom' },
  arcana: { ability: 'intelligence' },
  athletics: { ability: 'strength' },
  deception: { ability: 'charisma' },
  history: { ability: 'intelligence' },
  insight: { ability: 'wisdom' },
  intimidation: { ability: 'charisma' },
  investigation: { ability: 'intelligence' },
  medicine: { ability: 'wisdom' },
  nature: { ability: 'intelligence' },
  perception: { ability: 'wisdom' },
  performance: { ability: 'charisma' },
  persuasion: { ability: 'charisma' },
  religion: { ability: 'intelligence' },
  sleightofhand: { ability: 'dexterity' },
  stealth: { ability: 'dexterity' },
  survival: { ability: 'wisdom' }
};

/**
 * Get ability modifier for a character
 * @param {Object} character - Character object
 * @param {string} ability - Ability name
 * @returns {number} Ability modifier
 */
export function getAbilityModifier(character, ability) {
  if (!character?.abilityScores) return 0;
  
  const score = getTotalAbilityScore(character.abilityScores[ability]) || 10;
  return Math.floor((score - 10) / 2);
}

/**
 * Get attack bonus for a character's attack
 * @param {Object} character - Character object
 * @param {Object} options - Attack options
 * @returns {number} Attack bonus
 */
export function getAttackBonus(character, { ability = 'strength', proficient = true, weaponBonus = 0 } = {}) {
  if (!character) return 0;
  
  const abilityMod = getAbilityModifier(character, ability);
  const profBonus = proficient ? (calculateProficiencyBonus(character.level) || 2) : 0;
  
  return abilityMod + profBonus + weaponBonus;
}

/**
 * Create a skill check roll request
 * @param {Object} character - Character object
 * @param {string} skill - Skill name
 * @param {Object} options - Additional options
 * @returns {Object} Roll request
 */
export function createSkillCheckRequest(character, skill, options = {}) {
  const modifier = getSkillModifier(character, skill);
  
  return createRollRequest({
    notation: '1d20',
    modifier,
    rollType: ROLL_TYPES.SKILL,
    label: `${skill.charAt(0).toUpperCase() + skill.slice(1)} Check`,
    rollerId: character?.id,
    rollerName: character?.name || 'Unknown',
    ...options
  });
}

/**
 * Create an attack roll request
 * @param {Object} character - Character object
 * @param {Object} weapon - Weapon data (optional)
 * @param {Object} options - Additional options
 * @returns {Object} Roll request
 */
export function createAttackRollRequest(character, weapon = null, options = {}) {
  let ability = 'strength';
  let proficient = true;
  let weaponBonus = 0;
  let label = 'Attack';
  
  if (weapon) {
    // Determine ability (ranged/finesse use DEX)
    const isRanged = weapon.weaponType === 'ranged' || weapon.range?.long;
    const isFinesse = weapon.property?.includes('F') || weapon.properties?.includes('finesse');
    
    if (isRanged) {
      ability = 'dexterity';
    } else if (isFinesse) {
      const strMod = getAbilityModifier(character, 'strength');
      const dexMod = getAbilityModifier(character, 'dexterity');
      ability = dexMod > strMod ? 'dexterity' : 'strength';
    }
    
    weaponBonus = weapon.bonus || 0;
    label = `${weapon.name} Attack`;
  }
  
  const modifier = getAttackBonus(character, { ability, proficient, weaponBonus });
  
  return createRollRequest({
    notation: '1d20',
    modifier,
    rollType: ROLL_TYPES.ATTACK,
    label,
    rollerId: character?.id,
    rollerName: character?.name || 'Unknown',
    ...options
  });
}

/**
 * Create a damage roll request
 * @param {Object} options - Damage options
 * @returns {Object} Roll request
 */
export function createDamageRollRequest({ 
  dice = '1d6', 
  damageType = 'bludgeoning', 
  modifier = 0, 
  label = 'Damage',
  rollerId = null,
  rollerName = 'Unknown',
  isCrit = false
}) {
  // Double dice on crit
  let notation = dice;
  if (isCrit) {
    const match = dice.match(/(\d+)d(\d+)/);
    if (match) {
      notation = `${parseInt(match[1]) * 2}d${match[2]}`;
    }
  }
  
  return createRollRequest({
    notation,
    modifier,
    rollType: ROLL_TYPES.DAMAGE,
    label: `${label} (${damageType})`,
    rollerId,
    rollerName
  });
}

/**
 * Create a contested check request pair
 * @param {Object} actor - Acting character
 * @param {Object} target - Target character/creature
 * @param {Object} options - Contest options
 * @returns {Object} { actorRequest, targetRequest }
 */
export function createContestedCheckRequests(actor, target, { 
  actorSkill = 'athletics',
  targetSkills = ['athletics', 'acrobatics'],
  label = 'Contested Check'
}) {
  const actorRequest = createSkillCheckRequest(actor, actorSkill, {
    label: `${label} (${actor?.name || 'Actor'})`
  });
  
  // For NPCs, we might auto-select the better skill
  // For PCs, they can choose
  const targetSkill = targetSkills[0]; // Default to first option
  const targetRequest = createSkillCheckRequest(target, targetSkill, {
    label: `${label} (${target?.name || 'Target'})`,
    rollerId: target?.id,
    rollerName: target?.name || 'Target'
  });
  
  return { actorRequest, targetRequest };
}

/**
 * Compare two roll results for a contested check
 * @param {Object} actorResult - Actor's roll result
 * @param {Object} targetResult - Target's roll result
 * @returns {Object} { winner: 'actor'|'target'|'tie', actorTotal, targetTotal }
 */
export function resolveContest(actorResult, targetResult) {
  const actorTotal = actorResult.total;
  const targetTotal = targetResult.total;
  
  let winner = 'tie';
  if (actorTotal > targetTotal) {
    winner = 'actor';
  } else if (targetTotal > actorTotal) {
    winner = 'target';
  }
  // Ties go to the defender (target) in 5e
  if (winner === 'tie') {
    winner = 'target';
  }
  
  return {
    winner,
    actorTotal,
    targetTotal,
    margin: Math.abs(actorTotal - targetTotal)
  };
}

/**
 * Dispatch a 3D dice roll through the game context
 * @param {Function} dispatch - Game context dispatch function
 * @param {Object} request - Roll request
 * @param {Object} options - Display options
 * @returns {Promise<Object>} Roll result promise
 */
export function dispatch3DDiceRoll(dispatch, request, options = {}) {
  return new Promise((resolve) => {
    dispatch({
      type: 'SHOW_3D_DICE',
      payload: {
        notation: request.notation,
        autoRoll: true,
        position: options.position || 'center',
        rollerId: request.rollerId,
        rollerName: request.rollerName,
        rollType: request.rollType,
        rollLabel: request.label,
        modifier: request.modifier,
        diceColor: options.diceColor || '#9b59b6',
        diceScale: options.diceScale || 6,
        showPopup: options.showPopup !== false,
        popupDuration: options.popupDuration || 3000,
        onComplete: (diceResult) => {
          const total = diceResult.total + request.modifier;
          const isCrit = request.notation.includes('d20') && diceResult.total >= (request.critRange || 20);
          const isFumble = request.notation.includes('d20') && diceResult.total === 1;
          
          let success = null;
          if (request.targetAC !== null) {
            success = total >= request.targetAC;
          } else if (request.targetDC !== null) {
            success = total >= request.targetDC;
          }
          
          resolve(createRollResult({
            total,
            rolls: diceResult.rolls || [diceResult.total],
            modifier: request.modifier,
            raw: diceResult.total,
            isCrit,
            isFumble,
            mode: DICE_MODES.DIGITAL,
            success,
            rollType: request.rollType,
            label: request.label
          }));
        }
      }
    });
  });
}

/**
 * Get the appropriate dice mode for an entity
 * @param {Object} entity - Character or monster
 * @param {Object} state - Game state
 * @returns {string} Dice mode
 */
export function getEntityDiceMode(entity, state) {
  if (!entity) return DICE_MODES.AUTO;
  
  // Check if entity is a player character
  const isPlayer = entity.isPlayer || state?.playerCharacters?.has(entity.id);
  
  if (isPlayer) {
    // Get HUD settings for player
    const hudSettings = state?.gauntletHudSettings?.[entity.hudCorner] || 
                       state?.hudSettings?.[entity.hudCorner] || {};
    return hudSettings.diceMode || DICE_MODES.DIGITAL;
  } else {
    // Use global NPC dice mode
    return state?.settings?.npcDiceMode || DICE_MODES.AUTO;
  }
}

/**
 * Check if there's a DM connected
 * @param {Object} state - Game state
 * @returns {boolean}
 */
export function isDMConnected(state) {
  // Check for DM in connected users
  const users = state?.connectedUsers || [];
  return users.some(user => user.role === 'dm' || user.role === 'DM');
}

// ========================================================================
// SPELL EFFECT BONUS INTEGRATION
// ========================================================================

/**
 * Get spell effect bonus for attack rolls (e.g., Bless adds +1d4)
 * @param {Object} activeEffects - Active effects state from game context
 * @param {string} attackerId - ID of the attacking entity
 * @returns {Object} { total: number, rolls: Array, sources: Array }
 */
export function getAttackRollBonus(activeEffects, attackerId) {
  if (!activeEffects || !attackerId) {
    return { total: 0, rolls: [], sources: [] };
  }
  
  const { total, rolls } = getTotalBonus(activeEffects, attackerId, BONUS_TYPES.ATTACK_ROLL);
  
  return {
    total,
    rolls,
    sources: rolls.map(r => r.source)
  };
}

/**
 * Get spell effect bonus for saving throws (e.g., Bless adds +1d4, Bane subtracts 1d4)
 * @param {Object} activeEffects - Active effects state from game context
 * @param {string} saverId - ID of the entity making the save
 * @returns {Object} { total: number, rolls: Array, sources: Array }
 */
export function getSavingThrowBonus(activeEffects, saverId) {
  if (!activeEffects || !saverId) {
    return { total: 0, rolls: [], sources: [] };
  }
  
  const { total, rolls } = getTotalBonus(activeEffects, saverId, BONUS_TYPES.SAVING_THROW);
  
  return {
    total,
    rolls,
    sources: rolls.map(r => r.source)
  };
}

/**
 * Get spell effect bonus for ability checks (e.g., Guidance adds +1d4)
 * @param {Object} activeEffects - Active effects state from game context
 * @param {string} entityId - ID of the entity making the check
 * @returns {Object} { total: number, rolls: Array, sources: Array }
 */
export function getAbilityCheckBonus(activeEffects, entityId) {
  if (!activeEffects || !entityId) {
    return { total: 0, rolls: [], sources: [] };
  }
  
  const { total, rolls } = getTotalBonus(activeEffects, entityId, BONUS_TYPES.ABILITY_CHECK);
  
  return {
    total,
    rolls,
    sources: rolls.map(r => r.source)
  };
}

/**
 * Get spell effect AC bonus (e.g., Shield of Faith adds +2, Shield adds +5)
 * @param {Object} activeEffects - Active effects state from game context
 * @param {string} entityId - ID of the entity
 * @returns {Object} { total: number, sources: Array }
 */
export function getACBonus(activeEffects, entityId) {
  if (!activeEffects || !entityId) {
    return { total: 0, sources: [] };
  }
  
  const { total, rolls } = getTotalBonus(activeEffects, entityId, BONUS_TYPES.AC);
  
  return {
    total,
    sources: rolls.map(r => r.source)
  };
}

/**
 * Get bonus damage from spell effects (e.g., Hex, Hunter's Mark add +1d6)
 * @param {Object} activeEffects - Active effects state from game context
 * @param {string} attackerId - ID of the attacking entity
 * @param {string} targetId - ID of the target (for effects like Hex that mark specific targets)
 * @returns {Object} { total: number, rolls: Array, damageType: string, sources: Array }
 */
export function getDamageBonus(activeEffects, attackerId, targetId = null) {
  if (!activeEffects || !attackerId) {
    return { total: 0, rolls: [], damageType: null, sources: [] };
  }
  
  // Check attacker's effects that add damage on hit (like Hex on the target)
  const attackerEffects = activeEffects[attackerId] || [];
  let total = 0;
  let rolls = [];
  let damageType = null;
  let sources = [];
  
  for (const effect of attackerEffects) {
    if (!effect.bonuses) continue;
    
    for (const bonus of effect.bonuses) {
      if (bonus.type === BONUS_TYPES.DAMAGE && bonus.onHit) {
        // Check if this effect targets a specific entity (like Hex/Hunter's Mark)
        if (targetId && effect.targetIds && !effect.targetIds.includes(targetId)) {
          continue;
        }
        
        // Roll the damage dice
        if (typeof bonus.value === 'string') {
          const match = bonus.value.match(/(\d+)d(\d+)/);
          if (match) {
            const numDice = parseInt(match[1]);
            const dieSize = parseInt(match[2]);
            let rollTotal = 0;
            for (let i = 0; i < numDice; i++) {
              rollTotal += Math.floor(Math.random() * dieSize) + 1;
            }
            total += rollTotal;
            rolls.push({ source: effect.spellName, value: rollTotal, dice: bonus.value });
            sources.push(effect.spellName);
            
            // Track damage type if specified
            if (bonus.damageType) {
              damageType = bonus.damageType;
            }
          }
        } else if (typeof bonus.value === 'number') {
          total += bonus.value;
          rolls.push({ source: effect.spellName, value: bonus.value });
          sources.push(effect.spellName);
        }
      }
    }
  }
  
  return {
    total,
    rolls,
    damageType,
    sources
  };
}

/**
 * Execute an attack roll with spell effect bonuses applied
 * @param {Object} request - Roll request
 * @param {Object} activeEffects - Active effects from game state
 * @returns {Object} Roll result with bonus breakdown
 */
export function executeAttackRollWithBonuses(request, activeEffects) {
  // Get spell bonuses for the attacker
  const spellBonus = getAttackRollBonus(activeEffects, request.rollerId);
  
  // Execute the base roll
  const baseResult = executeAutoRoll(request);
  
  // Add spell bonus to total
  const totalWithBonus = baseResult.total + spellBonus.total;
  
  // Recalculate success with bonus
  let success = baseResult.success;
  if (request.targetAC !== null) {
    success = totalWithBonus >= request.targetAC;
  }
  
  return {
    ...baseResult,
    total: totalWithBonus,
    success,
    spellBonus: spellBonus.total,
    spellBonusRolls: spellBonus.rolls,
    spellBonusSources: spellBonus.sources
  };
}

/**
 * Execute a saving throw with spell effect bonuses applied
 * @param {Object} request - Roll request
 * @param {Object} activeEffects - Active effects from game state
 * @returns {Object} Roll result with bonus breakdown
 */
export function executeSavingThrowWithBonuses(request, activeEffects) {
  // Get spell bonuses for the saver
  const spellBonus = getSavingThrowBonus(activeEffects, request.rollerId);
  
  // Execute the base roll
  const baseResult = executeAutoRoll(request);
  
  // Add spell bonus to total
  const totalWithBonus = baseResult.total + spellBonus.total;
  
  // Recalculate success with bonus
  let success = baseResult.success;
  if (request.targetDC !== null) {
    success = totalWithBonus >= request.targetDC;
  }
  
  return {
    ...baseResult,
    total: totalWithBonus,
    success,
    spellBonus: spellBonus.total,
    spellBonusRolls: spellBonus.rolls,
    spellBonusSources: spellBonus.sources
  };
}

/**
 * Execute an ability check with spell effect bonuses applied
 * @param {Object} request - Roll request
 * @param {Object} activeEffects - Active effects from game state
 * @returns {Object} Roll result with bonus breakdown
 */
export function executeAbilityCheckWithBonuses(request, activeEffects) {
  // Get spell bonuses
  const spellBonus = getAbilityCheckBonus(activeEffects, request.rollerId);
  
  // Execute the base roll
  const baseResult = executeAutoRoll(request);
  
  // Add spell bonus to total
  const totalWithBonus = baseResult.total + spellBonus.total;
  
  // Recalculate success with bonus
  let success = baseResult.success;
  if (request.targetDC !== null) {
    success = totalWithBonus >= request.targetDC;
  }
  
  return {
    ...baseResult,
    total: totalWithBonus,
    success,
    spellBonus: spellBonus.total,
    spellBonusRolls: spellBonus.rolls,
    spellBonusSources: spellBonus.sources
  };
}

export default {
  ROLL_TYPES,
  DICE_MODES,
  createRollRequest,
  createRollResult,
  executeAutoRoll,
  getSkillModifier,
  getAbilityModifier,
  getAttackBonus,
  createSkillCheckRequest,
  createAttackRollRequest,
  createDamageRollRequest,
  createContestedCheckRequests,
  resolveContest,
  dispatch3DDiceRoll,
  getEntityDiceMode,
  isDMConnected,
  // Spell effect bonus functions
  getAttackRollBonus,
  getSavingThrowBonus,
  getAbilityCheckBonus,
  getACBonus,
  getDamageBonus,
  executeAttackRollWithBonuses,
  executeSavingThrowWithBonuses,
  executeAbilityCheckWithBonuses
};
