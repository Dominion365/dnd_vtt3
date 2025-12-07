/**
 * characterSummaryCalculations.js
 * 
 * Utilities for parsing and formatting character data for the ReviewStep
 * Transforms raw choice data into user-friendly presentations
 */

// ============================================================================
// CHOICE ID PARSING
// ============================================================================

/**
 * Parse choice IDs into user-friendly labels
 * @param {string} choiceId - Raw choice ID (e.g., "any-skill-0", "size-choice")
 * @returns {string} User-friendly label
 */
export function parseChoiceLabel(choiceId) {
  const choiceMappings = {
    // Skill choices
    'any-skill-0': 'Skill Choice',
    'any-skill-1': 'Additional Skill Choice',
    'skill-choice-0': 'Skill Choice',
    'skill-choice-1': 'Additional Skill Choice',
    
    // Size choices
    'size-choice': 'Size Selection',
    'size': 'Size',
    
    // Feat choices
    'feat-0': 'Feat Choice',
    'feat-choice': 'Feat Selection',
    'feat-selection': 'Feat Selection',
    
    // Language choices
    'language-0': 'Language Choice',
    'language-choice': 'Language Selection',
    'any-language': 'Language Choice',
    
    // Tool choices
    'tool-0': 'Tool Proficiency',
    'tool-choice': 'Tool Selection',
    'any-tool': 'Tool Choice',
    
    // Gaming set choices
    'gaming-set-0': 'Gaming Set Choice',
    'gaming-set-choice': 'Gaming Set Selection',
    
    // Equipment choices
    'equipment-0': 'Equipment Package',
    'equipment-choice': 'Equipment Selection',
    'weapon-choice': 'Weapon Selection',
    'armor-choice': 'Armor Selection',
    
    // Ability score choices
    'ability-choice': 'Ability Score Improvement',
    'asi-0': 'Ability Score Improvement',
    
    // Subrace/variant choices
    'subrace': 'Subrace',
    'variant': 'Variant',
    'lineage': 'Lineage',
    
    // Fighting style choices
    'fighting-style': 'Fighting Style',
    'fighting-style-0': 'Fighting Style',
    
    // Cantrip choices
    'cantrip-0': 'Cantrip Choice',
    'cantrip-choice': 'Cantrip Selection',
    
    // Spell choices
    'spell-0': 'Spell Choice',
    'spell-choice': 'Spell Selection',
    'known-spell': 'Known Spell'
  };

  // Check direct mapping first
  if (choiceMappings[choiceId]) {
    return choiceMappings[choiceId];
  }

  // Pattern-based parsing for numbered choices
  if (choiceId.includes('-')) {
    const parts = choiceId.split('-');
    const lastPart = parts[parts.length - 1];
    
    // If ends with number, it's likely a choice index
    if (!isNaN(parseInt(lastPart))) {
      const baseName = parts.slice(0, -1).join('-');
      if (choiceMappings[baseName + '-0']) {
        return choiceMappings[baseName + '-0'];
      }
      
      // Generic parsing
      const readable = baseName
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
      return `${readable} Choice`;
    }
  }

  // Fallback: Convert kebab-case to Title Case
  return choiceId
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Format choice selections into readable text
 * @param {any} choice - Choice data (could be string, array, object)
 * @returns {string} Formatted choice text
 */
export function formatChoiceSelections(choice) {
  if (!choice) return 'None selected';
  
  // Handle different choice data structures
  if (typeof choice === 'string') {
    return choice;
  }
  
  if (Array.isArray(choice)) {
    return choice.length > 0 ? choice.join(', ') : 'None selected';
  }
  
  if (typeof choice === 'object') {
    // Handle choice objects with selections property
    if (choice.selections) {
      return Array.isArray(choice.selections) 
        ? choice.selections.join(', ') 
        : choice.selections;
    }
    
    // Handle choice objects with name property
    if (choice.name) {
      return choice.name;
    }
    
    // Handle choice objects with value property
    if (choice.value !== undefined) {
      return String(choice.value);
    }
    
    // Handle object as key-value pairs
    const entries = Object.entries(choice);
    if (entries.length > 0) {
      return entries
        .filter(([key, value]) => value)
        .map(([key, value]) => typeof value === 'boolean' ? key : `${key}: ${value}`)
        .join(', ');
    }
  }
  
  return String(choice);
}

// ============================================================================
// SIZE CONVERSION
// ============================================================================

/**
 * Convert size abbreviations to full names
 * @param {string} size - Size abbreviation or full name
 * @returns {string} Full size name
 */
export function parseSize(size) {
  const sizeMap = {
    'T': 'Tiny',
    'S': 'Small', 
    'M': 'Medium',
    'L': 'Large',
    'H': 'Huge',
    'G': 'Gargantuan',
    'SM': 'Small or Medium',
    'ML': 'Medium or Large'
  };
  
  return sizeMap[size] || size || 'Medium';
}

// ============================================================================
// DESCRIPTION FORMATTING
// ============================================================================

/**
 * Format trait/feature descriptions for display
 * @param {string} description - Raw description text
 * @param {number} maxLength - Maximum length before truncation
 * @returns {string} Formatted description
 */
export function formatDescription(description, maxLength = 150) {
  if (!description) return '';
  
  // Remove excessive whitespace and normalize
  let cleaned = description
    .replace(/\s+/g, ' ')
    .trim();
  
  // If short enough, return as-is
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  
  // Try to cut at sentence boundary
  const sentences = cleaned.split(/[.!?]+/);
  if (sentences.length > 1 && sentences[0].length <= maxLength) {
    return sentences[0].trim() + '.';
  }
  
  // Cut at word boundary
  const truncated = cleaned.substring(0, maxLength);
  const lastSpaceIndex = truncated.lastIndexOf(' ');
  
  if (lastSpaceIndex > maxLength * 0.7) {
    return truncated.substring(0, lastSpaceIndex) + '...';
  }
  
  return truncated + '...';
}

/**
 * Extract summary from trait/feature for quick display
 * @param {Object} trait - Trait/feature object
 * @returns {string} Summary text
 */
export function extractTraitSummary(trait) {
  if (!trait) return '';
  
  const name = trait.name || '';
  const description = trait.description || trait.text || '';
  
  // If no description, just return name
  if (!description) return name;
  
  // Try to find a good summary sentence
  const firstSentence = description.split(/[.!?]+/)[0].trim();
  
  // If first sentence is very short, include more context
  if (firstSentence.length < 30 && description.length > firstSentence.length) {
    return formatDescription(description, 100);
  }
  
  return formatDescription(firstSentence, 80);
}

// ============================================================================
// EQUIPMENT PARSING
// ============================================================================

/**
 * Parse equipment choice into readable format
 * @param {any} equipment - Equipment choice data
 * @returns {string} Formatted equipment description
 */
export function parseEquipmentChoice(equipment) {
  if (!equipment) return 'No equipment selected';
  
  // Handle different equipment data structures
  if (typeof equipment === 'string') {
    // Handle simple choice letters like "A", "B"
    if (equipment.length === 1 && /[A-Z]/i.test(equipment)) {
      return `Option ${equipment.toUpperCase()}`;
    }
    return equipment;
  }
  
  if (Array.isArray(equipment)) {
    return equipment
      .map(item => parseEquipmentItem(item))
      .filter(Boolean)
      .join(', ');
  }
  
  if (typeof equipment === 'object') {
    // Handle [object Object] display issue
    if (equipment.toString() === '[object Object]') {
      // Try to extract meaningful data from object
      const keys = Object.keys(equipment);
      if (keys.length === 0) return 'Empty selection';
      
      // Look for common equipment properties
      if (equipment.name) {
        let result = equipment.name;
        if (equipment.quantity && equipment.quantity > 1) {
          result = `${equipment.name} (${equipment.quantity})`;
        }
        return result;
      }
      
      // Handle equipment sets/packages
      if (equipment.items) {
        return parseEquipmentChoice(equipment.items);
      }
      
      // Try to parse as key-value pairs
      const entries = Object.entries(equipment);
      const meaningfulEntries = entries.filter(([key, value]) =>
        value && typeof value !== 'function' && key !== 'toString'
      );
      
      if (meaningfulEntries.length > 0) {
        return meaningfulEntries
          .map(([key, value]) => {
            if (typeof value === 'object' && value.name) {
              return value.name;
            }
            if (Array.isArray(value)) {
              return value.map(item => parseEquipmentItem(item)).join(', ');
            }
            return `${key}: ${value}`;
          })
          .join(', ');
      }
      
      return 'Complex equipment selection';
    }
    
    // Handle normal equipment objects
    if (equipment.name) {
      let result = equipment.name;
      if (equipment.quantity && equipment.quantity > 1) {
        result = `${equipment.name} (${equipment.quantity})`;
      }
      return result;
    }
    
    // Handle equipment sets/packages
    if (equipment.items) {
      return parseEquipmentChoice(equipment.items);
    }
    
    // Handle object with multiple equipment entries
    const items = Object.values(equipment).filter(Boolean);
    if (items.length > 0) {
      return items.map(item => parseEquipmentItem(item)).filter(Boolean).join(', ');
    }
  }
  
  return String(equipment);
}

/**
 * Parse individual equipment item
 * @param {any} item - Equipment item
 * @returns {string} Formatted item description
 */
export function parseEquipmentItem(item) {
  if (!item) return '';
  
  if (typeof item === 'string') return item;
  
  if (Array.isArray(item)) {
    return item.map(subItem => parseEquipmentItem(subItem)).filter(Boolean).join(', ');
  }
  
  if (typeof item === 'object') {
    // Handle [object Object] display issue
    if (item.toString() === '[object Object]') {
      // Look for name property
      if (item.name) {
        let result = item.name;
        if (item.quantity && item.quantity > 1) {
          result += ` (${item.quantity})`;
        }
        return result;
      }
      
      // Look for common item properties
      const keys = Object.keys(item);
      if (keys.length > 0) {
        // Try to find meaningful data
        for (const key of ['name', 'title', 'item', 'equipment']) {
          if (item[key]) {
            return String(item[key]);
          }
        }
        
        // Fallback to first non-function value
        for (const [key, value] of Object.entries(item)) {
          if (value && typeof value !== 'function' && typeof value !== 'object') {
            return `${key}: ${value}`;
          }
        }
      }
      
      return 'Unknown item';
    }
    
    if (item.name) {
      let result = item.name;
      if (item.quantity && item.quantity > 1) {
        result += ` (${item.quantity})`;
      }
      return result;
    }
  }
  
  // Fallback - convert to string but avoid [object Object]
  const str = String(item);
  return str === '[object Object]' ? 'Unknown equipment' : str;
}

// ============================================================================
// PROFICIENCY FORMATTING
// ============================================================================

/**
 * Format skill names for display
 * @param {string} skill - Skill name (camelCase or kebab-case)
 * @returns {string} Formatted skill name
 */
export function formatSkillName(skill) {
  const skillMap = {
    'animalHandling': 'Animal Handling',
    'sleightOfHand': 'Sleight of Hand'
  };
  
  if (skillMap[skill]) return skillMap[skill];
  
  // Convert camelCase to Title Case
  return skill
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim();
}

/**
 * Format ability names for display
 * @param {string} ability - Ability name
 * @returns {string} Formatted ability name
 */
export function formatAbilityName(ability) {
  const abilityMap = {
    'strength': 'Strength',
    'dexterity': 'Dexterity', 
    'constitution': 'Constitution',
    'intelligence': 'Intelligence',
    'wisdom': 'Wisdom',
    'charisma': 'Charisma',
    'str': 'Strength',
    'dex': 'Dexterity',
    'con': 'Constitution', 
    'int': 'Intelligence',
    'wis': 'Wisdom',
    'cha': 'Charisma'
  };
  
  return abilityMap[ability.toLowerCase()] || ability;
}

// ============================================================================
// CHOICE ORGANIZATION
// ============================================================================

/**
 * Organize choices by category for better presentation
 * @param {Object} choices - Raw choices object
 * @returns {Object} Organized choices by category
 */
export function organizeChoicesByCategory(choices) {
  if (!choices) return {};
  
  const organized = {
    core: {},
    skills: {},
    feats: {},
    equipment: {},
    spells: {},
    other: {}
  };
  
  Object.entries(choices).forEach(([choiceId, choice]) => {
    if (choiceId.includes('skill')) {
      organized.skills[choiceId] = choice;
    } else if (choiceId.includes('feat')) {
      organized.feats[choiceId] = choice;
    } else if (choiceId.includes('equipment') || choiceId.includes('weapon') || choiceId.includes('armor')) {
      organized.equipment[choiceId] = choice;
    } else if (choiceId.includes('spell') || choiceId.includes('cantrip')) {
      organized.spells[choiceId] = choice;
    } else if (choiceId.includes('size') || choiceId.includes('ability')) {
      organized.core[choiceId] = choice;
    } else {
      organized.other[choiceId] = choice;
    }
  });
  
  return organized;
}

// ============================================================================
// VALIDATION & ERROR HANDLING
// ============================================================================

/**
 * Check if choice data is valid and complete
 * @param {Object} choices - Choices object
 * @returns {Object} Validation result with missing/invalid choices
 */
export function validateChoices(choices) {
  const result = {
    isValid: true,
    missing: [],
    invalid: [],
    warnings: []
  };
  
  if (!choices || Object.keys(choices).length === 0) {
    result.isValid = false;
    result.warnings.push('No choices have been made');
    return result;
  }
  
  Object.entries(choices).forEach(([choiceId, choice]) => {
    if (choice === null || choice === undefined) {
      result.missing.push(choiceId);
      result.isValid = false;
    } else if (Array.isArray(choice) && choice.length === 0) {
      result.missing.push(choiceId);
      result.isValid = false;
    } else if (typeof choice === 'object' && Object.keys(choice).length === 0) {
      result.missing.push(choiceId);
      result.isValid = false;
    }
  });
  
  return result;
}

// ============================================================================
// CHARACTER SUMMARY CALCULATION
// ============================================================================

/**
 * Calculate character summary data for the ReviewStep
 * @param {Object} wizardState - Complete Charactermancer state
 * @returns {Object} Summary data for review display
 */
export function calculateCharacterSummary(wizardState) {
  const {
    step2_abilityScores,
    step3_species,
    step4_background,
    step5_class,
    step6_equipment,
    step7_personalization
  } = wizardState;

  // Calculate final ability scores with racial bonuses
  const racialBonuses = step3_species?.species?.abilityBonuses || {};
  const baseScores = step2_abilityScores?.abilityScores || {};
  
  const finalAbilityScores = {};
  Object.keys(baseScores).forEach(ability => {
    const base = baseScores[ability]?.base || 10;
    const bonus = racialBonuses[ability] || 0;
    finalAbilityScores[ability] = {
      base: base,
      bonus: bonus
    };
  });

  // Calculate basic character info
  const characterName = step7_personalization?.identity?.name || 'Unnamed Hero';
  const raceName = step3_species?.species?.name || 'Human';
  const className = step5_class?.characterClass?.name || 'Fighter';
  const backgroundName = step4_background?.background?.name || '';
  const level = 1;

  return {
    characterName,
    raceName,
    className,
    backgroundName,
    level,
    finalAbilityScores,
    // Add more summary calculations as needed
    isComplete: Boolean(
      characterName &&
      raceName &&
      className &&
      step7_personalization?.identity?.alignment &&
      Object.keys(finalAbilityScores).length > 0
    )
  };
}
