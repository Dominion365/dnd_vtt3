/**
 * MerchantInventoryGenerator.js - Random Inventory Generation for Merchants
 * 
 * Generates randomized inventories for each merchant based on:
 * - Current wave number
 * - Faction standings
 * - Item rarity distribution
 * - Limited item availability
 */

import { 
  getMerchant, 
  getMerchantPool, 
  getMerchantFaction,
  getFactionBonusItems,
  ALCHEMY_ITEMS,
  MAGIC_ITEMS,
  GENERAL_ITEMS
} from './MerchantData';

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Inventory size ranges per merchant type
 */
const INVENTORY_SIZE_RANGES = {
  zyraxis: { min: 8, max: 12 },
  velindra: { min: 8, max: 15 },
  brom: { min: 12, max: 20 },
  thalor: { min: 10, max: 18 }
};

/**
 * Distribution percentages by wave
 * Determines what proportion of inventory comes from each rarity tier
 */
const RARITY_DISTRIBUTION = {
  wave1: { common: 0.7, uncommon: 0.3, rare: 0 },
  wave2: { common: 0.5, uncommon: 0.4, rare: 0.1 },
  wave3: { common: 0.4, uncommon: 0.45, rare: 0.15 },
  wave4: { common: 0.35, uncommon: 0.4, rare: 0.25 },
  wave5Plus: { common: 0.3, uncommon: 0.4, rare: 0.3 }
};

/**
 * Faction standing thresholds for bonus items
 */
const FACTION_BONUS_THRESHOLDS = {
  friendly: 25,      // 1 bonus slot
  allied: 50,        // 2 bonus slots
  exalted: 75        // 3 bonus slots + exclusive items
};

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get a random integer between min and max (inclusive)
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Random integer
 */
const getRandomInt = (min, max) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Shuffle an array using Fisher-Yates algorithm
 * @param {Array} array - Array to shuffle
 * @returns {Array} Shuffled copy of array
 */
const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

/**
 * Get rarity distribution for current wave
 * @param {number} wave - Current wave number
 * @returns {Object} Distribution percentages
 */
const getDistributionForWave = (wave) => {
  if (wave === 1) return RARITY_DISTRIBUTION.wave1;
  if (wave === 2) return RARITY_DISTRIBUTION.wave2;
  if (wave === 3) return RARITY_DISTRIBUTION.wave3;
  if (wave === 4) return RARITY_DISTRIBUTION.wave4;
  return RARITY_DISTRIBUTION.wave5Plus;
};

/**
 * Calculate bonus slots based on faction standing
 * @param {number} standing - Faction standing (0-100)
 * @returns {number} Number of bonus item slots
 */
const calculateBonusSlots = (standing) => {
  if (standing >= FACTION_BONUS_THRESHOLDS.exalted) return 3;
  if (standing >= FACTION_BONUS_THRESHOLDS.allied) return 2;
  if (standing >= FACTION_BONUS_THRESHOLDS.friendly) return 1;
  return 0;
};

// ═══════════════════════════════════════════════════════════════════════════════
// ITEM SELECTION FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Filter items by wave availability
 * @param {Array} items - Array of items
 * @param {number} wave - Current wave number
 * @returns {Array} Filtered items
 */
const filterByWave = (items, wave) => {
  return items.filter(item => !item.minWave || item.minWave <= wave);
};

/**
 * Select random items from a pool without duplicates
 * @param {Array} pool - Item pool to select from
 * @param {number} count - Number of items to select
 * @param {Set} usedIds - Set of already used item IDs
 * @param {boolean} respectLimited - Whether to remove limited items after selection
 * @returns {Array} Selected items
 */
const selectRandomItems = (pool, count, usedIds = new Set(), respectLimited = false) => {
  const available = pool.filter(item => !usedIds.has(item.id));
  const shuffled = shuffleArray(available);
  const selected = [];
  
  for (const item of shuffled) {
    if (selected.length >= count) break;
    
    // Skip if already selected this item
    if (selected.find(s => s.id === item.id)) continue;
    
    selected.push({ ...item });
    usedIds.add(item.id);
    
    // If limited, don't allow this item again
    if (respectLimited && item.limited) {
      usedIds.add(item.id);
    }
  }
  
  return selected;
};

/**
 * Get all items from a pool organized by category
 * @param {Object} pool - Item pool object (may have categories like scrolls, weapons, etc.)
 * @returns {Object} Items organized by rarity
 */
const organizePoolByRarity = (pool) => {
  const organized = {
    common: [],
    uncommon: [],
    rare: []
  };
  
  // Handle pools with direct rarity keys (like ALCHEMY_ITEMS)
  if (pool.common) {
    organized.common = [...pool.common];
  }
  if (pool.uncommon) {
    organized.uncommon = [...pool.uncommon];
  }
  if (pool.rare) {
    organized.rare = [...pool.rare];
  }
  
  // Handle pools with category keys (like MAGIC_ITEMS or GENERAL_ITEMS)
  const categoryKeys = Object.keys(pool).filter(
    key => !['common', 'uncommon', 'rare'].includes(key)
  );
  
  for (const category of categoryKeys) {
    const items = pool[category];
    if (Array.isArray(items)) {
      for (const item of items) {
        const rarity = item.rarity || 'common';
        if (organized[rarity]) {
          organized[rarity].push(item);
        } else {
          organized.common.push(item);
        }
      }
    }
  }
  
  return organized;
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN GENERATOR FUNCTION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Generate a merchant's inventory based on wave and faction standings
 * @param {string} merchantId - The merchant ID (zyraxis, velindra, brom)
 * @param {number} wave - Current wave number
 * @param {Object} factionStandings - Map of faction ID to standing value
 * @returns {Array} Generated inventory with unique instance IDs
 */
export const generateMerchantInventory = (merchantId, wave, factionStandings = {}) => {
  const merchant = getMerchant(merchantId);
  if (!merchant) {
    console.error(`Unknown merchant: ${merchantId}`);
    return [];
  }
  
  const pool = getMerchantPool(merchantId);
  if (!pool) {
    console.error(`No item pool for merchant: ${merchantId}`);
    return [];
  }
  
  // Determine inventory size
  const sizeRange = INVENTORY_SIZE_RANGES[merchantId] || { min: 10, max: 15 };
  const targetSize = getRandomInt(sizeRange.min, sizeRange.max);
  
  // Get distribution for current wave
  const distribution = getDistributionForWave(wave);
  
  // Calculate counts for each rarity
  const commonCount = Math.ceil(targetSize * distribution.common);
  const uncommonCount = Math.ceil(targetSize * distribution.uncommon);
  const rareCount = Math.floor(targetSize * distribution.rare);
  
  // Organize pool by rarity
  const organizedPool = organizePoolByRarity(pool);
  
  // Track used IDs to prevent duplicates
  const usedIds = new Set();
  const inventory = [];
  
  // Step 1: Add common items
  const filteredCommon = filterByWave(organizedPool.common, wave);
  const selectedCommon = selectRandomItems(filteredCommon, commonCount, usedIds);
  inventory.push(...selectedCommon);
  
  // Step 2: Add uncommon items (if wave >= 2 or they have no minWave)
  const filteredUncommon = filterByWave(organizedPool.uncommon, wave);
  const selectedUncommon = selectRandomItems(filteredUncommon, uncommonCount, usedIds);
  inventory.push(...selectedUncommon);
  
  // Step 3: Add rare items (if wave >= 4 or they have no minWave)
  if (rareCount > 0) {
    const filteredRare = filterByWave(organizedPool.rare, wave);
    const selectedRare = selectRandomItems(filteredRare, rareCount, usedIds, true);
    inventory.push(...selectedRare);
  }
  
  // Step 4: Add faction bonus items
  const affiliatedFaction = getMerchantFaction(merchantId);
  if (affiliatedFaction) {
    const factionStanding = factionStandings[affiliatedFaction] || 10;
    const bonusSlots = calculateBonusSlots(factionStanding);
    
    if (bonusSlots > 0) {
      const bonusItems = getFactionBonusItems(affiliatedFaction, wave);
      const selectedBonus = selectRandomItems(bonusItems, bonusSlots, usedIds);
      inventory.push(...selectedBonus);
    }
  }
  
  // Step 5: Add unique instance IDs and metadata
  const timestamp = Date.now();
  return inventory.map((item, index) => ({
    ...item,
    instanceId: `${merchantId}-${wave}-${index}-${timestamp}`,
    merchantId,
    restockWave: wave + 2, // Item might reappear after 2 waves
    purchased: false,
    quantity: item.quantity || 1
  }));
};

/**
 * Generate inventories for all merchants
 * @param {number} wave - Current wave number
 * @param {Object} factionStandings - Map of faction ID to standing value
 * @returns {Object} Map of merchant ID to inventory array
 */
export const generateAllMerchantInventories = (wave, factionStandings = {}) => {
  return {
    zyraxis: generateMerchantInventory('zyraxis', wave, factionStandings),
    velindra: generateMerchantInventory('velindra', wave, factionStandings),
    brom: generateMerchantInventory('brom', wave, factionStandings),
    thalor: generateMerchantInventory('thalor', wave, factionStandings)
  };
};

/**
 * Restock a specific merchant's inventory
 * Useful for events or special circumstances
 * @param {string} merchantId - The merchant ID
 * @param {number} wave - Current wave number
 * @param {Object} factionStandings - Map of faction ID to standing value
 * @param {Array} previousInventory - Previous inventory to preserve purchased items
 * @returns {Array} New inventory
 */
export const restockMerchantInventory = (merchantId, wave, factionStandings = {}, previousInventory = []) => {
  // Generate new inventory
  const newInventory = generateMerchantInventory(merchantId, wave, factionStandings);
  
  // Check if any previously purchased limited items should stay gone
  const purchasedLimitedIds = previousInventory
    .filter(item => item.purchased && item.limited)
    .map(item => item.id);
  
  // Remove any limited items that were previously purchased
  return newInventory.filter(item => !purchasedLimitedIds.includes(item.id));
};

/**
 * Get items that can be added to a merchant's inventory as special stock
 * (For events, faction rewards, etc.)
 * @param {string} merchantId - The merchant ID
 * @param {number} wave - Current wave number
 * @param {string} category - Category of items to add (e.g., 'rare', 'healing')
 * @returns {Array} Array of special items
 */
export const getSpecialStockItems = (merchantId, wave, category = 'rare') => {
  const pool = getMerchantPool(merchantId);
  if (!pool) return [];
  
  const organized = organizePoolByRarity(pool);
  
  if (category === 'rare') {
    return filterByWave(organized.rare, wave);
  }
  
  // Filter by tag
  const allItems = [
    ...organized.common,
    ...organized.uncommon,
    ...organized.rare
  ];
  
  return allItems.filter(item => 
    item.tags?.includes(category) && 
    (!item.minWave || item.minWave <= wave)
  );
};

/**
 * Calculate the total value of a merchant's inventory
 * @param {Array} inventory - Merchant inventory
 * @returns {number} Total gold value
 */
export const calculateInventoryValue = (inventory) => {
  return inventory.reduce((total, item) => {
    if (!item.purchased) {
      return total + (item.price * (item.quantity || 1));
    }
    return total;
  }, 0);
};

/**
 * Get inventory statistics for display
 * @param {Array} inventory - Merchant inventory
 * @returns {Object} Statistics object
 */
export const getInventoryStats = (inventory) => {
  const available = inventory.filter(item => !item.purchased);
  
  return {
    totalItems: available.length,
    totalValue: calculateInventoryValue(inventory),
    byRarity: {
      common: available.filter(item => item.rarity === 'common').length,
      uncommon: available.filter(item => item.rarity === 'uncommon').length,
      rare: available.filter(item => item.rarity === 'rare').length
    },
    limitedItems: available.filter(item => item.limited).length,
    factionItems: available.filter(item => item.factionBonus).length
  };
};

export default {
  generateMerchantInventory,
  generateAllMerchantInventories,
  restockMerchantInventory,
  getSpecialStockItems,
  calculateInventoryValue,
  getInventoryStats
};
