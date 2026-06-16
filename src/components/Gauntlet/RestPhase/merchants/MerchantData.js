/**
 * MerchantData.js - Merchant NPCs and Item Pools for Gauntlet Rest Phase
 * 
 * Contains:
 * - Merchant NPC definitions with personalities, quotes, and faction affiliations
 * - Item pools for each merchant type (alchemy, magic, general)
 * - Helper functions for accessing merchant data
 */

// ═══════════════════════════════════════════════════════════════════════════════
// MERCHANT NPC DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════════

export const MERCHANTS = {
  zyraxis: {
    id: 'zyraxis',
    name: 'Zyraxis the Brewer',
    race: 'Drow Alchemist',
    location: "The Alchemist's Alcove",
    specialty: 'Potions, poisons, alchemical items',
    quote: "Every victory can be found at the bottom of a vial...",
    personality: 'Calculating, speaks in riddles, always upselling. Respects cunning customers.',
    affiliatedFaction: 'consortium-deep-bloom',
    icon: '🧪',
    portrait: '/assets/characterportraits/merchants/zyraxis.webp',
    inventorySize: { min: 8, max: 12 },
    sellTypes: ['consumable', 'potion', 'poison', 'alchemical']
  },
  
  velindra: {
    id: 'velindra',
    name: 'Velindra Shadowweave',
    race: 'Drow Enchantress',
    location: "The Weave's Whisper",
    specialty: 'Magic weapons, scrolls, wondrous items',
    quote: "Power has a price. Are you willing to pay it?",
    personality: 'Haughty, mysterious, tests customers\' worth. Favors bold buyers.',
    affiliatedFaction: 'house-xilraen',
    icon: '✨',
    portrait: '/assets/characterportraits/merchants/velindra.webp',
    inventorySize: { min: 8, max: 15 },
    sellTypes: ['scroll', 'weapon', 'wondrous', 'magic']
  },
  
  brom: {
    id: 'brom',
    name: 'Brom Ironhammer',
    race: 'Duergar Blacksmith',
    location: 'The Iron Forge',
    specialty: 'Weapons, armor, adventuring gear',
    quote: "Steel doesn't lie. Neither do I.",
    personality: 'Blunt, honest, no-nonsense. Respects direct customers.',
    affiliatedFaction: 'gloomforged-syndicate',
    icon: '⚒️',
    portrait: '/assets/characterportraits/merchants/brom.webp',
    inventorySize: { min: 12, max: 20 },
    sellTypes: ['weapon', 'armor', 'gear', 'ammo', 'shield']
  },
  
  thalor: {
    id: 'thalor',
    name: 'Thalor the Inscribed',
    race: 'Scholar of the Crystal Court',
    location: 'The Whispering Library',
    specialty: 'Spell scrolls for casting and copying',
    quote: "Knowledge preserved is power eternal. What would you learn today?",
    personality: 'Courteous, articulate, and unsettlingly attentive. Remembers details with unnatural accuracy.',
    affiliatedFaction: 'crystal-court-dazkuur',
    icon: '📜',
    portrait: '/assets/characterportraits/merchants/thalor.webp',
    inventorySize: { min: 10, max: 18 },
    sellTypes: ['scroll'],
    specialInfo: 'Wizards can copy scrolls to their spellbook. Anyone can cast scrolls once.',
    appearance: 'A gaunt, pale elf with elongated limbs and subtly incorrect proportions. Eyes too reflective, movements unnervingly precise. Robes of layered parchment-cloth with shifting runic patterns. Crystalline nodes at his temples.'
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// ALCHEMY ITEMS POOL (Zyraxis)
// ═══════════════════════════════════════════════════════════════════════════════

export const ALCHEMY_ITEMS = {
  // Always Available (Common)
  common: [
    { 
      id: 'potion-healing', 
      name: 'Potion of Healing', 
      price: 50, 
      icon: '🧪', 
      type: 'consumable', 
      rarity: 'common', 
      effect: 'Heals 2d4+2 HP',
      weight: 0.5, 
      tags: ['healing', 'combat']
    },
    { 
      id: 'antitoxin', 
      name: 'Antitoxin', 
      price: 50, 
      icon: '💊',
      type: 'consumable', 
      rarity: 'common', 
      effect: 'Advantage on poison saves for 1 hour',
      weight: 0.1, 
      tags: ['utility', 'combat']
    },
    { 
      id: 'acid-vial', 
      name: 'Acid (vial)', 
      price: 25, 
      icon: '🧫',
      type: 'consumable', 
      rarity: 'common', 
      effect: '2d6 acid damage, ranged 20ft',
      weight: 1, 
      tags: ['damage', 'ranged']
    },
    { 
      id: 'alchemist-fire', 
      name: "Alchemist's Fire", 
      price: 50, 
      icon: '🔥',
      type: 'consumable', 
      rarity: 'common', 
      effect: '1d4 fire damage/turn, DC 10 DEX to extinguish',
      weight: 1, 
      tags: ['damage', 'fire', 'dot']
    },
    { 
      id: 'oil-flask', 
      name: 'Oil (flask)', 
      price: 1, 
      icon: '🛢️',
      type: 'consumable', 
      rarity: 'common', 
      effect: 'Flammable, 5ft fire damage area',
      weight: 1, 
      tags: ['utility', 'fire']
    },
    {
      id: 'holy-water',
      name: 'Holy Water (flask)',
      price: 25,
      icon: '💧',
      type: 'consumable',
      rarity: 'common',
      effect: '2d6 radiant damage to fiends/undead',
      weight: 1,
      tags: ['damage', 'radiant', 'undead']
    }
  ],
  
  // Wave 2+ (Uncommon)
  uncommon: [
    { 
      id: 'potion-greater-healing', 
      name: 'Potion of Greater Healing', 
      price: 150, 
      icon: '🧪',
      type: 'consumable', 
      rarity: 'uncommon', 
      effect: 'Heals 4d4+4 HP',
      weight: 0.5, 
      tags: ['healing', 'combat'], 
      minWave: 2
    },
    { 
      id: 'potion-climbing', 
      name: 'Potion of Climbing', 
      price: 75, 
      icon: '🧗',
      type: 'consumable', 
      rarity: 'uncommon', 
      effect: 'Climbing speed equal to walking speed for 1 hour',
      weight: 0.5, 
      tags: ['utility'], 
      minWave: 2
    },
    { 
      id: 'potion-heroism', 
      name: 'Potion of Heroism', 
      price: 180, 
      icon: '💪',
      type: 'consumable', 
      rarity: 'uncommon', 
      effect: '10 temp HP, Bless effect for 1 hour',
      weight: 0.5, 
      tags: ['buff', 'combat'], 
      minWave: 2
    },
    { 
      id: 'basic-poison', 
      name: 'Basic Poison (vial)', 
      price: 100, 
      icon: '☠️',
      type: 'consumable', 
      rarity: 'uncommon', 
      effect: 'DC 10 CON, 1d4 poison damage',
      weight: 0.1, 
      tags: ['damage', 'poison'], 
      minWave: 2
    },
    {
      id: 'potion-growth',
      name: 'Potion of Growth',
      price: 200,
      icon: '📈',
      type: 'consumable',
      rarity: 'uncommon',
      effect: 'Size increases, +1d4 weapon damage for 1 minute',
      weight: 0.5,
      tags: ['buff', 'combat'],
      minWave: 2
    },
    {
      id: 'potion-water-breathing',
      name: 'Potion of Water Breathing',
      price: 180,
      icon: '🫧',
      type: 'consumable',
      rarity: 'uncommon',
      effect: 'Breathe underwater for 1 hour',
      weight: 0.5,
      tags: ['utility'],
      minWave: 2
    }
  ],
  
  // Wave 4+ (Rare)
  rare: [
    { 
      id: 'potion-superior-healing', 
      name: 'Potion of Superior Healing', 
      price: 450, 
      icon: '🧪',
      type: 'consumable', 
      rarity: 'rare', 
      effect: 'Heals 8d4+8 HP',
      weight: 0.5, 
      tags: ['healing', 'combat'], 
      minWave: 4, 
      limited: true
    },
    { 
      id: 'potion-fire-breath', 
      name: 'Potion of Fire Breath', 
      price: 250, 
      icon: '🐉',
      type: 'consumable', 
      rarity: 'rare', 
      effect: '4d6 fire breath weapon, 3 uses',
      weight: 0.5, 
      tags: ['damage', 'fire', 'combat'], 
      minWave: 4, 
      limited: true
    },
    { 
      id: 'potion-resistance', 
      name: 'Potion of Resistance', 
      price: 300, 
      icon: '🛡️',
      type: 'consumable', 
      rarity: 'rare', 
      effect: 'Resistance to one damage type for 1 hour',
      weight: 0.5, 
      tags: ['defense', 'combat'], 
      minWave: 4, 
      limited: true
    },
    { 
      id: 'drow-poison', 
      name: 'Drow Poison (vial)', 
      price: 200, 
      icon: '🕷️',
      type: 'consumable', 
      rarity: 'rare', 
      effect: 'DC 13 CON or unconscious for 1 hour',
      weight: 0.1, 
      tags: ['poison', 'control'], 
      minWave: 4, 
      limited: true
    },
    {
      id: 'potion-speed',
      name: 'Potion of Speed',
      price: 400,
      icon: '⚡',
      type: 'consumable',
      rarity: 'rare',
      effect: 'Haste effect for 1 minute (no concentration)',
      weight: 0.5,
      tags: ['buff', 'combat'],
      minWave: 5,
      limited: true
    },
    {
      id: 'potion-invulnerability',
      name: 'Potion of Invulnerability',
      price: 600,
      icon: '💎',
      type: 'consumable',
      rarity: 'rare',
      effect: 'Resistance to all damage for 1 minute',
      weight: 0.5,
      tags: ['defense', 'combat'],
      minWave: 6,
      limited: true
    }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAGIC ITEMS POOL (Velindra)
// ═══════════════════════════════════════════════════════════════════════════════

export const MAGIC_ITEMS = {
  // Spell Scrolls
  scrolls: [
    // Level 1 Scrolls (50-100 gp)
    { 
      id: 'scroll-shield', 
      name: 'Scroll of Shield', 
      price: 75, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'common', 
      spellLevel: 1, 
      effect: '+5 AC reaction, blocks Magic Missile', 
      tags: ['defense']
    },
    { 
      id: 'scroll-cure-wounds', 
      name: 'Scroll of Cure Wounds', 
      price: 75, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'common', 
      spellLevel: 1,
      effect: 'Heals 1d8 + spellcasting mod', 
      tags: ['healing']
    },
    { 
      id: 'scroll-magic-missile', 
      name: 'Scroll of Magic Missile', 
      price: 75, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'common', 
      spellLevel: 1,
      effect: '3 darts, 1d4+1 force each, auto-hit', 
      tags: ['damage']
    },
    { 
      id: 'scroll-thunderwave', 
      name: 'Scroll of Thunderwave', 
      price: 75, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'common', 
      spellLevel: 1,
      effect: '2d8 thunder, 15ft cube, push 10ft', 
      tags: ['damage', 'aoe']
    },
    {
      id: 'scroll-faerie-fire',
      name: 'Scroll of Faerie Fire',
      price: 75,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 1,
      effect: 'Creatures in area outlined, attacks have advantage',
      tags: ['utility', 'control']
    },
    {
      id: 'scroll-bless',
      name: 'Scroll of Bless',
      price: 75,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 1,
      effect: 'Up to 3 creatures add 1d4 to attacks/saves',
      tags: ['buff']
    },
    
    // Level 2 Scrolls (150-250 gp, Wave 2+)
    { 
      id: 'scroll-hold-person', 
      name: 'Scroll of Hold Person', 
      price: 200, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'uncommon', 
      spellLevel: 2, 
      minWave: 2,
      effect: 'Paralyze humanoid, WIS save', 
      tags: ['control']
    },
    { 
      id: 'scroll-invisibility', 
      name: 'Scroll of Invisibility', 
      price: 200, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'uncommon', 
      spellLevel: 2, 
      minWave: 2,
      effect: 'Invisible for 1 hour or until attack/cast', 
      tags: ['utility']
    },
    { 
      id: 'scroll-misty-step', 
      name: 'Scroll of Misty Step', 
      price: 150, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'uncommon', 
      spellLevel: 2, 
      minWave: 2,
      effect: 'Teleport 30ft as bonus action', 
      tags: ['mobility']
    },
    { 
      id: 'scroll-scorching-ray', 
      name: 'Scroll of Scorching Ray', 
      price: 200, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'uncommon', 
      spellLevel: 2, 
      minWave: 2,
      effect: '3 rays, 2d6 fire each', 
      tags: ['damage', 'fire']
    },
    {
      id: 'scroll-web',
      name: 'Scroll of Web',
      price: 200,
      icon: '📜',
      type: 'scroll',
      rarity: 'uncommon',
      spellLevel: 2,
      minWave: 2,
      effect: '20ft cube, restrain creatures, DEX save',
      tags: ['control', 'aoe']
    },
      
    // Level 3 Scrolls (300-500 gp, Wave 4+)
    { 
      id: 'scroll-fireball', 
      name: 'Scroll of Fireball', 
      price: 400, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'rare', 
      spellLevel: 3, 
      minWave: 4, 
      limited: true,
      effect: '8d6 fire, 20ft radius', 
      tags: ['damage', 'aoe', 'fire']
    },
    { 
      id: 'scroll-counterspell', 
      name: 'Scroll of Counterspell', 
      price: 400, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'rare', 
      spellLevel: 3, 
      minWave: 4, 
      limited: true,
      effect: 'Cancel spell of 3rd level or lower', 
      tags: ['control', 'reaction']
    },
    { 
      id: 'scroll-haste', 
      name: 'Scroll of Haste', 
      price: 450, 
      icon: '📜',
      type: 'scroll', 
      rarity: 'rare', 
      spellLevel: 3, 
      minWave: 4, 
      limited: true,
      effect: 'Double speed, +2 AC, extra action', 
      tags: ['buff']
    },
    {
      id: 'scroll-lightning-bolt',
      name: 'Scroll of Lightning Bolt',
      price: 400,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 3,
      minWave: 4,
      limited: true,
      effect: '8d6 lightning, 100ft line',
      tags: ['damage', 'aoe']
    }
  ],
  
  // Magic Weapons
  weapons: [
    { 
      id: 'weapon-plus-1-dagger', 
      name: '+1 Dagger', 
      price: 300, 
      icon: '🗡️',
      type: 'weapon', 
      rarity: 'uncommon', 
      minWave: 2,
      effect: '+1 to attack and damage rolls', 
      damage: '1d4+1', 
      tags: ['melee', 'finesse']
    },
    { 
      id: 'weapon-plus-1-longsword', 
      name: '+1 Longsword', 
      price: 400, 
      icon: '⚔️',
      type: 'weapon', 
      rarity: 'uncommon', 
      minWave: 3,
      effect: '+1 to attack and damage rolls', 
      damage: '1d8+1', 
      tags: ['melee', 'versatile']
    },
    { 
      id: 'weapon-plus-1-shortbow', 
      name: '+1 Shortbow', 
      price: 400, 
      icon: '🏹',
      type: 'weapon', 
      rarity: 'uncommon', 
      minWave: 3,
      effect: '+1 to attack and damage rolls', 
      damage: '1d6+1', 
      tags: ['ranged']
    },
    {
      id: 'weapon-plus-1-mace',
      name: '+1 Mace',
      price: 350,
      icon: '🔨',
      type: 'weapon',
      rarity: 'uncommon',
      minWave: 2,
      effect: '+1 to attack and damage rolls',
      damage: '1d6+1',
      tags: ['melee']
    },
    { 
      id: 'weapon-flametongue-dagger', 
      name: 'Flame Tongue Dagger', 
      price: 800, 
      icon: '🔥',
      type: 'weapon', 
      rarity: 'rare', 
      minWave: 5, 
      limited: true,
      effect: '+2d6 fire damage on hit, sheds light', 
      damage: '1d4 + 2d6 fire', 
      tags: ['melee', 'fire']
    },
    {
      id: 'weapon-vicious-rapier',
      name: 'Vicious Rapier',
      price: 600,
      icon: '🗡️',
      type: 'weapon',
      rarity: 'rare',
      minWave: 4,
      limited: true,
      effect: 'On nat 20, +7 extra damage',
      damage: '1d8',
      tags: ['melee', 'finesse']
    }
  ],
  
  // Wondrous Items
  wondrous: [
    { 
      id: 'cloak-protection', 
      name: 'Cloak of Protection', 
      price: 500, 
      icon: '🧥',
      type: 'wondrous', 
      rarity: 'uncommon', 
      slot: 'cloak', 
      minWave: 3,
      effect: '+1 AC and saving throws', 
      tags: ['defense']
    },
    { 
      id: 'ring-protection', 
      name: 'Ring of Protection', 
      price: 500, 
      icon: '💍',
      type: 'wondrous', 
      rarity: 'uncommon', 
      slot: 'ring', 
      minWave: 3,
      effect: '+1 AC and saving throws', 
      tags: ['defense']
    },
    { 
      id: 'boots-elvenkind', 
      name: 'Boots of Elvenkind', 
      price: 350, 
      icon: '👢',
      type: 'wondrous', 
      rarity: 'uncommon', 
      slot: 'feet', 
      minWave: 2,
      effect: 'Advantage on Stealth checks', 
      tags: ['stealth', 'utility']
    },
    { 
      id: 'gloves-thievery', 
      name: 'Gloves of Thievery', 
      price: 400, 
      icon: '🧤',
      type: 'wondrous', 
      rarity: 'uncommon', 
      slot: 'hands', 
      minWave: 2,
      effect: '+5 to Sleight of Hand and lockpicking', 
      tags: ['utility', 'stealth']
    },
    {
      id: 'goggles-night',
      name: 'Goggles of Night',
      price: 300,
      icon: '🥽',
      type: 'wondrous',
      rarity: 'uncommon',
      slot: 'eyes',
      minWave: 2,
      effect: 'Darkvision 60ft',
      tags: ['utility']
    },
    {
      id: 'pearl-power',
      name: 'Pearl of Power',
      price: 500,
      icon: '🔮',
      type: 'wondrous',
      rarity: 'uncommon',
      slot: 'none',
      minWave: 3,
      effect: 'Recover one spell slot (3rd level or lower)',
      tags: ['utility', 'caster']
    },
    { 
      id: 'amulet-health', 
      name: 'Amulet of Health', 
      price: 800, 
      icon: '📿',
      type: 'wondrous', 
      rarity: 'rare', 
      slot: 'necklace', 
      minWave: 5, 
      limited: true,
      effect: 'Constitution score becomes 19', 
      tags: ['stat', 'defense']
    },
    {
      id: 'gauntlets-ogre-power',
      name: 'Gauntlets of Ogre Power',
      price: 800,
      icon: '🥊',
      type: 'wondrous',
      rarity: 'rare',
      slot: 'hands',
      minWave: 5,
      limited: true,
      effect: 'Strength score becomes 19',
      tags: ['stat', 'melee']
    }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════
// GENERAL GOODS POOL (Brom)
// ═══════════════════════════════════════════════════════════════════════════════

export const GENERAL_ITEMS = {
  // Weapons (Always Available)
  weapons: [
    { 
      id: 'dagger', 
      name: 'Dagger', 
      price: 2, 
      icon: '🗡️', 
      type: 'weapon',
      rarity: 'common',
      damage: '1d4', 
      properties: ['finesse', 'light', 'thrown'], 
      range: '20/60'
    },
    { 
      id: 'handaxe', 
      name: 'Handaxe', 
      price: 5, 
      icon: '🪓', 
      type: 'weapon',
      rarity: 'common',
      damage: '1d6', 
      properties: ['light', 'thrown'], 
      range: '20/60'
    },
    { 
      id: 'javelin', 
      name: 'Javelin', 
      price: 5, 
      icon: '🔱', 
      type: 'weapon',
      rarity: 'common',
      damage: '1d6', 
      properties: ['thrown'], 
      range: '30/120'
    },
    { 
      id: 'longsword', 
      name: 'Longsword', 
      price: 15, 
      icon: '⚔️', 
      type: 'weapon',
      rarity: 'common',
      damage: '1d8', 
      properties: ['versatile'], 
      versatileDamage: '1d10'
    },
    { 
      id: 'shortsword', 
      name: 'Shortsword', 
      price: 10, 
      icon: '⚔️', 
      type: 'weapon',
      rarity: 'common',
      damage: '1d6', 
      properties: ['finesse', 'light']
    },
    { 
      id: 'greataxe', 
      name: 'Greataxe', 
      price: 30, 
      icon: '🪓', 
      type: 'weapon',
      rarity: 'common',
      damage: '1d12', 
      properties: ['heavy', 'two-handed']
    },
    { 
      id: 'greatsword', 
      name: 'Greatsword', 
      price: 50, 
      icon: '⚔️', 
      type: 'weapon',
      rarity: 'common',
      damage: '2d6', 
      properties: ['heavy', 'two-handed']
    },
    { 
      id: 'shortbow', 
      name: 'Shortbow', 
      price: 25, 
      icon: '🏹', 
      type: 'weapon',
      rarity: 'common',
      damage: '1d6', 
      properties: ['two-handed'], 
      range: '80/320'
    },
    { 
      id: 'longbow', 
      name: 'Longbow', 
      price: 50, 
      icon: '🏹', 
      type: 'weapon',
      rarity: 'common',
      damage: '1d8', 
      properties: ['heavy', 'two-handed'], 
      range: '150/600'
    },
    { 
      id: 'light-crossbow', 
      name: 'Light Crossbow', 
      price: 25, 
      icon: '🏹', 
      type: 'weapon',
      rarity: 'common',
      damage: '1d8', 
      properties: ['loading', 'two-handed'], 
      range: '80/320'
    },
    {
      id: 'rapier',
      name: 'Rapier',
      price: 25,
      icon: '🗡️',
      type: 'weapon',
      rarity: 'common',
      damage: '1d8',
      properties: ['finesse']
    },
    {
      id: 'warhammer',
      name: 'Warhammer',
      price: 15,
      icon: '🔨',
      type: 'weapon',
      rarity: 'common',
      damage: '1d8',
      properties: ['versatile'],
      versatileDamage: '1d10'
    }
  ],
  
  // Armor
  armor: [
    { 
      id: 'leather-armor', 
      name: 'Leather Armor', 
      price: 10, 
      icon: '🥋', 
      type: 'armor',
      rarity: 'common',
      ac: 11, 
      acType: 'light', 
      maxDex: null
    },
    { 
      id: 'studded-leather', 
      name: 'Studded Leather', 
      price: 45, 
      icon: '🥋', 
      type: 'armor',
      rarity: 'common',
      ac: 12, 
      acType: 'light', 
      maxDex: null
    },
    { 
      id: 'chain-shirt', 
      name: 'Chain Shirt', 
      price: 50, 
      icon: '⛓️', 
      type: 'armor',
      rarity: 'common',
      ac: 13, 
      acType: 'medium', 
      maxDex: 2
    },
    { 
      id: 'scale-mail', 
      name: 'Scale Mail', 
      price: 50, 
      icon: '🐉', 
      type: 'armor',
      rarity: 'common',
      ac: 14, 
      acType: 'medium', 
      maxDex: 2, 
      stealthDisadvantage: true
    },
    { 
      id: 'breastplate', 
      name: 'Breastplate', 
      price: 400, 
      icon: '🛡️', 
      type: 'armor',
      rarity: 'uncommon',
      ac: 14, 
      acType: 'medium', 
      maxDex: 2, 
      minWave: 2
    },
    { 
      id: 'half-plate', 
      name: 'Half Plate', 
      price: 750, 
      icon: '🛡️', 
      type: 'armor',
      rarity: 'uncommon',
      ac: 15, 
      acType: 'medium', 
      maxDex: 2, 
      stealthDisadvantage: true, 
      minWave: 3
    },
    { 
      id: 'chain-mail', 
      name: 'Chain Mail', 
      price: 75, 
      icon: '⛓️', 
      type: 'armor',
      rarity: 'common',
      ac: 16, 
      acType: 'heavy', 
      strReq: 13, 
      stealthDisadvantage: true
    },
    { 
      id: 'splint', 
      name: 'Splint Armor', 
      price: 200, 
      icon: '🛡️', 
      type: 'armor',
      rarity: 'uncommon',
      ac: 17, 
      acType: 'heavy', 
      strReq: 15, 
      stealthDisadvantage: true, 
      minWave: 2
    },
    { 
      id: 'plate', 
      name: 'Plate Armor', 
      price: 1500, 
      icon: '🛡️', 
      type: 'armor',
      rarity: 'rare',
      ac: 18, 
      acType: 'heavy', 
      strReq: 15, 
      stealthDisadvantage: true, 
      minWave: 4,
      limited: true
    },
    { 
      id: 'shield', 
      name: 'Shield', 
      price: 10, 
      icon: '🛡️', 
      type: 'shield',
      rarity: 'common',
      ac: 2
    }
  ],
  
  // Adventuring Gear
  gear: [
    { 
      id: 'rope-50', 
      name: 'Rope (50 ft)', 
      price: 1, 
      icon: '🪢', 
      type: 'gear',
      rarity: 'common'
    },
    { 
      id: 'torch-5', 
      name: 'Torches (5)', 
      price: 1, 
      icon: '🔦', 
      type: 'gear',
      rarity: 'common',
      quantity: 5
    },
    { 
      id: 'rations-5', 
      name: 'Rations (5 days)', 
      price: 3, 
      icon: '🍖', 
      type: 'gear',
      rarity: 'common',
      quantity: 5
    },
    { 
      id: 'healer-kit', 
      name: "Healer's Kit", 
      price: 5, 
      icon: '🩹', 
      type: 'gear',
      rarity: 'common',
      effect: 'Stabilize dying creature (10 uses)'
    },
    { 
      id: 'arrows-20', 
      name: 'Arrows (20)', 
      price: 1, 
      icon: '🏹', 
      type: 'ammo',
      rarity: 'common',
      quantity: 20
    },
    { 
      id: 'bolts-20', 
      name: 'Crossbow Bolts (20)', 
      price: 1, 
      icon: '🏹', 
      type: 'ammo',
      rarity: 'common',
      quantity: 20
    },
    { 
      id: 'manacles', 
      name: 'Manacles', 
      price: 2, 
      icon: '⛓️', 
      type: 'gear',
      rarity: 'common',
      effect: 'Restrain creature, DC 20 STR to break'
    },
    { 
      id: 'caltrops', 
      name: 'Caltrops (bag of 20)', 
      price: 1, 
      icon: '📌', 
      type: 'gear',
      rarity: 'common',
      effect: '5ft area, DC 15 DEX or stop and take 1 piercing'
    },
    { 
      id: 'ball-bearings', 
      name: 'Ball Bearings (bag of 1000)', 
      price: 1, 
      icon: '⚫', 
      type: 'gear',
      rarity: 'common',
      effect: '10ft area, DC 10 DEX or fall prone'
    },
    {
      id: 'thieves-tools',
      name: "Thieves' Tools",
      price: 25,
      icon: '🔧',
      type: 'gear',
      rarity: 'common',
      effect: 'Required for lockpicking, DEX check'
    },
    {
      id: 'grappling-hook',
      name: 'Grappling Hook',
      price: 2,
      icon: '⚓',
      type: 'gear',
      rarity: 'common'
    },
    {
      id: 'crowbar',
      name: 'Crowbar',
      price: 2,
      icon: '🔩',
      type: 'gear',
      rarity: 'common',
      effect: 'Advantage on STR checks to force open'
    }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════
// SCROLL ITEMS POOL (Thalindra) - For casting and wizard copying
// ═══════════════════════════════════════════════════════════════════════════════

export const SCROLL_ITEMS = {
  // Cantrip Scrolls (Always Available, Very Cheap)
  cantrips: [
    {
      id: 'scroll-fire-bolt',
      name: 'Scroll of Fire Bolt',
      price: 25,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 0,
      school: 'evocation',
      effect: '1d10 fire damage, ranged 120ft',
      wizardCopyable: true,
      copyTime: '1 hour',
      copyCost: 10,
      tags: ['damage', 'fire', 'cantrip']
    },
    {
      id: 'scroll-ray-of-frost',
      name: 'Scroll of Ray of Frost',
      price: 25,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 0,
      school: 'evocation',
      effect: '1d8 cold damage, reduce speed by 10ft',
      wizardCopyable: true,
      copyTime: '1 hour',
      copyCost: 10,
      tags: ['damage', 'cold', 'cantrip']
    },
    {
      id: 'scroll-mage-hand',
      name: 'Scroll of Mage Hand',
      price: 25,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 0,
      school: 'conjuration',
      effect: 'Spectral hand, manipulate objects at 30ft',
      wizardCopyable: true,
      copyTime: '1 hour',
      copyCost: 10,
      tags: ['utility', 'cantrip']
    },
    {
      id: 'scroll-prestidigitation',
      name: 'Scroll of Prestidigitation',
      price: 25,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 0,
      school: 'transmutation',
      effect: 'Minor magical tricks and effects',
      wizardCopyable: true,
      copyTime: '1 hour',
      copyCost: 10,
      tags: ['utility', 'cantrip']
    }
  ],

  // Level 1 Scrolls (Always Available)
  level1: [
    {
      id: 'scroll-magic-missile-t',
      name: 'Scroll of Magic Missile',
      price: 75,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 1,
      school: 'evocation',
      effect: '3 darts, 1d4+1 force each, auto-hit',
      wizardCopyable: true,
      copyTime: '2 hours',
      copyCost: 50,
      tags: ['damage', 'force']
    },
    {
      id: 'scroll-shield-t',
      name: 'Scroll of Shield',
      price: 75,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 1,
      school: 'abjuration',
      effect: '+5 AC reaction, blocks Magic Missile',
      wizardCopyable: true,
      copyTime: '2 hours',
      copyCost: 50,
      tags: ['defense', 'reaction']
    },
    {
      id: 'scroll-detect-magic',
      name: 'Scroll of Detect Magic',
      price: 60,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 1,
      school: 'divination',
      effect: 'Sense magic within 30ft for 10 minutes',
      wizardCopyable: true,
      copyTime: '2 hours',
      copyCost: 50,
      tags: ['utility', 'ritual']
    },
    {
      id: 'scroll-mage-armor',
      name: 'Scroll of Mage Armor',
      price: 75,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 1,
      school: 'abjuration',
      effect: 'AC becomes 13 + DEX for 8 hours',
      wizardCopyable: true,
      copyTime: '2 hours',
      copyCost: 50,
      tags: ['defense', 'buff']
    },
    {
      id: 'scroll-sleep',
      name: 'Scroll of Sleep',
      price: 75,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 1,
      school: 'enchantment',
      effect: '5d8 HP of creatures fall asleep',
      wizardCopyable: true,
      copyTime: '2 hours',
      copyCost: 50,
      tags: ['control']
    },
    {
      id: 'scroll-identify',
      name: 'Scroll of Identify',
      price: 60,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 1,
      school: 'divination',
      effect: 'Learn properties of magic item',
      wizardCopyable: true,
      copyTime: '2 hours',
      copyCost: 50,
      tags: ['utility', 'ritual']
    },
    {
      id: 'scroll-charm-person',
      name: 'Scroll of Charm Person',
      price: 75,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 1,
      school: 'enchantment',
      effect: 'Charm humanoid, WIS save',
      wizardCopyable: true,
      copyTime: '2 hours',
      copyCost: 50,
      tags: ['control', 'social']
    },
    {
      id: 'scroll-burning-hands',
      name: 'Scroll of Burning Hands',
      price: 75,
      icon: '📜',
      type: 'scroll',
      rarity: 'common',
      spellLevel: 1,
      school: 'evocation',
      effect: '3d6 fire damage, 15ft cone',
      wizardCopyable: true,
      copyTime: '2 hours',
      copyCost: 50,
      tags: ['damage', 'fire', 'aoe']
    }
  ],

  // Level 2 Scrolls (Wave 2+)
  level2: [
    {
      id: 'scroll-misty-step-t',
      name: 'Scroll of Misty Step',
      price: 150,
      icon: '📜',
      type: 'scroll',
      rarity: 'uncommon',
      spellLevel: 2,
      school: 'conjuration',
      minWave: 2,
      effect: 'Teleport 30ft as bonus action',
      wizardCopyable: true,
      copyTime: '4 hours',
      copyCost: 100,
      tags: ['mobility']
    },
    {
      id: 'scroll-invisibility-t',
      name: 'Scroll of Invisibility',
      price: 200,
      icon: '📜',
      type: 'scroll',
      rarity: 'uncommon',
      spellLevel: 2,
      school: 'illusion',
      minWave: 2,
      effect: 'Invisible for 1 hour',
      wizardCopyable: true,
      copyTime: '4 hours',
      copyCost: 100,
      tags: ['utility', 'stealth']
    },
    {
      id: 'scroll-mirror-image',
      name: 'Scroll of Mirror Image',
      price: 175,
      icon: '📜',
      type: 'scroll',
      rarity: 'uncommon',
      spellLevel: 2,
      school: 'illusion',
      minWave: 2,
      effect: '3 duplicates, absorb attacks',
      wizardCopyable: true,
      copyTime: '4 hours',
      copyCost: 100,
      tags: ['defense']
    },
    {
      id: 'scroll-hold-person-t',
      name: 'Scroll of Hold Person',
      price: 200,
      icon: '📜',
      type: 'scroll',
      rarity: 'uncommon',
      spellLevel: 2,
      school: 'enchantment',
      minWave: 2,
      effect: 'Paralyze humanoid, WIS save',
      wizardCopyable: true,
      copyTime: '4 hours',
      copyCost: 100,
      tags: ['control']
    },
    {
      id: 'scroll-scorching-ray-t',
      name: 'Scroll of Scorching Ray',
      price: 200,
      icon: '📜',
      type: 'scroll',
      rarity: 'uncommon',
      spellLevel: 2,
      school: 'evocation',
      minWave: 2,
      effect: '3 rays, 2d6 fire each',
      wizardCopyable: true,
      copyTime: '4 hours',
      copyCost: 100,
      tags: ['damage', 'fire']
    },
    {
      id: 'scroll-web-t',
      name: 'Scroll of Web',
      price: 200,
      icon: '📜',
      type: 'scroll',
      rarity: 'uncommon',
      spellLevel: 2,
      school: 'conjuration',
      minWave: 2,
      effect: '20ft cube, restrain creatures',
      wizardCopyable: true,
      copyTime: '4 hours',
      copyCost: 100,
      tags: ['control', 'aoe']
    },
    {
      id: 'scroll-knock',
      name: 'Scroll of Knock',
      price: 175,
      icon: '📜',
      type: 'scroll',
      rarity: 'uncommon',
      spellLevel: 2,
      school: 'transmutation',
      minWave: 2,
      effect: 'Open locked object (loud)',
      wizardCopyable: true,
      copyTime: '4 hours',
      copyCost: 100,
      tags: ['utility']
    },
    {
      id: 'scroll-shatter',
      name: 'Scroll of Shatter',
      price: 200,
      icon: '📜',
      type: 'scroll',
      rarity: 'uncommon',
      spellLevel: 2,
      school: 'evocation',
      minWave: 2,
      effect: '3d8 thunder, 10ft radius',
      wizardCopyable: true,
      copyTime: '4 hours',
      copyCost: 100,
      tags: ['damage', 'thunder', 'aoe']
    }
  ],

  // Level 3 Scrolls (Wave 4+)
  level3: [
    {
      id: 'scroll-fireball-t',
      name: 'Scroll of Fireball',
      price: 400,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 3,
      school: 'evocation',
      minWave: 4,
      limited: true,
      effect: '8d6 fire, 20ft radius',
      wizardCopyable: true,
      copyTime: '6 hours',
      copyCost: 150,
      tags: ['damage', 'fire', 'aoe']
    },
    {
      id: 'scroll-lightning-bolt-t',
      name: 'Scroll of Lightning Bolt',
      price: 400,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 3,
      school: 'evocation',
      minWave: 4,
      limited: true,
      effect: '8d6 lightning, 100ft line',
      wizardCopyable: true,
      copyTime: '6 hours',
      copyCost: 150,
      tags: ['damage', 'lightning', 'aoe']
    },
    {
      id: 'scroll-counterspell-t',
      name: 'Scroll of Counterspell',
      price: 400,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 3,
      school: 'abjuration',
      minWave: 4,
      limited: true,
      effect: 'Cancel spell 3rd level or lower',
      wizardCopyable: true,
      copyTime: '6 hours',
      copyCost: 150,
      tags: ['control', 'reaction']
    },
    {
      id: 'scroll-dispel-magic',
      name: 'Scroll of Dispel Magic',
      price: 350,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 3,
      school: 'abjuration',
      minWave: 4,
      limited: true,
      effect: 'End spell effects on target',
      wizardCopyable: true,
      copyTime: '6 hours',
      copyCost: 150,
      tags: ['utility', 'control']
    },
    {
      id: 'scroll-fly',
      name: 'Scroll of Fly',
      price: 400,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 3,
      school: 'transmutation',
      minWave: 4,
      limited: true,
      effect: 'Flying speed 60ft for 10 minutes',
      wizardCopyable: true,
      copyTime: '6 hours',
      copyCost: 150,
      tags: ['mobility', 'buff']
    },
    {
      id: 'scroll-haste-t',
      name: 'Scroll of Haste',
      price: 450,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 3,
      school: 'transmutation',
      minWave: 4,
      limited: true,
      effect: 'Double speed, +2 AC, extra action',
      wizardCopyable: true,
      copyTime: '6 hours',
      copyCost: 150,
      tags: ['buff']
    },
    {
      id: 'scroll-slow',
      name: 'Scroll of Slow',
      price: 350,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 3,
      school: 'transmutation',
      minWave: 4,
      limited: true,
      effect: 'Halve speed, -2 AC, limited actions',
      wizardCopyable: true,
      copyTime: '6 hours',
      copyCost: 150,
      tags: ['control', 'debuff']
    }
  ],

  // Level 4 Scrolls (Wave 6+)
  level4: [
    {
      id: 'scroll-dimension-door-t',
      name: 'Scroll of Dimension Door',
      price: 600,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 4,
      school: 'conjuration',
      minWave: 6,
      limited: true,
      effect: 'Teleport up to 500ft',
      wizardCopyable: true,
      copyTime: '8 hours',
      copyCost: 200,
      tags: ['mobility']
    },
    {
      id: 'scroll-greater-invisibility',
      name: 'Scroll of Greater Invisibility',
      price: 650,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 4,
      school: 'illusion',
      minWave: 6,
      limited: true,
      effect: 'Invisible even while attacking',
      wizardCopyable: true,
      copyTime: '8 hours',
      copyCost: 200,
      tags: ['utility', 'stealth', 'buff']
    },
    {
      id: 'scroll-polymorph',
      name: 'Scroll of Polymorph',
      price: 700,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 4,
      school: 'transmutation',
      minWave: 6,
      limited: true,
      effect: 'Transform creature into beast',
      wizardCopyable: true,
      copyTime: '8 hours',
      copyCost: 200,
      tags: ['control', 'buff']
    },
    {
      id: 'scroll-banishment',
      name: 'Scroll of Banishment',
      price: 650,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 4,
      school: 'abjuration',
      minWave: 6,
      limited: true,
      effect: 'Send creature to another plane',
      wizardCopyable: true,
      copyTime: '8 hours',
      copyCost: 200,
      tags: ['control']
    },
    {
      id: 'scroll-ice-storm',
      name: 'Scroll of Ice Storm',
      price: 600,
      icon: '📜',
      type: 'scroll',
      rarity: 'rare',
      spellLevel: 4,
      school: 'evocation',
      minWave: 6,
      limited: true,
      effect: '2d8 bludgeoning + 4d6 cold, 20ft radius',
      wizardCopyable: true,
      copyTime: '8 hours',
      copyCost: 200,
      tags: ['damage', 'cold', 'aoe']
    }
  ],

  // Level 5 Scrolls (Wave 8+, Very Rare)
  level5: [
    {
      id: 'scroll-cone-of-cold',
      name: 'Scroll of Cone of Cold',
      price: 900,
      icon: '📜',
      type: 'scroll',
      rarity: 'veryRare',
      spellLevel: 5,
      school: 'evocation',
      minWave: 8,
      limited: true,
      effect: '8d8 cold damage, 60ft cone',
      wizardCopyable: true,
      copyTime: '10 hours',
      copyCost: 250,
      tags: ['damage', 'cold', 'aoe']
    },
    {
      id: 'scroll-wall-of-force',
      name: 'Scroll of Wall of Force',
      price: 1000,
      icon: '📜',
      type: 'scroll',
      rarity: 'veryRare',
      spellLevel: 5,
      school: 'evocation',
      minWave: 8,
      limited: true,
      effect: 'Invisible, impassable wall',
      wizardCopyable: true,
      copyTime: '10 hours',
      copyCost: 250,
      tags: ['control', 'defense']
    },
    {
      id: 'scroll-dominate-person',
      name: 'Scroll of Dominate Person',
      price: 950,
      icon: '📜',
      type: 'scroll',
      rarity: 'veryRare',
      spellLevel: 5,
      school: 'enchantment',
      minWave: 8,
      limited: true,
      effect: 'Control humanoid, WIS save',
      wizardCopyable: true,
      copyTime: '10 hours',
      copyCost: 250,
      tags: ['control']
    },
    {
      id: 'scroll-cloudkill',
      name: 'Scroll of Cloudkill',
      price: 850,
      icon: '📜',
      type: 'scroll',
      rarity: 'veryRare',
      spellLevel: 5,
      school: 'conjuration',
      minWave: 8,
      limited: true,
      effect: '5d8 poison, 20ft radius cloud',
      wizardCopyable: true,
      copyTime: '10 hours',
      copyCost: 250,
      tags: ['damage', 'poison', 'aoe']
    }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get merchant data by ID
 * @param {string} merchantId - The merchant ID
 * @returns {Object|null} Merchant data or null
 */
export const getMerchant = (merchantId) => {
  return MERCHANTS[merchantId] || null;
};

/**
 * Get all merchants as an array
 * @returns {Array} Array of all merchant objects
 */
export const getAllMerchants = () => {
  return Object.values(MERCHANTS);
};

/**
 * Get the item pool for a specific merchant type
 * @param {string} merchantId - The merchant ID
 * @returns {Object|null} Item pool or null
 */
export const getMerchantPool = (merchantId) => {
  switch (merchantId) {
    case 'zyraxis':
      return ALCHEMY_ITEMS;
    case 'velindra':
      return MAGIC_ITEMS;
    case 'brom':
      return GENERAL_ITEMS;
    case 'thalor':
      return SCROLL_ITEMS;
    default:
      return null;
  }
};

/**
 * Get the affiliated faction for a merchant
 * @param {string} merchantId - The merchant ID
 * @returns {string|null} Faction ID or null
 */
export const getMerchantFaction = (merchantId) => {
  const merchant = getMerchant(merchantId);
  return merchant?.affiliatedFaction || null;
};

/**
 * Get faction bonus items (special items unlocked at high faction standing)
 * @param {string} factionId - The faction ID
 * @param {number} wave - Current wave number
 * @returns {Array} Array of bonus items
 */
export const getFactionBonusItems = (factionId, wave) => {
  const bonusItems = {
    'consortium-deep-bloom': [
      {
        id: 'potion-invisibility',
        name: 'Potion of Invisibility',
        price: 500,
        icon: '👻',
        type: 'consumable',
        rarity: 'rare',
        effect: 'Invisible for 1 hour or until attack/cast',
        tags: ['utility', 'stealth'],
        factionBonus: true
      }
    ],
    'house-xilraen': [
      {
        id: 'scroll-dimension-door',
        name: 'Scroll of Dimension Door',
        price: 600,
        icon: '📜',
        type: 'scroll',
        rarity: 'rare',
        spellLevel: 4,
        effect: 'Teleport up to 500ft',
        tags: ['mobility'],
        factionBonus: true
      }
    ],
    'gloomforged-syndicate': [
      {
        id: 'adamantine-armor-chain',
        name: 'Adamantine Chain Shirt',
        price: 700,
        icon: '⛓️',
        type: 'armor',
        rarity: 'rare',
        ac: 13,
        acType: 'medium',
        maxDex: 2,
        effect: 'Critical hits become normal hits',
        tags: ['defense'],
        factionBonus: true
      }
    ]
  };
  
  return bonusItems[factionId] || [];
};

/**
 * Get rarity color class
 * @param {string} rarity - Item rarity
 * @returns {string} CSS class name
 */
export const getRarityClass = (rarity) => {
  switch (rarity) {
    case 'common': return 'rarity-common';
    case 'uncommon': return 'rarity-uncommon';
    case 'rare': return 'rarity-rare';
    case 'veryRare': return 'rarity-very-rare';
    case 'legendary': return 'rarity-legendary';
    default: return 'rarity-common';
  }
};

/**
 * Format price with gold icon
 * @param {number} price - Price in gold
 * @returns {string} Formatted price string
 */
export const formatPrice = (price) => {
  return `${price} gp`;
};

export default {
  MERCHANTS,
  ALCHEMY_ITEMS,
  MAGIC_ITEMS,
  GENERAL_ITEMS,
  getMerchant,
  getAllMerchants,
  getMerchantPool,
  getMerchantFaction,
  getFactionBonusItems,
  getRarityClass,
  formatPrice
};
