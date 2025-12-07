/**
 * Race Filter Logic
 * Handles race-specific filtering operations
 */

/**
 * Get default race filters
 * @returns {Object} Default filter state
 */
export const getDefaultRaceFilters = () => ({
  search: '',
  sources: [],
  sizes: [],
  speedRange: { min: null, max: null },
  abilityScores: [],
  traits: {
    darkvision: false
  },
  languages: [],
  proficiencies: [],
  subraces: 'any', // 'any', 'has', 'none'
});

/**
 * Size display names
 */
export const SIZE_NAMES = {
  'T': 'Tiny',
  'S': 'Small',
  'M': 'Medium',
  'L': 'Large',
  'H': 'Huge',
  'G': 'Gargantuan'
};

/**
 * Ability score names
 */
export const ABILITY_SCORES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA', 'Choice/Flexible'];

/**
 * Extract unique languages from races
 * @param {Array} races - Array of race objects
 * @returns {Array} Array of unique language names
 */
export const extractLanguages = (races) => {
  const languages = new Set();
  races.forEach(race => {
    if (race.languageProficiencies) {
      race.languageProficiencies.forEach(lang => {
        if (typeof lang === 'string') {
          languages.add(lang);
        } else if (lang.common) {
          languages.add('Common');
        } else if (lang.elvish) {
          languages.add('Elvish');
        } else if (lang.dwarvish) {
          languages.add('Dwarvish');
        } else if (lang.anyStandard) {
          languages.add('Any Standard');
        } else if (lang.choose && lang.choose.from) {
          lang.choose.from.forEach(l => languages.add(l));
        }
      });
    }
    // Also check entries for language mentions
    if (race.entries) {
      const entriesStr = JSON.stringify(race.entries).toLowerCase();
      if (entriesStr.includes('common')) languages.add('Common');
      if (entriesStr.includes('elvish')) languages.add('Elvish');
      if (entriesStr.includes('dwarvish')) languages.add('Dwarvish');
      if (entriesStr.includes('draconic')) languages.add('Draconic');
      if (entriesStr.includes('giant')) languages.add('Giant');
      if (entriesStr.includes('gnomish')) languages.add('Gnomish');
      if (entriesStr.includes('goblin')) languages.add('Goblin');
      if (entriesStr.includes('halfling')) languages.add('Halfling');
      if (entriesStr.includes('orc')) languages.add('Orc');
      if (entriesStr.includes('abyssal')) languages.add('Abyssal');
      if (entriesStr.includes('celestial')) languages.add('Celestial');
      if (entriesStr.includes('infernal')) languages.add('Infernal');
    }
  });
  return Array.from(languages).sort();
};

/**
 * Extract unique proficiencies from races
 * @param {Array} races - Array of race objects
 * @returns {Array} Array of unique proficiency names
 */
export const extractProficiencies = (races) => {
  const proficiencies = new Set();
  races.forEach(race => {
    // Check skillProficiencies
    if (race.skillProficiencies) {
      race.skillProficiencies.forEach(skill => {
        if (typeof skill === 'string') {
          proficiencies.add(skill);
        } else if (skill.choose) {
          if (skill.choose.from) {
            skill.choose.from.forEach(s => proficiencies.add(s));
          }
        }
      });
    }
    
    // Check toolProficiencies
    if (race.toolProficiencies) {
      race.toolProficiencies.forEach(tool => {
        if (typeof tool === 'string') {
          proficiencies.add(tool);
        } else if (tool.choose && tool.choose.from) {
          tool.choose.from.forEach(t => proficiencies.add(t));
        }
      });
    }
    
    // Check weaponProficiencies
    if (race.weaponProficiencies) {
      race.weaponProficiencies.forEach(weapon => {
        if (typeof weapon === 'string') {
          proficiencies.add(weapon);
        }
      });
    }
    
    // Check armorProficiencies
    if (race.armorProficiencies) {
      race.armorProficiencies.forEach(armor => {
        if (typeof armor === 'string') {
          proficiencies.add(armor);
        }
      });
    }
  });
  return Array.from(proficiencies).sort();
};

/**
 * Get base walking speed from race
 * @param {Object} race - Race object
 * @returns {number} Base walking speed in feet
 */
const getBaseSpeed = (race) => {
  if (!race.speed) return 30;
  if (typeof race.speed === 'number') return race.speed;
  if (race.speed.walk) {
    return typeof race.speed.walk === 'number' ? race.speed.walk : parseInt(race.speed.walk) || 30;
  }
  return 30;
};

/**
 * Check if race has darkvision
 * @param {Object} race - Race object
 * @returns {boolean} True if race has darkvision
 */
const hasDarkvision = (race) => {
  if (race.darkvision) return true;
  if (race.senses && race.senses.includes('darkvision')) return true;
  if (race.entries) {
    const entriesStr = JSON.stringify(race.entries).toLowerCase();
    return entriesStr.includes('darkvision');
  }
  return false;
};

/**
 * Get ability score increases from race
 * @param {Object} race - Race object
 * @returns {Array} Array of ability score codes
 */
const getAbilityScores = (race) => {
  const abilities = [];
  if (!race.ability) return abilities;
  
  race.ability.forEach(abilityObj => {
    // Direct ability increases
    Object.keys(abilityObj).forEach(key => {
      if (['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(key.toLowerCase())) {
        abilities.push(key.toUpperCase());
      }
    });
    
    // Choice-based increases
    if (abilityObj.choose) {
      abilities.push('Choice/Flexible');
    }
  });
  
  return abilities;
};

/**
 * Check if race has subraces
 * @param {Object} race - Race object
 * @returns {boolean} True if race has subraces
 */
const hasSubraces = (race) => {
  return race.subraces && Array.isArray(race.subraces) && race.subraces.length > 0;
};

/**
 * Check if race matches language filter
 * @param {Object} race - Race object
 * @param {Array} languages - Array of language names to filter
 * @returns {boolean} True if race matches language filter
 */
const matchesLanguageFilter = (race, languages) => {
  if (languages.length === 0) return true;
  
  const raceLanguages = new Set();
  
  if (race.languageProficiencies) {
    race.languageProficiencies.forEach(lang => {
      if (typeof lang === 'string') {
        raceLanguages.add(lang);
      } else if (lang.common) {
        raceLanguages.add('Common');
      } else if (lang.elvish) {
        raceLanguages.add('Elvish');
      } else if (lang.dwarvish) {
        raceLanguages.add('Dwarvish');
      } else if (lang.anyStandard) {
        raceLanguages.add('Any Standard');
      } else if (lang.choose && lang.choose.from) {
        lang.choose.from.forEach(l => raceLanguages.add(l));
      }
    });
  }
  
  // Check entries for language mentions
  if (race.entries) {
    const entriesStr = JSON.stringify(race.entries).toLowerCase();
    if (entriesStr.includes('common')) raceLanguages.add('Common');
    if (entriesStr.includes('elvish')) raceLanguages.add('Elvish');
    if (entriesStr.includes('dwarvish')) raceLanguages.add('Dwarvish');
    if (entriesStr.includes('draconic')) raceLanguages.add('Draconic');
    if (entriesStr.includes('giant')) raceLanguages.add('Giant');
    if (entriesStr.includes('gnomish')) raceLanguages.add('Gnomish');
    if (entriesStr.includes('goblin')) raceLanguages.add('Goblin');
    if (entriesStr.includes('halfling')) raceLanguages.add('Halfling');
    if (entriesStr.includes('orc')) raceLanguages.add('Orc');
  }
  
  return languages.some(lang => raceLanguages.has(lang));
};

/**
 * Check if race matches proficiency filter
 * @param {Object} race - Race object
 * @param {Array} proficiencies - Array of proficiency names to filter
 * @returns {boolean} True if race matches proficiency filter
 */
const matchesProficiencyFilter = (race, proficiencies) => {
  if (proficiencies.length === 0) return true;
  
  const raceProficiencies = new Set();
  
  if (race.skillProficiencies) {
    race.skillProficiencies.forEach(skill => {
      if (typeof skill === 'string') {
        raceProficiencies.add(skill);
      } else if (skill.choose && skill.choose.from) {
        skill.choose.from.forEach(s => raceProficiencies.add(s));
      }
    });
  }
  
  if (race.toolProficiencies) {
    race.toolProficiencies.forEach(tool => {
      if (typeof tool === 'string') {
        raceProficiencies.add(tool);
      } else if (tool.choose && tool.choose.from) {
        tool.choose.from.forEach(t => raceProficiencies.add(t));
      }
    });
  }
  
  if (race.weaponProficiencies) {
    race.weaponProficiencies.forEach(weapon => {
      if (typeof weapon === 'string') raceProficiencies.add(weapon);
    });
  }
  
  if (race.armorProficiencies) {
    race.armorProficiencies.forEach(armor => {
      if (typeof armor === 'string') raceProficiencies.add(armor);
    });
  }
  
  return proficiencies.some(prof => raceProficiencies.has(prof));
};

/**
 * Apply race filters to a list of races
 * @param {Array} races - Array of race objects
 * @param {Object} filters - Filter state
 * @returns {Array} Filtered race array
 */
export const applyRaceFilters = (races, filters) => {
  return races.filter(race => {
    // Search filter
    if (filters.search && !race.name.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }

    // Source filter
    if (filters.sources.length > 0 && !filters.sources.includes(race.source)) {
      return false;
    }

    // Size filter
    if (filters.sizes.length > 0) {
      const raceSize = Array.isArray(race.size) ? race.size[0] : race.size;
      if (!filters.sizes.includes(raceSize)) {
        return false;
      }
    }

    // Speed range filter
    if (filters.speedRange.min !== null || filters.speedRange.max !== null) {
      const speed = getBaseSpeed(race);
      if (filters.speedRange.min !== null && speed < filters.speedRange.min) return false;
      if (filters.speedRange.max !== null && speed > filters.speedRange.max) return false;
    }

    // Ability score filter
    if (filters.abilityScores.length > 0) {
      const raceAbilities = getAbilityScores(race);
      const hasMatch = filters.abilityScores.some(ability => raceAbilities.includes(ability));
      if (!hasMatch) return false;
    }

    // Darkvision filter
    if (filters.traits.darkvision && !hasDarkvision(race)) {
      return false;
    }

    // Language filter
    if (filters.languages.length > 0 && !matchesLanguageFilter(race, filters.languages)) {
      return false;
    }

    // Proficiency filter
    if (filters.proficiencies.length > 0 && !matchesProficiencyFilter(race, filters.proficiencies)) {
      return false;
    }

    // Subrace filter
    if (filters.subraces !== 'any') {
      const raceHasSubraces = hasSubraces(race);
      if (filters.subraces === 'has' && !raceHasSubraces) return false;
      if (filters.subraces === 'none' && raceHasSubraces) return false;
    }

    return true;
  });
};

/**
 * Get filter options with counts from race data
 * @param {Array} races - Array of race objects
 * @returns {Object} Filter options with counts
 */
export const getRaceFilterOptions = (races) => {
  const options = {
    sizes: [],
    abilityScores: [],
    languages: [],
    proficiencies: [],
    sources: []
  };

  // Count occurrences
  const sizeCounts = {};
  const abilityCounts = {};
  const sourceCounts = {};

  races.forEach(race => {
    // Size counts
    const raceSize = Array.isArray(race.size) ? race.size[0] : race.size;
    if (raceSize) {
      sizeCounts[raceSize] = (sizeCounts[raceSize] || 0) + 1;
    }

    // Ability score counts
    const abilities = getAbilityScores(race);
    abilities.forEach(ability => {
      abilityCounts[ability] = (abilityCounts[ability] || 0) + 1;
    });

    // Source counts
    if (race.source) {
      sourceCounts[race.source] = (sourceCounts[race.source] || 0) + 1;
    }
  });

  // Build size options
  const sizeOrder = ['T', 'S', 'M', 'L', 'H', 'G'];
  options.sizes = sizeOrder
    .filter(size => sizeCounts[size] > 0)
    .map(size => ({
      value: size,
      label: SIZE_NAMES[size] || size,
      count: sizeCounts[size]
    }));

  // Build ability score options
  options.abilityScores = ABILITY_SCORES
    .filter(ability => abilityCounts[ability] > 0)
    .map(ability => ({
      value: ability,
      label: ability,
      count: abilityCounts[ability]
    }));

  // Extract dynamic options
  options.languages = extractLanguages(races).map(lang => ({ value: lang, label: lang }));
  options.proficiencies = extractProficiencies(races).map(prof => ({ value: prof, label: prof }));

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