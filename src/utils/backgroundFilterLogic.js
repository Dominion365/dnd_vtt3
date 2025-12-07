/**
 * Background Filter Logic
 * Handles background-specific filtering operations
 */

/**
 * Get default background filters
 * @returns {Object} Default filter state
 */
export const getDefaultBackgroundFilters = () => ({
  search: '',
  sources: [],
  skillProficiencies: [],
  toolProficiencies: [],
  languages: [],
  numLanguagesMin: null,
  numLanguagesMax: null,
  specialFeatures: []
});

/**
 * All D&D 5e skills
 */
export const ALL_SKILLS = [
  'Acrobatics',
  'Animal Handling',
  'Arcana',
  'Athletics',
  'Deception',
  'History',
  'Insight',
  'Intimidation',
  'Investigation',
  'Medicine',
  'Nature',
  'Perception',
  'Performance',
  'Persuasion',
  'Religion',
  'Sleight of Hand',
  'Stealth',
  'Survival'
];

/**
 * Extract skill proficiencies from background data
 * @param {Object} background - Background object
 * @returns {Array} Array of skill names
 */
const extractSkillProficiencies = (background) => {
  const skills = [];
  
  if (!background.skillProficiencies) return skills;
  
  if (Array.isArray(background.skillProficiencies)) {
    background.skillProficiencies.forEach(prof => {
      if (typeof prof === 'string') {
        skills.push(prof);
      } else if (prof.choose) {
        // Handle choose options
        if (prof.choose.from && Array.isArray(prof.choose.from)) {
          skills.push(...prof.choose.from);
        }
      } else if (prof.anyProficiency) {
        // Skip any proficiency options for filtering
      }
    });
  }
  
  return [...new Set(skills)]; // Remove duplicates
};

/**
 * Extract tool proficiencies from background data
 * @param {Object} background - Background object
 * @returns {Array} Array of tool types
 */
const extractToolProficiencies = (background) => {
  const tools = [];
  
  if (!background.toolProficiencies) return tools;
  
  if (Array.isArray(background.toolProficiencies)) {
    background.toolProficiencies.forEach(prof => {
      if (typeof prof === 'string') {
        tools.push(prof);
      } else if (prof.choose) {
        if (prof.choose.from && Array.isArray(prof.choose.from)) {
          prof.choose.from.forEach(item => {
            if (typeof item === 'string') {
              tools.push(item);
            }
          });
        }
      }
    });
  }
  
  return [...new Set(tools)];
};

/**
 * Extract languages from background data
 * @param {Object} background - Background object
 * @returns {Array} Array of language names
 */
const extractLanguages = (background) => {
  const languages = [];
  
  if (!background.languageProficiencies) return languages;
  
  if (Array.isArray(background.languageProficiencies)) {
    background.languageProficiencies.forEach(prof => {
      if (typeof prof === 'string') {
        languages.push(prof);
      } else if (prof.choose) {
        if (prof.choose.from && Array.isArray(prof.choose.from)) {
          languages.push(...prof.choose.from);
        }
      } else if (prof.anyStandard) {
        // Skip "any standard language" for specific filtering
      }
    });
  }
  
  return [...new Set(languages)];
};

/**
 * Count number of languages granted
 * @param {Object} background - Background object
 * @returns {number} Number of languages
 */
const countLanguages = (background) => {
  if (!background.languageProficiencies) return 0;
  
  let count = 0;
  
  if (Array.isArray(background.languageProficiencies)) {
    background.languageProficiencies.forEach(prof => {
      if (typeof prof === 'string') {
        count++;
      } else if (prof.choose && prof.choose.count) {
        count += prof.choose.count;
      } else if (prof.anyStandard) {
        count++;
      }
    });
  }
  
  return count;
};

/**
 * Extract special features from background entries
 * @param {Object} background - Background object
 * @returns {Array} Array of feature types
 */
const extractSpecialFeatures = (background) => {
  const features = [];
  
  if (!background.entries) return features;
  
  background.entries.forEach(entry => {
    if (entry.type === 'entries' && entry.name) {
      // Common feature patterns
      if (entry.name.toLowerCase().includes('feature')) {
        features.push(entry.name);
      }
    }
  });
  
  return features;
};

/**
 * Apply background filters to a list of backgrounds
 * @param {Array} backgrounds - Array of background objects
 * @param {Object} filters - Filter state
 * @returns {Array} Filtered background array
 */
export const applyBackgroundFilters = (backgrounds, filters) => {
  return backgrounds.filter(background => {
    // Search filter
    if (filters.search && !background.name.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }

    // Source filter
    if (filters.sources.length > 0 && !filters.sources.includes(background.source)) {
      return false;
    }

    // Skill proficiencies filter
    if (filters.skillProficiencies.length > 0) {
      const bgSkills = extractSkillProficiencies(background);
      const hasMatchingSkill = filters.skillProficiencies.some(skill => 
        bgSkills.includes(skill)
      );
      if (!hasMatchingSkill) return false;
    }

    // Tool proficiencies filter
    if (filters.toolProficiencies.length > 0) {
      const bgTools = extractToolProficiencies(background);
      const hasMatchingTool = filters.toolProficiencies.some(tool => 
        bgTools.some(bgTool => bgTool.toLowerCase().includes(tool.toLowerCase()))
      );
      if (!hasMatchingTool) return false;
    }

    // Languages filter
    if (filters.languages.length > 0) {
      const bgLanguages = extractLanguages(background);
      const hasMatchingLanguage = filters.languages.some(lang => 
        bgLanguages.includes(lang)
      );
      if (!hasMatchingLanguage) return false;
    }

    // Number of languages filter
    const numLanguages = countLanguages(background);
    if (filters.numLanguagesMin !== null && numLanguages < filters.numLanguagesMin) {
      return false;
    }
    if (filters.numLanguagesMax !== null && numLanguages > filters.numLanguagesMax) {
      return false;
    }

    // Special features filter
    if (filters.specialFeatures.length > 0) {
      const bgFeatures = extractSpecialFeatures(background);
      const hasMatchingFeature = filters.specialFeatures.some(feature => 
        bgFeatures.includes(feature)
      );
      if (!hasMatchingFeature) return false;
    }

    return true;
  });
};

/**
 * Get filter options with counts from background data
 * @param {Array} backgrounds - Array of background objects
 * @returns {Object} Filter options with counts
 */
export const getBackgroundFilterOptions = (backgrounds) => {
  const options = {
    sources: [],
    skillProficiencies: [],
    toolProficiencies: [],
    languages: [],
    specialFeatures: []
  };

  // Count occurrences
  const sourceCounts = {};
  const skillCounts = {};
  const toolCounts = {};
  const languageCounts = {};
  const featureCounts = {};

  backgrounds.forEach(background => {
    // Source counts
    if (background.source) {
      sourceCounts[background.source] = (sourceCounts[background.source] || 0) + 1;
    }

    // Skill proficiencies
    const skills = extractSkillProficiencies(background);
    skills.forEach(skill => {
      skillCounts[skill] = (skillCounts[skill] || 0) + 1;
    });

    // Tool proficiencies
    const tools = extractToolProficiencies(background);
    tools.forEach(tool => {
      toolCounts[tool] = (toolCounts[tool] || 0) + 1;
    });

    // Languages
    const languages = extractLanguages(background);
    languages.forEach(lang => {
      languageCounts[lang] = (languageCounts[lang] || 0) + 1;
    });

    // Special features
    const features = extractSpecialFeatures(background);
    features.forEach(feature => {
      featureCounts[feature] = (featureCounts[feature] || 0) + 1;
    });
  });

  // Build source options
  options.sources = Object.entries(sourceCounts).map(([code, count]) => ({
    value: code,
    label: code,
    count
  })).sort((a, b) => a.label.localeCompare(b.label));

  // Build skill options (use all skills for consistency)
  options.skillProficiencies = ALL_SKILLS.map(skill => ({
    value: skill,
    label: skill,
    count: skillCounts[skill] || 0
  })).filter(opt => opt.count > 0);

  // Build tool options
  options.toolProficiencies = Object.entries(toolCounts).map(([tool, count]) => ({
    value: tool,
    label: tool,
    count
  })).sort((a, b) => a.label.localeCompare(b.label));

  // Build language options
  options.languages = Object.entries(languageCounts).map(([lang, count]) => ({
    value: lang,
    label: lang,
    count
  })).sort((a, b) => a.label.localeCompare(b.label));

  // Build feature options
  options.specialFeatures = Object.entries(featureCounts).map(([feature, count]) => ({
    value: feature,
    label: feature,
    count
  })).sort((a, b) => a.label.localeCompare(b.label));

  return options;
};