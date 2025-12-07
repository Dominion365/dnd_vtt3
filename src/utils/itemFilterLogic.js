/**
 * Item Filter Logic
 * Handles item-specific filtering operations
 */

/**
 * Get default item filters
 * @returns {Object} Default filter state
 */
export const getDefaultItemFilters = () => ({
  search: '',
  sources: [],
  rarities: [],
  attunement: 'any', // 'any', 'required', 'none'
  categories: [],
  weaponTypes: [],
  armorTypes: [],
  weightRange: { min: null, max: null },
  valueRange: { min: null, max: null }, // in copper pieces
  properties: {
    magical: false,
    cursed: false,
    sentient: false,
    consumable: false
  }
});

/**
 * Rarity display names
 */
export const RARITY_NAMES = {
  'none': 'Common',
  'common': 'Common',
  'uncommon': 'Uncommon',
  'rare': 'Rare',
  'very rare': 'Very Rare',
  'legendary': 'Legendary',
  'artifact': 'Artifact',
  'unknown': 'Unknown',
  'varies': 'Varies'
};

/**
 * Item type/category mappings
 */
export const ITEM_CATEGORIES = {
  // Weapons
  'M': 'Melee Weapon',
  'R': 'Ranged Weapon',
  'A': 'Ammunition',
  
  // Armor
  'LA': 'Light Armor',
  'MA': 'Medium Armor',
  'HA': 'Heavy Armor',
  'S': 'Shield',
  
  // Other
  'P': 'Potion',
  'SC': 'Scroll',
  'RD': 'Rod',
  'RG': 'Ring',
  'ST': 'Staff',
  'WD': 'Wand',
  'G': 'Adventuring Gear',
  'T': 'Tool',
  'MNT': 'Mount',
  'VEH': 'Vehicle',
  'TG': 'Trade Good',
  '$': 'Treasure'
};

/**
 * Weapon category types
 */
export const WEAPON_TYPES = {
  'simple-melee': 'Simple Melee',
  'martial-melee': 'Martial Melee',
  'simple-ranged': 'Simple Ranged',
  'martial-ranged': 'Martial Ranged'
};

/**
 * Armor types
 */
export const ARMOR_TYPES = {
  'light': 'Light Armor',
  'medium': 'Medium Armor',
  'heavy': 'Heavy Armor',
  'shield': 'Shield'
};

/**
 * Determine if an item is a weapon
 */
const isWeapon = (item) => {
  return item.type === 'M' || item.type === 'R' || item.weapon === true;
};

/**
 * Determine if an item is armor
 */
const isArmor = (item) => {
  return ['LA', 'MA', 'HA', 'S'].includes(item.type) || item.armor === true;
};

/**
 * Get weapon type category
 */
const getWeaponType = (item) => {
  if (!isWeapon(item)) return null;
  
  const isSimple = item.weaponCategory === 'simple';
  const isMartial = item.weaponCategory === 'martial';
  const isMelee = item.type === 'M';
  const isRanged = item.type === 'R';
  
  if (isSimple && isMelee) return 'simple-melee';
  if (isMartial && isMelee) return 'martial-melee';
  if (isSimple && isRanged) return 'simple-ranged';
  if (isMartial && isRanged) return 'martial-ranged';
  
  return null;
};

/**
 * Get armor type category
 */
const getArmorType = (item) => {
  if (!isArmor(item)) return null;
  
  if (item.type === 'LA') return 'light';
  if (item.type === 'MA') return 'medium';
  if (item.type === 'HA') return 'heavy';
  if (item.type === 'S') return 'shield';
  
  return null;
};

/**
 * Check if item requires attunement
 */
const requiresAttunement = (item) => {
  if (item.reqAttune === true) return true;
  if (typeof item.reqAttune === 'string') return true;
  return false;
};

/**
 * Check if item has special properties
 */
const hasProperty = (item, property) => {
  switch (property) {
    case 'magical':
      return item.rarity && item.rarity !== 'none' && item.rarity !== 'common';
    case 'cursed':
      return item.curse === true || (item.entries && JSON.stringify(item.entries).toLowerCase().includes('cursed'));
    case 'sentient':
      return item.sentient === true;
    case 'consumable':
      return item.type === 'P' || item.type === 'SC' || item.consumable === true;
    default:
      return false;
  }
};

/**
 * Extract unique categories from items
 */
export const extractCategories = (items) => {
  const categories = new Set();
  items.forEach(item => {
    if (item.type) {
      categories.add(item.type);
    }
    if (item.wondrous) {
      categories.add('WI'); // Wondrous Item
    }
  });
  return Array.from(categories).sort();
};

/**
 * Extract unique weapon types from items
 */
export const extractWeaponTypes = (items) => {
  const types = new Set();
  items.forEach(item => {
    const weaponType = getWeaponType(item);
    if (weaponType) types.add(weaponType);
  });
  return Array.from(types).sort();
};

/**
 * Extract unique armor types from items
 */
export const extractArmorTypes = (items) => {
  const types = new Set();
  items.forEach(item => {
    const armorType = getArmorType(item);
    if (armorType) types.add(armorType);
  });
  return Array.from(types).sort();
};

/**
 * Apply item filters to a list of items
 * @param {Array} items - Array of item objects
 * @param {Object} filters - Filter state
 * @returns {Array} Filtered item array
 */
export const applyItemFilters = (items, filters) => {
  return items.filter(item => {
    // Search filter
    if (filters.search && !item.name.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }

    // Source filter
    if (filters.sources.length > 0 && !filters.sources.includes(item.source)) {
      return false;
    }

    // Rarity filter
    if (filters.rarities.length > 0) {
      const itemRarity = (item.rarity || 'common').toLowerCase();
      if (!filters.rarities.includes(itemRarity)) {
        return false;
      }
    }

    // Attunement filter
    if (filters.attunement !== 'any') {
      const needsAttunement = requiresAttunement(item);
      if (filters.attunement === 'required' && !needsAttunement) return false;
      if (filters.attunement === 'none' && needsAttunement) return false;
    }

    // Category filter
    if (filters.categories.length > 0) {
      const itemCategories = [item.type];
      if (item.wondrous) itemCategories.push('WI');
      
      const hasMatch = filters.categories.some(cat => itemCategories.includes(cat));
      if (!hasMatch) return false;
    }

    // Weapon type filter
    if (filters.weaponTypes.length > 0) {
      const weaponType = getWeaponType(item);
      if (!weaponType || !filters.weaponTypes.includes(weaponType)) {
        return false;
      }
    }

    // Armor type filter
    if (filters.armorTypes.length > 0) {
      const armorType = getArmorType(item);
      if (!armorType || !filters.armorTypes.includes(armorType)) {
        return false;
      }
    }

    // Weight range filter
    if (filters.weightRange.min !== null || filters.weightRange.max !== null) {
      const weight = item.weight || 0;
      if (filters.weightRange.min !== null && weight < filters.weightRange.min) return false;
      if (filters.weightRange.max !== null && weight > filters.weightRange.max) return false;
    }

    // Value range filter (in copper pieces)
    if (filters.valueRange.min !== null || filters.valueRange.max !== null) {
      const value = item.value || 0;
      if (filters.valueRange.min !== null && value < filters.valueRange.min) return false;
      if (filters.valueRange.max !== null && value > filters.valueRange.max) return false;
    }

    // Properties filter
    if (filters.properties.magical && !hasProperty(item, 'magical')) return false;
    if (filters.properties.cursed && !hasProperty(item, 'cursed')) return false;
    if (filters.properties.sentient && !hasProperty(item, 'sentient')) return false;
    if (filters.properties.consumable && !hasProperty(item, 'consumable')) return false;

    return true;
  });
};

/**
 * Get filter options with counts from item data
 * @param {Array} items - Array of item objects
 * @returns {Object} Filter options with counts
 */
export const getItemFilterOptions = (items) => {
  const options = {
    rarities: [],
    categories: [],
    weaponTypes: [],
    armorTypes: [],
    sources: []
  };

  // Count occurrences
  const rarityCounts = {};
  const categoryCounts = {};
  const weaponTypeCounts = {};
  const armorTypeCounts = {};
  const sourceCounts = {};

  items.forEach(item => {
    // Rarity counts
    const rarity = (item.rarity || 'common').toLowerCase();
    rarityCounts[rarity] = (rarityCounts[rarity] || 0) + 1;

    // Category counts
    if (item.type) {
      categoryCounts[item.type] = (categoryCounts[item.type] || 0) + 1;
    }
    if (item.wondrous) {
      categoryCounts['WI'] = (categoryCounts['WI'] || 0) + 1;
    }

    // Weapon type counts
    const weaponType = getWeaponType(item);
    if (weaponType) {
      weaponTypeCounts[weaponType] = (weaponTypeCounts[weaponType] || 0) + 1;
    }

    // Armor type counts
    const armorType = getArmorType(item);
    if (armorType) {
      armorTypeCounts[armorType] = (armorTypeCounts[armorType] || 0) + 1;
    }

    // Source counts
    if (item.source) {
      sourceCounts[item.source] = (sourceCounts[item.source] || 0) + 1;
    }
  });

  // Build rarity options
  const rarityOrder = ['common', 'uncommon', 'rare', 'very rare', 'legendary', 'artifact', 'unknown', 'varies'];
  options.rarities = rarityOrder
    .filter(rarity => rarityCounts[rarity] > 0)
    .map(rarity => ({
      value: rarity,
      label: RARITY_NAMES[rarity] || rarity,
      count: rarityCounts[rarity]
    }));

  // Build category options
  options.categories = Object.entries(categoryCounts)
    .map(([code, count]) => ({
      value: code,
      label: code === 'WI' ? 'Wondrous Item' : (ITEM_CATEGORIES[code] || code),
      count
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  // Build weapon type options
  options.weaponTypes = Object.entries(weaponTypeCounts)
    .map(([type, count]) => ({
      value: type,
      label: WEAPON_TYPES[type] || type,
      count
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  // Build armor type options
  options.armorTypes = Object.entries(armorTypeCounts)
    .map(([type, count]) => ({
      value: type,
      label: ARMOR_TYPES[type] || type,
      count
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  // Build source options
  options.sources = Object.entries(sourceCounts)
    .map(([code, count]) => ({
      value: code,
      label: code,
      count
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return options;
};