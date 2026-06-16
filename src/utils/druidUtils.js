/**
 * Druid Utilities - XPHB 2024 Rules
 * Handles Wild Shape, Primal Order, Elemental Fury, and Circle subclass features
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// ========================================================================
// LEVEL & CLASS DETECTION
// ========================================================================

/**
 * Get Druid class level
 * @param {Object} character - Character object
 * @returns {number} - Druid level
 */
export function getDruidLevel(character) {
  if (!character) return 0;
  if (character.class === 'Druid') return character.level || 1;
  // Handle multiclass
  const druidClass = character.classes?.find(c => c.name === 'Druid');
  return druidClass?.level || 0;
}

/**
 * Check if character is a Druid
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function isDruid(character) {
  return getDruidLevel(character) > 0;
}

/**
 * Get Druid subclass (Circle)
 * @param {Object} character - Character object
 * @returns {string|null} - 'land' | 'moon' | 'sea' | 'stars' | null
 */
export function getSubclass(character) {
  if (!character) return null;
  
  // Check multiple possible locations for subclass
  const subclass = character.subclass || 
    character.druidCircle || 
    character.classFeatures?.subclass;
    
  if (!subclass) return null;
  
  const subclassLower = subclass.toLowerCase();
  if (subclassLower.includes('land')) return 'land';
  if (subclassLower.includes('moon')) return 'moon';
  if (subclassLower.includes('sea')) return 'sea';
  if (subclassLower.includes('star')) return 'stars';
  
  return null;
}

// ========================================================================
// WILD SHAPE
// ========================================================================

/**
 * Get max Wild Shape uses by level (XPHB 2024)
 * Level 1-19: 2 uses
 * Level 20: proficiency bonus uses
 * Reset: All on short or long rest
 * 
 * @param {number} level - Druid level
 * @returns {number} - Max Wild Shape uses
 */
export function getWildShapeUses(level) {
  if (level < 1) return 0;
  if (level >= 20) return calculateProficiencyBonus(level);
  return 2;
}

/**
 * Get max CR for Wild Shape based on level (XPHB 2024)
 * Level 2-3: CR 1/4
 * Level 4-7: CR 1/2
 * Level 8+: CR 1
 * 
 * @param {number} level - Druid level
 * @returns {number} - Max CR (as decimal: 0.25, 0.5, or 1)
 */
export function getMaxCR(level) {
  if (level >= 8) return 1;
  if (level >= 4) return 0.5;
  return 0.25;
}

/**
 * Get max CR display string
 * @param {number} level - Druid level
 * @returns {string}
 */
export function getMaxCRDisplay(level) {
  const cr = getMaxCR(level);
  if (cr === 0.25) return '1/4';
  if (cr === 0.5) return '1/2';
  return cr.toString();
}

/**
 * Check if Druid can fly in Wild Shape
 * @param {number} level - Druid level
 * @returns {boolean} - Level 8+
 */
export function canFly(level) {
  return level >= 8;
}

/**
 * Get number of known beast forms
 * Level 2-4: 4 forms
 * Level 5-8: 6 forms
 * Level 9+: 8 forms
 * 
 * @param {number} level - Druid level
 * @returns {number}
 */
export function getKnownFormsCount(level) {
  if (level >= 9) return 8;
  if (level >= 5) return 6;
  return 4;
}

/**
 * Check if Wild Shape can be used
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseWildShape(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getDruidLevel(character);
  if (level < 2) return { canUse: false, reason: 'Requires Druid level 2' };
  
  // Check if already transformed
  if (character.wildShapeActive) {
    return { canUse: false, reason: 'Already in Wild Shape' };
  }
  
  // Check for Wild Shape uses
  const wildShapeFeature = character.features?.find(f => 
    f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape'
  );
  
  if (wildShapeFeature?.uses && wildShapeFeature.uses.current <= 0) {
    return { canUse: false, reason: 'No Wild Shape uses remaining' };
  }
  
  // Check bonus action
  if (turnState.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Check if character is currently in Wild Shape
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasWildShapeActive(character) {
  return character?.wildShapeActive || false;
}

/**
 * Get Wild Shape duration in hours
 * Duration = Druid level / 2 hours (minimum 1 hour)
 * 
 * @param {number} level - Druid level
 * @returns {number} - Duration in hours
 */
export function getWildShapeDuration(level) {
  return Math.max(1, Math.floor(level / 2));
}

/**
 * Get Wild Shape temp HP (= Druid level)
 * @param {number} level - Druid level
 * @returns {number}
 */
export function getWildShapeTempHP(level) {
  return level;
}

// ========================================================================
// WILD RESURGENCE (Level 5+)
// ========================================================================

/**
 * Check if character has Wild Resurgence
 * @param {Object} character - Character object
 * @returns {boolean} - Level 5+
 */
export function hasWildResurgence(character) {
  return getDruidLevel(character) >= 5;
}

/**
 * Check if Wild Resurgence can be used
 * - Must have 0 Wild Shape uses
 * - Must have an available spell slot
 * - Once per long rest
 * 
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseWildResurgence(character) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  if (!hasWildResurgence(character)) {
    return { canUse: false, reason: 'Requires Druid level 5' };
  }
  
  // Check if already used this long rest
  if (character.wildResurgence?.usedThisLongRest) {
    return { canUse: false, reason: 'Already used this long rest' };
  }
  
  // Check Wild Shape uses
  const wildShapeFeature = character.features?.find(f => 
    f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape'
  );
  
  if (!wildShapeFeature?.uses || wildShapeFeature.uses.current > 0) {
    return { canUse: false, reason: 'Must have 0 Wild Shape uses' };
  }
  
  // Check for available spell slots
  const spellSlots = character.spellcasting?.spellSlots || character.spellSlots;
  if (!spellSlots) return { canUse: false, reason: 'No spell slots' };
  
  const hasAvailableSlot = Object.values(spellSlots).some(slot => 
    (slot.current || slot.remaining || 0) > 0
  );
  
  if (!hasAvailableSlot) {
    return { canUse: false, reason: 'No spell slots available' };
  }
  
  return { canUse: true, reason: null };
}

// ========================================================================
// PRIMAL ORDER (Level 1 choice)
// ========================================================================

/**
 * Get Primal Order choice
 * @param {Object} character - Character object
 * @returns {string|null} - 'magician' | 'warden' | null
 */
export function getPrimalOrder(character) {
  if (!character) return null;
  
  const order = character.primalOrder || 
    character.classFeatures?.primalOrder;
    
  if (!order) return 'magician'; // Default
  
  const orderLower = order.toLowerCase();
  if (orderLower.includes('warden')) return 'warden';
  return 'magician';
}

/**
 * Check if character has Magician bonus (extra cantrip, WIS to Arcana/Nature)
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasMagicianBonus(character) {
  return getPrimalOrder(character) === 'magician';
}

/**
 * Check if character has Warden proficiencies (martial weapons, medium armor)
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasWardenProficiency(character) {
  return getPrimalOrder(character) === 'warden';
}

// ========================================================================
// ELEMENTAL FURY (Level 7 choice)
// ========================================================================

/**
 * Get Elemental Fury choice
 * @param {Object} character - Character object
 * @returns {string|null} - 'potent' | 'primal' | null
 */
export function getElementalFury(character) {
  if (!character) return null;
  
  const fury = character.elementalFury || 
    character.classFeatures?.elementalFury;
    
  if (!fury) return null;
  
  const furyLower = fury.toLowerCase();
  if (furyLower.includes('primal') || furyLower.includes('strike')) return 'primal';
  return 'potent';
}

/**
 * Get Potent Spellcasting bonus (WIS mod to cantrip damage)
 * @param {Object} character - Character object
 * @returns {number}
 */
export function getPotentSpellcastingBonus(character) {
  if (!character || getElementalFury(character) !== 'potent') return 0;
  
  const wisScore = getTotalAbilityScore(character.abilityScores?.wisdom) || 10;
  return calculateAbilityModifier(wisScore);
}

/**
 * Get Primal Strike damage dice
 * Level 7-14: 1d8
 * Level 15+: 2d8
 * 
 * @param {number} level - Druid level
 * @returns {string}
 */
export function getPrimalStrikeDice(level) {
  if (level >= 15) return '2d8';
  if (level >= 7) return '1d8';
  return '0';
}

// ========================================================================
// CIRCLE OF THE LAND
// ========================================================================

/** Land types and their associated spells */
export const LAND_TYPES = {
  arid: {
    name: 'Arid',
    description: 'Desert, scrubland, dust storms',
    spells: {
      3: ['blur', 'burning-hands', 'fire-bolt'],
      5: ['fireball', 'plant-growth'],
      7: ['blight', 'wall-of-fire'],
      9: ['insect-plague', 'wall-of-stone']
    }
  },
  polar: {
    name: 'Polar',
    description: 'Arctic tundra, glaciers, snowfields',
    spells: {
      3: ['fog-cloud', 'hold-person', 'ray-of-frost'],
      5: ['sleet-storm', 'slow'],
      7: ['freedom-of-movement', 'ice-storm'],
      9: ['commune-with-nature', 'cone-of-cold']
    }
  },
  temperate: {
    name: 'Temperate',
    description: 'Forests, grasslands, rolling hills',
    spells: {
      3: ['misty-step', 'shocking-grasp', 'sleep'],
      5: ['lightning-bolt', 'water-breathing'],
      7: ['freedom-of-movement', 'ice-storm'],
      9: ['tree-stride', 'commune-with-nature']
    }
  },
  tropical: {
    name: 'Tropical',
    description: 'Jungles, swamps, rainforests',
    spells: {
      3: ['acid-splash', 'ray-of-sickness', 'web'],
      5: ['stinking-cloud', 'water-walk'],
      7: ['blight', 'polymorph'],
      9: ['contagion', 'insect-plague']
    }
  }
};

/**
 * Get Land type for Circle of the Land Druid
 * @param {Object} character - Character object
 * @returns {string|null} - 'arid' | 'polar' | 'temperate' | 'tropical' | null
 */
export function getLandType(character) {
  if (!character || getSubclass(character) !== 'land') return null;
  
  const landType = character.landType || 
    character.druidLandType || 
    character.classFeatures?.landType;
    
  if (!landType) return 'temperate'; // Default
  
  const landLower = landType.toLowerCase();
  if (landLower.includes('arid') || landLower.includes('desert')) return 'arid';
  if (landLower.includes('polar') || landLower.includes('arctic')) return 'polar';
  if (landLower.includes('tropical') || landLower.includes('jungle')) return 'tropical';
  return 'temperate';
}

/**
 * Get always-prepared spells for Land Druid by land type
 * @param {string} landType - Land type
 * @param {number} level - Druid level
 * @returns {Array} - Spell IDs
 */
export function getLandSpells(landType, level) {
  const land = LAND_TYPES[landType];
  if (!land) return [];
  
  const spells = [];
  Object.entries(land.spells).forEach(([reqLevel, spellList]) => {
    if (level >= parseInt(reqLevel)) {
      spells.push(...spellList);
    }
  });
  
  return spells;
}

/**
 * Check if Natural Recovery can be used (Circle of the Land)
 * Once per short rest, regain spell slots
 * 
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseNaturalRecovery(character) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  if (getSubclass(character) !== 'land') {
    return { canUse: false, reason: 'Requires Circle of the Land' };
  }
  
  const level = getDruidLevel(character);
  if (level < 3) return { canUse: false, reason: 'Requires Druid level 3' };
  
  if (character.land?.naturalRecovery?.used) {
    return { canUse: false, reason: 'Already used this short rest' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Get Natural Recovery max slot levels
 * Can recover slots totaling up to half Druid level (rounded up)
 * No slot higher than 5th level
 * 
 * @param {number} level - Druid level
 * @returns {number} - Max total slot levels
 */
export function getNaturalRecoverySlots(level) {
  return Math.ceil(level / 2);
}

/**
 * Check if character has Nature's Ward (Level 6)
 * Immune to charm, frighten, poison from fey and elementals
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasNaturesWard(character) {
  return getSubclass(character) === 'land' && getDruidLevel(character) >= 6;
}

/**
 * Check if character has Nature's Sanctuary (Level 10)
 * Charm fey and elementals in 60ft radius
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasNaturesSanctuary(character) {
  return getSubclass(character) === 'land' && getDruidLevel(character) >= 10;
}

/**
 * Check if character can use Unified with Nature (Level 14)
 * Once per long rest: become Treant or Air/Earth/Fire/Water Elemental
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function canUseUnifiedNature(character) {
  if (getSubclass(character) !== 'land') return false;
  if (getDruidLevel(character) < 14) return false;
  return !(character.land?.unifiedWithNature?.usedThisLongRest);
}

// ========================================================================
// CIRCLE OF THE MOON
// ========================================================================

/**
 * Get Moon Druid max CR based on level
 * Level 3: CR 1
 * Level 6: CR 2
 * Level 14: CR 3 (+ fly)
 * 
 * @param {number} level - Druid level
 * @returns {number}
 */
export function getMoonMaxCR(level) {
  if (getSubclass({ level }) !== 'moon') return getMaxCR(level);
  
  if (level >= 14) return 3;
  if (level >= 6) return 2;
  if (level >= 3) return 1;
  return getMaxCR(level);
}

/**
 * Check if Moon Druid can fly (Level 14)
 * @param {number} level - Druid level
 * @returns {boolean}
 */
export function canMoonFly(level) {
  return level >= 14;
}

/**
 * Check if character can heal in Wild Shape (Moon Level 3+)
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function canHealInWildShape(character) {
  return getSubclass(character) === 'moon' && getDruidLevel(character) >= 3;
}

/**
 * Get Moon heal amount (1d8 per spell slot level)
 * @param {number} slotLevel - Spell slot level expended
 * @returns {Object} - { dice, formula }
 */
export function getMoonHealAmount(slotLevel) {
  return {
    dice: `${slotLevel}d8`,
    formula: `${slotLevel}d8`
  };
}

/**
 * Check if character has Moonlight Step (Level 10)
 * Teleport 30ft in dim light or darkness, bonus action
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasMoonlightStep(character) {
  return getSubclass(character) === 'moon' && getDruidLevel(character) >= 10;
}

// ========================================================================
// CIRCLE OF THE SEA
// ========================================================================

/**
 * Check if character has Oceanic Gift (Level 3)
 * Swim speed = walk speed, water breathing
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasOceanicGift(character) {
  return getSubclass(character) === 'sea' && getDruidLevel(character) >= 3;
}

/**
 * Check if character has Aquatic Affinity (Level 6)
 * Can use amphibious beast forms regardless of CR
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasAquaticAffinity(character) {
  return getSubclass(character) === 'sea' && getDruidLevel(character) >= 6;
}

/**
 * Check if character has Stormborn (Level 10)
 * Fly speed in storms, lightning resistance
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasStormborn(character) {
  return getSubclass(character) === 'sea' && getDruidLevel(character) >= 10;
}

/**
 * Check if character can use Leviathan Form (Level 14)
 * Transform into CR 6 aquatic beast
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function canUseLeviathanForm(character) {
  return getSubclass(character) === 'sea' && getDruidLevel(character) >= 14;
}

// ========================================================================
// CIRCLE OF THE STARS
// ========================================================================

/** Starry Form constellations */
export const STARRY_CONSTELLATIONS = {
  archer: {
    id: 'archer',
    name: 'Archer',
    icon: '🏹',
    description: 'Bonus action: Make a ranged attack (60ft, 1d8+WIS radiant damage)',
    upgradeDescription: 'Add proficiency bonus to damage',
    actionType: 'bonus'
  },
  chalice: {
    id: 'chalice',
    name: 'Chalice',
    icon: '🏆',
    description: 'When you cast a healing spell, heal target or another creature for 1d8+WIS HP',
    upgradeDescription: 'Any spell targeting a creature triggers the heal',
    actionType: 'passive'
  },
  dragon: {
    id: 'dragon',
    name: 'Dragon',
    icon: '🐉',
    description: 'Minimum 10 on concentration saves and INT/WIS checks',
    upgradeDescription: 'Gain 20ft fly speed at end of each turn',
    actionType: 'passive'
  }
};

/**
 * Check if character has Starry Form (Level 3)
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasStarryForm(character) {
  return getSubclass(character) === 'stars' && getDruidLevel(character) >= 3;
}

/**
 * Get active Starry Form constellation
 * @param {Object} character - Character object
 * @returns {string|null} - 'archer' | 'chalice' | 'dragon' | null
 */
export function getActiveStarryForm(character) {
  if (!character?.starryForm?.active) return null;
  return character.starryForm.constellation || null;
}

/**
 * Check if Starry Form can be activated
 * Uses Wild Shape OR a spell slot (Stars L3+)
 * 
 * @param {Object} character - Character object
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canActivateStarryForm(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  if (!hasStarryForm(character)) {
    return { canUse: false, reason: 'Requires Circle of Stars level 3' };
  }
  
  // Already active
  if (character.starryForm?.active) {
    return { canUse: false, reason: 'Starry Form already active' };
  }
  
  // Check bonus action
  if (turnState.bonusActionUsed) {
    return { canUse: false, reason: 'Bonus action already used' };
  }
  
  // Check Wild Shape uses
  const wildShapeFeature = character.features?.find(f => 
    f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape'
  );
  const hasWildShapeUse = wildShapeFeature?.uses?.current > 0;
  
  // Check spell slots
  const spellSlots = character.spellcasting?.spellSlots || character.spellSlots;
  const hasSpellSlot = spellSlots && Object.values(spellSlots).some(slot => 
    (slot.current || slot.remaining || 0) > 0
  );
  
  if (!hasWildShapeUse && !hasSpellSlot) {
    return { canUse: false, reason: 'No Wild Shape uses or spell slots' };
  }
  
  return { canUse: true, reason: null };
}

/**
 * Get Starry Form effect details
 * @param {string} constellation - 'archer' | 'chalice' | 'dragon'
 * @param {number} level - Druid level
 * @returns {Object} - Effect details
 */
export function getStarryFormEffect(constellation, level) {
  const base = STARRY_CONSTELLATIONS[constellation];
  if (!base) return null;
  
  const isUpgraded = level >= 10; // Twinkling Constellations
  
  switch (constellation) {
    case 'archer':
      return {
        ...base,
        attackRange: 60,
        damageDice: '1d8',
        damageBonus: isUpgraded ? 'WIS+PROF' : 'WIS',
        damageType: 'radiant',
        upgraded: isUpgraded
      };
    case 'chalice':
      return {
        ...base,
        healDice: '1d8',
        healBonus: 'WIS',
        triggersOnAllSpells: isUpgraded,
        upgraded: isUpgraded
      };
    case 'dragon':
      return {
        ...base,
        minimumRoll: 10,
        flySpeed: isUpgraded ? 20 : 0,
        upgraded: isUpgraded
      };
    default:
      return base;
  }
}

/**
 * Check if character has Cosmic Omen (Level 6)
 * +/-1d6 to a d20 roll as a reaction
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasCosmicOmen(character) {
  return getSubclass(character) === 'stars' && getDruidLevel(character) >= 6;
}

/**
 * Get Cosmic Omen type (rolled at dawn)
 * @param {Object} character - Character object
 * @returns {string|null} - 'weal' (bonus) | 'woe' (penalty) | null
 */
export function getCosmicOmenType(character) {
  return character?.cosmicOmen?.type || null;
}

/**
 * Check if character has Twinkling Constellations (Level 10)
 * Upgraded Starry Form effects
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasTwinklingConstellations(character) {
  return getSubclass(character) === 'stars' && getDruidLevel(character) >= 10;
}

/**
 * Check if character has Full of Stars (Level 14)
 * Nova ability: CON save or blinded and prone
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasFullOfStars(character) {
  return getSubclass(character) === 'stars' && getDruidLevel(character) >= 14;
}

// ========================================================================
// RESOURCE MANAGEMENT
// ========================================================================

/**
 * Initialize Druid-specific resources on character
 * @param {Object} character - Character object
 * @returns {Object} - Updated character resources
 */
export function initializeDruidResources(character) {
  if (!character) return {};
  
  const level = getDruidLevel(character);
  const subclass = getSubclass(character);
  
  const resources = {
    wildResurgence: {
      usedThisLongRest: false
    }
  };
  
  // Subclass-specific resources
  if (subclass === 'land') {
    resources.land = {
      landType: getLandType(character) || 'temperate',
      naturalRecovery: { used: false }
    };
  }
  
  if (subclass === 'moon') {
    resources.moon = {
      moonlightStep: { used: false }
    };
  }
  
  if (subclass === 'sea') {
    resources.sea = {
      swimSpeed: typeof character.speed === 'object' 
        ? character.speed.walk || 30 
        : character.speed || 30,
      canBreatheWater: level >= 3
    };
  }
  
  if (subclass === 'stars') {
    resources.starryForm = {
      active: false,
      constellation: null,
      startRound: null,
      endRound: null
    };
    
    if (level >= 6) {
      // Roll Cosmic Omen type (random at dawn)
      resources.cosmicOmen = {
        available: true,
        type: Math.random() < 0.5 ? 'weal' : 'woe'
      };
    }
  }
  
  return resources;
}

/**
 * Reset Druid resources on short rest
 * @param {Object} character - Character object
 * @returns {Object} - Reset resource updates
 */
export function resetDruidResourcesOnShortRest(character) {
  if (!character) return {};
  
  const updates = {};
  const subclass = getSubclass(character);
  
  // Wild Shape restores on short rest
  // (Handled by RESTORE_WILD_SHAPE action)
  
  // Land: Natural Recovery resets
  if (subclass === 'land') {
    updates.land = {
      ...character.land,
      naturalRecovery: { used: false }
    };
  }
  
  // Moon: Moonlight Step resets
  if (subclass === 'moon') {
    updates.moon = {
      ...character.moon,
      moonlightStep: { used: false }
    };
  }
  
  return updates;
}

/**
 * Reset Druid resources on long rest
 * @param {Object} character - Character object
 * @returns {Object} - Reset resource updates
 */
export function resetDruidResourcesOnLongRest(character) {
  if (!character) return {};
  
  const level = getDruidLevel(character);
  const subclass = getSubclass(character);
  
  const updates = {
    ...resetDruidResourcesOnShortRest(character),
    wildResurgence: {
      usedThisLongRest: false
    }
  };
  
  // Stars: Re-roll Cosmic Omen
  if (subclass === 'stars' && level >= 6) {
    updates.cosmicOmen = {
      available: true,
      type: Math.random() < 0.5 ? 'weal' : 'woe'
    };
  }
  
  // Land: Unified with Nature resets
  if (subclass === 'land' && level >= 14) {
    updates.land = {
      ...updates.land,
      unifiedWithNature: { usedThisLongRest: false }
    };
  }
  
  return updates;
}

// ========================================================================
// SUBCLASS DEFINITIONS
// ========================================================================

export const DRUID_SUBCLASSES = {
  'circle-of-the-land': {
    id: 'circle-of-the-land',
    name: 'Circle of the Land',
    description: 'Druids who draw power from the land itself, gaining bonus spells and recovering magic quickly.',
    features: {
      3: [{
        id: 'lands-aid',
        name: "Land's Aid",
        description: 'Learn bonus spells based on your chosen land type. These are always prepared.',
        actionType: 'passive'
      }, {
        id: 'natural-recovery',
        name: 'Natural Recovery',
        description: 'During a short rest, recover expended spell slots with combined level up to half your Druid level.',
        actionType: 'special',
        uses: { max: 1, current: 1, resetOn: 'short rest' }
      }],
      6: [{
        id: 'natures-ward',
        name: "Nature's Ward",
        description: 'You are immune to the charmed and frightened conditions from fey and elementals. Also immune to poison damage and the poisoned condition.',
        actionType: 'passive'
      }],
      10: [{
        id: 'natures-sanctuary',
        name: "Nature's Sanctuary",
        description: 'As an action, force fey and elementals within 60ft to make a WIS save or be charmed for 1 minute.',
        actionType: 'action',
        saveDC: 'druid',
        saveAbility: 'wisdom'
      }],
      14: [{
        id: 'unified-with-nature',
        name: 'Unified with Nature',
        description: 'Once per long rest, use Wild Shape to become a Treant or elemental (Air, Earth, Fire, or Water).',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }]
    }
  },
  'circle-of-the-moon': {
    id: 'circle-of-the-moon',
    name: 'Circle of the Moon',
    description: 'Druids who embrace the power of the moon, gaining enhanced Wild Shape combat abilities.',
    features: {
      3: [{
        id: 'combat-wild-shape',
        name: 'Combat Wild Shape',
        description: 'You can Wild Shape into beasts of CR 1 (instead of CR 1/4). While in beast form, you can use a bonus action and a spell slot to heal 1d8 HP per slot level.',
        actionType: 'passive'
      }],
      6: [{
        id: 'improved-lunar-form',
        name: 'Improved Lunar Form',
        description: 'Your Wild Shape CR maximum increases to 2. Your beast form attacks count as magical.',
        actionType: 'passive'
      }],
      10: [{
        id: 'moonlight-step',
        name: 'Moonlight Step',
        description: 'As a bonus action while in dim light or darkness, teleport up to 30ft to an unoccupied space you can see. Prof bonus uses per long rest.',
        actionType: 'bonus',
        uses: { max: 'profBonus', current: 'profBonus', resetOn: 'long rest' }
      }],
      14: [{
        id: 'lunar-form',
        name: 'Lunar Form',
        description: 'Your Wild Shape CR maximum increases to 3 and you can fly while transformed.',
        actionType: 'passive'
      }]
    }
  },
  'circle-of-the-sea': {
    id: 'circle-of-the-sea',
    name: 'Circle of the Sea',
    description: 'Druids connected to the primal power of oceans and storms.',
    features: {
      3: [{
        id: 'oceanic-gift',
        name: 'Oceanic Gift',
        description: 'You gain a swim speed equal to your walking speed and can breathe underwater.',
        actionType: 'passive'
      }, {
        id: 'wrath-of-the-sea',
        name: 'Wrath of the Sea',
        description: 'As a bonus action, deal cold or lightning damage equal to 1d6 + WIS mod to a creature within 30ft and push it 15ft.',
        actionType: 'bonus'
      }],
      6: [{
        id: 'aquatic-affinity',
        name: 'Aquatic Affinity',
        description: 'Your Wild Shape forms gain a swim speed and can breathe underwater. You can also transform into beasts with a swim speed regardless of CR.',
        actionType: 'passive'
      }],
      10: [{
        id: 'stormborn',
        name: 'Stormborn',
        description: 'You gain resistance to lightning damage. In stormy conditions, you gain a fly speed equal to your walking speed.',
        actionType: 'passive'
      }],
      14: [{
        id: 'leviathan-form',
        name: 'Leviathan Form',
        description: 'Use Wild Shape to become a CR 6 aquatic beast (Giant Shark, Killer Whale, etc.).',
        actionType: 'bonus'
      }]
    }
  },
  'circle-of-the-stars': {
    id: 'circle-of-the-stars',
    name: 'Circle of Stars',
    description: 'Druids who look to the stars for power, gaining celestial abilities.',
    features: {
      3: [{
        id: 'starry-form',
        name: 'Starry Form',
        description: 'As a bonus action, use Wild Shape or a spell slot to assume Starry Form for 10 minutes. Choose Archer (ranged attack), Chalice (bonus healing), or Dragon (min 10 on checks).',
        actionType: 'bonus'
      }, {
        id: 'star-map',
        name: 'Star Map',
        description: 'You learn Guidance and can cast it without components. You always have Guiding Bolt prepared (free cast once per long rest).',
        actionType: 'passive'
      }],
      6: [{
        id: 'cosmic-omen',
        name: 'Cosmic Omen',
        description: 'At dawn, roll a die to determine Weal or Woe. As a reaction, add or subtract 1d6 from a d20 roll within 30ft. Prof bonus uses per long rest.',
        actionType: 'reaction',
        uses: { max: 'profBonus', current: 'profBonus', resetOn: 'long rest' }
      }],
      10: [{
        id: 'twinkling-constellations',
        name: 'Twinkling Constellations',
        description: 'Your Starry Form improves. Archer adds Prof to damage. Chalice heals on any spell. Dragon grants 20ft fly at end of turn.',
        actionType: 'passive'
      }],
      14: [{
        id: 'full-of-stars',
        name: 'Full of Stars',
        description: 'While in Starry Form, you resist B/P/S damage. As an action once per short rest, emit a 30ft nova: CON save or blinded until end of next turn.',
        actionType: 'action',
        uses: { max: 1, current: 1, resetOn: 'short rest' }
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
export function getDruidSubclassFeatures(subclassId, level) {
  const subclass = DRUID_SUBCLASSES[subclassId];
  if (!subclass) return [];
  
  const features = [];
  Object.entries(subclass.features).forEach(([featureLevel, featureList]) => {
    if (level >= parseInt(featureLevel)) {
      features.push(...featureList);
    }
  });
  
  return features;
}

// ========================================================================
// FEATURE GENERATION
// ========================================================================

/**
 * Get all Druid features for a given level
 * @param {number} level - Druid level
 * @param {string} subclass - Subclass ID (optional)
 * @returns {Array} - Array of feature objects
 */
export function getDruidFeaturesForLevel(level, subclass = null) {
  const features = [];
  
  // Level 1
  if (level >= 1) {
    features.push({
      id: 'druidic',
      name: 'Druidic',
      description: 'You know Druidic, the secret language of druids. You can leave hidden messages for other druids.',
      level: 1,
      actionType: 'passive'
    });
    features.push({
      id: 'primal-order',
      name: 'Primal Order',
      description: 'Choose Magician (extra cantrip, WIS to Arcana/Nature) or Warden (martial weapons, medium armor).',
      level: 1,
      actionType: 'passive'
    });
  }
  
  // Level 2
  if (level >= 2) {
    features.push({
      id: 'wild-shape',
      name: 'Wild Shape',
      description: `As a bonus action, transform into a beast of CR ${getMaxCRDisplay(level)} or lower. ${getWildShapeUses(level)} uses, regain all on short/long rest. Duration: ${getWildShapeDuration(level)} hours.`,
      level: 2,
      uses: { max: getWildShapeUses(level), current: getWildShapeUses(level), resetOn: 'short rest' },
      actionType: 'bonus'
    });
    features.push({
      id: 'wild-companion',
      name: 'Wild Companion',
      description: 'Use Wild Shape to cast Find Familiar without material components. The familiar is a Fey instead of a beast.',
      level: 2,
      actionType: 'special'
    });
  }
  
  // Level 5
  if (level >= 5) {
    features.push({
      id: 'wild-resurgence',
      name: 'Wild Resurgence',
      description: 'When you have 0 Wild Shape uses, you can expend a spell slot to regain 1 use. Once per long rest.',
      level: 5,
      uses: { max: 1, current: 1, resetOn: 'long rest' },
      actionType: 'free'
    });
  }
  
  // Level 7
  if (level >= 7) {
    features.push({
      id: 'elemental-fury',
      name: 'Elemental Fury',
      description: 'Choose Potent Spellcasting (+WIS to cantrip damage) or Primal Strike (beast attacks deal +1d8 elemental damage).',
      level: 7,
      actionType: 'passive'
    });
  }
  
  // Level 15
  if (level >= 15) {
    features.push({
      id: 'improved-elemental-fury',
      name: 'Improved Elemental Fury',
      description: 'Primal Strike damage increases to 2d8.',
      level: 15,
      actionType: 'passive'
    });
  }
  
  // Level 18
  if (level >= 18) {
    features.push({
      id: 'beast-spells',
      name: 'Beast Spells',
      description: 'You can cast spells while in Wild Shape (must still provide verbal and somatic components).',
      level: 18,
      actionType: 'passive'
    });
  }
  
  // Level 20
  if (level >= 20) {
    features.push({
      id: 'archdruid',
      name: 'Archdruid',
      description: `Wild Shape uses = proficiency bonus (${calculateProficiencyBonus(level)}). You can ignore verbal, somatic, and material components (non-costly).`,
      level: 20,
      actionType: 'passive'
    });
  }
  
  // Add subclass features
  if (subclass) {
    const subclassKey = `circle-of-the-${subclass}`;
    features.push(...getDruidSubclassFeatures(subclassKey, level));
  }
  
  return features;
}

/**
 * Calculate Druid spell save DC
 * DC = 8 + Proficiency + WIS modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Save DC
 */
export function getDruidSaveDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const wisScore = getTotalAbilityScore(character.abilityScores?.wisdom) || 10;
  const wisMod = calculateAbilityModifier(wisScore);
  
  return 8 + profBonus + wisMod;
}

/**
 * Calculate Druid spell attack bonus
 * @param {Object} character - Character object
 * @returns {number}
 */
export function getDruidSpellAttackBonus(character) {
  if (!character) return 0;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const wisScore = getTotalAbilityScore(character.abilityScores?.wisdom) || 10;
  const wisMod = calculateAbilityModifier(wisScore);
  
  return profBonus + wisMod;
}

// ========================================================================
// BEAST FORM RECOMMENDATIONS
// ========================================================================

export const RECOMMENDED_BEAST_FORMS = {
  // CR 1/4 (Level 2+)
  '0.25': [
    { name: 'Wolf', type: 'beast', useCase: 'Pack tactics, trip attack' },
    { name: 'Giant Badger', type: 'beast', useCase: 'Multiattack, burrow' },
    { name: 'Boar', type: 'beast', useCase: 'Charge, relentless' },
    { name: 'Giant Frog', type: 'beast', useCase: 'Grapple, swallow' },
    { name: 'Elk', type: 'beast', useCase: 'Charge, hooves' }
  ],
  // CR 1/2 (Level 4+)
  '0.5': [
    { name: 'Black Bear', type: 'beast', useCase: 'Multiattack, climb' },
    { name: 'Crocodile', type: 'beast', useCase: 'Grapple, death roll' },
    { name: 'Warhorse', type: 'beast', useCase: 'Trampling charge' },
    { name: 'Giant Wasp', type: 'beast', useCase: 'Fly, poison sting' },
    { name: 'Ape', type: 'beast', useCase: 'Multiattack, climb' }
  ],
  // CR 1 (Level 8+ standard, Level 3+ Moon)
  '1': [
    { name: 'Brown Bear', type: 'beast', useCase: 'Multiattack, grapple' },
    { name: 'Dire Wolf', type: 'beast', useCase: 'Pack tactics, trip' },
    { name: 'Giant Eagle', type: 'beast', useCase: 'Fly, keen sight' },
    { name: 'Giant Spider', type: 'beast', useCase: 'Web, climb' },
    { name: 'Giant Toad', type: 'beast', useCase: 'Swallow' }
  ],
  // CR 2 (Moon Level 6+)
  '2': [
    { name: 'Giant Constrictor Snake', type: 'beast', useCase: 'Constrict, restrain' },
    { name: 'Polar Bear', type: 'beast', useCase: 'Multiattack, swim' },
    { name: 'Saber-Toothed Tiger', type: 'beast', useCase: 'Pounce' },
    { name: 'Giant Elk', type: 'beast', useCase: 'Charge, hooves' },
    { name: 'Giant Boar', type: 'beast', useCase: 'Relentless, charge' }
  ],
  // CR 3 (Moon Level 14+)
  '3': [
    { name: 'Giant Scorpion', type: 'beast', useCase: 'Multiattack, grapple, poison' },
    { name: 'Killer Whale', type: 'beast', useCase: 'Echolocation, swim' },
    { name: 'Giant Ape', type: 'beast', useCase: 'Multiattack, throw rocks' }
  ]
};

export default {
  // Level & Class Detection
  getDruidLevel,
  isDruid,
  getSubclass,
  // Wild Shape
  getWildShapeUses,
  getMaxCR,
  getMaxCRDisplay,
  canFly,
  getKnownFormsCount,
  canUseWildShape,
  hasWildShapeActive,
  getWildShapeDuration,
  getWildShapeTempHP,
  // Wild Resurgence
  hasWildResurgence,
  canUseWildResurgence,
  // Primal Order
  getPrimalOrder,
  hasMagicianBonus,
  hasWardenProficiency,
  // Elemental Fury
  getElementalFury,
  getPotentSpellcastingBonus,
  getPrimalStrikeDice,
  // Circle of the Land
  LAND_TYPES,
  getLandType,
  getLandSpells,
  canUseNaturalRecovery,
  getNaturalRecoverySlots,
  hasNaturesWard,
  hasNaturesSanctuary,
  canUseUnifiedNature,
  // Circle of the Moon
  getMoonMaxCR,
  canMoonFly,
  canHealInWildShape,
  getMoonHealAmount,
  hasMoonlightStep,
  // Circle of the Sea
  hasOceanicGift,
  hasAquaticAffinity,
  hasStormborn,
  canUseLeviathanForm,
  // Circle of the Stars
  STARRY_CONSTELLATIONS,
  hasStarryForm,
  getActiveStarryForm,
  canActivateStarryForm,
  getStarryFormEffect,
  hasCosmicOmen,
  getCosmicOmenType,
  hasTwinklingConstellations,
  hasFullOfStars,
  // Resource Management
  initializeDruidResources,
  resetDruidResourcesOnShortRest,
  resetDruidResourcesOnLongRest,
  // Subclasses
  DRUID_SUBCLASSES,
  getDruidSubclassFeatures,
  // Feature Generation
  getDruidFeaturesForLevel,
  getDruidSaveDC,
  getDruidSpellAttackBonus,
  // Beast Forms
  RECOMMENDED_BEAST_FORMS
};
