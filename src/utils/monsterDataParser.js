import { getAIProfile, AI_ROLES } from '../models/AIProfile';
import { getSizeScale, getSizeSpaceOccupation, getSizeDisplayName } from '../config/sizeModifiers';

/**
 * Monster Data Parser for 5etools Format
 * Transforms 5etools JSON monster data into EntityTemplate and EntityInstance formats
 */

/**
 * Calculate ability modifier from ability score
 * @param {number} score - Ability score (1-30)
 * @returns {number} Modifier (-5 to +10)
 */
export function calculateAbilityModifier(score) {
  if (typeof score !== 'number' || score < 1) return 0;
  return Math.floor((score - 10) / 2);
}

/**
 * Calculate proficiency bonus from CR
 * @param {number|string} cr - Challenge Rating
 * @returns {number} Proficiency bonus (+2 to +9)
 */
export function calculateProficiencyBonus(cr) {
  const crNum = parseCR(cr);
  if (crNum < 0.25) return 2;
  if (crNum < 5) return 2;
  if (crNum < 9) return 3;
  if (crNum < 13) return 4;
  if (crNum < 17) return 5;
  if (crNum < 21) return 6;
  if (crNum < 25) return 7;
  if (crNum < 29) return 8;
  return 9;
}

/**
 * Parse CR value to number
 * @param {number|string|object} crValue - CR as number, fraction string, or object
 * @returns {number} Numeric CR value
 */
export function parseCR(crValue) {
  if (typeof crValue === 'number') return crValue;
  if (!crValue) return 0;
  
  // Handle object format: { cr: "1/2" } or { cr: 5 }
  if (typeof crValue === 'object' && crValue.cr !== undefined) {
    crValue = crValue.cr;
  }
  
  // Handle string fractions
  if (typeof crValue === 'string') {
    if (crValue === '0') return 0;
    if (crValue.includes('/')) {
      const [num, denom] = crValue.split('/').map(Number);
      return num / denom;
    }
    return parseFloat(crValue) || 0;
  }
  
  return 0;
}

/**
 * Parse AC array from 5etools format
 * @param {Array} acArray - AC data from 5etools
 * @returns {Object} { value, source }
 */
function parseAC(acArray) {
  if (!Array.isArray(acArray) || acArray.length === 0) {
    return { value: 10, source: '' };
  }
  
  const acEntry = acArray[0];
  if (typeof acEntry === 'number') {
    return { value: acEntry, source: '' };
  }
  
  if (typeof acEntry === 'object') {
    const value = acEntry.ac || 10;
    const from = acEntry.from ? acEntry.from.join(', ') : '';
    return { value, source: from };
  }
  
  return { value: 10, source: '' };
}

/**
 * Parse HP data from 5etools format
 * @param {Object} hpData - HP object from 5etools
 * @returns {Object} { average, formula }
 */
function parseHP(hpData) {
  if (!hpData) return { average: 1, formula: '1' };
  
  return {
    average: hpData.average || 1,
    formula: hpData.formula || '1'
  };
}

/**
 * Parse speed data from 5etools format
 * @param {Object} speedData - Speed object from 5etools
 * @returns {Object} Speed values for each movement type
 */
function parseSpeed(speedData) {
  if (!speedData) return { walk: 30 };
  
  const speed = {};
  
  // Handle walk speed
  if (typeof speedData.walk === 'number') {
    speed.walk = speedData.walk;
  } else if (typeof speedData.walk === 'object') {
    speed.walk = speedData.walk.number || 30;
  } else {
    speed.walk = 30;
  }
  
  // Handle other movement types
  ['fly', 'swim', 'climb', 'burrow', 'hover'].forEach(type => {
    if (speedData[type]) {
      if (typeof speedData[type] === 'number') {
        speed[type] = speedData[type];
      } else if (typeof speedData[type] === 'object') {
        speed[type] = speedData[type].number || 0;
      }
    }
  });
  
  return speed;
}

/**
 * Parse saves data from 5etools format
 * @param {Object} saveData - Save object from 5etools
 * @returns {Object} Save bonuses by ability
 */
function parseSaves(saveData) {
  if (!saveData) return {};
  
  const saves = {};
  const abilities = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  
  abilities.forEach(ability => {
    if (saveData[ability]) {
      // Handle both string "+5" and number 5 formats
      saves[ability] = typeof saveData[ability] === 'string' 
        ? parseInt(saveData[ability]) 
        : saveData[ability];
    }
  });
  
  return saves;
}

/**
 * Parse skills data from 5etools format
 * @param {Object} skillData - Skill object from 5etools
 * @returns {Object} Skill bonuses by skill name
 */
function parseSkills(skillData) {
  if (!skillData) return {};
  
  const skills = {};
  
  Object.keys(skillData).forEach(skill => {
    // Handle both string "+5" and number 5 formats
    skills[skill] = typeof skillData[skill] === 'string'
      ? parseInt(skillData[skill])
      : skillData[skill];
  });
  
  return skills;
}

/**
 * Parse senses data from 5etools format
 * @param {Array} sensesArray - Senses array from 5etools
 * @returns {Object} Senses by type
 */
function parseSenses(sensesArray) {
  if (!Array.isArray(sensesArray)) return { passive: 10 };
  
  const senses = {};
  
  sensesArray.forEach(sense => {
    if (typeof sense === 'string') {
      const lowerSense = sense.toLowerCase();
      
      // Parse passive perception
      if (lowerSense.includes('passive perception')) {
        const match = lowerSense.match(/(\d+)/);
        if (match) senses.passive = parseInt(match[1]);
      }
      // Parse darkvision
      else if (lowerSense.includes('darkvision')) {
        const match = lowerSense.match(/(\d+)/);
        if (match) senses.darkvision = parseInt(match[1]);
      }
      // Parse blindsight
      else if (lowerSense.includes('blindsight')) {
        const match = lowerSense.match(/(\d+)/);
        if (match) senses.blindsight = parseInt(match[1]);
      }
      // Parse tremorsense
      else if (lowerSense.includes('tremorsense')) {
        const match = lowerSense.match(/(\d+)/);
        if (match) senses.tremorsense = parseInt(match[1]);
      }
      // Parse truesight
      else if (lowerSense.includes('truesight')) {
        const match = lowerSense.match(/(\d+)/);
        if (match) senses.truesight = parseInt(match[1]);
      }
    }
  });
  
  // Ensure passive perception exists
  if (!senses.passive) senses.passive = 10;
  
  return senses;
}

/**
 * Transform 5etools monster data into EntityTemplate format
 * @param {Object} monsterData - Raw 5etools monster JSON
 * @returns {Object} EntityTemplate
 */
export function parse5eToolsMonster(monsterData) {
  const {
    name,
    source = 'Unknown',
    page = 0,
    size = 'M',
    type = 'humanoid',
    alignment = ['N'],
    ac = [10],
    hp = { average: 1, formula: '1' },
    speed = { walk: 30 },
    str = 10,
    dex = 10,
    con = 10,
    int = 10,
    wis = 10,
    cha = 10,
    save = {},
    skill = {},
    senses = ['passive Perception 10'],
    languages = [],
    cr = 0,
    trait = [],
    action = [],
    legendary = [],
    reaction = [],
    bonus = [],
    immune = [],
    resist = [],
    vulnerable = [],
    conditionImmune = [],
    passive,
    spellcasting = [],
    legendaryGroup,
    lairActions = [],
    regionalEffects = [],
    mythicEncounter = null,
    variant = [],
    ...rest
  } = monsterData;

  // Parse CR and calculate proficiency
  const crNum = parseCR(cr);
  const profBonus = calculateProficiencyBonus(crNum);
  
  // Build ability scores object
  const abilityScores = {
    str: { score: str, modifier: calculateAbilityModifier(str) },
    dex: { score: dex, modifier: calculateAbilityModifier(dex) },
    con: { score: con, modifier: calculateAbilityModifier(con) },
    int: { score: int, modifier: calculateAbilityModifier(int) },
    wis: { score: wis, modifier: calculateAbilityModifier(wis) },
    cha: { score: cha, modifier: calculateAbilityModifier(cha) }
  };
  
  // Parse creature type
  const creatureType = typeof type === 'string' 
    ? type 
    : (type?.type || 'humanoid');
  
  const creatureSubtype = typeof type === 'object' && type.tags
    ? type.tags.join(', ')
    : '';
  
  // Parse alignment - preserve the array format for proper expansion in display layer
  const alignmentStr = Array.isArray(alignment) && alignment.length > 0
    ? alignment
    : ['N'];
  
  // Parse languages
  const languageList = Array.isArray(languages) 
    ? languages.filter(l => typeof l === 'string')
    : [];
  
  return {
    id: `${source.toLowerCase()}-${name.toLowerCase().replace(/\s+/g, '-')}`,
    name,
    source,
    page,
    
    // Basic info
    size,
    type: creatureType,
    subtype: creatureSubtype,
    alignment: alignmentStr,
    
    // Combat stats
    ac: parseAC(ac),
    hp: parseHP(hp),
    speed: parseSpeed(speed),
    
    // Ability scores
    abilityScores,
    
    // Derived stats
    proficiencyBonus: profBonus,
    saves: parseSaves(save),
    skills: parseSkills(skill),
    senses: parseSenses(senses),
    languages: languageList,
    
    // CR
    cr: crNum,
    
    // Resistances/Immunities
    damageImmunities: Array.isArray(immune) ? immune : [],
    damageResistances: Array.isArray(resist) ? resist : [],
    damageVulnerabilities: Array.isArray(vulnerable) ? vulnerable : [],
    conditionImmunities: Array.isArray(conditionImmune) ? conditionImmune : [],
    
    // Abilities (raw 5etools format for now)
    traits: Array.isArray(trait) ? trait : [],
    actions: Array.isArray(action) ? action : [],
    reactions: Array.isArray(reaction) ? reaction : [],
    bonusActions: Array.isArray(bonus) ? bonus : [],
    legendaryActions: Array.isArray(legendary) ? legendary : [],
    spellcasting: Array.isArray(spellcasting) ? spellcasting : [],
    
    // Legendary info
    legendaryGroup: legendaryGroup || null,
    lairActions: Array.isArray(lairActions) ? lairActions : [],
    regionalEffects: Array.isArray(regionalEffects) ? regionalEffects : [],
    mythicActions: mythicEncounter?.mythicActions || [],
    variants: Array.isArray(variant) ? variant : [],
    
    // Fluff data (lore/description/images)
    fluff: monsterData.fluff || null,
    
    // Store raw data for future reference
    _raw: monsterData
  };
}

/**
 * Create an EntityInstance from a template
 * @param {string} templateId - ID of the EntityTemplate
 * @param {Object} template - EntityTemplate object
 * @param {Object} overrides - Instance-specific overrides
 * @returns {Object} EntityInstance
 */
export function createEntityInstance(templateId, template, overrides = {}) {
  const instanceId = overrides.id || `${templateId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Get size information from template
  const sizeData = getSizeSpaceOccupation(template.size || 'M');
  const sizeScale = getSizeScale(template.size || 'M');

  return {
    id: instanceId,
    templateId,

    // Runtime state
    currentHP: overrides.currentHP !== undefined ? overrides.currentHP : template.hp.average,
    maxHP: overrides.maxHP !== undefined ? overrides.maxHP : template.hp.average,
    tempHP: overrides.tempHP || 0,

    // Conditions
    conditions: overrides.conditions || [],

    // Death saves
    deathSaves: overrides.deathSaves || { successes: 0, failures: 0 },

    // Exhaustion level (0-6)
    exhaustionLevel: overrides.exhaustionLevel || 0,

    // Custom name (e.g., "Goblin 1")
    customName: overrides.customName || null,

    // Position on map
    position: overrides.position || { x: 0, y: 0 },

    // Initiative
    initiative: overrides.initiative || null,

    // Notes
    notes: overrides.notes || '',

    // Size information for rendering and collision
    size: template.size || 'M',
    sizeScale: sizeScale,
    sizeOccupation: sizeData,

    // Timestamp
    createdAt: Date.now(),
    updatedAt: Date.now(),

    // AI Integration
    aiProfile: generateAIProfile(template)
  };
}

/**
 * Generates an AI Profile based on the monster's characteristics.
 * @param {Object} monster - The parsed monster template
 * @returns {Object} The AI profile object
 */
function generateAIProfile(monster) {
  // Default
  let role = AI_ROLES.SKIRMISHER;
  let profileId = 'goblin_basic_v1';

  // Check capabilities
  const isCaster = monster.spellcasting && monster.spellcasting.length > 0;

  // Access ability scores safely
  const str = monster.abilityScores?.str?.score || 10;
  const con = monster.abilityScores?.con?.score || 10;

  const isBrute = (con > 16 && str > 16);

  if (isCaster) {
    role = AI_ROLES.CASTER;
    profileId = 'lich_v1'; // Reusing existing caster profile
  } else if (isBrute) {
    role = AI_ROLES.BRUTE;
    profileId = 'zombie_brute_v1';
  }

  // Return the base profile but override role if needed
  // We ensure getAIProfile returns a default if profileId is not found
  const baseProfile = getAIProfile(profileId) || getAIProfile('goblin_basic_v1');

  return {
    ...baseProfile,
    role: role,
    id: `${(monster.name || 'monster').replace(/\s+/g, '_').toLowerCase()}_ai`
  };
}

/**
 * Get display name for an entity instance
 * @param {Object} instance - EntityInstance
 * @param {Object} template - EntityTemplate
 * @returns {string} Display name
 */
export function getEntityDisplayName(instance, template) {
  return instance.customName || template.name;
}

/**
 * Check if entity is alive
 * @param {Object} instance - EntityInstance
 * @returns {boolean} True if currentHP > 0
 */
export function isEntityAlive(instance) {
  return instance.currentHP > 0;
}

/**
 * Calculate remaining HP percentage
 * @param {Object} instance - EntityInstance
 * @returns {number} Percentage (0-100)
 */
export function getHPPercentage(instance) {
  if (instance.maxHP <= 0) return 0;
  return Math.max(0, Math.min(100, (instance.currentHP / instance.maxHP) * 100));
}

/**
 * Apply damage to an entity instance
 * @param {Object} instance - EntityInstance
 * @param {number} damage - Damage amount
 * @returns {Object} Updated instance
 */
export function applyDamage(instance, damage) {
  const actualDamage = Math.max(0, damage);
  
  // Apply to temp HP first
  let remainingDamage = actualDamage;
  let newTempHP = instance.tempHP;
  
  if (newTempHP > 0) {
    if (newTempHP >= remainingDamage) {
      newTempHP -= remainingDamage;
      remainingDamage = 0;
    } else {
      remainingDamage -= newTempHP;
      newTempHP = 0;
    }
  }
  
  // Apply remaining damage to current HP
  const newCurrentHP = Math.max(0, instance.currentHP - remainingDamage);
  
  return {
    ...instance,
    currentHP: newCurrentHP,
    tempHP: newTempHP,
    updatedAt: Date.now()
  };
}

/**
 * Heal an entity instance
 * @param {Object} instance - EntityInstance
 * @param {number} healing - Healing amount
 * @returns {Object} Updated instance
 */
export function applyHealing(instance, healing) {
  const actualHealing = Math.max(0, healing);
  const newCurrentHP = Math.min(instance.maxHP, instance.currentHP + actualHealing);
  
  return {
    ...instance,
    currentHP: newCurrentHP,
    updatedAt: Date.now()
  };
}

/**
 * Add temporary HP to an entity instance
 * @param {Object} instance - EntityInstance
 * @param {number} tempHP - Temporary HP amount
 * @returns {Object} Updated instance
 */
export function addTempHP(instance, tempHP) {
  const actualTempHP = Math.max(0, tempHP);
  
  // Temp HP doesn't stack - take the higher value
  const newTempHP = Math.max(instance.tempHP, actualTempHP);
  
  return {
    ...instance,
    tempHP: newTempHP,
    updatedAt: Date.now()
  };
}

/**
 * Toggle a condition on an entity instance
 * @param {Object} instance - EntityInstance
 * @param {string} condition - Condition name
 * @returns {Object} Updated instance
 */
export function toggleCondition(instance, condition) {
  const conditions = [...instance.conditions];
  const index = conditions.indexOf(condition);
  
  if (index >= 0) {
    conditions.splice(index, 1);
  } else {
    conditions.push(condition);
  }
  
  return {
    ...instance,
    conditions,
    updatedAt: Date.now()
  };
}
