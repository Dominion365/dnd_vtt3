/**
 * itemUtils.js
 * Shared utilities for item handling, slot mapping, and validation
 */

/**
 * Get the standardized item type for an item object
 * @param {Object} item - Item data
 * @returns {string} One of: 'weapon', 'armor', 'shield', 'ring', 'wondrous', 'gear', 'potion', 'scroll', 'ammo'
 */
export const getItemType = (item) => {
    if (!item) return null;

    const itemType = (item.type || '').toLowerCase();
    const itemName = (item.name || '').toLowerCase();
    const itemDesc = (item.description || '').toLowerCase();
    const weaponCategory = (item.weaponCategory || '').toLowerCase();

    // 5eTools format constants. Subtype tests must be EXACT — 'MA' (medium
    // armor) contains 'M' and 'RG' (ring) contains 'R', so substring matches
    // would mis-categorize armors and rings as melee/ranged weapons.
    const subtype = (item.subtype || '').toUpperCase();
    const is5etoolsMelee = itemType.startsWith('m|') || itemType === 'm' || subtype === 'M';
    const is5etoolsRanged = itemType.startsWith('r|') || itemType === 'r' || subtype === 'R';
    const is5etoolsShield = itemType.startsWith('s|') || itemType === 's' || subtype === 'S';
    const is5etoolsArmor = itemType.startsWith('la|') || itemType === 'la' || itemType.startsWith('ma|') || itemType === 'ma' || itemType.startsWith('ha|') || itemType === 'ha' || ['LA', 'MA', 'HA'].includes(subtype);

    // 1. High-priority explicit markers/consumables
    if (itemType === 'p' || itemType.startsWith('p|') || itemType === 'potion' || itemName.includes('potion') || subtype === 'P') return 'potion';
    if (itemType === 'scroll' || itemName.includes('scroll of') || subtype === 'SC') return 'scroll';
    if (itemType === 'a' || itemType.startsWith('a|') || item.ammunitionType || itemName.includes('arrow') || itemName.includes('bolt') || subtype === 'A') return 'ammo';

    // 2. Rings (Special category, needs to be before broad keywords)
    if (itemType.includes('ring') || itemName.includes('ring') || subtype === 'RG' || subtype.includes('RG')) return 'ring';

    // 3. Shields & Weapons (Magic ones often have 'wondrous' tag, so check these before wondrous)
    if (is5etoolsShield || itemName.includes('shield') || itemType.includes('shield')) return 'shield';

    // Explicit Weapon Checks
    if (item.weapon === true || itemType === 'weapon' || weaponCategory || is5etoolsMelee || is5etoolsRanged ||
        itemType.includes('sword') || itemType.includes('axe') || itemType.includes('bow') || itemType.includes('dagger')) {
        return 'weapon';
    }

    // Implicit Weapon Check (Description fallback) - Guarded against Armor types
    const looksLikeArmor = is5etoolsArmor || itemType.includes('armor') || itemType.includes('mail') || itemType.includes('plate') || item.ac;
    if (!looksLikeArmor && (itemDesc.includes('weapon') && itemDesc.includes('damage'))) {
        return 'weapon';
    }

    // 4. Wondrous Items / Clothing (Includes most accessories)
    if (item.wondrous === true || subtype === 'W' || itemType.includes('wondrous') || itemDesc.includes('wondrous') ||
        itemType.includes('clothing') || itemType.includes('robe') ||
        // Slot keywords
        itemName.includes('helm') || itemName.includes('headband') || itemName.includes('crown') || itemName.includes('circlet') ||
        itemName.includes('necklace') || itemName.includes('amulet') || itemName.includes('pendant') || itemName.includes('cloak') ||
        itemName.includes('glove') || itemName.includes('gauntlet') || itemName.includes('belt') || itemName.includes('boot')) {
        return 'wondrous';
    }

    // 5. Armor (Generic catch - only if not already identified as wondrous)
    if (is5etoolsArmor || itemType.includes('armor') || itemType.includes('mail') || itemType.includes('plate') || item.ac) return 'armor';

    // 6. Generic Items
    if (itemType.startsWith('$') || itemType === 'art object' || itemType === 'treasure' || itemType === 'gear') return 'item';

    return 'gear';
};

/**
 * Determine the best equipment slot for an item
 * @param {Object} item - Item data
 * @returns {string|null} Slot key (e.g., 'mainHand', 'headband', etc.) or null
 */
export const getEquipSlotForItem = (item) => {
    if (!item) return null;
    const type = getItemType(item);
    const itemName = (item.name || '').toLowerCase();

    if (type === 'weapon') return 'mainHand';
    if (type === 'shield') return 'shield';
    if (type === 'armor') return 'armor';
    if (type === 'ring') return 'ring1'; // Reducer handles fallback to ring2 if occupied

    if (type === 'wondrous') {
        if (itemName.includes('helm') || itemName.includes('headband') || itemName.includes('crown') || itemName.includes('circlet')) return 'headband';
        if (itemName.includes('necklace') || itemName.includes('amulet') || itemName.includes('pendant')) return 'necklace';
        if (itemName.includes('cloak') || itemName.includes('cape') || itemName.includes('mantle') || itemName.includes('robe')) return 'cloak';
        if (itemName.includes('glove') || itemName.includes('gauntlet') || itemName.includes('bracers')) return 'gloves';
        if (itemName.includes('belt') || itemName.includes('girdle') || itemName.includes('sash')) return 'belt';
        if (itemName.includes('boot') || itemName.includes('shoe') || itemName.includes('slippers')) return 'boots';
        return 'headband'; // Default fallback for wondrous
    }

    return null;
};

/**
 * Validate if an item can be equipped in a specific slot
 * @param {Object} item - Item data
 * @param {string} slotKey - Target slot key
 * @returns {boolean} True if compatible
 */
export const isItemCompatibleWithSlot = (item, slotKey) => {
    if (!item || !slotKey) return false;

    const type = getItemType(item);
    const itemName = (item.name || '').toLowerCase();
    const itemDesc = (item.description || '').toLowerCase();

    switch (slotKey) {
        case 'mainHand':
            return type === 'weapon';
        case 'offHand':
            return type === 'weapon' || type === 'shield';
        case 'shield':
            return type === 'shield' || (type === 'wondrous' && itemName.includes('shield'));
        case 'armor':
            return type === 'armor' || (type === 'wondrous' && (itemName.includes('armor') || itemName.includes('mail') || itemName.includes('plate') || item.ac));
        case 'headband':
            const isHead = itemName.includes('helm') || itemName.includes('headband') || itemName.includes('crown') || itemName.includes('circlet') || itemName.includes('hat') || itemName.includes('mask') || itemName.includes('goggles') || itemName.includes('visor');
            return (type === 'wondrous' || type === 'armor' || type === 'gear') && isHead;
        case 'necklace':
            const isNeck = itemName.includes('necklace') || itemName.includes('amulet') || itemName.includes('pendant') || itemName.includes('talisman') || itemName.includes('periapt') || itemName.includes('scarab');
            return (type === 'wondrous' || type === 'gear') && isNeck;
        case 'cloak':
            const isBack = itemName.includes('cloak') || itemName.includes('cape') || itemName.includes('mantle') || itemName.includes('robe');
            return (type === 'wondrous' || type === 'gear') && isBack;
        case 'gloves':
            const isHands = itemName.includes('glove') || itemName.includes('gauntlet') || itemName.includes('bracers') || itemName.includes('mittens');
            return (type === 'wondrous' || type === 'gear') && isHands;
        case 'ring1':
        case 'ring2':
            return type === 'ring';
        case 'belt':
            const isWaist = itemName.includes('belt') || itemName.includes('girdle') || itemName.includes('sash');
            return (type === 'wondrous' || type === 'gear') && isWaist;
        case 'boots':
            const isFeet = itemName.includes('boot') || itemName.includes('shoe') || itemName.includes('slippers') || itemName.includes('sandals') || itemName.includes('greaves');
            return (type === 'wondrous' || type === 'gear') && isFeet;
        default:
            return false;
    }
};

/**
 * Get the rarity CSS class for an item
 * @param {string} rarity - Rarity string
 * @returns {string} CSS class name
 */
export const getRarityClass = (rarity) => {
    if (!rarity) return 'common';
    const r = rarity.toLowerCase();
    if (r.includes('artifact')) return 'artifact';
    if (r.includes('legendary')) return 'legendary';
    if (r.includes('very rare')) return 'very-rare';
    if (r.includes('rare')) return 'rare';
    if (r.includes('uncommon')) return 'uncommon';
    return 'common';
};
/**
 * Robustly extract an item object from various drag data formats
 * @param {string|Object} dragData - The data to extract from
 * @returns {Object|null} The item object
 */
export const extractItemFromDragData = (dragData) => {
    if (!dragData) return null;

    try {
        const parsed = typeof dragData === 'string' ? JSON.parse(dragData) : dragData;

        // Structure 1: { item: {...} } - used by our new HUD components
        if (parsed.item) return parsed.item;

        // Structure 2: { data: {...} } - used by DraggableItem.jsx and compendium
        if (parsed.data) return parsed.data;

        // Structure 3: Direct item object - used by character sheet WeaponsList/ArmorDisplay
        if (parsed.id || parsed.name) return parsed;

        return null;
    } catch (e) {
        console.error('Failed to extract item from drag data:', e);
        return null;
    }
};
