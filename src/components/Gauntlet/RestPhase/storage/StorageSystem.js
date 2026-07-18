/**
 * StorageSystem.js - Item Storage/Layaway System for Gauntlet Rest Phase
 * 
 * Allows players to reserve items from merchants for later purchase.
 * Each player has 4 storage slots that persist across rest phases.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Storage system configuration
 */
export const STORAGE_CONFIG = {
  maxSlots: 4,          // Maximum items per player
  reservationFee: 0.10, // Standard downpayment; merchant terms may modify it
  expirationWaves: null // Items don't expire (could be 3 waves)
};

// ═══════════════════════════════════════════════════════════════════════════════
// STORAGE OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Check if a player can add an item to storage
 * @param {Object} playerStorage - Current player storage array
 * @param {Object} item - Item to add
 * @returns {Object} { canAdd: boolean, reason: string }
 */
export const canAddToStorage = (playerStorage = [], item) => {
  // Check slot limit
  if (playerStorage.length >= STORAGE_CONFIG.maxSlots) {
    return {
      canAdd: false,
      reason: `Storage is full (${STORAGE_CONFIG.maxSlots}/${STORAGE_CONFIG.maxSlots} slots used)`
    };
  }
  
  // Check if item already in storage
  if (playerStorage.find(slot => slot.item.id === item.id)) {
    return {
      canAdd: false,
      reason: 'This item is already in your storage'
    };
  }
  
  // Check reservation fee (if applicable)
  // Currently free, but structure exists for future use
  if (STORAGE_CONFIG.reservationFee > 0) {
    // Would check gold here
  }
  
  return {
    canAdd: true,
    reason: null
  };
};

/**
 * Create a storage slot entry
 * @param {Object} item - The item to store
 * @param {string} merchantId - Which merchant the item is from
 * @param {number} currentWave - Current wave number
 * @param {number} price - Price at time of reservation
 * @returns {Object} Storage slot object
 */
export const createStorageSlot = (item, merchantId, currentWave, price, reservationData = {}) => {
  const reservedQuantity = Math.max(1, Math.floor(Number(item?.quantity) || 1));
  return {
    item: { ...item, quantity: reservedQuantity },
    merchantId,
    reservedPrice: price, // Lock in current price
    reservedQuantity,
    depositPaid: reservationData.depositPaid || 0,
    depositRate: reservationData.depositRate || 0,
    depositBreakdown: reservationData.depositBreakdown || [],
    reservationTotal: reservationData.reservationTotal ?? price * reservedQuantity,
    reservedWave: currentWave,
    reservedAt: Date.now(),
    expiresAtWave: STORAGE_CONFIG.expirationWaves 
      ? currentWave + STORAGE_CONFIG.expirationWaves 
      : null
  };
};

/**
 * Add an item to player storage
 * @param {Array} currentStorage - Current storage array
 * @param {Object} item - Item to add
 * @param {string} merchantId - Merchant ID
 * @param {number} currentWave - Current wave
 * @param {number} price - Price to lock in
 * @returns {Object} { success: boolean, storage: Array, error: string }
 */
export const addToStorage = (currentStorage = [], item, merchantId, currentWave, price, reservationData = {}) => {
  const check = canAddToStorage(currentStorage, item);
  
  if (!check.canAdd) {
    return {
      success: false,
      storage: currentStorage,
      error: check.reason
    };
  }
  
  const newSlot = createStorageSlot(item, merchantId, currentWave, price, reservationData);
  
  return {
    success: true,
    storage: [...currentStorage, newSlot],
    error: null
  };
};

/**
 * Remove an item from storage
 * @param {Array} currentStorage - Current storage array
 * @param {number} slotIndex - Index of slot to remove
 * @returns {Object} { success: boolean, storage: Array, removedItem: Object }
 */
export const removeFromStorage = (currentStorage = [], slotIndex) => {
  if (slotIndex < 0 || slotIndex >= currentStorage.length) {
    return {
      success: false,
      storage: currentStorage,
      removedItem: null,
      error: 'Invalid storage slot'
    };
  }
  
  const removedItem = currentStorage[slotIndex];
  const newStorage = currentStorage.filter((_, index) => index !== slotIndex);
  
  return {
    success: true,
    storage: newStorage,
    removedItem,
    error: null
  };
};

/**
 * Check if player can purchase an item from storage
 * @param {Object} slot - Storage slot
 * @param {number} playerGold - Player's current gold
 * @returns {Object} { canPurchase: boolean, reason: string }
 */
export const canPurchaseFromStorage = (slot, playerGold, quantity = 1) => {
  if (!slot) {
    return {
      canPurchase: false,
      reason: 'Invalid storage slot'
    };
  }
  
  const availableQuantity = Math.max(1, Math.floor(Number(slot.reservedQuantity ?? slot.item?.quantity) || 1));
  const purchaseQuantity = Math.max(1, Math.min(availableQuantity, Math.floor(Number(quantity) || 1)));
  const creditRemaining = Math.max(0, Math.floor(Number(slot.depositPaid) || 0));
  const creditApplied = purchaseQuantity === availableQuantity
    ? creditRemaining
    : Math.floor(creditRemaining * purchaseQuantity / availableQuantity);
  const totalPrice = Math.max(0, slot.reservedPrice * purchaseQuantity - creditApplied);

  if (playerGold < totalPrice) {
    return {
      canPurchase: false,
      reason: `Not enough gold (need ${totalPrice}, have ${playerGold})`
    };
  }
  
  return {
    canPurchase: true,
    reason: null
  };
};

/**
 * Purchase an item from storage
 * @param {Array} currentStorage - Current storage array
 * @param {number} slotIndex - Index of slot to purchase
 * @param {number} playerGold - Player's current gold
 * @returns {Object} { success, storage, item, goldSpent, remainingGold, error }
 */
export const purchaseFromStorage = (currentStorage = [], slotIndex, playerGold, quantity = 1) => {
  const slot = currentStorage[slotIndex];
  const availableQuantity = Math.max(1, Math.floor(Number(slot?.reservedQuantity ?? slot?.item?.quantity) || 1));
  const purchaseQuantity = Math.max(1, Math.min(availableQuantity, Math.floor(Number(quantity) || 1)));
  const check = canPurchaseFromStorage(slot, playerGold, purchaseQuantity);
  if (!check.canPurchase) {
    return {
      success: false,
      storage: currentStorage,
      item: null,
      goldSpent: 0,
      remainingGold: playerGold,
      error: check.reason
    };
  }
  
  const creditRemaining = Math.max(0, Math.floor(Number(slot.depositPaid) || 0));
  const creditApplied = purchaseQuantity === availableQuantity
    ? creditRemaining
    : Math.floor(creditRemaining * purchaseQuantity / availableQuantity);
  const remainingDeposit = creditRemaining - creditApplied;
  const remainingQuantity = availableQuantity - purchaseQuantity;
  const newStorage = remainingQuantity === 0
    ? currentStorage.filter((_, index) => index !== slotIndex)
    : currentStorage.map((entry, index) => index === slotIndex
      ? {
          ...entry,
          reservedQuantity: remainingQuantity,
          depositPaid: remainingDeposit,
          item: { ...entry.item, quantity: remainingQuantity }
        }
      : entry);
  const goldSpent = Math.max(0, slot.reservedPrice * purchaseQuantity - creditApplied);
  
  return {
    success: true,
    storage: newStorage,
    item: { ...slot.item, quantity: purchaseQuantity },
    goldSpent,
    remainingGold: playerGold - goldSpent,
    error: null
  };
};

/**
 * Check for expired storage items
 * @param {Array} currentStorage - Current storage array
 * @param {number} currentWave - Current wave number
 * @returns {Object} { storage: Array, expiredItems: Array }
 */
export const checkExpiredItems = (currentStorage = [], currentWave) => {
  // If expiration is disabled, return as-is
  if (!STORAGE_CONFIG.expirationWaves) {
    return {
      storage: currentStorage,
      expiredItems: []
    };
  }
  
  const expiredItems = [];
  const validStorage = currentStorage.filter(slot => {
    if (slot.expiresAtWave && currentWave >= slot.expiresAtWave) {
      expiredItems.push(slot);
      return false;
    }
    return true;
  });
  
  return {
    storage: validStorage,
    expiredItems
  };
};

/**
 * Get storage statistics
 * @param {Array} storage - Player's storage array
 * @returns {Object} Storage statistics
 */
export const getStorageStats = (storage = []) => {
  const totalValue = storage.reduce((sum, slot) => {
    const quantity = Math.max(1, Math.floor(Number(slot.reservedQuantity ?? slot.item?.quantity) || 1));
    return sum + (slot.reservedPrice * quantity);
  }, 0);
  const byMerchant = storage.reduce((acc, slot) => {
    acc[slot.merchantId] = (acc[slot.merchantId] || 0) + 1;
    return acc;
  }, {});
  
  return {
    usedSlots: storage.length,
    maxSlots: STORAGE_CONFIG.maxSlots,
    availableSlots: STORAGE_CONFIG.maxSlots - storage.length,
    totalValue,
    byMerchant,
    isFull: storage.length >= STORAGE_CONFIG.maxSlots,
    isEmpty: storage.length === 0
  };
};

/**
 * Format storage slot for display
 * @param {Object} slot - Storage slot
 * @param {number} currentWave - Current wave number
 * @returns {Object} Formatted slot data
 */
export const formatStorageSlot = (slot, currentWave) => {
  if (!slot) return null;
  
  const wavesHeld = currentWave - slot.reservedWave;
  const expiresIn = slot.expiresAtWave 
    ? slot.expiresAtWave - currentWave 
    : null;
  
  return {
    item: slot.item,
    merchantId: slot.merchantId,
    price: slot.reservedPrice,
    quantity: Math.max(1, Math.floor(Number(slot.reservedQuantity ?? slot.item?.quantity) || 1)),
    reservedWave: slot.reservedWave,
    wavesHeld,
    expiresIn,
    isExpiring: expiresIn !== null && expiresIn <= 1,
    formattedPrice: `${slot.reservedPrice} gp each`
  };
};

/**
 * Get merchant name from ID
 * @param {string} merchantId - Merchant ID
 * @returns {string} Merchant display name
 */
export const getMerchantDisplayName = (merchantId) => {
  const names = {
    zyraxis: 'Zyraxis',
    velindra: 'Velindra',
    brom: 'Brom'
  };
  return names[merchantId] || merchantId;
};

export default {
  STORAGE_CONFIG,
  canAddToStorage,
  createStorageSlot,
  addToStorage,
  removeFromStorage,
  canPurchaseFromStorage,
  purchaseFromStorage,
  checkExpiredItems,
  getStorageStats,
  formatStorageSlot,
  getMerchantDisplayName
};
