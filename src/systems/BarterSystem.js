/**
 * BarterSystem.js
 *
 * Core barter logic for the default-mode merchant system.
 * Handles price calculation, skill checks, currency conversion,
 * and transaction processing.
 *
 * Currency denominations: pp (platinum), gp (gold), sp (silver), cp (copper)
 * Conversion: 1 pp = 10 gp, 1 gp = 10 sp, 1 sp = 10 cp
 */

// Skill → ability mapping
const SKILL_ABILITY_MAP = {
    persuasion: 'charisma', intimidation: 'charisma', deception: 'charisma',
    performance: 'charisma', insight: 'wisdom',
};

/**
 * Calculate skill modifier from character data.
 * Looks at abilityScores, skills proficiency, and proficiency bonus.
 */
function calculateSkillModifier(character, skillId) {
    const ability = SKILL_ABILITY_MAP[skillId] || 'charisma';
    const abilityScore = character?.abilityScores?.[ability]?.score
        || character?.abilityScores?.[ability]?.base
        || character?.abilities?.[ability?.slice(0, 3)]
        || 10;
    const abilityMod = Math.floor((abilityScore - 10) / 2);
    const profBonus = character?.proficiencyBonus || 2;
    const isProficient = character?.skills?.[skillId]?.proficient
        || character?.skillProficiencies?.includes(skillId);
    return abilityMod + (isProficient ? profBonus : 0);
}

// ============================================================================
// CONSTANTS
// ============================================================================

/** Barter modes the GM can set per-merchant */
export const BARTER_MODES = {
    AUTOMATIC: 'automatic',   // PHB prices × markup, no interaction
    SKILL_CHECK: 'skill_check', // Player rolls to get a discount
    MANUAL: 'manual',         // GM sets the exact price
    FRIENDLY: 'friendly',     // Auto-discount (e.g. after a quest)
};

/** Skills usable for barter checks */
export const BARTER_SKILLS = [
    { id: 'persuasion', name: 'Persuasion', ability: 'charisma', icon: '🗣️', flavor: 'Sweet-talk the merchant into a better deal.' },
    { id: 'intimidation', name: 'Intimidation', ability: 'charisma', icon: '😠', flavor: 'Threaten to take your business elsewhere.' },
    { id: 'deception', name: 'Deception', ability: 'charisma', icon: '🎭', flavor: 'Convince the merchant the item is flawed.' },
    { id: 'insight', name: 'Insight', ability: 'wisdom', icon: '👁️', flavor: 'Sense the merchant is overcharging you.' },
    { id: 'performance', name: 'Performance', ability: 'charisma', icon: '🎶', flavor: 'Entertain for a discount.' },
];

/** NPC disposition presets */
export const DISPOSITIONS = {
    hostile: { label: 'Hostile', modifier: 1.5, sellMod: 0.25 },
    unfriendly: { label: 'Unfriendly', modifier: 1.2, sellMod: 0.35 },
    neutral: { label: 'Neutral', modifier: 1.0, sellMod: 0.5 },
    friendly: { label: 'Friendly', modifier: 0.9, sellMod: 0.6 },
    ally: { label: 'Ally', modifier: 0.8, sellMod: 0.7 },
};

// Currency conversion to copper (smallest unit)
const TO_CP = { pp: 1000, gp: 100, sp: 10, cp: 1 };

// ============================================================================
// PRICE CALCULATION
// ============================================================================

/**
 * Calculate the buy price for an item (player buying from merchant).
 * @param {Object} item — item with a .price (in gp)
 * @param {Object} merchantConfig — { markup, disposition, barterBonus }
 * @returns {number} final price in gp
 */
export function calculateBuyPrice(item, merchantConfig = {}) {
    const basePrice = item.price || 0;
    const markup = merchantConfig.markup ?? 1.0;
    const dispMod = DISPOSITIONS[merchantConfig.disposition || 'neutral']?.modifier ?? 1.0;
    const barterDiscount = merchantConfig.barterBonus || 0; // 0-1 range, % off

    let finalPrice = basePrice * markup * dispMod;
    finalPrice *= (1 - barterDiscount);
    return Math.max(1, Math.round(finalPrice));
}

/**
 * Calculate the sell price for an item (player selling to merchant).
 * @param {Object} item — item with a .price (in gp) or .value
 * @param {Object} merchantConfig — { sellRatio, disposition, barterBonus }
 * @returns {number} final sell price in gp
 */
export function calculateSellPrice(item, merchantConfig = {}) {
    const baseValue = item.price || item.value || 0;
    const sellRatio = merchantConfig.sellRatio ?? 0.5;
    const dispMod = DISPOSITIONS[merchantConfig.disposition || 'neutral']?.sellMod ?? 0.5;
    const barterBonus = merchantConfig.barterBonus || 0;

    let finalPrice = baseValue * sellRatio * (dispMod / 0.5); // normalize around neutral
    finalPrice *= (1 + barterBonus);
    return Math.max(1, Math.round(finalPrice));
}

// ============================================================================
// CURRENCY UTILITIES
// ============================================================================

/**
 * Convert a currency bag { pp, gp, sp, cp } to total copper pieces.
 */
export function currencyToCopper(currency) {
    return (currency.pp || 0) * TO_CP.pp
        + (currency.gp || 0) * TO_CP.gp
        + (currency.sp || 0) * TO_CP.sp
        + (currency.cp || 0) * TO_CP.cp;
}

/**
 * Convert total copper to a currency breakdown (greedy, highest first).
 */
export function copperToCurrency(totalCp) {
    let remaining = Math.max(0, Math.floor(totalCp));
    const pp = Math.floor(remaining / TO_CP.pp); remaining -= pp * TO_CP.pp;
    const gp = Math.floor(remaining / TO_CP.gp); remaining -= gp * TO_CP.gp;
    const sp = Math.floor(remaining / TO_CP.sp); remaining -= sp * TO_CP.sp;
    return { pp, gp, sp, cp: remaining };
}

/**
 * Check if a currency bag has at least `amountGp` gold pieces worth.
 */
export function canAfford(currency, amountGp) {
    const totalCp = currencyToCopper(currency);
    const costCp = Math.round(amountGp * TO_CP.gp);
    return totalCp >= costCp;
}

/**
 * Deduct gold-piece amount from a currency bag, making change as needed.
 * Returns the new currency object, or null if insufficient funds.
 */
export function deductCurrency(currency, amountGp) {
    const totalCp = currencyToCopper(currency);
    const costCp = Math.round(amountGp * TO_CP.gp);
    if (totalCp < costCp) return null;
    return copperToCurrency(totalCp - costCp);
}

/**
 * Add gold-piece amount to a currency bag.
 */
export function addCurrency(currency, amountGp) {
    const totalCp = currencyToCopper(currency) + Math.round(amountGp * TO_CP.gp);
    return copperToCurrency(totalCp);
}

/**
 * Format a gp amount as a readable string with denominations.
 * e.g. 15 → "15 gp", 0.5 → "5 sp", 1500 → "15 pp"
 */
export function formatPrice(amountGp) {
    if (amountGp >= 1) return `${amountGp} gp`;
    const sp = Math.round(amountGp * 10);
    if (sp >= 1) return `${sp} sp`;
    return `${Math.round(amountGp * 100)} cp`;
}

// ============================================================================
// SKILL CHECK
// ============================================================================

/**
 * Perform a barter skill check.
 * @param {Object} character — full character object (needs .skills, .abilityScores, .level)
 * @param {string} skillId — e.g. 'persuasion'
 * @param {number} dc — difficulty class
 * @returns {{ roll, modifier, total, dc, success, margin, critical }}
 */
export function performBarterCheck(character, skillId, dc = 15) {
    const modifier = calculateSkillModifier(character, skillId);
    const roll = Math.floor(Math.random() * 20) + 1;
    const total = roll + modifier;
    const success = total >= dc;
    const critical = roll === 20 ? 'success' : roll === 1 ? 'failure' : null;

    return {
        roll,
        modifier,
        total,
        dc,
        success: critical === 'success' ? true : critical === 'failure' ? false : success,
        margin: total - dc,
        critical,
        skillId,
    };
}

/**
 * Convert a skill check result to a barter bonus (% discount for buying, % premium for selling).
 * Margin 0 = 5% bonus, each +5 above DC adds another 5%, max 25%.
 * Critical success = 30%. Critical failure = -10% (prices go UP).
 */
export function calculateBarterBonus(checkResult) {
    if (checkResult.critical === 'success') return 0.30;
    if (checkResult.critical === 'failure') return -0.10;
    if (!checkResult.success) return 0;

    const bonus = Math.min(0.25, 0.05 + Math.floor(checkResult.margin / 5) * 0.05);
    return bonus;
}

// ============================================================================
// TRANSACTION PROCESSING
// ============================================================================

/**
 * Process a buy transaction (player buys from merchant).
 * @param {Object} params
 * @param {Object} params.playerCurrency — { pp, gp, sp, cp }
 * @param {Object} params.merchantCurrency — { pp, gp, sp, cp }
 * @param {Array}  params.playerItems — player inventory items array
 * @param {Array}  params.merchantItems — merchant inventory items array
 * @param {string} params.itemInstanceId — instanceId of the item to buy
 * @param {number} params.price — final price in gp
 * @returns {{ success, error?, playerCurrency, merchantCurrency, playerItems, merchantItems, boughtItem }}
 */
export function processBuyTransaction({ playerCurrency, merchantCurrency, playerItems, merchantItems, itemInstanceId, price }) {
    // Find the item in merchant inventory
    const itemIndex = merchantItems.findIndex(i => i.instanceId === itemInstanceId);
    if (itemIndex === -1) return { success: false, error: 'Item not found in merchant stock.' };

    const item = merchantItems[itemIndex];

    // Check player can afford
    if (!canAfford(playerCurrency, price)) {
        return { success: false, error: 'Insufficient funds.' };
    }

    // Deduct from player, add to merchant
    const newPlayerCurrency = deductCurrency(playerCurrency, price);
    const newMerchantCurrency = addCurrency(merchantCurrency, price);

    // Move item
    const newMerchantItems = [...merchantItems];
    newMerchantItems.splice(itemIndex, 1);

    const boughtItem = { ...item };
    delete boughtItem.isBaseStock;
    delete boughtItem.instanceId;
    // Generate a new inventory-compatible ID
    boughtItem.id = crypto?.randomUUID?.() || (Math.random().toString(36).slice(2) + Date.now().toString(36));
    boughtItem.quantity = boughtItem.quantity || 1;
    boughtItem.value = item.price || 0;

    const newPlayerItems = [...playerItems, boughtItem];

    return {
        success: true,
        playerCurrency: newPlayerCurrency,
        merchantCurrency: newMerchantCurrency,
        playerItems: newPlayerItems,
        merchantItems: newMerchantItems,
        boughtItem,
    };
}

/**
 * Process a sell transaction (player sells to merchant).
 * @param {Object} params
 * @param {Object} params.playerCurrency
 * @param {Object} params.merchantCurrency
 * @param {Array}  params.playerItems
 * @param {Array}  params.merchantItems
 * @param {string} params.itemId — id of the player's item to sell
 * @param {number} params.price — sell price in gp
 * @returns {{ success, error?, playerCurrency, merchantCurrency, playerItems, merchantItems, soldItem }}
 */
export function processSellTransaction({ playerCurrency, merchantCurrency, playerItems, merchantItems, itemId, price }) {
    const itemIndex = playerItems.findIndex(i => i.id === itemId);
    if (itemIndex === -1) return { success: false, error: 'Item not found in player inventory.' };

    // Check merchant can afford
    if (!canAfford(merchantCurrency, price)) {
        return { success: false, error: 'Merchant cannot afford this item.' };
    }

    const item = playerItems[itemIndex];

    const newMerchantCurrency = deductCurrency(merchantCurrency, price);
    const newPlayerCurrency = addCurrency(playerCurrency, price);

    const newPlayerItems = [...playerItems];
    newPlayerItems.splice(itemIndex, 1);

    // Add to merchant stock with instanceId
    const soldItem = {
        ...item,
        instanceId: `merch-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        isBaseStock: false,
        price: item.price || item.value || price,
    };

    const newMerchantItems = [...merchantItems, soldItem];

    return {
        success: true,
        playerCurrency: newPlayerCurrency,
        merchantCurrency: newMerchantCurrency,
        playerItems: newPlayerItems,
        merchantItems: newMerchantItems,
        soldItem,
    };
}

// ============================================================================
// DEFAULT MERCHANT CONFIG FACTORY
// ============================================================================

/**
 * Create a default merchantData object to attach to an entity/token.
 */
export function createDefaultMerchantData(templateId = null) {
    return {
        isMerchant: true,
        templateId: templateId,
        items: [],
        currency: { pp: 0, gp: 100, sp: 50, cp: 100 },
        markup: 1.0,
        sellRatio: 0.5,
        barterMode: BARTER_MODES.AUTOMATIC,
        disposition: 'neutral',
        skillCheckDC: 15,
        friendlyDiscount: 0.1, // 10% discount when in 'friendly' mode
    };
}
