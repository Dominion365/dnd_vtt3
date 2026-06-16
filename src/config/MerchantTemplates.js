/**
 * MerchantTemplates.js
 * 
 * 12 merchant archetypes for the default-mode barter system.
 * Each template defines base stock, a random pool, default currency, and pricing config.
 * Currency uses pp/gp/sp/cp only (no electrum).
 */

// ============================================================================
// HELPER: generate a unique instance ID
// ============================================================================
let _instanceCounter = 0;
export function generateInstanceId() {
    return `merch-item-${Date.now()}-${++_instanceCounter}-${Math.random().toString(36).slice(2, 6)}`;
}

// ============================================================================
// MERCHANT TEMPLATES
// ============================================================================

export const MERCHANT_TEMPLATES = {
    // ──────────────────────────────────────────────────────────────────────────
    // 1. WEAPONSMITH
    // ──────────────────────────────────────────────────────────────────────────
    weaponsmith: {
        id: 'weaponsmith',
        name: 'Weaponsmith',
        icon: '⚔️',
        description: 'Forger of blades, bows, and implements of war.',
        defaultCurrency: { pp: 0, gp: 500, sp: 200, cp: 100 },
        defaultMarkup: 1.0,
        sellRatio: 0.5,
        defaultRandomSlots: 4,
        baseInventory: [
            { name: 'Longsword', type: 'weapon', subtype: 'martial melee', price: 15, weight: 3, damage: '1d8', damageType: 'slashing', rarity: 'common' },
            { name: 'Shortsword', type: 'weapon', subtype: 'martial melee', price: 10, weight: 2, damage: '1d6', damageType: 'piercing', rarity: 'common' },
            { name: 'Handaxe', type: 'weapon', subtype: 'simple melee', price: 5, weight: 2, damage: '1d6', damageType: 'slashing', rarity: 'common' },
            { name: 'Dagger', type: 'weapon', subtype: 'simple melee', price: 2, weight: 1, damage: '1d4', damageType: 'piercing', rarity: 'common' },
            { name: 'Shortbow', type: 'weapon', subtype: 'simple ranged', price: 25, weight: 2, damage: '1d6', damageType: 'piercing', rarity: 'common' },
            { name: 'Longbow', type: 'weapon', subtype: 'martial ranged', price: 50, weight: 2, damage: '1d8', damageType: 'piercing', rarity: 'common' },
            { name: 'Arrows (20)', type: 'ammo', subtype: 'ammunition', price: 1, weight: 1, rarity: 'common' },
            { name: 'Crossbow Bolts (20)', type: 'ammo', subtype: 'ammunition', price: 1, weight: 1.5, rarity: 'common' },
        ],
        randomPool: [
            { name: 'Greatsword', type: 'weapon', subtype: 'martial melee', price: 50, weight: 6, damage: '2d6', damageType: 'slashing', rarity: 'common' },
            { name: 'Rapier', type: 'weapon', subtype: 'martial melee', price: 25, weight: 2, damage: '1d8', damageType: 'piercing', rarity: 'common' },
            { name: 'Warhammer', type: 'weapon', subtype: 'martial melee', price: 15, weight: 2, damage: '1d8', damageType: 'bludgeoning', rarity: 'common' },
            { name: 'Battleaxe', type: 'weapon', subtype: 'martial melee', price: 10, weight: 4, damage: '1d8', damageType: 'slashing', rarity: 'common' },
            { name: 'Glaive', type: 'weapon', subtype: 'martial melee', price: 20, weight: 6, damage: '1d10', damageType: 'slashing', rarity: 'common' },
            { name: 'Flail', type: 'weapon', subtype: 'martial melee', price: 10, weight: 2, damage: '1d8', damageType: 'bludgeoning', rarity: 'common' },
            { name: 'Morningstar', type: 'weapon', subtype: 'martial melee', price: 15, weight: 4, damage: '1d8', damageType: 'piercing', rarity: 'common' },
            { name: 'Scimitar', type: 'weapon', subtype: 'martial melee', price: 25, weight: 3, damage: '1d6', damageType: 'slashing', rarity: 'common' },
            { name: 'Heavy Crossbow', type: 'weapon', subtype: 'martial ranged', price: 50, weight: 18, damage: '1d10', damageType: 'piercing', rarity: 'common' },
            { name: 'Hand Crossbow', type: 'weapon', subtype: 'martial ranged', price: 75, weight: 3, damage: '1d6', damageType: 'piercing', rarity: 'common' },
            { name: 'Javelin', type: 'weapon', subtype: 'simple melee', price: 5, weight: 2, damage: '1d6', damageType: 'piercing', rarity: 'common' },
            { name: 'Trident', type: 'weapon', subtype: 'martial melee', price: 5, weight: 4, damage: '1d6', damageType: 'piercing', rarity: 'common' },
            { name: 'Whip', type: 'weapon', subtype: 'martial melee', price: 2, weight: 3, damage: '1d4', damageType: 'slashing', rarity: 'common' },
            { name: 'Pike', type: 'weapon', subtype: 'martial melee', price: 5, weight: 18, damage: '1d10', damageType: 'piercing', rarity: 'common' },
            // Uncommon magic weapons (rare finds)
            { name: 'Silvered Longsword', type: 'weapon', subtype: 'martial melee', price: 115, weight: 3, damage: '1d8', damageType: 'slashing', rarity: 'uncommon', description: 'Silver-coated blade effective against lycanthropes.' },
            { name: '+1 Dagger', type: 'weapon', subtype: 'simple melee', price: 500, weight: 1, damage: '1d4', damageType: 'piercing', rarity: 'uncommon', magical: true, bonuses: [{ type: 'attack', value: 1 }, { type: 'damage', value: 1 }] },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 2. ARMORER
    // ──────────────────────────────────────────────────────────────────────────
    armorer: {
        id: 'armorer',
        name: 'Armorer',
        icon: '🛡️',
        description: 'Crafts shields, mail, and plate for those who stand in harm\'s way.',
        defaultCurrency: { pp: 0, gp: 800, sp: 300, cp: 50 },
        defaultMarkup: 1.0,
        sellRatio: 0.5,
        defaultRandomSlots: 3,
        baseInventory: [
            { name: 'Padded Armor', type: 'armor', subtype: 'light', price: 5, weight: 8, ac: 11, armorType: 'light', rarity: 'common' },
            { name: 'Leather Armor', type: 'armor', subtype: 'light', price: 10, weight: 10, ac: 11, armorType: 'light', rarity: 'common' },
            { name: 'Chain Shirt', type: 'armor', subtype: 'medium', price: 50, weight: 20, ac: 13, armorType: 'medium', maxDexBonus: 2, rarity: 'common' },
            { name: 'Scale Mail', type: 'armor', subtype: 'medium', price: 50, weight: 45, ac: 14, armorType: 'medium', maxDexBonus: 2, stealthDisadvantage: true, rarity: 'common' },
            { name: 'Shield', type: 'armor', subtype: 'shield', price: 10, weight: 6, ac: 2, armorType: 'shield', rarity: 'common' },
        ],
        randomPool: [
            { name: 'Studded Leather', type: 'armor', subtype: 'light', price: 45, weight: 13, ac: 12, armorType: 'light', rarity: 'common' },
            { name: 'Hide Armor', type: 'armor', subtype: 'medium', price: 10, weight: 12, ac: 12, armorType: 'medium', maxDexBonus: 2, rarity: 'common' },
            { name: 'Breastplate', type: 'armor', subtype: 'medium', price: 400, weight: 20, ac: 14, armorType: 'medium', maxDexBonus: 2, rarity: 'common' },
            { name: 'Half Plate', type: 'armor', subtype: 'medium', price: 750, weight: 40, ac: 15, armorType: 'medium', maxDexBonus: 2, stealthDisadvantage: true, rarity: 'common' },
            { name: 'Ring Mail', type: 'armor', subtype: 'heavy', price: 30, weight: 40, ac: 14, armorType: 'heavy', stealthDisadvantage: true, rarity: 'common' },
            { name: 'Chain Mail', type: 'armor', subtype: 'heavy', price: 75, weight: 55, ac: 16, armorType: 'heavy', stealthDisadvantage: true, strengthRequirement: 13, rarity: 'common' },
            { name: 'Splint', type: 'armor', subtype: 'heavy', price: 200, weight: 60, ac: 17, armorType: 'heavy', stealthDisadvantage: true, strengthRequirement: 15, rarity: 'common' },
            { name: 'Plate', type: 'armor', subtype: 'heavy', price: 1500, weight: 65, ac: 18, armorType: 'heavy', stealthDisadvantage: true, strengthRequirement: 15, rarity: 'common' },
            { name: '+1 Shield', type: 'armor', subtype: 'shield', price: 1500, weight: 6, ac: 3, armorType: 'shield', rarity: 'uncommon', magical: true },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 3. ALCHEMIST
    // ──────────────────────────────────────────────────────────────────────────
    alchemist: {
        id: 'alchemist',
        name: 'Alchemist',
        icon: '⚗️',
        description: 'Brewer of elixirs, acids, and volatile concoctions.',
        defaultCurrency: { pp: 0, gp: 300, sp: 150, cp: 200 },
        defaultMarkup: 1.0,
        sellRatio: 0.4,
        defaultRandomSlots: 5,
        baseInventory: [
            { name: 'Potion of Healing', type: 'consumable', price: 50, weight: 0.5, rarity: 'common', description: 'Heals 2d4+2 HP.' },
            { name: 'Antitoxin', type: 'consumable', price: 50, weight: 0, rarity: 'common', description: 'Advantage on saves vs poison for 1 hour.' },
            { name: 'Alchemist\'s Fire (flask)', type: 'consumable', price: 50, weight: 1, rarity: 'common', description: '1d4 fire damage, target catches fire.' },
            { name: 'Acid (vial)', type: 'consumable', price: 25, weight: 1, rarity: 'common', description: '2d6 acid damage as improvised weapon.' },
            { name: 'Oil (flask)', type: 'consumable', price: 1, weight: 1, rarity: 'common', description: 'Flammable, 5ft fire area.' },
        ],
        randomPool: [
            { name: 'Potion of Greater Healing', type: 'consumable', price: 150, weight: 0.5, rarity: 'uncommon', description: 'Heals 4d4+4 HP.' },
            { name: 'Potion of Fire Resistance', type: 'consumable', price: 300, weight: 0.5, rarity: 'uncommon', description: 'Resistance to fire damage for 1 hour.' },
            { name: 'Potion of Water Breathing', type: 'consumable', price: 180, weight: 0.5, rarity: 'uncommon', description: 'Breathe underwater for 1 hour.' },
            { name: 'Potion of Growth', type: 'consumable', price: 200, weight: 0.5, rarity: 'uncommon', description: 'Enlarge for 1d4 hours.' },
            { name: 'Basic Poison (vial)', type: 'consumable', price: 100, weight: 0.1, rarity: 'uncommon', description: 'DC 10 CON, 1d4 poison damage for 1 min.' },
            { name: 'Potion of Climbing', type: 'consumable', price: 75, weight: 0.5, rarity: 'common', description: 'Climbing speed equal to walking speed for 1 hour.' },
            { name: 'Potion of Speed', type: 'consumable', price: 400, weight: 0.5, rarity: 'rare', description: 'Haste effect for 1 minute (no concentration).' },
            { name: 'Potion of Invisibility', type: 'consumable', price: 500, weight: 0.5, rarity: 'rare', description: 'Invisible for 1 hour or until attacking/casting.' },
            { name: 'Smokestick', type: 'consumable', price: 20, weight: 0.5, rarity: 'common', description: 'Creates 10ft cube of smoke for 1 round.' },
            { name: 'Thunderstone', type: 'consumable', price: 30, weight: 1, rarity: 'common', description: 'DC 13 CON or deafened for 1 round.' },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 4. HEALER
    // ──────────────────────────────────────────────────────────────────────────
    healer: {
        id: 'healer',
        name: 'Healer',
        icon: '🩹',
        description: 'Apothecary and herbalist, mender of body and spirit.',
        defaultCurrency: { pp: 0, gp: 200, sp: 100, cp: 50 },
        defaultMarkup: 1.0,
        sellRatio: 0.4,
        defaultRandomSlots: 3,
        baseInventory: [
            { name: 'Potion of Healing', type: 'consumable', price: 50, weight: 0.5, rarity: 'common', description: 'Heals 2d4+2 HP.' },
            { name: 'Healer\'s Kit', type: 'gear', price: 5, weight: 3, rarity: 'common', description: '10 uses. Stabilize a creature at 0 HP.' },
            { name: 'Antitoxin', type: 'consumable', price: 50, weight: 0, rarity: 'common', description: 'Advantage on saves vs poison for 1 hour.' },
            { name: 'Herbalism Kit', type: 'gear', price: 5, weight: 3, rarity: 'common', description: 'Proficiency lets you create healing potions.' },
            { name: 'Holy Water (flask)', type: 'consumable', price: 25, weight: 1, rarity: 'common', description: '2d6 radiant damage to fiends/undead.' },
        ],
        randomPool: [
            { name: 'Potion of Greater Healing', type: 'consumable', price: 150, weight: 0.5, rarity: 'uncommon', description: 'Heals 4d4+4 HP.' },
            { name: 'Potion of Superior Healing', type: 'consumable', price: 450, weight: 0.5, rarity: 'rare', description: 'Heals 8d4+8 HP.' },
            { name: 'Potion of Vitality', type: 'consumable', price: 400, weight: 0.5, rarity: 'rare', description: 'Removes exhaustion, cures disease/poison.' },
            { name: 'Keoghtom\'s Ointment', type: 'consumable', price: 120, weight: 0.5, rarity: 'uncommon', description: 'Heals 2d8+2 and cures disease/poison.' },
            { name: 'Restorative Salve', type: 'consumable', price: 100, weight: 0.5, rarity: 'uncommon', description: 'Removes one level of exhaustion.' },
            { name: 'Scroll of Lesser Restoration', type: 'consumable', price: 200, weight: 0, rarity: 'uncommon', description: 'Cures one condition (blinded, deafened, paralyzed, poisoned).' },
            { name: 'Bandages of Recovery', type: 'gear', price: 75, weight: 0.5, rarity: 'uncommon', description: 'Short rest heals extra 1d6 HP. 5 uses.' },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 5. TAILOR
    // ──────────────────────────────────────────────────────────────────────────
    tailor: {
        id: 'tailor',
        name: 'Tailor',
        icon: '🧵',
        description: 'Stitcher of cloaks, robes, and garments both magical and mundane.',
        defaultCurrency: { pp: 0, gp: 250, sp: 100, cp: 50 },
        defaultMarkup: 1.0,
        sellRatio: 0.5,
        defaultRandomSlots: 3,
        baseInventory: [
            { name: 'Traveler\'s Clothes', type: 'gear', price: 2, weight: 4, rarity: 'common' },
            { name: 'Common Clothes', type: 'gear', price: 5, weight: 3, rarity: 'common' },
            { name: 'Fine Clothes', type: 'gear', price: 15, weight: 6, rarity: 'common' },
            { name: 'Cloak', type: 'gear', price: 5, weight: 2, rarity: 'common' },
            { name: 'Robes', type: 'gear', price: 1, weight: 4, rarity: 'common' },
        ],
        randomPool: [
            { name: 'Cloak of Protection', type: 'wondrous', price: 3500, weight: 1, rarity: 'uncommon', magical: true, description: '+1 to AC and saving throws.', requiresAttunement: true },
            { name: 'Cloak of Elvenkind', type: 'wondrous', price: 5000, weight: 1, rarity: 'uncommon', magical: true, description: 'Advantage on Stealth checks.', requiresAttunement: true },
            { name: 'Robe of Useful Items', type: 'wondrous', price: 1500, weight: 1, rarity: 'uncommon', magical: true, description: 'Patches that produce useful items.' },
            { name: 'Boots of Elvenkind', type: 'wondrous', price: 2500, weight: 1, rarity: 'uncommon', magical: true, description: 'Footsteps make no sound.' },
            { name: 'Gloves of Thievery', type: 'wondrous', price: 2000, weight: 0, rarity: 'uncommon', magical: true, description: '+5 to Sleight of Hand and lock picking.' },
            { name: 'Hat of Disguise', type: 'wondrous', price: 3000, weight: 0, rarity: 'uncommon', magical: true, description: 'Cast Disguise Self at will.', requiresAttunement: true },
            { name: 'Bag of Holding', type: 'wondrous', price: 4000, weight: 15, rarity: 'uncommon', magical: true, description: 'Holds up to 500 lbs in extradimensional space.' },
            { name: 'Backpack', type: 'gear', price: 2, weight: 5, rarity: 'common' },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 6. BUTCHER / PROVISIONER
    // ──────────────────────────────────────────────────────────────────────────
    butcher: {
        id: 'butcher',
        name: 'Butcher & Provisioner',
        icon: '🥩',
        description: 'Purveyor of rations, preserved meats, and hunting supplies.',
        defaultCurrency: { pp: 0, gp: 80, sp: 200, cp: 300 },
        defaultMarkup: 1.0,
        sellRatio: 0.3,
        defaultRandomSlots: 3,
        baseInventory: [
            { name: 'Rations (1 day)', type: 'gear', price: 5, weight: 2, rarity: 'common', description: 'Dried food sufficient for one day.' },
            { name: 'Rations (10 days)', type: 'gear', price: 50, weight: 20, rarity: 'common', description: 'Bundled dried provisions.' },
            { name: 'Waterskin', type: 'gear', price: 2, weight: 5, rarity: 'common' },
            { name: 'Salt (1 lb)', type: 'gear', price: 5, weight: 1, rarity: 'common', description: 'For preserving meat.' },
            { name: 'Mess Kit', type: 'gear', price: 2, weight: 1, rarity: 'common' },
        ],
        randomPool: [
            { name: 'Goodberry Wine', type: 'consumable', price: 20, weight: 1, rarity: 'common', description: 'Heals 1 HP when consumed. Tastes delightful.' },
            { name: 'Smoked Boar Haunch', type: 'gear', price: 8, weight: 5, rarity: 'common', description: 'Lasts 2 weeks without spoiling.' },
            { name: 'Exotic Spice Pouch', type: 'gear', price: 15, weight: 0.5, rarity: 'common', description: 'Imported spices. Valuable trade goods.' },
            { name: 'Hunting Trap', type: 'gear', price: 5, weight: 25, rarity: 'common' },
            { name: 'Dried Monster Jerky', type: 'consumable', price: 10, weight: 1, rarity: 'common', description: 'Chewy and unsettling. Provides 2 days sustenance.' },
            { name: 'Elven Trail Bread', type: 'consumable', price: 30, weight: 0.5, rarity: 'uncommon', description: 'One piece sustains a creature for an entire day.' },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 7. GENERAL STORE
    // ──────────────────────────────────────────────────────────────────────────
    generalStore: {
        id: 'generalStore',
        name: 'General Store',
        icon: '🏪',
        description: 'A little bit of everything an adventurer might need.',
        defaultCurrency: { pp: 0, gp: 200, sp: 300, cp: 500 },
        defaultMarkup: 1.0,
        sellRatio: 0.5,
        defaultRandomSlots: 5,
        baseInventory: [
            { name: 'Rope, Hempen (50 ft)', type: 'gear', price: 1, weight: 10, rarity: 'common' },
            { name: 'Torch (10)', type: 'gear', price: 1, weight: 10, rarity: 'common' },
            { name: 'Tinderbox', type: 'gear', price: 5, weight: 1, rarity: 'common' },
            { name: 'Bedroll', type: 'gear', price: 1, weight: 7, rarity: 'common' },
            { name: 'Backpack', type: 'gear', price: 2, weight: 5, rarity: 'common' },
            { name: 'Rations (1 day)', type: 'gear', price: 5, weight: 2, rarity: 'common' },
            { name: 'Waterskin', type: 'gear', price: 2, weight: 5, rarity: 'common' },
            { name: 'Piton (10)', type: 'gear', price: 5, weight: 2.5, rarity: 'common' },
        ],
        randomPool: [
            { name: 'Grappling Hook', type: 'gear', price: 2, weight: 4, rarity: 'common' },
            { name: 'Crowbar', type: 'gear', price: 2, weight: 5, rarity: 'common' },
            { name: 'Chain (10 ft)', type: 'gear', price: 5, weight: 10, rarity: 'common' },
            { name: 'Rope, Silk (50 ft)', type: 'gear', price: 10, weight: 5, rarity: 'common' },
            { name: 'Lantern, Hooded', type: 'gear', price: 5, weight: 2, rarity: 'common' },
            { name: 'Caltrops (bag of 20)', type: 'gear', price: 1, weight: 2, rarity: 'common' },
            { name: 'Ball Bearings (bag)', type: 'gear', price: 1, weight: 2, rarity: 'common' },
            { name: 'Tent, Two-Person', type: 'gear', price: 2, weight: 20, rarity: 'common' },
            { name: 'Mirror, Steel', type: 'gear', price: 5, weight: 0.5, rarity: 'common' },
            { name: 'Spyglass', type: 'gear', price: 1000, weight: 1, rarity: 'uncommon' },
            { name: 'Climber\'s Kit', type: 'gear', price: 25, weight: 12, rarity: 'common' },
            { name: 'Manacles', type: 'gear', price: 2, weight: 6, rarity: 'common' },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 8. JEWELER
    // ──────────────────────────────────────────────────────────────────────────
    jeweler: {
        id: 'jeweler',
        name: 'Jeweler',
        icon: '💎',
        description: 'Dealer in gemstones, fine adornments, and arcane foci.',
        defaultCurrency: { pp: 5, gp: 1000, sp: 100, cp: 0 },
        defaultMarkup: 1.2,
        sellRatio: 0.6,
        defaultRandomSlots: 3,
        baseInventory: [
            { name: 'Arcane Focus (Crystal)', type: 'gear', price: 10, weight: 1, rarity: 'common' },
            { name: 'Arcane Focus (Orb)', type: 'gear', price: 20, weight: 3, rarity: 'common' },
            { name: 'Arcane Focus (Rod)', type: 'gear', price: 10, weight: 2, rarity: 'common' },
            { name: 'Component Pouch', type: 'gear', price: 25, weight: 2, rarity: 'common' },
            { name: 'Signet Ring', type: 'gear', price: 5, weight: 0, rarity: 'common' },
        ],
        randomPool: [
            { name: 'Azurite Gem (10 gp)', type: 'gem', price: 10, weight: 0, rarity: 'common' },
            { name: 'Moonstone (50 gp)', type: 'gem', price: 50, weight: 0, rarity: 'common' },
            { name: 'Garnet (100 gp)', type: 'gem', price: 100, weight: 0, rarity: 'uncommon' },
            { name: 'Pearl (100 gp)', type: 'gem', price: 100, weight: 0, rarity: 'uncommon' },
            { name: 'Topaz (500 gp)', type: 'gem', price: 500, weight: 0, rarity: 'rare' },
            { name: 'Diamond (1000 gp)', type: 'gem', price: 1000, weight: 0, rarity: 'rare', description: 'Material component for Revivify and other spells.' },
            { name: 'Ring of Protection', type: 'wondrous', price: 3500, weight: 0, rarity: 'rare', magical: true, description: '+1 to AC and saving throws.', requiresAttunement: true },
            { name: 'Amulet of Health', type: 'wondrous', price: 8000, weight: 1, rarity: 'rare', magical: true, description: 'Constitution becomes 19.', requiresAttunement: true },
            { name: 'Pearl of Power', type: 'wondrous', price: 6000, weight: 0, rarity: 'uncommon', magical: true, description: 'Recover one 3rd-level spell slot.', requiresAttunement: true },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 9. SCROLL MERCHANT
    // ──────────────────────────────────────────────────────────────────────────
    scrollMerchant: {
        id: 'scrollMerchant',
        name: 'Scroll Merchant',
        icon: '📜',
        description: 'Dealer in arcane writings, spell scrolls, and rare inks.',
        defaultCurrency: { pp: 2, gp: 400, sp: 50, cp: 0 },
        defaultMarkup: 1.0,
        sellRatio: 0.4,
        defaultRandomSlots: 5,
        baseInventory: [
            { name: 'Parchment (Sheet)', type: 'gear', price: 1, weight: 0, rarity: 'common' },
            { name: 'Ink (1 oz bottle)', type: 'gear', price: 10, weight: 0, rarity: 'common' },
            { name: 'Ink Pen', type: 'gear', price: 2, weight: 0, rarity: 'common' },
            { name: 'Scroll Case', type: 'gear', price: 1, weight: 1, rarity: 'common' },
            { name: 'Spellbook (Blank)', type: 'gear', price: 50, weight: 3, rarity: 'common' },
        ],
        randomPool: [
            { name: 'Scroll of Magic Missile', type: 'scroll', price: 50, weight: 0, rarity: 'common', description: 'Casts Magic Missile (1st level).' },
            { name: 'Scroll of Shield', type: 'scroll', price: 50, weight: 0, rarity: 'common', description: 'Casts Shield (1st level).' },
            { name: 'Scroll of Healing Word', type: 'scroll', price: 50, weight: 0, rarity: 'common', description: 'Casts Healing Word (1st level).' },
            { name: 'Scroll of Detect Magic', type: 'scroll', price: 25, weight: 0, rarity: 'common', description: 'Casts Detect Magic (1st level).' },
            { name: 'Scroll of Misty Step', type: 'scroll', price: 150, weight: 0, rarity: 'uncommon', description: 'Casts Misty Step (2nd level).' },
            { name: 'Scroll of Hold Person', type: 'scroll', price: 150, weight: 0, rarity: 'uncommon', description: 'Casts Hold Person (2nd level).' },
            { name: 'Scroll of Fireball', type: 'scroll', price: 300, weight: 0, rarity: 'uncommon', description: 'Casts Fireball (3rd level).' },
            { name: 'Scroll of Counterspell', type: 'scroll', price: 300, weight: 0, rarity: 'uncommon', description: 'Casts Counterspell (3rd level).' },
            { name: 'Scroll of Revivify', type: 'scroll', price: 500, weight: 0, rarity: 'rare', description: 'Casts Revivify (3rd level). Diamonds not included.' },
            { name: 'Scroll of Greater Invisibility', type: 'scroll', price: 600, weight: 0, rarity: 'rare', description: 'Casts Greater Invisibility (4th level).' },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 10. BLACKSMITH / FARRIER
    // ──────────────────────────────────────────────────────────────────────────
    blacksmith: {
        id: 'blacksmith',
        name: 'Blacksmith & Farrier',
        icon: '🔨',
        description: 'Worker of iron and steel — horseshoes, tools, and metal goods.',
        defaultCurrency: { pp: 0, gp: 150, sp: 300, cp: 200 },
        defaultMarkup: 0.9,
        sellRatio: 0.4,
        defaultRandomSlots: 3,
        baseInventory: [
            { name: 'Smith\'s Tools', type: 'gear', price: 20, weight: 8, rarity: 'common' },
            { name: 'Iron Pot', type: 'gear', price: 2, weight: 10, rarity: 'common' },
            { name: 'Chain (10 ft)', type: 'gear', price: 5, weight: 10, rarity: 'common' },
            { name: 'Hammer', type: 'gear', price: 1, weight: 3, rarity: 'common' },
            { name: 'Iron Spikes (10)', type: 'gear', price: 1, weight: 5, rarity: 'common' },
        ],
        randomPool: [
            { name: 'Manacles', type: 'gear', price: 2, weight: 6, rarity: 'common' },
            { name: 'Lock', type: 'gear', price: 10, weight: 1, rarity: 'common' },
            { name: 'Horseshoes (set)', type: 'gear', price: 1, weight: 4, rarity: 'common' },
            { name: 'Portable Ram', type: 'gear', price: 4, weight: 35, rarity: 'common', description: '+4 to Strength checks to break open doors.' },
            { name: 'Bell', type: 'gear', price: 1, weight: 0, rarity: 'common' },
            { name: 'Bucket', type: 'gear', price: 5, weight: 2, rarity: 'common' },
            { name: 'Shovel', type: 'gear', price: 2, weight: 5, rarity: 'common' },
            { name: 'Horseshoes of Speed', type: 'wondrous', price: 5000, weight: 4, rarity: 'rare', magical: true, description: 'Horse\'s speed increases by 30 feet.' },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 11. EXOTIC GOODS
    // ──────────────────────────────────────────────────────────────────────────
    exoticGoods: {
        id: 'exoticGoods',
        name: 'Exotic Goods Dealer',
        icon: '🏺',
        description: 'Purveyor of rare imports, curiosities, and wondrous items.',
        defaultCurrency: { pp: 10, gp: 2000, sp: 100, cp: 0 },
        defaultMarkup: 1.5,
        sellRatio: 0.6,
        defaultRandomSlots: 4,
        baseInventory: [
            { name: 'Incense (block)', type: 'gear', price: 5, weight: 0, rarity: 'common' },
            { name: 'Perfume (vial)', type: 'gear', price: 5, weight: 0, rarity: 'common' },
            { name: 'Silk Rope (50 ft)', type: 'gear', price: 10, weight: 5, rarity: 'common' },
            { name: 'Dragonchess Set', type: 'gear', price: 1, weight: 0.5, rarity: 'common' },
        ],
        randomPool: [
            { name: 'Immovable Rod', type: 'wondrous', price: 5000, weight: 2, rarity: 'uncommon', magical: true, description: 'Remains fixed in place when activated.' },
            { name: 'Decanter of Endless Water', type: 'wondrous', price: 4000, weight: 2, rarity: 'uncommon', magical: true, description: 'Produces up to 30 gallons of water.' },
            { name: 'Sending Stones (pair)', type: 'wondrous', price: 2000, weight: 0, rarity: 'uncommon', magical: true, description: 'Send 25-word messages once per day.' },
            { name: 'Driftglobe', type: 'wondrous', price: 750, weight: 1, rarity: 'uncommon', magical: true, description: 'Casts Light or Daylight.' },
            { name: 'Eversmoking Bottle', type: 'wondrous', price: 1000, weight: 1, rarity: 'uncommon', magical: true, description: 'Creates a 60ft radius of heavily obscuring smoke.' },
            { name: 'Portable Hole', type: 'wondrous', price: 8000, weight: 0, rarity: 'rare', magical: true, description: '6ft diameter extradimensional hole.' },
            { name: 'Animated Shield', type: 'armor', price: 6000, weight: 6, rarity: 'rare', magical: true, description: 'Shield that floats and protects you. +2 AC, no hand needed.', requiresAttunement: true },
            { name: 'Figurine of Wondrous Power (Silver Raven)', type: 'wondrous', price: 1500, weight: 0, rarity: 'uncommon', magical: true, description: 'Transforms into a raven for 12 hours.' },
        ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 12. TAVERN / INNKEEPER
    // ──────────────────────────────────────────────────────────────────────────
    tavern: {
        id: 'tavern',
        name: 'Tavern & Innkeeper',
        icon: '🍺',
        description: 'Rest your bones, fill your belly, and loosen your tongue for a coin.',
        defaultCurrency: { pp: 0, gp: 50, sp: 200, cp: 500 },
        defaultMarkup: 1.0,
        sellRatio: 0.3,
        defaultRandomSlots: 3,
        baseInventory: [
            { name: 'Ale (mug)', type: 'consumable', price: 4, weight: 1, rarity: 'common', description: 'A pint of local brew.' },
            { name: 'Wine (pitcher)', type: 'consumable', price: 2, weight: 4, rarity: 'common' },
            { name: 'Common Meal', type: 'consumable', price: 3, weight: 0, rarity: 'common', description: 'Bread, cheese, and stew.' },
            { name: 'Fine Meal', type: 'consumable', price: 8, weight: 0, rarity: 'common', description: 'Roasted meats, fresh bread, and fine cheese.' },
            { name: 'Room (1 night, common)', type: 'gear', price: 5, weight: 0, rarity: 'common' },
            { name: 'Room (1 night, fine)', type: 'gear', price: 20, weight: 0, rarity: 'common' },
        ],
        randomPool: [
            { name: 'Dwarvish Stout', type: 'consumable', price: 10, weight: 1, rarity: 'common', description: 'Very strong. DC 10 CON or disadvantage on next check.' },
            { name: 'Elven Wine (bottle)', type: 'consumable', price: 50, weight: 2, rarity: 'uncommon', description: 'Exquisite vintage. +1 to Charisma checks for 1 hour.' },
            { name: 'Rumor', type: 'info', price: 5, weight: 0, rarity: 'common', description: 'The barkeep whispers a piece of local gossip or a quest hook.' },
            { name: 'Map Fragment', type: 'info', price: 25, weight: 0, rarity: 'uncommon', description: 'A torn piece of a map hinting at hidden treasure or dungeon.' },
            { name: 'Playing Card Set', type: 'gear', price: 5, weight: 0, rarity: 'common' },
            { name: 'Dice Set', type: 'gear', price: 1, weight: 0, rarity: 'common' },
            { name: 'Potion of Healing', type: 'consumable', price: 55, weight: 0.5, rarity: 'common', description: 'Heals 2d4+2 HP. Slightly marked up.' },
        ],
    },
};

// ============================================================================
// TEMPLATE LIST (for dropdowns / UI)
// ============================================================================

export const MERCHANT_TEMPLATE_LIST = Object.values(MERCHANT_TEMPLATES).map(t => ({
    id: t.id,
    name: t.name,
    icon: t.icon,
    description: t.description,
}));

// ============================================================================
// INVENTORY GENERATION
// ============================================================================

/**
 * Generate a merchant inventory from a template.
 * @param {string} templateId — key into MERCHANT_TEMPLATES
 * @param {Object} [options]
 * @param {number} [options.randomSlots] — override number of random items
 * @param {number} [options.seed] — optional seed for reproducible rolls
 * @returns {{ items: Array, currency: Object }}
 */
export function generateMerchantFromTemplate(templateId, options = {}) {
    const template = MERCHANT_TEMPLATES[templateId];
    if (!template) throw new Error(`Unknown merchant template: ${templateId}`);

    const randomSlots = options.randomSlots ?? template.defaultRandomSlots;

    // Clone base inventory with instance IDs
    const items = template.baseInventory.map(item => ({
        ...item,
        instanceId: generateInstanceId(),
        isBaseStock: true,
    }));

    // Pick random items from pool (Fisher-Yates shuffle then slice)
    if (template.randomPool.length > 0 && randomSlots > 0) {
        const pool = [...template.randomPool];
        const count = Math.min(randomSlots, pool.length);

        // Simple shuffle
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }

        for (let i = 0; i < count; i++) {
            items.push({
                ...pool[i],
                instanceId: generateInstanceId(),
                isBaseStock: false,
            });
        }
    }

    return {
        items,
        currency: { ...template.defaultCurrency },
        templateId,
        markup: template.defaultMarkup,
        sellRatio: template.sellRatio,
    };
}

/**
 * Re-roll only the random slots of a merchant inventory.
 * Keeps base stock, replaces random items.
 */
export function rerollRandomSlots(currentItems, templateId, randomSlotCount) {
    const template = MERCHANT_TEMPLATES[templateId];
    if (!template) return currentItems;

    // Keep base stock
    const baseItems = currentItems.filter(i => i.isBaseStock);

    // Pick new random items
    const pool = [...template.randomPool];
    const count = Math.min(randomSlotCount ?? template.defaultRandomSlots, pool.length);

    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const randomItems = [];
    for (let i = 0; i < count; i++) {
        randomItems.push({
            ...pool[i],
            instanceId: generateInstanceId(),
            isBaseStock: false,
        });
    }

    return [...baseItems, ...randomItems];
}
