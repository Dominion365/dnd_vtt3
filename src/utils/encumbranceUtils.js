import { getTotalAbilityScore } from '../models/PlayerCharacter';

/**
 * Calculate the current weight of all items in inventory
 * @param {Object} character - Character object
 * @returns {number} Total weight in pounds
 */
export const calculateInventoryWeight = (character) => {
  if (!character?.inventory?.items) return 0;
  
  return character.inventory.items.reduce((total, item) => {
    return total + (item.weight || 0) * (item.quantity || 1);
  }, 0);
};

/**
 * Calculate carrying capacity based on Strength score
 * @param {Object} character - Character object
 * @returns {number} Maximum carrying capacity in pounds (STR × 15)
 */
export const calculateCarryingCapacity = (character) => {
  const strScore = getTotalAbilityScore(character.abilityScores.strength);
  return strScore * 15;
};

/**
 * Determine encumbrance status and speed penalty
 * @param {Object} character - Character object
 * @returns {Object} { status, speedPenalty, description, color }
 */
export const getEncumbranceStatus = (character) => {
  const currentWeight = calculateInventoryWeight(character);
  const maxCapacity = calculateCarryingCapacity(character);
  
  const normalLimit = maxCapacity;
  const encumberedLimit = maxCapacity * 2;
  const heavilyEncumberedLimit = maxCapacity * 3;
  
  if (currentWeight > heavilyEncumberedLimit) {
    return {
      status: 'overloaded',
      speedPenalty: null, // Cannot move at all
      description: 'Cannot move',
      color: '#ef4444'
    };
  } else if (currentWeight > encumberedLimit) {
    return {
      status: 'heavily-encumbered',
      speedPenalty: 20,
      description: 'Speed -20 ft, Disadvantage on STR/DEX/CON checks, attacks, and saves',
      color: '#ea580c' // Darker orange
    };
  } else if (currentWeight > normalLimit) {
    return {
      status: 'encumbered',
      speedPenalty: 10,
      description: 'Speed -10 ft',
      color: '#fb923c' // Light orange
    };
  }
  
  return {
    status: 'normal',
    speedPenalty: 0,
    description: 'Unencumbered',
    color: '#4ade80'
  };
};

/**
 * Calculate effective speed accounting for encumbrance
 * @param {Object} character - Character object
 * @returns {number} Effective speed in feet (returns 0 if overloaded)
 */
export const calculateEffectiveSpeed = (character) => {
  if (!character?.speed) return 0;
  
  const encumbrance = getEncumbranceStatus(character);
  
  // If overloaded, character cannot move
  if (encumbrance.status === 'overloaded') {
    return 0;
  }
  
  // Get base speed
  let baseSpeed;
  if (typeof character.speed === 'number') {
    baseSpeed = character.speed;
  } else if (typeof character.speed === 'object' && character.speed.walk) {
    baseSpeed = character.speed.walk;
  } else {
    baseSpeed = 30; // Default speed
  }
  
  // Apply encumbrance penalty
  return Math.max(0, baseSpeed - encumbrance.speedPenalty);
};

/**
 * Get speed display string with encumbrance indicator
 * @param {Object} character - Character object
 * @returns {string} Formatted speed display (e.g., "30 ft" or "20 ft (Encumbered)")
 */
export const getSpeedDisplayWithEncumbrance = (character) => {
  const effectiveSpeed = calculateEffectiveSpeed(character);
  const encumbrance = getEncumbranceStatus(character);
  
  if (effectiveSpeed === 0) {
    return '0 ft (Overloaded)';
  }
  
  if (encumbrance.speedPenalty > 0) {
    return `${effectiveSpeed} ft (${encumbrance.status === 'encumbered' ? 'Encumbered' : 'Heavily Enc.'})`;
  }
  
  return `${effectiveSpeed} ft`;
};