/**
 * Background Choice Parser
 * 
 * Parses 5etools background data to extract choices that need to be made
 * (languages, tools, equipment, etc.)
 */

import { CommonOptions } from './choiceDialogUtils';
import { formatEquipmentArray } from './5etoolsTransformers';

/**
 * Parse language choices from background data
 * @param {Array} languageProficiencies - Background language proficiency data
 * @returns {Array|null} - Array of choice definitions or null if no choices
 */
function parseLanguageChoices(languageProficiencies) {
  if (!languageProficiencies || !Array.isArray(languageProficiencies)) return null;
  
  const choices = [];
  
  languageProficiencies.forEach((langSet, index) => {
    // Check for "anyStandard" which means choose from standard languages
    if (langSet.anyStandard) {
      const count = typeof langSet.anyStandard === 'number' ? langSet.anyStandard : 1;
      choices.push({
        id: `language-standard-${index}`,
        type: 'language',
        label: `Choose ${count} Standard ${count === 1 ? 'Language' : 'Languages'}`,
        options: CommonOptions.commonLanguages,
        count,
        required: true
      });
    }
    
    // Check for "any" which means choose from all languages
    if (langSet.any) {
      const count = typeof langSet.any === 'number' ? langSet.any : 1;
      choices.push({
        id: `language-any-${index}`,
        type: 'language',
        label: `Choose ${count} ${count === 1 ? 'Language' : 'Languages'}`,
        options: [...CommonOptions.commonLanguages, ...CommonOptions.exoticLanguages],
        count,
        required: true
      });
    }
    
    // Check for specific language counts like "anyDialect: 2" or similar patterns
    if (langSet.anyDialect) {
      const count = typeof langSet.anyDialect === 'number' ? langSet.anyDialect : 1;
      choices.push({
        id: `language-dialect-${index}`,
        type: 'language',
        label: `Choose ${count} Dialect${count === 1 ? '' : 's'}`,
        options: CommonOptions.commonLanguages,
        count,
        required: true
      });
    }
    
    // Check for "choose" object
    if (langSet.choose) {
      const { from, count = 1 } = langSet.choose;
      let options = [];
      
      if (from && Array.isArray(from)) {
        options = from.map(lang => {
          if (typeof lang === 'string') {
            return capitalizeFirst(lang);
          } else if (lang.name) {
            return lang.name;
          }
          return lang;
        });
      }
      
      if (options.length > 0) {
        choices.push({
          id: `language-choose-${index}`,
          type: 'language',
          label: `Choose ${count} ${count === 1 ? 'Language' : 'Languages'}`,
          options,
          count,
          required: true
        });
      }
    }
  });
  
  return choices.length > 0 ? choices : null;
}

/**
 * Parse tool proficiency choices from background data
 * @param {Array} toolProficiencies - Background tool proficiency data
 * @returns {Array|null} - Array of choice definitions or null if no choices
 */
function parseToolChoices(toolProficiencies) {
  if (!toolProficiencies || !Array.isArray(toolProficiencies)) return null;
  
  const choices = [];
  
  toolProficiencies.forEach((toolSet, index) => {
    if (toolSet.choose) {
      const { from, count = 1 } = toolSet.choose;
      
      let options = [];
      if (from && Array.isArray(from)) {
        options = from.map(tool => {
          if (typeof tool === 'string') {
            return capitalizeFirst(tool);
          } else if (tool.name) {
            return tool.name;
          }
          return tool;
        });
      }
      
      if (options.length > 0) {
        choices.push({
          id: `tool-${index}`,
          type: 'tool',
          label: `Choose ${count} Tool ${count === 1 ? 'Proficiency' : 'Proficiencies'}`,
          options,
          count,
          required: true
        });
      }
    }
    
    // Check for special tool types (anyGamingSet, anyMusicalInstrument, anyArtisansTool, etc.)
    if (toolSet.anyGamingSet) {
      const count = typeof toolSet.anyGamingSet === 'number' ? toolSet.anyGamingSet : 1;
      choices.push({
        id: `gaming-set-${index}`,
        type: 'tool',
        label: `Choose ${count} Gaming Set${count === 1 ? '' : 's'}`,
        options: CommonOptions.gamingSets,
        count,
        required: true
      });
    }
    
    if (toolSet.anyMusicalInstrument) {
      const count = typeof toolSet.anyMusicalInstrument === 'number' ? toolSet.anyMusicalInstrument : 1;
      choices.push({
        id: `musical-instrument-${index}`,
        type: 'tool',
        label: `Choose ${count} Musical Instrument${count === 1 ? '' : 's'}`,
        options: CommonOptions.musicalInstruments,
        count,
        required: true
      });
    }
    
    if (toolSet.anyArtisansTool) {
      const count = typeof toolSet.anyArtisansTool === 'number' ? toolSet.anyArtisansTool : 1;
      choices.push({
        id: `artisan-tool-${index}`,
        type: 'tool',
        label: `Choose ${count} Artisan's Tool${count === 1 ? '' : 's'}`,
        options: CommonOptions.artisanTools,
        count,
        required: true
      });
    }
    
    // Check for artisan's tools
    if (toolSet.artisanTools) {
      const count = typeof toolSet.artisanTools === 'number' ? toolSet.artisanTools : 1;
      choices.push({
        id: `artisan-tools-${index}`,
        type: 'tool',
        label: `Choose ${count} Artisan's ${count === 1 ? 'Tool' : 'Tools'}`,
        options: CommonOptions.artisanTools,
        count,
        required: true
      });
    }
  });
  
  return choices.length > 0 ? choices : null;
}

/**
 * Parse equipment choices from background starting equipment
 * @param {Array} startingEquipment - Background starting equipment data
 * @returns {Array|null} - Array of choice definitions or null if no choices
 */
function parseEquipmentChoices(startingEquipment) {
  if (!startingEquipment || !Array.isArray(startingEquipment)) return null;
  
  const choices = [];
  
  startingEquipment.forEach((equipSet, index) => {
    // Check for choice objects (a, b, c, d, etc.)
    if (equipSet.a || equipSet.b || equipSet.c || equipSet.d || equipSet.A || equipSet.B || equipSet.C || equipSet.D) {
      const options = [];
      const keys = Object.keys(equipSet).filter(k => k !== '_' && /^[a-dA-D]$/.test(k));
      
      keys.forEach(key => {
        const items = equipSet[key];
        if (Array.isArray(items)) {
          // Format the item description
          const description = formatEquipmentArray(items).display.join(', ');
          
          options.push({
            id: key,
            label: description,
            items: items
          });
        }
      });
      
      if (options.length > 0) {
        choices.push({
          id: `equipment-${index}`,
          type: 'equipment',
          label: 'Choose Starting Equipment',
          options: options.map(opt => opt.label),
          optionDetails: options, // Store full details for later use
          count: 1,
          required: true
        });
      }
    }
    
    // Check for other common equipment choice patterns like "choose" objects
    if (equipSet.choose) {
      // Handle equipment choice patterns that might be in the startingEquipment
      const { from, count = 1 } = equipSet.choose;
      if (from && Array.isArray(from)) {
        const options = from.map((option, optionIndex) => {
          if (typeof option === 'string') {
            return option;
          } else if (Array.isArray(option)) {
            return option.map(item => {
              if (typeof item === 'string') {
                return item;
              } else if (item.displayName) {
                return item.displayName;
              } else if (item.item) {
                return item.item;
              } else {
                return JSON.stringify(item);
              }
            }).join(', ');
          } else {
            return formatEquipmentArray(Array.isArray(option) ? option : [option]).display.join(', ');
          }
        });
        
        if (options.length > 0) {
          choices.push({
            id: `equipment-choose-${index}`,
            type: 'equipment',
            label: `Choose ${count} Equipment Option${count === 1 ? '' : 's'}`,
            options,
            count,
            required: true
          });
        }
      }
    }
  });
  
  return choices.length > 0 ? choices : null;
}

/**
 * Main function to extract all choices from background data
 * @param {Object} background - Background data object
 * @returns {Array} - Array of choice definitions
 */
export function extractBackgroundChoices(background) {
  if (!background) return [];
  
  const allChoices = [];
  
  // Parse language choices
  const languageChoices = parseLanguageChoices(background.languageProficiencies);
  if (languageChoices) {
    allChoices.push(...languageChoices);
  }
  
  // Parse tool choices
  const toolChoices = parseToolChoices(background.toolProficiencies);
  if (toolChoices) {
    allChoices.push(...toolChoices);
  }
  
  // Parse equipment choices
  const equipmentChoices = parseEquipmentChoices(background.startingEquipment);
  if (equipmentChoices) {
    allChoices.push(...equipmentChoices);
  }
  
  return allChoices;
}

/**
 * Check if a background has any choices that need to be made
 * @param {Object} background - Background data object
 * @returns {boolean} - True if background has choices
 */
export function backgroundHasChoices(background) {
  const choices = extractBackgroundChoices(background);
  return choices.length > 0;
}

/**
 * Helper function to capitalize first letter
 */
function capitalizeFirst(str) {
  if (!str || typeof str !== 'string') return str;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export default {
  extractBackgroundChoices,
  backgroundHasChoices,
  parseLanguageChoices,
  parseToolChoices,
  parseEquipmentChoices
};