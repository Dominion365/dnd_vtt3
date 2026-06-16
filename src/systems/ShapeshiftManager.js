/**
 * ShapeshiftManager.js
 * Manages shapeshifting/transformation effects for Wild Shape, Polymorph, etc.
 * 
 * Key features:
 * - Wild Shape forms based on druid level and circle
 * - Polymorph spell transformations
 * - HP tracking with damage overflow to original form
 * - Token size changes and legal position finding
 */

import { getSizeSpaceOccupation, getSizeScale } from '../config/sizeModifiers';

/**
 * Wild Shape CR limits by druid level
 * Standard druid (non-Moon)
 */
export const WILD_SHAPE_CR_LIMITS = {
  2: { maxCR: 0.25, canSwim: false, canFly: false },
  4: { maxCR: 0.5, canSwim: true, canFly: false },
  8: { maxCR: 1, canSwim: true, canFly: true }
};

/**
 * Circle of the Moon CR limits
 */
export const MOON_DRUID_CR_LIMITS = {
  2: { maxCR: 1, canSwim: true, canFly: false },
  6: { maxCR: 2, canSwim: true, canFly: false }, // CR = level / 3
  9: { maxCR: 3, canSwim: true, canFly: true },
  12: { maxCR: 4, canSwim: true, canFly: true },
  15: { maxCR: 5, canSwim: true, canFly: true },
  18: { maxCR: 6, canSwim: true, canFly: true }
};

/**
 * Get Wild Shape CR limit for a druid
 * @param {number} druidLevel - The druid's level
 * @param {boolean} isMoonDruid - Whether the druid is Circle of the Moon
 * @returns {Object} CR limits and movement restrictions
 */
export function getWildShapeLimits(druidLevel, isMoonDruid = false) {
  const limits = isMoonDruid ? MOON_DRUID_CR_LIMITS : WILD_SHAPE_CR_LIMITS;
  
  // Find the highest applicable limit
  let applicableLimit = { maxCR: 0.25, canSwim: false, canFly: false };
  
  for (const [level, limit] of Object.entries(limits)) {
    if (druidLevel >= parseInt(level)) {
      applicableLimit = limit;
    }
  }
  
  // Moon druids at level 6+ can transform into CR = level/3
  if (isMoonDruid && druidLevel >= 6) {
    applicableLimit.maxCR = Math.floor(druidLevel / 3);
  }
  
  return applicableLimit;
}

/**
 * Filter beasts valid for Wild Shape
 * @param {Array} monsters - Array of monster data from bestiary
 * @param {Object} limits - CR and movement limits from getWildShapeLimits
 * @returns {Array} Filtered list of valid beast forms
 */
export function filterValidWildShapeForms(monsters, limits) {
  if (!monsters || !Array.isArray(monsters)) return [];
  
  return monsters.filter(monster => {
    // Must be a beast
    const type = monster.type;
    const typeStr = typeof type === 'string' ? type : type?.type;
    if (typeStr?.toLowerCase() !== 'beast') return false;
    
    // Check CR
    const cr = parseCR(monster.cr);
    if (cr > limits.maxCR) return false;
    
    // Check movement restrictions
    const speed = monster.speed || {};
    if (!limits.canFly && speed.fly) return false;
    if (!limits.canSwim && speed.swim && !speed.walk) return false; // Can't be swim-only
    
    return true;
  });
}

/**
 * Parse CR value (handles fractions like "1/4")
 */
export function parseCR(cr) {
  if (typeof cr === 'number') return cr;
  if (!cr) return 0;
  
  // Handle object format { cr: "1/4" }
  const crValue = typeof cr === 'object' ? cr.cr : cr;
  
  if (typeof crValue === 'string') {
    if (crValue.includes('/')) {
      const [num, den] = crValue.split('/').map(Number);
      return num / den;
    }
    return parseFloat(crValue) || 0;
  }
  return parseFloat(crValue) || 0;
}

/**
 * Filter creatures valid for Polymorph spell
 * @param {Array} monsters - Array of monster data from bestiary
 * @param {number} targetLevel - Target creature's level (max CR)
 * @returns {Array} Filtered list of valid polymorph forms
 */
export function filterValidPolymorphForms(monsters, targetLevel) {
  if (!monsters || !Array.isArray(monsters)) return [];
  
  return monsters.filter(monster => {
    // Polymorph transforms into beasts only (standard polymorph)
    const type = monster.type;
    const typeStr = typeof type === 'string' ? type : type?.type;
    if (typeStr?.toLowerCase() !== 'beast') return false;
    
    // CR must be ≤ target's level
    const cr = parseCR(monster.cr);
    if (cr > targetLevel) return false;
    
    return true;
  });
}

/**
 * Filter creatures valid for True Polymorph
 * @param {Array} monsters - Array of monster data from bestiary
 * @param {number} casterLevel - Caster's level (spell DC basis)
 * @returns {Array} Filtered list of valid true polymorph forms
 */
export function filterValidTruePolymorphForms(monsters, casterLevel) {
  if (!monsters || !Array.isArray(monsters)) return [];
  
  // True Polymorph can transform into any creature with CR ≤ level
  return monsters.filter(monster => {
    const cr = parseCR(monster.cr);
    return cr <= casterLevel;
  });
}

/**
 * Create a transformed character state
 * @param {Object} originalCharacter - The original character data
 * @param {Object} newForm - The creature to transform into
 * @param {string} transformType - 'wildshape' | 'polymorph' | 'truepolymorph'
 * @param {Object} options - Additional options (duration, concentration, etc.)
 * @returns {Object} Transformed character state
 */
export function createShapeshiftState(originalCharacter, newForm, transformType, options = {}) {
  const newFormHP = calculateCreatureHP(newForm);
  const newSize = newForm.size || 'M';
  const sizeOccupation = getSizeSpaceOccupation(newSize);
  
  return {
    characterId: originalCharacter.id,
    transformType,
    originalStats: {
      name: originalCharacter.name,
      hp: originalCharacter.hp,
      maxHp: originalCharacter.maxHp,
      ac: originalCharacter.ac,
      speed: originalCharacter.speed,
      size: originalCharacter.size,
      portraitPath: originalCharacter.portraitPath,
      token: originalCharacter.token,
      attacks: originalCharacter.attacks,
      abilities: { ...originalCharacter.abilities }
    },
    transformedForm: {
      name: newForm.name,
      hp: newFormHP,
      maxHp: newFormHP,
      ac: calculateCreatureAC(newForm),
      speed: newForm.speed,
      size: newSize,
      sizeOccupation,
      sizeScale: getSizeScale(newSize),
      portraitPath: getCreaturePortrait(newForm),
      token: getCreatureToken(newForm),
      attacks: parseCreatureAttacks(newForm),
      abilities: parseCreatureAbilities(newForm),
      traits: newForm.trait || [],
      actions: newForm.action || [],
      source: newForm.source,
      cr: newForm.cr
    },
    startTime: Date.now(),
    duration: options.duration || null, // null = until dismissed/broken
    concentration: options.concentration || false,
    casterId: options.casterId || originalCharacter.id, // Who cast the spell (for concentration)
    spellName: options.spellName || transformType
  };
}

/**
 * Calculate creature HP from monster data
 */
export function calculateCreatureHP(monster) {
  if (!monster.hp) return 10;
  
  // Handle different HP formats
  if (typeof monster.hp === 'number') return monster.hp;
  if (monster.hp.average) return monster.hp.average;
  if (monster.hp.special) return parseInt(monster.hp.special) || 10;
  
  return 10;
}

/**
 * Calculate creature AC from monster data
 */
export function calculateCreatureAC(monster) {
  if (!monster.ac) return 10;
  
  // Handle different AC formats
  if (typeof monster.ac === 'number') return monster.ac;
  if (Array.isArray(monster.ac)) {
    const firstAC = monster.ac[0];
    if (typeof firstAC === 'number') return firstAC;
    if (firstAC?.ac) return firstAC.ac;
  }
  if (monster.ac.ac) return monster.ac.ac;
  
  return 10;
}

/**
 * Get portrait path for a creature
 */
export function getCreaturePortrait(monster) {
  // Try various portrait path patterns
  if (monster.portraitPath) return monster.portraitPath;
  if (monster.token) return monster.token;
  
  // Construct from name and source
  const source = monster.source || 'MM';
  const name = monster.name?.replace(/\s+/g, '%20');
  
  return `/assets/monsters/images/${source}/tokens/${name}.webp`;
}

/**
 * Get token path for a creature
 */
export function getCreatureToken(monster) {
  if (monster.token) return monster.token;
  return getCreaturePortrait(monster);
}

/**
 * Parse creature attacks from monster data
 */
export function parseCreatureAttacks(monster) {
  const attacks = [];
  const actions = monster.action || [];
  
  for (const action of actions) {
    if (!action.entries) continue;
    
    // Check if this is an attack action
    const entryText = action.entries.map(e => typeof e === 'string' ? e : '').join(' ');
    
    if (entryText.includes('{@atk') || entryText.includes('to hit')) {
      const attack = {
        name: action.name,
        type: 'melee',
        toHit: 0,
        damage: '1d6',
        damageType: 'bludgeoning',
        reach: 5,
        range: null
      };
      
      // Parse attack type
      if (entryText.includes('{@atk rw}') || entryText.includes('Ranged Weapon')) {
        attack.type = 'ranged';
      }
      
      // Parse to hit bonus
      const hitMatch = entryText.match(/\{@hit\s+(\d+)\}/i) || entryText.match(/\+(\d+)\s+to hit/i);
      if (hitMatch) attack.toHit = parseInt(hitMatch[1]);
      
      // Parse damage
      const damageMatch = entryText.match(/\{@damage\s+([^}]+)\}/i) || entryText.match(/(\d+d\d+(?:\s*\+\s*\d+)?)/i);
      if (damageMatch) attack.damage = damageMatch[1];
      
      // Parse damage type
      const damageTypes = ['slashing', 'piercing', 'bludgeoning', 'fire', 'cold', 'lightning', 'thunder', 'poison', 'acid', 'necrotic', 'radiant', 'force', 'psychic'];
      for (const type of damageTypes) {
        if (entryText.toLowerCase().includes(type)) {
          attack.damageType = type;
          break;
        }
      }
      
      // Parse reach
      const reachMatch = entryText.match(/reach\s+(\d+)\s*ft/i);
      if (reachMatch) attack.reach = parseInt(reachMatch[1]);
      
      // Parse range
      const rangeMatch = entryText.match(/range\s+(\d+)(?:\/(\d+))?\s*ft/i);
      if (rangeMatch) {
        attack.range = {
          normal: parseInt(rangeMatch[1]),
          long: rangeMatch[2] ? parseInt(rangeMatch[2]) : parseInt(rangeMatch[1]) * 2
        };
      }
      
      attacks.push(attack);
    }
  }
  
  return attacks;
}

/**
 * Parse creature abilities from monster data
 */
export function parseCreatureAbilities(monster) {
  return {
    str: monster.str || 10,
    dex: monster.dex || 10,
    con: monster.con || 10,
    int: monster.int || 10,
    wis: monster.wis || 10,
    cha: monster.cha || 10
  };
}

/**
 * Apply damage to shapeshifted character
 * Handles HP overflow to original form (Wild Shape rules)
 * @param {Object} shapeshiftState - Current shapeshift state
 * @param {number} damage - Damage amount
 * @returns {Object} Updated state with revert flag if form dropped
 */
export function applyDamageToShapeshifted(shapeshiftState, damage) {
  const currentHP = shapeshiftState.transformedForm.hp;
  const remainingHP = currentHP - damage;
  
  if (remainingHP > 0) {
    // Still in transformed form
    return {
      ...shapeshiftState,
      transformedForm: {
        ...shapeshiftState.transformedForm,
        hp: remainingHP
      },
      shouldRevert: false,
      overflowDamage: 0
    };
  } else {
    // Form dropped - calculate overflow damage
    const overflowDamage = Math.abs(remainingHP);
    
    return {
      ...shapeshiftState,
      transformedForm: {
        ...shapeshiftState.transformedForm,
        hp: 0
      },
      shouldRevert: true,
      overflowDamage
    };
  }
}

/**
 * Find legal position for token after size change
 * @param {number} originalX - Original grid X position
 * @param {number} originalY - Original grid Y position
 * @param {Object} newSizeOccupation - New size occupation { width, height }
 * @param {number} gridWidth - Total grid width
 * @param {number} gridHeight - Total grid height
 * @param {Set<string>} occupiedCells - Set of "x,y" keys for occupied cells
 * @param {Array} walls - Wall data for collision detection
 * @returns {Object} { gridX, gridY } - Legal position
 */
export function findLegalPositionForSize(originalX, originalY, newSizeOccupation, gridWidth, gridHeight, occupiedCells, walls = []) {
  const width = newSizeOccupation.width || 1;
  const height = newSizeOccupation.height || 1;
  
  // Check if position is valid
  const isValidPosition = (x, y) => {
    // Check bounds
    if (x < 0 || y < 0 || x + width > gridWidth || y + height > gridHeight) {
      return false;
    }
    
    // Check all cells the creature would occupy
    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < height; dy++) {
        const cellKey = `${x + dx},${y + dy}`;
        if (occupiedCells.has(cellKey)) {
          return false;
        }
      }
    }
    
    return true;
  };
  
  // Try original position first
  if (isValidPosition(originalX, originalY)) {
    return { gridX: originalX, gridY: originalY };
  }
  
  // Spiral search outward
  const maxRadius = Math.max(gridWidth, gridHeight);
  for (let radius = 1; radius < maxRadius; radius++) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        // Only check cells at current radius
        if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
        
        const newX = originalX + dx;
        const newY = originalY + dy;
        
        if (isValidPosition(newX, newY)) {
          return { gridX: newX, gridY: newY };
        }
      }
    }
  }
  
  // Fallback to original position (shouldn't happen)
  return { gridX: originalX, gridY: originalY };
}

/**
 * Check if a cell is visible from caster (line of sight)
 * @param {number} casterX - Caster grid X
 * @param {number} casterY - Caster grid Y
 * @param {number} targetX - Target grid X
 * @param {number} targetY - Target grid Y
 * @param {Array} walls - Wall data
 * @param {Object} gridConfig - Grid configuration
 * @returns {boolean} True if line of sight exists
 */
export function hasLineOfSight(casterX, casterY, targetX, targetY, walls = [], gridConfig = {}) {
  // Simple ray check - can be enhanced with wall intersection logic
  // For now, return true (placeholder for actual LOS implementation)
  // TODO: Integrate with existing vision/wall system
  return true;
}

/**
 * Get Wild Shape uses remaining for a character
 * @param {Object} character - Character data
 * @returns {Object} { current, max }
 */
export function getWildShapeUses(character) {
  // Standard druid gets 2 uses per short rest
  // At level 20, unlimited
  const level = character.level || character.characterLevel || 1;
  
  if (level >= 20) {
    return { current: Infinity, max: Infinity };
  }
  
  const max = 2;
  const current = character.wildShapeUses ?? max;
  
  return { current, max };
}

export default {
  getWildShapeLimits,
  filterValidWildShapeForms,
  filterValidPolymorphForms,
  filterValidTruePolymorphForms,
  createShapeshiftState,
  applyDamageToShapeshifted,
  findLegalPositionForSize,
  hasLineOfSight,
  getWildShapeUses,
  parseCR,
  calculateCreatureHP,
  calculateCreatureAC
};
