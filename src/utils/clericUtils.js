/**
 * Cleric Utilities - XPHB 2024 Rules
 * Handles Channel Divinity, Divine Spark, Turn Undead, Divine Intervention, 
 * Blessed Strikes, and subclass features
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// ========================================================================
// CHANNEL DIVINITY
// ========================================================================

/**
 * Get max Channel Divinity uses (XPHB 2024)
 * Always 2 uses for all levels
 * Reset: 1 use on short rest, all on long rest
 * 
 * @param {number} level - Cleric level
 * @returns {number} - Max Channel Divinity uses
 */
export function getMaxChannelDivinityUses(level) {
  if (level < 2) return 0;
  return 2;
}

/**
 * Calculate Cleric's spell save DC
 * DC = 8 + Proficiency Bonus + Wisdom Modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Spell save DC
 */
export function getClericSaveDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const wisScore = getTotalAbilityScore(character.abilityScores?.wisdom) || 10;
  const wisMod = calculateAbilityModifier(wisScore);
  
  return 8 + profBonus + wisMod;
}

/**
 * Get Wisdom modifier for a character
 * @param {Object} character - Character object
 * @returns {number} - Wisdom modifier
 */
export function getWisdomModifier(character) {
  if (!character) return 0;
  const wisScore = getTotalAbilityScore(character.abilityScores?.wisdom) || 10;
  return calculateAbilityModifier(wisScore);
}

// ========================================================================
// DIVINE SPARK
// ========================================================================

/**
 * Get Divine Spark dice based on level (XPHB 2024)
 * Level 1-6: 1d8
 * Level 7-12: 2d8
 * Level 13-17: 3d8
 * Level 18+: 4d8
 * 
 * @param {number} level - Cleric level
 * @returns {string} - Damage/healing dice (e.g., "2d8")
 */
export function getDivineSparkDice(level) {
  if (level >= 18) return '4d8';
  if (level >= 13) return '3d8';
  if (level >= 7) return '2d8';
  return '1d8';
}

/**
 * Get Divine Spark dice count based on level
 * @param {number} level - Cleric level
 * @returns {number} - Number of d8s
 */
export function getDivineSparkDiceCount(level) {
  if (level >= 18) return 4;
  if (level >= 13) return 3;
  if (level >= 7) return 2;
  return 1;
}

/**
 * Calculate Divine Spark healing
 * Healing = Xd8 + WIS modifier
 * 
 * @param {Object} character - Character object
 * @returns {Object} - { dice, wisMod, formula }
 */
export function getDivineSparkHealing(character) {
  if (!character) return { dice: '1d8', wisMod: 0, formula: '1d8' };
  
  const level = character.level || 1;
  const dice = getDivineSparkDice(level);
  const wisMod = getWisdomModifier(character);
  
  return {
    dice,
    wisMod,
    formula: `${dice}${wisMod >= 0 ? '+' : ''}${wisMod}`
  };
}

/**
 * Calculate Divine Spark damage
 * Damage = Xd8 (half on successful CON save)
 * 
 * @param {Object} character - Character object
 * @returns {Object} - { dice, saveDC, formula, damageType }
 */
export function getDivineSparkDamage(character) {
  if (!character) return { dice: '1d8', saveDC: 8, formula: '1d8', damageType: 'radiant' };
  
  const level = character.level || 1;
  const dice = getDivineSparkDice(level);
  const saveDC = getClericSaveDC(character);
  
  return {
    dice,
    saveDC,
    formula: dice,
    damageType: 'radiant' // Can be necrotic or radiant - player's choice
  };
}

// ========================================================================
// TURN UNDEAD / SEAR UNDEAD
// ========================================================================

/**
 * Check if Sear Undead is available (Level 5+)
 * @param {number} level - Cleric level
 * @returns {boolean} - True if Sear Undead is available
 */
export function hasSearUndead(level) {
  return level >= 5;
}

/**
 * Calculate Sear Undead damage (Level 5+)
 * Damage = WIS modifier d8 Radiant
 * 
 * @param {Object} character - Character object
 * @returns {Object|null} - { dice, formula } or null if not available
 */
export function getSearUndeadDamage(character) {
  if (!character || (character.level || 1) < 5) return null;
  
  const wisMod = Math.max(1, getWisdomModifier(character));
  
  return {
    dice: `${wisMod}d8`,
    formula: `${wisMod}d8 Radiant`,
    diceCount: wisMod
  };
}

// ========================================================================
// DIVINE INTERVENTION
// ========================================================================

/**
 * Check if Divine Intervention is available (Level 10+)
 * @param {number} level - Cleric level
 * @returns {boolean} - True if Divine Intervention is available
 */
export function hasDivineIntervention(level) {
  return level >= 10;
}

/**
 * Get max spell level for Divine Intervention
 * Level 10-19: Level 5 or lower Cleric spells
 * Level 20: Wish spell (Greater Divine Intervention)
 * 
 * @param {number} level - Cleric level
 * @returns {number} - Max spell level (5 for normal, 9 for Wish at 20)
 */
export function getDivineInterventionMaxSpellLevel(level) {
  if (level >= 20) return 9; // Can cast Wish
  if (level >= 10) return 5;
  return 0;
}

/**
 * Check if Greater Divine Intervention is available (Level 20)
 * @param {number} level - Cleric level
 * @returns {boolean} - True if Greater Divine Intervention is available
 */
export function hasGreaterDivineIntervention(level) {
  return level >= 20;
}

// ========================================================================
// BLESSED STRIKES (Level 7+)
// ========================================================================

/**
 * Check if Blessed Strikes is available (Level 7+)
 * @param {number} level - Cleric level
 * @returns {boolean} - True if Blessed Strikes is available
 */
export function hasBlessedStrikes(level) {
  return level >= 7;
}

/**
 * Get Divine Strike damage (Level 7+, choice)
 * Level 7-13: 1d8 Necrotic/Radiant
 * Level 14+: 2d8 Necrotic/Radiant
 * 
 * @param {number} level - Cleric level
 * @returns {Object|null} - { dice, formula } or null if not available
 */
export function getDivineStrikeDamage(level) {
  if (level < 7) return null;
  
  const dice = level >= 14 ? '2d8' : '1d8';
  
  return {
    dice,
    formula: `${dice} Necrotic/Radiant`,
    damageType: 'radiant' // or necrotic - player's choice
  };
}

/**
 * Get Potent Spellcasting bonus (Level 7+, choice)
 * Adds WIS modifier to cantrip damage
 * Level 14+: Also grants 2×WIS temp HP
 * 
 * @param {Object} character - Character object
 * @returns {Object|null} - { damageBonus, tempHp } or null if not available
 */
export function getPotentSpellcastingBonus(character) {
  if (!character || (character.level || 1) < 7) return null;
  
  const level = character.level || 7;
  const wisMod = getWisdomModifier(character);
  
  return {
    damageBonus: wisMod,
    tempHp: level >= 14 ? wisMod * 2 : 0
  };
}

// ========================================================================
// SUBCLASS FEATURES
// ========================================================================

/**
 * Cleric Domain Spell lists (always prepared)
 */
export const DOMAIN_SPELLS = {
  'life': {
    1: ['bless', 'cure-wounds'],
    3: ['lesser-restoration', 'aid'],
    5: ['revivify', 'mass-healing-word'],
    7: ['aura-of-life', 'death-ward'],
    9: ['mass-cure-wounds', 'greater-restoration']
  },
  'light': {
    1: ['burning-hands', 'faerie-fire'],
    3: ['scorching-ray', 'see-invisibility'],
    5: ['daylight', 'fireball'],
    7: ['arcane-eye', 'wall-of-fire'],
    9: ['flame-strike', 'scrying']
  },
  'trickery': {
    1: ['charm-person', 'disguise-self'],
    3: ['invisibility', 'pass-without-trace'],
    5: ['hypnotic-pattern', 'nondetection'],
    7: ['confusion', 'dimension-door'],
    9: ['dominate-person', 'modify-memory']
  },
  'war': {
    1: ['guiding-bolt', 'shield-of-faith'],
    3: ['magic-weapon', 'spiritual-weapon'],
    5: ["crusader's-mantle", 'spirit-guardians'],
    7: ['fire-shield', 'freedom-of-movement'],
    9: ['hold-monster', 'steel-wind-strike']
  }
};

/**
 * Get domain spells for a subclass and level
 * @param {string} subclassId - Domain ID (e.g., 'life', 'light')
 * @param {number} level - Cleric level
 * @returns {Array} - Array of spell IDs that are always prepared
 */
export function getDomainSpells(subclassId, level) {
  const domain = subclassId?.toLowerCase().replace(' domain', '').replace('-domain', '');
  const domainSpells = DOMAIN_SPELLS[domain];
  
  if (!domainSpells) return [];
  
  const spells = [];
  Object.entries(domainSpells).forEach(([spellLevel, spellList]) => {
    if (level >= parseInt(spellLevel)) {
      spells.push(...spellList);
    }
  });
  
  return spells;
}

// ========================================================================
// LIFE DOMAIN
// ========================================================================

/**
 * Calculate Disciple of Life bonus healing (Life Domain Level 3+)
 * Bonus = 2 + spell level
 * 
 * @param {number} spellLevel - Level of the healing spell
 * @returns {number} - Bonus healing
 */
export function getDiscipleOfLifeBonus(spellLevel) {
  return 2 + spellLevel;
}

/**
 * Calculate Blessed Healer self-healing (Life Domain Level 6+)
 * When casting healing spell on another, heal self = spell level + WIS mod
 * 
 * @param {Object} character - Character object
 * @param {number} spellLevel - Level of the healing spell
 * @returns {number} - Self-healing amount
 */
export function getBlessedHealerAmount(character, spellLevel) {
  if (!character || (character.level || 1) < 6) return 0;
  
  const wisMod = getWisdomModifier(character);
  return spellLevel + wisMod;
}

/**
 * Check if Supreme Healing is available (Life Domain Level 17+)
 * @param {number} level - Cleric level
 * @returns {boolean} - True if Supreme Healing is available
 */
export function hasSupremeHealing(level) {
  return level >= 17;
}

// ========================================================================
// LIGHT DOMAIN
// ========================================================================

/**
 * Get max Warding Flare uses (Light Domain Level 3+)
 * Uses = CHA modifier (min 1), or Proficiency bonus at Level 6+
 * 
 * @param {Object} character - Character object
 * @returns {number} - Max uses per long rest
 */
export function getWardingFlareUses(character) {
  if (!character || (character.level || 1) < 3) return 0;
  
  const level = character.level || 3;
  
  if (level >= 6) {
    // Improved Flare: Uses proficiency bonus
    return calculateProficiencyBonus(level);
  }
  
  // Base: Uses CHA modifier (min 1)
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  return Math.max(1, chaMod);
}

// ========================================================================
// TRICKERY DOMAIN
// ========================================================================

/**
 * Check if Invoke Duplicity is available (Trickery Domain Level 6+)
 * @param {number} level - Cleric level
 * @returns {boolean} - True if Invoke Duplicity is available
 */
export function hasInvokeDuplicity(level) {
  return level >= 6;
}

/**
 * Get number of duplicates for Invoke Duplicity (Trickery Domain)
 * Level 6-16: 1 duplicate
 * Level 17+: 4 duplicates (Improved Duplicity)
 * 
 * @param {number} level - Cleric level
 * @returns {number} - Number of duplicates
 */
export function getInvokeDuplicityCount(level) {
  if (level < 6) return 0;
  if (level >= 17) return 4;
  return 1;
}

// ========================================================================
// WAR DOMAIN
// ========================================================================

/**
 * Get War Priest bonus attack uses (War Domain Level 3+)
 * Uses = WIS modifier per long rest
 * 
 * @param {Object} character - Character object
 * @returns {number} - Max bonus attacks per long rest
 */
export function getWarPriestUses(character) {
  if (!character || (character.level || 1) < 3) return 0;
  
  const wisMod = getWisdomModifier(character);
  return Math.max(1, wisMod);
}

/**
 * Check if Avatar of Battle is available (War Domain Level 17+)
 * @param {number} level - Cleric level
 * @returns {boolean} - True if Avatar of Battle is available
 */
export function hasAvatarOfBattle(level) {
  return level >= 17;
}

// ========================================================================
// CLERIC FEATURE GENERATION
// ========================================================================

/**
 * Get all Cleric features for a given level
 * @param {number} level - Cleric level
 * @param {string} subclass - Subclass ID (optional)
 * @param {Object} character - Character object for calculations
 * @returns {Array} - Array of feature objects
 */
export function getClericFeaturesForLevel(level, subclass = null, character = null) {
  const features = [];
  
  // Level 1: Spellcasting
  if (level >= 1) {
    features.push({
      id: 'spellcasting-cleric',
      name: 'Spellcasting',
      description: 'Cast Cleric spells using Wisdom. Prepare spells from the Cleric spell list.',
      level: 1,
      actionType: 'passive'
    });
    features.push({
      id: 'divine-order',
      name: 'Divine Order',
      description: 'Choose Protector (martial weapons, heavy armor) or Thaumaturge (+1 cantrip, WIS to Arcana/Religion).',
      level: 1,
      actionType: 'passive'
    });
  }
  
  // Level 2: Channel Divinity
  if (level >= 2) {
    const maxUses = getMaxChannelDivinityUses(level);
    const divineSparkData = character ? getDivineSparkHealing(character) : { formula: '1d8+WIS' };
    const saveDC = character ? getClericSaveDC(character) : 13;
    
    features.push({
      id: 'channel-divinity',
      name: 'Channel Divinity',
      description: `You have ${maxUses} uses. Regain 1 on short rest, all on long rest.`,
      level: 2,
      uses: { max: maxUses, current: maxUses, resetOn: 'short rest' },
      actionType: 'resource'
    });
    features.push({
      id: 'divine-spark',
      name: 'Divine Spark',
      description: `Magic action, 30ft: Heal ${divineSparkData.formula} HP OR deal ${divineSparkData.formula} necrotic/radiant (CON DC ${saveDC}, half on success).`,
      level: 2,
      actionType: 'magic',
      cost: { channelDivinity: 1 }
    });
    features.push({
      id: 'turn-undead',
      name: 'Turn Undead',
      description: `Magic action, 30ft: Undead must make WIS save (DC ${saveDC}) or become Frightened and Incapacitated for 1 minute.`,
      level: 2,
      actionType: 'magic',
      cost: { channelDivinity: 1 }
    });
  }
  
  // Level 5: Sear Undead
  if (level >= 5) {
    const searDamage = character ? getSearUndeadDamage(character) : { formula: 'WIS mod d8 Radiant' };
    features.push({
      id: 'sear-undead',
      name: 'Sear Undead',
      description: `When Turn Undead fails, the undead takes ${searDamage?.formula || 'WIS mod d8 Radiant'} damage.`,
      level: 5,
      actionType: 'passive'
    });
  }
  
  // Level 7: Blessed Strikes (Choice)
  if (level >= 7) {
    const divineStrike = getDivineStrikeDamage(level);
    const potentSpell = character ? getPotentSpellcastingBonus(character) : { damageBonus: 'WIS', tempHp: 0 };
    
    features.push({
      id: 'blessed-strikes',
      name: 'Blessed Strikes',
      description: level >= 14 
        ? `Choose: Divine Strike (${divineStrike?.dice} weapon damage/turn) OR Potent Spellcasting (+${potentSpell?.damageBonus} cantrip damage, +${potentSpell?.tempHp} temp HP).`
        : `Choose: Divine Strike (${divineStrike?.dice} weapon damage/turn) OR Potent Spellcasting (+${potentSpell?.damageBonus} cantrip damage).`,
      level: 7,
      actionType: 'passive',
      requiresChoice: true,
      choices: ['Divine Strike', 'Potent Spellcasting']
    });
  }
  
  // Level 10: Divine Intervention
  if (level >= 10) {
    const maxSpellLevel = getDivineInterventionMaxSpellLevel(level);
    features.push({
      id: 'divine-intervention',
      name: level >= 20 ? 'Greater Divine Intervention' : 'Divine Intervention',
      description: level >= 20
        ? 'Magic action: Cast Wish or any Cleric spell up to 5th level. No slot/materials. 2d4 days cooldown.'
        : `Magic action: Cast any Cleric spell up to ${maxSpellLevel}th level. No slot/materials. 1/Long Rest.`,
      level: 10,
      uses: level >= 20 ? null : { max: 1, current: 1, resetOn: 'long rest' },
      actionType: 'magic'
    });
  }
  
  // Add subclass features
  if (subclass) {
    features.push(...getClericSubclassFeatures(subclass, level, character));
  }
  
  return features;
}

/**
 * Cleric subclass definitions
 */
export const CLERIC_SUBCLASSES = {
  'life': {
    id: 'life',
    name: 'Life Domain',
    features: {
      3: [{
        id: 'disciple-of-life',
        name: 'Disciple of Life',
        description: 'Healing spells heal extra 2 + spell level HP.',
        actionType: 'passive'
      }],
      6: [{
        id: 'blessed-healer',
        name: 'Blessed Healer',
        description: 'When you cast a healing spell on another, heal yourself spell level + WIS modifier.',
        actionType: 'passive'
      }],
      17: [{
        id: 'supreme-healing',
        name: 'Supreme Healing',
        description: 'When you roll healing dice, use the maximum value instead.',
        actionType: 'passive'
      }]
    }
  },
  'light': {
    id: 'light',
    name: 'Light Domain',
    features: {
      3: [{
        id: 'warding-flare',
        name: 'Warding Flare',
        description: 'Reaction: When attacked by a creature within 30ft, impose disadvantage on the attack. CHA modifier uses per long rest.',
        actionType: 'reaction'
      }],
      6: [{
        id: 'improved-flare',
        name: 'Improved Flare',
        description: 'Warding Flare now uses proficiency bonus times per long rest.',
        actionType: 'passive'
      }],
      17: [{
        id: 'corona-of-light',
        name: 'Corona of Light',
        description: 'Use Channel Divinity to create an aura of sunlight dealing radiant damage.',
        actionType: 'action',
        cost: { channelDivinity: 1 }
      }]
    }
  },
  'trickery': {
    id: 'trickery',
    name: 'Trickery Domain',
    features: {
      3: [{
        id: 'blessing-of-the-trickster',
        name: 'Blessing of the Trickster',
        description: 'Touch a willing creature to grant advantage on Stealth checks for 1 hour.',
        actionType: 'action'
      }],
      6: [{
        id: 'invoke-duplicity',
        name: 'Invoke Duplicity',
        description: 'Create an illusory duplicate within 30ft. Cast spells as if in its space. Advantage on attacks if both you and duplicate are within 5ft of target.',
        actionType: 'bonus',
        cost: { channelDivinity: 1 }
      }],
      17: [{
        id: 'improved-duplicity',
        name: 'Improved Duplicity',
        description: 'You can create up to 4 duplicates with Invoke Duplicity.',
        actionType: 'passive'
      }]
    }
  },
  'war': {
    id: 'war',
    name: 'War Domain',
    features: {
      3: [{
        id: 'war-priest',
        name: 'War Priest',
        description: 'When you make a weapon attack, you can make an additional attack as a bonus action. WIS modifier uses per long rest.',
        actionType: 'bonus'
      }],
      6: [{
        id: 'war-gods-blessing',
        name: "War God's Blessing",
        description: "Use Channel Divinity to grant +10 to an ally's attack roll within 30ft (reaction).",
        actionType: 'reaction',
        cost: { channelDivinity: 1 }
      }],
      17: [{
        id: 'avatar-of-battle',
        name: 'Avatar of Battle',
        description: 'You have resistance to nonmagical bludgeoning, piercing, and slashing damage.',
        actionType: 'passive'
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
export function getClericSubclassFeatures(subclassId, level, character = null) {
  // Normalize subclass ID
  const normalizedId = subclassId?.toLowerCase()
    .replace(' domain', '')
    .replace('-domain', '')
    .replace('domain-', '');
  
  const subclass = CLERIC_SUBCLASSES[normalizedId];
  if (!subclass) return [];
  
  const features = [];
  Object.entries(subclass.features).forEach(([featureLevel, featureList]) => {
    if (level >= parseInt(featureLevel)) {
      featureList.forEach(feature => {
        // Add level-specific calculations
        if (feature.id === 'warding-flare') {
          const uses = character ? getWardingFlareUses(character) : 3;
          features.push({
            ...feature,
            uses: { max: uses, current: uses, resetOn: 'long rest' }
          });
        } else if (feature.id === 'war-priest') {
          const uses = character ? getWarPriestUses(character) : 3;
          features.push({
            ...feature,
            uses: { max: uses, current: uses, resetOn: 'long rest' }
          });
        } else {
          features.push(feature);
        }
      });
    }
  });
  
  return features;
}

export default {
  // Channel Divinity
  getMaxChannelDivinityUses,
  getClericSaveDC,
  getWisdomModifier,
  // Divine Spark
  getDivineSparkDice,
  getDivineSparkDiceCount,
  getDivineSparkHealing,
  getDivineSparkDamage,
  // Turn Undead / Sear Undead
  hasSearUndead,
  getSearUndeadDamage,
  // Divine Intervention
  hasDivineIntervention,
  getDivineInterventionMaxSpellLevel,
  hasGreaterDivineIntervention,
  // Blessed Strikes
  hasBlessedStrikes,
  getDivineStrikeDamage,
  getPotentSpellcastingBonus,
  // Domain Spells
  getDomainSpells,
  DOMAIN_SPELLS,
  // Life Domain
  getDiscipleOfLifeBonus,
  getBlessedHealerAmount,
  hasSupremeHealing,
  // Light Domain
  getWardingFlareUses,
  // Trickery Domain
  hasInvokeDuplicity,
  getInvokeDuplicityCount,
  // War Domain
  getWarPriestUses,
  hasAvatarOfBattle,
  // Feature generation
  getClericFeaturesForLevel,
  getClericSubclassFeatures,
  CLERIC_SUBCLASSES
};
