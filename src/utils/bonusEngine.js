/**
 * Bonus Application Engine
 * 
 * Handles extraction and application of bonuses from compendium data (races, backgrounds, feats)
 * to player character objects. This is the foundational infrastructure for the drag-and-drop
 * system and character creation workflow.
 * 
 * @module bonusEngine
 */

/**
 * Standardized bonus object structure
 * @typedef {Object} Bonus
 * @property {'ability'|'skill'|'proficiency'|'language'|'speed'|'trait'|'spell'|'equipment'|'tool'} type - Bonus category
 * @property {string} subtype - Specific type (e.g., 'strength', 'athletics', 'armor')
 * @property {number|string|boolean|Object} value - The bonus value
 * @property {string} source - Name of the source providing the bonus
 * @property {'race'|'background'|'feat'|'class'|'item'} sourceType - Category of the source
 * @property {string} [condition] - Optional condition for the bonus to apply
 * @property {boolean} stackable - Whether this bonus stacks with others of the same type
 * @property {boolean} [requiresChoice] - True if this bonus requires user selection
 * @property {Object} [choiceOptions] - Options available for choice-based bonuses
 */

/**
 * Applies a list of bonuses to a character object
 * Modifies the character object in place
 * 
 * @param {Object} character - The character object to modify
 * @param {Bonus[]} bonusList - Array of bonus objects to apply
 * @returns {Object} Result object with applied bonuses and any choices needed
 */
export function applyBonuses(character, bonusList) {
  const result = {
    applied: [],
    requiresChoice: [],
    errors: []
  };

  for (const bonus of bonusList) {
    try {
      if (bonus.requiresChoice) {
        // Flag for UI handling - don't apply automatically
        result.requiresChoice.push(bonus);
        continue;
      }

      // Apply based on bonus type
      switch (bonus.type) {
        case 'ability':
          applyAbilityBonus(character, bonus);
          break;
        case 'skill':
          applySkillBonus(character, bonus);
          break;
        case 'proficiency':
          applyProficiencyBonus(character, bonus);
          break;
        case 'language':
          applyLanguageBonus(character, bonus);
          break;
        case 'speed':
          applySpeedBonus(character, bonus);
          break;
        case 'trait':
          applyTraitBonus(character, bonus);
          break;
        case 'spell':
          applySpellBonus(character, bonus);
          break;
        case 'equipment':
          applyEquipmentBonus(character, bonus);
          break;
        case 'tool':
          applyToolBonus(character, bonus);
          break;
        case 'hitPoints':
          applyHitPointsBonus(character, bonus);
          break;
        default:
          result.errors.push(`Unknown bonus type: ${bonus.type}`);
          continue;
      }

      // Track the bonus source for transparency
      trackBonusSource(character, bonus);

      result.applied.push(bonus);
    } catch (error) {
      result.errors.push(`Error applying bonus: ${error.message}`);
    }
  }

  return result;
}

/**
 * Extracts bonuses from race data in 5etools format
 * 
 * @param {Object} raceData - Race data from 5etools format
 * @returns {Bonus[]} Array of bonus objects
 */
export function extractRaceBonuses(raceData) {
  const bonuses = [];
  const sourceName = raceData.name || 'Unknown Race';

  // Extract ability score bonuses
  if (raceData.ability) {
    bonuses.push(...extractAbilityBonuses(raceData.ability, sourceName, 'race'));
  }

  // Extract speed bonuses
  if (raceData.speed) {
    bonuses.push(...extractSpeedBonuses(raceData.speed, sourceName, 'race'));
  }

  // Extract proficiencies (skills, armor, weapons, tools)
  if (raceData.skillProficiencies) {
    bonuses.push(...extractSkillProficiencies(raceData.skillProficiencies, sourceName, 'race'));
  }

  if (raceData.armorProficiencies) {
    bonuses.push(...extractArmorProficiencies(raceData.armorProficiencies, sourceName, 'race'));
  }

  if (raceData.weaponProficiencies) {
    bonuses.push(...extractWeaponProficiencies(raceData.weaponProficiencies, sourceName, 'race'));
  }

  if (raceData.toolProficiencies) {
    bonuses.push(...extractToolProficiencies(raceData.toolProficiencies, sourceName, 'race'));
  }

  // Extract language proficiencies
  if (raceData.languageProficiencies) {
    bonuses.push(...extractLanguageProficiencies(raceData.languageProficiencies, sourceName, 'race'));
  }

  // Extract racial traits
  if (raceData.entries) {
    bonuses.push(...extractTraits(raceData.entries, sourceName, 'race'));
  }

  // Extract additional features
  if (raceData.additionalSpells) {
    bonuses.push(...extractAdditionalSpells(raceData.additionalSpells, sourceName, 'race'));
  }

  return bonuses;
}

/**
 * Extracts bonuses from background data in 5etools format
 * 
 * @param {Object} backgroundData - Background data from 5etools format
 * @returns {Bonus[]} Array of bonus objects
 */
export function extractBackgroundBonuses(backgroundData) {
  const bonuses = [];
  const sourceName = backgroundData.name || 'Unknown Background';

  // Extract skill proficiencies
  if (backgroundData.skillProficiencies) {
    bonuses.push(...extractSkillProficiencies(backgroundData.skillProficiencies, sourceName, 'background'));
  }

  // Extract tool proficiencies
  if (backgroundData.toolProficiencies) {
    bonuses.push(...extractToolProficiencies(backgroundData.toolProficiencies, sourceName, 'background'));
  }

  // Extract language proficiencies
  if (backgroundData.languageProficiencies) {
    bonuses.push(...extractLanguageProficiencies(backgroundData.languageProficiencies, sourceName, 'background'));
  }

  // Extract starting equipment
  if (backgroundData.startingEquipment) {
    bonuses.push(...extractEquipment(backgroundData.startingEquipment, sourceName, 'background'));
  }

  // Extract feature (background feature)
  if (backgroundData.entries) {
    bonuses.push(...extractTraits(backgroundData.entries, sourceName, 'background'));
  }

  return bonuses;
}

/**
 * Extracts bonuses from feat data in 5etools format
 * 
 * @param {Object} featData - Feat data from 5etools format
 * @returns {Bonus[]} Array of bonus objects
 */
export function extractFeatBonuses(featData) {
  const bonuses = [];
  const sourceName = featData.name || 'Unknown Feat';

  // Extract ability score improvements
  if (featData.ability) {
    bonuses.push(...extractAbilityBonuses(featData.ability, sourceName, 'feat'));
  }

  // Extract skill proficiencies
  if (featData.skillProficiencies) {
    bonuses.push(...extractSkillProficiencies(featData.skillProficiencies, sourceName, 'feat'));
  }

  // Extract armor proficiencies
  if (featData.armorProficiencies) {
    bonuses.push(...extractArmorProficiencies(featData.armorProficiencies, sourceName, 'feat'));
  }

  // Extract weapon proficiencies
  if (featData.weaponProficiencies) {
    bonuses.push(...extractWeaponProficiencies(featData.weaponProficiencies, sourceName, 'feat'));
  }

  // Extract tool proficiencies
  if (featData.toolProficiencies) {
    bonuses.push(...extractToolProficiencies(featData.toolProficiencies, sourceName, 'feat'));
  }

  // Extract language proficiencies
  if (featData.languageProficiencies) {
    bonuses.push(...extractLanguageProficiencies(featData.languageProficiencies, sourceName, 'feat'));
  }

  // Extract additional spells
  if (featData.additionalSpells) {
    bonuses.push(...extractAdditionalSpells(featData.additionalSpells, sourceName, 'feat'));
  }

  // Extract feat benefits from entries
  if (featData.entries) {
    bonuses.push(...extractTraits(featData.entries, sourceName, 'feat'));
  }

  return bonuses;
}

/**
 * Extracts bonuses from class data in 5etools format
 *
 * @param {Object} classData - Class data from 5etools format
 * @param {number} classLevel - Level of the class
 * @returns {Bonus[]} Array of bonus objects
 */
export function extractClassBonuses(classData, classLevel = 1) {
  const bonuses = [];
  const sourceName = classData.name || 'Unknown Class';

  // Helper to parse feature if it's a string or wrapper object
  const parseFeature = (feature) => {
    if (typeof feature === 'string') {
      const parts = feature.split('|');
      // Format: Name|Class|Source|Level or similar
      // Try to find level at index 3 or last index
      let level = 1;
      for (let i = parts.length - 1; i >= 0; i--) {
        if (!isNaN(parseInt(parts[i]))) {
          level = parseInt(parts[i]);
          break;
        }
      }
      return {
        name: parts[0],
        level: level,
        entries: [feature],
        source: parts[2] || 'Unknown'
      };
    } else if (typeof feature === 'object' && feature && feature.classFeature && typeof feature.classFeature === 'string') {
      // Handle wrapper objects (common in PHB) e.g. { classFeature: "Name|..." }
      const parsed = parseFeature(feature.classFeature);
      return {
        ...feature,
        name: parsed.name,
        level: parsed.level,
        entries: [feature.classFeature],
        source: parsed.source
      };
    }
    return feature;
  };

  // Extract starting proficiencies (level 1)
  if (classData.proficiency && classLevel >= 1) {
    // Armor proficiencies
    if (classData.proficiency.armor) {
      bonuses.push(...extractArmorProficiencies(classData.proficiency.armor, sourceName, 'class'));
    }
    
    // Weapon proficiencies
    if (classData.proficiency.weapon) {
      bonuses.push(...extractWeaponProficiencies(classData.proficiency.weapon, sourceName, 'class'));
    }
    
    // Tool proficiencies
    if (classData.proficiency.tool) {
      bonuses.push(...extractToolProficiencies(classData.proficiency.tool, sourceName, 'class'));
    }
    
    // Saving throw proficiencies
    if (classData.proficiency.savingThrows) {
      classData.proficiency.savingThrows.forEach(save => {
        bonuses.push({
          type: 'proficiency',
          subtype: 'save',
          value: save,
          source: sourceName,
          sourceType: 'class',
          stackable: false,
          requiresChoice: false
        });
      });
    }
  }

  // Extract skills from class features
  if (classData.classFeatures) {
    // Normalize features first
    const features = classData.classFeatures.map(parseFeature);

    features.forEach(feature => {
      if (feature.level && feature.level <= classLevel) {
        // For flattened features (not grouped)
        if (feature.skillProficiencies) {
          bonuses.push(...extractSkillProficiencies(feature.skillProficiencies, sourceName, 'class'));
        }
        if (feature.entries) {
          bonuses.push(...extractBonusesFromFeatureEntries(feature.entries, sourceName, 'class'));
        }

        // Also check for nested 'features' array if it's a group object
        if (feature.features) {
           feature.features.forEach(subFeature => {
              if (subFeature.skillProficiencies) {
                bonuses.push(...extractSkillProficiencies(subFeature.skillProficiencies, sourceName, 'class'));
              }
              if (subFeature.entries) {
                bonuses.push(...extractBonusesFromFeatureEntries(subFeature.entries, sourceName, 'class'));
              }
           });
        }
      }
    });
  }

  // Extract subclass bonuses if applicable
  if (classData.subclasses && classData.subclass) {
    const subclassData = classData.subclasses.find(sc => sc.name === classData.subclass);
    if (subclassData) {
      bonuses.push(...extractSubclassBonuses(subclassData, classLevel));
    }
  }

  return bonuses;
}

/**
 * Extracts bonuses from subclass data
 *
 * @param {Object} subclassData - Subclass data from 5etools format
 * @param {number} classLevel - Level of the class
 * @returns {Bonus[]} Array of bonus objects
 */
function extractSubclassBonuses(subclassData, classLevel) {
  const bonuses = [];
  const sourceName = `${subclassData.className}: ${subclassData.name}`;

  // Helper to parse feature (duplicate from above, could be hoisted)
  const parseFeature = (feature) => {
    if (typeof feature === 'string') {
      const parts = feature.split('|');
      let level = 1;
      for (let i = parts.length - 1; i >= 0; i--) {
        if (!isNaN(parseInt(parts[i]))) {
          level = parseInt(parts[i]);
          break;
        }
      }
      return {
        name: parts[0],
        level: level,
        entries: [feature],
        source: parts[2] || 'Unknown'
      };
    } else if (typeof feature === 'object' && feature && feature.classFeature && typeof feature.classFeature === 'string') {
      const parsed = parseFeature(feature.classFeature);
      return {
        ...feature,
        name: parsed.name,
        level: parsed.level,
        entries: [feature.classFeature],
        source: parsed.source
      };
    }
    return feature;
  };

  if (subclassData.subclassFeatures) {
    const features = subclassData.subclassFeatures.map(parseFeature);

    features.forEach(feature => {
      if (feature.level && feature.level <= classLevel) {
        if (feature.entries) {
          bonuses.push(...extractBonusesFromFeatureEntries(feature.entries, sourceName, 'class'));
        }
        if (feature.features) {
           feature.features.forEach(subFeature => {
              if (subFeature.entries) {
                bonuses.push(...extractBonusesFromFeatureEntries(subFeature.entries, sourceName, 'class'));
              }
           });
        }
      }
    });
  }

  return bonuses;
}

/**
 * Extracts bonuses from feature entries (complex text parsing)
 *
 * @param {Array} entries - Array of entry objects from features
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of bonus objects
 */
function extractBonusesFromFeatureEntries(entries, source, sourceType) {
  const bonuses = [];

  for (const entry of entries) {
    if (typeof entry === 'string') {
      // Parse text entries for common bonus patterns
      bonuses.push(...parseBonusesFromText(entry, source, sourceType));
    } else if (entry.entries) {
      // Recursively process nested entries
      bonuses.push(...extractBonusesFromFeatureEntries(entry.entries, source, sourceType));
    } else if (entry.items) {
      // Process item lists
      bonuses.push(...extractBonusesFromFeatureEntries(entry.items, source, sourceType));
    }
  }

  return bonuses;
}

/**
 * Parses bonus patterns from text descriptions
 *
 * @param {string} text - Text to parse for bonuses
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of bonus objects
 */
function parseBonusesFromText(text, source, sourceType) {
  const bonuses = [];
  
  // Pattern for ability score increases
  const abilityPattern = /(?:gain|increase|bonus)\s+(\+?\d+)\s+(?:to\s+)?(strength|dexterity|constitution|intelligence|wisdom|charisma|str|dex|con|int|wis|cha)/gi;
  let match;
  
  while ((match = abilityPattern.exec(text)) !== null) {
    const value = parseInt(match[1]);
    const ability = match[2].toLowerCase();
    
    bonuses.push({
      type: 'ability',
      subtype: ability.substring(0, 3), // Use 3-letter abbreviation
      value: value,
      source,
      sourceType,
      stackable: true,
      requiresChoice: false
    });
  }
  
  // Pattern for skill proficiencies
  const skillPattern = /proficient\s+in\s+([^.]+)/gi;
  while ((match = skillPattern.exec(text)) !== null) {
    const skills = match[1].split(/(?:and|,)/).map(s => s.trim().toLowerCase());
    
    skills.forEach(skill => {
      // Map common skill names to standard ones
      const skillMap = {
        'athletics': 'athletics',
        'acrobatics': 'acrobatics',
        'sleight of hand': 'sleightOfHand',
        'stealth': 'stealth',
        'arcana': 'arcana',
        'history': 'history',
        'investigation': 'investigation',
        'nature': 'nature',
        'religion': 'religion',
        'animal handling': 'animalHandling',
        'insight': 'insight',
        'medicine': 'medicine',
        'perception': 'perception',
        'survival': 'survival',
        'deception': 'deception',
        'intimidation': 'intimidation',
        'performance': 'performance',
        'persuasion': 'persuasion'
      };
      
      const standardSkill = skillMap[skill];
      if (standardSkill) {
        bonuses.push({
          type: 'skill',
          subtype: standardSkill,
          value: 'proficient',
          source,
          sourceType,
          stackable: false,
          requiresChoice: false
        });
      }
    });
  }
  
  // Pattern for hit point bonuses
  const hpPattern = /(?:gain|increase)\s+(\+?\d+)\s+hit\s+points?/gi;
  while ((match = hpPattern.exec(text)) !== null) {
    const value = parseInt(match[1]);
    
    bonuses.push({
      type: 'hitPoints',
      subtype: 'bonus',
      value: value,
      source,
      sourceType,
      stackable: true,
      requiresChoice: false
    });
  }
  
  return bonuses;
}

// ============================================================================
// Extraction Helper Functions
// ============================================================================

/**
 * Extracts ability score bonuses from 5etools ability array
 * Format: [{str: 2}, {choose: {from: ['str', 'dex'], count: 1, amount: 1}}]
 * 
 * @param {Array} abilityArray - Array of ability score data
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of ability bonuses
 */
function extractAbilityBonuses(abilityArray, source, sourceType) {
  const bonuses = [];

  for (const abilityEntry of abilityArray) {
    if (abilityEntry.choose) {
      // Choice-based ability bonus
      const choiceData = abilityEntry.choose;
      bonuses.push({
        type: 'ability',
        subtype: 'choice',
        value: choiceData.amount || 1,
        source,
        sourceType,
        stackable: true,
        requiresChoice: true,
        choiceOptions: {
          from: choiceData.from || ['str', 'dex', 'con', 'int', 'wis', 'cha'],
          count: choiceData.count || 1,
          weighted: choiceData.weighted || null
        }
      });
    } else {
      // Fixed ability bonuses
      for (const [ability, value] of Object.entries(abilityEntry)) {
        if (['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(ability)) {
          bonuses.push({
            type: 'ability',
            subtype: ability,
            value: value,
            source,
            sourceType,
            stackable: true,
            requiresChoice: false
          });
        }
      }
    }
  }

  return bonuses;
}

/**
 * Extracts speed bonuses from 5etools speed data
 * Format: {walk: 30} or {walk: 25, climb: 25, fly: 30}
 * 
 * @param {Object|number} speedData - Speed data
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of speed bonuses
 */
function extractSpeedBonuses(speedData, source, sourceType) {
  const bonuses = [];

  if (typeof speedData === 'number') {
    // Simple walk speed
    bonuses.push({
      type: 'speed',
      subtype: 'walk',
      value: speedData,
      source,
      sourceType,
      stackable: false,
      requiresChoice: false
    });
  } else if (typeof speedData === 'object') {
    // Multiple speed types
    for (const [speedType, value] of Object.entries(speedData)) {
      if (typeof value === 'number') {
        bonuses.push({
          type: 'speed',
          subtype: speedType,
          value: value,
          source,
          sourceType,
          stackable: false,
          requiresChoice: false
        });
      }
    }
  }

  return bonuses;
}

/**
 * Extracts skill proficiencies from 5etools format
 * Format: [{acrobatics: true}, {choose: {from: ['athletics', 'perception'], count: 1}}]
 * 
 * @param {Array} skillProfArray - Array of skill proficiency data
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of skill proficiency bonuses
 */
function extractSkillProficiencies(skillProfArray, source, sourceType) {
  const bonuses = [];

  for (const entry of skillProfArray) {
    if (entry.choose) {
      // Choice-based skill proficiency
      bonuses.push({
        type: 'skill',
        subtype: 'choice',
        value: 'proficient',
        source,
        sourceType,
        stackable: false,
        requiresChoice: true,
        choiceOptions: {
          from: entry.choose.from || [],
          count: entry.choose.count || 1
        }
      });
    } else {
      // Fixed skill proficiencies
      for (const [skill, isProficient] of Object.entries(entry)) {
        if (isProficient) {
          bonuses.push({
            type: 'skill',
            subtype: skill,
            value: 'proficient',
            source,
            sourceType,
            stackable: false,
            requiresChoice: false
          });
        }
      }
    }
  }

  return bonuses;
}

/**
 * Extracts armor proficiencies
 * 
 * @param {Array} armorProfArray - Array of armor proficiency data
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of armor proficiency bonuses
 */
function extractArmorProficiencies(armorProfArray, source, sourceType) {
  const bonuses = [];

  for (const entry of armorProfArray) {
    if (typeof entry === 'string') {
      bonuses.push({
        type: 'proficiency',
        subtype: 'armor',
        value: entry,
        source,
        sourceType,
        stackable: false,
        requiresChoice: false
      });
    } else if (entry.choose) {
      bonuses.push({
        type: 'proficiency',
        subtype: 'armor',
        value: 'choice',
        source,
        sourceType,
        stackable: false,
        requiresChoice: true,
        choiceOptions: entry.choose
      });
    }
  }

  return bonuses;
}

/**
 * Extracts weapon proficiencies
 * 
 * @param {Array} weaponProfArray - Array of weapon proficiency data
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of weapon proficiency bonuses
 */
function extractWeaponProficiencies(weaponProfArray, source, sourceType) {
  const bonuses = [];

  for (const entry of weaponProfArray) {
    if (typeof entry === 'string') {
      bonuses.push({
        type: 'proficiency',
        subtype: 'weapon',
        value: entry,
        source,
        sourceType,
        stackable: false,
        requiresChoice: false
      });
    } else if (entry.choose) {
      bonuses.push({
        type: 'proficiency',
        subtype: 'weapon',
        value: 'choice',
        source,
        sourceType,
        stackable: false,
        requiresChoice: true,
        choiceOptions: entry.choose
      });
    }
  }

  return bonuses;
}

/**
 * Extracts tool proficiencies
 * Format: ['smiths tools'] or [{choose: {from: ['smiths tools', 'brewers supplies'], count: 1}}]
 * 
 * @param {Array} toolProfArray - Array of tool proficiency data
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of tool proficiency bonuses
 */
function extractToolProficiencies(toolProfArray, source, sourceType) {
  const bonuses = [];

  for (const entry of toolProfArray) {
    if (typeof entry === 'string') {
      bonuses.push({
        type: 'tool',
        subtype: entry,
        value: 'proficient',
        source,
        sourceType,
        stackable: false,
        requiresChoice: false
      });
    } else if (entry.choose) {
      bonuses.push({
        type: 'tool',
        subtype: 'choice',
        value: 'proficient',
        source,
        sourceType,
        stackable: false,
        requiresChoice: true,
        choiceOptions: {
          from: entry.choose.from || [],
          count: entry.choose.count || 1
        }
      });
    } else if (typeof entry === 'object') {
      // Handle objects like {anyArtisansTools: 1}
      for (const [key, value] of Object.entries(entry)) {
        bonuses.push({
          type: 'tool',
          subtype: key,
          value: value,
          source,
          sourceType,
          stackable: false,
          requiresChoice: false
        });
      }
    }
  }

  return bonuses;
}

/**
 * Extracts language proficiencies
 * Format: ['common', 'elvish'] or [{choose: {from: ['dwarvish', 'giant'], count: 1}}]
 * 
 * @param {Array} languageProfArray - Array of language proficiency data
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of language bonuses
 */
function extractLanguageProficiencies(languageProfArray, source, sourceType) {
  const bonuses = [];

  for (const entry of languageProfArray) {
    if (typeof entry === 'string') {
      bonuses.push({
        type: 'language',
        subtype: entry,
        value: true,
        source,
        sourceType,
        stackable: false,
        requiresChoice: false
      });
    } else if (entry.choose) {
      bonuses.push({
        type: 'language',
        subtype: 'choice',
        value: true,
        source,
        sourceType,
        stackable: false,
        requiresChoice: true,
        choiceOptions: {
          from: entry.choose.from || [],
          count: entry.choose.count || 1
        }
      });
    } else if (typeof entry === 'object') {
      // Handle objects like {anyStandard: 1}
      for (const [key, value] of Object.entries(entry)) {
        bonuses.push({
          type: 'language',
          subtype: key,
          value: value,
          source,
          sourceType,
          stackable: false,
          requiresChoice: key.includes('any') || key.includes('choose'),
          choiceOptions: key.includes('any') ? { count: value } : null
        });
      }
    }
  }

  return bonuses;
}

/**
 * Extracts traits from entries array
 * Stores as-is for later rendering; doesn't attempt to parse complex text
 * 
 * @param {Array} entriesArray - Array of entry data
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of trait bonuses
 */
function extractTraits(entriesArray, source, sourceType) {
  const bonuses = [];

  for (const entry of entriesArray) {
    if (entry.type === 'entries' && entry.name) {
      // Named trait/feature
      bonuses.push({
        type: 'trait',
        subtype: entry.name,
        value: entry,
        source,
        sourceType,
        stackable: true,
        requiresChoice: false
      });
    }
  }

  return bonuses;
}

/**
 * Extracts additional spells (racial spells, feat spells, etc.)
 * 
 * @param {Array} spellsArray - Array of additional spell data
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of spell bonuses
 */
function extractAdditionalSpells(spellsArray, source, sourceType) {
  const bonuses = [];

  for (const spellGroup of spellsArray) {
    if (spellGroup.spells) {
      for (const [level, spellData] of Object.entries(spellGroup.spells)) {
        if (spellData.spells) {
          for (const spell of spellData.spells) {
            bonuses.push({
              type: 'spell',
              subtype: typeof spell === 'string' ? spell : spell.name,
              value: {
                level: level,
                ability: spellGroup.ability || null,
                innate: spellGroup.innate || false,
                daily: spellData.daily || null
              },
              source,
              sourceType,
              stackable: true,
              requiresChoice: false
            });
          }
        }
      }
    }
  }

  return bonuses;
}

/**
 * Extracts equipment from starting equipment data
 * 
 * @param {Array} equipmentArray - Array of equipment data
 * @param {string} source - Source name
 * @param {string} sourceType - Source type
 * @returns {Bonus[]} Array of equipment bonuses
 */
function extractEquipment(equipmentArray, source, sourceType) {
  const bonuses = [];

  for (const item of equipmentArray) {
    if (typeof item === 'string') {
      bonuses.push({
        type: 'equipment',
        subtype: item,
        value: 1,
        source,
        sourceType,
        stackable: true,
        requiresChoice: false
      });
    } else if (item.item) {
      bonuses.push({
        type: 'equipment',
        subtype: item.item,
        value: item.quantity || 1,
        source,
        sourceType,
        stackable: true,
        requiresChoice: false
      });
    }
  }

  return bonuses;
}

// ============================================================================
// Application Helper Functions
// ============================================================================

/**
 * Applies an ability score bonus to a character
 * 
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Ability bonus to apply
 */
function applyAbilityBonus(character, bonus) {
  if (!character.abilityScores) {
    character.abilityScores = {
      strength: { base: 10, bonus: 0 },
      dexterity: { base: 10, bonus: 0 },
      constitution: { base: 10, bonus: 0 },
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 10, bonus: 0 },
      charisma: { base: 10, bonus: 0 }
    };
  }

  const abilityMap = {
    str: 'strength',
    dex: 'dexterity',
    con: 'constitution',
    int: 'intelligence',
    wis: 'wisdom',
    cha: 'charisma'
  };

  const fullAbilityName = abilityMap[bonus.subtype] || bonus.subtype;
  
  if (character.abilityScores[fullAbilityName]) {
    character.abilityScores[fullAbilityName].bonus = 
      (character.abilityScores[fullAbilityName].bonus || 0) + bonus.value;
  }
}

/**
 * Applies a skill proficiency bonus to a character
 * 
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Skill bonus to apply
 */
function applySkillBonus(character, bonus) {
  if (!character.skills) {
    character.skills = {};
  }

  if (!character.skills[bonus.subtype]) {
    character.skills[bonus.subtype] = {
      ability: getSkillAbility(bonus.subtype),
      proficient: false,
      expertise: false,
      bonus: 0
    };
  }

  character.skills[bonus.subtype].proficient = true;
}

/**
 * Applies a proficiency bonus to a character (armor, weapons, saving throws)
 * 
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Proficiency bonus to apply
 */
function applyProficiencyBonus(character, bonus) {
  if (!character.proficiencies) {
    character.proficiencies = {
      armor: [],
      weapons: [],
      tools: [],
      savingThrows: []
    };
  }

  const profType = bonus.subtype;
  if (profType === 'armor') {
    if (!character.proficiencies.armor.includes(bonus.value)) {
      character.proficiencies.armor.push(bonus.value);
    }
  } else if (profType === 'weapon') {
    if (!character.proficiencies.weapons.includes(bonus.value)) {
      character.proficiencies.weapons.push(bonus.value);
    }
  }
}

/**
 * Applies a language bonus to a character
 * 
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Language bonus to apply
 */
function applyLanguageBonus(character, bonus) {
  if (!character.languages) {
    character.languages = [];
  }

  if (!character.languages.includes(bonus.subtype)) {
    character.languages.push(bonus.subtype);
  }
}

/**
 * Applies a speed bonus to a character
 * 
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Speed bonus to apply
 */
function applySpeedBonus(character, bonus) {
  if (!character.speed) {
    character.speed = { walk: 30, fly: 0, swim: 30, climb: 15 };
  }

  // Speed bonuses typically replace rather than stack
  character.speed[bonus.subtype] = bonus.value;
}

/**
 * Applies a trait bonus to a character
 * 
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Trait bonus to apply
 */
function applyTraitBonus(character, bonus) {
  if (!character.traits) {
    character.traits = [];
  }

  character.traits.push({
    name: bonus.subtype,
    description: bonus.value,
    source: bonus.source
  });
}

/**
 * Applies a spell bonus to a character
 * 
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Spell bonus to apply
 */
function applySpellBonus(character, bonus) {
  if (!character.spellcasting) {
    character.spellcasting = {
      ability: null,
      knownSpells: [],
      cantrips: []
    };
  }

  const spellEntry = {
    name: bonus.subtype,
    level: bonus.value.level,
    source: bonus.source,
    innate: bonus.value.innate
  };

  if (bonus.value.level === '0') {
    character.spellcasting.cantrips.push(spellEntry);
  } else {
    character.spellcasting.knownSpells.push(spellEntry);
  }
}

/**
 * Applies an equipment bonus to a character
 * 
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Equipment bonus to apply
 */
function applyEquipmentBonus(character, bonus) {
  if (!character.inventory) {
    character.inventory = { items: [], cp: 0, sp: 0, gp: 0, ep: 0, pp: 0 };
  }

  character.inventory.items.push({
    name: bonus.subtype,
    quantity: bonus.value,
    source: bonus.source,
    type: 'equipment'
  });
}

/**
 * Applies a tool proficiency bonus to a character
 * 
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Tool bonus to apply
 */
function applyToolBonus(character, bonus) {
  if (!character.proficiencies) {
    character.proficiencies = {
      armor: [],
      weapons: [],
      tools: [],
      savingThrows: []
    };
  }

  if (!character.proficiencies.tools.includes(bonus.subtype)) {
    character.proficiencies.tools.push(bonus.subtype);
  }
}

/**
 * Get the ability associated with a skill
 * 
 * @param {string} skillName - Name of the skill
 * @returns {string} Ability name
 */
function getSkillAbility(skillName) {
  const skillAbilities = {
    acrobatics: 'dexterity',
    animalHandling: 'wisdom',
    arcana: 'intelligence',
    athletics: 'strength',
    deception: 'charisma',
    history: 'intelligence',
    insight: 'wisdom',
    intimidation: 'charisma',
    investigation: 'intelligence',
    medicine: 'wisdom',
    nature: 'intelligence',
    perception: 'wisdom',
    performance: 'charisma',
    persuasion: 'charisma',
    religion: 'intelligence',
    sleightOfHand: 'dexterity',
    stealth: 'dexterity',
    survival: 'wisdom'
  };

  return skillAbilities[skillName] || 'intelligence';
}

/**
 * Utility function to validate bonus object structure
 * 
 * @param {Bonus} bonus - Bonus object to validate
 * @returns {boolean} True if valid
 */
export function validateBonus(bonus) {
  const requiredFields = ['type', 'subtype', 'value', 'source', 'sourceType', 'stackable'];
  return requiredFields.every(field => bonus.hasOwnProperty(field));
}

/**
 * Utility function to merge bonus arrays, handling stackable vs non-stackable
 * 
 * @param {Bonus[]} existingBonuses - Existing bonuses
 * @param {Bonus[]} newBonuses - New bonuses to merge
 * @returns {Bonus[]} Merged bonus array
 */
export function mergeBonuses(existingBonuses, newBonuses) {
  const merged = [...existingBonuses];

  for (const newBonus of newBonuses) {
    if (newBonus.stackable) {
      // Stackable bonuses always add
      merged.push(newBonus);
    } else {
      // Non-stackable: check for duplicates
      const duplicate = merged.find(
        b => b.type === newBonus.type && 
             b.subtype === newBonus.subtype && 
             b.sourceType === newBonus.sourceType
      );

      if (!duplicate) {
        merged.push(newBonus);
      }
      // If duplicate exists, keep the existing one (first come, first served)
    }
  }

  return merged;
}

/**
 * Track bonus sources for a character
 * Records where each bonus comes from for transparency
 *
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Bonus object to track
 */
export function trackBonusSource(character, bonus) {
  if (!character.bonusSources) {
    character.bonusSources = {
      abilityScores: { str: [], dex: [], con: [], int: [], wis: [], cha: [] },
      skills: {},
      proficiencies: { armor: [], weapons: [], tools: [], saves: [] },
      ac: [],
      saves: { str: [], dex: [], con: [], int: [], wis: [], cha: [] },
      speed: { walk: [], fly: [], swim: [], climb: [] },
      languages: [],
      traits: []
    };
  }

  // Map short ability names to full names
  const abilityMap = {
    str: 'strength',
    dex: 'dexterity',
    con: 'constitution',
    int: 'intelligence',
    wis: 'wisdom',
    cha: 'charisma'
  };

  const bonusRecord = {
    source: bonus.source,
    value: bonus.value,
    sourceType: bonus.sourceType,
    timestamp: Date.now()
  };

  // Add to appropriate tracking array based on bonus type
  switch (bonus.type) {
    case 'ability':
      const abilityName = abilityMap[bonus.subtype] || bonus.subtype;
      const shortName = Object.keys(abilityMap).find(key => abilityMap[key] === abilityName) || bonus.subtype;
      
      if (!character.bonusSources.abilityScores[shortName]) {
        character.bonusSources.abilityScores[shortName] = [];
      }
      character.bonusSources.abilityScores[shortName].push(bonusRecord);
      break;

    case 'skill':
      if (!character.bonusSources.skills[bonus.subtype]) {
        character.bonusSources.skills[bonus.subtype] = [];
      }
      character.bonusSources.skills[bonus.subtype].push(bonusRecord);
      break;

    case 'proficiency':
      if (bonus.subtype === 'armor') {
        character.bonusSources.proficiencies.armor.push(bonusRecord);
      } else if (bonus.subtype === 'weapon') {
        character.bonusSources.proficiencies.weapons.push(bonusRecord);
      } else if (bonus.subtype === 'tool') {
        character.bonusSources.proficiencies.tools.push(bonusRecord);
      } else if (bonus.subtype === 'save') {
        character.bonusSources.proficiencies.saves.push(bonusRecord);
      }
      break;

    case 'speed':
      if (!character.bonusSources.speed[bonus.subtype]) {
        character.bonusSources.speed[bonus.subtype] = [];
      }
      character.bonusSources.speed[bonus.subtype].push(bonusRecord);
      break;

    case 'language':
      character.bonusSources.languages.push(bonusRecord);
      break;

    case 'trait':
      character.bonusSources.traits.push(bonusRecord);
      break;

    default:
      // For other types (ac, etc.), store in a general array
      if (!character.bonusSources[bonus.type]) {
        character.bonusSources[bonus.type] = [];
      }
      if (Array.isArray(character.bonusSources[bonus.type])) {
        character.bonusSources[bonus.type].push(bonusRecord);
      }
      break;
  }
}

/**
 * Get all bonus sources for a specific stat
 *
 * @param {Object} character - Character object
 * @param {string} statType - Type of stat ('abilityScores', 'skills', etc.)
 * @param {string} statName - Name of the specific stat
 * @returns {Array} Array of bonus source objects
 */
export function getBonusSources(character, statType, statName) {
  if (!character.bonusSources) return [];

  switch (statType) {
    case 'abilityScores':
      return character.bonusSources.abilityScores?.[statName] || [];
    
    case 'skills':
      return character.bonusSources.skills?.[statName] || [];
    
    case 'saves':
      return character.bonusSources.saves?.[statName] || [];
    
    case 'speed':
      return character.bonusSources.speed?.[statName] || [];
    
    case 'ac':
      return character.bonusSources.ac || [];
    
    case 'languages':
      return character.bonusSources.languages || [];
    
    case 'traits':
      return character.bonusSources.traits || [];
    
    case 'proficiencies':
      return character.bonusSources.proficiencies?.[statName] || [];
    
    default:
      return character.bonusSources[statType] || [];
  }
}

/**
 * Remove all bonuses from a specific source
 * Used when removing a feat, item, or other bonus provider
 *
 * @param {Object} character - Character object
 * @param {string} source - Name of the source to remove
 * @param {string} sourceType - Type of source ('race', 'feat', 'item', etc.)
 */
export function removeBonusSource(character, source, sourceType) {
  if (!character.bonusSources) return;

  const removeFromArray = (arr) => {
    if (!Array.isArray(arr)) return arr;
    return arr.filter(bonus =>
      !(bonus.source === source && bonus.sourceType === sourceType)
    );
  };

  const removeFromObject = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    const result = {};
    for (const [key, value] of Object.entries(obj)) {
      if (Array.isArray(value)) {
        result[key] = removeFromArray(value);
      } else if (typeof value === 'object') {
        result[key] = removeFromObject(value);
      } else {
        result[key] = value;
      }
    }
    return result;
  };

  character.bonusSources = removeFromObject(character.bonusSources);
}

/**
 * Applies a hit points bonus to a character
 *
 * @param {Object} character - Character object
 * @param {Bonus} bonus - Hit points bonus to apply
 */
function applyHitPointsBonus(character, bonus) {
  if (!character.hitPoints) {
    character.hitPoints = {
      max: 0,
      current: 0,
      temp: 0
    };
  }

  // Add to max hit points
  character.hitPoints.max += bonus.value;
  
  // Also increase current HP if character is at full health
  if (character.hitPoints.current === character.hitPoints.max - bonus.value) {
    character.hitPoints.current += bonus.value;
  }
}

/**
 * Automatically applies all bonuses from a character's race, class, and background
 * This is the main entry point for bonus application during character creation/updates
 *
 * @param {Object} character - Character object to update
 * @param {Object} compendiumData - Object containing race, class, and background data
 * @param {Object} compendiumData.raceData - Race compendium data
 * @param {Object} compendiumData.classData - Class compendium data
 * @param {Object} compendiumData.backgroundData - Background compendium data
 * @param {number} compendiumData.classLevel - Character's class level
 * @returns {Object} Result object with applied bonuses and any choices needed
 */
export function applyAllCharacterBonuses(character, compendiumData) {
  const { raceData, classData, backgroundData, classLevel = 1 } = compendiumData;
  const result = {
    applied: [],
    requiresChoice: [],
    errors: [],
    sources: []
  };

  try {
    // Clear existing bonus sources to prevent duplicates
    if (character.bonusSources) {
      // Remove existing bonuses from race, class, and background
      if (character.race) {
        removeBonusSource(character, character.race, 'race');
      }
      if (character.class) {
        removeBonusSource(character, character.class, 'class');
      }
      if (character.background?.name) {
        removeBonusSource(character, character.background.name, 'background');
      }
    }

    // Apply race bonuses
    if (raceData) {
      const raceBonuses = extractRaceBonuses(raceData);
      const raceResult = applyBonuses(character, raceBonuses);
      
      result.applied.push(...raceResult.applied);
      result.requiresChoice.push(...raceResult.requiresChoice);
      result.errors.push(...raceResult.errors);
      result.sources.push({ type: 'race', name: raceData.name, count: raceResult.applied.length });
    }

    // Apply class bonuses
    if (classData) {
      const classBonuses = extractClassBonuses(classData, classLevel);
      const classResult = applyBonuses(character, classBonuses);
      
      result.applied.push(...classResult.applied);
      result.requiresChoice.push(...classResult.requiresChoice);
      result.errors.push(...classResult.errors);
      result.sources.push({ type: 'class', name: classData.name, count: classResult.applied.length });
    }

    // Apply background bonuses
    if (backgroundData) {
      const backgroundBonuses = extractBackgroundBonuses(backgroundData);
      const backgroundResult = applyBonuses(character, backgroundBonuses);
      
      result.applied.push(...backgroundResult.applied);
      result.requiresChoice.push(...backgroundResult.requiresChoice);
      result.errors.push(...backgroundResult.errors);
      result.sources.push({ type: 'background', name: backgroundData.name, count: backgroundResult.applied.length });
    }

    // Update character's calculated stats cache
    updateCalculatedStats(character);

  } catch (error) {
    result.errors.push(`Error applying character bonuses: ${error.message}`);
    console.error('Bonus application error:', error);
  }

  return result;
}

/**
 * Updates calculated stats cache for a character
 * This should be called after applying bonuses
 *
 * @param {Object} character - Character object to update
 */
function updateCalculatedStats(character) {
  if (!character.calculatedStats) {
    character.calculatedStats = {};
  }

  const level = character.level || 1;
  
  // Update proficiency bonus
  character.calculatedStats.proficiencyBonus = Math.floor((level - 1) / 4) + 2;

  // Update ability modifiers
  character.calculatedStats.abilityModifiers = {};
  for (const [ability, data] of Object.entries(character.abilityScores || {})) {
    const totalScore = getTotalAbilityScore(data);
    character.calculatedStats.abilityModifiers[ability] = calculateAbilityModifier(totalScore);
  }

  // Update AC
  character.calculatedStats.ac = calculateAC(character);

  // Update initiative
  character.calculatedStats.initiative = calculateInitiative(character);

  // Update saving throws
  character.calculatedStats.saves = {};
  for (const [save, data] of Object.entries(character.savingThrows || {})) {
    const abilityMod = character.calculatedStats.abilityModifiers[save] || 0;
    const profBonus = data.proficient ? character.calculatedStats.proficiencyBonus : 0;
    character.calculatedStats.saves[save] = abilityMod + profBonus + (data.bonus || 0);
  }

  // Update skills
  character.calculatedStats.skills = {};
  for (const [skill, data] of Object.entries(character.skills || {})) {
    const abilityMod = character.calculatedStats.abilityModifiers[data.ability] || 0;
    const profBonus = data.proficient ? character.calculatedStats.proficiencyBonus : 0;
    const expertiseBonus = data.expertise ? character.calculatedStats.proficiencyBonus : 0;
    character.calculatedStats.skills[skill] = abilityMod + profBonus + expertiseBonus + (data.bonus || 0);
  }

  // Update spellcasting stats
  if (character.spellcasting?.ability) {
    character.calculatedStats.spellSaveDC = calculateSpellSaveDC(character);
    character.calculatedStats.spellAttackBonus = calculateSpellAttackBonus(character);
  }

  // Update passive perception
  character.calculatedStats.passivePerception = 10 + (character.calculatedStats.skills?.perception || 0);
}

/**
 * Get all available bonuses for a character from their current sources
 * Useful for UI display and debugging
 *
 * @param {Object} character - Character object
 * @returns {Object} Organized bonus information
 */
export function getCharacterBonusSummary(character) {
  if (!character.bonusSources) {
    return {
      total: 0,
      byType: {},
      bySource: {},
      requiresChoice: []
    };
  }

  const summary = {
    total: 0,
    byType: {},
    bySource: {},
    requiresChoice: []
  };

  // Count bonuses by type and source
  const countBonuses = (obj, path = []) => {
    if (Array.isArray(obj)) {
      obj.forEach(bonus => {
        const type = path[0] || 'unknown';
        const subtype = path[1] || 'general';
        
        if (!summary.byType[type]) {
          summary.byType[type] = {};
        }
        if (!summary.byType[type][subtype]) {
          summary.byType[type][subtype] = [];
        }
        
        summary.byType[type][subtype].push(bonus);
        
        if (!summary.bySource[bonus.source]) {
          summary.bySource[bonus.source] = [];
        }
        summary.bySource[bonus.source].push({
          type,
          subtype,
          value: bonus.value,
          sourceType: bonus.sourceType
        });
        
        summary.total++;
      });
    } else if (obj && typeof obj === 'object') {
      Object.entries(obj).forEach(([key, value]) => {
        countBonuses(value, [...path, key]);
      });
    }
  };

  countBonuses(character.bonusSources);

  return summary;
}

// Helper functions that need to be available
function getTotalAbilityScore(abilityData) {
  return abilityData.base + (abilityData.bonus || 0);
}

function calculateAbilityModifier(score) {
  return Math.floor((score - 10) / 2);
}

function calculateAC(character) {
  // Basic AC calculation - can be enhanced with equipment
  const dexMod = calculateAbilityModifier(
    getTotalAbilityScore(character.abilityScores?.dexterity || { base: 10, bonus: 0 })
  );
  
  let baseAC = 10 + dexMod;
  
  // Add armor bonuses if equipped
  if (character.equipment?.armor?.ac) {
    baseAC = character.equipment.armor.ac;
    if (character.equipment.armor.armorType !== 'heavy') {
      const maxDex = character.equipment.armor.maxDexBonus || Infinity;
      baseAC += Math.min(dexMod, maxDex);
    }
  }
  
  // Add shield bonus
  if (character.equipment?.shield?.ac) {
    baseAC += character.equipment.shield.ac;
  }
  
  // Add misc bonuses
  baseAC += character.armorClass?.bonus || 0;
  
  return baseAC;
}

function calculateInitiative(character) {
  const dexMod = calculateAbilityModifier(
    getTotalAbilityScore(character.abilityScores?.dexterity || { base: 10, bonus: 0 })
  );
  return dexMod + (character.initiative?.bonus || 0);
}

function calculateSpellSaveDC(character) {
  if (!character.spellcasting?.ability) return 8;
  
  const abilityMod = calculateAbilityModifier(
    getTotalAbilityScore(character.abilityScores[character.spellcasting.ability] || { base: 10, bonus: 0 })
  );
  const profBonus = Math.floor((character.level - 1) / 4) + 2;
  
  return 8 + profBonus + abilityMod;
}

function calculateSpellAttackBonus(character) {
  if (!character.spellcasting?.ability) return 0;
  
  const abilityMod = calculateAbilityModifier(
    getTotalAbilityScore(character.abilityScores[character.spellcasting.ability] || { base: 10, bonus: 0 })
  );
  const profBonus = Math.floor((character.level - 1) / 4) + 2;
  
  return profBonus + abilityMod;
}

/**
 * Completely removes a source (race, class, etc.) from a character,
 * reverting all its bonuses, items, and modifications.
 * 
 * @param {Object} character - Character object
 * @param {string} sourceType - Type of source ('race', 'class', 'background', 'feat')
 * @param {string} sourceName - Name of the source
 * @returns {Object} Updated character
 */
export function revertSourceBonuses(character, sourceType, sourceName) {
  if (!character.bonusSources) return character;

  // Helper to check if any other source provides a specific bonus
  const isProvidedByOther = (category, key, subKey = null) => {
    let sources = [];
    if (category === 'skills') {
      sources = character.bonusSources.skills?.[key] || [];
    } else if (category === 'proficiencies') {
      sources = character.bonusSources.proficiencies?.[key] || [];
    } else if (category === 'languages') {
      sources = character.bonusSources.languages || [];
    } else if (category === 'traits') {
      sources = character.bonusSources.traits || [];
    }
    
    return sources.some(bonus => 
      !(bonus.source === sourceName && bonus.sourceType === sourceType) &&
      (!subKey || bonus.subtype === subKey)
    );
  };

  const abilityMap = {
    str: 'strength', dex: 'dexterity', con: 'constitution',
    int: 'intelligence', wis: 'wisdom', cha: 'charisma'
  };
  const getFullAbilityName = (short) => abilityMap[short] || short;

  // Create deep copy of character to avoid mutation of input
  // Assuming basic JSON serialization is sufficient for character object structure
  const updatedCharacter = JSON.parse(JSON.stringify(character));

  // 1. Revert Ability Score Bonuses
  Object.entries(updatedCharacter.bonusSources.abilityScores || {}).forEach(([ability, bonuses]) => {
    const bonusesToRemove = bonuses.filter(b => b.source === sourceName && b.sourceType === sourceType);
    bonusesToRemove.forEach(b => {
      const fullAbility = getFullAbilityName(ability);
      if (updatedCharacter.abilityScores[fullAbility]) {
         updatedCharacter.abilityScores[fullAbility].bonus = (updatedCharacter.abilityScores[fullAbility].bonus || 0) - b.value;
      }
    });
  });

  // 2. Revert Skills
  Object.keys(updatedCharacter.bonusSources.skills || {}).forEach(skillName => {
    const skillBonuses = updatedCharacter.bonusSources.skills[skillName] || [];
    const hasBonusFromSource = skillBonuses.some(b => b.source === sourceName && b.sourceType === sourceType);
    
    if (hasBonusFromSource) {
      const otherSourceProvides = isProvidedByOther('skills', skillName);
      if (!otherSourceProvides && updatedCharacter.skills && updatedCharacter.skills[skillName]) {
        updatedCharacter.skills[skillName].proficient = false;
        updatedCharacter.skills[skillName].expertise = false;
      }
    }
  });

  // 3. Revert Proficiencies
  if (updatedCharacter.bonusSources.proficiencies) {
    // Armor
    if (updatedCharacter.proficiencies && updatedCharacter.proficiencies.armor) {
       updatedCharacter.proficiencies.armor = updatedCharacter.proficiencies.armor.filter(p => {
          const providedByOther = updatedCharacter.bonusSources.proficiencies.armor.some(b => 
             b.value === p && !(b.source === sourceName && b.sourceType === sourceType)
          );
          return providedByOther;
       });
    }
    // Weapons
     if (updatedCharacter.proficiencies && updatedCharacter.proficiencies.weapons) {
       updatedCharacter.proficiencies.weapons = updatedCharacter.proficiencies.weapons.filter(p => {
          const providedByOther = updatedCharacter.bonusSources.proficiencies.weapons.some(b => 
             b.value === p && !(b.source === sourceName && b.sourceType === sourceType)
          );
          return providedByOther;
       });
    }
    // Tools
     if (updatedCharacter.proficiencies && updatedCharacter.proficiencies.tools) {
       updatedCharacter.proficiencies.tools = updatedCharacter.proficiencies.tools.filter(p => {
          const specificToolProvidedByOther = updatedCharacter.bonusSources.proficiencies.tools.some(b => 
             (b.subtype === p) && !(b.source === sourceName && b.sourceType === sourceType)
          );
          return specificToolProvidedByOther;
       });
    }
    // Saves
     if (updatedCharacter.savingThrows) {
         ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].forEach(save => {
             const saveBonuses = updatedCharacter.bonusSources.proficiencies.saves || [];
             const providedByThis = saveBonuses.some(b => b.value === save && b.source === sourceName && b.sourceType === sourceType);
             if (providedByThis) {
                 const providedByOther = saveBonuses.some(b => b.value === save && !(b.source === sourceName && b.sourceType === sourceType));
                 if (!providedByOther) {
                     if (updatedCharacter.savingThrows[save]) updatedCharacter.savingThrows[save].proficient = false;
                 }
             }
         });
     }
  }

  // 4. Revert Languages
  if (updatedCharacter.languages) {
      updatedCharacter.languages = updatedCharacter.languages.filter(lang => {
          const providedByOther = updatedCharacter.bonusSources.languages.some(b => 
             b.subtype === lang && !(b.source === sourceName && b.sourceType === sourceType)
          );
          return providedByOther;
      });
  }

  // 5. Revert Traits
  if (updatedCharacter.traits) {
      updatedCharacter.traits = updatedCharacter.traits.filter(trait => trait.source !== sourceName);
  }
  
  // 6. Revert Spells
  if (updatedCharacter.spellcasting) {
      if (updatedCharacter.spellcasting.knownSpells) {
          updatedCharacter.spellcasting.knownSpells = updatedCharacter.spellcasting.knownSpells.filter(s => s.source !== sourceName);
      }
      if (updatedCharacter.spellcasting.cantrips) {
          updatedCharacter.spellcasting.cantrips = updatedCharacter.spellcasting.cantrips.filter(s => s.source !== sourceName);
      }
  }

  // 7. Revert Inventory/Equipment
  if (updatedCharacter.inventory && updatedCharacter.inventory.items) {
      updatedCharacter.inventory.items = updatedCharacter.inventory.items.filter(item => item.source !== sourceName);
  }
  
  // 8. Revert Speed
  if (updatedCharacter.speed) {
      updatedCharacter.speed = { walk: 30, fly: 0, swim: 30, climb: 15 };
      Object.keys(updatedCharacter.bonusSources.speed || {}).forEach(speedType => {
          const bonuses = updatedCharacter.bonusSources.speed[speedType];
          bonuses.forEach(b => {
              if (!(b.source === sourceName && b.sourceType === sourceType)) {
                  updatedCharacter.speed[speedType] = b.value;
              }
          });
      });
  }

  // 9. Clean up bonusSources
  removeBonusSource(updatedCharacter, sourceName, sourceType);

  // 10. Recalculate derived stats
  updateCalculatedStats(updatedCharacter);

  return updatedCharacter;

  // 10. Recalculate derived stats
  // We can't call characterCalculator here because of circular deps, 
  // so the caller is responsible for recalculating.

  return character;
}