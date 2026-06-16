/**
 * Damage Type Utilities
 * Handles conversion between abbreviated and full damage type names
 * 
 * 5e Tools uses abbreviated damage types:
 * B = Bludgeoning, P = Piercing, S = Slashing
 * Plus full names for magical damage types
 */

/**
 * Map of abbreviated damage types to full names
 */
const DAMAGE_TYPE_MAP = {
  // Abbreviated physical types (5e tools format)
  'B': 'bludgeoning',
  'P': 'piercing',
  'S': 'slashing',
  // Full names (already correct, included for normalization)
  'bludgeoning': 'bludgeoning',
  'piercing': 'piercing',
  'slashing': 'slashing',
  'acid': 'acid',
  'cold': 'cold',
  'fire': 'fire',
  'force': 'force',
  'lightning': 'lightning',
  'necrotic': 'necrotic',
  'poison': 'poison',
  'psychic': 'psychic',
  'radiant': 'radiant',
  'thunder': 'thunder'
};

/**
 * Map of full damage type names to abbreviations
 */
const DAMAGE_TYPE_ABBREV_MAP = {
  'bludgeoning': 'B',
  'piercing': 'P',
  'slashing': 'S',
  // Magical types don't have standard abbreviations
  'acid': 'acid',
  'cold': 'cold',
  'fire': 'fire',
  'force': 'force',
  'lightning': 'lightning',
  'necrotic': 'necrotic',
  'poison': 'poison',
  'psychic': 'psychic',
  'radiant': 'radiant',
  'thunder': 'thunder'
};

/**
 * Normalize a damage type to its full name
 * Converts abbreviated types (B, P, S) to full names (bludgeoning, piercing, slashing)
 * 
 * @param {string} damageType - Damage type (abbreviated or full)
 * @param {string} defaultType - Default type if input is invalid (default: 'bludgeoning')
 * @returns {string} - Full damage type name in lowercase
 */
export function normalizeDamageType(damageType, defaultType = 'bludgeoning') {
  if (!damageType || typeof damageType !== 'string') {
    return defaultType;
  }
  
  // Handle case-insensitive lookup
  const normalizedInput = damageType.trim();
  
  // Check direct match first (case-sensitive for abbreviations)
  if (DAMAGE_TYPE_MAP[normalizedInput]) {
    return DAMAGE_TYPE_MAP[normalizedInput];
  }
  
  // Check case-insensitive match for full names
  const lowerInput = normalizedInput.toLowerCase();
  if (DAMAGE_TYPE_MAP[lowerInput]) {
    return DAMAGE_TYPE_MAP[lowerInput];
  }
  
  // If no match found, return the input as-is (might be a custom damage type)
  // but in lowercase for consistency
  console.warn(`[DamageTypeUtils] Unknown damage type: "${damageType}", using as-is`);
  return lowerInput || defaultType;
}

/**
 * Get abbreviated damage type from full name
 * 
 * @param {string} damageType - Full damage type name
 * @returns {string} - Abbreviated type (or full name if no abbreviation exists)
 */
export function abbreviateDamageType(damageType) {
  if (!damageType) return 'B';
  
  const lowerType = damageType.toLowerCase();
  return DAMAGE_TYPE_ABBREV_MAP[lowerType] || damageType;
}

/**
 * Format damage type for display (capitalize first letter)
 * 
 * @param {string} damageType - Damage type (abbreviated or full)
 * @returns {string} - Formatted damage type for display
 */
export function formatDamageTypeDisplay(damageType) {
  const normalized = normalizeDamageType(damageType);
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

/**
 * Get damage type from weapon data, checking multiple possible fields
 * 
 * @param {Object} weapon - Weapon object with potential damageType/dmgType fields
 * @param {string} defaultType - Default type if none found
 * @returns {string} - Normalized damage type
 */
export function getWeaponDamageType(weapon, defaultType = 'bludgeoning') {
  if (!weapon) return defaultType;
  
  // Check various possible fields for damage type
  const rawType = weapon.dmgType || weapon.damageType || weapon.damage?.type;
  
  return normalizeDamageType(rawType, defaultType);
}

/**
 * Check if a damage type is physical (can be affected by barbarian rage resistance, etc.)
 * 
 * @param {string} damageType - Damage type to check
 * @returns {boolean} - True if physical (bludgeoning, piercing, or slashing)
 */
export function isPhysicalDamage(damageType) {
  const normalized = normalizeDamageType(damageType);
  return ['bludgeoning', 'piercing', 'slashing'].includes(normalized);
}

/**
 * Check if a damage type is magical (elemental, force, etc.)
 * 
 * @param {string} damageType - Damage type to check
 * @returns {boolean} - True if magical damage type
 */
export function isMagicalDamage(damageType) {
  const normalized = normalizeDamageType(damageType);
  return ['acid', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'poison', 'psychic', 'radiant', 'thunder'].includes(normalized);
}

export default {
  normalizeDamageType,
  abbreviateDamageType,
  formatDamageTypeDisplay,
  getWeaponDamageType,
  isPhysicalDamage,
  isMagicalDamage
};
