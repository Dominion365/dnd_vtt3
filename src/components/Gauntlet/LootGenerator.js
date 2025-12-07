import { loadAllItems } from '../../utils/itemDataLoader';

// Configuration
const SHOP_CONFIG = {
    ITEM_COUNTS: {
        WEAPON: 6,
        ARMOR: 4,
        CONSUMABLE: 5,
        MAGIC: 3
    },
    PRICE_MULTIPLIERS: {
        COMMON: 1.0,
        UNCOMMON: 1.5,
        RARE: 2.0
    }
};

// Item Type Mappings (5etools uses single char types often)
// W: Weapon, A: Armor, P: Potion, RG: Ring, RD: Rod, S: Scroll, W: Wonderous, etc.
// 5eTools Types:
// M: Melee Weapon
// R: Ranged Weapon
// LA: Light Armor
// MA: Medium Armor
// HA: Heavy Armor
// S: Shield
// P: Potion
// SC: Scroll
// RG: Ring
// WD: Wand
// ST: Staff
// RD: Rod
// G: Adventuring Gear

const TIER_RARITIES = {
    1: ['none', 'common'], // Waves 1-3
    2: ['none', 'common', 'uncommon'], // Waves 4-6
    3: ['common', 'uncommon', 'rare'], // Waves 7-9
    4: ['uncommon', 'rare', 'very rare'] // Waves 10+
};

/**
 * Generate a curated shop inventory based on the current wave.
 * @param {number} wave - Current wave number
 * @returns {Promise<Array>} - Array of item objects
 */
export const generateShopInventory = async (wave) => {
    const tier = getTier(wave);
    const validRarities = TIER_RARITIES[tier] || TIER_RARITIES[1];

    console.log(`[LootGenerator] Generating Shop for Wave ${wave} (Tier ${tier}). Rarities: ${validRarities.join(', ')}`);

    // Load all items (Cached internally by loader)
    const allItems = await loadAllItems();

    // 1. Weapons (Melee & Ranged)
    const weapons = allItems.filter(i => (i.type === 'M' || i.type === 'R') && isValidRarity(i, validRarities));

    // 2. Armor (Light, Medium, Heavy, Shield)
    const armors = allItems.filter(i => ['LA', 'MA', 'HA', 'S'].includes(i.type) && isValidRarity(i, validRarities));

    // 3. Consumables (Potions)
    const potions = allItems.filter(i => i.type === 'P' && isValidRarity(i, validRarities));

    // 4. Magic/Wondrous (Rings, Wands, etc. - mostly relevant for higher tiers)
    const magicItems = allItems.filter(i => ['RG', 'WD', 'ST', 'RD'].includes(i.type) && isValidRarity(i, validRarities));

    // Selection Logic
    const inventory = [];

    // Always ensure basics in early waves
    if (wave === 1) {
        inventory.push(...getBasicStarterGear(allItems));
    }

    // Add Random Selections
    inventory.push(...pickRandom(weapons, SHOP_CONFIG.ITEM_COUNTS.WEAPON));
    inventory.push(...pickRandom(armors, SHOP_CONFIG.ITEM_COUNTS.ARMOR));
    inventory.push(...pickRandom(potions, SHOP_CONFIG.ITEM_COUNTS.CONSUMABLE));

    if (tier >= 2) {
        inventory.push(...pickRandom(magicItems, SHOP_CONFIG.ITEM_COUNTS.MAGIC));
    }

    // Deduplicate by ID/Name
    const uniqueInventory = Array.from(new Map(inventory.map(item => [item.name, item])).values());

    // Normalize prices (some items might be missing cost or have it in complex format)
    return uniqueInventory.map(item => ({
        ...item,
        cost: parseCost(item.value) || calculateFallbackCost(item)
    }));
};

// --- Helpers ---

const getTier = (wave) => {
    if (wave <= 3) return 1;
    if (wave <= 6) return 2;
    if (wave <= 9) return 3;
    return 4;
};

const isValidRarity = (item, validRarities) => {
    // 5etools rarity field might be string or object
    // Default rarity is usually 'none' or 'unknown' if missing
    let rarity = item.rarity;
    if (!rarity) rarity = 'none';
    if (typeof rarity === 'object') rarity = rarity.rarity || 'none';

    return validRarities.includes(rarity.toLowerCase());
};

const pickRandom = (pool, count) => {
    if (!pool || pool.length === 0) return [];
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
};

const getBasicStarterGear = (allItems) => {
    // Ensure shop has basic Healing Potion, Shortsword, Dagger, Leather Armor
    const basics = ['Potion of Healing', 'Shortsword', 'Dagger', 'Leather Armor', 'Shield'];
    return allItems.filter(i => basics.includes(i.name));
};

const parseCost = (value) => {
    if (!value) return 0;
    // 5etools value format might be 500 (cp) or "5 gp" string?
    // Usually purely integer in lowest denomination (cp) in JSON or specific object.
    // If it's just a number in JSON data from 5etools, it's usually CP.
    // Let's assume CP and convert to GP.
    if (typeof value === 'number') return Math.ceil(value / 100);
    return 0;
};

const calculateFallbackCost = (item) => {
    // Rough estimate based on rarity if cost is missing
    const rarity = typeof item.rarity === 'string' ? item.rarity.toLowerCase() : 'none';
    switch (rarity) {
        case 'common': return 50;
        case 'uncommon': return 250;
        case 'rare': return 2500;
        case 'very rare': return 25000;
        default: return 10;
    }
};
