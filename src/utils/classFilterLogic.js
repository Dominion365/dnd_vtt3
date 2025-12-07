/**
 * Class Filter Logic
 * Handles class-specific filtering operations
 */

/**
 * Get default class filters
 * @returns {Object} Default filter state
 */
export const getDefaultClassFilters = () => ({
  search: '',
  sources: [],
  hitDice: [],
  primaryAbility: [],
  savingThrows: [],
  armorProficiency: [],
  weaponProficiency: [],
  spellcasting: [],
  subclasses: 'any', // 'any', 'has', 'none'
});

/**
 * Hit die display names
 */
export const HIT_DIE_NAMES = {
  'd6': 'd6',
  'd8': 'd8',
  'd10': 'd10',
  'd12': 'd12'
};

/**
 * Primary ability names
 */
export const PRIMARY_ABILITIES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA', 'Choice'];

/**
 * Saving throw abilities
 */
export const SAVING_THROWS = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

/**
 * Armor proficiency types
 */
export const ARMOR_PROFICIENCY = ['None', 'Light', 'Medium', 'Heavy', 'Shield'];

/**
 * Weapon proficiency types
 */
export const WEAPON_PROFICIENCY = ['Simple', 'Martial'];

/**
 * Spellcasting types
 */
export const SPELLCASTING_TYPES = [
  'None',
  'Full Caster',
  'Half Caster',
  'Third Caster',
  'Pact Magic'
];

/**
 * Get hit die from class
 * @param {Object} classData - Class object
 * @returns {string} Hit die (e.g., 'd8')
 */
const getHitDie = (classData) => {
  if (!classData.hd) return null;
  if (typeof classData.hd === 'number') return `d${classData.hd}`;
  if (classData.hd.number && classData.hd.faces) return `d${classData.hd.faces}`;
  return null;
};

/**
 * Get primary ability from class
 * @param {Object} classData - Class object
 * @returns {Array} Array of primary abilities
 */
const getPrimaryAbility = (classData) => {
  const abilities = [];
  
  // Check spellcastingAbility
  if (classData.spellcastingAbility) {
    if (Array.isArray(classData.spellcastingAbility)) {
      classData.spellcastingAbility.forEach(ability => {
        if (typeof ability === 'string') {
          abilities.push(ability.toUpperCase());
        }
      });
    } else if (typeof classData.spellcastingAbility === 'string') {
      abilities.push(classData.spellcastingAbility.toUpperCase());
    }
  }
  
  // Check class features for primary ability mentions
  if (classData.classFeatures) {
    const featuresStr = JSON.stringify(classData.classFeatures).toLowerCase();
    if (featuresStr.includes('strength') && !abilities.includes('STR')) abilities.push('STR');
    if (featuresStr.includes('dexterity') && !abilities.includes('DEX')) abilities.push('DEX');
    if (featuresStr.includes('intelligence') && !abilities.includes('INT')) abilities.push('INT');
    if (featuresStr.includes('wisdom') && !abilities.includes('WIS')) abilities.push('WIS');
    if (featuresStr.includes('charisma') && !abilities.includes('CHA')) abilities.push('CHA');
  }
  
  if (abilities.length === 0 || abilities.length > 2) {
    abilities.push('Choice');
  }
  
  return abilities;
};

/**
 * Get saving throw proficiencies from class
 * @param {Object} classData - Class object
 * @returns {Array} Array of saving throw abilities
 */
const getSavingThrows = (classData) => {
  const savingThrows = [];
  
  if (classData.proficiency) {
    classData.proficiency.forEach(prof => {
      if (typeof prof === 'string' && prof.toLowerCase().includes('saving')) {
        // Parse saving throw proficiencies
        const abilities = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
        abilities.forEach(ability => {
          if (prof.toLowerCase().includes(ability)) {
            savingThrows.push(ability.toUpperCase());
          }
        });
      }
    });
  }
  
  return savingThrows;
};

/**
 * Get armor proficiencies from class
 * @param {Object} classData - Class object
 * @returns {Array} Array of armor proficiency types
 */
const getArmorProficiencies = (classData) => {
  const proficiencies = new Set();
  
  if (classData.proficiency) {
    classData.proficiency.forEach(prof => {
      if (typeof prof === 'string') {
        const profLower = prof.toLowerCase();
        if (profLower.includes('light armor')) proficiencies.add('Light');
        if (profLower.includes('medium armor')) proficiencies.add('Medium');
        if (profLower.includes('heavy armor')) proficiencies.add('Heavy');
        if (profLower.includes('shield')) proficiencies.add('Shield');
      } else if (prof.armor) {
        if (Array.isArray(prof.armor)) {
          prof.armor.forEach(armor => {
            if (typeof armor === 'string') {
              const armorLower = armor.toLowerCase();
              if (armorLower.includes('light')) proficiencies.add('Light');
              if (armorLower.includes('medium')) proficiencies.add('Medium');
              if (armorLower.includes('heavy')) proficiencies.add('Heavy');
              if (armorLower.includes('shield')) proficiencies.add('Shield');
            }
          });
        }
      }
    });
  }
  
  if (proficiencies.size === 0) {
    proficiencies.add('None');
  }
  
  return Array.from(proficiencies);
};

/**
 * Get weapon proficiencies from class
 * @param {Object} classData - Class object
 * @returns {Array} Array of weapon proficiency types
 */
const getWeaponProficiencies = (classData) => {
  const proficiencies = new Set();
  
  if (classData.proficiency) {
    classData.proficiency.forEach(prof => {
      if (typeof prof === 'string') {
        const profLower = prof.toLowerCase();
        if (profLower.includes('simple weapon')) proficiencies.add('Simple');
        if (profLower.includes('martial weapon')) proficiencies.add('Martial');
      } else if (prof.weapons) {
        if (Array.isArray(prof.weapons)) {
          prof.weapons.forEach(weapon => {
            if (typeof weapon === 'string') {
              const weaponLower = weapon.toLowerCase();
              if (weaponLower.includes('simple')) proficiencies.add('Simple');
              if (weaponLower.includes('martial')) proficiencies.add('Martial');
            }
          });
        }
      }
    });
  }
  
  return Array.from(proficiencies);
};

/**
 * Get spellcasting type from class
 * @param {Object} classData - Class object
 * @returns {string} Spellcasting type
 */
const getSpellcastingType = (classData) => {
  if (!classData.spellcastingAbility && !classData.casterProgression) {
    return 'None';
  }
  
  if (classData.casterProgression === 'full') return 'Full Caster';
  if (classData.casterProgression === '1/2') return 'Half Caster';
  if (classData.casterProgression === '1/3') return 'Third Caster';
  if (classData.casterProgression === 'pact') return 'Pact Magic';
  
  // Check class name for common patterns
  const className = classData.name.toLowerCase();
  if (['wizard', 'sorcerer', 'cleric', 'druid', 'bard'].includes(className)) {
    return 'Full Caster';
  }
  if (['paladin', 'ranger'].includes(className)) {
    return 'Half Caster';
  }
  if (['eldritch knight', 'arcane trickster'].includes(className)) {
    return 'Third Caster';
  }
  if (className.includes('warlock')) {
    return 'Pact Magic';
  }
  
  // Check for spell slots in class table
  if (classData.classTableGroups) {
    const hasSpellSlots = JSON.stringify(classData.classTableGroups).toLowerCase().includes('spell slots');
    if (hasSpellSlots) {
      return 'Full Caster'; // Default assumption
    }
  }
  
  return 'None';
};

/**
 * Check if class has subclasses
 * @param {Object} classData - Class object
 * @returns {boolean} True if class has subclasses
 */
const hasSubclasses = (classData) => {
  return classData.subclasses && Array.isArray(classData.subclasses) && classData.subclasses.length > 0;
};

/**
 * Apply class filters to a list of classes
 * @param {Array} classes - Array of class objects
 * @param {Object} filters - Filter state
 * @returns {Array} Filtered class array
 */
export const applyClassFilters = (classes, filters) => {
  return classes.filter(classData => {
    // Search filter
    if (filters.search && !classData.name.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }

    // Source filter
    if (filters.sources.length > 0 && !filters.sources.includes(classData.source)) {
      return false;
    }

    // Hit die filter
    if (filters.hitDice.length > 0) {
      const hitDie = getHitDie(classData);
      if (!hitDie || !filters.hitDice.includes(hitDie)) {
        return false;
      }
    }

    // Primary ability filter
    if (filters.primaryAbility.length > 0) {
      const abilities = getPrimaryAbility(classData);
      const hasMatch = filters.primaryAbility.some(ability => abilities.includes(ability));
      if (!hasMatch) return false;
    }

    // Saving throws filter
    if (filters.savingThrows.length > 0) {
      const savingThrows = getSavingThrows(classData);
      const hasMatch = filters.savingThrows.some(save => savingThrows.includes(save));
      if (!hasMatch) return false;
    }

    // Armor proficiency filter
    if (filters.armorProficiency.length > 0) {
      const armorProfs = getArmorProficiencies(classData);
      const hasMatch = filters.armorProficiency.some(armor => armorProfs.includes(armor));
      if (!hasMatch) return false;
    }

    // Weapon proficiency filter
    if (filters.weaponProficiency.length > 0) {
      const weaponProfs = getWeaponProficiencies(classData);
      const hasMatch = filters.weaponProficiency.some(weapon => weaponProfs.includes(weapon));
      if (!hasMatch) return false;
    }

    // Spellcasting filter
    if (filters.spellcasting.length > 0) {
      const spellcastingType = getSpellcastingType(classData);
      if (!filters.spellcasting.includes(spellcastingType)) {
        return false;
      }
    }

    // Subclasses filter
    if (filters.subclasses !== 'any') {
      const classHasSubclasses = hasSubclasses(classData);
      if (filters.subclasses === 'has' && !classHasSubclasses) return false;
      if (filters.subclasses === 'none' && classHasSubclasses) return false;
    }

    return true;
  });
};

/**
 * Get filter options with counts from class data
 * @param {Array} classes - Array of class objects
 * @returns {Object} Filter options with counts
 */
export const getClassFilterOptions = (classes) => {
  const options = {
    hitDice: [],
    primaryAbility: [],
    savingThrows: [],
    armorProficiency: [],
    weaponProficiency: [],
    spellcasting: [],
    sources: []
  };

  // Count occurrences
  const hitDiceCounts = {};
  const primaryAbilityCounts = {};
  const savingThrowsCounts = {};
  const armorProficiencyCounts = {};
  const weaponProficiencyCounts = {};
  const spellcastingCounts = {};
  const sourceCounts = {};

  classes.forEach(classData => {
    // Hit die counts
    const hitDie = getHitDie(classData);
    if (hitDie) {
      hitDiceCounts[hitDie] = (hitDiceCounts[hitDie] || 0) + 1;
    }

    // Primary ability counts
    const abilities = getPrimaryAbility(classData);
    abilities.forEach(ability => {
      primaryAbilityCounts[ability] = (primaryAbilityCounts[ability] || 0) + 1;
    });

    // Saving throws counts
    const savingThrows = getSavingThrows(classData);
    savingThrows.forEach(save => {
      savingThrowsCounts[save] = (savingThrowsCounts[save] || 0) + 1;
    });

    // Armor proficiency counts
    const armorProfs = getArmorProficiencies(classData);
    armorProfs.forEach(armor => {
      armorProficiencyCounts[armor] = (armorProficiencyCounts[armor] || 0) + 1;
    });

    // Weapon proficiency counts
    const weaponProfs = getWeaponProficiencies(classData);
    weaponProfs.forEach(weapon => {
      weaponProficiencyCounts[weapon] = (weaponProficiencyCounts[weapon] || 0) + 1;
    });

    // Spellcasting counts
    const spellcastingType = getSpellcastingType(classData);
    spellcastingCounts[spellcastingType] = (spellcastingCounts[spellcastingType] || 0) + 1;

    // Source counts
    if (classData.source) {
      sourceCounts[classData.source] = (sourceCounts[classData.source] || 0) + 1;
    }
  });

  // Build hit die options
  const hitDieOrder = ['d6', 'd8', 'd10', 'd12'];
  options.hitDice = hitDieOrder
    .filter(die => hitDiceCounts[die] > 0)
    .map(die => ({
      value: die,
      label: die,
      count: hitDiceCounts[die]
    }));

  // Build primary ability options
  options.primaryAbility = PRIMARY_ABILITIES
    .filter(ability => primaryAbilityCounts[ability] > 0)
    .map(ability => ({
      value: ability,
      label: ability,
      count: primaryAbilityCounts[ability]
    }));

  // Build saving throws options
  options.savingThrows = SAVING_THROWS
    .filter(save => savingThrowsCounts[save] > 0)
    .map(save => ({
      value: save,
      label: save,
      count: savingThrowsCounts[save]
    }));

  // Build armor proficiency options
  options.armorProficiency = ARMOR_PROFICIENCY
    .filter(armor => armorProficiencyCounts[armor] > 0)
    .map(armor => ({
      value: armor,
      label: armor,
      count: armorProficiencyCounts[armor]
    }));

  // Build weapon proficiency options
  options.weaponProficiency = WEAPON_PROFICIENCY
    .filter(weapon => weaponProficiencyCounts[weapon] > 0)
    .map(weapon => ({
      value: weapon,
      label: weapon,
      count: weaponProficiencyCounts[weapon]
    }));

  // Build spellcasting options
  options.spellcasting = SPELLCASTING_TYPES
    .filter(type => spellcastingCounts[type] > 0)
    .map(type => ({
      value: type,
      label: type,
      count: spellcastingCounts[type]
    }));

  // Build source options
  options.sources = Object.entries(sourceCounts)
    .map(([code, count]) => ({
      value: code,
      label: code,
      count
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return options;
};