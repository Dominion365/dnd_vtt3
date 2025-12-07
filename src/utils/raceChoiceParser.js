/**
 * Race Choice Parser
 * 
 * Parses 5etools race data to extract choices that need to be made
 * (ability score increases, languages, skills, etc.)
 */

import { CommonOptions, ChoiceTemplates } from './choiceDialogUtils';

/**
 * Parse ability score choices from race data
 * @param {Array} abilityArray - Race ability score data
 * @returns {Object|null} - Choice definition or null if no choices
 */
function parseAbilityChoices(abilityArray) {
  if (!abilityArray) return null;
  
  // Convert single object to array for consistent processing
  if (!Array.isArray(abilityArray)) {
    abilityArray = [abilityArray];
  }
  
  const choices = [];
  
  abilityArray.forEach((abilitySet, index) => {
    if (abilitySet.choose) {
      let options = [];
      let count = 1;
      let amount = 1;
      
      if (Array.isArray(abilitySet.choose)) {
        // Handle simple array format: ["int", "wis", "cha"]
        options = abilitySet.choose.map(ability => ability.toUpperCase());
      } else if (abilitySet.choose.from) {
        // Handle object format: { from: ["str", "dex", "con"], count: 1, amount: 1 }
        const { from, count: c = 1, amount: a = 1 } = abilitySet.choose;
        options = from.map(ability => ability.toUpperCase());
        count = c;
        amount = a;
      } else {
        // Handle other formats if needed
        return; // Skip if format is not recognized
      }
      
      choices.push({
        id: `ability-${index}`,
        type: 'ability',
        label: `Ability Score Increase (+${amount} to ${count} ${count === 1 ? 'ability' : 'abilities'})`,
        options,
        count,
        amount, // Store amount for later use
        required: true
      });
    }
  });
  
  return choices.length > 0 ? choices : null;
}

/**
 * Parse language choices from race data
 * @param {Array} languageProficiencies - Race language proficiency data
 * @returns {Object|null} - Choice definition or null if no choices
 */
function parseLanguageChoices(languageProficiencies) {
  if (!languageProficiencies || !Array.isArray(languageProficiencies)) return null;
  
  const choices = [];
  
  languageProficiencies.forEach((langSet, index) => {
    if (langSet.choose) {
      const { from, count = 1 } = langSet.choose;
      
      // Build list of available languages
      let options = [];
      if (from) {
        if (Array.isArray(from)) {
          options = from.map(lang => {
            if (typeof lang === 'string') {
              return capitalizeFirst(lang);
            } else if (lang.name) {
              return lang.name;
            }
            return lang;
          });
        } else if (from.languageCategory) {
          // Use standard or exotic languages based on category
          if (from.languageCategory === 'standard') {
            options = CommonOptions.commonLanguages;
          } else if (from.languageCategory === 'exotic') {
            options = CommonOptions.exoticLanguages;
          } else {
            options = [...CommonOptions.commonLanguages, ...CommonOptions.exoticLanguages];
          }
        }
      }
      
      if (options.length > 0) {
        choices.push({
          id: `language-${index}`,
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
 * Parse skill choices from race data
 * @param {Array} skillProficiencies - Race skill proficiency data
 * @returns {Object|null} - Choice definition or null if no choices
 */
function parseSkillChoices(skillProficiencies) {
  if (!skillProficiencies || !Array.isArray(skillProficiencies)) return null;
  
  const choices = [];
  
  skillProficiencies.forEach((skillSet, index) => {
    if (skillSet.choose) {
      const { from, count = 1 } = skillSet.choose;
      
      // Convert skill names to proper format
      const options = from.map(skill => {
        if (typeof skill === 'string') {
          return capitalizeFirst(skill);
        } else if (skill.name) {
          return skill.name;
        }
        return skill;
      });
      
      if (options.length > 0) {
        choices.push({
          id: `skill-${index}`,
          type: 'skill',
          label: `Choose ${count} Skill ${count === 1 ? 'Proficiency' : 'Proficiencies'}`,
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
 * Parse tool proficiency choices from race data (e.g., Dwarf)
 * @param {Array} toolProficiencies - Race tool proficiency data
 * @returns {Object|null} - Choice definition or null if no choices
 */
function parseToolChoices(toolProficiencies) {
  if (!toolProficiencies || !Array.isArray(toolProficiencies)) return null;
  
  const choices = [];
  
  toolProficiencies.forEach((toolSet, index) => {
    if (toolSet.choose) {
      const { from, count = 1 } = toolSet.choose;
      
      // Convert tool names to proper format
      const options = from.map(tool => {
        if (typeof tool === 'string') {
          return capitalizeFirst(tool);
        } else if (tool.name) {
          return tool.name;
        }
        return tool;
      });
      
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
  });
  
  return choices.length > 0 ? choices : null;
}

/**
 * Parse resistance choices from race data (e.g., Dragonborn)
 * @param {Array} resistances - Race resistance data
 * @returns {Object|null} - Choice definition or null if no choices
 */
function parseResistanceChoices(resistances) {
  if (!resistances || !Array.isArray(resistances)) return null;
  
  const choices = [];
  
  resistances.forEach((resistSet, index) => {
    if (resistSet.choose) {
      const { from, count = 1 } = resistSet.choose;
      
      const options = from.map(res => capitalizeFirst(res));
      
      if (options.length > 0) {
        choices.push({
          id: `resistance-${index}`,
          type: 'resistance',
          label: `Choose ${count} Damage ${count === 1 ? 'Resistance' : 'Resistances'}`,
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
 * Parse size choices from sizeEntry (for races with size selection)
 * @param {Object} sizeEntry - Race sizeEntry data
 * @returns {Object|null} - Choice definition or null if no choices
 */
function parseSizeChoices(sizeEntry) {
  if (!sizeEntry || !sizeEntry.entries || !Array.isArray(sizeEntry.entries)) return null;
  
  // Look for entries that mention size choices
  const sizeText = sizeEntry.entries.join(' ').toLowerCase();
  if (sizeText.includes('chosen when you select') &&
      (sizeText.includes('medium') && sizeText.includes('small'))) {
    return {
      id: 'size-choice',
      type: 'size',
      label: 'Choose your size',
      options: ['Medium', 'Small'],
      count: 1,
      required: true
    };
  }
  
  return null;
}

/**
 * Parse spell choices from lineage spell data (for High Elf cantrip selection)
 * @param {Array} additionalSpells - Race additionalSpells data
 * @returns {Array} - Array of spell choice definitions
 */
function parseSpellChoices(additionalSpells) {
  if (!additionalSpells || !Array.isArray(additionalSpells)) return [];
  
  const choices = [];
  
  additionalSpells.forEach((lineage, index) => {
    if (lineage.known && lineage.known["1"]) {
      const level1Spells = lineage.known["1"];
      
      // Check for spell choices in different formats
      Object.keys(level1Spells).forEach(key => {
        const spellData = level1Spells[key];
        if (Array.isArray(spellData)) {
          spellData.forEach((spellChoice, spellIndex) => {
            if (spellChoice.choose && typeof spellChoice.choose === 'string') {
              // Parse choice like "level=0|class=Wizard"
              const choiceText = spellChoice.choose;
              let options = [];
              let label = 'Choose a spell';
              
              if (choiceText.includes('level=0') && choiceText.includes('class=Wizard')) {
                options = ['Light', 'Mage Hand', 'Prestidigitation', 'Ray of Frost', 'Shocking Grasp', 'Fire Bolt'];
                label = `${lineage.name ? lineage.name : 'Race'} Cantrip`;
              }
              
              if (options.length > 0) {
                choices.push({
                  id: `spell-choice-${index}-${spellIndex}`,
                  type: 'spell',
                  label,
                  options,
                  count: 1,
                  required: true,
                  lineage: lineage.name
                });
              }
            } else if (typeof spellChoice === 'string') {
              // Handle direct spell references like "dancing lights|xphb#c"
              // For lineage spells, we don't need to create choices since they're predetermined
              // This is handled by the LineageInfoDisplay component
            }
          });
        }
      });
    }
    
    // Also check for innate spells that might need to be displayed
    if (lineage.innate) {
      // Process innate spells at different levels
      Object.keys(lineage.innate).forEach(level => {
        const levelSpells = lineage.innate[level];
        if (levelSpells.daily) {
          Object.keys(levelSpells.daily).forEach(freq => {
            const dailySpells = levelSpells.daily[freq];
            if (Array.isArray(dailySpells)) {
              dailySpells.forEach((spell, spellIndex) => {
                if (typeof spell === 'string') {
                  // This is handled by LineageInfoDisplay, not as a choice
                }
              });
            }
          });
        }
      });
    }
  });
  
  return choices;
}

/**
 * Parse feat choices from feats array (for Human feat selection)
 * @param {Array} feats - Race feats data
 * @returns {Object|null} - Choice definition or null if no choices
 */
function parseFeatChoices(feats) {
  if (!feats || !Array.isArray(feats)) return null;
  
  const choices = [];
  
  feats.forEach((feat, index) => {
    if (feat.anyFromCategory) {
      const { category, count = 1 } = feat.anyFromCategory;
      
      // For now, handle general feat category "O" with placeholder options
      // The actual feat list will be loaded dynamically in the UI
      if (category.includes('O')) {
        choices.push({
          id: `feat-${index}`,
          type: 'feat',
          label: `Choose ${count} Feat`,
          options: ['Any Feat'], // Placeholder - will be replaced with actual feats in UI
          count,
          required: true
        });
      }
    }
  });
  
  return choices.length > 0 ? choices : null;
}

/**
 * Parse draconic ancestry choices from entries (for Dragonborn)
 * @param {Array} entries - Race entries data
 * @returns {Object|null} - Choice definition or null if no choices
 */
function parseDraconicAncestryChoices(entries) {
  if (!entries || !Array.isArray(entries)) return null;
  
  // Look for Draconic Ancestry entry with table
  const ancestryEntry = entries.find(entry =>
    entry.name === "Draconic Ancestry" &&
    entry.type === "entries" &&
    Array.isArray(entry.entries)
  );
  
  if (!ancestryEntry) return null;
  
  // Look for table in the entries
  const tableEntry = ancestryEntry.entries.find(entry =>
    entry.type === "table" &&
    entry.caption === "Draconic Ancestors" &&
    Array.isArray(entry.rows)
  );
  
  if (!tableEntry) return null;
  
  // Extract dragon types from table rows
  const options = tableEntry.rows.map(row => row[0]); // First column is dragon name
  
  if (options.length > 0) {
    return {
      id: 'draconic-ancestry',
      type: 'draconic-ancestry',
      label: 'Choose Draconic Ancestry',
      options,
      count: 1,
      required: true
    };
  }
  
  return null;
}

/**
 * Parse lineage choices from additionalSpells section (for XPHB races with subraces)
 * @param {Array} additionalSpells - Race additionalSpells data
 * @returns {Object|null} - Choice definition or null if no choices
 */
function parseLineageChoices(additionalSpells) {
  if (!additionalSpells || !Array.isArray(additionalSpells)) return null;
  
  const choices = [];
  
  // Find lineages with ability choices
  additionalSpells.forEach((lineage, index) => {
    if (lineage.ability && lineage.ability.choose) {
      let options = [];
      let count = 1;
      let amount = 1;
      
      if (Array.isArray(lineage.ability.choose)) {
        // Array format: ["int", "wis", "cha"]
        options = lineage.ability.choose.map(ability => ability.toUpperCase());
      } else if (lineage.ability.choose.from && Array.isArray(lineage.ability.choose.from)) {
        // Object format: { from: ["str", "dex", "con"], count: 1, amount: 1 }
        const { from, count: c = 1, amount: a = 1 } = lineage.ability.choose;
        options = from.map(ability => ability.toUpperCase());
        count = c;
        amount = a;
      } else {
        // Handle other formats if needed
        return; // Skip if format is not recognized
      }
      
      if (options.length > 0) {
        choices.push({
          id: `lineage-ability-${index}`,
          type: 'ability',
          label: `Choose ${lineage.name ? lineage.name : 'Lineage'} Ability (+${amount} to ${count} ${count === 1 ? 'ability' : 'abilities'})`,
          options,
          count,
          amount,
          required: true,
          lineage: lineage.name // Store which lineage this choice is for
        });
      }
    }
  });
  
  return choices.length > 0 ? choices : null;
}

/**
 * Main function to extract all choices from race data
 * @param {Object} race - Race data object
 * @returns {Array} - Array of choice definitions
 */
/**
 * Check if a race has lineage selection (like Elf with subraces)
 * @param {Object} race - Race data object
 * @returns {boolean} - True if race has lineage selection
 */
export function raceHasLineageSelection(race) {
  if (!race || !race.additionalSpells) return false;
  
  // Check if race has multiple lineages with different ability/spell choices
  const lineages = race.additionalSpells.filter(spell =>
    spell.name && (spell.ability || spell.known)
  );
  
  return lineages.length > 1;
}

/**
 * Extract lineage selection choices (for Elf subraces)
 * @param {Object} race - Race data object
 * @returns {Array} - Array of lineage choice definitions
 */
export function extractLineageSelection(race) {
  if (!race || !race.additionalSpells) return [];
  
  const lineages = race.additionalSpells.filter(spell =>
    spell.name && (spell.ability || spell.known)
  );
  
  if (lineages.length <= 1) return [];
  
  return [{
    id: 'lineage-selection',
    type: 'lineage',
    label: 'Choose your lineage',
    options: lineages.map(lineage => lineage.name),
    count: 1,
    required: true
  }];
}

/**
 * Extract choices for a specific lineage (after lineage is selected)
 * @param {Object} race - Race data object
 * @param {string} selectedLineage - Name of selected lineage
 * @returns {Array} - Array of choice definitions for that lineage
 */
export function extractLineageSpecificChoices(race, selectedLineage) {
  if (!race || !selectedLineage) return [];
  
  const allChoices = [];
  
  // First, include base race choices (skill proficiencies, languages, etc.)
  const baseSkillChoices = parseSkillChoices(race.skillProficiencies);
  if (baseSkillChoices) {
    allChoices.push(...baseSkillChoices);
  }
  
  const baseLanguageChoices = parseLanguageChoices(race.languageProficiencies);
  if (baseLanguageChoices) {
    allChoices.push(...baseLanguageChoices);
  }
  
  const baseToolChoices = parseToolChoices(race.toolProficiencies);
  if (baseToolChoices) {
    allChoices.push(...baseToolChoices);
  }
  
  const baseResistanceChoices = parseResistanceChoices(race.resist);
  if (baseResistanceChoices) {
    allChoices.push(...baseResistanceChoices);
  }
  
  const baseSizeChoices = parseSizeChoices(race.sizeEntry);
  if (baseSizeChoices) {
    allChoices.push(baseSizeChoices);
  }
  
  // Then, add lineage-specific choices
  const lineageData = race.additionalSpells?.find(spell =>
    spell.name === selectedLineage
  );
  
  if (!lineageData) return allChoices;
  
  // Parse ability score choices for this lineage
     if (lineageData.ability) {
       // Check if the ability data has the simplified array format
       if (lineageData.ability.choose && Array.isArray(lineageData.ability.choose)) {
         // Handle the simplified format directly
         const { choose, count = 1, amount = 1 } = lineageData.ability;
         const options = choose.map(ability => ability.toUpperCase());
         
         if (options.length > 0) {
           allChoices.push({
             id: `lineage-ability-choice`,
             type: 'ability',
             label: `Choose ${selectedLineage} Ability (+${amount} to ${count} ${count === 1 ? 'ability' : 'abilities'})`,
             options,
             count,
             amount,
             required: true
           });
         }
       } else {
         // Use the existing parseAbilityChoices function for the complex format
         const abilityChoices = parseAbilityChoices([lineageData.ability]);
         if (abilityChoices) {
           allChoices.push(...abilityChoices);
         }
       }
     }
  
  // Parse spell choices for this lineage
  if (lineageData.known && lineageData.known["1"]) {
    const spellChoices = parseSpellChoices([lineageData]);
    if (spellChoices.length > 0) {
      allChoices.push(...spellChoices);
    }
  }
  
  return allChoices;
}

export function extractRaceChoices(race) {
  if (!race) return [];

  const allChoices = [];

  // Parse ability score choices from main ability property
  // Handle both array format and single object format
  let abilityArray = race.ability;
  if (abilityArray && !Array.isArray(abilityArray)) {
    abilityArray = [abilityArray]; // Convert single object to array for consistent processing
 }
  
  const abilityChoices = parseAbilityChoices(abilityArray);
  if (abilityChoices) {
    allChoices.push(...abilityChoices);
  }
  
  // Parse ability score choices from additionalSpells (for races like Tiefling, Elf subraces)
  if (race.additionalSpells && Array.isArray(race.additionalSpells)) {
    race.additionalSpells.forEach(spellData => {
      if (spellData.ability) {
        let spellAbilityArray = spellData.ability;
        if (!Array.isArray(spellAbilityArray)) {
          spellAbilityArray = [spellData.ability];
        }
        const spellAbilityChoices = parseAbilityChoices(spellAbilityArray);
        if (spellAbilityChoices) {
          allChoices.push(...spellAbilityChoices);
        }
      }
    });
  }
  
  
  // Parse language choices
  const languageChoices = parseLanguageChoices(race.languageProficiencies);
  if (languageChoices) {
    allChoices.push(...languageChoices);
  }
  
  // Parse skill choices
  const skillChoices = parseSkillChoices(race.skillProficiencies);
  if (skillChoices) {
    allChoices.push(...skillChoices);
  }
  
  // Parse "any" skill choices (for Human)
  if (race.skillProficiencies && Array.isArray(race.skillProficiencies)) {
    race.skillProficiencies.forEach((skillSet, index) => {
      if (skillSet.any) {
        allChoices.push({
          id: `any-skill-${index}`,
          type: 'skill',
          label: `Choose ${skillSet.any} Skill Proficiency`,
          options: ['Athletics', 'Acrobatics', 'Sleight of Hand', 'Stealth', 'Arcana', 'History', 'Investigation', 'Nature', 'Religion', 'Animal Handling', 'Insight', 'Medicine', 'Perception', 'Survival', 'Deception', 'Intimidation', 'Performance', 'Persuasion'],
          count: skillSet.any,
          required: true
        });
      }
    });
  }
  
  // Parse tool choices
  const toolChoices = parseToolChoices(race.toolProficiencies);
  if (toolChoices) {
    allChoices.push(...toolChoices);
  }
  
  // Parse resistance choices
  const resistanceChoices = parseResistanceChoices(race.resist);
  if (resistanceChoices) {
    allChoices.push(...resistanceChoices);
  }
  
  // Parse size choices from sizeEntry
  const sizeChoices = parseSizeChoices(race.sizeEntry);
  if (sizeChoices) {
    allChoices.push(sizeChoices);
  }
  
  // Parse lineage choices from additionalSpells (for XPHB races with subraces)
  const lineageChoices = parseLineageChoices(race.additionalSpells);
  if (lineageChoices) {
    allChoices.push(...lineageChoices);
  }
  
  // Parse spell choices from additionalSpells (for High Elf cantrip selection, etc.)
  const spellChoices = parseSpellChoices(race.additionalSpells);
  if (spellChoices.length > 0) {
    allChoices.push(...spellChoices);
  }
  
  // Parse draconic ancestry choices from entries (for Dragonborn)
  const draconicChoices = parseDraconicAncestryChoices(race.entries);
  if (draconicChoices) {
    allChoices.push(draconicChoices);
  }
  
  // Parse feat choices (for Human)
  const featChoices = parseFeatChoices(race.feats);
  if (featChoices) {
    allChoices.push(...featChoices);
  }
  
  return allChoices;
}

/**
 * Check if a race has any choices that need to be made
 * @param {Object} race - Race data object
 * @returns {boolean} - True if race has choices
 */
export function raceHasChoices(race) {
  const choices = extractRaceChoices(race);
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
  extractRaceChoices,
  raceHasChoices,
  parseAbilityChoices,
  parseLanguageChoices,
  parseSkillChoices,
  parseToolChoices,
  parseResistanceChoices,
  parseSizeChoices,
  parseSpellChoices,
  parseLineageChoices,
  parseFeatChoices,
  parseDraconicAncestryChoices
};