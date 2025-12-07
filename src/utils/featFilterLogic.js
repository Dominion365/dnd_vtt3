/**
 * Feat Filter Logic
 * Handles feat-specific filtering operations
 */

/**
 * Get default feat filters
 * @returns {Object} Default filter state
 */
export const getDefaultFeatFilters = () => ({
  search: '',
  sources: [],
  prerequisites: [],
  abilityScoreIncrease: 'any', // 'any', 'grants', 'none'
  abilityScoreOptions: [], // STR, DEX, CON, INT, WIS, CHA
  featCategories: [],
  grants: []
});

/**
 * All D&D 5e ability scores
 */
export const ABILITY_SCORES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

/**
 * Prerequisite types
 */
export const PREREQUISITE_TYPES = [
  'None',
  'Ability Score',
  'Race',
  'Class',
  'Level',
  'Spellcasting'
];

/**
 * Feat category patterns
 */
export const FEAT_CATEGORIES = [
  'Combat',
  'Utility',
  'Magic',
  'Racial',
  'General'
];

/**
 * Extract prerequisite types from feat data
 * @param {Object} feat - Feat object
 * @returns {Array} Array of prerequisite types
 */
const extractPrerequisiteTypes = (feat) => {
  const types = [];
  
  if (!feat.prerequisite) return ['None'];
  
  const prereqs = Array.isArray(feat.prerequisite) ? feat.prerequisite : [feat.prerequisite];
  
  prereqs.forEach(prereq => {
    if (typeof prereq === 'string') {
      types.push('Other');
    } else if (prereq.ability) {
      types.push('Ability Score');
    } else if (prereq.race) {
      types.push('Race');
    } else if (prereq.level) {
      types.push('Level');
    } else if (prereq.spellcasting || prereq.spellcastingFeature) {
      types.push('Spellcasting');
    } else if (prereq.proficiency) {
      types.push('Proficiency');
    } else if (prereq.feature) {
      types.push('Class');
    }
  });
  
  return types.length > 0 ? [...new Set(types)] : ['None'];
};

/**
 * Check if feat grants ability score increase
 * @param {Object} feat - Feat object
 * @returns {boolean} True if feat grants ASI
 */
const grantsAbilityScoreIncrease = (feat) => {
  if (!feat.ability) return false;
  
  if (Array.isArray(feat.ability)) {
    return feat.ability.length > 0;
  }
  
  return true;
};

/**
 * Extract which ability scores can be increased
 * @param {Object} feat - Feat object
 * @returns {Array} Array of ability score codes
 */
const extractAbilityScoreOptions = (feat) => {
  const abilities = [];
  
  if (!feat.ability) return abilities;
  
  if (Array.isArray(feat.ability)) {
    feat.ability.forEach(abilityOption => {
      if (typeof abilityOption === 'object') {
        // Handle different ability score formats
        Object.keys(abilityOption).forEach(key => {
          const upperKey = key.toUpperCase();
          if (ABILITY_SCORES.includes(upperKey)) {
            abilities.push(upperKey);
          }
        });
        
        // Handle choose options
        if (abilityOption.choose && abilityOption.choose.from) {
          abilities.push(...abilityOption.choose.from.map(a => a.toUpperCase()));
        }
      }
    });
  }
  
  return [...new Set(abilities)];
};

/**
 * Categorize feat based on content
 * @param {Object} feat - Feat object
 * @returns {Array} Array of category names
 */
const categorizeFeat = (feat) => {
  const categories = [];
  const name = feat.name.toLowerCase();
  const entriesText = JSON.stringify(feat.entries || []).toLowerCase();
  
  // Combat indicators
  if (name.includes('weapon') || name.includes('armor') || name.includes('fighting') ||
      entriesText.includes('attack') || entriesText.includes('damage') || entriesText.includes('weapon')) {
    categories.push('Combat');
  }
  
  // Magic indicators
  if (name.includes('magic') || name.includes('spell') || entriesText.includes('spell') || 
      entriesText.includes('cantrip') || feat.prerequisite?.spellcasting) {
    categories.push('Magic');
  }
  
  // Racial indicators
  if (feat.prerequisite?.race || name.includes('drow') || name.includes('dwarf') || 
      name.includes('elf') || name.includes('dragon')) {
    categories.push('Racial');
  }
  
  // Utility indicators
  if (name.includes('skilled') || name.includes('linguist') || entriesText.includes('proficiency') ||
      entriesText.includes('skill')) {
    categories.push('Utility');
  }
  
  // Default to general if no specific category
  if (categories.length === 0) {
    categories.push('General');
  }
  
  return categories;
};

/**
 * Extract what the feat grants
 * @param {Object} feat - Feat object
 * @returns {Array} Array of grant types
 */
const extractGrants = (feat) => {
  const grants = [];
  const entriesText = JSON.stringify(feat.entries || []).toLowerCase();
  
  // Check for proficiencies
  if (entriesText.includes('proficiency') || entriesText.includes('proficient')) {
    grants.push('Proficiencies');
  }
  
  // Check for spells
  if (entriesText.includes('spell') || entriesText.includes('cantrip')) {
    grants.push('Spells');
  }
  
  // Check for special abilities
  if (entriesText.includes('once per') || entriesText.includes('advantage') || 
      entriesText.includes('bonus action') || entriesText.includes('reaction')) {
    grants.push('Special Abilities');
  }
  
  return [...new Set(grants)];
};

/**
 * Apply feat filters to a list of feats
 * @param {Array} feats - Array of feat objects
 * @param {Object} filters - Filter state
 * @returns {Array} Filtered feat array
 */
export const applyFeatFilters = (feats, filters) => {
  return feats.filter(feat => {
    // Search filter
    if (filters.search && !feat.name.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }

    // Source filter
    if (filters.sources.length > 0 && !filters.sources.includes(feat.source)) {
      return false;
    }

    // Prerequisites filter
    if (filters.prerequisites.length > 0) {
      const featPrereqTypes = extractPrerequisiteTypes(feat);
      const hasMatchingPrereq = filters.prerequisites.some(prereq => 
        featPrereqTypes.includes(prereq)
      );
      if (!hasMatchingPrereq) return false;
    }

    // Ability Score Increase filter
    if (filters.abilityScoreIncrease !== 'any') {
      const hasASI = grantsAbilityScoreIncrease(feat);
      if (filters.abilityScoreIncrease === 'grants' && !hasASI) return false;
      if (filters.abilityScoreIncrease === 'none' && hasASI) return false;
    }

    // Ability Score Options filter
    if (filters.abilityScoreOptions.length > 0) {
      const featAbilities = extractAbilityScoreOptions(feat);
      const hasMatchingAbility = filters.abilityScoreOptions.some(ability => 
        featAbilities.includes(ability)
      );
      if (!hasMatchingAbility) return false;
    }

    // Feat Category filter
    if (filters.featCategories.length > 0) {
      const featCategories = categorizeFeat(feat);
      const hasMatchingCategory = filters.featCategories.some(category => 
        featCategories.includes(category)
      );
      if (!hasMatchingCategory) return false;
    }

    // Grants filter
    if (filters.grants.length > 0) {
      const featGrants = extractGrants(feat);
      const hasMatchingGrant = filters.grants.some(grant => 
        featGrants.includes(grant)
      );
      if (!hasMatchingGrant) return false;
    }

    return true;
  });
};

/**
 * Get filter options with counts from feat data
 * @param {Array} feats - Array of feat objects
 * @returns {Object} Filter options with counts
 */
export const getFeatFilterOptions = (feats) => {
  const options = {
    sources: [],
    prerequisites: [],
    abilityScoreOptions: [],
    featCategories: [],
    grants: []
  };

  // Count occurrences
  const sourceCounts = {};
  const prereqCounts = {};
  const abilityCounts = {};
  const categoryCounts = {};
  const grantsCounts = {};

  feats.forEach(feat => {
    // Source counts
    if (feat.source) {
      sourceCounts[feat.source] = (sourceCounts[feat.source] || 0) + 1;
    }

    // Prerequisite types
    const prereqTypes = extractPrerequisiteTypes(feat);
    prereqTypes.forEach(type => {
      prereqCounts[type] = (prereqCounts[type] || 0) + 1;
    });

    // Ability score options
    const abilities = extractAbilityScoreOptions(feat);
    abilities.forEach(ability => {
      abilityCounts[ability] = (abilityCounts[ability] || 0) + 1;
    });

    // Categories
    const categories = categorizeFeat(feat);
    categories.forEach(category => {
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });

    // Grants
    const grants = extractGrants(feat);
    grants.forEach(grant => {
      grantsCounts[grant] = (grantsCounts[grant] || 0) + 1;
    });
  });

  // Build source options
  options.sources = Object.entries(sourceCounts).map(([code, count]) => ({
    value: code,
    label: code,
    count
  })).sort((a, b) => a.label.localeCompare(b.label));

  // Build prerequisite options
  options.prerequisites = Object.entries(prereqCounts).map(([type, count]) => ({
    value: type,
    label: type,
    count
  })).sort((a, b) => {
    // Sort None first, then alphabetically
    if (a.value === 'None') return -1;
    if (b.value === 'None') return 1;
    return a.label.localeCompare(b.label);
  });

  // Build ability score options
  options.abilityScoreOptions = ABILITY_SCORES.map(ability => ({
    value: ability,
    label: ability,
    count: abilityCounts[ability] || 0
  })).filter(opt => opt.count > 0);

  // Build category options
  options.featCategories = Object.entries(categoryCounts).map(([category, count]) => ({
    value: category,
    label: category,
    count
  })).sort((a, b) => a.label.localeCompare(b.label));

  // Build grants options
  options.grants = Object.entries(grantsCounts).map(([grant, count]) => ({
    value: grant,
    label: grant,
    count
  })).sort((a, b) => a.label.localeCompare(b.label));

  return options;
};