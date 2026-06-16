/**
 * Co-op Heroes Configuration
 * 
 * Defines hero templates for Gauntlet mode with compendium-backed spells and items.
 * Characters start at level 3 with just clothing - equipment is acquired during gameplay.
 * 
 * NOTE: Uses 5e 2024 (XPHB) rules where ability score bonuses come from BACKGROUNDS, not races.
 * Backgrounds grant +2 to one ability and +1 to another (or +1 to three abilities).
 */

import {
  createPlayerCharacter,
  createInventoryItem,
  createFeature
} from '../models/PlayerCharacter.js';
import { 
  getItemByNameWithSource, 
  createItemReference, 
  loadCompendiumData 
} from '../utils/itemDataLoader.js';
import { 
  getSpellReferences, 
  getSpellSlots,
  getMaxSpellLevel 
} from '../utils/spellReference.js';

/**
 * Helper to calculate HP for a given level
 * Level 1: Max Die + CON
 * Level 2+: Avg Die + CON per level
 */
const calculateHP = (hitDieStr, conScore, level = 3) => {
  const die = parseInt(hitDieStr.substring(1));
  const conMod = Math.floor((conScore - 10) / 2);
  const avg = Math.floor(die / 2) + 1;
  return (die + conMod) + ((avg + conMod) * (level - 1));
};

/**
 * Create a fresh gauntlet character (level 3, just clothing)
 * @param {Object} heroTemplate - The hero template data
 * @returns {Object} - Fresh character ready for gauntlet
 */
export const createFreshGauntletCharacter = async (heroTemplate) => {
  // Clone the template
  const character = JSON.parse(JSON.stringify(heroTemplate));
  
  // Reset to level 3
  character.level = 3;
  
  // Get clothing from compendium
  await loadCompendiumData('XPHB');
  await loadCompendiumData('PHB');
  const clothingItem = getItemByNameWithSource('Common Clothes') || 
                       getItemByNameWithSource('Clothes, Common');
  
  // Clear all equipment
  character.equipment = {
    armor: null,
    shield: null,
    mainHand: null,
    offHand: null,
    ring1: null,
    ring2: null,
    necklace: null,
    cloak: null,
    boots: null,
    gloves: null,
    belt: null,
    headband: null,
    wondrous: []
  };
  
  // Only clothing in inventory
  character.inventory = {
    cp: 0,
    sp: 0,
    gp: 0, // Starting gold will be earned in tutorial
    ep: 0,
    pp: 0,
    items: clothingItem ? [createItemReference(clothingItem, 1)] : []
  };
  
  // Reset HP to max
  character.hitPoints.current = character.hitPoints.max;
  
  // Reset hit dice
  character.hitDice.current = character.hitDice.total;
  
  // Reset spell slots to full
  if (character.spellcasting?.spellSlots) {
    Object.keys(character.spellcasting.spellSlots).forEach(level => {
      const slot = character.spellcasting.spellSlots[level];
      if (typeof slot === 'object') {
        slot.current = slot.max;
      }
    });
  }
  
  // Reset feature uses
  if (character.features) {
    character.features.forEach(feature => {
      if (feature.uses) {
        feature.uses.current = feature.uses.max;
      }
    });
  }
  
  // Clear status effects
  character.statusEffects = [];
  
  return character;
};

/**
 * Hero template definitions
 * These define the class/race/skills but NOT equipment (acquired during play)
 */
const HERO_TEMPLATES = {
  cleric: {
    name: 'Thorin Ironfaith',
    race: 'Hill Dwarf',
    characterClass: 'Cleric',
    subclass: 'Life Domain',
    level: 3,
    abilityScores: {
      strength: { base: 14, bonus: 0 },
      dexterity: { base: 10, bonus: 0 },
      constitution: { base: 15, bonus: 2 }, // +2 Background (Acolyte)
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 16, bonus: 1 }, // +1 Background (Acolyte)
      charisma: { base: 11, bonus: 0 }
    },
    skills: ['insight', 'religion', 'medicine', 'history'],
    background: {
      name: 'Acolyte',
      trait: 'I see omens in every event and action.',
      ideal: 'Tradition. The ancient traditions of worship and sacrifice must be preserved and upheld.',
      bond: 'I will do anything to protect the temple where I served.',
      flaw: 'I judge others harshly, and myself even more severely.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/cleric_male_dwarf.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/cleric_male_dwarf_token.webp'
    },
    hitDie: 'd8',
    spellcastingAbility: 'wisdom',
    cantrips: ['Sacred Flame', 'Guidance', 'Thaumaturgy'],
    defaultPreparedSpells: ['Bless', 'Cure Wounds', 'Healing Word', 'Guiding Bolt', 'Spiritual Weapon', 'Lesser Restoration'],
    features: [
      { id: 'disciple-of-life', name: 'Disciple of Life', source: 'Life Domain', description: 'Healing spells heal additional HP equal to 2 + spell level.' }
    ],
    proficiencies: {
      armor: ['Light Armor', 'Medium Armor', 'Heavy Armor', 'Shields'],
      weapons: ['Simple Weapons'],
      tools: [],
      languages: ['Common', 'Dwarvish', 'Celestial']
    }
  },
  
  wizard: {
    name: 'Elara Moonwhisper',
    race: 'High Elf',
    characterClass: 'Wizard',
    subclass: 'School of Evocation',
    level: 3,
    abilityScores: {
      strength: { base: 8, bonus: 0 },
      dexterity: { base: 14, bonus: 2 }, // +2 Background (Sage)
      constitution: { base: 14, bonus: 0 },
      intelligence: { base: 17, bonus: 1 }, // +1 Background (Sage)
      wisdom: { base: 12, bonus: 0 },
      charisma: { base: 11, bonus: 0 }
    },
    skills: ['arcana', 'history', 'investigation', 'insight', 'perception'],
    background: {
      name: 'Sage',
      trait: 'I use polysyllabic words that convey the impression of great erudition.',
      ideal: 'Knowledge. The path to power and self-improvement is through knowledge.',
      bond: 'I have an ancient text that holds terrible secrets that must not fall into the wrong hands.',
      flaw: 'I am easily distracted by the promise of information.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/wizard_female_highelf.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/wizard_female_highelf_token.webp'
    },
    hitDie: 'd6',
    spellcastingAbility: 'intelligence',
    cantrips: ['Fire Bolt', 'Mage Hand', 'Minor Illusion', 'Prestidigitation'],
    defaultPreparedSpells: ['Magic Missile', 'Mage Armor', 'Shield', 'Burning Hands', 'Sleep', 'Detect Magic', 'Misty Step', 'Scorching Ray'],
    features: [
      { id: 'arcane-recovery', name: 'Arcane Recovery', source: 'Wizard', description: 'Once per day during short rest, recover spell slots up to half wizard level (rounded up).', uses: { max: 1, current: 1, resetOn: 'long' } },
      { id: 'sculpt-spells', name: 'Sculpt Spells', source: 'School of Evocation', description: 'Create pockets of safety within evocation spells for allies.' }
    ],
    proficiencies: {
      armor: [],
      weapons: ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light Crossbows'],
      tools: [],
      languages: ['Common', 'Elvish', 'Draconic']
    }
  },
  
  druid: {
    name: 'Sylvaris Greenleaf',
    race: 'Wood Elf',
    characterClass: 'Druid',
    subclass: 'Circle of the Moon',
    level: 3,
    abilityScores: {
      strength: { base: 12, bonus: 0 },
      dexterity: { base: 14, bonus: 2 }, // +2 Background (Outlander)
      constitution: { base: 14, bonus: 0 },
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 16, bonus: 1 }, // +1 Background (Outlander)
      charisma: { base: 10, bonus: 0 }
    },
    skills: ['athletics', 'survival', 'nature', 'perception'],
    background: {
      name: 'Outlander',
      trait: 'I feel far more comfortable around animals than people.',
      ideal: 'Nature. The natural world is more important than all the constructs of civilization.',
      bond: 'An injury to the unspoiled wilderness of my home is an injury to me.',
      flaw: 'I am slow to trust members of other races, tribes, and societies.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/druid_male_woodelf.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/druid_male_woodelf_token.webp'
    },
    hitDie: 'd8',
    spellcastingAbility: 'wisdom',
    cantrips: ['Shillelagh', 'Druidcraft'],
    defaultPreparedSpells: ['Entangle', 'Goodberry', 'Thunderwave', 'Barkskin', 'Moonbeam'],
    features: [
      { id: 'wild-shape', name: 'Wild Shape', source: 'Druid', description: 'Transform into a beast up to CR 1 (no flying).', uses: { max: 2, current: 2, resetOn: 'short' } },
      { id: 'combat-wild-shape', name: 'Combat Wild Shape', source: 'Circle of the Moon', description: 'Use Wild Shape as bonus action. Can transform into beasts up to CR 1.' }
    ],
    proficiencies: {
      armor: ['Light Armor', 'Medium Armor', 'Shields'],
      weapons: ['Clubs', 'Daggers', 'Darts', 'Javelins', 'Maces', 'Quarterstaffs', 'Scimitars', 'Sickles', 'Slings', 'Spears'],
      tools: ['Herbalism Kit'],
      languages: ['Common', 'Elvish', 'Druidic']
    }
  },
  
  rogue: {
    name: 'Lila Tealeaf',
    race: 'Lightfoot Halfling',
    characterClass: 'Rogue',
    subclass: 'Thief',
    level: 3,
    abilityScores: {
      strength: { base: 10, bonus: 0 },
      dexterity: { base: 17, bonus: 2 }, // +2 Background (Criminal)
      constitution: { base: 14, bonus: 0 },
      intelligence: { base: 12, bonus: 0 },
      wisdom: { base: 10, bonus: 0 },
      charisma: { base: 13, bonus: 1 } // +1 Background (Criminal)
    },
    skills: ['deception', 'stealth', 'acrobatics', 'investigation', 'perception', 'sleightOfHand'],
    expertise: ['stealth', 'sleightOfHand'],
    background: {
      name: 'Criminal',
      trait: 'I always have a plan for what to do when things go wrong.',
      ideal: 'Freedom. Chains are meant to be broken, as are those who would forge them.',
      bond: 'I will become the greatest thief that ever lived.',
      flaw: 'I turn tail and run when things look bad.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/rogue_female_halfling.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/rogue_female_halfling_token.webp'
    },
    hitDie: 'd8',
    spellcastingAbility: null,
    cantrips: [],
    defaultPreparedSpells: [],
    features: [
      { id: 'sneak-attack', name: 'Sneak Attack', source: 'Rogue', description: 'Deal extra 2d6 damage once per turn when you have advantage or an ally is within 5ft of target.', sneakAttackDice: 2 },
      { id: 'cunning-action', name: 'Cunning Action', source: 'Rogue', description: 'Bonus action to Dash, Disengage, or Hide.' },
      { id: 'fast-hands', name: 'Fast Hands', source: 'Thief', description: 'Use Cunning Action to make Sleight of Hand checks, use thieves\' tools, or Use an Object.' },
      { id: 'second-story-work', name: 'Second-Story Work', source: 'Thief', description: 'Climbing costs no extra movement. Running jump distance increases by DEX modifier feet.' }
    ],
    proficiencies: {
      armor: ['Light Armor'],
      weapons: ['Simple Weapons', 'Hand Crossbows', 'Longswords', 'Rapiers', 'Shortswords'],
      tools: ['Thieves\' Tools'],
      languages: ['Common', 'Halfling', 'Thieves\' Cant']
    }
  },
  
  monk: {
    name: 'Zaris Darkstride',
    race: 'Drow',
    characterClass: 'Monk',
    subclass: 'Way of Shadow',
    level: 3,
    abilityScores: {
      strength: { base: 10, bonus: 0 },
      dexterity: { base: 16, bonus: 2 }, // +2 Background (Urchin)
      constitution: { base: 14, bonus: 0 },
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 15, bonus: 0 },
      charisma: { base: 11, bonus: 1 } // +1 Background (Urchin)
    },
    skills: ['sleightOfHand', 'stealth', 'acrobatics', 'athletics', 'perception'],
    background: {
      name: 'Urchin',
      trait: 'I hide scraps of food and trinkets away in my pockets.',
      ideal: 'Change. The low are lifted up, and the high and mighty are brought down.',
      bond: 'I owe my survival to another urchin who taught me to live on the streets.',
      flaw: 'Gold seems like a lot of money to me, and I will do anything to get more of it.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/monk_female_drow.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/monk_female_drow_token.webp'
    },
    hitDie: 'd8',
    spellcastingAbility: null,
    cantrips: [],
    defaultPreparedSpells: [],
    features: [
      { id: 'unarmored-defense-monk', name: 'Unarmored Defense', source: 'Monk', description: 'AC = 10 + DEX modifier + WIS modifier when not wearing armor.' },
      { id: 'martial-arts', name: 'Martial Arts', source: 'Monk', description: 'Use DEX for unarmed strikes and monk weapons. 1d4 unarmed damage. Bonus action unarmed strike.', martialArtsDie: 'd4' },
      { id: 'focus-points', name: 'Ki', source: 'Monk', description: 'Spend Ki points for Flurry of Blows, Patient Defense, or Step of the Wind.', uses: { max: 3, current: 3, resetOn: 'short' } },
      { id: 'unarmored-movement', name: 'Unarmored Movement', source: 'Monk', description: 'Speed increases by 10 feet while not wearing armor.', speedBonus: 10 },
      { id: 'shadow-arts', name: 'Shadow Arts', source: 'Way of Shadow', description: 'Spend 2 ki to cast Darkness, Darkvision, Pass without Trace, or Silence.' }
    ],
    proficiencies: {
      armor: [],
      weapons: ['Simple Weapons', 'Shortswords'],
      tools: [],
      languages: ['Common', 'Elvish', 'Undercommon']
    }
  },
  
  illusionist: {
    name: 'Fizwick Sparklefingers',
    race: 'Forest Gnome',
    characterClass: 'Wizard',
    subclass: 'School of Illusion',
    level: 3,
    abilityScores: {
      strength: { base: 8, bonus: 0 },
      dexterity: { base: 14, bonus: 1 }, // +1 Background (Entertainer)
      constitution: { base: 14, bonus: 0 },
      intelligence: { base: 17, bonus: 2 }, // +2 Background (Entertainer)
      wisdom: { base: 12, bonus: 0 },
      charisma: { base: 11, bonus: 0 }
    },
    skills: ['acrobatics', 'performance', 'arcana', 'investigation'],
    background: {
      name: 'Entertainer',
      trait: 'I love a good insult, even one directed at me.',
      ideal: 'Creativity. The world is in need of new ideas and bold action.',
      bond: 'I want to be famous, whatever it takes.',
      flaw: 'I have trouble keeping my true feelings hidden. My sharp tongue lands me in trouble.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/illusionist_male_gnome.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/illusionist_male_gnome_token.webp'
    },
    hitDie: 'd6',
    spellcastingAbility: 'intelligence',
    cantrips: ['Minor Illusion', 'Mage Hand', 'Ray of Frost', 'Friends'],
    defaultPreparedSpells: ['Silent Image', 'Disguise Self', 'Color Spray', 'Shield', 'Magic Missile', 'Mirror Image', 'Invisibility', 'Phantasmal Force'],
    features: [
      { id: 'arcane-recovery', name: 'Arcane Recovery', source: 'Wizard', description: 'Once per day during short rest, recover spell slots up to half wizard level (rounded up).', uses: { max: 1, current: 1, resetOn: 'long' } },
      { id: 'improved-minor-illusion', name: 'Improved Minor Illusion', source: 'School of Illusion', description: 'Minor Illusion cantrip creates both sound and image with a single casting.' }
    ],
    proficiencies: {
      armor: [],
      weapons: ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light Crossbows'],
      tools: [],
      languages: ['Common', 'Gnomish', 'Sylvan']
    }
  },
  
  ranger: {
    name: 'Kaelen Shadowwalker',
    race: 'Human',
    characterClass: 'Ranger',
    subclass: 'Gloom Stalker',
    level: 3,
    abilityScores: {
      strength: { base: 12, bonus: 1 }, // +1 Background (Urban Bounty Hunter)
      dexterity: { base: 16, bonus: 1 }, // +1 Background (Urban Bounty Hunter)
      constitution: { base: 14, bonus: 1 }, // +1 Background (Urban Bounty Hunter)
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 15, bonus: 0 },
      charisma: { base: 9, bonus: 0 }
    },
    skills: ['stealth', 'insight', 'survival', 'nature', 'perception'],
    background: {
      name: 'Urban Bounty Hunter',
      trait: 'I am incredibly slow to trust. Those who seem the fairest often have the most to hide.',
      ideal: 'Redemption. There\'s a spark of good in everyone.',
      bond: 'I was cheated out of my fair share of the profits, and I want to get my due.',
      flaw: 'I have a "tell" that reveals when I\'m lying.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/gloomstalker_male_human.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/gloomstalker_male_human_token.webp'
    },
    hitDie: 'd10',
    spellcastingAbility: 'wisdom',
    cantrips: [],
    defaultPreparedSpells: ['Hunter\'s Mark', 'Zephyr Strike', 'Absorb Elements', 'Disguise Self'],
    features: [
      { id: 'favored-enemy', name: 'Favored Enemy', source: 'Ranger', description: 'Advantage on Survival checks to track and INT checks to recall info about chosen enemy types.' },
      { id: 'deft-explorer', name: 'Natural Explorer', source: 'Ranger', description: 'Ignore difficult terrain, advantage on initiative, advantage on attacks against creatures that haven\'t acted.' },
      { id: 'fighting-style-two-weapon', name: 'Fighting Style: Two-Weapon Fighting', source: 'Ranger', description: 'Add ability modifier to damage of off-hand attacks.' },
      { id: 'dread-ambusher', name: 'Dread Ambusher', source: 'Gloom Stalker', description: '+WIS to initiative. Extra attack on first turn dealing +1d8 damage.' },
      { id: 'umbral-sight', name: 'Umbral Sight', source: 'Gloom Stalker', description: 'Darkvision 60ft (or +30ft if you have it). Invisible to creatures relying on darkvision.' }
    ],
    proficiencies: {
      armor: ['Light Armor', 'Medium Armor', 'Shields'],
      weapons: ['Simple Weapons', 'Martial Weapons'],
      tools: [],
      languages: ['Common', 'Goblin', 'Undercommon']
    }
  },
  
  barbarian: {
    name: 'Garrok the Breaker',
    race: 'Human',
    characterClass: 'Barbarian',
    subclass: 'Path of the Berserker',
    level: 3,
    abilityScores: {
      strength: { base: 16, bonus: 2 }, // +2 Background (Gladiator)
      dexterity: { base: 14, bonus: 0 },
      constitution: { base: 15, bonus: 1 }, // +1 Background (Gladiator)
      intelligence: { base: 9, bonus: 0 },
      wisdom: { base: 11, bonus: 0 },
      charisma: { base: 11, bonus: 0 }
    },
    skills: ['acrobatics', 'performance', 'athletics', 'intimidation'],
    background: {
      name: 'Gladiator',
      trait: 'I love a good insult, even one directed at me.',
      ideal: 'Glory. I must earn glory in battle, for myself and my clan.',
      bond: 'The weapon I wield is a family heirloom, and I must prove myself worthy of it.',
      flaw: 'I have a weakness for the vices of the city, especially hard drink.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/barbarian_male_human.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/barbarian_male_human_token.webp'
    },
    hitDie: 'd12',
    spellcastingAbility: null,
    cantrips: [],
    defaultPreparedSpells: [],
    features: [
      { id: 'rage', name: 'Rage', source: 'Barbarian', description: '+2 melee damage, advantage on STR checks/saves, resistance to B/P/S damage.', uses: { max: 3, current: 3, resetOn: 'long' }, rageDamage: 2 },
      { id: 'unarmored-defense-barbarian', name: 'Unarmored Defense', source: 'Barbarian', description: 'AC = 10 + DEX modifier + CON modifier when not wearing armor.' },
      { id: 'reckless-attack', name: 'Reckless Attack', source: 'Barbarian', description: 'Advantage on STR melee attacks this turn, but attacks against you have advantage.' },
      { id: 'danger-sense', name: 'Danger Sense', source: 'Barbarian', description: 'Advantage on DEX saves against effects you can see.' },
      { id: 'frenzy', name: 'Frenzy', source: 'Path of the Berserker', description: 'While raging, make a bonus action melee attack each turn. Suffer 1 exhaustion when rage ends.' }
    ],
    proficiencies: {
      armor: ['Light Armor', 'Medium Armor', 'Shields'],
      weapons: ['Simple Weapons', 'Martial Weapons'],
      tools: [],
      languages: ['Common', 'Orc']
    }
  },
  
  sorcerer: {
    name: 'Vorjurn Lightningcaller',
    race: 'Dragonborn',
    characterClass: 'Sorcerer',
    subclass: 'Draconic Bloodline (Blue)',
    level: 3,
    abilityScores: {
      strength: { base: 12, bonus: 0 },
      dexterity: { base: 14, bonus: 0 },
      constitution: { base: 14, bonus: 0 },
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 10, bonus: 0 },
      charisma: { base: 16, bonus: 2 } // +2 Background (Noble), +1 already in base
    },
    skills: ['history', 'persuasion', 'arcana', 'intimidation'],
    background: {
      name: 'Noble',
      trait: 'My eloquent flattery makes everyone I talk to feel like the most wonderful person in the world.',
      ideal: 'Responsibility. It is my duty to respect the authority of those above me, just as those below me must respect mine.',
      bond: 'The common folk love me for my kindness and generosity.',
      flaw: 'I secretly believe that everyone is beneath me.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/sorcerer_male_bluedragonborn.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/sorcerer_male_bluedragonborn_token.webp'
    },
    hitDie: 'd6',
    spellcastingAbility: 'charisma',
    cantrips: ['Shocking Grasp', 'Light', 'Mage Hand', 'Prestidigitation'],
    defaultPreparedSpells: ['Witch Bolt', 'Thunderwave', 'Shield', 'Shatter'],
    features: [
      { id: 'breath-weapon', name: 'Breath Weapon', source: 'Dragonborn', description: '5x30 ft line of lightning. 2d6 damage (DEX save for half).', uses: { max: 1, current: 1, resetOn: 'short' } },
      { id: 'draconic-resilience', name: 'Draconic Resilience', source: 'Sorcerer', description: 'HP max increases by 1 per sorcerer level. AC = 13 + DEX when not wearing armor.' },
      { id: 'font-of-magic', name: 'Font of Magic', source: 'Sorcerer', description: 'Sorcery Points: 3. Convert spell slots to points or points to slots.', sorceryPoints: { max: 3, current: 3 } },
      { id: 'metamagic', name: 'Metamagic', source: 'Sorcerer', description: 'Twinned Spell (target two creatures), Quickened Spell (cast as bonus action).', metamagicOptions: ['twinned-spell', 'quickened-spell'] }
    ],
    proficiencies: {
      armor: [],
      weapons: ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light Crossbows'],
      tools: [],
      languages: ['Common', 'Draconic']
    }
  },
  
  fighter: {
    name: 'Darius Steelheart',
    race: 'Human',
    characterClass: 'Fighter',
    subclass: 'Battle Master',
    level: 3,
    abilityScores: {
      strength: { base: 16, bonus: 2 }, // +2 Background (Soldier)
      dexterity: { base: 14, bonus: 0 },
      constitution: { base: 16, bonus: 1 }, // +1 Background (Soldier)
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 10, bonus: 0 },
      charisma: { base: 10, bonus: 0 }
    },
    skills: ['athletics', 'intimidation', 'survival', 'perception'],
    background: {
      name: 'Soldier',
      trait: 'I can stare down a hell hound without flinching.',
      ideal: 'Might. In life as in war, the stronger force wins.',
      bond: 'I fight for those who cannot fight for themselves.',
      flaw: 'I obey the law, even if the law causes misery.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/fighter_male_human.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'
    },
    hitDie: 'd10',
    spellcastingAbility: null,
    cantrips: [],
    defaultPreparedSpells: [],
    features: [
      { id: 'fighting-style-defense', name: 'Fighting Style: Defense', source: 'Fighter', description: '+1 AC while wearing armor.' },
      { id: 'second-wind', name: 'Second Wind', source: 'Fighter', description: 'Bonus action to heal 1d10 + fighter level HP.', uses: { max: 1, current: 1, resetOn: 'short' } },
      { id: 'action-surge', name: 'Action Surge', source: 'Fighter', description: 'Take one additional action on your turn.', uses: { max: 1, current: 1, resetOn: 'short' } },
      { id: 'combat-superiority', name: 'Combat Superiority', source: 'Battle Master', description: '4 Superiority Dice (d8). Maneuvers: Precision Attack, Trip Attack, Riposte.', superiorityDice: { count: 4, die: 'd8', current: 4 } }
    ],
    proficiencies: {
      armor: ['Light Armor', 'Medium Armor', 'Heavy Armor', 'Shields'],
      weapons: ['Simple Weapons', 'Martial Weapons'],
      tools: [],
      languages: ['Common', 'Dwarvish']
    }
  },
  
  paladin: {
    name: 'Seraphina Lightbringer',
    race: 'Aasimar',
    characterClass: 'Paladin',
    subclass: 'Oath of Devotion',
    level: 3,
    abilityScores: {
      strength: { base: 16, bonus: 1 }, // +1 Background (Acolyte)
      dexterity: { base: 10, bonus: 0 },
      constitution: { base: 14, bonus: 0 },
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 10, bonus: 0 },
      charisma: { base: 16, bonus: 2 } // +2 Background (Acolyte)
    },
    skills: ['insight', 'religion', 'athletics', 'persuasion'],
    background: {
      name: 'Acolyte',
      trait: 'I quote (or misquote) sacred texts and proverbs in almost every situation.',
      ideal: 'Faith. I trust that my deity will guide my actions.',
      bond: 'I seek to preserve a sacred text that my enemies consider heretical and seek to destroy.',
      flaw: 'I am inflexible in my thinking.'
    },
    images: {
      portrait: '/assets/characterportraits/character_portraits_hero/paladin_female_aasimar.webp',
      token: '/assets/characterportraits/character_portraits_hero_tokens/paladin_female_aasimar_token.webp'
    },
    hitDie: 'd10',
    spellcastingAbility: 'charisma',
    cantrips: [],
    defaultPreparedSpells: ['Divine Favor', 'Shield of Faith', 'Protection from Evil and Good', 'Sanctuary', 'Cure Wounds', 'Bless'],
    features: [
      { id: 'divine-sense', name: 'Divine Sense', source: 'Paladin', description: 'Detect celestials, fiends, and undead within 60 feet.', uses: { max: 4, current: 4, resetOn: 'long' } },
      { id: 'lay-on-hands', name: 'Lay on Hands', source: 'Paladin', description: 'Pool of 15 HP to heal or cure disease/poison (5 HP per condition).', layOnHandsPool: { max: 15, current: 15 } },
      { id: 'fighting-style-dueling', name: 'Fighting Style: Dueling', source: 'Paladin', description: '+2 damage when wielding a melee weapon in one hand and no other weapons.' },
      { id: 'paladins-smite', name: 'Divine Smite', source: 'Paladin', description: 'Expend spell slot to deal +2d8 radiant damage (+1d8 per slot level above 1st, +1d8 vs undead/fiends).' },
      { id: 'sacred-weapon', name: 'Sacred Weapon', source: 'Oath of Devotion', description: 'Channel Divinity: Add CHA to attack rolls for 1 minute. Weapon emits bright light.', uses: { max: 1, current: 1, resetOn: 'short' } }
    ],
    proficiencies: {
      armor: ['Light Armor', 'Medium Armor', 'Heavy Armor', 'Shields'],
      weapons: ['Simple Weapons', 'Martial Weapons'],
      tools: [],
      languages: ['Common', 'Celestial']
    }
  }
};

/**
 * Build a full character from a template without loading spells (fallback)
 * @param {Object} template - Hero template from HERO_TEMPLATES
 * @returns {Object} - Full character object without spell data
 */
const buildCharacterFromTemplateWithoutSpells = (template) => {
  // Create base character
  const character = createPlayerCharacter({
    name: template.name,
    race: template.race,
    characterClass: template.characterClass,
    level: template.level,
    abilityScores: template.abilityScores
  });
  
  // Set ID based on template
  const templateKey = Object.keys(HERO_TEMPLATES).find(
    key => HERO_TEMPLATES[key].name === template.name
  );
  character.id = `hero-${templateKey}-${template.name.split(' ')[0].toLowerCase()}`;
  
  // Set subclass
  character.subclass = template.subclass;
  
  // Set skills
  template.skills.forEach(skillName => {
    if (character.skills[skillName]) {
      character.skills[skillName].proficient = true;
    }
  });
  
  // Set expertise (for rogues)
  if (template.expertise) {
    template.expertise.forEach(skillName => {
      if (character.skills[skillName]) {
        character.skills[skillName].expertise = true;
      }
    });
  }
  
  // Calculate HP
  const conScore = template.abilityScores.constitution.base + template.abilityScores.constitution.bonus;
  character.hitDice.die = template.hitDie;
  character.hitDice.total = template.level;
  character.hitDice.current = template.level;
  
  // Extra HP for special cases
  let bonusHP = 0;
  if (template.race === 'Hill Dwarf') bonusHP = template.level;
  if (template.subclass?.includes('Draconic')) bonusHP = template.level;
  
  character.hitPoints.max = calculateHP(template.hitDie, conScore, template.level) + bonusHP;
  character.hitPoints.current = character.hitPoints.max;
  
  // Set background
  character.background = template.background;
  
  // Set images
  character.images = template.images;
  
  // Set folder
  character.folder = 'Co-op Heroes';
  
  // Set proficiencies
  character.proficiencies = template.proficiencies;
  
  // Set up spellcasting without loading actual spells
  if (template.spellcastingAbility) {
    character.spellcasting.ability = template.spellcastingAbility;
    
    // Create placeholder spell references with just names
    character.spellcasting.cantrips = template.cantrips.map(name => ({
      id: `spell-${name.toLowerCase().replace(/\s+/g, '-')}`,
      name: name,
      level: 0,
      description: 'Spell data not loaded - compendium unavailable'
    }));
    
    character.spellcasting.knownSpells = template.defaultPreparedSpells.map(name => ({
      id: `spell-${name.toLowerCase().replace(/\s+/g, '-')}`,
      name: name,
      level: 1,
      description: 'Spell data not loaded - compendium unavailable'
    }));
    
    character.spellcasting.preparedSpells = character.spellcasting.knownSpells.map(s => s.id);
    
    // Set spell slots
    character.spellcasting.spellSlots = getSpellSlots(template.characterClass, template.level);
  }
  
  // Add features
  character.features = template.features.map(f => createFeature(f));
  
  // Calculate AC
  const dexMod = Math.floor((template.abilityScores.dexterity.base + template.abilityScores.dexterity.bonus - 10) / 2);
  const wisMod = Math.floor((template.abilityScores.wisdom.base + template.abilityScores.wisdom.bonus - 10) / 2);
  const conMod = Math.floor((template.abilityScores.constitution.base + template.abilityScores.constitution.bonus - 10) / 2);
  
  if (template.characterClass === 'Monk') {
    character.armorClass.base = 10;
    character.armorClass.total = 10 + dexMod + wisMod;
  } else if (template.characterClass === 'Barbarian') {
    character.armorClass.base = 10;
    character.armorClass.total = 10 + dexMod + conMod;
  } else if (template.subclass?.includes('Draconic')) {
    character.armorClass.base = 13;
    character.armorClass.total = 13 + dexMod;
  } else {
    character.armorClass.base = 10;
    character.armorClass.total = 10 + dexMod;
  }
  
  // Empty equipment and inventory
  character.equipment = {
    armor: null,
    shield: null,
    mainHand: null,
    offHand: null,
    ring1: null,
    ring2: null,
    necklace: null,
    cloak: null,
    boots: null,
    gloves: null,
    belt: null,
    headband: null,
    wondrous: []
  };
  
  character.inventory = {
    cp: 0,
    sp: 0,
    gp: 0,
    ep: 0,
    pp: 0,
    items: [],
    // Individual sponsor tokens for each character
    sponsorTokens: {
      green: 0,
      blue: 0,
      red: 0
    }
  };
  
  return character;
};

/**
 * Build a full character from a template
 * @param {Object} template - Hero template from HERO_TEMPLATES
 * @returns {Promise<Object>} - Full character object
 */
const buildCharacterFromTemplate = async (template) => {
  // Create base character
  const character = createPlayerCharacter({
    name: template.name,
    race: template.race,
    characterClass: template.characterClass,
    level: template.level,
    abilityScores: template.abilityScores
  });
  
  // Set ID based on template
  const templateKey = Object.keys(HERO_TEMPLATES).find(
    key => HERO_TEMPLATES[key].name === template.name
  );
  character.id = `hero-${templateKey}-${template.name.split(' ')[0].toLowerCase()}`;
  
  // Set subclass
  character.subclass = template.subclass;
  
  // Set skills
  template.skills.forEach(skillName => {
    if (character.skills[skillName]) {
      character.skills[skillName].proficient = true;
    }
  });
  
  // Set expertise (for rogues)
  if (template.expertise) {
    template.expertise.forEach(skillName => {
      if (character.skills[skillName]) {
        character.skills[skillName].expertise = true;
      }
    });
  }
  
  // Calculate HP
  const conScore = template.abilityScores.constitution.base + template.abilityScores.constitution.bonus;
  character.hitDice.die = template.hitDie;
  character.hitDice.total = template.level;
  character.hitDice.current = template.level;
  
  // Extra HP for special cases
  let bonusHP = 0;
  if (template.race === 'Hill Dwarf') bonusHP = template.level; // Dwarven Toughness
  if (template.subclass?.includes('Draconic')) bonusHP = template.level; // Draconic Resilience
  
  character.hitPoints.max = calculateHP(template.hitDie, conScore, template.level) + bonusHP;
  character.hitPoints.current = character.hitPoints.max;
  
  // Set background
  character.background = template.background;
  
  // Set images
  character.images = template.images;
  
  // Set folder
  character.folder = 'Co-op Heroes';
  
  // Set proficiencies
  character.proficiencies = template.proficiencies;
  
  // Load spells from compendium
  if (template.spellcastingAbility) {
    character.spellcasting.ability = template.spellcastingAbility;
    
    // Load cantrips
    if (template.cantrips.length > 0) {
      const cantrips = await getSpellReferences(template.cantrips);
      character.spellcasting.cantrips = cantrips;
    }
    
    // Load prepared/known spells
    if (template.defaultPreparedSpells.length > 0) {
      const spells = await getSpellReferences(template.defaultPreparedSpells);
      character.spellcasting.knownSpells = spells;
      character.spellcasting.preparedSpells = spells.map(s => s.id);
    }
    
    // Set spell slots
    character.spellcasting.spellSlots = getSpellSlots(template.characterClass, template.level);
  }
  
  // Add features
  character.features = template.features.map(f => createFeature(f));
  
  // Calculate AC (without armor - Unarmored Defense or base 10 + DEX)
  const dexMod = Math.floor((template.abilityScores.dexterity.base + template.abilityScores.dexterity.bonus - 10) / 2);
  const wisMod = Math.floor((template.abilityScores.wisdom.base + template.abilityScores.wisdom.bonus - 10) / 2);
  const conMod = Math.floor((template.abilityScores.constitution.base + template.abilityScores.constitution.bonus - 10) / 2);
  
  if (template.characterClass === 'Monk') {
    character.armorClass.base = 10;
    character.armorClass.total = 10 + dexMod + wisMod;
  } else if (template.characterClass === 'Barbarian') {
    character.armorClass.base = 10;
    character.armorClass.total = 10 + dexMod + conMod;
  } else if (template.subclass?.includes('Draconic')) {
    character.armorClass.base = 13;
    character.armorClass.total = 13 + dexMod;
  } else {
    character.armorClass.base = 10;
    character.armorClass.total = 10 + dexMod;
  }
  
  // Empty equipment and inventory for fresh start
  character.equipment = {
    armor: null,
    shield: null,
    mainHand: null,
    offHand: null,
    ring1: null,
    ring2: null,
    necklace: null,
    cloak: null,
    boots: null,
    gloves: null,
    belt: null,
    headband: null,
    wondrous: []
  };
  
  character.inventory = {
    cp: 0,
    sp: 0,
    gp: 0,
    ep: 0,
    pp: 0,
    items: []
  };
  
  return character;
};

/**
 * Load compendium data and return co-op heroes with proper spells from compendium
 * @returns {Promise<Array>} - Promise resolving to array of hero characters
 */
export const getCoopHeroes = async () => {
  // Try to load compendium data, but don't fail if it's not available
  try {
    await loadCompendiumData('XPHB');
  } catch (error) {
    console.warn('[CoopHeroes] Failed to load XPHB compendium data:', error.message);
  }
  
  try {
    await loadCompendiumData('PHB');
  } catch (error) {
    console.warn('[CoopHeroes] Failed to load PHB compendium data:', error.message);
  }
  
  const heroes = [];
  
  // Build all heroes from templates - with error handling for each hero
  for (const templateKey of Object.keys(HERO_TEMPLATES)) {
    try {
      const character = await buildCharacterFromTemplate(HERO_TEMPLATES[templateKey]);
      heroes.push(character);
    } catch (error) {
      console.error(`[CoopHeroes] Failed to build hero "${templateKey}":`, error.message);
      // Try to build without spells as fallback
      try {
        const character = await buildCharacterFromTemplateWithoutSpells(HERO_TEMPLATES[templateKey]);
        heroes.push(character);
        console.log(`[CoopHeroes] Built hero "${templateKey}" without spells as fallback`);
      } catch (fallbackError) {
        console.error(`[CoopHeroes] Failed to build fallback hero "${templateKey}":`, fallbackError.message);
      }
    }
  }
  
  console.log(`[CoopHeroes] Successfully loaded ${heroes.length} heroes`);
  return heroes;
};

/**
 * Get a specific hero template by class name
 * @param {string} className - Class name to find
 * @returns {Object|null} - Hero template or null
 */
export const getHeroTemplateByClass = (className) => {
  const normalizedClass = className.toLowerCase();
  return Object.values(HERO_TEMPLATES).find(
    t => t.characterClass.toLowerCase() === normalizedClass
  ) || null;
};

/**
 * Get all hero templates
 * @returns {Object} - All hero templates
 */
export const getHeroTemplates = () => HERO_TEMPLATES;

export default {
  getCoopHeroes,
  getHeroTemplates,
  getHeroTemplateByClass,
  createFreshGauntletCharacter
};
