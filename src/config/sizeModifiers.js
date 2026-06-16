/**
 * D&D 5e Size Modifiers Configuration
 *
 * This file defines the size-based scaling and space occupation rules
 * for creatures according to official D&D 5e specifications.
 */

/**
 * Visual scaling factors for creature tokens
 * These determine how large the token appears visually
 */
export const SIZE_SCALE_MODIFIERS = {
  'T': 0.6,    // Tiny - 60% of medium size
  'S': 0.8,    // Small - 80% of medium size
  'M': 1.0,    // Medium - 100% (baseline)
  'L': 1.9,    // Large - 95% of 2x2 grid space (190% of medium size)
  'H': 2.85,   // Huge - 95% of 3x3 grid space (285% of medium size)
  'G': 3.8     // Gargantuan - 95% of 4x4 grid space (380% of medium size)
};

/**
 * Space occupation rules for creatures
 * Determines how many grid squares a creature occupies
 * and their visual scaling
 */
export const SIZE_SPACE_OCCUPATION = {
  'T': { width: 1, height: 1, scale: 0.6 },   // 1 square, smaller visual (2.5ft)
  'S': { width: 1, height: 1, scale: 0.8 },   // 1 square, smaller visual (3-4ft)
  'M': { width: 1, height: 1, scale: 1.0 },   // 1 square (5ft)
  'L': { width: 2, height: 2, scale: 1.5 },   // 2×2 squares (10ft)
  'H': { width: 3, height: 3, scale: 2.0 },   // 3×3 squares (15ft)
  'G': { width: 4, height: 4, scale: 2.5 }    // 4×4 squares (20ft)
};

/**
 * Get size scale modifier for a creature size
 * @param {string|Array|Object} size - Creature size code (T, S, M, L, H, G), can be string, array, or object
 * @returns {number} Scale modifier
 */
export function getSizeScale(size) {
  if (!size) return 1.0;

  // Normalize size to string
  const sizeCode = normalizeSizeToCode(size);
  return SIZE_SCALE_MODIFIERS[sizeCode] || 1.0;
}
/**
 * Get space occupation for a creature size
 * @param {string|Array|Object} size - Creature size code (T, S, M, L, H, G), can be string, array, or object
 * @returns {Object} Space occupation data
 */
export function getSizeSpaceOccupation(size) {
  if (!size) return { width: 1, height: 1, scale: 1.0 };

  // Normalize size to string
  const sizeCode = normalizeSizeToCode(size);
  return SIZE_SPACE_OCCUPATION[sizeCode] || { width: 1, height: 1, scale: 1.0 };
}
/**
 * Get the display name for a creature size
 * @param {string|Array|Object} size - Creature size code, can be string, array, or object
 * @returns {string} Full size name
 */
export function getSizeDisplayName(size) {
  if (!size) return 'Medium';

  // Normalize size to string
  const sizeCode = normalizeSizeToCode(size);

  const sizeMap = {
    'T': 'Tiny',
    'S': 'Small',
    'M': 'Medium',
    'L': 'Large',
    'H': 'Huge',
    'G': 'Gargantuan'
  };
  return sizeMap[sizeCode] || size;
}
/**
 * Check if a creature occupies multiple squares
 * @param {string|Array|Object} size - Creature size code, can be string, array, or object
 * @returns {boolean} True if creature occupies more than 1 square
 */
export function isMultiSquareCreature(size) {
  if (!size) return false;

  // Normalize size to string
  const sizeCode = normalizeSizeToCode(size);
  const occupation = SIZE_SPACE_OCCUPATION[sizeCode];
  return occupation && (occupation.width > 1 || occupation.height > 1);
}

/**
 * Normalize size value to a standard size code string
 * Handles string, array, and object formats
 * @param {string|Array|Object} size - Size value in various formats
 * @returns {string} Normalized size code (T, S, M, L, H, G)
 */
export function normalizeSizeToCode(size) {
  if (!size) return 'M';

  // Helper to map full names to codes
  const fullNameMap = {
    'TINY': 'T',
    'SMALL': 'S',
    'MEDIUM': 'M',
    'LARGE': 'L',
    'HUGE': 'H',
    'GARGANTUAN': 'G'
  };

  // Handle string format
  if (typeof size === 'string') {
    const upper = size.toUpperCase();
    return fullNameMap[upper] || upper;
  }

  // Handle array format - use first valid size
  if (Array.isArray(size)) {
    for (const s of size) {
      if (typeof s === 'string') {
        const upper = s.toUpperCase();
        return fullNameMap[upper] || upper;
      } else if (s && typeof s === 'object' && s.value) {
        const upper = String(s.value).toUpperCase();
        return fullNameMap[upper] || upper;
      }
    }
    return 'M';
  }

  // Handle object format
  if (typeof size === 'object') {
    if (size.value) {
      const upper = String(size.value).toUpperCase();
      return fullNameMap[upper] || upper;
    }
    if (size.size) {
      const upper = String(size.size).toUpperCase();
      return fullNameMap[upper] || upper;
    }
    return 'M';
  }

  // Fallback for any other type
  const upper = String(size).toUpperCase();
  return fullNameMap[upper] || upper;
}
