/**
 * gauntletMerchantItems.js
 * Complete item definitions for Gauntlet mode merchants
 * Items include skill bonuses and crowd favor bonuses
 */

// ============================================================================
// RARITY TIERS & APPEARANCE CHANCES
// ============================================================================

export const RARITY_CONFIG = {
  common: {
    name: 'Common',
    color: '#9d9d9d',
    appearanceChance: 0.80, // 80%
    priceMultiplier: 1.0
  },
  uncommon: {
    name: 'Uncommon',
    color: '#1eff00',
    appearanceChance: 0.50, // 50%
    priceMultiplier: 1.5
  },
  rare: {
    name: 'Rare',
    color: '#0070dd',
    appearanceChance: 0.20, // 20%
    priceMultiplier: 2.5
  },
  veryRare: {
    name: 'Very Rare',
    color: '#a335ee',
    appearanceChance: 0.10, // 10%
    priceMultiplier: 4.0
  },
  epic: {
    name: 'Epic',
    color: '#ff8000',
    appearanceChance: 0.05, // 5%
    priceMultiplier: 6.0
  },
  legendary: {
    name: 'Legendary',
    color: '#e6cc80',
    appearanceChance: 0.02, // 2%
    priceMultiplier: 10.0
  },
  mythic: {
    name: 'Mythic',
    color: '#ff4040',
    appearanceChance: 0.01, // 1%
    priceMultiplier: 15.0
  }
};

// All D&D 5e skills
export const SKILLS = {
  // STR
  athletics: { name: 'Athletics', ability: 'strength' },
  // DEX
  acrobatics: { name: 'Acrobatics', ability: 'dexterity' },
  sleightOfHand: { name: 'Sleight of Hand', ability: 'dexterity' },
  stealth: { name: 'Stealth', ability: 'dexterity' },
  // INT
  arcana: { name: 'Arcana', ability: 'intelligence' },
  history: { name: 'History', ability: 'intelligence' },
  investigation: { name: 'Investigation', ability: 'intelligence' },
  nature: { name: 'Nature', ability: 'intelligence' },
  religion: { name: 'Religion', ability: 'intelligence' },
  // WIS
  animalHandling: { name: 'Animal Handling', ability: 'wisdom' },
  insight: { name: 'Insight', ability: 'wisdom' },
  medicine: { name: 'Medicine', ability: 'wisdom' },
  perception: { name: 'Perception', ability: 'wisdom' },
  survival: { name: 'Survival', ability: 'wisdom' },
  // CHA
  deception: { name: 'Deception', ability: 'charisma' },
  intimidation: { name: 'Intimidation', ability: 'charisma' },
  performance: { name: 'Performance', ability: 'charisma' },
  persuasion: { name: 'Persuasion', ability: 'charisma' }
};

// Equipment slot types
export const EQUIPMENT_SLOTS = {
  head: 'head',
  necklace: 'necklace',
  cloak: 'cloak',
  body: 'body',
  main_hand: 'main_hand',
  off_hand: 'off_hand',
  bracers: 'bracers',
  feet: 'feet',
  ring: 'ring' // Can be ring1 or ring2
};

// Max favor bonus from all equipment combined
export const MAX_FAVOR_BONUS = 25;

// ============================================================================
// ZYRAXIS THE BREWER - ALCHEMY ITEMS (Consumables & Temp Buffs)
// ============================================================================

export const ZYRAXIS_ITEMS = {
  // ===== COMMON (80% chance) =====
  common: [
    // Healing Potions
    {
      id: 'potion-healing',
      name: 'Potion of Healing',
      type: 'consumable',
      subtype: 'potion',
      icon: '🧪',
      rarity: 'common',
      price: 50,
      description: 'Restores 2d4+2 HP when consumed.',
      effect: { type: 'heal', dice: '2d4+2' },
      tags: ['healing', 'combat']
    },
    {
      id: 'antitoxin',
      name: 'Antitoxin',
      type: 'consumable',
      subtype: 'potion',
      icon: '💊',
      rarity: 'common',
      price: 50,
      description: 'Grants advantage on saving throws against poison for 1 hour.',
      effect: { type: 'buff', condition: 'poison_resistance', duration: '1 hour' },
      tags: ['utility', 'defense']
    },
    {
      id: 'acid-vial',
      name: 'Acid Vial',
      type: 'consumable',
      subtype: 'throwable',
      icon: '🧫',
      rarity: 'common',
      price: 25,
      description: 'Thrown weapon. 2d6 acid damage on hit.',
      effect: { type: 'damage', dice: '2d6', damageType: 'acid', range: 20 },
      tags: ['damage', 'ranged']
    },
    {
      id: 'alchemist-fire',
      name: "Alchemist's Fire",
      type: 'consumable',
      subtype: 'throwable',
      icon: '🔥',
      rarity: 'common',
      price: 50,
      description: 'Creates fire on impact. 1d4 fire damage per turn.',
      effect: { type: 'damage', dice: '1d4', damageType: 'fire', duration: 'until extinguished' },
      tags: ['damage', 'fire', 'dot']
    },
    {
      id: 'oil-flask',
      name: 'Oil Flask',
      type: 'consumable',
      subtype: 'utility',
      icon: '🛢️',
      rarity: 'common',
      price: 10,
      description: 'Covers a 5ft area. Flammable.',
      effect: { type: 'utility', area: 5 },
      tags: ['utility', 'fire']
    },
    // Temporary Skill Potions (Common)
    {
      id: 'elixir-minor-strength',
      name: 'Elixir of Minor Strength',
      type: 'consumable',
      subtype: 'elixir',
      icon: '💪',
      rarity: 'common',
      price: 75,
      description: '+1 Athletics for one combat encounter.',
      effect: { type: 'skill_buff', skills: { athletics: 1 }, duration: '1 combat' },
      tags: ['buff', 'skill']
    },
    {
      id: 'elixir-minor-agility',
      name: 'Elixir of Minor Agility',
      type: 'consumable',
      subtype: 'elixir',
      icon: '🏃',
      rarity: 'common',
      price: 75,
      description: '+1 Acrobatics for one combat encounter.',
      effect: { type: 'skill_buff', skills: { acrobatics: 1 }, duration: '1 combat' },
      tags: ['buff', 'skill']
    },
    {
      id: 'elixir-minor-charm',
      name: 'Elixir of Minor Charm',
      type: 'consumable',
      subtype: 'elixir',
      icon: '💕',
      rarity: 'common',
      price: 75,
      description: '+1 Persuasion for one combat encounter.',
      effect: { type: 'skill_buff', skills: { persuasion: 1 }, duration: '1 combat' },
      tags: ['buff', 'skill']
    },
    // Favor Elixirs (Common)
    {
      id: 'crowd-tonic',
      name: 'Crowd-Pleaser Tonic',
      type: 'consumable',
      subtype: 'elixir',
      icon: '🏟️',
      rarity: 'common',
      price: 60,
      description: '+2 starting crowd favor next combat.',
      effect: { type: 'favor_buff', favorBonus: 2 },
      favorBonus: 2,
      tags: ['favor', 'buff']
    }
  ],

  // ===== UNCOMMON (50% chance) =====
  uncommon: [
    {
      id: 'potion-greater-healing',
      name: 'Potion of Greater Healing',
      type: 'consumable',
      subtype: 'potion',
      icon: '🧪',
      rarity: 'uncommon',
      price: 150,
      description: 'Restores 4d4+4 HP when consumed.',
      effect: { type: 'heal', dice: '4d4+4' },
      minWave: 2,
      tags: ['healing', 'combat']
    },
    {
      id: 'potion-heroism',
      name: 'Potion of Heroism',
      type: 'consumable',
      subtype: 'potion',
      icon: '⚔️',
      rarity: 'uncommon',
      price: 180,
      description: '10 temp HP and Bless effect for 1 hour.',
      effect: { type: 'buff', tempHP: 10, bless: true, duration: '1 hour' },
      minWave: 2,
      tags: ['buff', 'combat']
    },
    {
      id: 'potion-climbing',
      name: 'Potion of Climbing',
      type: 'consumable',
      subtype: 'potion',
      icon: '🧗',
      rarity: 'uncommon',
      price: 75,
      description: 'Climbing speed equal to walking speed for 1 hour.',
      effect: { type: 'buff', climbing: true, duration: '1 hour' },
      tags: ['utility', 'movement']
    },
    {
      id: 'basic-poison',
      name: 'Basic Poison Vial',
      type: 'consumable',
      subtype: 'poison',
      icon: '☠️',
      rarity: 'uncommon',
      price: 100,
      description: 'Coat weapon. DC 10 CON or 1d4 poison damage.',
      effect: { type: 'poison', dc: 10, dice: '1d4' },
      minWave: 2,
      tags: ['damage', 'poison']
    },
    // Enhanced Skill Elixirs
    {
      id: 'elixir-strength',
      name: 'Elixir of Strength',
      type: 'consumable',
      subtype: 'elixir',
      icon: '💪',
      rarity: 'uncommon',
      price: 150,
      description: '+2 Athletics for one combat encounter.',
      effect: { type: 'skill_buff', skills: { athletics: 2 }, duration: '1 combat' },
      tags: ['buff', 'skill']
    },
    {
      id: 'elixir-agility',
      name: 'Elixir of Agility',
      type: 'consumable',
      subtype: 'elixir',
      icon: '🏃',
      rarity: 'uncommon',
      price: 150,
      description: '+2 Acrobatics for one combat encounter.',
      effect: { type: 'skill_buff', skills: { acrobatics: 2 }, duration: '1 combat' },
      tags: ['buff', 'skill']
    },
    {
      id: 'elixir-shadows',
      name: 'Elixir of Shadows',
      type: 'consumable',
      subtype: 'elixir',
      icon: '🌑',
      rarity: 'uncommon',
      price: 150,
      description: '+2 Stealth for one combat encounter.',
      effect: { type: 'skill_buff', skills: { stealth: 2 }, duration: '1 combat' },
      tags: ['buff', 'skill']
    },
    {
      id: 'elixir-insight',
      name: 'Elixir of Insight',
      type: 'consumable',
      subtype: 'elixir',
      icon: '👁️',
      rarity: 'uncommon',
      price: 150,
      description: '+2 Insight for one combat encounter.',
      effect: { type: 'skill_buff', skills: { insight: 2 }, duration: '1 combat' },
      tags: ['buff', 'skill']
    },
    // Favor Elixirs
    {
      id: 'gladiator-draught',
      name: "Gladiator's Draught",
      type: 'consumable',
      subtype: 'elixir',
      icon: '🏟️',
      rarity: 'uncommon',
      price: 125,
      description: '+5 starting crowd favor next combat.',
      effect: { type: 'favor_buff', favorBonus: 5 },
      favorBonus: 5,
      tags: ['favor', 'buff']
    }
  ],

  // ===== RARE (20% chance) =====
  rare: [
    {
      id: 'potion-superior-healing',
      name: 'Potion of Superior Healing',
      type: 'consumable',
      subtype: 'potion',
      icon: '🧪',
      rarity: 'rare',
      price: 450,
      description: 'Restores 8d4+8 HP when consumed.',
      effect: { type: 'heal', dice: '8d4+8' },
      minWave: 4,
      limited: true,
      tags: ['healing', 'combat']
    },
    {
      id: 'potion-fire-breath',
      name: 'Potion of Fire Breath',
      type: 'consumable',
      subtype: 'potion',
      icon: '🐉',
      rarity: 'rare',
      price: 250,
      description: 'Exhale fire for 4d6 damage, 3 uses.',
      effect: { type: 'damage', dice: '4d6', damageType: 'fire', uses: 3 },
      minWave: 4,
      limited: true,
      tags: ['damage', 'fire', 'combat']
    },
    {
      id: 'potion-resistance',
      name: 'Potion of Resistance',
      type: 'consumable',
      subtype: 'potion',
      icon: '🛡️',
      rarity: 'rare',
      price: 300,
      description: 'Resistance to one damage type for 1 hour.',
      effect: { type: 'resistance', duration: '1 hour' },
      minWave: 4,
      tags: ['defense', 'combat']
    },
    {
      id: 'drow-poison',
      name: 'Drow Poison',
      type: 'consumable',
      subtype: 'poison',
      icon: '🕷️',
      rarity: 'rare',
      price: 200,
      description: 'DC 13 CON or unconscious for 1 hour.',
      effect: { type: 'poison', dc: 13, unconscious: true },
      minWave: 4,
      limited: true,
      tags: ['poison', 'control']
    },
    // Multi-skill Elixirs
    {
      id: 'elixir-cunning',
      name: 'Elixir of Cunning',
      type: 'consumable',
      subtype: 'elixir',
      icon: '🦊',
      rarity: 'rare',
      price: 350,
      description: '+2 Stealth, +1 Deception for one combat.',
      effect: { type: 'skill_buff', skills: { stealth: 2, deception: 1 }, duration: '1 combat' },
      tags: ['buff', 'skill']
    },
    {
      id: 'elixir-scholars-mind',
      name: "Scholar's Mind Elixir",
      type: 'consumable',
      subtype: 'elixir',
      icon: '📚',
      rarity: 'rare',
      price: 350,
      description: '+2 Arcana, +1 Investigation for one combat.',
      effect: { type: 'skill_buff', skills: { arcana: 2, investigation: 1 }, duration: '1 combat' },
      tags: ['buff', 'skill']
    },
    // Favor Elixirs
    {
      id: 'champions-vigor',
      name: "Champion's Vigor",
      type: 'consumable',
      subtype: 'elixir',
      icon: '🏆',
      rarity: 'rare',
      price: 400,
      description: '+8 starting crowd favor next combat.',
      effect: { type: 'favor_buff', favorBonus: 8 },
      favorBonus: 8,
      tags: ['favor', 'buff']
    }
  ],

  // ===== VERY RARE (10% chance) =====
  veryRare: [
    {
      id: 'potion-supreme-healing',
      name: 'Potion of Supreme Healing',
      type: 'consumable',
      subtype: 'potion',
      icon: '🧪',
      rarity: 'veryRare',
      price: 1350,
      description: 'Restores 10d4+20 HP when consumed.',
      effect: { type: 'heal', dice: '10d4+20' },
      minWave: 6,
      limited: true,
      tags: ['healing', 'combat']
    },
    {
      id: 'potion-speed',
      name: 'Potion of Speed',
      type: 'consumable',
      subtype: 'potion',
      icon: '⚡',
      rarity: 'veryRare',
      price: 800,
      description: 'Haste effect for 1 minute.',
      effect: { type: 'buff', haste: true, duration: '1 minute' },
      minWave: 5,
      limited: true,
      tags: ['buff', 'combat']
    },
    {
      id: 'potion-invulnerability',
      name: 'Potion of Invulnerability',
      type: 'consumable',
      subtype: 'potion',
      icon: '🛡️',
      rarity: 'veryRare',
      price: 1200,
      description: 'Resistance to all damage for 1 minute.',
      effect: { type: 'resistance', all: true, duration: '1 minute' },
      minWave: 6,
      limited: true,
      tags: ['defense', 'combat']
    },
    // Master Skill Elixirs
    {
      id: 'elixir-master-performer',
      name: 'Elixir of the Master Performer',
      type: 'consumable',
      subtype: 'elixir',
      icon: '🎭',
      rarity: 'veryRare',
      price: 650,
      description: '+3 Performance, +1 Persuasion for one combat.',
      effect: { type: 'skill_buff', skills: { performance: 3, persuasion: 1 }, duration: '1 combat' },
      minWave: 5,
      tags: ['buff', 'skill']
    },
    {
      id: 'elixir-perfect-spy',
      name: 'Elixir of the Perfect Spy',
      type: 'consumable',
      subtype: 'elixir',
      icon: '🕵️',
      rarity: 'veryRare',
      price: 650,
      description: '+2 Stealth, +2 Perception for one combat.',
      effect: { type: 'skill_buff', skills: { stealth: 2, perception: 2 }, duration: '1 combat' },
      minWave: 5,
      tags: ['buff', 'skill']
    },
    // Favor Elixirs
    {
      id: 'arena-legends-brew',
      name: "Arena Legend's Brew",
      type: 'consumable',
      subtype: 'elixir',
      icon: '🏟️',
      rarity: 'veryRare',
      price: 800,
      description: '+12 starting crowd favor next combat.',
      effect: { type: 'favor_buff', favorBonus: 12 },
      favorBonus: 12,
      minWave: 5,
      tags: ['favor', 'buff']
    }
  ],

  // ===== EPIC (5% chance) =====
  epic: [
    {
      id: 'elixir-ultimate-warrior',
      name: 'Elixir of the Ultimate Warrior',
      type: 'consumable',
      subtype: 'elixir',
      icon: '⚔️',
      rarity: 'epic',
      price: 1500,
      description: '+3 Athletics, +2 Intimidation for one combat.',
      effect: { type: 'skill_buff', skills: { athletics: 3, intimidation: 2 }, duration: '1 combat' },
      minWave: 6,
      limited: true,
      tags: ['buff', 'skill']
    },
    {
      id: 'elixir-supreme-charm',
      name: 'Elixir of Supreme Charm',
      type: 'consumable',
      subtype: 'elixir',
      icon: '💫',
      rarity: 'epic',
      price: 1500,
      description: '+3 Persuasion, +2 Deception for one combat.',
      effect: { type: 'skill_buff', skills: { persuasion: 3, deception: 2 }, duration: '1 combat' },
      minWave: 6,
      limited: true,
      tags: ['buff', 'skill']
    },
    {
      id: 'crowd-master-essence',
      name: "Crowd Master's Essence",
      type: 'consumable',
      subtype: 'elixir',
      icon: '🏆',
      rarity: 'epic',
      price: 1800,
      description: '+18 starting crowd favor next combat.',
      effect: { type: 'favor_buff', favorBonus: 18 },
      favorBonus: 18,
      minWave: 6,
      limited: true,
      tags: ['favor', 'buff']
    }
  ],

  // ===== LEGENDARY (2% chance) =====
  legendary: [
    {
      id: 'elixir-godlike-prowess',
      name: 'Elixir of Godlike Prowess',
      type: 'consumable',
      subtype: 'elixir',
      icon: '⚡',
      rarity: 'legendary',
      price: 4000,
      description: '+3 to two skills of choice for one combat.',
      effect: { type: 'skill_buff', skills: { choice: 3, choiceCount: 2 }, duration: '1 combat' },
      minWave: 8,
      limited: true,
      tags: ['buff', 'skill']
    },
    {
      id: 'arena-kings-draught',
      name: "Arena King's Draught",
      type: 'consumable',
      subtype: 'elixir',
      icon: '👑',
      rarity: 'legendary',
      price: 5000,
      description: '+25 starting crowd favor (cap) next combat.',
      effect: { type: 'favor_buff', favorBonus: 25 },
      favorBonus: 25,
      minWave: 8,
      limited: true,
      tags: ['favor', 'buff']
    }
  ],

  // ===== MYTHIC (1% chance) =====
  mythic: [
    {
      id: 'elixir-perfection',
      name: 'Elixir of Absolute Perfection',
      type: 'consumable',
      subtype: 'elixir',
      icon: '✨',
      rarity: 'mythic',
      price: 10000,
      description: '+2 to ALL skills for one combat. Legendary.',
      effect: { type: 'skill_buff', skills: { all: 2 }, duration: '1 combat' },
      minWave: 10,
      limited: true,
      tags: ['buff', 'skill', 'ultimate']
    }
  ]
};

// ============================================================================
// VELINDRA SHADOWWEAVE - MAGIC ITEMS (Permanent Equipment)
// ============================================================================

export const VELINDRA_ITEMS = {
  // ===== COMMON (80% chance) =====
  common: [
    // Rings
    {
      id: 'ring-minor-athletics',
      name: 'Ring of Minor Athleticism',
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'common',
      price: 100,
      description: 'A simple copper ring that enhances physical ability.',
      skillBonuses: { athletics: 1 },
      tags: ['skill', 'strength']
    },
    {
      id: 'ring-minor-perception',
      name: 'Ring of Keen Senses',
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'common',
      price: 100,
      description: 'A silver ring that sharpens your awareness.',
      skillBonuses: { perception: 1 },
      tags: ['skill', 'wisdom']
    },
    // Necklaces
    {
      id: 'amulet-minor-charm',
      name: 'Amulet of Minor Charm',
      type: 'equipment',
      subtype: 'necklace',
      slot: 'necklace',
      icon: '📿',
      rarity: 'common',
      price: 100,
      description: 'A simple pendant that makes you slightly more likeable.',
      skillBonuses: { persuasion: 1 },
      tags: ['skill', 'charisma']
    },
    // Scrolls
    {
      id: 'scroll-shield',
      name: 'Scroll of Shield',
      type: 'consumable',
      subtype: 'scroll',
      icon: '📜',
      rarity: 'common',
      price: 75,
      spellLevel: 1,
      description: '+5 AC as reaction, blocks Magic Missile.',
      effect: { type: 'spell', spell: 'Shield' },
      tags: ['defense', 'spell']
    },
    {
      id: 'scroll-cure-wounds',
      name: 'Scroll of Cure Wounds',
      type: 'consumable',
      subtype: 'scroll',
      icon: '📜',
      rarity: 'common',
      price: 75,
      spellLevel: 1,
      description: 'Heal 1d8 + spellcasting mod.',
      effect: { type: 'spell', spell: 'Cure Wounds' },
      tags: ['healing', 'spell']
    },
    {
      id: 'scroll-magic-missile',
      name: 'Scroll of Magic Missile',
      type: 'consumable',
      subtype: 'scroll',
      icon: '📜',
      rarity: 'common',
      price: 75,
      spellLevel: 1,
      description: '3 darts, 1d4+1 force each, auto-hit.',
      effect: { type: 'spell', spell: 'Magic Missile' },
      tags: ['damage', 'spell']
    },
    // Favor Items
    {
      id: 'pendant-crowd-favor',
      name: 'Pendant of the Crowd',
      type: 'equipment',
      subtype: 'necklace',
      slot: 'necklace',
      icon: '📿',
      rarity: 'common',
      price: 80,
      description: 'A simple token that the crowd recognizes.',
      favorBonus: 2,
      tags: ['favor']
    }
  ],

  // ===== UNCOMMON (50% chance) =====
  uncommon: [
    // Rings
    {
      id: 'ring-silver-tongue',
      name: 'Ring of the Silver Tongue',
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'uncommon',
      price: 300,
      description: 'Elegant silver ring that enhances your words.',
      skillBonuses: { persuasion: 2 },
      tags: ['skill', 'charisma']
    },
    {
      id: 'ring-shadows',
      name: 'Ring of Shadows',
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'uncommon',
      price: 300,
      description: 'Dark ring that helps you blend into darkness.',
      skillBonuses: { stealth: 2 },
      tags: ['skill', 'dexterity']
    },
    // Necklaces
    {
      id: 'amulet-insight',
      name: 'Amulet of Insight',
      type: 'equipment',
      subtype: 'necklace',
      slot: 'necklace',
      icon: '📿',
      rarity: 'uncommon',
      price: 350,
      description: 'Helps you read people and situations better.',
      skillBonuses: { insight: 2, perception: 1 },
      tags: ['skill', 'wisdom']
    },
    // Cloaks
    {
      id: 'cloak-elvenkind',
      name: 'Cloak of Elvenkind',
      type: 'equipment',
      subtype: 'cloak',
      slot: 'cloak',
      icon: '🧥',
      rarity: 'uncommon',
      price: 350,
      description: 'Grants advantage on Stealth checks.',
      skillBonuses: { stealth: 2 },
      tags: ['skill', 'dexterity']
    },
    // Bracers
    {
      id: 'bracers-archery',
      name: 'Bracers of Archery',
      type: 'equipment',
      subtype: 'bracers',
      slot: 'bracers',
      icon: '🥊',
      rarity: 'uncommon',
      price: 400,
      description: '+2 damage with longbows and shortbows.',
      effect: { type: 'damage_bonus', weapons: ['longbow', 'shortbow'], bonus: 2 },
      tags: ['combat', 'ranged']
    },
    // Boots
    {
      id: 'boots-elvenkind',
      name: 'Boots of Elvenkind',
      type: 'equipment',
      subtype: 'boots',
      slot: 'feet',
      icon: '👢',
      rarity: 'uncommon',
      price: 300,
      description: 'Your steps make no sound.',
      skillBonuses: { stealth: 2 },
      tags: ['skill', 'dexterity']
    },
    // Scrolls Level 2
    {
      id: 'scroll-hold-person',
      name: 'Scroll of Hold Person',
      type: 'consumable',
      subtype: 'scroll',
      icon: '📜',
      rarity: 'uncommon',
      price: 200,
      spellLevel: 2,
      description: 'Paralyze a humanoid, WIS save.',
      effect: { type: 'spell', spell: 'Hold Person' },
      minWave: 2,
      tags: ['control', 'spell']
    },
    {
      id: 'scroll-invisibility',
      name: 'Scroll of Invisibility',
      type: 'consumable',
      subtype: 'scroll',
      icon: '📜',
      rarity: 'uncommon',
      price: 200,
      spellLevel: 2,
      description: 'Invisible for 1 hour or until attack/cast.',
      effect: { type: 'spell', spell: 'Invisibility' },
      minWave: 2,
      tags: ['utility', 'spell']
    },
    {
      id: 'scroll-misty-step',
      name: 'Scroll of Misty Step',
      type: 'consumable',
      subtype: 'scroll',
      icon: '📜',
      rarity: 'uncommon',
      price: 150,
      spellLevel: 2,
      description: 'Teleport 30ft as bonus action.',
      effect: { type: 'spell', spell: 'Misty Step' },
      minWave: 2,
      tags: ['mobility', 'spell']
    },
    // Favor Equipment
    {
      id: 'gladiator-pendant',
      name: "Gladiator's Pendant",
      type: 'equipment',
      subtype: 'necklace',
      slot: 'necklace',
      icon: '📿',
      rarity: 'uncommon',
      price: 250,
      description: 'Mark of a recognized arena fighter.',
      favorBonus: 5,
      skillBonuses: { performance: 1 },
      tags: ['favor', 'skill']
    }
  ],

  // ===== RARE (20% chance) =====
  rare: [
    // Rings
    {
      id: 'ring-protection',
      name: 'Ring of Protection',
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'rare',
      price: 500,
      description: '+1 AC and saving throws.',
      acBonus: 1,
      savingThrowBonus: 1,
      tags: ['defense']
    },
    {
      id: 'ring-mind-shielding',
      name: 'Ring of Mind Shielding',
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'rare',
      price: 600,
      description: 'Immune to detect thoughts, +2 Insight.',
      skillBonuses: { insight: 2 },
      effect: { type: 'immunity', condition: 'detect_thoughts' },
      minWave: 3,
      tags: ['defense', 'skill']
    },
    {
      id: 'ring-persuasion',
      name: 'Ring of Eloquence',
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'rare',
      price: 650,
      description: 'Makes your words more compelling.',
      skillBonuses: { persuasion: 2, deception: 1 },
      minWave: 3,
      tags: ['skill', 'charisma']
    },
    // Necklaces
    {
      id: 'periapt-wound-closure',
      name: 'Periapt of Wound Closure',
      type: 'equipment',
      subtype: 'necklace',
      slot: 'necklace',
      icon: '📿',
      rarity: 'rare',
      price: 550,
      description: 'Stabilize automatically, double healing dice.',
      effect: { type: 'healing_bonus', multiplier: 2 },
      minWave: 3,
      tags: ['healing', 'defense']
    },
    {
      id: 'amulet-proof-detection',
      name: 'Amulet of Proof Against Detection',
      type: 'equipment',
      subtype: 'necklace',
      slot: 'necklace',
      icon: '📿',
      rarity: 'rare',
      price: 600,
      description: 'Hidden from divination magic, +2 Stealth.',
      skillBonuses: { stealth: 2 },
      effect: { type: 'immunity', condition: 'divination' },
      minWave: 3,
      tags: ['defense', 'skill']
    },
    // Cloaks
    {
      id: 'cloak-protection',
      name: 'Cloak of Protection',
      type: 'equipment',
      subtype: 'cloak',
      slot: 'cloak',
      icon: '🧥',
      rarity: 'rare',
      price: 500,
      description: '+1 AC and saving throws.',
      acBonus: 1,
      savingThrowBonus: 1,
      tags: ['defense']
    },
    {
      id: 'cloak-displacement',
      name: 'Cloak of Displacement',
      type: 'equipment',
      subtype: 'cloak',
      slot: 'cloak',
      icon: '🧥',
      rarity: 'rare',
      price: 750,
      description: 'Attacks against you have disadvantage.',
      effect: { type: 'disadvantage_against' },
      minWave: 4,
      limited: true,
      tags: ['defense']
    },
    // Headgear
    {
      id: 'circlet-intellect',
      name: 'Circlet of Intellect',
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '👑',
      rarity: 'rare',
      price: 700,
      description: 'Enhances mental acuity.',
      skillBonuses: { arcana: 2, investigation: 1 },
      minWave: 3,
      tags: ['skill', 'intelligence']
    },
    // Bracers
    {
      id: 'bracers-defense',
      name: 'Bracers of Defense',
      type: 'equipment',
      subtype: 'bracers',
      slot: 'bracers',
      icon: '🥊',
      rarity: 'rare',
      price: 600,
      description: '+2 AC when not wearing armor or shield.',
      acBonus: 2,
      condition: 'no_armor_or_shield',
      minWave: 3,
      tags: ['defense']
    },
    // Magic Weapons
    {
      id: 'weapon-plus-1-dagger',
      name: '+1 Dagger',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🗡️',
      rarity: 'rare',
      price: 500,
      description: '+1 to attack and damage rolls.',
      attackBonus: 1,
      damageBonus: 1,
      damage: '1d4',
      damageType: 'piercing',
      properties: ['finesse', 'light', 'thrown'],
      minWave: 2,
      tags: ['combat', 'melee']
    },
    {
      id: 'weapon-plus-1-longsword',
      name: '+1 Longsword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'rare',
      price: 600,
      description: '+1 to attack and damage rolls.',
      attackBonus: 1,
      damageBonus: 1,
      damage: '1d8',
      damageType: 'slashing',
      properties: ['versatile'],
      minWave: 3,
      tags: ['combat', 'melee']
    },
    // Scrolls Level 3
    {
      id: 'scroll-fireball',
      name: 'Scroll of Fireball',
      type: 'consumable',
      subtype: 'scroll',
      icon: '📜',
      rarity: 'rare',
      price: 400,
      spellLevel: 3,
      description: '8d6 fire damage, 20ft radius.',
      effect: { type: 'spell', spell: 'Fireball' },
      minWave: 4,
      limited: true,
      tags: ['damage', 'aoe', 'spell']
    },
    {
      id: 'scroll-counterspell',
      name: 'Scroll of Counterspell',
      type: 'consumable',
      subtype: 'scroll',
      icon: '📜',
      rarity: 'rare',
      price: 400,
      spellLevel: 3,
      description: 'Cancel spell of 3rd level or lower.',
      effect: { type: 'spell', spell: 'Counterspell' },
      minWave: 4,
      limited: true,
      tags: ['control', 'spell']
    },
    {
      id: 'scroll-haste',
      name: 'Scroll of Haste',
      type: 'consumable',
      subtype: 'scroll',
      icon: '📜',
      rarity: 'rare',
      price: 450,
      spellLevel: 3,
      description: 'Double speed, +2 AC, extra action.',
      effect: { type: 'spell', spell: 'Haste' },
      minWave: 4,
      limited: true,
      tags: ['buff', 'spell']
    },
    // Favor Equipment
    {
      id: 'champions-cloak',
      name: "Champion's Cloak",
      type: 'equipment',
      subtype: 'cloak',
      slot: 'cloak',
      icon: '🧥',
      rarity: 'rare',
      price: 550,
      description: 'Worn by recognized arena champions.',
      favorBonus: 8,
      skillBonuses: { performance: 1 },
      minWave: 3,
      tags: ['favor', 'skill']
    }
  ],

  // ===== VERY RARE (10% chance) =====
  veryRare: [
    // Rings
    {
      id: 'ring-spell-storing',
      name: 'Ring of Spell Storing',
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'veryRare',
      price: 1200,
      description: 'Store up to 5 levels of spells.',
      effect: { type: 'spell_storage', levels: 5 },
      minWave: 5,
      limited: true,
      tags: ['magic', 'utility']
    },
    {
      id: 'ring-master-negotiator',
      name: "Ring of the Master Negotiator",
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'veryRare',
      price: 1100,
      description: 'For those who always get what they want.',
      skillBonuses: { persuasion: 2, insight: 2 },
      minWave: 5,
      tags: ['skill', 'charisma', 'wisdom']
    },
    // Necklaces
    {
      id: 'amulet-health',
      name: 'Amulet of Health',
      type: 'equipment',
      subtype: 'necklace',
      slot: 'necklace',
      icon: '📿',
      rarity: 'veryRare',
      price: 1000,
      description: 'Your Constitution score becomes 19.',
      effect: { type: 'set_ability', ability: 'constitution', value: 19 },
      minWave: 5,
      limited: true,
      tags: ['stat', 'defense']
    },
    // Cloaks
    {
      id: 'cloak-bat',
      name: 'Cloak of the Bat',
      type: 'equipment',
      subtype: 'cloak',
      slot: 'cloak',
      icon: '🧥',
      rarity: 'veryRare',
      price: 900,
      description: 'Advantage on Stealth, can fly in dim light.',
      skillBonuses: { stealth: 3 },
      effect: { type: 'flight', condition: 'dim_light' },
      minWave: 5,
      limited: true,
      tags: ['skill', 'movement']
    },
    // Headgear
    {
      id: 'helm-telepathy',
      name: 'Helm of Telepathy',
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '⛑️',
      rarity: 'veryRare',
      price: 950,
      description: 'Cast detect thoughts and communicate telepathically.',
      skillBonuses: { insight: 2, perception: 1 },
      effect: { type: 'telepathy', range: 30 },
      minWave: 5,
      tags: ['skill', 'utility']
    },
    {
      id: 'arena-champions-helm',
      name: "Arena Champion's Helm",
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '⛑️',
      rarity: 'veryRare',
      price: 1100,
      description: 'Worn only by the greatest arena fighters.',
      favorBonus: 12,
      skillBonuses: { intimidation: 2 },
      minWave: 5,
      tags: ['favor', 'skill']
    },
    // Boots
    {
      id: 'boots-speed',
      name: 'Boots of Speed',
      type: 'equipment',
      subtype: 'boots',
      slot: 'feet',
      icon: '👢',
      rarity: 'veryRare',
      price: 900,
      description: 'Double walking speed as bonus action.',
      skillBonuses: { acrobatics: 2 },
      effect: { type: 'speed_double' },
      minWave: 5,
      limited: true,
      tags: ['movement', 'skill']
    },
    // Magic Weapons
    {
      id: 'weapon-plus-2-longsword',
      name: '+2 Longsword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'veryRare',
      price: 1400,
      description: '+2 to attack and damage rolls.',
      attackBonus: 2,
      damageBonus: 2,
      damage: '1d8',
      damageType: 'slashing',
      properties: ['versatile'],
      minWave: 5,
      limited: true,
      tags: ['combat', 'melee']
    },
    {
      id: 'weapon-flametongue-dagger',
      name: 'Flame Tongue Dagger',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🔥',
      rarity: 'veryRare',
      price: 1200,
      description: '+2d6 fire damage on hit, sheds light.',
      damage: '1d4',
      bonusDamage: '2d6',
      bonusDamageType: 'fire',
      damageType: 'piercing',
      properties: ['finesse', 'light', 'thrown'],
      minWave: 5,
      limited: true,
      tags: ['combat', 'fire', 'melee']
    }
  ],

  // ===== EPIC (5% chance) =====
  epic: [
    // Rings
    {
      id: 'ring-three-wishes',
      name: 'Ring of Three Wishes',
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'epic',
      price: 3000,
      description: 'Contains 3 Wish spells.',
      effect: { type: 'spell_storage', spell: 'Wish', charges: 3 },
      minWave: 8,
      limited: true,
      tags: ['magic', 'ultimate']
    },
    {
      id: 'ring-master-manipulator',
      name: "Ring of the Master Manipulator",
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'epic',
      price: 2500,
      description: 'Control social situations with ease.',
      skillBonuses: { persuasion: 3, deception: 2 },
      favorBonus: 5,
      minWave: 6,
      limited: true,
      tags: ['skill', 'charisma', 'favor']
    },
    // Cloaks
    {
      id: 'cloak-invisibility',
      name: 'Cloak of Invisibility',
      type: 'equipment',
      subtype: 'cloak',
      slot: 'cloak',
      icon: '🧥',
      rarity: 'epic',
      price: 2800,
      description: 'Become invisible while wearing hood up.',
      skillBonuses: { stealth: 3 },
      effect: { type: 'invisibility', condition: 'hood_up' },
      minWave: 7,
      limited: true,
      tags: ['skill', 'utility']
    },
    // Headgear
    {
      id: 'helm-brilliance',
      name: 'Helm of Brilliance',
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '👑',
      rarity: 'epic',
      price: 2600,
      description: 'Contains gems that cast various fire spells.',
      skillBonuses: { arcana: 3, intimidation: 2 },
      effect: { type: 'spell_gems', spells: ['fireball', 'wall_of_fire'] },
      minWave: 7,
      limited: true,
      tags: ['magic', 'skill', 'fire']
    },
    // Favor Equipment
    {
      id: 'crown-pleaser-ring',
      name: "Crowd-Pleaser's Ring",
      type: 'equipment',
      subtype: 'ring',
      slot: 'ring',
      icon: '💍',
      rarity: 'epic',
      price: 2200,
      description: 'The crowd loves everything you do.',
      favorBonus: 15,
      skillBonuses: { performance: 2 },
      minWave: 6,
      limited: true,
      tags: ['favor', 'skill']
    },
    // Gauntlets
    {
      id: 'gauntlets-gladiator',
      name: 'Gauntlets of the Gladiator',
      type: 'equipment',
      subtype: 'bracers',
      slot: 'bracers',
      icon: '🥊',
      rarity: 'epic',
      price: 2400,
      description: 'Forged for arena legends.',
      skillBonuses: { intimidation: 3, athletics: 2 },
      favorBonus: 8,
      minWave: 6,
      limited: true,
      tags: ['skill', 'favor', 'strength']
    }
  ],

  // ===== LEGENDARY (2% chance) =====
  legendary: [
    // Cloaks
    {
      id: 'cloak-legendary-victor',
      name: 'Cloak of the Legendary Victor',
      type: 'equipment',
      subtype: 'cloak',
      slot: 'cloak',
      icon: '🧥',
      rarity: 'legendary',
      price: 5500,
      description: 'Worn by the greatest champions in arena history.',
      skillBonuses: { performance: 3, persuasion: 2 },
      favorBonus: 20,
      minWave: 8,
      limited: true,
      tags: ['skill', 'favor', 'charisma']
    },
    // Boots
    {
      id: 'boots-wind',
      name: 'Boots of the Wind',
      type: 'equipment',
      subtype: 'boots',
      slot: 'feet',
      icon: '👢',
      rarity: 'legendary',
      price: 4800,
      description: 'Move like the wind itself.',
      skillBonuses: { acrobatics: 3, stealth: 2 },
      effect: { type: 'flight', speed: 60 },
      minWave: 8,
      limited: true,
      tags: ['skill', 'movement']
    },
    // Headgear
    {
      id: 'circlet-magi',
      name: 'Circlet of the Magi',
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '👑',
      rarity: 'legendary',
      price: 5000,
      description: 'Grants incredible magical insight.',
      skillBonuses: { arcana: 3, investigation: 2, history: 2 },
      effect: { type: 'spell_dc_bonus', bonus: 1 },
      minWave: 8,
      limited: true,
      tags: ['skill', 'intelligence', 'magic']
    },
    // Banner
    {
      id: 'banner-victor',
      name: 'Banner of the Victor',
      type: 'equipment',
      subtype: 'special',
      slot: 'off_hand',
      icon: '🚩',
      rarity: 'legendary',
      price: 6000,
      description: 'Rally the crowd with your victories.',
      favorBonus: 20,
      skillBonuses: { intimidation: 2, persuasion: 2 },
      effect: { type: 'aura', range: 30, effect: 'morale' },
      minWave: 8,
      limited: true,
      tags: ['favor', 'skill', 'charisma']
    },
    // Weapons
    {
      id: 'weapon-plus-3-greatsword',
      name: '+3 Greatsword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'legendary',
      price: 5500,
      description: '+3 to attack and damage rolls.',
      attackBonus: 3,
      damageBonus: 3,
      damage: '2d6',
      damageType: 'slashing',
      properties: ['heavy', 'two-handed'],
      minWave: 8,
      limited: true,
      tags: ['combat', 'melee']
    }
  ],

  // ===== MYTHIC (1% chance) =====
  mythic: [
    {
      id: 'crown-arena-king',
      name: 'Crown of the Arena King',
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '👑',
      rarity: 'mythic',
      price: 12000,
      description: 'The ultimate symbol of arena dominance.',
      skillBonuses: { intimidation: 2, performance: 2, persuasion: 2 },
      favorBonus: 25, // Max cap
      effect: { type: 'legendary_presence' },
      minWave: 10,
      limited: true,
      tags: ['skill', 'favor', 'ultimate']
    },
    {
      id: 'mantle-perfect-spy',
      name: 'Mantle of the Perfect Spy',
      type: 'equipment',
      subtype: 'cloak',
      slot: 'cloak',
      icon: '🧥',
      rarity: 'mythic',
      price: 10000,
      description: 'Never be seen, never be caught.',
      skillBonuses: { stealth: 3, deception: 3 },
      effect: { type: 'greater_invisibility', uses: 3 },
      minWave: 10,
      limited: true,
      tags: ['skill', 'ultimate']
    },
    {
      id: 'vorpal-sword',
      name: 'Vorpal Sword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'mythic',
      price: 15000,
      description: 'On natural 20, decapitate humanoids.',
      attackBonus: 3,
      damageBonus: 3,
      damage: '2d6',
      damageType: 'slashing',
      properties: ['heavy', 'two-handed'],
      effect: { type: 'vorpal' },
      minWave: 10,
      limited: true,
      tags: ['combat', 'ultimate']
    }
  ]
};

// ============================================================================
// SPECIAL WEAPON & ARMOR EFFECTS REFERENCE
// ============================================================================
// Effect Types:
// - attackBonus: +X to attack rolls
// - damageBonus: +X to damage rolls
// - bonusDamage: Extra damage dice (e.g., '1d4')
// - bonusDamageType: Type of bonus damage (fire, cold, lightning, etc.)
// - resistance: Halves damage from specified type
// - immunity: Immune to specified damage type
// - advantageVs: Advantage on attacks vs creature types
// - critRange: Critical hit on X or higher (default 20)
// - reach: Extra reach in feet
// - thrown: Can be thrown (range in feet)
// - versatileDamage: Damage when used two-handed
// - specialAbility: Unique named ability with description

// ============================================================================
// BROM IRONHAMMER - GENERAL GOODS (Weapons, Armor, Practical Gear)
// ============================================================================

export const BROM_ITEMS = {
  // ===== COMMON (80% chance) =====
  common: [
    // Basic Weapons
    {
      id: 'dagger',
      name: 'Dagger',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🗡️',
      rarity: 'common',
      price: 25,
      description: 'A simple but effective blade.',
      damage: '1d4',
      damageType: 'piercing',
      properties: ['finesse', 'light', 'thrown'],
      tags: ['combat', 'melee', 'ranged']
    },
    {
      id: 'handaxe',
      name: 'Handaxe',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🪓',
      rarity: 'common',
      price: 30,
      description: 'Good for throwing or chopping.',
      damage: '1d6',
      damageType: 'slashing',
      properties: ['light', 'thrown'],
      tags: ['combat', 'melee', 'ranged']
    },
    {
      id: 'shortsword',
      name: 'Shortsword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'common',
      price: 50,
      description: 'Quick and deadly.',
      damage: '1d6',
      damageType: 'piercing',
      properties: ['finesse', 'light'],
      tags: ['combat', 'melee']
    },
    {
      id: 'longsword',
      name: 'Longsword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'common',
      price: 75,
      description: 'A versatile warrior\'s blade.',
      damage: '1d8',
      damageType: 'slashing',
      properties: ['versatile'],
      tags: ['combat', 'melee']
    },
    {
      id: 'shortbow',
      name: 'Shortbow',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🏹',
      rarity: 'common',
      price: 50,
      description: 'Compact ranged weapon.',
      damage: '1d6',
      damageType: 'piercing',
      properties: ['two-handed', 'ammunition'],
      range: '80/320',
      tags: ['combat', 'ranged']
    },
    {
      id: 'light-crossbow',
      name: 'Light Crossbow',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🏹',
      rarity: 'common',
      price: 50,
      description: 'Mechanical ranged weapon.',
      damage: '1d8',
      damageType: 'piercing',
      properties: ['loading', 'two-handed', 'ammunition'],
      range: '80/320',
      tags: ['combat', 'ranged']
    },
    // Basic Armor
    {
      id: 'leather-armor',
      name: 'Leather Armor',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🥋',
      rarity: 'common',
      price: 50,
      description: 'Light protection.',
      acBase: 11,
      acType: 'light',
      tags: ['defense', 'armor']
    },
    {
      id: 'shield',
      name: 'Shield',
      type: 'equipment',
      subtype: 'shield',
      slot: 'off_hand',
      icon: '🛡️',
      rarity: 'common',
      price: 50,
      description: '+2 AC when wielded.',
      acBonus: 2,
      tags: ['defense']
    },
    // Adventuring Gear
    {
      id: 'arrows-20',
      name: 'Arrows (20)',
      type: 'consumable',
      subtype: 'ammo',
      icon: '🏹',
      rarity: 'common',
      price: 10,
      quantity: 20,
      description: 'Standard arrows for bows.',
      tags: ['ammo']
    },
    {
      id: 'bolts-20',
      name: 'Crossbow Bolts (20)',
      type: 'consumable',
      subtype: 'ammo',
      icon: '🏹',
      rarity: 'common',
      price: 10,
      quantity: 20,
      description: 'Bolts for crossbows.',
      tags: ['ammo']
    },
    {
      id: 'healers-kit',
      name: "Healer's Kit",
      type: 'consumable',
      subtype: 'kit',
      icon: '🩹',
      rarity: 'common',
      price: 50,
      uses: 10,
      description: 'Stabilize dying creatures (10 uses).',
      effect: { type: 'stabilize' },
      tags: ['healing', 'utility']
    },
    // Gear with Minor Skill Bonuses
    {
      id: 'climbers-kit',
      name: "Climber's Kit",
      type: 'equipment',
      subtype: 'gear',
      slot: null, // Doesn't take equipment slot
      icon: '🧗',
      rarity: 'common',
      price: 75,
      description: 'Pitons, rope, and harness.',
      skillBonuses: { athletics: 1 },
      condition: 'while_climbing',
      tags: ['utility', 'skill']
    },
    {
      id: 'training-gloves',
      name: 'Training Gloves',
      type: 'equipment',
      subtype: 'bracers',
      slot: 'bracers',
      icon: '🥊',
      rarity: 'common',
      price: 75,
      description: 'Worn leather gloves for training.',
      skillBonuses: { athletics: 1 },
      tags: ['skill', 'strength']
    },
    // Favor Items
    {
      id: 'crowd-pleaser-mask',
      name: "Crowd-Pleaser's Mask",
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '🎭',
      rarity: 'common',
      price: 80,
      description: 'A theatrical mask the crowd enjoys.',
      skillBonuses: { performance: 1 },
      favorBonus: 2,
      tags: ['favor', 'skill']
    }
  ],

  // ===== UNCOMMON (50% chance) =====
  uncommon: [
    // Better Weapons
    {
      id: 'battleaxe',
      name: 'Battleaxe',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🪓',
      rarity: 'uncommon',
      price: 150,
      description: 'Heavy axe for serious combat.',
      damage: '1d8',
      damageType: 'slashing',
      properties: ['versatile'],
      tags: ['combat', 'melee']
    },
    {
      id: 'greatsword',
      name: 'Greatsword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'uncommon',
      price: 200,
      description: 'Massive two-handed blade.',
      damage: '2d6',
      damageType: 'slashing',
      properties: ['heavy', 'two-handed'],
      tags: ['combat', 'melee']
    },
    {
      id: 'longbow',
      name: 'Longbow',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🏹',
      rarity: 'uncommon',
      price: 150,
      description: 'Powerful ranged weapon.',
      damage: '1d8',
      damageType: 'piercing',
      properties: ['heavy', 'two-handed', 'ammunition'],
      range: '150/600',
      tags: ['combat', 'ranged']
    },
    {
      id: 'heavy-crossbow',
      name: 'Heavy Crossbow',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🏹',
      rarity: 'uncommon',
      price: 200,
      description: 'Powerful mechanical ranged weapon.',
      damage: '1d10',
      damageType: 'piercing',
      properties: ['heavy', 'loading', 'two-handed', 'ammunition'],
      range: '100/400',
      tags: ['combat', 'ranged']
    },
    // Better Armor
    {
      id: 'studded-leather',
      name: 'Studded Leather',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🥋',
      rarity: 'uncommon',
      price: 150,
      description: 'Reinforced leather armor.',
      acBase: 12,
      acType: 'light',
      tags: ['defense', 'armor']
    },
    {
      id: 'chain-shirt',
      name: 'Chain Shirt',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '⛓️',
      rarity: 'uncommon',
      price: 200,
      description: 'Medium armor of interlocking rings.',
      acBase: 13,
      acType: 'medium',
      maxDex: 2,
      tags: ['defense', 'armor']
    },
    {
      id: 'scale-mail',
      name: 'Scale Mail',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🐉',
      rarity: 'uncommon',
      price: 200,
      description: 'Armor of overlapping metal scales.',
      acBase: 14,
      acType: 'medium',
      maxDex: 2,
      stealthDisadvantage: true,
      tags: ['defense', 'armor']
    },
    // Skill-Boosting Equipment
    {
      id: 'boots-striding',
      name: 'Boots of Striding',
      type: 'equipment',
      subtype: 'boots',
      slot: 'feet',
      icon: '👢',
      rarity: 'uncommon',
      price: 250,
      description: 'Walking speed cannot be reduced.',
      skillBonuses: { athletics: 1 },
      effect: { type: 'speed_minimum', value: 30 },
      tags: ['movement', 'skill']
    },
    {
      id: 'gloves-thievery',
      name: 'Gloves of Thievery',
      type: 'equipment',
      subtype: 'bracers',
      slot: 'bracers',
      icon: '🧤',
      rarity: 'uncommon',
      price: 300,
      description: 'Perfect for picking pockets and locks.',
      skillBonuses: { sleightOfHand: 2 },
      minWave: 2,
      tags: ['skill', 'dexterity']
    },
    {
      id: 'eyes-eagle',
      name: 'Eyes of the Eagle',
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '👓',
      rarity: 'uncommon',
      price: 275,
      description: 'Crystal lenses that enhance vision.',
      skillBonuses: { perception: 2 },
      tags: ['skill', 'wisdom']
    },
    // Favor Items
    {
      id: 'arena-fighters-belt',
      name: "Arena Fighter's Belt",
      type: 'equipment',
      subtype: 'belt',
      slot: 'bracers', // Using bracers slot for belts
      icon: '🎖️',
      rarity: 'uncommon',
      price: 200,
      description: 'Shows your arena victories.',
      favorBonus: 4,
      tags: ['favor']
    }
  ],

  // ===== RARE (20% chance) =====
  rare: [
    // Quality Armor
    {
      id: 'breastplate',
      name: 'Breastplate',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'rare',
      price: 500,
      description: 'Fitted metal chest piece.',
      acBase: 14,
      acType: 'medium',
      maxDex: 2,
      minWave: 2,
      tags: ['defense', 'armor']
    },
    // ===== SPECIAL WEAPONS - RARE =====
    {
      id: 'flaming-shortsword',
      name: 'Flaming Shortsword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🔥',
      rarity: 'rare',
      price: 550,
      description: 'Wreathed in flames. +1d4 fire damage on hit.',
      damage: '1d6',
      damageType: 'piercing',
      bonusDamage: '1d4',
      bonusDamageType: 'fire',
      properties: ['finesse', 'light'],
      effect: { type: 'light', radius: 20 },
      minWave: 3,
      tags: ['combat', 'melee', 'fire']
    },
    {
      id: 'frost-handaxe',
      name: 'Frost Handaxe',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '❄️',
      rarity: 'rare',
      price: 500,
      description: 'Coated in rime. +1d4 cold damage on hit.',
      damage: '1d6',
      damageType: 'slashing',
      bonusDamage: '1d4',
      bonusDamageType: 'cold',
      properties: ['light', 'thrown'],
      range: '20/60',
      minWave: 3,
      tags: ['combat', 'melee', 'cold', 'ranged']
    },
    {
      id: 'thundering-mace',
      name: 'Thundering Mace',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚡',
      rarity: 'rare',
      price: 525,
      description: 'Crackles with thunder. +1d4 thunder damage on hit.',
      damage: '1d6',
      damageType: 'bludgeoning',
      bonusDamage: '1d4',
      bonusDamageType: 'thunder',
      properties: [],
      minWave: 3,
      tags: ['combat', 'melee', 'thunder']
    },
    {
      id: 'venom-dagger',
      name: 'Venom Dagger',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🗡️',
      rarity: 'rare',
      price: 475,
      description: 'Drips with poison. +1d4 poison damage on hit.',
      damage: '1d4',
      damageType: 'piercing',
      bonusDamage: '1d4',
      bonusDamageType: 'poison',
      properties: ['finesse', 'light', 'thrown'],
      range: '20/60',
      minWave: 3,
      tags: ['combat', 'melee', 'poison', 'ranged']
    },
    {
      id: 'goblin-bane-sword',
      name: 'Goblin-Bane Sword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'rare',
      price: 450,
      description: '+1 weapon. Advantage on attacks vs goblinoids.',
      damage: '1d8',
      damageType: 'slashing',
      attackBonus: 1,
      damageBonus: 1,
      properties: ['versatile'],
      versatileDamage: '1d10',
      advantageVs: ['goblin', 'hobgoblin', 'bugbear'],
      minWave: 2,
      tags: ['combat', 'melee', 'bane']
    },
    {
      id: 'orc-slayer-axe',
      name: 'Orc Slayer Axe',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🪓',
      rarity: 'rare',
      price: 500,
      description: '+1 weapon. Advantage on attacks vs orcs.',
      damage: '1d8',
      damageType: 'slashing',
      attackBonus: 1,
      damageBonus: 1,
      properties: ['versatile'],
      versatileDamage: '1d10',
      advantageVs: ['orc', 'orog', 'half-orc'],
      minWave: 2,
      tags: ['combat', 'melee', 'bane']
    },
    // ===== SPECIAL ARMOR - RARE =====
    {
      id: 'armor-fire-resistance',
      name: 'Smoldering Chain Shirt',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🔥',
      rarity: 'rare',
      price: 600,
      description: 'Warm to the touch. Resistance to fire damage.',
      acBase: 13,
      acType: 'medium',
      maxDex: 2,
      resistance: ['fire'],
      minWave: 3,
      tags: ['defense', 'armor', 'fire']
    },
    {
      id: 'armor-cold-resistance',
      name: 'Frostward Scale Mail',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '❄️',
      rarity: 'rare',
      price: 600,
      description: 'Cool to the touch. Resistance to cold damage.',
      acBase: 14,
      acType: 'medium',
      maxDex: 2,
      stealthDisadvantage: true,
      resistance: ['cold'],
      minWave: 3,
      tags: ['defense', 'armor', 'cold']
    },
    {
      id: 'armor-lightning-resistance',
      name: 'Stormguard Leather',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '⚡',
      rarity: 'rare',
      price: 550,
      description: 'Grounds electrical charge. Resistance to lightning.',
      acBase: 11,
      acType: 'light',
      resistance: ['lightning'],
      minWave: 3,
      tags: ['defense', 'armor', 'lightning']
    },
    {
      id: 'shield-arrow-catching',
      name: 'Arrow-Catching Shield',
      type: 'equipment',
      subtype: 'shield',
      slot: 'off_hand',
      icon: '🛡️',
      rarity: 'rare',
      price: 500,
      description: '+2 AC vs ranged attacks. Can catch arrows as reaction.',
      acBonus: 2,
      effect: { 
        type: 'special', 
        name: 'Arrow Catching',
        description: '+2 AC vs ranged attacks. Reaction to catch projectile.'
      },
      minWave: 3,
      tags: ['defense', 'ranged']
    },
    {
      id: 'half-plate',
      name: 'Half Plate',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'rare',
      price: 800,
      description: 'Heavy plate armor pieces.',
      acBase: 15,
      acType: 'medium',
      maxDex: 2,
      stealthDisadvantage: true,
      minWave: 3,
      tags: ['defense', 'armor']
    },
    {
      id: 'chain-mail',
      name: 'Chain Mail',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '⛓️',
      rarity: 'rare',
      price: 350,
      description: 'Heavy armor of interlocking rings.',
      acBase: 16,
      acType: 'heavy',
      strReq: 13,
      stealthDisadvantage: true,
      tags: ['defense', 'armor']
    },
    {
      id: 'splint',
      name: 'Splint Armor',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'rare',
      price: 600,
      description: 'Heavy armor with vertical strips.',
      acBase: 17,
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      minWave: 3,
      tags: ['defense', 'armor']
    },
    // Skill Equipment
    {
      id: 'helm-awareness',
      name: 'Helm of Awareness',
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '⛑️',
      rarity: 'rare',
      price: 450,
      description: 'You are always alert to danger.',
      skillBonuses: { perception: 2, investigation: 1 },
      effect: { type: 'no_surprise' },
      minWave: 3,
      tags: ['skill', 'defense']
    },
    {
      id: 'gauntlets-ogre-power',
      name: 'Gauntlets of Ogre Power',
      type: 'equipment',
      subtype: 'bracers',
      slot: 'bracers',
      icon: '🥊',
      rarity: 'rare',
      price: 600,
      description: 'Your Strength score becomes 19.',
      effect: { type: 'set_ability', ability: 'strength', value: 19 },
      skillBonuses: { athletics: 2 },
      minWave: 3,
      tags: ['stat', 'skill', 'strength']
    },
    {
      id: 'belt-giant-strength-hill',
      name: 'Belt of Hill Giant Strength',
      type: 'equipment',
      subtype: 'belt',
      slot: 'bracers', // Using bracers slot
      icon: '🎖️',
      rarity: 'rare',
      price: 700,
      description: 'Your Strength score becomes 21.',
      effect: { type: 'set_ability', ability: 'strength', value: 21 },
      skillBonuses: { athletics: 2 },
      minWave: 4,
      tags: ['stat', 'skill', 'strength']
    },
    // Shields
    {
      id: 'shield-plus-1',
      name: '+1 Shield',
      type: 'equipment',
      subtype: 'shield',
      slot: 'off_hand',
      icon: '🛡️',
      rarity: 'rare',
      price: 450,
      description: '+3 AC total when wielded.',
      acBonus: 3,
      minWave: 3,
      tags: ['defense']
    },
    // Favor Items
    {
      id: 'gladiator-armor',
      name: "Gladiator's Armor",
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'rare',
      price: 700,
      description: 'Ornate armor designed for arena combat.',
      acBase: 14,
      acType: 'medium',
      maxDex: 2,
      favorBonus: 8,
      skillBonuses: { intimidation: 1 },
      minWave: 3,
      tags: ['defense', 'favor', 'skill']
    },
    {
      id: 'showmans-blade',
      name: "Showman's Blade",
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'rare',
      price: 550,
      description: 'A flashy blade perfect for entertaining.',
      damage: '1d8',
      damageType: 'slashing',
      properties: ['versatile'],
      skillBonuses: { performance: 2 },
      favorBonus: 3,
      minWave: 3,
      tags: ['combat', 'skill', 'favor']
    }
  ],

  // ===== VERY RARE (10% chance) =====
  veryRare: [
    // Plate Armor
    {
      id: 'plate-armor',
      name: 'Plate Armor',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'veryRare',
      price: 1800,
      description: 'The finest non-magical heavy armor.',
      acBase: 18,
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      minWave: 5,
      tags: ['defense', 'armor']
    },
    // ===== SPECIAL WEAPONS - VERY RARE =====
    {
      id: 'flametongue-longsword',
      name: 'Flame Tongue Longsword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🔥',
      rarity: 'veryRare',
      price: 1400,
      description: 'Command word ignites blade. +2d6 fire damage when lit.',
      damage: '1d8',
      damageType: 'slashing',
      bonusDamage: '2d6',
      bonusDamageType: 'fire',
      properties: ['versatile'],
      versatileDamage: '1d10',
      effect: { type: 'light', radius: 40, command: true },
      minWave: 5,
      limited: true,
      tags: ['combat', 'melee', 'fire']
    },
    {
      id: 'frostbrand-greatsword',
      name: 'Frostbrand Greatsword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '❄️',
      rarity: 'veryRare',
      price: 1500,
      description: '+1d6 cold damage. Fire resistance while held.',
      damage: '2d6',
      damageType: 'slashing',
      bonusDamage: '1d6',
      bonusDamageType: 'cold',
      properties: ['heavy', 'two-handed'],
      resistance: ['fire'],
      effect: { type: 'extinguish_fire', radius: 30 },
      minWave: 5,
      limited: true,
      tags: ['combat', 'melee', 'cold']
    },
    {
      id: 'javelin-lightning',
      name: 'Javelin of Lightning',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚡',
      rarity: 'veryRare',
      price: 1200,
      description: 'Transforms into lightning bolt. 4d6 lightning in a line.',
      damage: '1d6',
      damageType: 'piercing',
      properties: ['thrown'],
      range: '30/120',
      specialAbility: {
        name: 'Lightning Bolt',
        description: 'Throw to become 120ft line, 4d6 lightning, DEX save.',
        uses: 1,
        recharge: 'dawn'
      },
      minWave: 5,
      limited: true,
      tags: ['combat', 'ranged', 'lightning']
    },
    {
      id: 'sunblade',
      name: 'Sun Blade',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '☀️',
      rarity: 'veryRare',
      price: 1600,
      description: '+2 weapon. +1d8 radiant vs undead. Emits sunlight.',
      damage: '1d8',
      damageType: 'radiant',
      attackBonus: 2,
      damageBonus: 2,
      bonusDamage: '1d8',
      bonusDamageType: 'radiant',
      bonusDamageCondition: 'vs_undead',
      properties: ['finesse', 'versatile'],
      versatileDamage: '1d10',
      effect: { type: 'sunlight', radius: 30 },
      advantageVs: ['undead'],
      minWave: 5,
      limited: true,
      tags: ['combat', 'melee', 'radiant', 'holy']
    },
    {
      id: 'giant-slayer-axe',
      name: 'Giant Slayer Battleaxe',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🪓',
      rarity: 'veryRare',
      price: 1100,
      description: '+1 weapon. +2d6 damage vs giants. Knocks prone.',
      damage: '1d8',
      damageType: 'slashing',
      attackBonus: 1,
      damageBonus: 1,
      bonusDamage: '2d6',
      bonusDamageType: 'slashing',
      bonusDamageCondition: 'vs_giant',
      properties: ['versatile'],
      versatileDamage: '1d10',
      advantageVs: ['giant', 'ogre', 'troll', 'ettin'],
      specialAbility: {
        name: 'Topple Giant',
        description: 'On hit vs giant, STR save or knocked prone.'
      },
      minWave: 5,
      limited: true,
      tags: ['combat', 'melee', 'bane']
    },
    {
      id: 'dragon-slayer-sword',
      name: 'Dragon Slayer Sword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🐉',
      rarity: 'veryRare',
      price: 1300,
      description: '+1 weapon. +3d6 damage vs dragons.',
      damage: '1d8',
      damageType: 'slashing',
      attackBonus: 1,
      damageBonus: 1,
      bonusDamage: '3d6',
      bonusDamageType: 'slashing',
      bonusDamageCondition: 'vs_dragon',
      properties: ['versatile'],
      versatileDamage: '1d10',
      advantageVs: ['dragon'],
      minWave: 6,
      limited: true,
      tags: ['combat', 'melee', 'bane']
    },
    {
      id: 'vicious-rapier',
      name: 'Vicious Rapier',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🗡️',
      rarity: 'veryRare',
      price: 900,
      description: 'On natural 20, deal extra 7 damage.',
      damage: '1d8',
      damageType: 'piercing',
      properties: ['finesse'],
      specialAbility: {
        name: 'Vicious',
        description: 'On natural 20, deal extra 2d6 damage (7 average).'
      },
      minWave: 4,
      tags: ['combat', 'melee']
    },
    {
      id: 'oathbow',
      name: 'Oathbow',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🏹',
      rarity: 'veryRare',
      price: 1400,
      description: 'Swear enemy. +3d6 vs sworn enemy, advantage, ignores cover.',
      damage: '1d8',
      damageType: 'piercing',
      properties: ['heavy', 'two-handed', 'ammunition'],
      range: '150/600',
      specialAbility: {
        name: 'Sworn Enemy',
        description: 'Speak command to swear enemy. +3d6 damage, advantage, ignore cover vs that enemy.',
        uses: 1,
        recharge: 'dawn'
      },
      minWave: 6,
      limited: true,
      tags: ['combat', 'ranged']
    },
    // ===== SPECIAL ARMOR - VERY RARE =====
    {
      id: 'armor-plus-1-half-plate',
      name: '+1 Half Plate',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'veryRare',
      price: 1400,
      description: 'Enchanted half plate. +1 AC bonus.',
      acBase: 16, // 15 + 1
      acType: 'medium',
      maxDex: 2,
      stealthDisadvantage: true,
      minWave: 5,
      tags: ['defense', 'armor', 'magic']
    },
    {
      id: 'demon-armor',
      name: 'Demon Armor',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '😈',
      rarity: 'veryRare',
      price: 1600,
      description: '+1 plate armor. Gauntlets deal +1d8 on unarmed.',
      acBase: 19, // 18 + 1
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      effect: {
        type: 'unarmed_bonus',
        damage: '1d8',
        damageType: 'slashing'
      },
      specialAbility: {
        name: 'Demonic Claws',
        description: 'Unarmed strikes deal 1d8 slashing damage.'
      },
      minWave: 6,
      limited: true,
      tags: ['defense', 'armor', 'magic', 'fiend']
    },
    {
      id: 'elven-chain',
      name: 'Elven Chain',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '⛓️',
      rarity: 'veryRare',
      price: 1200,
      description: '+1 chain shirt. No proficiency needed.',
      acBase: 14, // 13 + 1
      acType: 'medium',
      maxDex: 2,
      noProficiencyNeeded: true,
      minWave: 4,
      tags: ['defense', 'armor', 'magic']
    },
    {
      id: 'armor-acid-resistance',
      name: 'Caustic Ward Breastplate',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🧪',
      rarity: 'veryRare',
      price: 1100,
      description: 'Acid-resistant coating. Resistance to acid damage.',
      acBase: 14,
      acType: 'medium',
      maxDex: 2,
      resistance: ['acid'],
      minWave: 5,
      tags: ['defense', 'armor', 'acid']
    },
    {
      id: 'armor-necrotic-resistance',
      name: 'Soulward Armor',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '💀',
      rarity: 'veryRare',
      price: 1200,
      description: 'Blessed protection. Resistance to necrotic damage.',
      acBase: 15,
      acType: 'medium',
      maxDex: 2,
      stealthDisadvantage: true,
      resistance: ['necrotic'],
      minWave: 5,
      tags: ['defense', 'armor', 'necrotic']
    },
    {
      id: 'spellguard-shield',
      name: 'Spellguard Shield',
      type: 'equipment',
      subtype: 'shield',
      slot: 'off_hand',
      icon: '🛡️',
      rarity: 'veryRare',
      price: 1400,
      description: 'Advantage on saves vs spells. Spell attacks have disadvantage.',
      acBonus: 2,
      effect: {
        type: 'spell_protection',
        advantageOnSpellSaves: true,
        disadvantageOnSpellAttacks: true
      },
      minWave: 5,
      limited: true,
      tags: ['defense', 'magic']
    },
    {
      id: 'animated-shield',
      name: 'Animated Shield',
      type: 'equipment',
      subtype: 'shield',
      slot: 'off_hand',
      icon: '🛡️',
      rarity: 'veryRare',
      price: 1500,
      description: 'Floats beside you. +2 AC with free hands.',
      acBonus: 2,
      specialAbility: {
        name: 'Animate',
        description: 'Bonus action to animate. Floats for 1 minute, freeing hand.',
        duration: '1 minute'
      },
      minWave: 6,
      limited: true,
      tags: ['defense', 'magic']
    },
    {
      id: 'mithral-half-plate',
      name: 'Mithral Half Plate',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'veryRare',
      price: 1200,
      description: 'Light mithral armor, no stealth penalty.',
      acBase: 15,
      acType: 'medium',
      maxDex: 2,
      minWave: 5,
      tags: ['defense', 'armor']
    },
    {
      id: 'adamantine-breastplate',
      name: 'Adamantine Breastplate',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'veryRare',
      price: 1400,
      description: 'Critical hits become normal hits.',
      acBase: 14,
      acType: 'medium',
      maxDex: 2,
      effect: { type: 'crit_immunity' },
      minWave: 5,
      tags: ['defense', 'armor']
    },
    // Enhanced Skill Equipment
    {
      id: 'helm-lords-alliance',
      name: "Helm of the Lord's Alliance",
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '⛑️',
      rarity: 'veryRare',
      price: 900,
      description: 'Symbol of authority and command.',
      skillBonuses: { persuasion: 2, intimidation: 2 },
      minWave: 5,
      tags: ['skill', 'charisma']
    },
    {
      id: 'belt-fire-giant-strength',
      name: 'Belt of Fire Giant Strength',
      type: 'equipment',
      subtype: 'belt',
      slot: 'bracers',
      icon: '🎖️',
      rarity: 'veryRare',
      price: 1500,
      description: 'Your Strength score becomes 25.',
      effect: { type: 'set_ability', ability: 'strength', value: 25 },
      skillBonuses: { athletics: 3 },
      minWave: 6,
      limited: true,
      tags: ['stat', 'skill', 'strength']
    },
    // Shields
    {
      id: 'shield-plus-2',
      name: '+2 Shield',
      type: 'equipment',
      subtype: 'shield',
      slot: 'off_hand',
      icon: '🛡️',
      rarity: 'veryRare',
      price: 1000,
      description: '+4 AC total when wielded.',
      acBonus: 4,
      minWave: 5,
      limited: true,
      tags: ['defense']
    },
    // Favor Items
    {
      id: 'arena-veterans-plate',
      name: "Arena Veteran's Plate",
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'veryRare',
      price: 2500,
      description: 'Worn by legendary arena survivors.',
      acBase: 18,
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      favorBonus: 12,
      skillBonuses: { intimidation: 2 },
      minWave: 6,
      limited: true,
      tags: ['defense', 'favor', 'skill']
    }
  ],

  // ===== EPIC (5% chance) =====
  epic: [
    // Magical Armor
    {
      id: 'armor-plus-2-plate',
      name: '+2 Plate Armor',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'epic',
      price: 4000,
      description: 'Enchanted plate armor.',
      acBase: 20,
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      minWave: 7,
      limited: true,
      tags: ['defense', 'armor', 'magic']
    },
    // ===== SPECIAL WEAPONS - EPIC =====
    {
      id: 'nine-lives-stealer',
      name: 'Nine Lives Stealer',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '💀',
      rarity: 'epic',
      price: 3500,
      description: '+2 weapon. On crit vs creature <100 HP, instant kill (9 charges).',
      damage: '1d8',
      damageType: 'slashing',
      attackBonus: 2,
      damageBonus: 2,
      properties: ['versatile'],
      versatileDamage: '1d10',
      specialAbility: {
        name: 'Soul Taking',
        description: 'On natural 20 vs creature with <100 HP, creature must make DC 15 CON save or die.',
        charges: 9
      },
      minWave: 7,
      limited: true,
      tags: ['combat', 'melee', 'necrotic']
    },
    {
      id: 'dancing-sword',
      name: 'Dancing Sword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'epic',
      price: 3200,
      description: '+1 weapon. Fights on its own for 4 rounds.',
      damage: '1d8',
      damageType: 'slashing',
      attackBonus: 1,
      damageBonus: 1,
      properties: ['versatile'],
      versatileDamage: '1d10',
      specialAbility: {
        name: 'Dancing',
        description: 'Bonus action to toss. Hovers and attacks on its own for 4 rounds.',
        duration: '4 rounds'
      },
      minWave: 7,
      limited: true,
      tags: ['combat', 'melee', 'magic']
    },
    {
      id: 'scimitar-speed',
      name: 'Scimitar of Speed',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'epic',
      price: 3000,
      description: '+2 weapon. Bonus action attack each turn.',
      damage: '1d6',
      damageType: 'slashing',
      attackBonus: 2,
      damageBonus: 2,
      properties: ['finesse', 'light'],
      specialAbility: {
        name: 'Speed',
        description: 'Make one attack as a bonus action on each of your turns.'
      },
      minWave: 7,
      limited: true,
      tags: ['combat', 'melee']
    },
    {
      id: 'luck-blade',
      name: 'Luck Blade',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🍀',
      rarity: 'epic',
      price: 4000,
      description: '+1 weapon. +1 to saves. Reroll one attack/save/check per day.',
      damage: '1d8',
      damageType: 'slashing',
      attackBonus: 1,
      damageBonus: 1,
      savingThrowBonus: 1,
      properties: ['finesse', 'versatile'],
      versatileDamage: '1d10',
      specialAbility: {
        name: 'Luck',
        description: 'Once per day, reroll one attack roll, ability check, or saving throw.',
        uses: 1,
        recharge: 'dawn'
      },
      minWave: 7,
      limited: true,
      tags: ['combat', 'melee', 'luck']
    },
    {
      id: 'hammer-thunderbolts',
      name: 'Hammer of Thunderbolts',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🔨',
      rarity: 'epic',
      price: 4500,
      description: '+1 maul. +4d6 thunder on thrown. Stuns giants.',
      damage: '2d6',
      damageType: 'bludgeoning',
      attackBonus: 1,
      damageBonus: 1,
      properties: ['heavy', 'two-handed'],
      specialAbility: {
        name: 'Thunderbolt',
        description: 'Thrown: 20ft range, +4d6 thunder, DEX save or stunned.',
        uses: 1,
        recharge: 'short_rest'
      },
      advantageVs: ['giant'],
      minWave: 8,
      limited: true,
      tags: ['combat', 'melee', 'thunder']
    },
    // ===== SPECIAL ARMOR - EPIC =====
    {
      id: 'dwarven-plate',
      name: 'Dwarven Plate',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'epic',
      price: 3800,
      description: '+2 plate. Reduce forced movement by 10ft.',
      acBase: 20, // 18 + 2
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      effect: {
        type: 'movement_reduction_resist',
        reduction: 10
      },
      minWave: 7,
      limited: true,
      tags: ['defense', 'armor', 'magic', 'dwarf']
    },
    {
      id: 'armor-resistance-all-elements',
      name: 'Prismatic Scale Mail',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🌈',
      rarity: 'epic',
      price: 4200,
      description: 'Resistance to acid, cold, fire, lightning, and thunder.',
      acBase: 14,
      acType: 'medium',
      maxDex: 2,
      stealthDisadvantage: true,
      resistance: ['acid', 'cold', 'fire', 'lightning', 'thunder'],
      minWave: 7,
      limited: true,
      tags: ['defense', 'armor', 'magic']
    },
    {
      id: 'armor-glamoured',
      name: 'Glamoured Studded Leather',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '✨',
      rarity: 'epic',
      price: 2500,
      description: '+1 studded leather. Change appearance at will.',
      acBase: 13, // 12 + 1
      acType: 'light',
      specialAbility: {
        name: 'Glamour',
        description: 'Bonus action to change armor appearance to normal clothing.'
      },
      minWave: 6,
      limited: true,
      tags: ['defense', 'armor', 'magic', 'illusion']
    },
    {
      id: 'shield-plus-2',
      name: '+2 Shield',
      type: 'equipment',
      subtype: 'shield',
      slot: 'off_hand',
      icon: '🛡️',
      rarity: 'epic',
      price: 2000,
      description: '+4 AC total when wielded.',
      acBonus: 4,
      minWave: 6,
      limited: true,
      tags: ['defense', 'magic']
    },
    {
      id: 'dragon-scale-mail',
      name: 'Dragon Scale Mail',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🐉',
      rarity: 'epic',
      price: 3500,
      description: 'Armor from dragon scales.',
      acBase: 14,
      acType: 'medium',
      maxDex: 2,
      effect: { type: 'resistance', damageType: 'fire' }, // or other based on dragon
      skillBonuses: { intimidation: 2 },
      minWave: 7,
      limited: true,
      tags: ['defense', 'armor', 'magic']
    },
    // Legendary Strength
    {
      id: 'belt-storm-giant-strength',
      name: 'Belt of Storm Giant Strength',
      type: 'equipment',
      subtype: 'belt',
      slot: 'bracers',
      icon: '🎖️',
      rarity: 'epic',
      price: 4500,
      description: 'Your Strength score becomes 29.',
      effect: { type: 'set_ability', ability: 'strength', value: 29 },
      skillBonuses: { athletics: 3, intimidation: 2 },
      minWave: 8,
      limited: true,
      tags: ['stat', 'skill', 'strength']
    },
    // Favor Items
    {
      id: 'conquerors-helm',
      name: "Conqueror's Helm",
      type: 'equipment',
      subtype: 'headgear',
      slot: 'head',
      icon: '⛑️',
      rarity: 'epic',
      price: 3000,
      description: 'Worn by those who have conquered all.',
      skillBonuses: { intimidation: 3, persuasion: 2 },
      favorBonus: 15,
      minWave: 7,
      limited: true,
      tags: ['skill', 'favor', 'charisma']
    }
  ],

  // ===== LEGENDARY (2% chance) =====
  legendary: [
    {
      id: 'armor-plus-3-plate',
      name: '+3 Plate Armor',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'legendary',
      price: 8000,
      description: 'Legendary enchanted armor.',
      acBase: 21,
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      minWave: 9,
      limited: true,
      tags: ['defense', 'armor', 'magic']
    },
    {
      id: 'armor-invulnerability',
      name: 'Armor of Invulnerability',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'legendary',
      price: 10000,
      description: 'Resistance to nonmagical damage. Immunity action 1/day.',
      acBase: 18,
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      resistance: ['nonmagical_bps'],
      specialAbility: {
        name: 'Invulnerability',
        description: 'Action to become immune to nonmagical damage for 10 minutes.',
        uses: 1,
        recharge: 'dawn'
      },
      minWave: 9,
      limited: true,
      tags: ['defense', 'armor', 'magic']
    },
    {
      id: 'defenders-blade',
      name: "Defender",
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'legendary',
      price: 6000,
      description: '+3 weapon. Transfer up to +3 to AC each turn.',
      attackBonus: 3,
      damageBonus: 3,
      damage: '1d8',
      damageType: 'slashing',
      properties: ['versatile'],
      versatileDamage: '1d10',
      specialAbility: {
        name: 'Defend',
        description: 'At start of turn, transfer any amount of +3 bonus to AC instead of attack/damage.'
      },
      minWave: 9,
      limited: true,
      tags: ['combat', 'defense', 'melee']
    },
    // ===== SPECIAL WEAPONS - LEGENDARY =====
    {
      id: 'vorpal-longsword',
      name: 'Vorpal Longsword',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'legendary',
      price: 8000,
      description: '+3 weapon. On natural 20, DC 17 CON save or decapitate.',
      damage: '1d8',
      damageType: 'slashing',
      attackBonus: 3,
      damageBonus: 3,
      properties: ['versatile'],
      versatileDamage: '1d10',
      specialAbility: {
        name: 'Vorpal',
        description: 'Ignores slashing resistance. On natural 20 vs creature with head, DC 17 CON save or decapitate (6d8 slashing on success).',
        ignoreResistance: 'slashing',
        saveDC: 17,
        saveType: 'constitution',
        failEffect: 'decapitate',
        successDamage: '6d8'
      },
      minWave: 9,
      limited: true,
      tags: ['combat', 'melee']
    },
    {
      id: 'blackrazor',
      name: 'Blackrazor',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🖤',
      rarity: 'legendary',
      price: 9000,
      description: '+3 greatsword. Devours souls. Gain temp HP equal to slain creature max HP.',
      damage: '2d6',
      damageType: 'slashing',
      attackBonus: 3,
      damageBonus: 3,
      properties: ['heavy', 'two-handed'],
      specialAbility: {
        name: 'Devour Soul',
        description: 'On killing blow, gain temp HP equal to creature max HP. Sense souls within 60ft.',
        soulSense: 60
      },
      immunity: ['charm', 'frightened'],
      minWave: 9,
      limited: true,
      tags: ['combat', 'melee', 'necrotic', 'sentient']
    },
    {
      id: 'wave-trident',
      name: 'Wave',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🔱',
      rarity: 'legendary',
      price: 7500,
      description: '+3 trident. Command water. +1d10 vs fire creatures.',
      damage: '1d6',
      damageType: 'piercing',
      attackBonus: 3,
      damageBonus: 3,
      bonusDamage: '1d10',
      bonusDamageType: 'piercing',
      bonusDamageCondition: 'vs_fiery',
      properties: ['thrown', 'versatile'],
      range: '20/60',
      versatileDamage: '1d8',
      specialAbility: {
        name: 'Aquatic Command',
        description: 'Breathe underwater. Swim speed. Command water elementals.',
        swimSpeed: true,
        waterBreathing: true
      },
      advantageVs: ['fire_elemental', 'fiery_creature'],
      minWave: 9,
      limited: true,
      tags: ['combat', 'melee', 'ranged', 'water', 'sentient']
    },
    {
      id: 'whelm-warhammer',
      name: 'Whelm',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '🔨',
      rarity: 'legendary',
      price: 7000,
      description: '+3 warhammer. +2d6 vs giants. Detect gold and gems.',
      damage: '1d8',
      damageType: 'bludgeoning',
      attackBonus: 3,
      damageBonus: 3,
      bonusDamage: '2d6',
      bonusDamageType: 'bludgeoning',
      bonusDamageCondition: 'vs_giant',
      properties: ['thrown', 'versatile'],
      range: '20/60',
      versatileDamage: '1d10',
      specialAbility: {
        name: 'Dwarven Thrower',
        description: 'Returns when thrown. Detect gold/gems/giants within 60ft.',
        returning: true,
        detect: ['gold', 'gems', 'giant']
      },
      advantageVs: ['giant'],
      minWave: 9,
      limited: true,
      tags: ['combat', 'melee', 'ranged', 'dwarf', 'sentient']
    },
    // ===== SPECIAL ARMOR - LEGENDARY =====
    {
      id: 'plate-etherealness',
      name: 'Plate Armor of Etherealness',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '👻',
      rarity: 'legendary',
      price: 10000,
      description: '+0 plate. Action to become ethereal for 10 minutes.',
      acBase: 18,
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      specialAbility: {
        name: 'Etherealness',
        description: 'Action to cast Etherealness. Lasts 10 minutes.',
        uses: 1,
        recharge: 'dawn'
      },
      minWave: 9,
      limited: true,
      tags: ['defense', 'armor', 'magic']
    },
    {
      id: 'efreeti-chain',
      name: 'Efreeti Chain',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🔥',
      rarity: 'legendary',
      price: 8500,
      description: '+3 chain mail. Immunity to fire. Understand Ignan.',
      acBase: 19, // 16 + 3
      acType: 'heavy',
      strReq: 13,
      stealthDisadvantage: true,
      immunity: ['fire'],
      specialAbility: {
        name: 'Efreeti Blessing',
        description: 'Immune to fire damage. Understand and speak Ignan.'
      },
      minWave: 9,
      limited: true,
      tags: ['defense', 'armor', 'magic', 'fire']
    },
    {
      id: 'shield-plus-3',
      name: '+3 Shield',
      type: 'equipment',
      subtype: 'shield',
      slot: 'off_hand',
      icon: '🛡️',
      rarity: 'legendary',
      price: 4000,
      description: '+5 AC total when wielded.',
      acBonus: 5,
      minWave: 8,
      limited: true,
      tags: ['defense', 'magic']
    },
    // Ultimate Favor Item
    {
      id: 'arena-grandmaster-armor',
      name: 'Arena Grandmaster Armor',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'legendary',
      price: 7500,
      description: 'The pinnacle of arena prestige.',
      acBase: 18,
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      skillBonuses: { intimidation: 2, performance: 2 },
      favorBonus: 20,
      minWave: 9,
      limited: true,
      tags: ['defense', 'favor', 'skill']
    }
  ],

  // ===== MYTHIC (1% chance) =====
  mythic: [
    {
      id: 'holy-avenger',
      name: 'Holy Avenger',
      type: 'equipment',
      subtype: 'weapon',
      slot: 'main_hand',
      icon: '⚔️',
      rarity: 'mythic',
      price: 15000,
      description: '+3 weapon with holy aura.',
      attackBonus: 3,
      damageBonus: 3,
      damage: '1d8',
      damageType: 'slashing',
      bonusDamage: '2d10',
      bonusDamageType: 'radiant',
      bonusDamageCondition: 'vs_undead_fiends',
      properties: ['versatile'],
      effect: { type: 'aura', range: 10, effect: 'magic_resistance' },
      minWave: 10,
      limited: true,
      tags: ['combat', 'holy', 'ultimate']
    },
    {
      id: 'armor-etherealness',
      name: 'Armor of Etherealness',
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'mythic',
      price: 12000,
      description: 'Plate armor that phases to ethereal plane.',
      acBase: 18,
      acType: 'heavy',
      strReq: 15,
      stealthDisadvantage: true,
      effect: { type: 'etherealness', uses: 1 },
      minWave: 10,
      limited: true,
      tags: ['defense', 'magic', 'ultimate']
    },
    {
      id: 'armor-arena-god',
      name: "Armor of the Arena God",
      type: 'equipment',
      subtype: 'armor',
      slot: 'body',
      icon: '🛡️',
      rarity: 'mythic',
      price: 18000,
      description: 'Worn only by the greatest gladiators.',
      acBase: 20,
      acType: 'heavy',
      strReq: 15,
      skillBonuses: { intimidation: 3, performance: 3, athletics: 2 },
      favorBonus: 25, // Max cap
      effect: { type: 'legendary_presence' },
      minWave: 10,
      limited: true,
      tags: ['defense', 'favor', 'skill', 'ultimate']
    }
  ]
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get all items for a specific merchant
 */
export function getMerchantItems(merchantId) {
  switch (merchantId) {
    case 'zyraxis':
    case 'alchemy':
      return ZYRAXIS_ITEMS;
    case 'velindra':
    case 'magic':
      return VELINDRA_ITEMS;
    case 'brom':
    case 'general':
      return BROM_ITEMS;
    default:
      console.warn(`Unknown merchant: ${merchantId}`);
      return {};
  }
}

/**
 * Get all items of a specific rarity from all merchants
 */
export function getItemsByRarity(rarity) {
  const items = [];
  
  [ZYRAXIS_ITEMS, VELINDRA_ITEMS, BROM_ITEMS].forEach(merchantPool => {
    if (merchantPool[rarity]) {
      items.push(...merchantPool[rarity]);
    }
  });
  
  return items;
}

/**
 * Get the rarity configuration for an item
 */
export function getRarityConfig(rarity) {
  return RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
}

/**
 * Calculate total skill bonuses from an item
 */
export function getItemSkillBonuses(item) {
  return item.skillBonuses || {};
}

/**
 * Calculate total favor bonus from an item
 */
export function getItemFavorBonus(item) {
  return item.favorBonus || 0;
}

/**
 * Get all items that provide bonuses to a specific skill
 */
export function getItemsBySkill(skillKey) {
  const items = [];
  
  [ZYRAXIS_ITEMS, VELINDRA_ITEMS, BROM_ITEMS].forEach(merchantPool => {
    Object.values(merchantPool).forEach(rarityItems => {
      rarityItems.forEach(item => {
        if (item.skillBonuses && item.skillBonuses[skillKey]) {
          items.push(item);
        }
        // Also check effect.skills for consumables
        if (item.effect?.skills && item.effect.skills[skillKey]) {
          items.push(item);
        }
      });
    });
  });
  
  return items;
}

/**
 * Get all items that provide favor bonuses
 */
export function getFavorItems() {
  const items = [];
  
  [ZYRAXIS_ITEMS, VELINDRA_ITEMS, BROM_ITEMS].forEach(merchantPool => {
    Object.values(merchantPool).forEach(rarityItems => {
      rarityItems.forEach(item => {
        if (item.favorBonus && item.favorBonus > 0) {
          items.push(item);
        }
        if (item.effect?.favorBonus) {
          items.push(item);
        }
      });
    });
  });
  
  return items;
}

export default {
  RARITY_CONFIG,
  SKILLS,
  EQUIPMENT_SLOTS,
  MAX_FAVOR_BONUS,
  ZYRAXIS_ITEMS,
  VELINDRA_ITEMS,
  BROM_ITEMS,
  getMerchantItems,
  getItemsByRarity,
  getRarityConfig,
  getItemSkillBonuses,
  getItemFavorBonus,
  getItemsBySkill,
  getFavorItems
};
