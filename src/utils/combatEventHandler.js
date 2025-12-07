/**
 * combatEventHandler.js
 * Handles combat events and triggers crowd favor updates with visual feedback
 * 
 * This utility detects combat events and dispatches the appropriate actions
 * to update crowd favor and show popups in Gauntlet mode.
 */

import { COMBAT_EVENT_FAVOR_CHANGES } from '../systems/ShowboatSystem';
import { calculateCombatEventFavor } from './crowdFavorCalculation';

/**
 * Event types that affect crowd favor
 */
export const COMBAT_EVENTS = {
  KILL_ENEMY: 'KILL_ENEMY',
  CRITICAL_HIT: 'CRITICAL_HIT',
  CRITICAL_MISS: 'CRITICAL_MISS',
  DROPPED_TO_ZERO: 'DROPPED_TO_ZERO',
  REVIVE_ALLY: 'REVIVE_ALLY',
  OVERKILL: 'OVERKILL',
  KILL_STEAL: 'KILL_STEAL',
  KILL_STOLEN_FROM: 'KILL_STOLEN_FROM',
  QUICK_COMBAT: 'QUICK_COMBAT',
  LONG_COMBAT: 'LONG_COMBAT',
  FRIENDLY_FIRE: 'FRIENDLY_FIRE',
  CREATIVE_ENVIRONMENT: 'CREATIVE_ENVIRONMENT'
};

/**
 * Process a combat event and update crowd favor if in Gauntlet mode
 * @param {Function} dispatch - Redux dispatch function
 * @param {Object} state - Current game state
 * @param {string} eventType - Type of combat event (from COMBAT_EVENTS)
 * @param {string} characterId - ID of the character affected
 * @param {Object} eventData - Additional event data
 */
export function processCombatEvent(dispatch, state, eventType, characterId, eventData = {}) {
  // Only process in Gauntlet mode
  if (!state.gauntletModeActive) return;
  
  // Check if character has crowd favor tracking
  const characterFavor = state.crowdFavor?.[characterId];
  if (!characterFavor) return;
  
  // Calculate favor change
  const { change, description } = calculateCombatEventFavor(eventType, eventData);
  
  // If no change, skip
  if (change === 0) return;
  
  // Get character name for popup
  const character = state.characters?.find(c => c.id === characterId) ||
                    state.turnOrder?.find(t => t.id === characterId);
  const characterName = character?.name || character?.role || 'Unknown';
  
  // Dispatch favor update
  dispatch({
    type: 'PROCESS_COMBAT_EVENT_FAVOR',
    payload: {
      characterId,
      eventType,
      eventData
    }
  });
  
  // Update combat stats
  dispatch({
    type: 'UPDATE_CROWD_FAVOR_COMBAT_STATS',
    payload: {
      characterId,
      stat: getStatForEvent(eventType),
      value: 1
    }
  });
  
  // Show popup
  dispatch({
    type: 'SHOW_CROWD_FAVOR_POPUP',
    payload: {
      change,
      description,
      characterName,
      characterId,
      eventType
    }
  });
  
  // Log to combat log
  dispatch({
    type: 'ADD_COMBAT_LOG_ENTRY',
    payload: {
      type: 'crowd_favor',
      characterId,
      characterName,
      eventType,
      change,
      description
    }
  });
}

/**
 * Get the stat name for tracking based on event type
 */
function getStatForEvent(eventType) {
  switch (eventType) {
    case COMBAT_EVENTS.KILL_ENEMY:
      return 'kills';
    case COMBAT_EVENTS.CRITICAL_HIT:
      return 'criticalHits';
    case COMBAT_EVENTS.CRITICAL_MISS:
      return 'criticalMisses';
    case COMBAT_EVENTS.DROPPED_TO_ZERO:
      return 'timesDown';
    case COMBAT_EVENTS.REVIVE_ALLY:
      return 'alliesRevived';
    case COMBAT_EVENTS.OVERKILL:
      return 'overkills';
    case COMBAT_EVENTS.FRIENDLY_FIRE:
      return 'friendlyFireIncidents';
    default:
      return eventType.toLowerCase();
  }
}

/**
 * Handle a kill event with overkill detection
 * @param {Function} dispatch - Redux dispatch
 * @param {Object} state - Game state
 * @param {string} killerId - ID of the character who got the kill
 * @param {Object} target - The killed target
 * @param {number} damage - Damage dealt
 * @param {Object} options - Additional options (isCritical, etc.)
 */
export function handleKillEvent(dispatch, state, killerId, target, damage, options = {}) {
  const { isCritical = false, lastDamageSource = null } = options;
  
  // Process the kill
  processCombatEvent(dispatch, state, COMBAT_EVENTS.KILL_ENEMY, killerId, {
    targetName: target.name || target.role,
    targetCR: target.cr || target.level || 1
  });
  
  // Check for overkill (damage > 50% of max HP)
  const maxHp = target.maxHp || target.hp || 10;
  const overkillPercent = (damage / maxHp) * 100;
  
  if (overkillPercent > 50) {
    processCombatEvent(dispatch, state, COMBAT_EVENTS.OVERKILL, killerId, {
      overkillPercent,
      targetName: target.name || target.role
    });
  }
  
  // Check for kill steal (different from last damage source)
  if (lastDamageSource && lastDamageSource !== killerId) {
    // Give bonus to kill stealer
    processCombatEvent(dispatch, state, COMBAT_EVENTS.KILL_STEAL, killerId, {
      stolenFrom: lastDamageSource
    });
    
    // Penalty to the one who was stolen from
    processCombatEvent(dispatch, state, COMBAT_EVENTS.KILL_STOLEN_FROM, lastDamageSource, {
      stolenBy: killerId
    });
  }
}

/**
 * Handle an attack result
 * @param {Function} dispatch - Redux dispatch
 * @param {Object} state - Game state
 * @param {string} attackerId - ID of the attacker
 * @param {Object} attackResult - Result of the attack
 */
export function handleAttackResult(dispatch, state, attackerId, attackResult) {
  const { 
    isNat20 = false, 
    isNat1 = false, 
    isHit = false, 
    damage = 0,
    targetId,
    isFirstAttack = false 
  } = attackResult;
  
  // Handle critical hit
  if (isNat20 || attackResult.isCritical) {
    processCombatEvent(dispatch, state, COMBAT_EVENTS.CRITICAL_HIT, attackerId, {
      damage,
      isFirstAttack
    });
  }
  
  // Handle critical miss
  if (isNat1) {
    processCombatEvent(dispatch, state, COMBAT_EVENTS.CRITICAL_MISS, attackerId, {});
  }
  
  // Check for friendly fire (hitting an ally)
  if (isHit && targetId) {
    const target = state.characters?.find(c => c.id === targetId);
    const attacker = state.characters?.find(c => c.id === attackerId);
    
    // Both are player characters = friendly fire
    if (target && attacker) {
      processCombatEvent(dispatch, state, COMBAT_EVENTS.FRIENDLY_FIRE, attackerId, {
        targetName: target.name || target.role,
        damage
      });
    }
  }
}

/**
 * Handle a healing event
 * @param {Function} dispatch - Redux dispatch
 * @param {Object} state - Game state
 * @param {string} healerId - ID of the healer
 * @param {string} targetId - ID of the target
 * @param {number} healAmount - Amount healed
 * @param {boolean} revivedFromZero - Whether target was at 0 HP
 */
export function handleHealEvent(dispatch, state, healerId, targetId, healAmount, revivedFromZero = false) {
  // Check if target was revived from 0 HP
  if (revivedFromZero && healerId !== targetId) {
    processCombatEvent(dispatch, state, COMBAT_EVENTS.REVIVE_ALLY, healerId, {
      targetId,
      healAmount
    });
  }
}

/**
 * Handle a character being dropped to 0 HP
 * @param {Function} dispatch - Redux dispatch
 * @param {Object} state - Game state
 * @param {string} characterId - ID of the character who fell
 */
export function handleCharacterDown(dispatch, state, characterId) {
  // Only track for player characters
  const character = state.characters?.find(c => c.id === characterId);
  if (!character) return;
  
  processCombatEvent(dispatch, state, COMBAT_EVENTS.DROPPED_TO_ZERO, characterId, {});
}

/**
 * Handle end of combat - check for quick/long combat bonuses
 * @param {Function} dispatch - Redux dispatch
 * @param {Object} state - Game state
 * @param {number} roundsElapsed - Number of combat rounds
 * @param {boolean} victory - Whether players won
 */
export function handleCombatEnd(dispatch, state, roundsElapsed, victory) {
  if (!state.gauntletModeActive) return;
  
  // Get all player character IDs
  const playerCharacterIds = (state.characters || [])
    .filter(c => c.isPlayer)
    .map(c => c.id);
  
  // Quick combat bonus (< 3 rounds)
  if (victory && roundsElapsed < 3) {
    playerCharacterIds.forEach(charId => {
      processCombatEvent(dispatch, state, COMBAT_EVENTS.QUICK_COMBAT, charId, {
        rounds: roundsElapsed
      });
    });
  }
  
  // Long combat penalty (> 10 rounds)
  if (roundsElapsed > 10) {
    playerCharacterIds.forEach(charId => {
      processCombatEvent(dispatch, state, COMBAT_EVENTS.LONG_COMBAT, charId, {
        rounds: roundsElapsed
      });
    });
  }
}

/**
 * Handle creative environment use (called by DM/system when player uses environment)
 * @param {Function} dispatch - Redux dispatch
 * @param {Object} state - Game state
 * @param {string} characterId - Character who used environment
 * @param {string} description - Description of what they did
 */
export function handleCreativeEnvironmentUse(dispatch, state, characterId, description) {
  processCombatEvent(dispatch, state, COMBAT_EVENTS.CREATIVE_ENVIRONMENT, characterId, {
    description
  });
}

/**
 * Create a combat event handler hook for use in components
 * @param {Function} dispatch - Redux dispatch
 * @param {Object} state - Game state
 * @returns {Object} Handler functions
 */
export function createCombatEventHandler(dispatch, state) {
  return {
    onKill: (killerId, target, damage, options) => 
      handleKillEvent(dispatch, state, killerId, target, damage, options),
    
    onAttackResult: (attackerId, result) => 
      handleAttackResult(dispatch, state, attackerId, result),
    
    onHeal: (healerId, targetId, amount, revived) => 
      handleHealEvent(dispatch, state, healerId, targetId, amount, revived),
    
    onCharacterDown: (characterId) => 
      handleCharacterDown(dispatch, state, characterId),
    
    onCombatEnd: (rounds, victory) => 
      handleCombatEnd(dispatch, state, rounds, victory),
    
    onCreativeUse: (characterId, description) => 
      handleCreativeEnvironmentUse(dispatch, state, characterId, description),
    
    // Generic event processor
    processEvent: (eventType, characterId, eventData) =>
      processCombatEvent(dispatch, state, eventType, characterId, eventData)
  };
}

export default {
  COMBAT_EVENTS,
  processCombatEvent,
  handleKillEvent,
  handleAttackResult,
  handleHealEvent,
  handleCharacterDown,
  handleCombatEnd,
  handleCreativeEnvironmentUse,
  createCombatEventHandler
};
