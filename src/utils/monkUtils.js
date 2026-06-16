/**
 * Monk Utilities - XPHB 2024 Rules
 * Handles Focus Points (formerly Ki), Martial Arts die, and Monk-specific calculations
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

/**
 * Get max Focus Points for a Monk by level (XPHB 2024)
 * Level 2: 2 FP
 * Level 3-5: Level FP (3, 4, 5)
 * Level 6+: Calculated based on level
 * 
 * @param {number} level - Character level
 * @returns {number} - Max Focus Points
 */
export function getMaxFocusPoints(level) {
  if (level < 2) return 0;
  if (level === 2) return 2;
  // Level 3+: Focus Points = level (per XPHB 2024)
  // Max caps based on level tiers:
  // 3-5: 3-5 points
  // 6-10: 4-6 points  
  // 11-15: 5-7 points
  // 16-20: 6-8 points
  // Simplified: Just use level for now, matches most progressions
  return Math.min(level, 20);
}

/**
 * Get Martial Arts die by level (XPHB 2024)
 * Level 1-4: 1d6
 * Level 5-10: 1d8
 * Level 11-16: 1d10
 * Level 17+: 1d12
 * 
 * @param {number} level - Character level
 * @returns {string} - Damage die (e.g., "1d8")
 */
export function getMartialArtsDie(level) {
  if (level >= 17) return '1d12';
  if (level >= 11) return '1d10';
  if (level >= 5) return '1d8';
  return '1d6';
}

/**
 * Get Martial Arts die size (for calculations)
 * @param {number} level - Character level
 * @returns {number} - Die size (6, 8, 10, or 12)
 */
export function getMartialArtsDieSize(level) {
  if (level >= 17) return 12;
  if (level >= 11) return 10;
  if (level >= 5) return 8;
  return 6;
}

/**
 * Get Unarmored Movement bonus by level (XPHB 2024)
 * Level 2: +10 ft
 * Level 6: +15 ft
 * Level 10: +20 ft
 * Level 14: +25 ft
 * Level 18: +30 ft
 * 
 * @param {number} level - Character level
 * @returns {number} - Speed bonus in feet
 */
export function getUnarmoredMovementBonus(level) {
  if (level < 2) return 0;
  if (level >= 18) return 30;
  if (level >= 14) return 25;
  if (level >= 10) return 20;
  if (level >= 6) return 15;
  return 10;
}

/**
 * Calculate Monk's Focus save DC
 * DC = 8 + Proficiency Bonus + Wisdom Modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Focus save DC
 */
export function getFocusSaveDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const wisScore = getTotalAbilityScore(character.abilityScores?.wisdom) || 10;
  const wisMod = calculateAbilityModifier(wisScore);
  
  return 8 + profBonus + wisMod;
}

/**
 * Calculate Deflect Attacks damage reduction
 * Reduction = 1d10 + DEX modifier + Monk level
 * 
 * @param {Object} character - Character object
 * @returns {Object} - { dice, dexMod, level, formula }
 */
export function getDeflectAttacksReduction(character) {
  if (!character) return { dice: '1d10', dexMod: 0, level: 1, formula: '1d10' };
  
  const dexScore = getTotalAbilityScore(character.abilityScores?.dexterity) || 10;
  const dexMod = calculateAbilityModifier(dexScore);
  const level = character.level || 1;
  
  return {
    dice: '1d10',
    dexMod,
    level,
    formula: `1d10 + ${dexMod} + ${level}`,
    total: 5.5 + dexMod + level // Average roll
  };
}

/**
 * Calculate Deflect Attacks redirect damage
 * Damage = 2 x Martial Arts die + DEX modifier (same damage type as attack)
 * 
 * @param {Object} character - Character object
 * @returns {Object} - { dice, dexMod, formula }
 */
export function getDeflectAttacksRedirect(character) {
  if (!character) return { dice: '2d6', dexMod: 0, formula: '2d6' };
  
  const dexScore = getTotalAbilityScore(character.abilityScores?.dexterity) || 10;
  const dexMod = calculateAbilityModifier(dexScore);
  const martialDie = getMartialArtsDieSize(character.level || 1);
  
  return {
    dice: `2d${martialDie}`,
    dexMod,
    formula: `2d${martialDie}${dexMod >= 0 ? '+' : ''}${dexMod}`
  };
}

/**
 * Calculate Slow Fall damage reduction
 * Reduction = 5 x Monk level
 * 
 * @param {number} level - Monk level
 * @returns {number} - Fall damage reduction
 */
export function getSlowFallReduction(level) {
  return 5 * level;
}

/**
 * Calculate Uncanny Metabolism healing
 * Healing = Level + Martial Arts die
 * 
 * @param {Object} character - Character object
 * @returns {Object} - { level, die, formula }
 */
export function getUncannyMetabolismHealing(character) {
  if (!character) return { level: 1, die: '1d6', formula: '1 + 1d6' };
  
  const level = character.level || 1;
  const die = getMartialArtsDie(level);
  
  return {
    level,
    die,
    formula: `${level} + ${die}`
  };
}

/**
 * Get number of Flurry of Blows strikes
 * Normal: 2 strikes
 * Level 10+ (Heightened Focus): 3 strikes
 * 
 * @param {number} level - Monk level
 * @returns {number} - Number of unarmed strikes
 */
export function getFlurryStrikes(level) {
  return level >= 10 ? 3 : 2;
}

/**
 * Calculate Patient Defense temp HP (Heightened Focus, Level 10+)
 * Temp HP = 2 x Martial Arts die
 * 
 * @param {Object} character - Character object
 * @returns {Object|null} - { dice, formula } or null if not available
 */
export function getPatientDefenseTempHP(character) {
  if (!character || (character.level || 1) < 10) return null;
  
  const dieSize = getMartialArtsDieSize(character.level);
  
  return {
    dice: `2d${dieSize}`,
    formula: `2d${dieSize}`
  };
}

/**
 * Check if character is wearing armor or shield
 * @param {Object} character - Character object
 * @returns {boolean} - True if wearing armor/shield
 */
export function isWearingArmorOrShield(character) {
  if (!character?.equipment) return false;
  
  const hasArmor = character.equipment.armor && 
    character.equipment.armor.type !== 'clothing';
  const hasShield = !!character.equipment.shield;
  
  return hasArmor || hasShield;
}

/**
 * Calculate Monk's Unarmored Defense AC
 * AC = 10 + DEX mod + WIS mod (no armor/shield)
 * 
 * @param {Object} character - Character object
 * @returns {number|null} - AC or null if wearing armor
 */
export function getMonkUnarmoredDefenseAC(character) {
  if (!character) return null;
  if (isWearingArmorOrShield(character)) return null;
  
  const dexScore = getTotalAbilityScore(character.abilityScores?.dexterity) || 10;
  const wisScore = getTotalAbilityScore(character.abilityScores?.wisdom) || 10;
  const dexMod = calculateAbilityModifier(dexScore);
  const wisMod = calculateAbilityModifier(wisScore);
  
  return 10 + dexMod + wisMod;
}

/**
 * Get all Monk features for a given level
 * @param {number} level - Monk level
 * @returns {Array} - Array of feature objects
 */
export function getMonkFeaturesForLevel(level) {
  const features = [];
  
  // Level 1
  if (level >= 1) {
    features.push({
      id: 'martial-arts',
      name: 'Martial Arts',
      description: `Use DEX for unarmed/monk weapons. Unarmed damage: ${getMartialArtsDie(level)}. Bonus action unarmed strike.`,
      level: 1,
      actionType: 'passive'
    });
    features.push({
      id: 'unarmored-defense-monk',
      name: 'Unarmored Defense',
      description: 'AC = 10 + DEX mod + WIS mod (no armor/shield)',
      level: 1,
      actionType: 'passive'
    });
  }
  
  // Level 2
  if (level >= 2) {
    features.push({
      id: 'focus-points',
      name: 'Focus Points',
      description: `You have ${getMaxFocusPoints(level)} Focus Points. Regain all on short/long rest.`,
      level: 2,
      uses: { max: getMaxFocusPoints(level), current: getMaxFocusPoints(level), resetOn: 'short rest' },
      actionType: 'resource'
    });
    features.push({
      id: 'flurry-of-blows',
      name: 'Flurry of Blows',
      description: `Spend 1 FP: Make ${getFlurryStrikes(level)} unarmed strikes as bonus action.`,
      level: 2,
      actionType: 'bonus',
      cost: { focusPoints: 1 },
      requires: 'attack'
    });
    features.push({
      id: 'patient-defense',
      name: 'Patient Defense',
      description: level >= 10 
        ? 'Spend 1 FP: Disengage + Dodge, gain 2×Martial Arts temp HP.'
        : 'Spend 1 FP: Take Disengage and Dodge actions.',
      level: 2,
      actionType: 'bonus',
      cost: { focusPoints: 1 }
    });
    features.push({
      id: 'step-of-the-wind',
      name: 'Step of the Wind',
      description: level >= 10
        ? 'Spend 1 FP: Disengage + Dash, double jump. Can carry Large creature.'
        : 'Spend 1 FP: Take Disengage and Dash actions, double jump distance.',
      level: 2,
      actionType: 'bonus',
      cost: { focusPoints: 1 }
    });
    features.push({
      id: 'unarmored-movement',
      name: 'Unarmored Movement',
      description: `+${getUnarmoredMovementBonus(level)} ft speed (no armor/shield)`,
      level: 2,
      actionType: 'passive'
    });
    features.push({
      id: 'uncanny-metabolism',
      name: 'Uncanny Metabolism',
      description: `On initiative (1/long rest): Regain all FP and heal ${level} + ${getMartialArtsDie(level)}.`,
      level: 2,
      uses: { max: 1, current: 1, resetOn: 'long rest' },
      actionType: 'free'
    });
  }
  
  // Level 3
  if (level >= 3) {
    features.push({
      id: 'deflect-attacks',
      name: 'Deflect Attacks',
      description: `Reaction: Reduce BPS damage by 1d10+${level}+DEX. If 0, spend 1 FP to redirect.`,
      level: 3,
      actionType: 'reaction',
      cost: { focusPoints: 1, optional: true }
    });
  }
  
  // Level 4
  if (level >= 4) {
    features.push({
      id: 'slow-fall',
      name: 'Slow Fall',
      description: `Reaction: Reduce fall damage by ${getSlowFallReduction(level)}.`,
      level: 4,
      actionType: 'reaction'
    });
  }
  
  // Level 5
  if (level >= 5) {
    features.push({
      id: 'extra-attack',
      name: 'Extra Attack',
      description: 'Attack twice when you take the Attack action.',
      level: 5,
      actionType: 'passive'
    });
    features.push({
      id: 'stunning-strike',
      name: 'Stunning Strike',
      description: 'On hit with monk weapon/unarmed (1/turn): Spend 1 FP. CON save or Stunned.',
      level: 5,
      actionType: 'free',
      cost: { focusPoints: 1 }
    });
  }
  
  // Level 6
  if (level >= 6) {
    features.push({
      id: 'empowered-strikes',
      name: 'Empowered Strikes',
      description: 'Unarmed strikes count as magical. Choose Force or normal damage type.',
      level: 6,
      actionType: 'passive'
    });
  }
  
  // Level 7
  if (level >= 7) {
    features.push({
      id: 'evasion',
      name: 'Evasion',
      description: 'DEX save for half damage → no damage. Fail → half damage.',
      level: 7,
      actionType: 'passive'
    });
  }
  
  // Level 9
  if (level >= 9) {
    features.push({
      id: 'acrobatic-movement',
      name: 'Acrobatic Movement',
      description: 'Move on vertical surfaces and liquids without falling (no armor/shield).',
      level: 9,
      actionType: 'passive'
    });
  }
  
  // Level 10
  if (level >= 10) {
    features.push({
      id: 'self-restoration',
      name: 'Self-Restoration',
      description: 'End of turn: Remove Charmed, Frightened, or Poisoned. No exhaustion from lack of food/drink.',
      level: 10,
      actionType: 'passive'
    });
  }
  
  // Level 13
  if (level >= 13) {
    features.push({
      id: 'deflect-attacks-improved',
      name: 'Deflect Attacks (Improved)',
      description: 'Deflect any damage type, not just BPS.',
      level: 13,
      actionType: 'passive'
    });
  }
  
  // Level 14
  if (level >= 14) {
    features.push({
      id: 'disciplined-survivor',
      name: 'Disciplined Survivor',
      description: 'Proficiency in all saves. Fail save → spend 1 FP to reroll (must use new).',
      level: 14,
      actionType: 'passive'
    });
  }
  
  // Level 15
  if (level >= 15) {
    features.push({
      id: 'perfect-focus',
      name: 'Perfect Focus',
      description: 'On initiative (if no Uncanny): Regain to 4 FP if you have 3 or fewer.',
      level: 15,
      actionType: 'passive'
    });
  }
  
  // Level 18
  if (level >= 18) {
    features.push({
      id: 'superior-defense',
      name: 'Superior Defense',
      description: 'Start of turn: Spend 3 FP for resistance to all damage except Force (1 min).',
      level: 18,
      actionType: 'free',
      cost: { focusPoints: 3 }
    });
  }
  
  // Level 20
  if (level >= 20) {
    features.push({
      id: 'body-and-mind',
      name: 'Body and Mind',
      description: 'DEX and WIS +4 (max 25).',
      level: 20,
      actionType: 'passive'
    });
  }
  
  return features;
}

/**
 * Monk subclass definitions
 */
export const MONK_SUBCLASSES = {
  'warrior-of-mercy': {
    id: 'warrior-of-mercy',
    name: 'Warrior of Mercy',
    features: {
      3: [{
        id: 'physicians-touch',
        name: "Physician's Touch",
        description: 'Flurry: Heal 1×Martial Arts die OR inflict Poisoned/remove disease.',
        actionType: 'free'
      }],
      6: [{
        id: 'flurry-of-healing-and-harm',
        name: 'Flurry of Healing and Harm',
        description: 'Enhanced Flurry with healing and harm options.',
        actionType: 'passive'
      }],
      11: [{
        id: 'hand-of-ultimate-mercy',
        name: 'Hand of Ultimate Mercy',
        description: 'Spend 4 FP: Restore to max HP, remove all conditions/disease.',
        actionType: 'action',
        cost: { focusPoints: 4 }
      }]
    }
  },
  'warrior-of-shadow': {
    id: 'warrior-of-shadow',
    name: 'Warrior of Shadow',
    features: {
      3: [{
        id: 'shadow-arts',
        name: 'Shadow Arts',
        description: 'Spend 2 FP: Cast Darkness, Darkvision, Pass without Trace, or Silence.',
        actionType: 'action',
        cost: { focusPoints: 2 }
      }],
      6: [{
        id: 'shadow-step',
        name: 'Shadow Step',
        description: 'Bonus action: Teleport 60ft from dim/dark to dim/dark. Advantage on next melee.',
        actionType: 'bonus'
      }],
      11: [{
        id: 'cloak-of-shadows',
        name: 'Cloak of Shadows',
        description: 'In dim light/darkness: Become invisible (10ft light ends it).',
        actionType: 'bonus'
      }],
      17: [{
        id: 'opportunist',
        name: 'Opportunist',
        description: 'Reaction: Opportunity attack when enemy moves within reach.',
        actionType: 'reaction'
      }]
    }
  },
  'warrior-of-elements': {
    id: 'warrior-of-elements',
    name: 'Warrior of the Elements',
    features: {
      3: [{
        id: 'elemental-disciplines',
        name: 'Elemental Disciplines',
        description: 'Spend FP to cast elemental spells.',
        actionType: 'action',
        cost: { focusPoints: 'varies' }
      }],
      6: [{
        id: 'elemental-burst',
        name: 'Elemental Burst',
        description: 'Bonus action: 20ft radius elemental damage.',
        actionType: 'bonus',
        cost: { focusPoints: 2 }
      }],
      11: [{
        id: 'stride-of-elements',
        name: 'Stride of the Elements',
        description: 'Fly and swim speed equal to walking speed.',
        actionType: 'passive'
      }],
      17: [{
        id: 'elemental-epitome',
        name: 'Elemental Epitome',
        description: 'Transform into elemental form with enhanced abilities.',
        actionType: 'bonus',
        cost: { focusPoints: 4 }
      }]
    }
  },
  'warrior-of-open-hand': {
    id: 'warrior-of-open-hand',
    name: 'Warrior of the Open Hand',
    features: {
      3: [{
        id: 'open-hand-technique',
        name: 'Open Hand Technique',
        description: 'On Flurry hit: Push 15ft, knock prone (fails DEX), or prevent reactions.',
        actionType: 'free'
      }],
      6: [{
        id: 'wholeness-of-body',
        name: 'Wholeness of Body',
        description: 'Bonus action: Heal 1.5×level, end charmed/frightened.',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }],
      11: [{
        id: 'fleet-step',
        name: 'Fleet Step',
        description: 'Step of the Wind grants additional speed.',
        actionType: 'passive'
      }],
      17: [{
        id: 'quivering-palm',
        name: 'Quivering Palm',
        description: 'On hit: Spend 4 FP. Target falls prone or drops to 1 HP (CON save).',
        actionType: 'free',
        cost: { focusPoints: 4 }
      }]
    }
  }
};

/**
 * Get subclass features for a given subclass and level
 * @param {string} subclassId - Subclass ID
 * @param {number} level - Character level
 * @returns {Array} - Array of feature objects
 */
export function getMonkSubclassFeatures(subclassId, level) {
  const subclass = MONK_SUBCLASSES[subclassId];
  if (!subclass) return [];
  
  const features = [];
  Object.entries(subclass.features).forEach(([featureLevel, featureList]) => {
    if (level >= parseInt(featureLevel)) {
      features.push(...featureList);
    }
  });
  
  return features;
}

export default {
  getMaxFocusPoints,
  getMartialArtsDie,
  getMartialArtsDieSize,
  getUnarmoredMovementBonus,
  getFocusSaveDC,
  getDeflectAttacksReduction,
  getDeflectAttacksRedirect,
  getSlowFallReduction,
  getUncannyMetabolismHealing,
  getFlurryStrikes,
  getPatientDefenseTempHP,
  isWearingArmorOrShield,
  getMonkUnarmoredDefenseAC,
  getMonkFeaturesForLevel,
  getMonkSubclassFeatures,
  MONK_SUBCLASSES
};
