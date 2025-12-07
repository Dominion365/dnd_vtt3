/**
 * abilityScoreGeneration.js
 * 
 * Utilities for generating D&D 5e ability scores using various methods
 */

import { rollDice } from './dice';

/**
 * Standard Array method - predefined balanced scores
 * @returns {number[]} Array of ability scores [15, 14, 13, 12, 10, 8]
 */
export function generateStandardArray() {
  return [15, 14, 13, 12, 10, 8];
}

/**
 * Point Buy method - calculate point cost for a score
 * @param {number} score - Ability score (8-15)
 * @returns {number} Point cost
 */
export function getPointBuyCost(score) {
  const costs = {
    8: 0,
    9: 1,
    10: 2,
    11: 3,
    12: 4,
    13: 5,
    14: 7,
    15: 9
  };
  
  return costs[score] || 0;
}

/**
 * Calculate total points spent in Point Buy
 * @param {Object} scores - Ability scores object
 * @returns {number} Total points spent
 */
export function calculatePointBuyTotal(scores) {
  return Object.values(scores).reduce((total, score) => {
    return total + getPointBuyCost(score);
  }, 0);
}

/**
 * Validate Point Buy scores
 * @param {Object} scores - Ability scores object
 * @param {number} maxPoints - Maximum points allowed (default 27)
 * @returns {Object} Validation result { valid: boolean, pointsUsed: number, error?: string }
 */
export function validatePointBuy(scores, maxPoints = 27) {
  const pointsUsed = calculatePointBuyTotal(scores);
  
  if (pointsUsed > maxPoints) {
    return {
      valid: false,
      pointsUsed,
      error: `Exceeded maximum points (${pointsUsed}/${maxPoints})`
    };
  }
  
  // Check all scores are in valid range
  const invalidScores = Object.entries(scores).filter(([_, score]) => score < 8 || score > 15);
  if (invalidScores.length > 0) {
    return {
      valid: false,
      pointsUsed,
      error: 'All scores must be between 8 and 15'
    };
  }
  
  return {
    valid: true,
    pointsUsed
  };
}

/**
 * Generate Point Buy default scores (all 8s)
 * @returns {Object} Ability scores object
 */
export function generatePointBuyDefaults() {
  return {
    strength: 8,
    dexterity: 8,
    constitution: 8,
    intelligence: 8,
    wisdom: 8,
    charisma: 8
  };
}

/**
 * Roll 4d6 drop lowest
 * @returns {Object} { total: number, rolls: number[], dropped: number }
 */
export function roll4d6DropLowest() {
  const rolls = [];
  for (let i = 0; i < 4; i++) {
    rolls.push(Math.floor(Math.random() * 6) + 1);
  }
  
  rolls.sort((a, b) => a - b);
  const dropped = rolls[0];
  const kept = rolls.slice(1);
  const total = kept.reduce((sum, roll) => sum + roll, 0);
  
  return {
    total,
    rolls: rolls,
    kept: kept,
    dropped
  };
}

/**
 * Roll 3d6 straight
 * @returns {Object} { total: number, rolls: number[] }
 */
export function roll3d6() {
  const rolls = [];
  for (let i = 0; i < 3; i++) {
    rolls.push(Math.floor(Math.random() * 6) + 1);
  }
  
  const total = rolls.reduce((sum, roll) => sum + roll, 0);
  
  return {
    total,
    rolls
  };
}

/**
 * Roll 2d6 + 6
 * @returns {Object} { total: number, rolls: number[] }
 */
export function roll2d6Plus6() {
  const rolls = [];
  for (let i = 0; i < 2; i++) {
    rolls.push(Math.floor(Math.random() * 6) + 1);
  }
  
  const rollTotal = rolls.reduce((sum, roll) => sum + roll, 0);
  const total = rollTotal + 6;
  
  return {
    total,
    rolls,
    bonus: 6
  };
}

/**
 * Generate a full set of ability scores using rolling method
 * @param {string} method - '4d6drop1' | '3d6' | '2d6plus6'
 * @returns {Array} Array of 6 roll result objects
 */
export function rollAbilityScores(method = '4d6drop1') {
  const results = [];
  
  for (let i = 0; i < 6; i++) {
    let result;
    
    switch (method) {
      case '4d6drop1':
        result = roll4d6DropLowest();
        break;
      case '3d6':
        result = roll3d6();
        break;
      case '2d6plus6':
        result = roll2d6Plus6();
        break;
      default:
        result = roll4d6DropLowest();
    }
    
    results.push(result);
  }
  
  return results;
}

/**
 * Get available ability scores for assignment
 * @param {string} method - Generation method
 * @param {Array} rolledResults - Optional rolled results for rolling methods
 * @returns {number[]} Array of scores available for assignment
 */
export function getAvailableScores(method, rolledResults = null) {
  switch (method) {
    case 'standard':
      return generateStandardArray();
    
    case 'roll':
      if (!rolledResults) {
        throw new Error('Rolled results required for roll method');
      }
      return rolledResults.map(result => result.total);
    
    case 'pointBuy':
      // Point buy doesn't use pre-generated scores
      return [];
    
    case 'manual':
      // Manual entry doesn't use pre-generated scores
      return [];
    
    default:
      return generateStandardArray();
  }
}

/**
 * Validate manual ability scores
 * @param {Object} scores - Ability scores object
 * @param {boolean} allowExtreme - Allow scores outside 3-18 range
 * @returns {Object} Validation result
 */
export function validateManualScores(scores, allowExtreme = false) {
  const issues = [];
  
  Object.entries(scores).forEach(([ability, score]) => {
    if (typeof score !== 'number') {
      issues.push(`${ability} must be a number`);
      return;
    }
    
    if (score < 1) {
      issues.push(`${ability} cannot be less than 1`);
    }
    
    if (!allowExtreme) {
      if (score < 3) {
        issues.push(`${ability} is unusually low (${score}). Minimum recommended is 3.`);
      }
      if (score > 18) {
        issues.push(`${ability} is unusually high (${score}). Maximum recommended is 18.`);
      }
    }
    
    if (score > 30) {
      issues.push(`${ability} cannot exceed 30`);
    }
  });
  
  return {
    valid: issues.length === 0,
    issues,
    needsConfirmation: issues.some(issue => issue.includes('unusually'))
  };
}

/**
 * Get description for ability score generation method
 * @param {string} method - Generation method
 * @returns {Object} Method info { name, description, flavorText }
 */
export function getMethodDescription(method) {
  const descriptions = {
    standard: {
      name: 'Standard Array',
      description: 'Use the predefined array: 15, 14, 13, 12, 10, 8. Assign each score to an ability.',
      flavorText: 'These values represent a balanced adventurer, tested and proven. Assign them to define your character\'s natural talents.',
      difficulty: 'Recommended for new players'
    },
    
    pointBuy: {
      name: 'Point Buy',
      description: 'Spend 27 points to customize your ability scores. Scores range from 8-15, with higher scores costing more points.',
      flavorText: 'Carefully distribute your potential across your abilities. Every adventurer has strengths and weaknesses.',
      difficulty: 'Balanced and customizable'
    },
    
    '4d6drop1': {
      name: 'Roll 4d6 Drop Lowest',
      description: 'Roll four 6-sided dice and drop the lowest die. Repeat 6 times to generate all ability scores.',
      flavorText: 'Let fate decide your destiny. The dice hold the secrets of your character\'s innate potential.',
      difficulty: 'Random, can be powerful or weak'
    },
    
    '3d6': {
      name: 'Roll 3d6 Straight',
      description: 'Roll three 6-sided dice and sum them. Repeat 6 times. Classic, old-school method.',
      flavorText: 'The traditional path. Your destiny is written in the dice, for better or worse.',
      difficulty: 'Random, lower average scores'
    },
    
    '2d6plus6': {
      name: 'Roll 2d6 + 6',
      description: 'Roll two 6-sided dice and add 6. Repeat 6 times. Heroic method with higher minimums.',
      flavorText: 'For the legends among us. Your character begins with innate heroic potential.',
      difficulty: 'Random, higher average scores'
    },
    
    manual: {
      name: 'Manual Entry',
      description: 'Enter ability scores directly. For experienced players or when using custom rules.',
      flavorText: 'For the seasoned adventurer who knows exactly what they seek.',
      difficulty: 'Full control'
    }
  };
  
  return descriptions[method] || descriptions.standard;
}

/**
 * Calculate ability score statistics
 * @param {number[]} scores - Array of ability scores
 * @returns {Object} Statistics { total, average, highest, lowest }
 */
export function calculateScoreStatistics(scores) {
  const total = scores.reduce((sum, score) => sum + score, 0);
  const average = total / scores.length;
  const highest = Math.max(...scores);
  const lowest = Math.min(...scores);
  
  // Calculate point buy equivalent (for comparison)
  let pointBuyEquivalent = 0;
  scores.forEach(score => {
    if (score >= 8 && score <= 15) {
      pointBuyEquivalent += getPointBuyCost(score);
    }
  });
  
  return {
    total,
    average: Math.round(average * 10) / 10,
    highest,
    lowest,
    pointBuyEquivalent
  };
}

/**
 * Convert rolled scores to ability score object ready for assignment
 * @param {Array} rolledResults - Array of roll result objects
 * @returns {number[]} Array of totals
 */
export function convertRolledScoresToArray(rolledResults) {
  return rolledResults.map(result => result.total);
}