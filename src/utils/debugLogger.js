/**
 * debugLogger.js
 * 
 * Centralized debug logging utility that respects character settings
 * Replaces direct console.log calls throughout the PC sheet system
 */

/**
 * Check if debug mode is enabled for a character
 * @param {Object} character - Character object with settings
 * @returns {boolean} Whether debug mode is enabled
 */
const isDebugMode = (character) => {
  return character?.settings?.advanced?.debugMode === true;
};

/**
 * Log a debug message (only if debug mode is enabled)
 * @param {Object} character - Character object
 * @param {string} context - Context/component name (e.g., 'AbilityCheck', 'SpellCard')
 * @param {string} message - Log message
 * @param {any} data - Optional data to log
 */
export const debugLog = (character, context, message, data) => {
  if (isDebugMode(character)) {
    const prefix = `[${context}]`;
    if (data !== undefined) {
      console.log(prefix, message, data);
    } else {
      console.log(prefix, message);
    }
  }
};

/**
 * Log a warning (always shown, but can be formatted)
 * @param {string} context - Context/component name
 * @param {string} message - Warning message
 * @param {any} data - Optional data
 */
export const warnLog = (context, message, data) => {
  const prefix = `[${context}]`;
  if (data !== undefined) {
    console.warn(prefix, message, data);
  } else {
    console.warn(prefix, message);
  }
};

/**
 * Log an error (always shown)
 * @param {string} context - Context/component name
 * @param {string} message - Error message
 * @param {Error|any} error - Error object or data
 */
export const errorLog = (context, message, error) => {
  const prefix = `[${context}]`;
  if (error !== undefined) {
    console.error(prefix, message, error);
  } else {
    console.error(prefix, message);
  }
};

/**
 * Log a dice roll result (respects debug mode)
 * @param {Object} character - Character object
 * @param {string} rollType - Type of roll (e.g., 'Ability Check', 'Attack', 'Damage')
 * @param {string} details - Roll details
 * @param {number} result - Final result
 */
export const logDiceRoll = (character, rollType, details, result) => {
  if (isDebugMode(character)) {
    console.log(`[Dice Roll] ${rollType} - ${details} = ${result}`);
  }
};

/**
 * Log character state changes (respects debug mode)
 * @param {Object} character - Character object
 * @param {string} stateType - Type of state change (e.g., 'HP', 'Spell Slot', 'Feature Use')
 * @param {string} message - Change message
 */
export const logStateChange = (character, stateType, message) => {
  if (isDebugMode(character)) {
    console.log(`[State Change: ${stateType}] ${message}`);
  }
};

export default {
  debugLog,
  warnLog,
  errorLog,
  logDiceRoll,
  logStateChange,
  isDebugMode
};