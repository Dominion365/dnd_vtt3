/**
 * Class Choice Parser
 * 
 * Parses 5etools class data to extract choices that need to be made
 * (skills, equipment, etc.)
 */

import { CommonOptions } from './choiceDialogUtils.js';
import { formatEquipmentArray } from './5etoolsTransformers.js';

/**
 * Parse skill choices from class data
 * @param {Array} skillProficiencies - Class skill proficiency data
 * @returns {Array|null} - Array of choice definitions or null if no choices
 */
function parseSkillChoices(skillProficiencies) {
  if (!skillProficiencies) return null;
  
  const choices = [];
  
 if (Array.isArray(skillProficiencies)) {
    const chooseOption = skillProficiencies.find(s => s.choose);
    if (chooseOption) {
      const { from, count = 1 } = chooseOption.choose || {};
      if (from && from.length > 0) {
        const options = from.map(skill => {
          if (typeof skill === 'string') {
            return capitalizeFirst(skill);
          } else if (skill.name) {
            return skill.name;
          }
          return skill;
        });
        
        choices.push({
          id: `skill-choices`,
          type: 'skill',
          label: `Choose ${count} Skill${count === 1 ? '' : 's'}`,
          options,
          count,
          required: true
        });
      }
    }
  } else if (skillProficiencies.choose) {
    const { from, count = 1 } = skillProficiencies.choose;
    if (from && Array.isArray(from)) {
      const options = from.map(skill => {
        if (typeof skill === 'string') {
          return capitalizeFirst(skill);
        } else if (skill.name) {
          return skill.name;
        }
        return skill;
      });
      
      choices.push({
        id: `skill-choices`,
        type: 'skill',
        label: `Choose ${count} Skill${count === 1 ? '' : 's'}`,
        options,
        count,
        required: true
      });
    }
  }
  
  return choices.length > 0 ? choices : null;
}

/**
 * Parse equipment choices from class starting equipment
 * @param {Array} startingEquipment - Class starting equipment data
 * @returns {Array|null} - Array of choice definitions or null if no choices
 */
function parseEquipmentChoices(startingEquipment) {
  if (!startingEquipment || !Array.isArray(startingEquipment)) return null;
  
  const choices = [];
  
  startingEquipment.forEach((equipSet, index) => {
    // Check for choice objects (a, b, c, d, etc.) - expanded to include more possible keys
    const choiceKeys = Object.keys(equipSet).filter(k => k !== '_' && /^[a-zA-Z]$/.test(k) && k.length === 1);
    
    if (choiceKeys.length > 0) {
      const options = [];
      
      choiceKeys.forEach(key => {
        const items = equipSet[key];
        if (Array.isArray(items)) {
          // Format the item description
          const description = formatEquipmentArray(items).display.join(', ');
          
          options.push({
            id: key,
            label: description,
            items: items
          });
        } else if (typeof items === 'object' && items !== null) {
          // Handle single item objects
          const description = formatEquipmentArray([items]).display.join(', ');
          
          options.push({
            id: key,
            label: description,
            items: [items]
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
              } else if (item.equipmentType) {
                // Handle equipment type objects that should create sub-choices
                // Format using the new equipment type handling
                return formatEquipmentArray([item]).display.join(', ');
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
 * Parse specific equipment type choices that need to generate sub-choices
 * @param {Object} equipmentItem - Equipment item with equipmentType
 * @returns {Array|null} - Array of choice definitions or null if no choices
 */
function parseEquipmentTypeChoice(equipmentItem) {
  if (!equipmentItem || typeof equipmentItem !== 'object') {
    return null;
  }

  // Handle both singular and plural equipment types
  const equipmentType = equipmentItem.equipmentType;
  const equipmentTypes = equipmentItem.equipmentTypes;

  if (!equipmentType && !equipmentTypes) {
    return null;
  }

  const choices = [];

  // If plural equipment types (e.g. Monk XPHB), create a choice between the types
  if (equipmentTypes && Array.isArray(equipmentTypes)) {
    const options = equipmentTypes.map(type => {
      if (type === 'instrumentMusical') return 'Musical Instrument';
      if (type === 'toolArtisan') return 'Artisan Tool';
      // Map other types if necessary, or use a default formatter
      return type.replace(/([A-Z])/g, ' $1').trim();
    });

    // For now, if it's a choice between generic types like "Musical Instrument" or "Artisan Tool",
    // we should probably present that high-level choice first, or expand all options.
    // However, the current UI expects specific item options.

    // Let's recursively call this function for each type and combine options?
    // Or simpler: just mapping the types to their respective lists.

    // Strategy: Combine all lists.
    let allOptions = [];

    equipmentTypes.forEach(type => {
      const subOptions = getOptionsForEquipmentType(type);
      if (subOptions) {
        allOptions = allOptions.concat(subOptions);
      }
    });

    if (allOptions.length > 0) {
      choices.push({
        id: `equipment-types-combined`,
        type: 'equipment-subchoice',
        label: 'Choose an item',
        options: allOptions.sort(),
        count: 1,
        required: true
      });
    }

    return choices.length > 0 ? choices : null;
  }

  // Handle singular equipment type
  const options = getOptionsForEquipmentType(equipmentType);

  if (options) {
    choices.push({
      id: equipmentType,
      type: 'equipment-subchoice',
      label: `Choose ${equipmentType.replace(/([A-Z])/g, ' $1').toLowerCase().trim()}`,
      options: options,
      count: 1,
      required: true
    });
  }

  return choices.length > 0 ? choices : null;
}

/**
 * Helper to get options list for a specific equipment type code
 */
function getOptionsForEquipmentType(equipmentType) {
 switch (equipmentType) {
   case 'weaponMartialMelee':
     return ['Greataxe', 'Battleaxe', 'Flail', 'Glaive', 'Greataxe', 'Halberd', 'Lance', 'Longsword', 'Maul', 'Morningstar', 'Pike', 'Rapier', 'Scimitar', 'Shortsword', 'Trident', 'War pick', 'Warhammer', 'Whip'];
   case 'weaponMartial':
     return ['Battleaxe', 'Blowgun', 'Flail', 'Glaive', 'Greataxe', 'Halberd', 'Hand crossbow', 'Heavy crossbow', 'Lance', 'Light crossbow', 'Longbow', 'Longsword', 'Maul', 'Morningstar', 'Musket', 'Pike', 'Rapier', 'Scimitar', 'Shortsword', 'Spear', 'Trident', 'War pick', 'Warhammer', 'Whip'];
   case 'weaponSimpleMelee':
     return ['Club', 'Dagger', 'Greatclub', 'Handaxe', 'Javelin', 'Light hammer', 'Mace', 'Quarterstaff', 'Sickle', 'Spear'];
   case 'weaponSimple':
     return ['Club', 'Dagger', 'Greatclub', 'Handaxe', 'Javelin', 'Light hammer', 'Mace', 'Quarterstaff', 'Sickle', 'Spear', 'Crossbow, light', 'Dart', 'Shortbow', 'Sling'];
   case 'armorLight':
     return ['Padded', 'Leather', 'Studded leather'];
   case 'armorMedium':
     return ['Hide', 'Chain shirt', 'Scale mail', 'Breastplate', 'Half plate'];
   case 'armorHeavy':
     return ['Ring mail', 'Chain mail', 'Splint', 'Plate'];
   case 'toolArtisan':
     return ['Alchemist\'s supplies', 'Brewer\'s supplies', 'Calligrapher\'s supplies', 'Carpenter\'s tools', 'Cartographer\'s tools', 'Cobbler\'s tools', 'Cook\'s utensils', 'Glassblower\'s tools', 'Jeweler\'s tools', 'Leatherworker\'s tools', 'Mason\'s tools', 'Painter\'s supplies', 'Potter\'s tools', 'Smith\'s tools', 'Tinker\'s tools', 'Weaver\'s tools', 'Woodcarver\'s tools'];
   case 'toolMusical':
   case 'instrumentMusical': // Handle alias
     return ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Lute', 'Lyre', 'Horn', 'Pan flute', 'Shawm', 'Viol'];
   default:
     return null;
 }
}

/**
 * Parse specific equipment type choices that need to generate sub-choices
 * @param {Object} equipmentItem - Equipment item with equipmentType
 * @returns {Array|null} - Array of choice definitions or null if no choices
 */
function _legacy_parseEquipmentTypeChoice(equipmentItem) {
  if (!equipmentItem || typeof equipmentItem !== 'object' || !equipmentItem.equipmentType) {
    return null;
  }
  
  const { equipmentType, _ } = equipmentItem;
  const choices = [];
  
  // Create sub-choices based on equipment type
 switch (equipmentType) {
   case 'weaponMartialMelee':
     choices.push({
       id: `weapon-martial-melee`,
       type: 'equipment-subchoice',
       label: 'Choose a martial melee weapon',
       options: ['Greataxe', 'Battleaxe', 'Flail', 'Glaive', 'Greataxe', 'Halberd', 'Lance', 'Longsword', 'Maul', 'Morningstar', 'Pike', 'Rapier', 'Scimitar', 'Shortsword', 'Trident', 'War pick', 'Warhammer', 'Whip'],
       count: 1,
       required: true
     });
     break;
   case 'weaponMartial':
     choices.push({
       id: `weapon-martial`,
       type: 'equipment-subchoice',
       label: 'Choose a martial weapon',
       options: ['Battleaxe', 'Blowgun', 'Flail', 'Glaive', 'Greataxe', 'Halberd', 'Hand crossbow', 'Heavy crossbow', 'Lance', 'Light crossbow', 'Longbow', 'Longsword', 'Maul', 'Morningstar', 'Musket', 'Pike', 'Rapier', 'Scimitar', 'Shortsword', 'Spear', 'Trident', 'War pick', 'Warhammer', 'Whip'],
       count: 1,
       required: true
     });
     break;
   case 'weaponSimpleMelee':
     choices.push({
       id: `weapon-simple-melee`,
       type: 'equipment-subchoice',
       label: 'Choose a simple melee weapon',
       options: ['Club', 'Dagger', 'Greatclub', 'Handaxe', 'Javelin', 'Light hammer', 'Mace', 'Quarterstaff', 'Sickle', 'Spear'],
       count: 1,
       required: true
     });
     break;
   case 'weaponSimple':
     choices.push({
       id: `weapon-simple`,
       type: 'equipment-subchoice',
       label: 'Choose a simple weapon',
       options: ['Club', 'Dagger', 'Greatclub', 'Handaxe', 'Javelin', 'Light hammer', 'Mace', 'Quarterstaff', 'Sickle', 'Spear', 'Crossbow, light', 'Dart', 'Shortbow', 'Sling'],
       count: 1,
       required: true
     });
     break;
   case 'armorLight':
     choices.push({
       id: `armor-light`,
       type: 'equipment-subchoice',
       label: 'Choose light armor',
       options: ['Padded', 'Leather', 'Studded leather'],
       count: 1,
       required: true
     });
     break;
   case 'armorMedium':
     choices.push({
       id: `armor-medium`,
       type: 'equipment-subchoice',
       label: 'Choose medium armor',
       options: ['Hide', 'Chain shirt', 'Scale mail', 'Breastplate', 'Half plate'],
       count: 1,
       required: true
     });
     break;
   case 'armorHeavy':
     choices.push({
       id: `armor-heavy`,
       type: 'equipment-subchoice',
       label: 'Choose heavy armor',
       options: ['Ring mail', 'Chain mail', 'Splint', 'Plate'],
       count: 1,
       required: true
     });
     break;
   case 'toolArtisan':
     choices.push({
       id: `tool-artisan`,
       type: 'equipment-subchoice',
       label: 'Choose artisan tools',
       options: ['Alchemist\'s supplies', 'Brewer\'s supplies', 'Calligrapher\'s supplies', 'Carpenter\'s tools', 'Cartographer\'s tools', 'Cobbler\'s tools', 'Cook\'s utensils', 'Glassblower\'s tools', 'Jeweler\'s tools', 'Leatherworker\'s tools', 'Mason\'s tools', 'Painter\'s supplies', 'Potter\'s tools', 'Smith\'s tools', 'Tinker\'s tools', 'Weaver\'s tools', 'Woodcarver\'s tools'],
       count: 1,
       required: true
     });
     break;
   default:
     // For other equipment types, return null or handle as needed
     return null;
 }
  
  return choices.length > 0 ? choices : null;
}

/**
 * Main function to extract all choices from class data
 * @param {Object} classData - Class data object
 * @returns {Array} - Array of choice definitions
 */
export function extractClassChoices(classData) {
  if (!classData) return [];
  
  const allChoices = [];
  
  // Parse skill choices
  const skillChoices = parseSkillChoices(classData.startingProficiencies?.skills);
  if (skillChoices) {
    allChoices.push(...skillChoices);
  }
  
  // Parse equipment choices
  const equipmentChoices = parseEquipmentChoices(classData.startingEquipment?.defaultData);
  if (equipmentChoices) {
    allChoices.push(...equipmentChoices);
  }
  
  return allChoices;
}

/**
 * Check if a class has any choices that need to be made
 * @param {Object} classData - Class data object
 * @returns {boolean} - True if class has choices
 */
export function classHasChoices(classData) {
  const choices = extractClassChoices(classData);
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
  extractClassChoices,
  classHasChoices,
  parseSkillChoices,
  parseEquipmentChoices,
  parseEquipmentTypeChoice
};