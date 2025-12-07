/**
 * compendiumTransformers.js
 * 
 * Utilities to transform compendium data into character model formats
 * Used when dragging items from compendium to character sheets
 */

/**
 * Generate a unique ID for items
 */
function generateId() {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Transform compendium item to character inventory item format
 * 
 * @param {Object} compendiumItem - Item from compendium
 * @param {string} compendiumItem.name - Item name
 * @param {string} compendiumItem.type - Item type
 * @param {string} [compendiumItem.rarity] - Item rarity
 * @param {number} [compendiumItem.weight] - Item weight
 * @param {number} [compendiumItem.value] - Item value in GP
 * @returns {Object} Inventory item
 */
export function transformCompendiumItem(compendiumItem) {
  if (!compendiumItem) return null;

  return {
    id: generateId(),
    name: compendiumItem.name,
    type: compendiumItem.type || 'adventuring gear',
    subtype: compendiumItem.subtype || compendiumItem.weaponCategory || compendiumItem.armorType,
    rarity: compendiumItem.rarity || 'common',
    weight: compendiumItem.weight || 0,
    value: compendiumItem.value || 0,
    quantity: 1,
    description: compendiumItem.description || compendiumItem.entries?.join('\n') || '',
    source: compendiumItem.source || 'Unknown',
    
    // Weapon properties
    damage: compendiumItem.damage,
    damageType: compendiumItem.damageType,
    properties: compendiumItem.properties || [],
    range: compendiumItem.range,
    
    // Armor properties
    armorClass: compendiumItem.ac || compendiumItem.armorClass,
    stealthDisadvantage: compendiumItem.stealthDisadvantage || false,
    strengthRequirement: compendiumItem.strengthRequirement || compendiumItem.strReq,
    
    // Magic item properties
    requiresAttunement: compendiumItem.requiresAttunement || compendiumItem.reqAttune || false,
    charges: compendiumItem.charges,
    
    // Item state
    equipped: false,
    equippedSlot: null,
    attuned: false,
    identified: compendiumItem.rarity === 'common' || compendiumItem.rarity === 'uncommon',
    
    // Original compendium data for reference
    _compendiumSource: {
      id: compendiumItem.id || compendiumItem._id,
      type: 'item',
      original: compendiumItem
    }
  };
}

/**
 * Transform compendium spell to character spell format
 * 
 * @param {Object} compendiumSpell - Spell from compendium
 * @returns {Object} Character spell
 */
export function transformCompendiumSpell(compendiumSpell) {
  if (!compendiumSpell) return null;

  return {
    id: generateId(),
    name: compendiumSpell.name,
    level: compendiumSpell.level || 0,
    school: compendiumSpell.school || 'evocation',
    castingTime: compendiumSpell.time?.[0] || compendiumSpell.castingTime || '1 action',
    range: compendiumSpell.range?.distance || compendiumSpell.range || 'Self',
    components: {
      verbal: compendiumSpell.components?.v || false,
      somatic: compendiumSpell.components?.s || false,
      material: compendiumSpell.components?.m || false,
      materials: compendiumSpell.components?.m?.text || compendiumSpell.materials || null
    },
    duration: compendiumSpell.duration?.[0]?.type || compendiumSpell.duration || 'Instantaneous',
    concentration: compendiumSpell.duration?.[0]?.concentration || false,
    ritual: compendiumSpell.meta?.ritual || false,
    description: compendiumSpell.entries?.join('\n\n') || compendiumSpell.description || '',
    higherLevels: compendiumSpell.entriesHigherLevel?.[0]?.entries?.join('\n') || compendiumSpell.higherLevels || null,
    classes: compendiumSpell.classes?.fromClassList?.map(c => c.name) || [],
    source: compendiumSpell.source || 'Unknown',
    
    // Spell state
    prepared: false,
    alwaysPrepared: false,
    
    // Original compendium data for reference
    _compendiumSource: {
      id: compendiumSpell.id || compendiumSpell._id,
      type: 'spell',
      original: compendiumSpell
    }
  };
}

/**
 * Transform compendium feat/feature to character feature format
 * 
 * @param {Object} compendiumFeat - Feat from compendium
 * @returns {Object} Character feature
 */
export function transformCompendiumFeat(compendiumFeat) {
  if (!compendiumFeat) return null;

  // Determine feature type
  let featureType = 'feat';
  if (compendiumFeat.featureType) {
    featureType = compendiumFeat.featureType;
  } else if (compendiumFeat.type === 'racial') {
    featureType = 'racial';
  } else if (compendiumFeat.type === 'class') {
    featureType = 'class';
  }

  return {
    id: generateId(),
    name: compendiumFeat.name,
    type: featureType,
    description: compendiumFeat.entries?.join('\n\n') || compendiumFeat.description || '',
    source: compendiumFeat.source || 'Unknown',
    level: compendiumFeat.level || null,
    prerequisite: compendiumFeat.prerequisite || null,
    
    // Feature usage tracking
    uses: compendiumFeat.uses || null,
    usesRemaining: compendiumFeat.uses?.value || null,
    rechargeType: compendiumFeat.uses?.recharge || null,
    
    // Passive effects
    modifiers: compendiumFeat.modifiers || [],
    bonuses: compendiumFeat.bonuses || {},
    
    // Original compendium data for reference
    _compendiumSource: {
      id: compendiumFeat.id || compendiumFeat._id,
      type: 'feat',
      original: compendiumFeat
    }
  };
}

/**
 * Transform compendium background to character background format
 * 
 * @param {Object} compendiumBackground - Background from compendium
 * @returns {Object} Character background data
 */
export function transformCompendiumBackground(compendiumBackground) {
  if (!compendiumBackground) return null;

  return {
    name: compendiumBackground.name,
    description: compendiumBackground.entries?.join('\n\n') || compendiumBackground.description || '',
    skillProficiencies: compendiumBackground.skillProficiencies || [],
    toolProficiencies: compendiumBackground.toolProficiencies || [],
    languages: compendiumBackground.languageProficiencies || [],
    equipment: compendiumBackground.startingEquipment || [],
    feature: compendiumBackground.feature || null,
    source: compendiumBackground.source || 'Unknown',
    
    _compendiumSource: {
      id: compendiumBackground.id || compendiumBackground._id,
      type: 'background',
      original: compendiumBackground
    }
  };
}

/**
 * Transform compendium race to character race format
 * 
 * @param {Object} compendiumRace - Race from compendium
 * @returns {Object} Character race data
 */
export function transformCompendiumRace(compendiumRace) {
  if (!compendiumRace) return null;

  return {
    name: compendiumRace.name,
    description: compendiumRace.entries?.join('\n\n') || compendiumRace.description || '',
    abilityScores: compendiumRace.ability || [],
    size: compendiumRace.size || 'Medium',
    speed: compendiumRace.speed?.walk || 30,
    languages: compendiumRace.languageProficiencies || [],
    traits: compendiumRace.entries?.filter(e => e.type === 'entries') || [],
    source: compendiumRace.source || 'Unknown',
    
    _compendiumSource: {
      id: compendiumRace.id || compendiumRace._id,
      type: 'race',
      original: compendiumRace
    }
  };
}

/**
 * Validate if compendium data can be transformed
 * 
 * @param {Object} data - Compendium data
 * @param {string} expectedType - Expected type ('item', 'spell', 'feat', etc.)
 * @returns {boolean} True if valid
 */
export function validateCompendiumData(data, expectedType) {
  if (!data || typeof data !== 'object') return false;
  if (!data.name) return false;
  
  // Type-specific validation
  switch (expectedType) {
    case 'item':
      return data.type !== undefined;
    case 'spell':
      return data.level !== undefined;
    case 'feat':
      return true; // Feats are flexible
    case 'background':
      return true;
    case 'race':
      return data.size !== undefined;
    default:
      return true;
  }
}

/**
 * Batch transform multiple items
 * 
 * @param {Array} items - Array of compendium items
 * @param {Function} transformer - Transformer function to use
 * @returns {Array} Transformed items
 */
export function batchTransform(items, transformer) {
  if (!Array.isArray(items)) return [];
  return items.map(item => transformer(item)).filter(Boolean);
}

/**
 * Get appropriate transformer for data type
 * 
 * @param {string} type - Data type ('item', 'spell', 'feat', etc.)
 * @returns {Function|null} Transformer function
 */
export function getTransformerForType(type) {
  const transformers = {
    item: transformCompendiumItem,
    spell: transformCompendiumSpell,
    feat: transformCompendiumFeat,
    background: transformCompendiumBackground,
    race: transformCompendiumRace
  };
  
  return transformers[type] || null;
}