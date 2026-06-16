/**
 * 5eTools Data Transformation Utilities
 * 
 * Pure transformation functions for converting 5eTools compact JSON format
 * to human-readable display format while preserving metadata and source references.
 * 
 * Based on mappings from 5eTools parser.js
 * @see D:\Coding\5etools\js\parser.js
 */

// ============================================================================
// MAPPING CONSTANTS
// ============================================================================

/**
 * Armor type code mappings
 */
const ARMOR_TYPES = {
  'LA': 'Light Armor',
  'MA': 'Medium Armor',
  'HA': 'Heavy Armor',
  'S': 'Shield'
};

/**
 * Item type code mappings (comprehensive list from 5etools)
 */
const ITEM_TYPES = {
  // Armor
  'LA': 'Light Armor',
  'MA': 'Medium Armor',
  'HA': 'Heavy Armor',
  'S': 'Shield',
  // Weapons
  'M': 'Melee Weapon',
  'R': 'Ranged Weapon',
  // Ammunition
  'A': 'Ammunition',
  'AF': 'Ammunition (Futuristic)',
  // Adventuring Gear
  'G': 'Adventuring Gear',
  'SCF': 'Spellcasting Focus',
  'AT': 'Artisan Tool',
  'T': 'Tool',
  'INS': 'Instrument',
  'GS': 'Gaming Set',
  // Magic Items
  'P': 'Potion',
  'RD': 'Rod',
  'RG': 'Ring',
  'SC': 'Scroll',
  'WD': 'Wand',
  'W': 'Wondrous Item',
  'ST': 'Staff',
  // Mounts & Vehicles
  'MNT': 'Mount',
  'TAH': 'Tack and Harness',
  'VEH': 'Vehicle',
  'SHP': 'Ship',
  'AIR': 'Airship',
  // Trade Goods & Other
  'TG': 'Trade Good',
  'FD': 'Food and Drink',
  '$C': 'Currency',
  '$': 'Treasure',
  '$A': 'Art Object',
  '$G': 'Gemstone',
  'EXP': 'Explosive',
  'OTH': 'Other'
};

/**
 * Weapon property code mappings
 */
const WEAPON_PROPERTIES = {
  '2H': 'Two-Handed',
  'A': 'Ammunition',
  'AF': 'Ammunition (futuristic)',
  'BF': 'Burst Fire',
  'F': 'Finesse',
  'H': 'Heavy',
  'L': 'Light',
  'LD': 'Loading',
  'R': 'Reach',
  'RLD': 'Reload',
  'S': 'Special',
  'T': 'Thrown',
  'V': 'Versatile'
};

/**
 * Weapon property descriptions (Rules)
 */
const WEAPON_PROPERTY_DESCRIPTIONS = {
  'Two-Handed': 'This weapon requires two hands when you attack with it.',
  'Ammunition': 'You can use a weapon that has the ammunition property to make a ranged attack only if you have ammunition to fire from the weapon. Each time you attack with the weapon, you expend one piece of ammunition.',
  'Ammunition (futuristic)': 'This weapon uses futuristic ammunition.',
  'Burst Fire': 'A weapon that has the burst fire property can be used to make a normal single-target attack, or it can be used to spray a 10-foot-cube area within normal range with shots.',
  'Finesse': 'When making an attack with a finesse weapon, you use your choice of your Strength or Dexterity modifier for the attack and damage rolls. You must use the same modifier for both rolls.',
  'Heavy': 'Small creatures have disadvantage on attack rolls with heavy weapons.',
  'Light': 'A light weapon is small and easy to handle, making it ideal for use when fighting with two weapons.',
  'Loading': 'Because of the time required to load this weapon, you can fire only one piece of ammunition from it when you use an action, bonus action, or reaction to fire it, regardless of the number of attacks you can normally make.',
  'Reach': 'This weapon adds 5 feet to your reach when you attack with it, as well as when determining your reach for opportunity attacks with it.',
  'Reload': 'A limited number of shots can be made with this weapon before you must spend an action or a bonus action to reload it.',
  'Special': 'A weapon with the special property has unusual rules governing its use, detailed in the weapon\'s description.',
  'Thrown': 'If a weapon has the thrown property, you can throw the weapon to make a ranged attack. If the weapon is a melee weapon, you use the same ability modifier for that attack roll and damage roll that you would use for a melee attack with the weapon.',
  'Versatile': 'This weapon can be used with one or two hands. A damage value in parentheses appears with the property—the damage when the weapon is used with two hands to make a melee attack.'
};

/**
 * Spell school code mappings
 */
const SPELL_SCHOOLS = {
  'A': 'Abjuration',
  'C': 'Conjuration',
  'D': 'Divination',
  'E': 'Enchantment',
  'V': 'Evocation',
  'I': 'Illusion',
  'N': 'Necromancy',
  'T': 'Transmutation'
};

/**
 * Damage type code mappings
 */
const DAMAGE_TYPES = {
  'A': 'Acid',
  'B': 'Bludgeoning',
  'C': 'Cold',
  'F': 'Fire',
  'O': 'Force',
  'L': 'Lightning',
  'N': 'Necrotic',
  'P': 'Piercing',
  'I': 'Poison',
  'Y': 'Psychic',
  'R': 'Radiant',
  'S': 'Slashing',
  'T': 'Thunder'
};

/**
 * Ability score code mappings
 */
const ABILITY_SCORES = {
  'str': 'Strength',
  'dex': 'Dexterity',
  'con': 'Constitution',
  'int': 'Intelligence',
  'wis': 'Wisdom',
  'cha': 'Charisma'
};

/**
 * Skill code mappings
 */
const SKILLS = {
  'acrobatics': 'Acrobatics',
  'animal handling': 'Animal Handling',
  'arcana': 'Arcana',
  'athletics': 'Athletics',
  'deception': 'Deception',
  'history': 'History',
  'insight': 'Insight',
  'intimidation': 'Intimidation',
  'investigation': 'Investigation',
  'medicine': 'Medicine',
  'nature': 'Nature',
  'perception': 'Perception',
  'performance': 'Performance',
  'persuasion': 'Persuasion',
  'religion': 'Religion',
  'sleight of hand': 'Sleight of Hand',
  'stealth': 'Stealth',
  'survival': 'Survival'
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Capitalize the first letter of a string
 * @param {string} str - String to capitalize
 * @returns {string} Capitalized string
 */
function capitalizeFirst(str) {
  if (!str || typeof str !== 'string') return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Parse source reference from item/spell notation
 * @param {string} ref - Reference string (e.g., "longsword|phb")
 * @returns {{name: string, source: string}} Parsed reference
 */
function parseSourceReference(ref) {
  if (!ref || typeof ref !== 'string') {
    return { name: '', source: '' };
  }

  const parts = ref.split('|');
  return {
    name: parts[0] || '',
    source: parts[1] || ''
  };
}

// ============================================================================
// PROFICIENCY TRANSFORMERS
// ============================================================================

/**
 * Format proficiency object to readable array
 * Converts {insight: true, religion: true} → ["Insight", "Religion"]
 * 
 * @param {Object} profObj - Proficiency object with skill/tool names as keys
 * @returns {{display: string[], raw: Object, metadata: Object}} Formatted proficiency data
 */
function formatProficiencyObject(profObj) {
  if (!profObj || typeof profObj !== 'object') {
    return {
      display: [],
      raw: profObj,
      metadata: { sources: [] }
    };
  }

  const proficiencies = [];
  const sources = [];

  for (const [key, value] of Object.entries(profObj)) {
    if (value) {
      // Check if it's a skill
      const skillName = SKILLS[key.toLowerCase()];
      if (skillName) {
        proficiencies.push(skillName);
      } else {
        // Otherwise capitalize and add as-is
        proficiencies.push(capitalizeFirst(key.replace(/_/g, ' ')));
      }
      sources.push('phb'); // Default source
    }
  }

  return {
    display: proficiencies,
    raw: profObj,
    metadata: { sources }
  };
}

/**
 * Format language proficiency object
 * Handles {anyStandard: 2} → "Choose 2 standard languages"
 * Handles {common: true, elvish: true} → ["Common", "Elvish"]
 * 
 * @param {Object} langObj - Language proficiency object
 * @returns {{display: string, raw: Object, metadata: Object}} Formatted language data
 */
function formatLanguageProficiency(langObj) {
  if (!langObj || typeof langObj !== 'object') {
    return {
      display: '',
      raw: langObj,
      metadata: { sources: [] }
    };
  }

  const languages = [];
  const choices = [];

  for (const [key, value] of Object.entries(langObj)) {
    if (key === 'anyStandard') {
      choices.push(`Choose ${value} standard language${value > 1 ? 's' : ''}`);
    } else if (key === 'any') {
      choices.push(`Choose ${value} language${value > 1 ? 's' : ''}`);
    } else if (value === true) {
      languages.push(capitalizeFirst(key));
    }
  }

  const displayParts = [...languages, ...choices];
  const display = displayParts.join(', ');

  return {
    display,
    raw: langObj,
    metadata: { sources: ['phb'] }
  };
}

// ============================================================================
// EQUIPMENT TRANSFORMERS
// ============================================================================

/**
 * Format equipment array with source metadata
 * Parses {_: ["longsword|phb", "shield|phb"]} format
 * 
 * @param {Array|Object} equipArray - Equipment array or object
 * @returns {{display: string[], raw: Array, metadata: Object}} Formatted equipment data
 */
function formatEquipmentArray(equipArray) {
  if (!equipArray) {
    return {
      display: [],
      raw: equipArray,
      metadata: { sources: [] }
    };
  }

  // Handle {_: [...]} format
  const items = Array.isArray(equipArray) ? equipArray : (equipArray._ || []);

  const equipment = [];
  const sources = [];

  for (const item of items) {
    if (typeof item === 'string') {
      const parsed = parseSourceReference(item);
      equipment.push(capitalizeFirst(parsed.name));
      sources.push(parsed.source);
    } else if (typeof item === 'object' && item !== null) {
      if ('value' in item) {
        // Currency object {"value": 1400} = 14 gp
        const cp = item.value;
        const gp = Math.floor(cp / 100);
        const sp = Math.floor((cp % 100) / 10);
        let currencyStr = '';
        if (gp > 0) currencyStr += `${gp} gp`;
        if (sp > 0) currencyStr += `${currencyStr ? ', ' : ''}${sp} sp`;
        if (!currencyStr) currencyStr = `${cp} cp`;
        equipment.push(currencyStr);
        sources.push('currency');
      } else if (item.item) {
        // Item reference object {"item": "spear|xphb", "displayName"?: "...", "quantity"?: 4}
        const ref = item.item;
        const parsed = parseSourceReference(ref);
        let name = capitalizeFirst(parsed.name);
        if (item.displayName) name = item.displayName;

        // Add quantity if present
        if (item.quantity && item.quantity > 1) {
          name = `${name} (x${item.quantity})`;
        }

        equipment.push(name);
        sources.push(parsed.source);
      } else if (item.equipmentType) {
        // Equipment type object {"equipmentType": "weaponMartialMelee"} → "Any martial melee weapon"
        const equipmentType = item.equipmentType;
        let displayText = '';

        if (equipmentType === 'weaponMartialMelee') {
          displayText = 'Any martial melee weapon';
        } else if (equipmentType === 'weaponMartial') {
          displayText = 'Any martial weapon';
        } else if (equipmentType === 'weaponSimpleMelee') {
          displayText = 'Any simple melee weapon';
        } else if (equipmentType === 'weaponSimple') {
          displayText = 'Any simple weapon';
        } else if (equipmentType === 'armorLight') {
          displayText = 'Any light armor';
        } else if (equipmentType === 'armorMedium') {
          displayText = 'Any medium armor';
        } else if (equipmentType === 'armorHeavy') {
          displayText = 'Any heavy armor';
        } else if (equipmentType === 'toolArtisan') {
          displayText = 'Any artisan tool';
        } else if (equipmentType === 'toolMusical') {
          displayText = 'Any musical instrument';
        } else {
          // Fallback for unknown equipment types
          displayText = `Any ${typeof equipmentType === 'string' ? equipmentType.replace(/([A-Z])/g, ' $1').trim() : 'item'}`;
        }

        equipment.push(displayText);
        sources.push('equipmentType');
      } else if (item.equipmentTypes) {
        // Handle plural equipmentTypes array (found in XPHB Monk)
        // e.g. { "equipmentTypes": ["instrumentMusical", "toolArtisan"] }
        const types = item.equipmentTypes.map(type => {
          if (type === 'instrumentMusical') return 'musical instrument';
          if (type === 'toolArtisan') return 'artisan tool';
          return typeof type === 'string' ? type.replace(/([A-Z])/g, ' $1').trim().toLowerCase() : 'item';
        });

        equipment.push(`Any ${types.join(' or ')}`);
        sources.push('equipmentType');
      } else if ('special' in item) {
        // Special item {"special": "description"}
        equipment.push(item.special);
        sources.push('special');
      } else if (item._) {
        // Handle nested equipment choices
        const nested = formatEquipmentArray(item);
        equipment.push(...nested.display);
        sources.push(...nested.metadata.sources);
      }
    }
  }

  return {
    display: equipment,
    raw: equipArray,
    metadata: { sources }
  };
}

/**
 * Resolve item reference with source preservation
 * Parses "longsword|phb" format
 * 
 * @param {string} itemRef - Item reference string
 * @returns {{display: string, raw: string, metadata: Object}} Resolved item data
 */
function resolveItemReference(itemRef) {
  if (!itemRef || typeof itemRef !== 'string') {
    return {
      display: '',
      raw: itemRef,
      metadata: { source: '' }
    };
  }

  const parsed = parseSourceReference(itemRef);

  return {
    display: capitalizeFirst(parsed.name),
    raw: itemRef,
    metadata: { source: parsed.source }
  };
}

// ============================================================================
// ARMOR & WEAPON TRANSFORMERS
// ============================================================================

/**
 * Expand armor type code to full name
 * "LA"|"MA"|"HA" → "Light Armor"|"Medium Armor"|"Heavy Armor"
 * 
 * @param {string} code - Armor type code
 * @returns {{display: string, raw: string, metadata: Object}} Expanded armor type
 */
function expandArmorTypeCode(code) {
  if (!code || typeof code !== 'string') {
    return {
      display: '',
      raw: code,
      metadata: {}
    };
  }

  const display = ARMOR_TYPES[code.toUpperCase()] || code;

  return {
    display,
    raw: code,
    metadata: { code: code.toUpperCase() }
  };
}

/**
 * Expand weapon properties from code array
 * ["F", "V", "2H"] → ["Finesse", "Versatile", "Two-Handed"]
 * 
 * @param {Array<string>} propArray - Array of weapon property codes
 * @returns {{display: string[], raw: Array, metadata: Object}} Expanded properties
 */
function expandWeaponProperties(propArray) {
  if (!Array.isArray(propArray)) {
    return {
      display: [],
      raw: propArray,
      metadata: { codes: [] }
    };
  }

  const properties = [];
  const codes = [];

  for (const prop of propArray) {
    if (typeof prop === 'string') {
      const expanded = WEAPON_PROPERTIES[prop.toUpperCase()] || prop;
      properties.push(expanded);
      codes.push(prop.toUpperCase());
    }
  }

  return {
    display: properties,
    raw: propArray,
    metadata: { codes }
  };
}

/**
 * Get description/rules for a weapon property
 * 
 * @param {string} propertyName - Full name of the property (e.g., "Finesse")
 * @returns {string} Description of the property
 */
function getWeaponPropertyDescription(propertyName) {
  return WEAPON_PROPERTY_DESCRIPTIONS[propertyName] || '';
}

// ============================================================================
// MOVEMENT & SPEED TRANSFORMERS
// ============================================================================

/**
 * Format speed object to readable string
 * {walk: 30, fly: 60} → "30 ft. walk, 60 ft. fly"
 * 
 * @param {Object} speedObj - Speed object with movement types
 * @returns {{display: string, raw: Object, metadata: Object}} Formatted speed
 */
function formatSpeedObject(speedObj) {
  if (!speedObj || typeof speedObj !== 'object') {
    return {
      display: '',
      raw: speedObj,
      metadata: {}
    };
  }

  const speeds = [];

  for (const [type, value] of Object.entries(speedObj)) {
    if (typeof value === 'number') {
      speeds.push(`${value} ft. ${type}`);
    } else if (typeof value === 'object' && value.number) {
      // Handle {number: 30, condition: "..."} format
      const speed = `${value.number} ft. ${type}`;
      if (value.condition) {
        speeds.push(`${speed} (${value.condition})`);
      } else {
        speeds.push(speed);
      }
    }
  }

  return {
    display: speeds.join(', '),
    raw: speedObj,
    metadata: { types: Object.keys(speedObj) }
  };
}

// ============================================================================
// SPELL TRANSFORMERS
// ============================================================================

/**
 * Format spell duration object
 * Fixes "undefined undefined" issues
 * Handles {type: "timed", duration: {type: "minute", amount: 1}}
 * 
 * @param {Object} durationObj - Duration object from spell data
 * @returns {{display: string, raw: Object, metadata: Object}} Formatted duration
 */
function formatDuration(durationObj) {
  if (!durationObj || typeof durationObj !== 'object') {
    return {
      display: '',
      raw: durationObj,
      metadata: {}
    };
  }

  // Handle array format
  if (Array.isArray(durationObj) && durationObj.length > 0) {
    durationObj = durationObj[0];
  }

  const { type, duration, concentration } = durationObj;

  let display = '';

  if (type === 'instant') {
    display = 'Instantaneous';
  } else if (type === 'timed' && duration) {
    const amount = duration.amount || 1;
    const durationType = duration.type || '';
    const plural = amount > 1 ? 's' : '';
    display = `${amount} ${durationType}${plural}`;
  } else if (type === 'permanent') {
    const ends = duration?.ends || [];
    if (ends.length > 0) {
      display = `Until ${ends.join(' or ')}`;
    } else {
      display = 'Permanent';
    }
  } else if (type === 'special') {
    display = 'Special';
  }

  if (concentration) {
    display = `Concentration, up to ${display}`;
  }

  return {
    display: display || 'Special',
    raw: durationObj,
    metadata: { type, concentration: !!concentration }
  };
}

/**
 * Expand spell school code
 * "A"|"C"|"D" → "Abjuration"|"Conjuration"|"Divination"
 * 
 * @param {string} schoolCode - Spell school code
 * @returns {{display: string, raw: string, metadata: Object}} Expanded school name
 */
function expandSpellSchool(schoolCode) {
  if (!schoolCode || typeof schoolCode !== 'string') {
    return {
      display: '',
      raw: schoolCode,
      metadata: {}
    };
  }

  const display = SPELL_SCHOOLS[schoolCode.toUpperCase()] || schoolCode;

  return {
    display,
    raw: schoolCode,
    metadata: { code: schoolCode.toUpperCase() }
  };
}

// ============================================================================
// ABILITY SCORE TRANSFORMERS
// ============================================================================

/**
 * Format ability score increase object
 * Converts complex ASI objects to readable text
 * Handles {str: 2, dex: 1}, {choose: {from: ["str", "dex"], count: 1, amount: 2}}
 * 
 * @param {Object} abilityObj - Ability score increase object
 * @returns {{display: string, raw: Object, metadata: Object}} Formatted ASI
 */
function formatAbilityScoreIncrease(abilityObj) {
  if (!abilityObj || typeof abilityObj !== 'object') {
    return {
      display: '',
      raw: abilityObj,
      metadata: {}
    };
  }

  const increases = [];
  const choices = [];

  for (const [key, value] of Object.entries(abilityObj)) {
    if (key === 'choose') {
      // Handle choice format
      if (value.from && value.count) {
        const amount = value.amount || 1;
        const abilities = value.from.map(ab => ABILITY_SCORES[ab] || capitalizeFirst(ab));
        if (value.count === 1) {
          choices.push(`+${amount} to one of ${abilities.join(', ')}`);
        } else {
          choices.push(`+${amount} to ${value.count} of ${abilities.join(', ')}`);
        }
      }
    } else if (ABILITY_SCORES[key] && typeof value === 'number') {
      // Direct ability increase
      increases.push(`${ABILITY_SCORES[key]} +${value}`);
    }
  }

  const displayParts = [...increases, ...choices];
  const display = displayParts.join(', ');

  return {
    display,
    raw: abilityObj,
    metadata: {
      fixed: Object.keys(abilityObj).filter(k => k !== 'choose'),
      hasChoice: !!abilityObj.choose
    }
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

export {
  // Proficiency transformers
  formatProficiencyObject,
  formatLanguageProficiency,

  // Equipment transformers
  formatEquipmentArray,
  resolveItemReference,

  // Armor & weapon transformers
  expandArmorTypeCode,
  expandWeaponProperties,

  // Movement transformers
  formatSpeedObject,

  // Spell transformers
  formatDuration,
  expandSpellSchool,

  // Ability score transformers
  formatAbilityScoreIncrease,

  // Helper functions
  capitalizeFirst,
  parseSourceReference,
  getWeaponPropertyDescription,

  // Constants (for testing/reference)
  ARMOR_TYPES,
  ITEM_TYPES,
  WEAPON_PROPERTIES,
  WEAPON_PROPERTY_DESCRIPTIONS,
  SPELL_SCHOOLS,
  DAMAGE_TYPES,
  ABILITY_SCORES,
  SKILLS
};
