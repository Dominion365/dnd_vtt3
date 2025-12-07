/**
 * Dice rolling utilities for Neon Strikers
 * Supports standard dice notation (2d12+2, 3d6kh2, etc.)
 */

/**
 * Parse dice notation string into components
 * Examples: "2d12+2", "1d6", "3d8kh2", "2d12-1"
 * @param {string} notation - Dice notation (e.g., "2d12+2")
 * @returns {Object} Parsed dice components
 */
export function parseDiceNotation(notation) {
  if (!notation || typeof notation !== 'string') {
    console.error('Invalid dice notation:', notation);
    return null;
  }

  // Match pattern: [count]d[sides][modifier][keep highest]
  // Examples: 2d12, 2d12+2, 3d6kh2, 1d20-1
  const regex = /^(\d+)d(\d+)(?:(kh)(\d+))?(?:([+-])(\d+))?$/i;
  const match = notation.trim().toLowerCase().match(regex);

  if (!match) {
    console.error('Failed to parse dice notation:', notation);
    return null;
  }

  return {
    count: parseInt(match[1], 10),
    sides: parseInt(match[2], 10),
    keepHighest: match[3] ? parseInt(match[4], 10) : null,
    modifierSign: match[5] || '+',
    modifier: match[6] ? parseInt(match[6], 10) : 0
  };
}

/**
 * Roll dice and return individual results and total
 * @param {string} notation - Dice notation (e.g., "2d12+2")
 * @returns {Object} Roll results with individual dice and total
 */
export function rollDice(notation) {
  const parsed = parseDiceNotation(notation);
  if (!parsed) {
    return { rolls: [], total: 0, notation, error: 'Invalid notation' };
  }

  const { count, sides, keepHighest, modifierSign, modifier } = parsed;
  const rolls = [];

  // Roll each die
  for (let i = 0; i < count; i++) {
    rolls.push(Math.floor(Math.random() * sides) + 1);
  }

  let total = 0;
  let keptRolls = rolls;

  // Apply "keep highest" if specified
  if (keepHighest !== null && keepHighest < count) {
    const sorted = [...rolls].sort((a, b) => b - a);
    keptRolls = sorted.slice(0, keepHighest);
    total = keptRolls.reduce((sum, roll) => sum + roll, 0);
  } else {
    total = rolls.reduce((sum, roll) => sum + roll, 0);
  }

  // Apply modifier
  const finalModifier = modifierSign === '-' ? -modifier : modifier;
  total += finalModifier;

  return {
    rolls,
    keptRolls: keepHighest ? keptRolls : null,
    total,
    notation,
    parsed,
    modifier: finalModifier
  };
}

/**
 * Get appropriate dice notation for a skill check
 * @param {Object} character - Character object with skills
 * @param {string} skillName - Name of the skill (e.g., "melee", "ranged")
 * @returns {string} Dice notation string
 */
export function getSkillDiceNotation(character, skillName, diceModifier = 0) {
  if (!character?.skills?.[skillName]) {
    console.warn(`Skill "${skillName}" not found for character`, character);
    return '2d12'; // Default
  }

  const skill = character.skills[skillName];
  let baseDice = skill.dice || '2d12';
  
  // Parse dice count (e.g., "2d12" -> 2)
  const diceMatch = baseDice.match(/^(\d+)d(\d+)$/);
  if (!diceMatch) {
    return baseDice;
  }
  
  let diceCount = parseInt(diceMatch[1], 10);
  const diceSides = diceMatch[2];
  
  // Apply dice modifier (for cover/terrain bonuses)
  diceCount = Math.max(1, diceCount + diceModifier);
  
  let notation = `${diceCount}d${diceSides}`;

  // Add skill modifier if present
  if (skill.modifier && skill.modifier !== 0) {
    const sign = skill.modifier > 0 ? '+' : '';
    notation += `${sign}${skill.modifier}`;
  }

  return notation;
}

/**
 * Format dice roll result for display
 * @param {Object} rollResult - Result from rollDice()
 * @param {Object} context - Optional context about the roll (who, what, why)
 * @returns {string} Formatted string (e.g., "2d12+2: [8, 11] + 2 = 21")
 */
export function formatRollResult(rollResult, context = null) {
  if (!rollResult || rollResult.error) {
    return 'Invalid roll';
  }

  const { rolls, keptRolls, total, notation, modifier } = rollResult;
  
  let result = '';
  
  // Add context if provided
  if (context) {
    if (context.roller) {
      result += `${context.roller} `;
    }
    if (context.purpose) {
      result += `${context.purpose}: `;
    }
  }
  
  result += `${notation}: `;
  
  if (keptRolls) {
    result += `[${rolls.join(', ')}] → kept [${keptRolls.join(', ')}]`;
  } else {
    result += `[${rolls.join(', ')}]`;
  }

  if (modifier !== 0) {
    const sign = modifier > 0 ? '+' : '';
    result += ` ${sign}${modifier}`;
  }

  result += ` = ${total}`;
  
  return result;
}

/**
 * Create a descriptive dice roll log entry
 * @param {Object} rollResult - Result from rollDice()
 * @param {Object} options - Options for the dice roll
 * @returns {Object} Formatted dice roll log entry
 */
export function createDiceRollLog(rollResult, options = {}) {
  const {
    roller = 'Unknown',
    character = null,
    purpose = 'Roll',
    rollType = 'generic',
    target = null,
    modifier = 0
  } = options;

  const rollerName = character?.name || character?.role || roller;
  
  // Parse the notation to get base dice
  const parsed = rollResult.parsed || parseDiceNotation(rollResult.notation);
  const baseDice = parsed ? `${parsed.count}d${parsed.sides}` : rollResult.notation;
  const totalModifier = modifier || (parsed?.modifier || 0);
  
  return {
    id: `roll-${Date.now()}-${Math.random()}`,
    user: rollerName,
    character: character,
    purpose: purpose,
    rollType: rollType,
    target: target,
    dieType: baseDice,
    notation: rollResult.notation,
    modifier: totalModifier,
    result: rollResult,
    total: rollResult.total,
    timestamp: Date.now()
  };
}

/**
 * Check if a roll meets or exceeds a target number
 * @param {Object} rollResult - Result from rollDice()
 * @param {number} targetNumber - Target to beat
 * @returns {boolean} True if roll succeeds
 */
export function checkSuccess(rollResult, targetNumber) {
  if (!rollResult || rollResult.error) return false;
  return rollResult.total >= targetNumber;
}

/**
 * Get sound effect path for dice roll
 * @param {Object} parsed - Parsed dice notation
 * @returns {string} Path to SFX file
 */
export function getDiceRollSoundPath(parsed) {
  if (!parsed) return null;
  
  const { count, sides } = parsed;
  const filename = `Roll ${count}d${sides}.wav`;
  return `/assets/sfx/dice/${filename}`;
}

/**
 * Validate if a dice roll sound exists for the given notation
 * @param {Object} parsed - Parsed dice notation
 * @returns {boolean} True if sound file exists
 */
export function hasDiceRollSound(parsed) {
  if (!parsed) return false;
  
  // Check against available sound files
  const validCombinations = [
    { count: 1, sides: 6 },
    { count: 1, sides: 8 },
    { count: 1, sides: 12 },
    { count: 2, sides: 4 },
    { count: 2, sides: 6 },
    { count: 2, sides: 8 },
    { count: 2, sides: 12 },
    { count: 3, sides: 4 },
    { count: 3, sides: 6 },
    { count: 3, sides: 8 },
    { count: 3, sides: 12 },
    { count: 4, sides: 4 },
    { count: 4, sides: 6 },
    { count: 4, sides: 8 },
    { count: 4, sides: 12 },
    { count: 5, sides: 6 },
    { count: 5, sides: 8 }
  ];
  
  return validCombinations.some(
    combo => combo.count === parsed.count && combo.sides === parsed.sides
  );
}