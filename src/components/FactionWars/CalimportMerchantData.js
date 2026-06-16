/**
 * CalimportMerchantData.js — District Merchant Definitions for Faction Wars
 * 
 * 5 merchants (one per district), each with permanent stock + tenday rotating items.
 * Rotating stock uses seeded RNG based on tenday number for consistent randomization.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// MERCHANT TOKEN PATH
// ═══════════════════════════════════════════════════════════════════════════════

const TOKEN_BASE = '/assets/campaign/Calimshan_adventure/calimshan_faction_wars/merchant_tokens';

// ═══════════════════════════════════════════════════════════════════════════════
// MERCHANT DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════════

export const CALIMPORT_MERCHANTS = {
    bahir: {
        id: 'bahir',
        name: "Captain Bahir's Chandlery",
        shortName: 'Bahir',
        race: 'Human (Calishite)',
        districtId: 'harbor',
        factionAffinity: 'merchants',
        portrait: `${TOKEN_BASE}/bahir.png`,
        quote: "The sea gives and the sea takes. I make sure she gives more than she takes.",
        personality: 'Jovial, shrewd, tells tall tales. Loves bartering over drinks.',
        specialty: 'Maritime supplies, weapons, exotic trade goods',
        icon: '⚓',
        rotatingSlots: { min: 4, max: 7 },

        permanentStock: [
            { id: 'fw-rope-50', name: 'Hempen Rope (50ft)', price: 1, icon: '🪢', type: 'gear', rarity: 'common', effect: 'Essential climbing and binding tool', weight: 10 },
            { id: 'fw-lantern', name: 'Hooded Lantern', price: 5, icon: '🏮', type: 'gear', rarity: 'common', effect: 'Bright 30ft, dim 30ft. Can be hooded.', weight: 2 },
            { id: 'fw-rations-10', name: 'Rations (10 days)', price: 5, icon: '🍖', type: 'gear', rarity: 'common', effect: 'Dried food for 10 days of travel', weight: 20 },
            { id: 'fw-net', name: 'Fishing Net', price: 1, icon: '🥅', type: 'gear', rarity: 'common', effect: 'Restrain a Large or smaller creature', weight: 3 },
            { id: 'fw-grapple', name: 'Grappling Hook', price: 2, icon: '🪝', type: 'gear', rarity: 'common', effect: 'Attach to rope for climbing', weight: 4 },
            { id: 'fw-spyglass', name: 'Spyglass', price: 100, icon: '🔭', type: 'gear', rarity: 'uncommon', effect: 'Objects appear twice their size', weight: 1 },
            { id: 'fw-cutlass', name: 'Scimitar (Cutlass)', price: 25, icon: '⚔️', type: 'weapon', rarity: 'common', effect: '1d6 slashing, finesse, light', weight: 3, damage: '1d6' },
            { id: 'fw-handaxe', name: 'Boarding Axe', price: 5, icon: '🪓', type: 'weapon', rarity: 'common', effect: '1d6 slashing, light, thrown', weight: 2, damage: '1d6' },
        ],

        rotatingPool: [
            { id: 'fw-trident', name: 'Trident of the Tides', price: 250, icon: '🔱', type: 'weapon', rarity: 'uncommon', effect: '+1 weapon, advantage on swim checks while held', weight: 4, damage: '1d6+1' },
            { id: 'fw-cloak-manta', name: 'Cloak of the Manta Ray', price: 400, icon: '🧥', type: 'wondrous', rarity: 'uncommon', effect: 'Swim speed 60ft, breathe underwater', weight: 1 },
            { id: 'fw-mariner-armor', name: "Mariner's Studded Leather", price: 500, icon: '🛡️', type: 'armor', rarity: 'uncommon', effect: 'AC 12 + DEX, swim speed equal to walking', weight: 13 },
            { id: 'fw-compass-magic', name: 'Compass of Finding', price: 350, icon: '🧭', type: 'wondrous', rarity: 'uncommon', effect: 'Always points to a location you have visited', weight: 0.5 },
            { id: 'fw-rum-barrel', name: 'Calishite Fire Rum (Barrel)', price: 20, icon: '🍺', type: 'consumable', rarity: 'common', effect: 'Advantage on Charisma checks for 1 hour, disadvantage on DEX', weight: 30 },
            { id: 'fw-exotic-silk', name: 'Exotic Silk Bolt (Kara-Tur)', price: 150, icon: '🧶', type: 'trade', rarity: 'uncommon', effect: 'Fine trade good from the distant east. Worth double in Noble Heights.', weight: 5 },
            { id: 'fw-smoke-bomb', name: 'Smoke Bomb (3)', price: 30, icon: '💨', type: 'consumable', rarity: 'common', effect: 'Creates 10ft radius heavily obscured area for 1 round', weight: 0.5 },
            { id: 'fw-harpoon', name: 'Harpoon (Javelin)', price: 8, icon: '🗡️', type: 'weapon', rarity: 'common', effect: '1d6 piercing, thrown 30/120, target grappled on hit', weight: 3, damage: '1d6' },
            { id: 'fw-pearl-power', name: 'Pearl of the Deep', price: 600, icon: '🔮', type: 'wondrous', rarity: 'rare', effect: 'Cast Water Breathing 1/day, recover 1 spell slot (2nd or lower)', weight: 0.1 },
            { id: 'fw-map-sunken', name: 'Map to Sunken Wreck', price: 100, icon: '🗺️', type: 'quest', rarity: 'uncommon', effect: 'Leads to a treasure-laden shipwreck. Requires diving.', weight: 0.1 },
            { id: 'fw-naval-crossbow', name: 'Repeating Light Crossbow', price: 300, icon: '🏹', type: 'weapon', rarity: 'uncommon', effect: '1d8 piercing, ignores loading property', weight: 5, damage: '1d8' },
            { id: 'fw-potion-water-breathing', name: 'Potion of Water Breathing', price: 180, icon: '🫧', type: 'consumable', rarity: 'uncommon', effect: 'Breathe underwater for 1 hour', weight: 0.5 },
        ],
    },

    zareen: {
        id: 'zareen',
        name: "Zareen's Silk Emporium",
        shortName: 'Zareen',
        race: 'Human (Calishite)',
        districtId: 'bazaar',
        factionAffinity: 'underworld',
        portrait: `${TOKEN_BASE}/zareen.png`,
        quote: "Silk or secrets — everything has its price, darling.",
        personality: 'Flirtatious, cunning, collects gossip. Charges extra for information.',
        specialty: 'Luxuries, curios, perfumes, enchanted trinkets',
        icon: '🧵',
        rotatingSlots: { min: 5, max: 8 },

        permanentStock: [
            { id: 'fw-perfume', name: 'Calishite Perfume', price: 5, icon: '🌸', type: 'gear', rarity: 'common', effect: 'Advantage on Persuasion with nobility for 1 hour', weight: 0.1 },
            { id: 'fw-silk-garment', name: 'Fine Silk Garment', price: 15, icon: '👗', type: 'gear', rarity: 'common', effect: 'Required for noble social events. +1 to Performance.', weight: 1 },
            { id: 'fw-dice-loaded', name: 'Loaded Dice', price: 5, icon: '🎲', type: 'gear', rarity: 'common', effect: 'Advantage on gambling Sleight of Hand checks', weight: 0.1 },
            { id: 'fw-disguise-kit', name: 'Disguise Kit', price: 25, icon: '🎭', type: 'gear', rarity: 'common', effect: 'Create disguises. Proficiency required.', weight: 3 },
            { id: 'fw-thieves-tools', name: "Thieves' Tools", price: 25, icon: '🔧', type: 'gear', rarity: 'common', effect: 'Pick locks and disarm traps', weight: 1 },
            { id: 'fw-incense-common', name: 'Incense (10 sticks)', price: 1, icon: '🕯️', type: 'gear', rarity: 'common', effect: 'Pleasant aroma, used in rituals', weight: 0.5 },
        ],

        rotatingPool: [
            { id: 'fw-hat-disguise', name: 'Hat of Disguise', price: 500, icon: '🎩', type: 'wondrous', rarity: 'uncommon', effect: 'Cast Disguise Self at will', weight: 0.5 },
            { id: 'fw-ring-mind-shielding', name: 'Ring of Mind Shielding', price: 600, icon: '💍', type: 'wondrous', rarity: 'uncommon', effect: 'Immune to detect thoughts, telepathy only if willing', weight: 0.1 },
            { id: 'fw-cloak-elven', name: 'Cloak of Elvenkind', price: 500, icon: '🧥', type: 'wondrous', rarity: 'uncommon', effect: 'Advantage on Stealth checks to hide', weight: 1 },
            { id: 'fw-gem-seeing', name: 'Gem of Seeing', price: 800, icon: '💎', type: 'wondrous', rarity: 'rare', effect: 'Truesight 120ft for 10 min, 3 charges/dawn', weight: 0.1 },
            { id: 'fw-poison-midnight', name: "Midnight Tears (vial)", price: 300, icon: '☠️', type: 'consumable', rarity: 'rare', effect: "DC 17 CON or 9d6 poison at midnight", weight: 0.1 },
            { id: 'fw-cursed-coin', name: 'Cursed Gold Piece', price: 1, icon: '🪙', type: 'curio', rarity: 'uncommon', effect: 'Gives the holder vivid nightmares. Useful for planting on enemies.', weight: 0.05 },
            { id: 'fw-enchanted-ink', name: 'Enchanted Invisible Ink', price: 50, icon: '🖋️', type: 'gear', rarity: 'uncommon', effect: 'Text appears only when a command word is spoken', weight: 0.1 },
            { id: 'fw-potion-charm', name: 'Philter of Love', price: 200, icon: '💕', type: 'consumable', rarity: 'uncommon', effect: 'Charmed by the next creature seen for 1 hour', weight: 0.5 },
            { id: 'fw-crystal-ball-minor', name: 'Scrying Stone (Minor)', price: 750, icon: '🔮', type: 'wondrous', rarity: 'rare', effect: 'Cast Scrying 1/day, requires attunement', weight: 3 },
            { id: 'fw-sending-stones', name: 'Sending Stones (pair)', price: 400, icon: '🪨', type: 'wondrous', rarity: 'uncommon', effect: 'Cast Sending 1/day to the paired stone holder', weight: 1 },
            { id: 'fw-bag-holding', name: 'Bag of Holding', price: 500, icon: '👜', type: 'wondrous', rarity: 'uncommon', effect: '500 lbs capacity, weighs 15 lbs', weight: 15 },
            { id: 'fw-gossip-scroll', name: 'Scroll of Scandal', price: 75, icon: '📜', type: 'quest', rarity: 'uncommon', effect: 'Compromising letter about a noble. Can be sold or used for blackmail.', weight: 0.1 },
        ],
    },

    talif: {
        id: 'talif',
        name: "Brother Talif's Apothecary",
        shortName: 'Talif',
        race: 'Human (Calishite)',
        districtId: 'temple_quarter',
        factionAffinity: 'temple',
        portrait: `${TOKEN_BASE}/talif.png`,
        quote: "The sun heals all wounds — some just need a little help.",
        personality: 'Gentle, patient, refuses to sell to those who would do harm. Gives discounts to the pious.',
        specialty: 'Healing, holy items, divine components',
        icon: '⚕️',
        rotatingSlots: { min: 3, max: 6 },

        permanentStock: [
            { id: 'fw-holy-water', name: 'Holy Water (flask)', price: 25, icon: '💧', type: 'consumable', rarity: 'common', effect: '2d6 radiant damage to fiends/undead', weight: 1 },
            { id: 'fw-healing-potion', name: 'Potion of Healing', price: 50, icon: '🧪', type: 'consumable', rarity: 'common', effect: 'Heals 2d4+2 HP', weight: 0.5 },
            { id: 'fw-antitoxin', name: 'Antitoxin', price: 50, icon: '💊', type: 'consumable', rarity: 'common', effect: 'Advantage on poison saves for 1 hour', weight: 0.1 },
            { id: 'fw-incense-prayer', name: 'Prayer Incense (25gp)', price: 25, icon: '🕯️', type: 'component', rarity: 'common', effect: 'Required for Augury, Divination, and other rituals', weight: 0.5 },
            { id: 'fw-healer-kit', name: "Healer's Kit (10 uses)", price: 5, icon: '🩹', type: 'gear', rarity: 'common', effect: 'Stabilize dying creature without Medicine check', weight: 3 },
            { id: 'fw-herbalism-kit', name: 'Herbalism Kit', price: 5, icon: '🌿', type: 'gear', rarity: 'common', effect: 'Craft potions of healing and antitoxin', weight: 3 },
        ],

        rotatingPool: [
            { id: 'fw-greater-healing', name: 'Potion of Greater Healing', price: 150, icon: '🧪', type: 'consumable', rarity: 'uncommon', effect: 'Heals 4d4+4 HP', weight: 0.5 },
            { id: 'fw-keoghtom-ointment', name: "Keoghtom's Ointment (3 doses)", price: 400, icon: '🫙', type: 'consumable', rarity: 'uncommon', effect: 'Heal 2d8+2, cure poison/disease per dose', weight: 0.5 },
            { id: 'fw-necklace-prayer', name: 'Necklace of Prayer Beads', price: 700, icon: '📿', type: 'wondrous', rarity: 'rare', effect: 'Cast Bless, Cure Wounds, or Lesser Restoration 1/day each', weight: 0.5 },
            { id: 'fw-scroll-lesser-rest', name: 'Scroll of Lesser Restoration', price: 200, icon: '📜', type: 'scroll', rarity: 'uncommon', effect: 'End one disease or condition', weight: 0.1 },
            { id: 'fw-scroll-revivify', name: 'Scroll of Revivify', price: 500, icon: '📜', type: 'scroll', rarity: 'rare', effect: 'Raise creature dead less than 1 minute', weight: 0.1 },
            { id: 'fw-blessed-weapon-oil', name: 'Oil of Blessing (3 uses)', price: 150, icon: '🫗', type: 'consumable', rarity: 'uncommon', effect: 'Weapon deals +1d4 radiant damage for 1 hour', weight: 0.5 },
            { id: 'fw-periapt-health', name: 'Periapt of Health', price: 500, icon: '📿', type: 'wondrous', rarity: 'uncommon', effect: 'Immunity to disease', weight: 0.1 },
            { id: 'fw-scroll-remove-curse', name: 'Scroll of Remove Curse', price: 300, icon: '📜', type: 'scroll', rarity: 'rare', effect: 'End all curses on one creature', weight: 0.1 },
            { id: 'fw-sunblade-medallion', name: 'Medallion of the Sun Soul', price: 600, icon: '☀️', type: 'wondrous', rarity: 'rare', effect: 'Cast Daylight 1/day, +1 to Religion checks', weight: 0.5 },
            { id: 'fw-potion-vitality', name: 'Potion of Vitality', price: 300, icon: '🧪', type: 'consumable', rarity: 'rare', effect: 'Remove exhaustion, cure disease/poison, maximize healing dice for 24h', weight: 0.5 },
        ],
    },

    dareth: {
        id: 'dareth',
        name: 'House Dareth Armory',
        shortName: 'Dareth',
        race: 'Human (Calishite)',
        districtId: 'noble_heights',
        factionAffinity: 'nobles',
        portrait: `${TOKEN_BASE}/dareth.png`,
        quote: "Good steel wins battles. Great steel wins wars.",
        personality: 'Proud, exacting, respects martial prowess. Will not sell to cowards.',
        specialty: 'Weapons, armor, shields, noble house equipment',
        icon: '⚔️',
        rotatingSlots: { min: 4, max: 7 },

        permanentStock: [
            { id: 'fw-longsword', name: 'Longsword', price: 15, icon: '⚔️', type: 'weapon', rarity: 'common', effect: '1d8 slashing, versatile (1d10)', weight: 3, damage: '1d8' },
            { id: 'fw-chain-mail', name: 'Chain Mail', price: 75, icon: '🛡️', type: 'armor', rarity: 'common', effect: 'AC 16, disadvantage on Stealth, STR 13 required', weight: 55 },
            { id: 'fw-shield', name: 'Shield', price: 10, icon: '🛡️', type: 'armor', rarity: 'common', effect: '+2 AC', weight: 6 },
            { id: 'fw-rapier', name: 'Rapier', price: 25, icon: '🗡️', type: 'weapon', rarity: 'common', effect: '1d8 piercing, finesse', weight: 2, damage: '1d8' },
            { id: 'fw-plate-armor', name: 'Half Plate', price: 750, icon: '🛡️', type: 'armor', rarity: 'common', effect: 'AC 15 + DEX (max 2), disadvantage on Stealth', weight: 40 },
            { id: 'fw-arrows-20', name: 'Arrows (20)', price: 1, icon: '🏹', type: 'ammo', rarity: 'common', effect: 'Standard ammunition', weight: 1 },
            { id: 'fw-greatsword', name: 'Greatsword', price: 50, icon: '⚔️', type: 'weapon', rarity: 'common', effect: '2d6 slashing, heavy, two-handed', weight: 6, damage: '2d6' },
            { id: 'fw-studded-leather', name: 'Studded Leather', price: 45, icon: '🛡️', type: 'armor', rarity: 'common', effect: 'AC 12 + DEX', weight: 13 },
        ],

        rotatingPool: [
            { id: 'fw-plus1-longsword', name: '+1 Longsword', price: 500, icon: '⚔️', type: 'weapon', rarity: 'uncommon', effect: '+1 to attack and damage rolls', weight: 3, damage: '1d8+1' },
            { id: 'fw-plus1-rapier', name: '+1 Rapier', price: 500, icon: '🗡️', type: 'weapon', rarity: 'uncommon', effect: '+1 to attack and damage rolls, finesse', weight: 2, damage: '1d8+1' },
            { id: 'fw-plus1-shield', name: '+1 Shield', price: 500, icon: '🛡️', type: 'armor', rarity: 'uncommon', effect: '+3 AC total (+2 base, +1 magic)', weight: 6 },
            { id: 'fw-adamantine-chain', name: 'Adamantine Chain Shirt', price: 800, icon: '🛡️', type: 'armor', rarity: 'uncommon', effect: 'AC 13 + DEX (max 2). Critical hits become normal hits.', weight: 20 },
            { id: 'fw-sentinel-shield', name: 'Sentinel Shield', price: 600, icon: '🛡️', type: 'armor', rarity: 'uncommon', effect: '+2 AC, advantage on Initiative and Perception', weight: 6 },
            { id: 'fw-javelin-lightning', name: 'Javelin of Lightning', price: 400, icon: '⚡', type: 'weapon', rarity: 'uncommon', effect: '4d6 lightning in a line, transforms back to javelin', weight: 2, damage: '1d6 + 4d6 lightning' },
            { id: 'fw-flametongue', name: 'Flame Tongue Longsword', price: 1200, icon: '🔥', type: 'weapon', rarity: 'rare', effect: '+2d6 fire damage on hit, sheds light', weight: 3, damage: '1d8 + 2d6 fire' },
            { id: 'fw-mithral-half-plate', name: 'Mithral Half Plate', price: 1000, icon: '🛡️', type: 'armor', rarity: 'uncommon', effect: 'AC 15 + DEX (max 2), no Stealth disadvantage, no STR requirement', weight: 20 },
            { id: 'fw-noble-signet', name: 'House Dareth Signet Ring', price: 100, icon: '💍', type: 'gear', rarity: 'uncommon', effect: 'Grants access to Noble Heights restricted areas. +2 Persuasion with guards.', weight: 0.05 },
            { id: 'fw-plus1-longbow', name: '+1 Longbow', price: 500, icon: '🏹', type: 'weapon', rarity: 'uncommon', effect: '+1 to attack and damage rolls', weight: 2, damage: '1d8+1' },
            { id: 'fw-bracers-defense', name: 'Bracers of Defense', price: 700, icon: '🫸', type: 'wondrous', rarity: 'rare', effect: '+2 AC while wearing no armor and no shield', weight: 1 },
        ],
    },

    samir: {
        id: 'samir',
        name: "Blind Samir's Curiosity Shop",
        shortName: 'Samir',
        race: 'Human (Calishite)',
        districtId: 'old_city',
        factionAffinity: 'archive',
        portrait: `${TOKEN_BASE}/samir.png`,
        quote: "I may be blind, but I see more than you know... including the weight of your coin purse.",
        personality: 'Cryptic, amused, speaks in riddles. Charges more if you rush him.',
        specialty: 'Scrolls, arcane components, maps, mysterious artifacts',
        icon: '🔮',
        rotatingSlots: { min: 4, max: 8 },

        permanentStock: [
            { id: 'fw-component-pouch', name: 'Component Pouch', price: 25, icon: '👝', type: 'gear', rarity: 'common', effect: 'Contains common spell components', weight: 2 },
            { id: 'fw-arcane-focus', name: 'Arcane Focus (Crystal)', price: 10, icon: '🔮', type: 'gear', rarity: 'common', effect: 'Spellcasting focus for arcane casters', weight: 1 },
            { id: 'fw-parchment-10', name: 'Parchment (10 sheets)', price: 1, icon: '📄', type: 'gear', rarity: 'common', effect: 'For copying spells and writing', weight: 0.5 },
            { id: 'fw-ink-bottle', name: 'Ink (1 oz bottle)', price: 10, icon: '🖋️', type: 'gear', rarity: 'common', effect: 'For writing and scroll-making', weight: 0.1 },
            { id: 'fw-spellbook-empty', name: 'Spellbook (Empty)', price: 50, icon: '📕', type: 'gear', rarity: 'common', effect: '100 pages for spell transcription', weight: 3 },
            { id: 'fw-scroll-identify', name: 'Scroll of Identify', price: 75, icon: '📜', type: 'scroll', rarity: 'common', effect: 'Learn all magical properties of an item', weight: 0.1 },
        ],

        rotatingPool: [
            { id: 'fw-scroll-fireball', name: 'Scroll of Fireball', price: 400, icon: '📜', type: 'scroll', rarity: 'rare', effect: '8d6 fire, 20ft radius', weight: 0.1 },
            { id: 'fw-scroll-counterspell', name: 'Scroll of Counterspell', price: 400, icon: '📜', type: 'scroll', rarity: 'rare', effect: 'Cancel spell of 3rd level or lower', weight: 0.1 },
            { id: 'fw-scroll-haste', name: 'Scroll of Haste', price: 450, icon: '📜', type: 'scroll', rarity: 'rare', effect: 'Double speed, +2 AC, extra action', weight: 0.1 },
            { id: 'fw-scroll-fly', name: 'Scroll of Fly', price: 350, icon: '📜', type: 'scroll', rarity: 'rare', effect: 'Fly speed 60ft for 10 minutes', weight: 0.1 },
            { id: 'fw-wand-magic-missile', name: 'Wand of Magic Missiles', price: 600, icon: '🪄', type: 'wondrous', rarity: 'uncommon', effect: '7 charges, cast Magic Missile. Regains 1d6+1 charges at dawn.', weight: 0.5 },
            { id: 'fw-headband-intellect', name: 'Headband of Intellect', price: 800, icon: '👑', type: 'wondrous', rarity: 'uncommon', effect: 'Intelligence score becomes 19', weight: 0.1 },
            { id: 'fw-cursed-tome', name: 'Tome of Dark Whispers', price: 200, icon: '📘', type: 'curio', rarity: 'rare', effect: 'Grants 1 use of a random 3rd-level spell. WIS DC 14 or gain 1 madness.', weight: 2 },
            { id: 'fw-map-undercity', name: 'Map of the Undercity', price: 150, icon: '🗺️', type: 'quest', rarity: 'uncommon', effect: 'Reveals hidden passages in the Old City. Leads to Archive secrets.', weight: 0.1 },
            { id: 'fw-ring-spell-storing', name: 'Ring of Spell Storing', price: 1000, icon: '💍', type: 'wondrous', rarity: 'rare', effect: 'Store up to 5 levels of spells', weight: 0.1 },
            { id: 'fw-pearl-power', name: 'Pearl of Power', price: 500, icon: '🔮', type: 'wondrous', rarity: 'uncommon', effect: 'Recover one spell slot (3rd level or lower) 1/day', weight: 0.1 },
            { id: 'fw-ioun-awareness', name: 'Ioun Stone of Awareness', price: 900, icon: '🪨', type: 'wondrous', rarity: 'rare', effect: "Can't be surprised while orbiting your head", weight: 0.1 },
            { id: 'fw-robe-useful', name: 'Robe of Useful Items', price: 400, icon: '🧥', type: 'wondrous', rarity: 'uncommon', effect: 'Patches become real objects: ladder, mirror, boat, pit, etc.', weight: 4 },
            { id: 'fw-amulet-proof-detect', name: 'Amulet of Proof Against Detection', price: 500, icon: '📿', type: 'wondrous', rarity: 'uncommon', effect: 'Hidden from divination magic and scrying', weight: 0.5 },
        ],
    },
};

export const MERCHANT_IDS = Object.keys(CALIMPORT_MERCHANTS);

// ═══════════════════════════════════════════════════════════════════════════════
// TENDAY STOCK GENERATION (Seeded RNG)
// ═══════════════════════════════════════════════════════════════════════════════

function createSeededRNG(seed) {
    let state = seed;
    return function () {
        state = (state * 1103515245 + 12345) & 0x7fffffff;
        return state / 0x7fffffff;
    };
}

function stringToSeed(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash);
}

function shuffleArray(array, rng) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

/**
 * Generate inventory for a merchant at a given tenday.
 * Permanent stock is always present; rotating stock is seeded by tenday number.
 * 
 * @param {string} merchantId 
 * @param {number} tendayNumber - the tenday index (daysElapsed / 10 floored)
 * @returns {{ permanent: Array, rotating: Array, all: Array }}
 */
export function generateMerchantStock(merchantId, tendayNumber) {
    const merchant = CALIMPORT_MERCHANTS[merchantId];
    if (!merchant) return { permanent: [], rotating: [], all: [] };

    const permanent = merchant.permanentStock.map(item => ({
        ...item,
        instanceId: `${item.id}-perm`,
        isPermanent: true,
        purchased: false,
    }));

    // Seeded rotating stock
    const seedStr = `tenday-${tendayNumber}-${merchantId}`;
    const seed = stringToSeed(seedStr);
    const rng = createSeededRNG(seed);

    const { min, max } = merchant.rotatingSlots;
    const count = min + Math.floor(rng() * (max - min + 1));
    const shuffled = shuffleArray(merchant.rotatingPool, rng);
    const selected = shuffled.slice(0, count);

    const rotating = selected.map(item => ({
        ...item,
        instanceId: `${item.id}-t${tendayNumber}-${Math.floor(rng() * 100000)}`,
        isPermanent: false,
        purchased: false,
    }));

    return {
        permanent,
        rotating,
        all: [...permanent, ...rotating],
    };
}

/**
 * Generate inventories for all Calimport merchants at a given tenday.
 * @param {number} tendayNumber 
 * @returns {Object} { merchantId: { merchant, permanent, rotating, all } }
 */
export function generateAllMerchantStocks(tendayNumber) {
    const result = {};
    for (const id of MERCHANT_IDS) {
        const stock = generateMerchantStock(id, tendayNumber);
        result[id] = {
            merchant: CALIMPORT_MERCHANTS[id],
            ...stock,
        };
    }
    return result;
}
