import { getAIProfile, AI_ROLES } from '../models/AIProfile';
import { findBestProfile } from './AIProfileLoader';
import { getSizeScale, getSizeSpaceOccupation, getSizeDisplayName } from '../config/sizeModifiers';

// ... (existing code) ...

/**
 * Generates an AI Profile based on the monster's characteristics.
 * @param {Object} monster - The parsed monster template
 * @returns {Object} The AI profile object
 */
export function generateAIProfile(monster) {
  console.log('[monsterDataParser] Generating AI profile for', monster.name);

  // 1. Try to find a curated XPHB profile first
  const bestProfile = findBestProfile(monster);
  if (bestProfile) {
    console.log('[monsterDataParser] Found curated profile:', bestProfile.id);
    return bestProfile;
  }

  // 2. Fallback to algorithmic generation
  let role = AI_ROLES.SKIRMISHER;
  let profileId = 'goblin_basic_v1';

  // Check capabilities
  const isCaster = monster.spellcasting && monster.spellcasting.length > 0;
  console.log('[monsterDataParser] isCaster:', isCaster);

  // Access ability scores safely
  const str = monster.abilityScores?.str?.score || 10;
  const con = monster.abilityScores?.con?.score || 10;
  console.log('[monsterDataParser] STR:', str, 'CON:', con);

  const isBrute = (con > 16 && str > 16);
  console.log('[monsterDataParser] isBrute:', isBrute);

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
  console.log('[monsterDataParser] Using profileId:', profileId, 'role:', role);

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

/**
 * Create a new entity instance from a template
 * @param {string} id - Unique ID for the new instance
 * @param {Object} template - The monster template
 * @returns {Object} New entity instance
 */
export function createEntityInstance(id, template) {
  // Safe extraction of AC
  let acValue = 10;
  if (Array.isArray(template.ac)) {
    const acEntry = template.ac[0];
    acValue = (typeof acEntry === 'object' && acEntry !== null) ? (acEntry.ac || 10) : (acEntry || 10);
  } else if (template.ac) {
    acValue = template.ac;
  }

  // Safe extraction of speed
  let speedValue = 30;
  if (template.speed) {
    if (typeof template.speed === 'number') speedValue = template.speed;
    else if (template.speed.walk) speedValue = template.speed.walk;
  }

  return {
    id: id,
    templateId: template.id || template.name,
    name: template.name,
    customName: template.name,
    role: template.role || 'skirmisher', // Default role
    size: template.size || 'M',
    type: 'monster',

    // Combat Stats
    hp: template.hp?.average || 10,
    maxHP: template.hp?.average || 10,
    currentHP: template.hp?.average || 10, // Legacy/New compat
    tempHP: 0,
    ac: acValue,
    speed: speedValue,

    // State
    conditions: [],
    cooldowns: {}, // For AI

    // AI
    aiProfile: template.aiProfile || null,

    // Legendary action points (reset to 3 at start of monster's own turn, consumed between turns)
    legendaryActionPointsRemaining: 0,

    // Position (to be set by spawner)
    gridX: 0,
    gridY: 0,

    // Timestamps
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

/**
 * Parse a raw 5etools monster object into a game-ready template
 * @param {Object} monster - Raw monster data from JSON
 * @returns {Object} Structured monster template with AI profile
 */
export function parse5eToolsMonster(monster) {
  // Generate or retrieve AI profile
  const aiProfile = generateAIProfile(monster);

  // Return a standardized template object
  // Map 5etools singular properties to plural components expectations
  return {
    ...monster,
    id: (monster.name || 'unknown').replace(/\s+/g, '_').toLowerCase(),
    aiProfile: aiProfile,

    // Map Action/Trait Arrays (5etools uses singular, some sources use plural)
    // Check both singular and plural property names for compatibility
    actions: Array.isArray(monster.action) ? monster.action : 
             (Array.isArray(monster.actions) ? monster.actions : []),
    traits: Array.isArray(monster.trait) ? monster.trait : 
            (Array.isArray(monster.traits) ? monster.traits : []),
    bonusActions: Array.isArray(monster.bonus) ? monster.bonus : 
                  (Array.isArray(monster.bonusActions) ? monster.bonusActions : []),
    reactions: Array.isArray(monster.reaction) ? monster.reaction : 
               (Array.isArray(monster.reactions) ? monster.reactions : []),
    legendaryActions: Array.isArray(monster.legendary) ? monster.legendary : 
                      (Array.isArray(monster.legendaryActions) ? monster.legendaryActions : []),
    mythicActions: Array.isArray(monster.mythic) ? monster.mythic : 
                   (Array.isArray(monster.mythicActions) ? monster.mythicActions : []),
    lairActions: Array.isArray(monster.lair) ? monster.lair : 
                 (Array.isArray(monster.lairActions) ? monster.lairActions : []),
    regionalEffects: Array.isArray(monster.regional) ? monster.regional : 
                     (Array.isArray(monster.regionalEffects) ? monster.regionalEffects : []),
    variants: Array.isArray(monster.variant) ? monster.variant : 
              (Array.isArray(monster.variants) ? monster.variants : []),

    spellcasting: Array.isArray(monster.spellcasting) ? monster.spellcasting : [],

    // Normalize Type
    type: typeof monster.type === 'string' ? monster.type : (monster.type?.type || 'unknown'),
    parsedType: monster.type, // Keep original complex type object if needed

    // Construct Ability Scores object expected by Components
    abilityScores: {
      str: { score: monster.str || 10, modifier: Math.floor(((monster.str || 10) - 10) / 2) },
      dex: { score: monster.dex || 10, modifier: Math.floor(((monster.dex || 10) - 10) / 2) },
      con: { score: monster.con || 10, modifier: Math.floor(((monster.con || 10) - 10) / 2) },
      int: { score: monster.int || 10, modifier: Math.floor(((monster.int || 10) - 10) / 2) },
      wis: { score: monster.wis || 10, modifier: Math.floor(((monster.wis || 10) - 10) / 2) },
      cha: { score: monster.cha || 10, modifier: Math.floor(((monster.cha || 10) - 10) / 2) }
    }
  };
}

/**
 * Parse CR string/number to numeric value
 * @param {string|number} cr - CR value (e.g. "1/4", "3", 5)
 * @returns {number} Numeric CR
 */
export function parseCR(cr) {
  if (cr === undefined || cr === null) return 0;
  if (typeof cr === 'number') return cr;
  if (typeof cr === 'string') {
    if (cr.includes('/')) {
      const [num, den] = cr.split('/');
      return parseInt(num) / parseInt(den);
    }
    return parseFloat(cr);
  }
  return 0;
}
