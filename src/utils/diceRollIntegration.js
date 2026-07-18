/**
 * Dice Roll Integration Utility
 * 
 * Provides a unified interface for dice rolling that:
 * - Shows 3D dice when enabled
 * - Logs all rolls to the chat system
 * - Supports both player and monster rolls
 * - Falls back to standard dice rolling when 3D dice is disabled
 */

import { rollDice, parseDiceNotation } from './dice';

/**
 * Roll dice with full integration (3D display, chat logging, popup)
 * 
 * @param {Object} dispatch - Redux dispatch function
 * @param {Object} gameState - Current game state
 * @param {Object} options - Roll options
 * @param {string} options.notation - Dice notation (e.g., '1d20+5', '2d6')
 * @param {string} options.rollType - Type of roll ('attack', 'damage', 'save', 'skill', 'initiative', 'check')
 * @param {string} options.rollLabel - Human-readable label (e.g., 'Longsword Attack')
 * @param {string} options.rollerName - Name of the entity rolling
 * @param {string} options.rollerId - ID of the entity rolling (null for monsters/NPCs)
 * @param {string} options.rollerToken - Token/portrait image path
 * @param {string} options.position - Display position ('center' for monsters, corner for players)
 * @param {string} options.diceColor - Hex color for dice (optional)
 * @param {number} options.modifier - Additional modifier to display (parsed from notation but can override)
 * @param {number} options.popupDuration - Duration to show popup (default 3000ms)
 * @param {boolean} options.showPopup - Whether to show the result popup (default true)
 * @param {boolean} options.logToChat - Whether to log to chat (default true)
 * @param {string} options.targetName - Name of the target (for chat logging)
 * @param {Object} options.additionalChatData - Additional data for chat message
 * @returns {Promise<Object>} - Roll result { rolls: number[], total: number, modifier: number, finalTotal: number }
 */
export const rollDiceWithIntegration = (dispatch, gameState, options) => {
  return new Promise((resolve) => {
    const {
      notation,
      rollType = 'roll',
      rollLabel = 'Roll',
      rollerName = 'Unknown',
      rollerId = null,
      rollerToken = null,
      position = 'center',
      diceColor = null,
      modifier = null,
      popupDuration = 3000,
      showPopup = true,
      logToChat = true,
      targetName = null,
      selectionMode = null,
      additionalChatData = {}
    } = options;

    // Parse the notation to extract base dice and modifier
    const parsed = parseDiceNotation(notation);
    const baseNotation = parsed ? `${parsed.count}d${parsed.sides}` : notation;
    const effectiveModifier = modifier !== null ? modifier : (parsed?.modifier || 0);

    // Check if 3D dice is enabled
    const use3DDice = gameState.settings?.use3DDice;

    if (use3DDice) {
      // Use 3D dice system
      dispatch({
        type: 'SHOW_3D_DICE',
        payload: {
          notation: baseNotation,
          autoRoll: true,
          position: position,
          rollerId: rollerId,
          rollerName: rollerName,
          rollerToken: rollerToken,
          rollType: rollType,
          rollLabel: rollLabel,
          modifier: effectiveModifier,
          diceColor: diceColor,
          showPopup: showPopup,
          popupDuration: popupDuration,
          selectionMode,
          onComplete: (result) => {
            const selectedD20 = selectionMode === 'highest'
              ? Math.max(...result.rolls)
              : selectionMode === 'lowest'
                ? Math.min(...result.rolls)
                : result.rolls[0];
            const finalResult = {
              rolls: result.rolls,
              total: result.total,
              modifier: effectiveModifier,
              finalTotal: result.total + effectiveModifier,
              isCrit: rollType === 'attack' && selectedD20 === 20,
              isFumble: rollType === 'attack' && selectedD20 === 1
            };

            // Log to chat if enabled
            if (logToChat) {
              logRollToChat(dispatch, {
                rollerName,
                rollLabel,
                rollType,
                rollData: {
                  dice: notation,
                  rolls: result.rolls,
                  modifier: effectiveModifier,
                  total: finalResult.finalTotal
                },
                targetName,
                isCrit: finalResult.isCrit,
                isFumble: finalResult.isFumble,
                ...additionalChatData
              });
            }

            resolve(finalResult);
          }
        }
      });
    } else {
      // Use standard dice rolling (synchronous)
      const result = rollDice(notation);
      const finalResult = {
        rolls: result.rolls,
        total: result.total,
        modifier: effectiveModifier,
        finalTotal: result.total,
        isCrit: rollType === 'attack' && result.rolls.length === 1 && result.rolls[0] === 20,
        isFumble: rollType === 'attack' && result.rolls.length === 1 && result.rolls[0] === 1
      };

      // Log to chat if enabled
      if (logToChat) {
        logRollToChat(dispatch, {
          rollerName,
          rollLabel,
          rollType,
          rollData: {
            dice: notation,
            rolls: result.rolls,
            modifier: effectiveModifier,
            total: finalResult.finalTotal
          },
          targetName,
          isCrit: finalResult.isCrit,
          isFumble: finalResult.isFumble,
          ...additionalChatData
        });
      }

      resolve(finalResult);
    }
  });
};

/**
 * Roll attack dice for a monster
 * Convenience wrapper for monster attack rolls (displays in center)
 */
export const rollMonsterAttack = (dispatch, gameState, options) => {
  return rollDiceWithIntegration(dispatch, gameState, {
    ...options,
    position: 'center',
    rollType: 'attack',
    diceColor: options.diceColor || '#dc3545' // Red for monsters
  });
};

/**
 * Roll damage dice for a monster
 * Convenience wrapper for monster damage rolls (displays in center)
 */
export const rollMonsterDamage = (dispatch, gameState, options) => {
  return rollDiceWithIntegration(dispatch, gameState, {
    ...options,
    position: 'center',
    rollType: 'damage',
    diceColor: options.diceColor || '#dc3545' // Red for monsters
  });
};

/**
 * Roll attack dice for a player
 * Convenience wrapper for player attack rolls (displays in their HUD corner)
 */
export const rollPlayerAttack = (dispatch, gameState, options) => {
  const position = options.hudPosition || 'center';
  return rollDiceWithIntegration(dispatch, gameState, {
    ...options,
    position: position,
    rollType: 'attack'
  });
};

/**
 * Roll damage dice for a player
 * Convenience wrapper for player damage rolls
 */
export const rollPlayerDamage = (dispatch, gameState, options) => {
  const position = options.hudPosition || 'center';
  return rollDiceWithIntegration(dispatch, gameState, {
    ...options,
    position: position,
    rollType: 'damage'
  });
};

/**
 * Roll initiative for an entity
 */
export const rollInitiative = (dispatch, gameState, options) => {
  return rollDiceWithIntegration(dispatch, gameState, {
    ...options,
    rollType: 'initiative',
    rollLabel: 'Initiative',
    showPopup: options.showPopup ?? true,
    popupDuration: options.popupDuration || 2000
  });
};

/**
 * Log a roll to the chat system
 */
export const logRollToChat = (dispatch, options) => {
  const {
    rollerName,
    rollLabel,
    rollType,
    rollData,
    targetName,
    isCrit = false,
    isFumble = false,
    content = null
  } = options;

  // Build content string if not provided
  let messageContent = content;
  if (!messageContent) {
    messageContent = buildRollMessage(rollerName, rollLabel, rollType, targetName, isCrit, isFumble);
  }

  dispatch({
    type: 'ADD_COMBAT_MESSAGE',
    payload: {
      sender: rollerName,
      content: messageContent,
      rollData: rollData
    }
  });
};

/**
 * Build a human-readable roll message
 */
const buildRollMessage = (rollerName, rollLabel, rollType, targetName, isCrit, isFumble) => {
  let message = '';

  switch (rollType) {
    case 'attack':
      message = targetName 
        ? `attacks ${targetName} with ${rollLabel}`
        : `rolls ${rollLabel}`;
      if (isCrit) message += ' - CRITICAL HIT!';
      if (isFumble) message += ' - Critical Miss!';
      break;
    case 'damage':
      message = targetName
        ? `deals damage to ${targetName}`
        : `rolls damage`;
      break;
    case 'save':
      message = `makes a ${rollLabel}`;
      break;
    case 'skill':
    case 'check':
      message = `makes a ${rollLabel}`;
      break;
    case 'initiative':
      message = `rolls for initiative`;
      break;
    default:
      message = `rolls ${rollLabel}`;
  }

  return message;
};

/**
 * Perform a full attack sequence (attack roll + damage roll if hit)
 * Used by monsters/NPCs for automated combat
 */
export const performAttackSequence = async (dispatch, gameState, options) => {
  const {
    attacker,
    target,
    attackName,
    toHitBonus = 0,
    damageFormula,
    damageType = 'slashing',
    critDamageFormula = null, // Override for crit damage, otherwise doubles dice
    onHit = null,
    onMiss = null,
    onCrit = null
  } = options;

  // Get target AC
  const targetAC = typeof target.ac === 'object' ? target.ac.ac || target.ac.value || 10 : target.ac || 10;

  // Roll attack
  const attackResult = await rollMonsterAttack(dispatch, gameState, {
    notation: `1d20+${toHitBonus}`,
    rollLabel: `${attackName} Attack`,
    rollerName: attacker.name,
    rollerToken: attacker.portraitPath || attacker.tokenPath,
    targetName: target.name,
    modifier: toHitBonus
  });

  // Determine hit/miss
  const isHit = !attackResult.isFumble && (attackResult.isCrit || attackResult.finalTotal >= targetAC);

  if (isHit) {
    // Roll damage
    let actualDamageFormula = damageFormula;
    
    // Double dice on crit
    if (attackResult.isCrit && !critDamageFormula) {
      const diceMatch = damageFormula.match(/(\d+)d(\d+)/);
      if (diceMatch) {
        const doubledDice = parseInt(diceMatch[1]) * 2;
        actualDamageFormula = damageFormula.replace(/(\d+)d(\d+)/, `${doubledDice}d${diceMatch[2]}`);
      }
    } else if (attackResult.isCrit && critDamageFormula) {
      actualDamageFormula = critDamageFormula;
    }

    // Small delay between attack and damage rolls for visual clarity
    await delay(500);

    const damageResult = await rollMonsterDamage(dispatch, gameState, {
      notation: actualDamageFormula,
      rollLabel: `${attackName} Damage`,
      rollerName: attacker.name,
      rollerToken: attacker.portraitPath || attacker.tokenPath,
      targetName: target.name,
      additionalChatData: {
        content: attackResult.isCrit 
          ? `deals CRITICAL damage to ${target.name}!`
          : `deals ${damageType} damage to ${target.name}`
      }
    });

    const totalDamage = Math.max(1, damageResult.finalTotal);

    // Apply damage - handle both hp and hitPoints.current formats
    const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
    const newHp = Math.max(0, currentHp - totalDamage);
    dispatch({
      type: 'UPDATE_HP',
      payload: {
        entityId: target.id,
        newHp: newHp,
        damage: totalDamage,
        isPlayer: target.isPlayer || false
      }
    });

    // Show damage result popup for enemy attacks on player characters
    if (target.isPlayer) {
      dispatch({
        type: 'SHOW_ACTION_RESULT_POPUP',
        payload: {
          actorName: attacker.name,
          actorToken: attacker.portraitPath || attacker.tokenPath,
          actionName: attackName,
          actionIcon: '⚔️',
          targetName: target.name || target.role,
          targetToken: target.portraitPath || target.tokenPath,
          roll: attackResult.rolls?.[0],
          modifier: toHitBonus,
          total: attackResult.finalTotal,
          damage: totalDamage,
          damageType: damageType,
          success: true,
          isCrit: attackResult.isCrit,
          isFumble: false,
          timestamp: Date.now()
        }
      });
    }

    // Callbacks
    if (attackResult.isCrit && onCrit) {
      onCrit({ attackResult, damageResult, totalDamage });
    } else if (onHit) {
      onHit({ attackResult, damageResult, totalDamage });
    }

    return {
      hit: true,
      crit: attackResult.isCrit,
      attackRoll: attackResult.finalTotal,
      damage: totalDamage,
      damageType: damageType
    };
  } else {
    // Miss
    if (onMiss) {
      onMiss({ attackResult });
    }

    return {
      hit: false,
      crit: false,
      fumble: attackResult.isFumble,
      attackRoll: attackResult.finalTotal
    };
  }
};

/**
 * Simple delay utility
 */
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Get the corner position for a player's dice based on their HUD position
 */
export const getPlayerDicePosition = (characterId, gameState) => {
  const gauntletHudSettings = gameState.gauntletHudSettings || {};
  
  // Find which corner this character is assigned to
  for (const [corner, settings] of Object.entries(gauntletHudSettings)) {
    if (settings.assignedCharacterId === characterId) {
      return corner;
    }
  }
  
  // Default to center if not found
  return 'center';
};

/**
 * Get HUD color for a player (for dice popup styling)
 */
export const getPlayerHudColor = (characterId, gameState) => {
  const gauntletHudSettings = gameState.gauntletHudSettings || {};
  
  for (const [corner, settings] of Object.entries(gauntletHudSettings)) {
    if (settings.assignedCharacterId === characterId) {
      return settings.colorTint || '#9b59b6';
    }
  }
  
  return '#9b59b6'; // Default purple
};

export default {
  rollDiceWithIntegration,
  rollMonsterAttack,
  rollMonsterDamage,
  rollPlayerAttack,
  rollPlayerDamage,
  rollInitiative,
  logRollToChat,
  performAttackSequence,
  getPlayerDicePosition,
  getPlayerHudColor
};
