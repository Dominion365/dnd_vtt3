/**
 * Charactermancer Utilities
 * 
 * Helper functions for the charactermancer to manage choices and avoid duplicates
 */

/**
 * Extract languages that a character already has from their race
 * @param {Object} race - Race data object
 * @param {Object} raceChoices - Choices made for the race
 * @returns {Array<string>} - Array of language names the character already knows
 */
export function getKnownLanguagesFromRace(race, raceChoices = {}) {
  if (!race) return [];
  
  const knownLanguages = [];
  
  // Get fixed languages from race
  if (race.languageProficiencies && Array.isArray(race.languageProficiencies)) {
    race.languageProficiencies.forEach(langSet => {
      // Check for fixed languages (e.g., common: true, elvish: true)
      Object.keys(langSet).forEach(key => {
        if (key !== 'choose' && key !== 'anyStandard' && key !== 'any' && langSet[key] === true) {
          // Capitalize first letter
          const langName = key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();
          if (!knownLanguages.includes(langName)) {
            knownLanguages.push(langName);
          }
        }
      });
    });
  }
  
  // Get chosen languages from race choices
  if (raceChoices) {
    Object.values(raceChoices).forEach(choice => {
      if (choice && choice.type === 'language' && choice.selections) {
        choice.selections.forEach(lang => {
          if (!knownLanguages.includes(lang)) {
            knownLanguages.push(lang);
          }
        });
      }
    });
  }
  
  return knownLanguages;
}

/**
 * Extract tools that a character already has from their race
 * @param {Object} race - Race data object
 * @param {Object} raceChoices - Choices made for the race
 * @returns {Array<string>} - Array of tool names the character already has
 */
export function getKnownToolsFromRace(race, raceChoices = {}) {
  if (!race) return [];
  
  const knownTools = [];
  
  // Get fixed tools from race
  if (race.toolProficiencies && Array.isArray(race.toolProficiencies)) {
    race.toolProficiencies.forEach(toolSet => {
      // Check for fixed tools
      Object.keys(toolSet).forEach(key => {
        if (key !== 'choose' && toolSet[key] === true) {
          // Capitalize first letter
          const toolName = key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();
          if (!knownTools.includes(toolName)) {
            knownTools.push(toolName);
          }
        }
      });
    });
  }
  
  // Get chosen tools from race choices
  if (raceChoices) {
    Object.values(raceChoices).forEach(choice => {
      if (choice && choice.type === 'tool' && choice.selections) {
        choice.selections.forEach(tool => {
          if (!knownTools.includes(tool)) {
            knownTools.push(tool);
          }
        });
      }
    });
  }
  
  return knownTools;
}

/**
 * Filter out duplicate choices from a choice list based on already-known items
 * @param {Array} choices - Array of choice definitions
 * @param {Array} knownItems - Array of items the character already has
 * @returns {Array} - Filtered choice definitions with known items removed
 */
export function filterDuplicateChoices(choices, knownItems) {
  if (!knownItems || knownItems.length === 0) return choices;
  
  return choices.map(choice => {
    // Filter out known items from the options
    const filteredOptions = choice.options.filter(option => {
      // Case-insensitive comparison
      return !knownItems.some(known => 
        known.toLowerCase() === option.toLowerCase()
      );
    });
    
    return {
      ...choice,
      options: filteredOptions,
      // Add metadata about filtered items
      _filteredItems: choice.options.filter(option => 
        knownItems.some(known => known.toLowerCase() === option.toLowerCase())
      )
    };
  });
}

/**
 * Update background choices to exclude languages/tools already known from race
 * @param {Array} backgroundChoices - Background choice definitions
 * @param {Object} charactermancerState - Full charactermancer state
 * @returns {Array} - Updated background choices with duplicates filtered
 */
export function updateBackgroundChoicesWithRaceInfo(backgroundChoices, charactermancerState) {
  const { step3_species } = charactermancerState;
  
  if (!step3_species || !step3_species.species) {
    return backgroundChoices;
  }
  
  const knownLanguages = getKnownLanguagesFromRace(step3_species.species, step3_species.choices);
  const knownTools = getKnownToolsFromRace(step3_species.species, step3_species.choices);
  
  return backgroundChoices.map(choice => {
    if (choice.type === 'language' && knownLanguages.length > 0) {
      // Filter out known languages
      return {
        ...choice,
        options: choice.options.filter(lang => 
          !knownLanguages.some(known => known.toLowerCase() === lang.toLowerCase())
        ),
        _knownItems: knownLanguages,
        label: choice.label + ' (excluding languages you already know)'
      };
    } else if (choice.type === 'tool' && knownTools.length > 0) {
      // Filter out known tools
      return {
        ...choice,
        options: choice.options.filter(tool => 
          !knownTools.some(known => known.toLowerCase() === tool.toLowerCase())
        ),
        _knownItems: knownTools,
        label: choice.label + ' (excluding tools you already have)'
      };
    }
    
    return choice;
  });
}

export default {
  getKnownLanguagesFromRace,
  getKnownToolsFromRace,
  filterDuplicateChoices,
  updateBackgroundChoicesWithRaceInfo
};