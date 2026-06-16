/**
 * Paladin Utilities - XPHB 2024 Rules
 * Handles Lay on Hands, Channel Divinity, Divine Smite, Auras, and subclass features
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// ========================================================================
// LAY ON HANDS
// ========================================================================

/**
 * Get max Lay on Hands pool (XPHB 2024)
 * Pool = 5 × Paladin level
 * Reset: Long Rest
 * 
 * @param {number} level - Paladin level
 * @returns {number} - Max pool HP
 */
export function getLayOnHandsPool(level) {
  if (level < 1) return 0;
  return level * 5;
}

/**
 * Get conditions that can be removed with Lay on Hands
 * Base: Poisoned (costs 5 HP from pool)
 * Level 14 (Restoring Touch): Blinded, Charmed, Deafened, Frightened, Paralyzed, Stunned
 * 
 * @param {number} level - Paladin level
 * @returns {Array} - Array of removable conditions
 */
export function getLayOnHandsConditions(level) {
  const conditions = [
    { id: 'poisoned', name: 'Poisoned', cost: 5 }
  ];
  
  // Level 14: Restoring Touch
  if (level >= 14) {
    conditions.push(
      { id: 'blinded', name: 'Blinded', cost: 5 },
      { id: 'charmed', name: 'Charmed', cost: 5 },
      { id: 'deafened', name: 'Deafened', cost: 5 },
      { id: 'frightened', name: 'Frightened', cost: 5 },
      { id: 'paralyzed', name: 'Paralyzed', cost: 5 },
      { id: 'stunned', name: 'Stunned', cost: 5 }
    );
  }
  
  return conditions;
}

/**
 * Check if Restoring Touch is available (Level 14+)
 * @param {number} level - Paladin level
 * @returns {boolean}
 */
export function hasRestoringTouch(level) {
  return level >= 14;
}

/**
 * Check if Lay on Hands can be used
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseLayOnHands(character) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const layOnHands = character.layOnHands || 
    character.features?.find(f => f.id === 'lay-on-hands' || f.name?.toLowerCase() === 'lay on hands');
  
  const current = layOnHands?.current ?? layOnHands?.pool?.current ?? 0;
  
  if (current < 1) {
    return { canUse: false, reason: 'Lay on Hands pool empty' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// CHANNEL DIVINITY
// ========================================================================

/**
 * Get max Channel Divinity uses (XPHB 2024)
 * Always 2 uses
 * Reset: 1 on short rest, all on long rest (all on short rest at level 11+)
 * 
 * @param {number} level - Paladin level
 * @returns {number} - Max Channel Divinity uses
 */
export function getMaxChannelDivinityUses(level) {
  if (level < 3) return 0;
  return 2;
}

/**
 * Get Channel Divinity reset behavior
 * Level 3-10: 1 per short rest, all on long rest
 * Level 11+: All on short rest
 * 
 * @param {number} level - Paladin level
 * @returns {Object} - { shortRestRecovery, longRestRecovery }
 */
export function getChannelDivinityReset(level) {
  if (level >= 11) {
    return { shortRestRecovery: 'all', longRestRecovery: 'all' };
  }
  return { shortRestRecovery: 1, longRestRecovery: 'all' };
}

/**
 * Calculate Paladin's spell/ability save DC
 * DC = 8 + Proficiency Bonus + Charisma Modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Save DC
 */
export function getPaladinSaveDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  return 8 + profBonus + chaMod;
}

/**
 * Get Charisma modifier for a character
 * @param {Object} character - Character object
 * @returns {number} - Charisma modifier
 */
export function getCharismaModifier(character) {
  if (!character) return 0;
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  return calculateAbilityModifier(chaScore);
}

// ========================================================================
// DIVINE SENSE
// ========================================================================

/**
 * Check if Divine Sense is available (Level 3+, Channel Divinity)
 * @param {number} level - Paladin level
 * @returns {boolean}
 */
export function hasDivineSense(level) {
  return level >= 3;
}

/**
 * Get Divine Sense details
 * Bonus Action, 10 minutes duration
 * Detects Celestial/Fiend/Undead within 60ft
 * 
 * @returns {Object} - Divine Sense details
 */
export function getDivineSenseDetails() {
  return {
    actionType: 'bonus',
    duration: 10, // minutes
    range: 60, // feet
    detectTypes: ['celestial', 'fiend', 'undead'],
    detectConsecrated: true,
    detectDesecrated: true
  };
}

// ========================================================================
// ABJURE FOES (Level 9+)
// ========================================================================

/**
 * Check if Abjure Foes is available (Level 9+)
 * @param {number} level - Paladin level
 * @returns {boolean}
 */
export function hasAbjureFoes(level) {
  return level >= 9;
}

/**
 * Get Abjure Foes details
 * Magic Action, WIS save vs DC
 * Frightened for 1 minute (speed 0, limited actions)
 * 
 * @param {Object} character - Character object
 * @returns {Object|null} - Abjure Foes details
 */
export function getAbjureFoesDetails(character) {
  if (!character || (character.level || 1) < 9) return null;
  
  const chaMod = getCharismaModifier(character);
  const saveDC = getPaladinSaveDC(character);
  
  return {
    actionType: 'magic',
    maxTargets: Math.max(1, chaMod),
    range: 60,
    saveDC,
    saveAbility: 'wisdom',
    duration: 10, // rounds (1 minute)
    effect: 'frightened',
    speedReduction: 'zero'
  };
}

// ========================================================================
// DIVINE SMITE
// ========================================================================

/**
 * Calculate Divine Smite damage
 * 2d8 + 1d8 per slot level above 1st (max 5d8)
 * +1d8 vs Undead or Fiend
 * 
 * @param {number} slotLevel - Spell slot level used
 * @param {boolean} isUndeadOrFiend - Target is Undead or Fiend
 * @returns {Object} - { dice, diceCount, bonusDice, formula, damageType }
 */
export function getDivineSmiteDamage(slotLevel, isUndeadOrFiend = false) {
  // Base 2d8 + 1d8 per level above 1st
  let diceCount = Math.min(1 + slotLevel, 6); // Cap at 6d8 (5th level slot)
  const bonusDice = isUndeadOrFiend ? 1 : 0;
  const totalDice = diceCount + bonusDice;
  
  return {
    dice: `${totalDice}d8`,
    baseDice: diceCount,
    bonusDice,
    formula: isUndeadOrFiend 
      ? `${diceCount}d8 + 1d8 (vs Undead/Fiend)` 
      : `${diceCount}d8`,
    damageType: 'radiant',
    maxDice: 6 // Max 6d8 total
  };
}

/**
 * Check if Paladin's Smite free use is available (Level 2+)
 * 1 free Divine Smite per long rest
 * 
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasFreeSmite(character) {
  if (!character || (character.level || 1) < 2) return false;
  
  const freeSmite = character.features?.find(f => 
    f.id === 'paladins-smite' || f.id === 'free-smite'
  );
  
  return freeSmite?.uses?.current > 0 || freeSmite === undefined;
}

// ========================================================================
// AURAS
// ========================================================================

/**
 * Get Aura of Protection range
 * Level 6+: 10ft
 * Level 18+: 30ft
 * 
 * @param {number} level - Paladin level
 * @returns {number} - Aura range in feet
 */
export function getAuraRange(level) {
  if (level < 6) return 0;
  if (level >= 18) return 30;
  return 10;
}

/**
 * Get Aura of Protection bonus
 * +CHA modifier to all saving throws (minimum +1)
 * 
 * @param {Object} character - Character object
 * @returns {Object|null} - { bonus, range } or null if not available
 */
export function getAuraOfProtection(character) {
  if (!character || (character.level || 1) < 6) return null;
  
  const level = character.level || 6;
  const chaMod = getCharismaModifier(character);
  const bonus = Math.max(1, chaMod);
  const range = getAuraRange(level);
  
  return {
    bonus,
    range,
    affectsAllies: true,
    affectsSelf: true,
    requiresNotIncapacitated: true
  };
}

/**
 * Check if Aura of Courage is available (Level 10+)
 * Allies in aura are immune to Frightened
 * 
 * @param {number} level - Paladin level
 * @returns {boolean}
 */
export function hasAuraOfCourage(level) {
  return level >= 10;
}

/**
 * Get Aura of Courage details
 * @param {Object} character - Character object
 * @returns {Object|null}
 */
export function getAuraOfCourage(character) {
  if (!character || (character.level || 1) < 10) return null;
  
  const level = character.level || 10;
  const range = getAuraRange(level);
  
  return {
    range,
    effect: 'frightenedImmune',
    affectsAllies: true,
    affectsSelf: true,
    requiresNotIncapacitated: true
  };
}

// ========================================================================
// RADIANT STRIKES (Level 11+)
// ========================================================================

/**
 * Check if Radiant Strikes is available (Level 11+)
 * @param {number} level - Paladin level
 * @returns {boolean}
 */
export function hasRadiantStrikes(level) {
  return level >= 11;
}

/**
 * Get Radiant Strikes damage
 * +1d8 Radiant on melee/unarmed hit
 * 
 * @param {number} level - Paladin level
 * @returns {Object|null} - { dice, damageType } or null
 */
export function getRadiantStrikesDamage(level) {
  if (level < 11) return null;
  
  return {
    dice: '1d8',
    diceCount: 1,
    damageType: 'radiant',
    oncePerTurn: false // Can apply to each hit
  };
}

// ========================================================================
// SPELLCASTING
// ========================================================================

/**
 * Get max prepared spells for Paladin
 * Prepared = half level (rounded up) + CHA modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Max prepared spells
 */
export function getMaxPreparedSpells(character) {
  if (!character) return 1;
  
  const level = character.level || 1;
  const chaMod = getCharismaModifier(character);
  
  return Math.max(1, Math.ceil(level / 2) + chaMod);
}

/**
 * Get Paladin spell slots (half-caster)
 * @param {number} level - Paladin level
 * @returns {Object} - Spell slots by level
 */
export function getPaladinSpellSlots(level) {
  // Half-caster progression
  const slots = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  
  if (level >= 2) slots[1] = 2;
  if (level >= 3) slots[1] = 3;
  if (level >= 5) { slots[1] = 4; slots[2] = 2; }
  if (level >= 7) slots[2] = 3;
  if (level >= 9) { slots[2] = 3; slots[3] = 2; }
  if (level >= 11) slots[3] = 3;
  if (level >= 13) slots[4] = 1;
  if (level >= 15) slots[4] = 2;
  if (level >= 17) slots[4] = 3; slots[5] = 1;
  if (level >= 19) slots[5] = 2;
  
  return slots;
}

// ========================================================================
// SUBCLASS DEFINITIONS
// ========================================================================

/**
 * Paladin Oath spell lists (always prepared)
 */
export const OATH_SPELLS = {
  'devotion': {
    3: ['protection-from-evil-and-good', 'shield-of-faith'],
    5: ['aid', 'zone-of-truth'],
    9: ['beacon-of-hope', 'dispel-magic'],
    13: ['freedom-of-movement', 'guardian-of-faith'],
    17: ['commune', 'flame-strike']
  },
  'glory': {
    3: ['guiding-bolt', 'heroism'],
    5: ['enhance-ability', 'magic-weapon'],
    9: ['haste', 'protection-from-energy'],
    13: ['compulsion', 'freedom-of-movement'],
    17: ['legend-lore', 'yolandes-regal-presence']
  },
  'ancients': {
    3: ['ensnaring-strike', 'speak-with-animals'],
    5: ['misty-step', 'moonbeam'],
    9: ['plant-growth', 'protection-from-energy'],
    13: ['ice-storm', 'stoneskin'],
    17: ['commune-with-nature', 'tree-stride']
  },
  'vengeance': {
    3: ['bane', 'hunters-mark'],
    5: ['hold-person', 'misty-step'],
    9: ['haste', 'protection-from-energy'],
    13: ['banishment', 'dimension-door'],
    17: ['hold-monster', 'scrying']
  }
};

/**
 * Get oath spells for a subclass and level
 * @param {string} subclassId - Oath ID
 * @param {number} level - Paladin level
 * @returns {Array} - Array of spell IDs
 */
export function getOathSpells(subclassId, level) {
  const oath = subclassId?.toLowerCase()
    .replace('oath of ', '')
    .replace('oath of the ', '')
    .replace('-', '');
  
  const oathSpells = OATH_SPELLS[oath];
  if (!oathSpells) return [];
  
  const spells = [];
  Object.entries(oathSpells).forEach(([spellLevel, spellList]) => {
    if (level >= parseInt(spellLevel)) {
      spells.push(...spellList);
    }
  });
  
  return spells;
}

/**
 * Paladin subclass definitions
 */
export const PALADIN_SUBCLASSES = {
  'oath-of-devotion': {
    id: 'oath-of-devotion',
    name: 'Oath of Devotion',
    features: {
      3: [{
        id: 'sacred-weapon',
        name: 'Sacred Weapon',
        description: 'Channel Divinity: Bonus action, weapon gains +CHA to attack rolls and emits bright light 20ft for 1 minute.',
        actionType: 'bonus',
        duration: 10, // rounds
        cost: { channelDivinity: 1 }
      }, {
        id: 'turn-the-unholy',
        name: 'Turn the Unholy',
        description: 'Channel Divinity: Undead and Fiends within 30ft must make WIS save or be turned for 1 minute.',
        actionType: 'magic',
        cost: { channelDivinity: 1 }
      }],
      7: [{
        id: 'aura-of-devotion',
        name: 'Aura of Devotion',
        description: 'You and allies within 10ft (30ft at 18) cannot be charmed.',
        actionType: 'passive'
      }],
      15: [{
        id: 'smite-of-protection',
        name: 'Smite of Protection',
        description: 'Channel Divinity: When you hit with Divine Smite, you and allies within 30ft gain temp HP equal to 1d8 + CHA + Paladin level.',
        actionType: 'free',
        cost: { channelDivinity: 1 }
      }],
      20: [{
        id: 'holy-nimbus',
        name: 'Holy Nimbus',
        description: 'Bonus action: 10 minutes, 30ft sunlight. Enemies starting turn in light take 10 radiant damage. You and allies have advantage on saves vs spells.',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }]
    }
  },
  'oath-of-glory': {
    id: 'oath-of-glory',
    name: 'Oath of Glory',
    features: {
      3: [{
        id: 'peerless-athlete',
        name: 'Peerless Athlete',
        description: 'Channel Divinity: Bonus action, 1 hour, advantage on Athletics/Acrobatics, carry/push/lift doubled, jump distance +10ft.',
        actionType: 'bonus',
        duration: 600, // rounds (1 hour)
        cost: { channelDivinity: 1 }
      }, {
        id: 'inspiring-smite',
        name: 'Inspiring Smite',
        description: 'Channel Divinity: After Divine Smite, grant temp HP equal to 2d8 + Paladin level to allies within 30ft.',
        actionType: 'free',
        cost: { channelDivinity: 1 }
      }],
      7: [{
        id: 'aura-of-alacrity',
        name: 'Aura of Alacrity',
        description: 'You and allies within 10ft (30ft at 18) have +10ft walking speed.',
        actionType: 'passive',
        speedBonus: 10
      }],
      15: [{
        id: 'glorious-defense',
        name: 'Glorious Defense',
        description: 'Reaction: When you or ally within 10ft is hit, add CHA to AC. If attack misses, you can make a weapon attack.',
        actionType: 'reaction',
        uses: { max: 'chaMod', current: 'chaMod', resetOn: 'long rest' }
      }],
      20: [{
        id: 'living-legend',
        name: 'Living Legend',
        description: 'Bonus action: 10 minutes, advantage on CHA checks, once per turn missed attack can hit, failed save can succeed.',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }]
    }
  },
  'oath-of-the-ancients': {
    id: 'oath-of-the-ancients',
    name: 'Oath of the Ancients',
    features: {
      3: [{
        id: 'natures-wrath',
        name: "Nature's Wrath",
        description: 'Channel Divinity: Magic action, creature within 15ft must make STR/DEX save or be restrained by vines.',
        actionType: 'magic',
        cost: { channelDivinity: 1 }
      }, {
        id: 'turn-the-faithless',
        name: 'Turn the Faithless',
        description: 'Channel Divinity: Fey and Fiends within 30ft must make WIS save or be turned for 1 minute.',
        actionType: 'magic',
        cost: { channelDivinity: 1 }
      }],
      7: [{
        id: 'aura-of-warding',
        name: 'Aura of Warding',
        description: 'You and allies within 10ft (30ft at 18) have resistance to spell damage.',
        actionType: 'passive',
        resistance: 'spell'
      }],
      15: [{
        id: 'undying-sentinel',
        name: 'Undying Sentinel',
        description: 'When reduced to 0 HP, drop to 1 HP instead. 1/long rest. Also, no penalties from old age.',
        actionType: 'passive',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }],
      20: [{
        id: 'elder-champion',
        name: 'Elder Champion',
        description: 'Bonus action: 1 minute, regain 10 HP at start of turn if not incapacitated. Spells cost -1 slot. Enemies within 10ft have disadvantage vs your spells.',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }]
    }
  },
  'oath-of-vengeance': {
    id: 'oath-of-vengeance',
    name: 'Oath of Vengeance',
    features: {
      3: [{
        id: 'vow-of-enmity',
        name: 'Vow of Enmity',
        description: 'Channel Divinity: Bonus action, mark creature within 30ft. Advantage on attacks vs target for 1 minute.',
        actionType: 'bonus',
        duration: 10, // rounds
        cost: { channelDivinity: 1 }
      }, {
        id: 'abjure-enemy',
        name: 'Abjure Enemy',
        description: 'Channel Divinity: Magic action, creature within 60ft must make WIS save or be frightened and speed 0 for 1 minute.',
        actionType: 'magic',
        cost: { channelDivinity: 1 }
      }],
      7: [{
        id: 'relentless-avenger',
        name: 'Relentless Avenger',
        description: 'When you hit with opportunity attack, you can move up to half your speed immediately after as part of the reaction.',
        actionType: 'passive'
      }],
      15: [{
        id: 'soul-of-vengeance',
        name: 'Soul of Vengeance',
        description: 'When creature under Vow of Enmity makes attack, you can use reaction to make a weapon attack against it.',
        actionType: 'reaction'
      }],
      20: [{
        id: 'avenging-angel',
        name: 'Avenging Angel',
        description: 'Bonus action: 1 hour, sprout wings (60ft fly), aura of menace (enemies within 30ft WIS save or frightened).',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }]
    }
  }
};

/**
 * Get subclass features for a given subclass and level
 * @param {string} subclassId - Subclass ID
 * @param {number} level - Character level
 * @param {Object} character - Character object for calculations
 * @returns {Array} - Array of feature objects
 */
export function getPaladinSubclassFeatures(subclassId, level, character = null) {
  // Normalize subclass ID
  const normalizedId = subclassId?.toLowerCase()
    .replace('oath of the ', 'oath-of-the-')
    .replace('oath of ', 'oath-of-')
    .replace(/ /g, '-');
  
  const subclass = PALADIN_SUBCLASSES[normalizedId];
  if (!subclass) return [];
  
  const features = [];
  Object.entries(subclass.features).forEach(([featureLevel, featureList]) => {
    if (level >= parseInt(featureLevel)) {
      featureList.forEach(feature => {
        // Add level-specific calculations
        if (feature.id === 'glorious-defense' && character) {
          const chaMod = getCharismaModifier(character);
          features.push({
            ...feature,
            uses: { max: Math.max(1, chaMod), current: Math.max(1, chaMod), resetOn: 'long rest' }
          });
        } else if (feature.id === 'aura-of-devotion' || feature.id === 'aura-of-warding' || feature.id === 'aura-of-alacrity') {
          const range = getAuraRange(level);
          features.push({
            ...feature,
            range
          });
        } else {
          features.push(feature);
        }
      });
    }
  });
  
  return features;
}

// ========================================================================
// FEATURE GENERATION
// ========================================================================

/**
 * Get all Paladin features for a given level
 * @param {number} level - Paladin level
 * @param {string} subclass - Subclass ID (optional)
 * @param {Object} character - Character object for calculations
 * @returns {Array} - Array of feature objects
 */
export function getPaladinFeaturesForLevel(level, subclass = null, character = null) {
  const features = [];
  const chaMod = character ? getCharismaModifier(character) : 2;
  const saveDC = character ? getPaladinSaveDC(character) : 13;
  
  // Level 1: Lay on Hands
  if (level >= 1) {
    const pool = getLayOnHandsPool(level);
    const conditions = getLayOnHandsConditions(level);
    
    features.push({
      id: 'lay-on-hands',
      name: 'Lay on Hands',
      description: `Bonus action: Heal HP from pool (${pool} HP total) or spend 5 HP to remove: ${conditions.map(c => c.name).join(', ')}.`,
      level: 1,
      actionType: 'bonus',
      pool: { max: pool, current: pool },
      resetOn: 'long rest'
    });
    
    features.push({
      id: 'spellcasting-paladin',
      name: 'Spellcasting',
      description: 'Cast Paladin spells using Charisma. Prepare spells from the Paladin spell list.',
      level: 1,
      actionType: 'passive'
    });
    
    features.push({
      id: 'weapon-mastery-paladin',
      name: 'Weapon Mastery',
      description: 'You can use mastery properties of 2 proficient weapons. Change on long rest.',
      level: 1,
      actionType: 'passive'
    });
  }
  
  // Level 2: Fighting Style, Paladin's Smite
  if (level >= 2) {
    features.push({
      id: 'fighting-style-paladin',
      name: 'Fighting Style',
      description: 'Choose a Fighting Style feat or Blessed Warrior (+2 Cleric cantrips).',
      level: 2,
      actionType: 'passive',
      requiresChoice: true
    });
    
    features.push({
      id: 'paladins-smite',
      name: "Paladin's Smite",
      description: 'Divine Smite is always prepared. 1/long rest, cast it without expending a spell slot.',
      level: 2,
      actionType: 'passive',
      uses: { max: 1, current: 1, resetOn: 'long rest' }
    });
  }
  
  // Level 3: Channel Divinity
  if (level >= 3) {
    const maxUses = getMaxChannelDivinityUses(level);
    const resetInfo = getChannelDivinityReset(level);
    
    features.push({
      id: 'channel-divinity-paladin',
      name: 'Channel Divinity',
      description: `2 uses. ${resetInfo.shortRestRecovery === 'all' ? 'All' : '1'} on short rest, all on long rest.`,
      level: 3,
      uses: { max: maxUses, current: maxUses, resetOn: 'short rest' },
      actionType: 'resource'
    });
    
    features.push({
      id: 'divine-sense',
      name: 'Divine Sense',
      description: 'Channel Divinity: Bonus action, 10 minutes. Detect Celestials, Fiends, Undead within 60ft. Detect consecrated/desecrated ground.',
      level: 3,
      actionType: 'bonus',
      cost: { channelDivinity: 1 }
    });
  }
  
  // Level 5: Extra Attack, Faithful Steed
  if (level >= 5) {
    features.push({
      id: 'extra-attack-paladin',
      name: 'Extra Attack',
      description: 'Attack twice when you take the Attack action.',
      level: 5,
      actionType: 'passive'
    });
    
    features.push({
      id: 'faithful-steed',
      name: 'Faithful Steed',
      description: 'Find Steed is always prepared. 1/long rest, cast it without expending a spell slot.',
      level: 5,
      actionType: 'passive',
      uses: { max: 1, current: 1, resetOn: 'long rest' }
    });
  }
  
  // Level 6: Aura of Protection
  if (level >= 6) {
    const aura = getAuraOfProtection(character);
    
    features.push({
      id: 'aura-of-protection',
      name: 'Aura of Protection',
      description: `You and allies within ${aura?.range || 10}ft gain +${aura?.bonus || chaMod} to saving throws while you are conscious.`,
      level: 6,
      actionType: 'passive',
      range: aura?.range || 10,
      bonus: aura?.bonus || Math.max(1, chaMod)
    });
  }
  
  // Level 9: Abjure Foes
  if (level >= 9) {
    const abjure = getAbjureFoesDetails(character);
    
    features.push({
      id: 'abjure-foes',
      name: 'Abjure Foes',
      description: `Channel Divinity: Magic action. Up to ${abjure?.maxTargets || chaMod} creatures within 60ft make WIS save (DC ${saveDC}) or are Frightened (speed 0) for 1 minute.`,
      level: 9,
      actionType: 'magic',
      cost: { channelDivinity: 1 }
    });
  }
  
  // Level 10: Aura of Courage
  if (level >= 10) {
    const aura = getAuraOfCourage(character);
    
    features.push({
      id: 'aura-of-courage',
      name: 'Aura of Courage',
      description: `You and allies within ${aura?.range || 10}ft cannot be frightened while you are conscious.`,
      level: 10,
      actionType: 'passive',
      range: aura?.range || 10
    });
  }
  
  // Level 11: Radiant Strikes
  if (level >= 11) {
    features.push({
      id: 'radiant-strikes',
      name: 'Radiant Strikes',
      description: 'Your melee weapon and unarmed strikes deal an extra 1d8 Radiant damage on hit.',
      level: 11,
      actionType: 'passive',
      damage: { dice: '1d8', type: 'radiant' }
    });
  }
  
  // Level 14: Restoring Touch
  if (level >= 14) {
    features.push({
      id: 'restoring-touch',
      name: 'Restoring Touch',
      description: 'Lay on Hands can now remove Blinded, Charmed, Deafened, Frightened, Paralyzed, or Stunned (5 HP per condition).',
      level: 14,
      actionType: 'passive'
    });
  }
  
  // Level 18: Aura Expansion
  if (level >= 18) {
    features.push({
      id: 'aura-expansion',
      name: 'Aura Expansion',
      description: 'Your Aura of Protection and Aura of Courage (and subclass auras) extend to 30ft.',
      level: 18,
      actionType: 'passive'
    });
  }
  
  // Add subclass features
  if (subclass && level >= 3) {
    features.push(...getPaladinSubclassFeatures(subclass, level, character));
  }
  
  return features;
}

export default {
  // Lay on Hands
  getLayOnHandsPool,
  getLayOnHandsConditions,
  hasRestoringTouch,
  canUseLayOnHands,
  // Channel Divinity
  getMaxChannelDivinityUses,
  getChannelDivinityReset,
  getPaladinSaveDC,
  getCharismaModifier,
  // Divine Sense
  hasDivineSense,
  getDivineSenseDetails,
  // Abjure Foes
  hasAbjureFoes,
  getAbjureFoesDetails,
  // Divine Smite
  getDivineSmiteDamage,
  hasFreeSmite,
  // Auras
  getAuraRange,
  getAuraOfProtection,
  hasAuraOfCourage,
  getAuraOfCourage,
  // Radiant Strikes
  hasRadiantStrikes,
  getRadiantStrikesDamage,
  // Spellcasting
  getMaxPreparedSpells,
  getPaladinSpellSlots,
  // Oath Spells
  OATH_SPELLS,
  getOathSpells,
  // Subclasses
  PALADIN_SUBCLASSES,
  getPaladinSubclassFeatures,
  // Feature generation
  getPaladinFeaturesForLevel
};
