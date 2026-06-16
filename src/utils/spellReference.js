/**
 * Spell Reference System
 * Creates spell references with full compendium data for character spellcasting
 */

import { getSpell, loadSpellsBySource, loadAllSpells, filterByClass, filterByLevel } from './spellDataLoader.js';

// Cache for loaded spell references
const spellReferenceCache = new Map();

/**
 * School abbreviation to full name mapping
 */
const SCHOOL_NAMES = {
  'A': 'Abjuration',
  'C': 'Conjuration',
  'D': 'Divination',
  'E': 'Enchantment',
  'I': 'Illusion',
  'N': 'Necromancy',
  'T': 'Transmutation',
  'V': 'Evocation'
};

/**
 * Parse time value from compendium format
 * @param {Object|Array} time - Time data from compendium
 * @returns {string} - Formatted casting time string
 */
const parseTime = (time) => {
  if (!time) return '1 action';
  if (Array.isArray(time)) {
    return time.map(t => {
      if (typeof t === 'string') return t;
      if (t.number && t.unit) {
        return `${t.number} ${t.unit}${t.number > 1 ? 's' : ''}`;
      }
      return '1 action';
    }).join(' or ');
  }
  if (typeof time === 'object') {
    if (time.number && time.unit) {
      return `${time.number} ${time.unit}${time.number > 1 ? 's' : ''}`;
    }
  }
  return '1 action';
};

/**
 * Parse range value from compendium format
 * @param {Object} range - Range data from compendium
 * @returns {string} - Formatted range string
 */
const parseRange = (range) => {
  if (!range) return 'Self';
  if (typeof range === 'string') return range;

  if (range.type === 'point') {
    if (range.distance) {
      if (range.distance.type === 'self') return 'Self';
      if (range.distance.type === 'touch') return 'Touch';
      if (range.distance.type === 'sight') return 'Sight';
      if (range.distance.type === 'unlimited') return 'Unlimited';
      if (range.distance.amount) {
        return `${range.distance.amount} ${range.distance.type || 'feet'}`;
      }
    }
  }

  if (range.type === 'radius' || range.type === 'sphere' || range.type === 'cone' || range.type === 'line' || range.type === 'cube') {
    if (range.distance && range.distance.amount) {
      return `Self (${range.distance.amount}-foot ${range.type})`;
    }
  }

  if (range.type === 'special') return 'Special';

  return 'Self';
};

/**
 * Parse components from compendium format
 * @param {Object} components - Components data from compendium
 * @returns {Object} - Parsed components object
 */
const parseComponents = (components) => {
  if (!components) return { v: false, s: false, m: '' };

  return {
    v: !!components.v,
    s: !!components.s,
    m: components.m ? (typeof components.m === 'string' ? components.m : components.m.text || '') : ''
  };
};

/**
 * Parse duration from compendium format
 * @param {Array|Object} duration - Duration data from compendium
 * @returns {string} - Formatted duration string
 */
const parseDuration = (duration) => {
  if (!duration) return 'Instantaneous';

  const durationObj = Array.isArray(duration) ? duration[0] : duration;

  if (typeof durationObj === 'string') return durationObj;

  if (durationObj.type === 'instant') return 'Instantaneous';
  if (durationObj.type === 'permanent') return 'Until dispelled';
  if (durationObj.type === 'special') return 'Special';

  if (durationObj.type === 'timed' && durationObj.duration) {
    const d = durationObj.duration;
    const concentration = durationObj.concentration ? 'Concentration, up to ' : '';
    if (d.amount && d.type) {
      return `${concentration}${d.amount} ${d.type}${d.amount > 1 ? 's' : ''}`;
    }
  }

  return 'Instantaneous';
};

/**
 * Parse damage information from spell entries
 * @param {Object} spell - Spell data from compendium
 * @returns {Object|null} - Damage object or null
 */
const parseDamage = (spell) => {
  // Check damageInflict array
  if (spell.damageInflict && spell.damageInflict.length > 0) {
    const damageType = spell.damageInflict[0];

    // Try to find damage dice from scalingLevelDice or entries
    let baseDice = null;

    if (spell.scalingLevelDice) {
      // Get the base (cantrip) or level 1 damage
      const scaling = spell.scalingLevelDice;
      if (typeof scaling === 'object') {
        if (scaling['1']) baseDice = scaling['1'];
        else if (scaling['0']) baseDice = scaling['0'];
        else {
          // Get first key
          const firstKey = Object.keys(scaling)[0];
          if (firstKey) baseDice = scaling[firstKey];
        }
      }
    }

    return {
      type: damageType,
      dice: baseDice || 'varies',
      scalingDice: spell.scalingLevelDice || null
    };
  }

  return null;
};

/**
 * Parse healing information from spell
 * @param {Object} spell - Spell data from compendium
 * @returns {Object|null} - Healing object or null
 */
const parseHealing = (spell) => {
  if (spell.miscTags && spell.miscTags.includes('HL')) {
    return {
      dice: 'varies',
      scalingDice: spell.scalingLevelDice || null
    };
  }
  return null;
};

/**
 * Get spell entries as formatted description
 * @param {Array} entries - Spell entries from compendium
 * @returns {string} - Formatted description
 */
const parseEntries = (entries) => {
  if (!entries || !Array.isArray(entries)) return '';

  return entries.map(entry => {
    if (typeof entry === 'string') return entry;
    if (typeof entry === 'object') {
      if (entry.type === 'entries' && entry.entries) {
        return parseEntries(entry.entries);
      }
      if (entry.type === 'list' && entry.items) {
        return entry.items.map(item => `• ${typeof item === 'string' ? item : item.entry || ''}`).join('\n');
      }
      if (entry.type === 'table') {
        return '[Table]';
      }
    }
    return '';
  }).filter(Boolean).join('\n\n');
};

/**
 * Create a spell reference from compendium spell data
 * @param {Object} compendiumSpell - Raw spell data from compendium
 * @returns {Object} - Formatted spell reference for character use
 */
export function createSpellReference(compendiumSpell) {
  if (!compendiumSpell) return null;

  const cacheKey = `${compendiumSpell.name}|${compendiumSpell.source}`;
  if (spellReferenceCache.has(cacheKey)) {
    return { ...spellReferenceCache.get(cacheKey), id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))) };
  }

  const spellRef = {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
    name: compendiumSpell.name,
    level: compendiumSpell.level || 0,
    school: SCHOOL_NAMES[compendiumSpell.school] || compendiumSpell.school || 'Unknown',
    schoolAbbr: compendiumSpell.school || 'U',

    // Casting details
    castingTime: parseTime(compendiumSpell.time),
    range: parseRange(compendiumSpell.range),
    components: parseComponents(compendiumSpell.components),
    duration: parseDuration(compendiumSpell.duration),

    // Spell properties
    concentration: compendiumSpell.duration?.[0]?.concentration || false,
    ritual: !!compendiumSpell.meta?.ritual,

    // Mechanics
    attack: compendiumSpell.spellAttack ? compendiumSpell.spellAttack[0] : null,
    save: compendiumSpell.savingThrow ? compendiumSpell.savingThrow[0] : null,
    damage: parseDamage(compendiumSpell),
    healing: parseHealing(compendiumSpell),

    // Area of effect
    areaOfEffect: compendiumSpell.areaTags ? {
      types: compendiumSpell.areaTags
    } : null,

    // Description
    description: parseEntries(compendiumSpell.entries),
    higherLevelDescription: compendiumSpell.entriesHigherLevel
      ? parseEntries(compendiumSpell.entriesHigherLevel)
      : '',

    // State (for character use)
    prepared: false,
    alwaysPrepared: false,

    // Source info
    source: compendiumSpell.source || 'Unknown',
    page: compendiumSpell.page || null,

    // Classes that can use this spell
    classes: compendiumSpell.classes?.fromClassList?.map(c => c.name) || [],

    // Reference to original data
    _compendiumData: compendiumSpell
  };

  // Cache without ID (ID is generated fresh each time)
  const cacheableSpell = { ...spellRef };
  delete cacheableSpell.id;
  spellReferenceCache.set(cacheKey, cacheableSpell);

  return spellRef;
}

/**
 * Get a spell reference by name
 * @param {string} spellName - Name of the spell
 * @param {string} [source] - Optional source code
 * @returns {Promise<Object|null>} - Spell reference or null
 */
export async function getSpellReference(spellName, source = null) {
  const compendiumSpell = await getSpell(spellName, source);
  if (!compendiumSpell) {
    console.warn(`Spell not found in compendium: ${spellName}`);
    return null;
  }
  return createSpellReference(compendiumSpell);
}

/**
 * Get multiple spell references by names
 * @param {Array<string>} spellNames - Array of spell names
 * @param {string} [source] - Optional source code
 * @returns {Promise<Array<Object>>} - Array of spell references
 */
export async function getSpellReferences(spellNames, source = null) {
  const spells = await Promise.all(
    spellNames.map(name => getSpellReference(name, source))
  );
  return spells.filter(Boolean);
}

/**
 * Get all spells for a class at a specific level or below
 * @param {string} className - Class name (e.g., 'Wizard', 'Cleric')
 * @param {number} maxSpellLevel - Maximum spell level to include
 * @returns {Promise<Array<Object>>} - Array of spell references
 */
export async function getClassSpells(className, maxSpellLevel = 9) {
  const allSpells = await loadAllSpells();
  const classSpells = await filterByClass(className, allSpells);
  const levelFiltered = classSpells.filter(s => s.level <= maxSpellLevel);

  return levelFiltered.map(createSpellReference).filter(Boolean);
}

/**
 * Get cantrips for a class
 * @param {string} className - Class name
 * @returns {Promise<Array<Object>>} - Array of cantrip references
 */
export async function getClassCantrips(className) {
  const allSpells = await loadAllSpells();
  const classSpells = await filterByClass(className, allSpells);
  const cantrips = classSpells.filter(s => s.level === 0);

  return cantrips.map(createSpellReference).filter(Boolean);
}

/**
 * Get spells by level for a class
 * @param {string} className - Class name
 * @param {number} spellLevel - Exact spell level
 * @returns {Promise<Array<Object>>} - Array of spell references
 */
export async function getClassSpellsByLevel(className, spellLevel) {
  const allSpells = await loadAllSpells();
  const classSpells = await filterByClass(className, allSpells);
  const levelSpells = classSpells.filter(s => s.level === spellLevel);

  return levelSpells.map(createSpellReference).filter(Boolean);
}

/**
 * Calculate max spell level available at character level
 * @param {string} className - Class name
 * @param {number} characterLevel - Character level
 * @returns {number} - Maximum spell level available
 */
export function getMaxSpellLevel(className, characterLevel) {
  // Full casters (Wizard, Cleric, Druid, Sorcerer, Bard)
  const fullCasters = ['Wizard', 'Cleric', 'Druid', 'Sorcerer', 'Bard'];
  // Half casters (Paladin, Ranger)
  const halfCasters = ['Paladin', 'Ranger'];
  // Third casters (Arcane Trickster, Eldritch Knight) - handled by subclass

  if (fullCasters.includes(className)) {
    if (characterLevel >= 17) return 9;
    if (characterLevel >= 15) return 8;
    if (characterLevel >= 13) return 7;
    if (characterLevel >= 11) return 6;
    if (characterLevel >= 9) return 5;
    if (characterLevel >= 7) return 4;
    if (characterLevel >= 5) return 3;
    if (characterLevel >= 3) return 2;
    return 1;
  }

  if (halfCasters.includes(className)) {
    if (characterLevel >= 17) return 5;
    if (characterLevel >= 13) return 4;
    if (characterLevel >= 9) return 3;
    if (characterLevel >= 5) return 2;
    if (characterLevel >= 2) return 1;
    return 0;
  }

  // Warlock - special progression
  if (className === 'Warlock') {
    if (characterLevel >= 9) return 5;
    if (characterLevel >= 7) return 4;
    if (characterLevel >= 5) return 3;
    if (characterLevel >= 3) return 2;
    return 1;
  }

  return 0;
}

/**
 * Get spell slots for a class at a character level
 * @param {string} className - Class name
 * @param {number} characterLevel - Character level
 * @returns {Object} - Spell slots by level { 1: { max: X, current: X }, ... }
 */
export function getSpellSlots(className, characterLevel) {
  // Spell slots table for full casters
  const FULL_CASTER_SLOTS = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0], // Level 0 (not used)
    [2, 0, 0, 0, 0, 0, 0, 0, 0], // Level 1
    [3, 0, 0, 0, 0, 0, 0, 0, 0], // Level 2
    [4, 2, 0, 0, 0, 0, 0, 0, 0], // Level 3
    [4, 3, 0, 0, 0, 0, 0, 0, 0], // Level 4
    [4, 3, 2, 0, 0, 0, 0, 0, 0], // Level 5
    [4, 3, 3, 0, 0, 0, 0, 0, 0], // Level 6
    [4, 3, 3, 1, 0, 0, 0, 0, 0], // Level 7
    [4, 3, 3, 2, 0, 0, 0, 0, 0], // Level 8
    [4, 3, 3, 3, 1, 0, 0, 0, 0], // Level 9
    [4, 3, 3, 3, 2, 0, 0, 0, 0], // Level 10
    [4, 3, 3, 3, 2, 1, 0, 0, 0], // Level 11
    [4, 3, 3, 3, 2, 1, 0, 0, 0], // Level 12
    [4, 3, 3, 3, 2, 1, 1, 0, 0], // Level 13
    [4, 3, 3, 3, 2, 1, 1, 0, 0], // Level 14
    [4, 3, 3, 3, 2, 1, 1, 1, 0], // Level 15
    [4, 3, 3, 3, 2, 1, 1, 1, 0], // Level 16
    [4, 3, 3, 3, 2, 1, 1, 1, 1], // Level 17
    [4, 3, 3, 3, 3, 1, 1, 1, 1], // Level 18
    [4, 3, 3, 3, 3, 2, 1, 1, 1], // Level 19
    [4, 3, 3, 3, 3, 2, 2, 1, 1]  // Level 20
  ];

  // Half caster slots (Paladin, Ranger)
  const HALF_CASTER_SLOTS = [
    [0, 0, 0, 0, 0], // Level 0 (not used)
    [0, 0, 0, 0, 0], // Level 1
    [2, 0, 0, 0, 0], // Level 2
    [3, 0, 0, 0, 0], // Level 3
    [3, 0, 0, 0, 0], // Level 4
    [4, 2, 0, 0, 0], // Level 5
    [4, 2, 0, 0, 0], // Level 6
    [4, 3, 0, 0, 0], // Level 7
    [4, 3, 0, 0, 0], // Level 8
    [4, 3, 2, 0, 0], // Level 9
    [4, 3, 2, 0, 0], // Level 10
    [4, 3, 3, 0, 0], // Level 11
    [4, 3, 3, 0, 0], // Level 12
    [4, 3, 3, 1, 0], // Level 13
    [4, 3, 3, 1, 0], // Level 14
    [4, 3, 3, 2, 0], // Level 15
    [4, 3, 3, 2, 0], // Level 16
    [4, 3, 3, 3, 1], // Level 17
    [4, 3, 3, 3, 1], // Level 18
    [4, 3, 3, 3, 2], // Level 19
    [4, 3, 3, 3, 2]  // Level 20
  ];

  // Warlock pact magic
  const WARLOCK_SLOTS = [
    { slots: 0, level: 0 }, // Level 0
    { slots: 1, level: 1 }, // Level 1
    { slots: 2, level: 1 }, // Level 2
    { slots: 2, level: 2 }, // Level 3
    { slots: 2, level: 2 }, // Level 4
    { slots: 2, level: 3 }, // Level 5
    { slots: 2, level: 3 }, // Level 6
    { slots: 2, level: 4 }, // Level 7
    { slots: 2, level: 4 }, // Level 8
    { slots: 2, level: 5 }, // Level 9
    { slots: 2, level: 5 }, // Level 10
    { slots: 3, level: 5 }, // Level 11
    { slots: 3, level: 5 }, // Level 12
    { slots: 3, level: 5 }, // Level 13
    { slots: 3, level: 5 }, // Level 14
    { slots: 3, level: 5 }, // Level 15
    { slots: 3, level: 5 }, // Level 16
    { slots: 4, level: 5 }, // Level 17
    { slots: 4, level: 5 }, // Level 18
    { slots: 4, level: 5 }, // Level 19
    { slots: 4, level: 5 }  // Level 20
  ];

  const slots = {};
  const fullCasters = ['Wizard', 'Cleric', 'Druid', 'Sorcerer', 'Bard'];
  const halfCasters = ['Paladin', 'Ranger'];

  const level = Math.min(20, Math.max(1, characterLevel));

  if (className === 'Warlock') {
    const warlockData = WARLOCK_SLOTS[level];
    // Warlock uses pact magic - all slots at highest level
    for (let i = 1; i <= warlockData.level; i++) {
      if (i === warlockData.level) {
        slots[i] = { max: warlockData.slots, current: warlockData.slots };
      } else {
        slots[i] = { max: 0, current: 0 };
      }
    }
  } else if (fullCasters.includes(className)) {
    const slotArray = FULL_CASTER_SLOTS[level];
    for (let i = 0; i < 9; i++) {
      if (slotArray[i] > 0) {
        slots[i + 1] = { max: slotArray[i], current: slotArray[i] };
      }
    }
  } else if (halfCasters.includes(className)) {
    const slotArray = HALF_CASTER_SLOTS[level];
    for (let i = 0; i < 5; i++) {
      if (slotArray[i] > 0) {
        slots[i + 1] = { max: slotArray[i], current: slotArray[i] };
      }
    }
  }

  return slots;
}

/**
 * Clear the spell reference cache
 */
export function clearSpellReferenceCache() {
  spellReferenceCache.clear();
}

export default {
  createSpellReference,
  getSpellReference,
  getSpellReferences,
  getClassSpells,
  getClassCantrips,
  getClassSpellsByLevel,
  getMaxSpellLevel,
  getSpellSlots,
  clearSpellReferenceCache
};
