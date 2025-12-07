/**
 * Choice Dialog Utilities
 * 
 * Helper functions for working with ChoiceDialog component and converting
 * choices to bonus objects compatible with the bonus engine.
 */

/**
 * Convert ChoiceDialog selections to bonus objects for the bonus engine
 * 
 * @param {Object} choices - Choices object from ChoiceDialog onConfirm callback
 * @param {string} source - Source name (e.g., "Half-Elf")
 * @param {string} sourceType - Type of source ('race', 'background', 'feat', 'class')
 * @returns {Array} Array of bonus objects ready for the bonus engine
 */
export function convertChoicesToBonuses(choices, source, sourceType) {
  const bonuses = [];
  
  Object.entries(choices).forEach(([choiceId, choiceData]) => {
    const { type, selections } = choiceData;
    
    switch (type) {
      case 'ability':
        selections.forEach(ability => {
          bonuses.push({
            id: `${source.toLowerCase().replace(/\s+/g, '-')}-${ability.toLowerCase()}`,
            source,
            sourceType,
            type: 'ability',
            target: ability.toUpperCase(),
            value: 1
          });
        });
        break;
        
      case 'skill':
        selections.forEach(skill => {
          bonuses.push({
            id: `${source.toLowerCase().replace(/\s+/g, '-')}-skill-${skill.toLowerCase().replace(/\s+/g, '-')}`,
            source,
            sourceType,
            type: 'proficiency',
            category: 'skill',
            target: skill,
            value: 'proficient'
          });
        });
        break;
        
      case 'language':
        selections.forEach(language => {
          bonuses.push({
            id: `${source.toLowerCase().replace(/\s+/g, '-')}-language-${language.toLowerCase().replace(/\s+/g, '-')}`,
            source,
            sourceType,
            type: 'language',
            target: language,
            value: true
          });
        });
        break;
        
      case 'tool':
        selections.forEach(tool => {
          bonuses.push({
            id: `${source.toLowerCase().replace(/\s+/g, '-')}-tool-${tool.toLowerCase().replace(/\s+/g, '-')}`,
            source,
            sourceType,
            type: 'proficiency',
            category: 'tool',
            target: tool,
            value: 'proficient'
          });
        });
        break;
        
      default:
        console.warn(`Unknown choice type: ${type}`);
    }
  });
  
  return bonuses;
}

/**
 * Validate if choices are complete
 * 
 * @param {Array} choiceDefinitions - Array of choice objects from race/feat/background
 * @param {Object} selections - Current selections object
 * @returns {boolean} True if all required choices are complete
 */
export function validateChoices(choiceDefinitions, selections) {
  return choiceDefinitions.every(choice => {
    if (!choice.required) return true;
    const selected = selections[choice.id] || [];
    return selected.length === choice.count;
  });
}

/**
 * Create choice definitions for common scenarios
 */

export const ChoiceTemplates = {
  /**
   * Create ability score choice definition
   * @param {string} id - Unique identifier
   * @param {Array<string>} abilities - Available abilities (e.g., ['STR', 'DEX', 'CON'])
   * @param {number} count - Number of abilities to choose
   * @param {string} label - Display label
   */
  abilityChoice: (id, abilities, count, label = 'Ability Score Increase') => ({
    id,
    type: 'ability',
    label,
    options: abilities,
    count,
    required: true
  }),

  /**
   * Create skill proficiency choice definition
   * @param {string} id - Unique identifier
   * @param {Array<string>} skills - Available skills
   * @param {number} count - Number of skills to choose
   * @param {string} label - Display label
   */
  skillChoice: (id, skills, count, label = 'Skill Proficiencies') => ({
    id,
    type: 'skill',
    label,
    options: skills,
    count,
    required: true
  }),

  /**
   * Create language choice definition
   * @param {string} id - Unique identifier
   * @param {Array<string>} languages - Available languages
   * @param {number} count - Number of languages to choose
   * @param {string} label - Display label
   */
  languageChoice: (id, languages, count, label = 'Languages') => ({
    id,
    type: 'language',
    label,
    options: languages,
    count,
    required: true
  }),

  /**
   * Create tool proficiency choice definition
   * @param {string} id - Unique identifier
   * @param {Array<string>} tools - Available tools
   * @param {number} count - Number of tools to choose
   * @param {string} label - Display label
   */
  toolChoice: (id, tools, count, label = 'Tool Proficiencies') => ({
    id,
    type: 'tool',
    label,
    options: tools,
    count,
    required: true
  })
};

/**
 * Common ability lists for convenience
 */
export const CommonOptions = {
  allAbilities: ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'],
  physicalAbilities: ['STR', 'DEX', 'CON'],
  mentalAbilities: ['INT', 'WIS', 'CHA'],
  
  allSkills: [
    'Athletics',
    'Acrobatics', 'Sleight of Hand', 'Stealth',
    'Arcana', 'History', 'Investigation', 'Nature', 'Religion',
    'Animal Handling', 'Insight', 'Medicine', 'Perception', 'Survival',
    'Deception', 'Intimidation', 'Performance', 'Persuasion'
  ],
  
  strengthSkills: ['Athletics'],
  dexteritySkills: ['Acrobatics', 'Sleight of Hand', 'Stealth'],
  intelligenceSkills: ['Arcana', 'History', 'Investigation', 'Nature', 'Religion'],
  wisdomSkills: ['Animal Handling', 'Insight', 'Medicine', 'Perception', 'Survival'],
  charismaSkills: ['Deception', 'Intimidation', 'Performance', 'Persuasion'],
  
  commonLanguages: ['Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc'],
  exoticLanguages: ['Abyssal', 'Celestial', 'Draconic', 'Deep Speech', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon'],
  
  artisanTools: [
    "Alchemist's Supplies",
    "Brewer's Supplies",
    "Calligrapher's Supplies",
    "Carpenter's Tools",
    "Cartographer's Tools",
    "Cobbler's Tools",
    "Cook's Utensils",
    "Glassblower's Tools",
    "Jeweler's Tools",
    "Leatherworker's Tools",
    "Mason's Tools",
    "Painter's Supplies",
    "Potter's Tools",
    "Smith's Tools",
    "Tinker's Tools",
    "Weaver's Tools",
    "Woodcarver's Tools"
  ],
  
  gamingSets: [
    'Dice Set',
    'Dragonchess Set',
    'Playing Card Set',
    'Three-Dragon Ante Set'
  ],
  
  musicalInstruments: [
    'Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Lute', 'Lyre', 'Horn', 'Pan Flute', 'Shawm', 'Viol'
  ]
};

/**
 * Example: Half-Elf race choices
 */
export function getHalfElfChoices() {
  return [
    ChoiceTemplates.abilityChoice(
      'half-elf-ability',
      CommonOptions.allAbilities.filter(a => a !== 'CHA'), // CHA already gets +2
      2,
      'Ability Score Increase (+1 to two abilities)'
    ),
    ChoiceTemplates.skillChoice(
      'half-elf-skill',
      CommonOptions.allSkills,
      2,
      'Skill Versatility'
    )
  ];
}

/**
 * Example: Skilled feat choices
 */
export function getSkilledFeatChoices() {
  const skillsAndTools = [
    ...CommonOptions.allSkills,
    ...CommonOptions.artisanTools
  ];
  
  return [
    {
      id: 'skilled-proficiency',
      type: 'skill', // Can mix skills and tools
      label: 'Choose Skills or Tools',
      options: skillsAndTools,
      count: 3,
      required: true
    }
  ];
}

export default {
  convertChoicesToBonuses,
  validateChoices,
  ChoiceTemplates,
  CommonOptions,
  getHalfElfChoices,
  getSkilledFeatChoices
};