/**
 * MerchantInventoryGenerator.js
 * Generates randomized per-player merchant inventory for Gauntlet mode
 * Each player sees unique stock based on their ID + wave number
 */

import {
  RARITY_CONFIG,
  ZYRAXIS_ITEMS,
  VELINDRA_ITEMS,
  BROM_ITEMS,
  getMerchantItems,
  MAX_FAVOR_BONUS
} from '../config/gauntletMerchantItems';
import { SCROLL_ITEMS } from '../components/Gauntlet/RestPhase/merchants/MerchantData';

// ============================================================================
// CONFIGURATION
// ============================================================================

// Convert SCROLL_ITEMS format to match the itemPool structure expected by the generator
const THALINDRA_ITEMS = {
  common: [...(SCROLL_ITEMS.cantrips || []), ...(SCROLL_ITEMS.level1 || [])],
  uncommon: SCROLL_ITEMS.level2 || [],
  rare: [...(SCROLL_ITEMS.level3 || []), ...(SCROLL_ITEMS.level4 || [])],
  veryRare: SCROLL_ITEMS.level5 || [],
  epic: [],
  legendary: [],
  mythic: []
};

const MERCHANT_CONFIG = {
  zyraxis: {
    id: 'zyraxis',
    name: 'Zyraxis the Brewer',
    title: 'Drow Alchemist',
    location: "The Alchemist's Alcove",
    quote: 'Every victory can be found at the bottom of a vial...',
    minItems: 8,
    maxItems: 12,
    itemPool: ZYRAXIS_ITEMS
  },
  velindra: {
    id: 'velindra',
    name: 'Velindra Shadowweave',
    title: 'Drow Enchantress',
    location: "The Weave's Whisper",
    quote: 'Power has a price. Are you willing to pay it?',
    minItems: 8,
    maxItems: 15,
    itemPool: VELINDRA_ITEMS
  },
  brom: {
    id: 'brom',
    name: 'Brom Ironhammer',
    title: 'Duergar Blacksmith',
    location: 'The Iron Forge',
    quote: "Steel doesn't lie. Neither do I.",
    minItems: 12,
    maxItems: 20,
    itemPool: BROM_ITEMS
  },
  thalor: {
    id: 'thalor',
    name: 'Thalor the Inscribed',
    title: 'Scholar of the Crystal Court',
    location: 'The Whispering Library',
    quote: 'Knowledge preserved is power eternal. What would you learn today?',
    minItems: 10,
    maxItems: 18,
    itemPool: THALINDRA_ITEMS, // Keep variable name for compatibility
    specialInfo: 'Wizards can copy scrolls to their spellbook. Anyone can cast scrolls once.'
  }
};

// Rarity distribution by tier (how many items of each rarity to include)
const RARITY_SLOTS = {
  common: { min: 4, max: 8 },
  uncommon: { min: 2, max: 5 },
  rare: { min: 1, max: 3 },
  veryRare: { min: 0, max: 2 },
  epic: { min: 0, max: 1 },
  legendary: { min: 0, max: 1 },
  mythic: { min: 0, max: 1 }
};

// ============================================================================
// SEEDED RANDOM NUMBER GENERATOR
// ============================================================================

/**
 * Creates a seeded random number generator
 * Ensures same playerId + wave + merchant always produces same stock
 */
function createSeededRNG(seed) {
  let state = seed;
  
  return function() {
    // Simple LCG algorithm
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
}

/**
 * Generate a numeric seed from a string
 */
function stringToSeed(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

/**
 * Shuffle array using seeded RNG
 */
function shuffleArray(array, rng) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// ============================================================================
// INVENTORY GENERATION
// ============================================================================

/**
 * Generate merchant inventory for a specific player
 * @param {string} merchantId - 'zyraxis', 'velindra', or 'brom'
 * @param {string} playerId - Unique player identifier
 * @param {number} wave - Current wave number (affects available items)
 * @param {Object} options - Additional options
 * @returns {Array} Array of items available for this player
 */
export function generateMerchantInventory(merchantId, playerId, wave = 1, options = {}) {
  const {
    factionStanding = 0,
    previousPurchases = [],
    forceRefresh = false
  } = options;
  
  const merchant = MERCHANT_CONFIG[merchantId];
  if (!merchant) {
    console.warn(`Unknown merchant: ${merchantId}`);
    return [];
  }
  
  // Create seed from player ID + wave + merchant
  const seedString = `${playerId}-${merchantId}-${wave}`;
  const seed = stringToSeed(seedString);
  const rng = createSeededRNG(seed);
  
  // Determine inventory size
  const inventorySize = merchant.minItems + Math.floor(rng() * (merchant.maxItems - merchant.minItems + 1));
  
  const inventory = [];
  const usedItemIds = new Set();
  
  // Process each rarity tier
  const rarityOrder = ['common', 'uncommon', 'rare', 'veryRare', 'epic', 'legendary', 'mythic'];
  
  for (const rarity of rarityOrder) {
    const rarityConfig = RARITY_CONFIG[rarity];
    const itemPool = merchant.itemPool[rarity] || [];
    
    if (itemPool.length === 0) continue;
    
    // Filter items by wave requirement
    const availableItems = itemPool.filter(item => {
      if (item.minWave && item.minWave > wave) return false;
      if (usedItemIds.has(item.id)) return false;
      return true;
    });
    
    if (availableItems.length === 0) continue;
    
    // Shuffle available items
    const shuffledItems = shuffleArray(availableItems, rng);
    
    // Determine how many items of this rarity to include
    const slots = RARITY_SLOTS[rarity] || { min: 0, max: 1 };
    let count = slots.min + Math.floor(rng() * (slots.max - slots.min + 1));
    
    // Apply appearance chance - roll for each potential slot
    let actualCount = 0;
    for (let i = 0; i < count; i++) {
      if (rng() < rarityConfig.appearanceChance) {
        actualCount++;
      }
    }
    
    // Add items up to the determined count
    for (let i = 0; i < Math.min(actualCount, shuffledItems.length); i++) {
      const item = shuffledItems[i];
      
      // Skip limited items that were already purchased
      if (item.limited && previousPurchases.includes(item.id)) {
        continue;
      }
      
      inventory.push(createInventoryItem(item, merchantId, wave, rng));
      usedItemIds.add(item.id);
      
      // Check if we've reached inventory size limit
      if (inventory.length >= inventorySize) break;
    }
    
    if (inventory.length >= inventorySize) break;
  }
  
  // Sort inventory by type and rarity
  inventory.sort((a, b) => {
    // Equipment first, then consumables
    if (a.type !== b.type) {
      if (a.type === 'equipment') return -1;
      if (b.type === 'equipment') return 1;
    }
    
    // Then by rarity (rarer first for visibility)
    const rarityOrder = { mythic: 0, legendary: 1, epic: 2, veryRare: 3, rare: 4, uncommon: 5, common: 6 };
    return (rarityOrder[a.rarity] || 6) - (rarityOrder[b.rarity] || 6);
  });
  
  return inventory;
}

/**
 * Create an inventory item instance with unique ID
 * Enhanced to include compendium reference for full item data lookup
 */
function createInventoryItem(baseItem, merchantId, wave, rng) {
  const instanceId = `${baseItem.id}-${merchantId}-${wave}-${Math.floor(rng() * 100000)}`;
  
  return {
    ...baseItem,
    instanceId,
    merchantId,
    stockedAtWave: wave,
    purchased: false,
    reserved: false,
    // Enhanced properties for hybrid display
    isMerchantItem: true,
    baseItemName: baseItem.name, // For compendium lookup
    baseItemSource: baseItem.source || 'XPHB', // Source for compendium lookup
    // Store merchant-specific properties for highlighting
    merchantProperties: {
      skillBonuses: baseItem.skillBonuses,
      favorBonus: baseItem.favorBonus,
      customEnchantments: baseItem.customEnchantments,
      modifiers: baseItem.modifiers,
      bonusEffects: baseItem.bonusEffects,
      generatedBy: baseItem.generatedBy,
      price: baseItem.price,
      rarity: baseItem.rarity
    }
  };
}

/**
 * Get all merchants with their current inventory for a player
 * @param {string} playerId - Unique player identifier
 * @param {number} wave - Current wave number
 * @param {Object} options - Additional options
 * @returns {Object} Object with merchant data including inventory
 */
export function getAllMerchantInventories(playerId, wave = 1, options = {}) {
  const merchants = {};
  
  for (const [merchantId, config] of Object.entries(MERCHANT_CONFIG)) {
    const inventory = generateMerchantInventory(merchantId, playerId, wave, options);
    
    merchants[merchantId] = {
      ...config,
      inventory,
      itemCount: inventory.length
    };
  }
  
  return merchants;
}

/**
 * Refresh a specific merchant's inventory (after combat)
 * @param {string} merchantId - Merchant to refresh
 * @param {string} playerId - Player ID
 * @param {number} newWave - The new wave number
 * @param {Object} previousState - Previous inventory state (for tracking purchases)
 * @returns {Array} New inventory
 */
export function refreshMerchantInventory(merchantId, playerId, newWave, previousState = {}) {
  const previousPurchases = previousState.purchasedItems || [];
  
  return generateMerchantInventory(merchantId, playerId, newWave, {
    previousPurchases,
    forceRefresh: true
  });
}

// ============================================================================
// PURCHASE & STORAGE MANAGEMENT
// ============================================================================

/**
 * Process a purchase from merchant inventory
 * @param {Array} inventory - Current merchant inventory
 * @param {string} instanceId - Instance ID of item to purchase
 * @param {number} playerGold - Player's current gold
 * @param {number} priceModifier - Price modifier from haggling/faction (default 1.0)
 * @returns {Object} Result of purchase attempt
 */
export function processPurchase(inventory, instanceId, playerGold, priceModifier = 1.0) {
  const itemIndex = inventory.findIndex(item => item.instanceId === instanceId);
  
  if (itemIndex === -1) {
    return { success: false, error: 'Item not found in inventory' };
  }
  
  const item = inventory[itemIndex];
  
  if (item.purchased) {
    return { success: false, error: 'Item already purchased' };
  }
  
  const finalPrice = Math.floor(item.price * priceModifier);
  
  if (playerGold < finalPrice) {
    return { success: false, error: 'Not enough gold', required: finalPrice, available: playerGold };
  }
  
  // Mark item as purchased
  const updatedInventory = [...inventory];
  updatedInventory[itemIndex] = { ...item, purchased: true };
  
  return {
    success: true,
    item: item,
    finalPrice,
    newGold: playerGold - finalPrice,
    updatedInventory
  };
}

/**
 * Reserve an item for later purchase (storage/layaway)
 * @param {Array} inventory - Current merchant inventory
 * @param {string} instanceId - Instance ID of item to reserve
 * @param {Array} currentStorage - Player's current storage
 * @param {number} maxStorageSlots - Maximum storage slots (default 4)
 * @returns {Object} Result of reservation attempt
 */
export function reserveItem(inventory, instanceId, currentStorage = [], maxStorageSlots = 4) {
  if (currentStorage.length >= maxStorageSlots) {
    return { success: false, error: 'Storage is full. Remove an item first.' };
  }
  
  const itemIndex = inventory.findIndex(item => item.instanceId === instanceId);
  
  if (itemIndex === -1) {
    return { success: false, error: 'Item not found in inventory' };
  }
  
  const item = inventory[itemIndex];
  
  if (item.purchased) {
    return { success: false, error: 'Item already purchased' };
  }
  
  if (item.reserved) {
    return { success: false, error: 'Item already reserved' };
  }
  
  // Check if already in storage
  if (currentStorage.find(s => s.item.id === item.id)) {
    return { success: false, error: 'Item type already in storage' };
  }
  
  // Create storage entry
  const storageEntry = {
    item: { ...item },
    reservedPrice: item.price,
    reservedAt: Date.now(),
    slotIndex: currentStorage.length
  };
  
  // Mark item as reserved in inventory
  const updatedInventory = [...inventory];
  updatedInventory[itemIndex] = { ...item, reserved: true };
  
  return {
    success: true,
    storageEntry,
    updatedStorage: [...currentStorage, storageEntry],
    updatedInventory
  };
}

/**
 * Purchase an item from storage
 * @param {Array} storage - Player's storage
 * @param {number} slotIndex - Storage slot to purchase from
 * @param {number} playerGold - Player's current gold
 * @returns {Object} Result of purchase attempt
 */
export function purchaseFromStorage(storage, slotIndex, playerGold) {
  if (slotIndex < 0 || slotIndex >= storage.length) {
    return { success: false, error: 'Invalid storage slot' };
  }
  
  const storageEntry = storage[slotIndex];
  const finalPrice = storageEntry.reservedPrice;
  
  if (playerGold < finalPrice) {
    return { success: false, error: 'Not enough gold', required: finalPrice, available: playerGold };
  }
  
  // Remove from storage
  const updatedStorage = storage.filter((_, idx) => idx !== slotIndex);
  
  // Re-index remaining items
  updatedStorage.forEach((entry, idx) => {
    entry.slotIndex = idx;
  });
  
  return {
    success: true,
    item: storageEntry.item,
    finalPrice,
    newGold: playerGold - finalPrice,
    updatedStorage
  };
}

/**
 * Remove an item from storage (cancels reservation)
 * @param {Array} storage - Player's storage
 * @param {number} slotIndex - Storage slot to clear
 * @returns {Object} Result of removal
 */
export function removeFromStorage(storage, slotIndex) {
  if (slotIndex < 0 || slotIndex >= storage.length) {
    return { success: false, error: 'Invalid storage slot' };
  }
  
  const removedItem = storage[slotIndex];
  const updatedStorage = storage.filter((_, idx) => idx !== slotIndex);
  
  // Re-index remaining items
  updatedStorage.forEach((entry, idx) => {
    entry.slotIndex = idx;
  });
  
  return {
    success: true,
    removedItem: removedItem.item,
    updatedStorage
  };
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Calculate total skill bonuses from equipped items
 * @param {Array} equippedItems - Array of equipped items
 * @returns {Object} Skill bonuses by skill name
 */
export function calculateEquippedSkillBonuses(equippedItems) {
  const bonuses = {};
  
  for (const item of equippedItems) {
    if (item && item.skillBonuses) {
      for (const [skill, bonus] of Object.entries(item.skillBonuses)) {
        bonuses[skill] = (bonuses[skill] || 0) + bonus;
      }
    }
  }
  
  return bonuses;
}

/**
 * Calculate total favor bonus from equipped items (capped at MAX_FAVOR_BONUS)
 * @param {Array} equippedItems - Array of equipped items
 * @returns {number} Total favor bonus
 */
export function calculateEquippedFavorBonus(equippedItems) {
  let total = 0;
  
  for (const item of equippedItems) {
    if (item && item.favorBonus) {
      total += item.favorBonus;
    }
  }
  
  return Math.min(total, MAX_FAVOR_BONUS);
}

/**
 * Get merchant config by ID
 * @param {string} merchantId - Merchant identifier
 * @returns {Object} Merchant configuration
 */
export function getMerchantConfig(merchantId) {
  return MERCHANT_CONFIG[merchantId] || null;
}

/**
 * Get all merchant configs
 * @returns {Object} All merchant configurations
 */
export function getAllMerchantConfigs() {
  return { ...MERCHANT_CONFIG };
}

/**
 * Check if an item meets wave requirements
 * @param {Object} item - Item to check
 * @param {number} currentWave - Current wave number
 * @returns {boolean} Whether item is available
 */
export function isItemAvailableAtWave(item, currentWave) {
  if (!item.minWave) return true;
  return currentWave >= item.minWave;
}

/**
 * Format price with discount display
 * @param {number} basePrice - Original price
 * @param {number} modifier - Price modifier (e.g., 0.9 for 10% off)
 * @returns {Object} Price display info
 */
export function formatPriceDisplay(basePrice, modifier = 1.0) {
  const finalPrice = Math.floor(basePrice * modifier);
  const hasDiscount = modifier < 1.0;
  const discountPercent = hasDiscount ? Math.round((1 - modifier) * 100) : 0;
  
  return {
    original: basePrice,
    final: finalPrice,
    hasDiscount,
    discountPercent,
    savings: basePrice - finalPrice
  };
}

export default {
  generateMerchantInventory,
  getAllMerchantInventories,
  refreshMerchantInventory,
  processPurchase,
  reserveItem,
  purchaseFromStorage,
  removeFromStorage,
  calculateEquippedSkillBonuses,
  calculateEquippedFavorBonus,
  getMerchantConfig,
  getAllMerchantConfigs,
  isItemAvailableAtWave,
  formatPriceDisplay,
  MERCHANT_CONFIG
};
