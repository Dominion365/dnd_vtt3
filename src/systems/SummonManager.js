/**
 * SummonManager.js
 * Manages summoned creatures for spells like Find Familiar, Conjure Animals, etc.
 * 
 * Key features:
 * - Summoned creature tracking and ownership
 * - Valid summon options per spell
 * - Placement validation with LOS and range
 * - Summon dismissal and duration tracking
 * - Acts on summoner's turn (not separate initiative)
 */

import { getSizeSpaceOccupation, getSizeScale } from '../config/sizeModifiers';
import { parseCR, calculateCreatureHP, calculateCreatureAC, getCreaturePortrait, parseCreatureAttacks, parseCreatureAbilities } from './ShapeshiftManager';

export const SPIRITUAL_WEAPON_FORMS = [
  { id: 'mace', name: 'Spiritual Mace', displayName: 'Mace', spiritualWeaponType: 'mace' },
  { id: 'hammer', name: 'Spiritual Hammer', displayName: 'Hammer', spiritualWeaponType: 'hammer' },
  { id: 'sword', name: 'Spiritual Sword', displayName: 'Sword', spiritualWeaponType: 'sword' },
  { id: 'spear', name: 'Spiritual Spear', displayName: 'Spear', spiritualWeaponType: 'spear' },
  { id: 'axe', name: 'Spiritual Axe', displayName: 'Axe', spiritualWeaponType: 'axe' }
].map((form) => ({
  ...form,
  size: 'M',
  cr: 0,
  hp: 1,
  ac: 10,
  speed: { fly: 20 },
  type: 'spell effect',
  isSpectralWeapon: true
}));

/**
 * Summon spell definitions with valid creature options
 */
export const SUMMON_SPELL_CONFIG = {
  'Find Familiar': {
    level: 1,
    ritual: true,
    duration: 'untilDismissed',
    concentration: false,
    canDismiss: true,
    maxCount: 1,
    validCreatures: [
      'Bat', 'Cat', 'Crab', 'Frog (Toad)', 'Hawk', 'Lizard', 'Octopus', 
      'Owl', 'Poisonous Snake', 'Quipper', 'Rat', 'Raven', 'Sea Horse', 
      'Spider', 'Weasel'
    ],
    creatureType: 'beast', // Changed to celestial/fey/fiend choice in actual spell
    special: 'familiar',
    description: 'You gain the service of a familiar, a spirit that takes an animal form you choose.'
  },
  
  'Find Steed': {
    level: 2,
    duration: 'untilDismissed',
    concentration: false,
    canDismiss: true,
    maxCount: 1,
    validCreatures: ['Warhorse', 'Pony', 'Camel', 'Elk', 'Mastiff'],
    creatureType: 'beast', // Becomes celestial/fey/fiend
    special: 'steed',
    description: 'You summon a spirit that assumes the form of an unusually intelligent, strong, and loyal steed.'
  },
  
  'Find Greater Steed': {
    level: 4,
    duration: 'untilDismissed',
    concentration: false,
    canDismiss: true,
    maxCount: 1,
    validCreatures: ['Griffon', 'Pegasus', 'Peryton', 'Dire Wolf', 'Rhinoceros', 'Saber-Toothed Tiger'],
    creatureType: 'beast',
    special: 'steed',
    description: 'You summon a spirit that assumes the form of a powerful steed.'
  },
  
  'Conjure Animals': {
    level: 3,
    duration: { hours: 1 },
    concentration: true,
    canDismiss: true,
    options: [
      { crMax: 2, count: 1, description: '1 beast of CR 2 or lower' },
      { crMax: 1, count: 2, description: '2 beasts of CR 1 or lower' },
      { crMax: 0.5, count: 4, description: '4 beasts of CR 1/2 or lower' },
      { crMax: 0.25, count: 8, description: '8 beasts of CR 1/4 or lower' }
    ],
    creatureType: 'beast',
    description: 'You summon fey spirits that take the form of beasts.'
  },
  
  'Conjure Woodland Beings': {
    level: 4,
    duration: { hours: 1 },
    concentration: true,
    canDismiss: true,
    options: [
      { crMax: 2, count: 1, description: '1 fey of CR 2 or lower' },
      { crMax: 1, count: 2, description: '2 fey of CR 1 or lower' },
      { crMax: 0.5, count: 4, description: '4 fey of CR 1/2 or lower' },
      { crMax: 0.25, count: 8, description: '8 fey of CR 1/4 or lower' }
    ],
    creatureType: 'fey',
    description: 'You summon fey creatures.'
  },
  
  'Conjure Minor Elementals': {
    level: 4,
    duration: { hours: 1 },
    concentration: true,
    canDismiss: true,
    options: [
      { crMax: 2, count: 1, description: '1 elemental of CR 2 or lower' },
      { crMax: 1, count: 2, description: '2 elementals of CR 1 or lower' },
      { crMax: 0.5, count: 4, description: '4 elementals of CR 1/2 or lower' },
      { crMax: 0.25, count: 8, description: '8 elementals of CR 1/4 or lower' }
    ],
    creatureType: 'elemental',
    description: 'You summon elementals that appear in unoccupied spaces.'
  },
  
  'Conjure Elemental': {
    level: 5,
    duration: { hours: 1 },
    concentration: true,
    canDismiss: false, // Becomes hostile if concentration broken
    maxCount: 1,
    crByLevel: { 5: 5, 6: 6, 7: 7, 8: 8, 9: 9 },
    creatureType: 'elemental',
    hostileOnBreak: true,
    description: 'You call forth an elemental servant. The elemental is friendly to you and your companions.'
  },
  
  'Conjure Fey': {
    level: 6,
    duration: { hours: 1 },
    concentration: true,
    canDismiss: false,
    maxCount: 1,
    crByLevel: { 6: 6, 7: 7, 8: 8, 9: 9 },
    creatureType: 'fey',
    hostileOnBreak: true,
    description: 'You summon a fey creature of challenge rating 6 or lower.'
  },
  
  'Conjure Celestial': {
    level: 7,
    duration: { hours: 1 },
    concentration: true,
    canDismiss: false,
    maxCount: 1,
    crByLevel: { 7: 4, 9: 5 },
    creatureType: 'celestial',
    description: 'You summon a celestial of challenge rating 4 or lower.'
  },
  
  'Animate Dead': {
    level: 3,
    duration: { hours: 24 },
    concentration: false,
    canDismiss: false,
    countByLevel: { 3: 1, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6, 9: 7 }, // +2 per spell level above 3rd
    validCreatures: ['Skeleton', 'Zombie'],
    creatureType: 'undead',
    requiresCorpse: true,
    description: 'Creates an undead servant from a corpse.'
  },
  
  'Create Undead': {
    level: 6,
    duration: { hours: 24 },
    concentration: false,
    canDismiss: false,
    countByLevel: { 6: 3, 8: 4, 9: 5 },
    validCreatures: ['Ghoul', 'Ghast', 'Wight', 'Mummy'],
    creatureByLevel: { 6: ['Ghoul'], 8: ['Ghast', 'Wight'], 9: ['Mummy'] },
    creatureType: 'undead',
    requiresCorpse: true,
    description: 'Creates more powerful undead servants.'
  },
  
  'Summon Beast': {
    level: 2,
    duration: { hours: 1 },
    concentration: true,
    canDismiss: true,
    maxCount: 1,
    spiritType: true, // Uses stat block template, not real creature
    options: ['land', 'air', 'water'],
    description: 'You call forth a bestial spirit.'
  },
  
  'Summon Undead': {
    level: 3,
    duration: { hours: 1 },
    concentration: true,
    canDismiss: true,
    maxCount: 1,
    spiritType: true,
    options: ['ghostly', 'putrid', 'skeletal'],
    description: 'You call forth an undead spirit.'
  },
  
  'Summon Fey': {
    level: 3,
    duration: { hours: 1 },
    concentration: true,
    canDismiss: true,
    maxCount: 1,
    spiritType: true,
    options: ['fuming', 'mirthful', 'tricksy'],
    description: 'You call forth a fey spirit.'
  },
  
  'Spiritual Weapon': {
    level: 2,
    duration: { rounds: 10 },
    concentration: false,
    canDismiss: true,
    maxCount: 1,
    special: 'spectralWeapon',
    choices: SPIRITUAL_WEAPON_FORMS,
    moveSpeed: 20,
    dispellable: true,
    occupiesSpace: true,
    requiresUnoccupiedSpace: true,
    control: {
      controller: 'summoner',
      actionCost: 'bonusAction',
      attackOnCast: true,
      commandOnLaterTurns: true,
      moveFeet: 20,
      attackRange: 5
    },
    description: 'You create a floating, spectral weapon.'
  }
};

/**
 * Generate unique ID for a summon
 */
export function generateSummonId() {
  return `summon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get valid summon options for a spell
 * @param {string} spellName - Name of the summoning spell
 * @param {number} spellLevel - Level the spell is cast at
 * @param {Array} monsters - Available monster data
 * @returns {Object} Spell config and valid creature options
 */
export function getSummonOptions(spellName, spellLevel, monsters = []) {
  const config = SUMMON_SPELL_CONFIG[spellName];
  if (!config) {
    console.warn(`Unknown summoning spell: ${spellName}`);
    return null;
  }
  
  // If spell has predefined valid creatures, filter from monsters
  if (config.validCreatures) {
    const validMonsters = monsters.filter(m => 
      config.validCreatures.some(name => 
        m.name?.toLowerCase() === name.toLowerCase() ||
        m.name?.toLowerCase().includes(name.toLowerCase())
      )
    );
    
    return {
      ...config,
      spellLevel,
      creatures: validMonsters
    };
  }
  
  // If spell uses CR-based options (Conjure spells)
  if (config.options) {
    return {
      ...config,
      spellLevel,
      optionsWithCreatures: config.options.map(option => ({
        ...option,
        creatures: filterMonstersByCRAndType(monsters, option.crMax, config.creatureType)
      }))
    };
  }
  
  // If spell has CR by level (Conjure Elemental, etc.)
  if (config.crByLevel) {
    const maxCR = config.crByLevel[spellLevel] || Math.max(...Object.values(config.crByLevel));
    return {
      ...config,
      spellLevel,
      maxCR,
      creatures: filterMonstersByCRAndType(monsters, maxCR, config.creatureType)
    };
  }
  
  // Spirit summons (Tasha's style) - return template options
  if (config.spiritType) {
    return {
      ...config,
      spellLevel,
      spiritOptions: config.options
    };
  }

  if (config.special === 'spectralWeapon') {
    return {
      ...config,
      spellLevel,
      creatures: SPIRITUAL_WEAPON_FORMS
    };
  }
  
  return config;
}

/**
 * Filter monsters by CR and type
 */
function filterMonstersByCRAndType(monsters, maxCR, creatureType) {
  if (!monsters || !Array.isArray(monsters)) return [];
  
  return monsters.filter(monster => {
    // Check type
    const type = monster.type;
    const typeStr = typeof type === 'string' ? type : type?.type;
    if (creatureType && typeStr?.toLowerCase() !== creatureType.toLowerCase()) {
      return false;
    }
    
    // Check CR
    const cr = parseCR(monster.cr);
    if (cr > maxCR) return false;
    
    return true;
  });
}

/**
 * Create a summoned creature entity
 * @param {Object} summonerCharacter - The character who summoned
 * @param {Object} creatureData - Monster data for the summon
 * @param {string} spellName - Name of the summoning spell
 * @param {Object} position - { gridX, gridY } placement position
 * @param {Object} options - Additional options
 * @returns {Object} Summoned creature entity
 */
export function createSummonedCreature(summonerCharacter, creatureData, spellName, position, options = {}) {
  const summonId = generateSummonId();
  const spellConfig = SUMMON_SPELL_CONFIG[spellName];
  const isSpectralWeapon = spellConfig?.special === 'spectralWeapon' || creatureData.isSpectralWeapon;
  const size = creatureData.size || 'M';
  const hp = isSpectralWeapon ? (creatureData.hp || 1) : calculateCreatureHP(creatureData);
  
  return {
    // Core identity
    id: summonId,
    summonId,
    name: creatureData.name,
    isSummon: true,
    
    // Ownership
    summonerId: summonerCharacter.id,
    summonerName: summonerCharacter.name,
    controllerColor: summonerCharacter.themeColor || '#4A90E2',
    
    // Spell info
    spellName,
    spellConfig,
    concentration: options.concentration || spellConfig?.concentration || false,
    
    // Position
    gridX: position.gridX,
    gridY: position.gridY,
    
    // Stats
    hp,
    maxHp: hp,
    ac: isSpectralWeapon ? (creatureData.ac || 10) : calculateCreatureAC(creatureData),
    speed: isSpectralWeapon ? { fly: spellConfig?.moveSpeed || 20 } : (creatureData.speed || { walk: 30 }),
    size,
    sizeOccupation: getSizeSpaceOccupation(size),
    sizeScale: getSizeScale(size),
    
    // Combat
    attacks: isSpectralWeapon
      ? [{
        name: 'Spiritual Weapon Strike',
        type: 'meleeSpellAttack',
        range: 5,
        damage: '1d8 force',
        actionCost: 'bonusAction',
        usesCasterSpellAttack: true,
        addsSpellcastingModifier: true,
        upcastEveryTwoLevels: true,
        animationType: 'spiritualWeapon',
        usesHitEffectSetting: true
      }]
      : parseCreatureAttacks(creatureData),
    abilities: isSpectralWeapon ? [] : parseCreatureAbilities(creatureData),
    traits: creatureData.trait || [],
    actions: creatureData.action || [],
    
    // Visual
    portraitPath: isSpectralWeapon ? null : getCreaturePortrait(creatureData),
    token: isSpectralWeapon ? null : (creatureData.token || getCreaturePortrait(creatureData)),
    themeColor: summonerCharacter.themeColor || '#4A90E2', // Ring color matches summoner
    
    // Meta
    isPlayer: false, // Summons aren't players, but controlled by players
    isControlledByPlayer: true,
    source: creatureData.source,
    cr: creatureData.cr,
    creatureType: typeof creatureData.type === 'string' ? creatureData.type : creatureData.type?.type,
    
    // Duration tracking
    createdTime: Date.now(),
    duration: options.duration || spellConfig?.duration || null,
    expiresRound: options.expiresRound || null,
    canDismiss: options.canDismiss ?? spellConfig?.canDismiss ?? true,
    
    // Special properties
    special: spellConfig?.special || null,
    hostileOnBreak: spellConfig?.hostileOnBreak || false,
    isSpectralWeapon,
    spiritualWeaponType: creatureData.spiritualWeaponType || options.weaponType || 'mace',
    spiritualWeaponForm: creatureData.displayName || creatureData.name,
    occupiesSpace: isSpectralWeapon,
    canShareSpace: !isSpectralWeapon,
    blocksMovement: isSpectralWeapon,
    requiresUnoccupiedSpace: isSpectralWeapon,
    dispellable: isSpectralWeapon || spellConfig?.dispellable || false,
    moveSpeed: isSpectralWeapon ? (spellConfig?.moveSpeed || 20) : undefined,
    controller: isSpectralWeapon ? 'summoner' : undefined,
    commandActionCost: isSpectralWeapon ? 'bonusAction' : undefined,
    canMoveAndAttackOnCommand: isSpectralWeapon,
    attackOnCast: isSpectralWeapon,
    commandRules: isSpectralWeapon ? spellConfig?.control : undefined,
    
    // For initiative - summons act on summoner's turn
    actOnSummonerTurn: true
  };
}

/**
 * Check if a position is valid for summon placement
 * @param {number} casterX - Caster's grid X
 * @param {number} casterY - Caster's grid Y
 * @param {number} targetX - Target placement X
 * @param {number} targetY - Target placement Y
 * @param {number} range - Spell range in feet
 * @param {Object} sizeOccupation - Size of creature being summoned
 * @param {number} gridWidth - Grid width
 * @param {number} gridHeight - Grid height
 * @param {Set<string>} occupiedCells - Occupied cell keys
 * @param {Array} walls - Wall data for LOS
 * @param {Object} gridConfig - Grid configuration
 * @returns {Object} { valid: boolean, reason: string }
 */
export function validateSummonPlacement(
  casterX, casterY,
  targetX, targetY,
  range,
  sizeOccupation,
  gridWidth, gridHeight,
  occupiedCells,
  walls = [],
  gridConfig = {}
) {
  const width = sizeOccupation.width || 1;
  const height = sizeOccupation.height || 1;
  
  // Check range (5ft per grid cell)
  const rangeInCells = range / 5;
  const distance = Math.sqrt(Math.pow(targetX - casterX, 2) + Math.pow(targetY - casterY, 2));
  
  if (distance > rangeInCells) {
    return { valid: false, reason: 'Out of range' };
  }
  
  // Check bounds
  if (targetX < 0 || targetY < 0 || targetX + width > gridWidth || targetY + height > gridHeight) {
    return { valid: false, reason: 'Position out of bounds' };
  }
  
  // Check if all cells are unoccupied
  for (let dx = 0; dx < width; dx++) {
    for (let dy = 0; dy < height; dy++) {
      const cellKey = `${targetX + dx},${targetY + dy}`;
      if (occupiedCells.has(cellKey)) {
        return { valid: false, reason: 'Space is occupied' };
      }
    }
  }
  
  // Check line of sight (basic implementation)
  // TODO: Integrate with full vision/wall system
  if (!hasBasicLineOfSight(casterX, casterY, targetX, targetY, walls, gridConfig)) {
    return { valid: false, reason: 'No line of sight' };
  }
  
  return { valid: true, reason: null };
}

/**
 * Basic line of sight check
 * Uses Bresenham's line algorithm with wall intersection
 */
function hasBasicLineOfSight(x0, y0, x1, y1, walls = [], gridConfig = {}) {
  // For now, implement a simple ray check
  // In production, this should use the existing vision system
  
  if (!walls || walls.length === 0) return true;
  
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  
  let x = x0;
  let y = y0;
  
  while (x !== x1 || y !== y1) {
    // Check if current cell blocks LOS (simplified)
    // Real implementation should check wall intersections
    
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
  
  return true; // Placeholder - integrate with actual wall/vision system
}

/**
 * Get all summons belonging to a character
 * @param {Object} summonedCreatures - Map of all summoned creatures
 * @param {string} summonerId - ID of the summoner
 * @returns {Array} Array of summons belonging to this character
 */
export function getSummonsByOwner(summonedCreatures, summonerId) {
  if (!summonedCreatures) return [];
  
  return Object.values(summonedCreatures).filter(
    summon => summon.summonerId === summonerId
  );
}

/**
 * Check if a character has reached their summon limit for a spell
 * @param {Object} summonedCreatures - Current summons
 * @param {string} summonerId - Summoner ID
 * @param {string} spellName - Spell name
 * @returns {Object} { atLimit: boolean, current: number, max: number }
 */
export function checkSummonLimit(summonedCreatures, summonerId, spellName) {
  const config = SUMMON_SPELL_CONFIG[spellName];
  if (!config) return { atLimit: false, current: 0, max: Infinity };
  
  const currentSummons = getSummonsByOwner(summonedCreatures, summonerId)
    .filter(s => s.spellName === spellName);
  
  const max = config.maxCount || Infinity;
  
  return {
    atLimit: currentSummons.length >= max,
    current: currentSummons.length,
    max
  };
}

/**
 * Handle concentration break for summons
 * @param {Object} summonedCreatures - Current summons
 * @param {string} casterId - ID of the caster who lost concentration
 * @returns {Object} { toRemove: Array, toMakeHostile: Array }
 */
export function handleConcentrationBreak(summonedCreatures, casterId) {
  const toRemove = [];
  const toMakeHostile = [];
  
  for (const [id, summon] of Object.entries(summonedCreatures)) {
    if (summon.summonerId === casterId && summon.concentration) {
      if (summon.hostileOnBreak) {
        toMakeHostile.push(id);
      } else {
        toRemove.push(id);
      }
    }
  }
  
  return { toRemove, toMakeHostile };
}

/**
 * Check for expired summons
 * @param {Object} summonedCreatures - Current summons
 * @param {number} currentRound - Current combat round
 * @returns {Array} IDs of expired summons
 */
export function getExpiredSummons(summonedCreatures, currentRound) {
  const expired = [];
  
  for (const [id, summon] of Object.entries(summonedCreatures)) {
    if (summon.expiresRound && currentRound >= summon.expiresRound) {
      expired.push(id);
    }
  }
  
  return expired;
}

/**
 * Get summon placement range for a spell
 * @param {string} spellName - Spell name
 * @returns {number} Range in feet
 */
export function getSummonRange(spellName) {
  const rangeMap = {
    'Find Familiar': 10, // Appears in unoccupied space within 10 feet
    'Find Steed': 30,
    'Find Greater Steed': 30,
    'Conjure Animals': 60,
    'Conjure Woodland Beings': 60,
    'Conjure Minor Elementals': 90,
    'Conjure Elemental': 90,
    'Conjure Fey': 90,
    'Conjure Celestial': 90,
    'Animate Dead': 10,
    'Create Undead': 10,
    'Summon Beast': 90,
    'Summon Undead': 90,
    'Summon Fey': 90,
    'Spiritual Weapon': 60
  };
  
  return rangeMap[spellName] || 60;
}

/**
 * Calculate spell duration in rounds
 * @param {Object} duration - Duration object { hours, minutes, rounds }
 * @param {number} startRound - Round when spell was cast
 * @returns {number|null} Expiration round or null if permanent
 */
export function calculateExpirationRound(duration, startRound = 0) {
  if (!duration || duration === 'untilDismissed') return null;
  
  if (duration.rounds) {
    return startRound + duration.rounds;
  }
  
  if (duration.minutes) {
    return startRound + (duration.minutes * 10); // 10 rounds per minute
  }
  
  if (duration.hours) {
    return startRound + (duration.hours * 600); // 600 rounds per hour
  }
  
  return null;
}

export default {
  SUMMON_SPELL_CONFIG,
  generateSummonId,
  getSummonOptions,
  createSummonedCreature,
  validateSummonPlacement,
  getSummonsByOwner,
  checkSummonLimit,
  handleConcentrationBreak,
  getExpiredSummons,
  getSummonRange,
  calculateExpirationRound
};
