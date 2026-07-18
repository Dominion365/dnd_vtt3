/**
 * targetSelection.js
 * Phase 7: Spell Casting Automation
 * 
 * Utilities for selecting and filtering spell targets
 */

/**
 * Get all entities within range of caster
 * @param {Object} caster - Caster entity
 * @param {number} range - Range in feet
 * @param {Object} gameState - Current game state
 * @returns {Array} Array of entities within range
 */
export function getEntitiesInRange(caster, range, gameState) {
  const rangeInSquares = Math.ceil(range / 5); // 5 feet per square
  const entities = [];

  // Get caster's grid position - check multiple sources
  // The caster object might not have gridX/gridY directly, so check tokens/board state
  let casterGridX = caster.gridX;
  let casterGridY = caster.gridY;
  
  // If caster doesn't have grid position, try to find it from playerCharacters Map
  // (The caster object may be a stripped version without grid position)
  if (casterGridX === undefined || casterGridY === undefined) {
    const pcFromMap = gameState.playerCharacters?.get(caster.id);
    if (pcFromMap) {
      casterGridX = pcFromMap.gridX;
      casterGridY = pcFromMap.gridY;
    }
  }
  
  // Also check entityInstances Map
  if (casterGridX === undefined || casterGridY === undefined) {
    const entityFromMap = gameState.entityInstances?.get(caster.id);
    if (entityFromMap) {
      casterGridX = entityFromMap.gridX;
      casterGridY = entityFromMap.gridY;
    }
  }
  
  // Try to find from tokens on board
  if (casterGridX === undefined || casterGridY === undefined) {
    const boardTokens = gameState.tokens || [];
    const casterToken = boardTokens.find(t => t.characterId === caster.id || t.id === caster.id);
    if (casterToken) {
      casterGridX = casterToken.gridX;
      casterGridY = casterToken.gridY;
    }
  }
  
  // Also check selectedChar which might have current position
  if ((casterGridX === undefined || casterGridY === undefined) && gameState.selectedChar?.id === caster.id) {
    casterGridX = gameState.selectedChar.gridX;
    casterGridY = gameState.selectedChar.gridY;
  }
  
  // If we still don't have caster position, we can't calculate distances
  if (casterGridX === undefined || casterGridY === undefined) {
    // Return all valid entities without distance filtering as fallback
    // This allows the user to at least see potential targets
  }
  
  // Create a caster object with normalized position for distance calculations
  const casterWithPosition = {
    ...caster,
    gridX: casterGridX,
    gridY: casterGridY
  };

  const boardTokens = [
    ...(Array.isArray(gameState.tokens) ? gameState.tokens : []),
    ...(Array.isArray(gameState.dummyTokens) ? gameState.dummyTokens : [])
  ];
  const findEntityToken = (entityId) => boardTokens.find(token => [
    token.id,
    token.characterId,
    token.entityId,
    token.instanceId,
    token.boundEntityId
  ].some(candidateId => candidateId != null && String(candidateId) === String(entityId)));

  // Collect all entities from both new Map-based storage and legacy array storage
  const entitySources = [
    // New Map-based storage (used in main game)
    ...Array.from(gameState.playerCharacters?.values() || []),
    ...Array.from(gameState.entityInstances?.values() || []),
    // Legacy array storage (used in Gauntlet/Tutorial fights)
    ...(Array.isArray(gameState.characters) ? gameState.characters : []),
    ...(Array.isArray(gameState.enemies) ? gameState.enemies : [])
  ];
  const allEntities = [...new Map(entitySources
    .filter(entity => entity?.id != null)
    .map(entity => [String(entity.id), entity])).values()];

  allEntities.forEach(entity => {
    // Skip caster (usually)
    if (entity.id === caster.id) return;

    // Skip dead entities - handle multiple HP formats
    const currentHp = entity.hp ?? entity.hitPoints?.current ?? entity.currentHp ?? entity.currentHP ?? 1;
    if (currentHp <= 0) {
      return;
    }
    
    // Get entity's grid position - also check tokens if needed
    let entityGridX = entity.gridX;
    let entityGridY = entity.gridY;
    
    // If entity doesn't have grid position, try to find from tokens
    if (entityGridX === undefined || entityGridY === undefined) {
      const entityToken = findEntityToken(entity.id);
      if (entityToken) {
        entityGridX = entityToken.gridX;
        entityGridY = entityToken.gridY;
      }
    }
    
    // Skip if entity still has no position
    if (entityGridX === undefined || entityGridY === undefined) {
      return;
    }
    
    const entityWithPosition = { ...entity, gridX: entityGridX, gridY: entityGridY };
    
    const distance = calculateDistance(casterWithPosition, entityWithPosition);
    
    // If caster has no position, include all entities (fallback mode)
    const inRange = (casterGridX === undefined || casterGridY === undefined) || distance <= rangeInSquares;
    
    if (inRange) {
      entities.push({ 
        ...entityWithPosition,
        hp: currentHp, // Normalize HP for display
        maxHp: entity.maxHp ?? entity.hitPoints?.max ?? entity.hpMax ?? entity.maxHP ?? currentHp,
        distance: isNaN(distance) ? 0 : distance,
        distanceInFeet: isNaN(distance) ? 0 : distance * 5 
      });
    }
  });

  return entities;
}

/**
 * Filter entities by line of sight
 * @param {Object} caster - Caster entity
 * @param {Array} entities - Array of entities to filter
 * @param {Object} gameState - Current game state
 * @returns {Array} Entities visible to caster
 */
export function filterByLineOfSight(caster, entities, gameState) {
  // If fog of war is disabled, all entities are visible
  if (!gameState.settings?.fogOfWarEnabled) {
    return entities;
  }
  
  // In Gauntlet Arena mode, dim visibility allows seeing all entities
  if (gameState.settings?.gauntletArenaMode) {
    return entities;
  }

  // Use existing vision system to check visibility
  const visibleCells = gameState.visibleCells || new Set();
  
  return entities.filter(entity => {
    const cellKey = `${entity.gridX},${entity.gridY}`;
    return visibleCells.has(cellKey);
  });
}

/**
 * Filter entities by spell type (allies vs enemies)
 * @param {Object} spell - Spell object
 * @param {Array} entities - Array of entities to filter
 * @param {Object} caster - Caster entity
 * @returns {Array} Filtered entities
 */
export function filterBySpellType(spell, entities, caster) {
  const spellIntent = determineSpellIntent(spell);

  return entities.filter(entity => {
    const isAlly = areEntitiesAllied(caster, entity);
    
    // Healing/buff spells target allies
    if (spellIntent === 'healing' || spellIntent === 'buff') {
      return isAlly;
    }
    
    // Damage/debuff spells target enemies
    if (spellIntent === 'damage' || spellIntent === 'debuff') {
      return !isAlly;
    }
    
    // Utility spells can target anyone
    return true;
  });
}

/**
 * Get entities in caster's field of view
 * @param {Object} caster - Caster entity
 * @param {Object} gameState - Current game state
 * @returns {Array} Entities in field of view
 */
export function getEntitiesInFieldOfView(caster, gameState) {
  const allEntities = [
    ...Array.from(gameState.playerCharacters?.values() || []),
    ...Array.from(gameState.entityInstances?.values() || [])
  ];

  // If fog of war disabled, return all entities except caster
  if (!gameState.settings?.fogOfWarEnabled) {
    return allEntities.filter(e => e.id !== caster.id && e.hp > 0);
  }

  // Filter by visible cells
  const visibleCells = gameState.visibleCells || new Set();
  
  return allEntities.filter(entity => {
    if (entity.id === caster.id) return false;
    if (entity.hp <= 0) return false;
    
    const cellKey = `${entity.gridX},${entity.gridY}`;
    return visibleCells.has(cellKey);
  });
}

/**
 * Calculate grid distance between two entities
 * @param {Object} entity1 - First entity
 * @param {Object} entity2 - Second entity
 * @returns {number} Distance in grid squares (Chebyshev distance)
 */
export function calculateDistance(entity1, entity2) {
  const dx = Math.abs(entity1.gridX - entity2.gridX);
  const dy = Math.abs(entity1.gridY - entity2.gridY);
  return Math.max(dx, dy); // D&D 5e grid distance
}

/**
 * Determine spell intent from properties
 * @param {Object} spell - Spell object
 * @returns {string} 'healing' | 'damage' | 'buff' | 'debuff' | 'utility'
 */
export function determineSpellIntent(spell) {
  const name = spell.name?.toLowerCase() || '';
  const description = (spell.description || '').toLowerCase();
  const entries = Array.isArray(spell.entries) 
    ? spell.entries.join(' ').toLowerCase() 
    : '';

  // Check for healing
  if (name.includes('cure') || 
      name.includes('heal') || 
      description.includes('regain hit points') ||
      entries.includes('regain hit points') ||
      spell.healing) {
    return 'healing';
  }

  // Check for damage
  if (spell.damage || 
      spell.attackRoll || 
      spell.damageInflict || 
      name.includes('bolt') ||
      name.includes('missile') ||
      name.includes('arrow')) {
    return 'damage';
  }

  if (spell.conditionInflict?.length || ['bane', 'slow'].includes(name)) {
    return 'debuff';
  }

  // Check for buffs
  if (description.includes('grant') || 
      description.includes('bonus to') ||
      entries.includes('bonus to') ||
      name.includes('bless') ||
      name.includes('enhance')) {
    return 'buff';
  }

  // Check for debuffs
  if (spell.savingThrow && 
      (description.includes('suffer') || 
       entries.includes('suffer') ||
       spell.conditionInflict)) {
    return 'debuff';
  }

  return 'utility';
}

const AREA_TAG_SHAPES = {
  C: 'cube',
  H: 'hemisphere',
  L: 'line',
  N: 'cone',
  Q: 'square',
  R: 'circle',
  S: 'sphere',
  W: 'wall',
  Y: 'cylinder'
};

const NUMBER_WORDS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12
};

export const getSpellRulesText = (spell = {}) => {
  const source = [spell.entries || spell.description || '', spell.entriesHigherLevel || ''];
  return JSON.stringify(source)
    .replace(/\{@[^ ]+\s+([^}|]+)[^}]*}/g, '$1')
    .replace(/["{}\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
};

const extractTargetCount = (spell, rulesText) => {
  if (Number.isFinite(Number(spell.targets))) return Math.max(1, Number(spell.targets));

  const numericMatch = rulesText.match(/(?:up to|choose)\s+(\d+)\s+(?:willing\s+)?creatures?/i);
  if (numericMatch) return Math.max(1, Number(numericMatch[1]));

  const wordPattern = Object.keys(NUMBER_WORDS).join('|');
  const wordMatch = rulesText.match(new RegExp(`(?:up to|choose)\\s+(${wordPattern})\\s+(?:willing\\s+)?creatures?`, 'i'));
  if (wordMatch) return NUMBER_WORDS[wordMatch[1].toLowerCase()] || 1;

  const projectileMatch = rulesText.match(new RegExp(`(?:create|fire|produce|hurl)\\s+(${wordPattern}|\\d+)\\s+(?:glowing\\s+)?(?:rays|beams|darts|missiles)`, 'i'));
  if (projectileMatch) return NUMBER_WORDS[projectileMatch[1].toLowerCase()] || Number(projectileMatch[1]) || 1;

  if (rulesText.includes('three glowing darts')) return 3;
  return 1;
};

const extractAreaSize = (spell, shape, rangeFeet, rulesText) => {
  const escapedShape = shape === 'sphere' ? '(?:sphere|radius)' : shape;
  const shapeMatch = rulesText.match(new RegExp(`(\\d+)-foot(?:-radius)?\\s+${escapedShape}`, 'i'));
  const radiusMatch = rulesText.match(/(\d+)-foot[- ]radius/i);
  const diameterMatch = rulesText.match(/(\d+)-foot[- ]diameter/i);
  if (shapeMatch) return Number(shapeMatch[1]);
  if (radiusMatch && ['sphere', 'circle', 'cylinder', 'hemisphere'].includes(shape)) return Number(radiusMatch[1]);
  if (diameterMatch && ['sphere', 'circle', 'cylinder', 'hemisphere'].includes(shape)) return Number(diameterMatch[1]) / 2;
  return rangeFeet || 5;
};

const extractLineWidth = (spell, rulesText) => {
  if (Number.isFinite(Number(spell.aoe?.width))) return Number(spell.aoe.width);
  const widthMatch = rulesText.match(/(\d+)\s+feet\s+wide|width\s+of\s+(\d+)\s+feet/i);
  return Number(widthMatch?.[1] || widthMatch?.[2] || 5);
};

export const isPlayerAlignedEntity = (entity = {}) => (
  entity.isFriendly === true ||
  entity.friendly === true ||
  entity.isAlly === true ||
  String(entity.disposition || '').toLowerCase() === 'friendly' ||
  entity.isPlayer === true ||
  String(entity.type || '').toLowerCase() === 'pc' ||
  entity.characterClass !== undefined ||
  entity.class !== undefined
);

export const areEntitiesAllied = (entityA = {}, entityB = {}) => {
  if (entityA.id != null && entityB.id != null && String(entityA.id) === String(entityB.id)) {
    return true;
  }

  const teamA = entityA.teamId ?? entityA.team;
  const teamB = entityB.teamId ?? entityB.team;
  if (teamA != null && teamB != null) {
    return String(teamA) === String(teamB);
  }

  return isPlayerAlignedEntity(entityA) === isPlayerAlignedEntity(entityB);
};

export const getSpellTargetingProfile = (spell = {}, castLevel = spell.level || 0, casterLevel = 1) => {
  const rulesText = getSpellRulesText(spell);
  const intent = determineSpellIntent(spell);
  const range = spell.range || {};
  const rangeType = String(range.type || '').toLowerCase();
  const distanceType = String(range.distance?.type || '').toLowerCase();
  const rangeFeet = parseRange(range);
  const areaTags = new Set((spell.areaTags || []).map(tag => String(tag).toUpperCase()));
  const shapeFromRange = ['cone', 'cube', 'hemisphere', 'line', 'radius', 'sphere'].includes(rangeType)
    ? ({ radius: 'sphere', ...Object.fromEntries(['cone', 'cube', 'hemisphere', 'line', 'sphere'].map(shape => [shape, shape])) })[rangeType]
    : null;
  const shapeFromTag = [...areaTags].map(tag => AREA_TAG_SHAPES[tag]).find(Boolean) || null;
  const shape = spell.aoe?.type || shapeFromRange || shapeFromTag;
  const isTemplate = Boolean(shape);
  const centeredOnCaster = isTemplate && ['radius', 'sphere', 'hemisphere'].includes(rangeType);
  const directional = isTemplate && ['cone', 'line', 'cube'].includes(rangeType);
  const selfOnly = !isTemplate && (distanceType === 'self' || rangeType === 'self');
  const maxTargets = areaTags.has('MT') ? extractTargetCount(spell, rulesText) : 1;
  const explicitlyHostileOnly = /hostile creature|enemy you can see/.test(rulesText);

  let targetAffinity = 'any';
  if (selfOnly) targetAffinity = 'self';
  else if (/willing creature|willing creatures|your allies/.test(rulesText)) targetAffinity = 'ally';
  else if (explicitlyHostileOnly) targetAffinity = 'enemy';
  else if (intent === 'healing' || intent === 'buff') targetAffinity = 'ally';
  else if (intent === 'damage' || intent === 'debuff') targetAffinity = 'enemy';

  const baseTargets = extractTargetCount(spell, rulesText);
  const upcastTargets = /one additional (?:creature|target) for each slot level above/i.test(rulesText)
    ? Math.max(0, Number(castLevel) - Number(spell.level || 0))
    : /one (?:additional|more) (?:ray|dart|beam) for each slot level above/i.test(rulesText)
      ? Math.max(0, Number(castLevel) - Number(spell.level || 0))
    : 0;
  const cantripProjectiles = spell.level === 0 && /two beams at 5th level, three beams at 11th level, and four beams at 17th level/i.test(rulesText)
    ? casterLevel >= 17 ? 4 : casterLevel >= 11 ? 3 : casterLevel >= 5 ? 2 : 1
    : 1;
  const resolvedMaxTargets = Math.max(maxTargets, baseTargets + upcastTargets, cantripProjectiles);
  const type = isTemplate ? 'aoe' : selfOnly ? 'self' : resolvedMaxTargets > 1 ? 'multi' : 'single';
  const excludesChosenCreatures = /designate any number of creatures.*unaffected|creatures? of your choice.*unaffected|each creature you choose/i.test(rulesText);

  return {
    type,
    intent,
    targetAffinity,
    allowsFriendlyFire: intent === 'damage' && !explicitlyHostileOnly,
    maxTargets: resolvedMaxTargets,
    range: selfOnly || centeredOnCaster ? 0 : rangeFeet,
    shape: isTemplate ? shape : null,
    size: isTemplate ? extractAreaSize(spell, shape, rangeFeet, rulesText) : 0,
    width: shape === 'line' || shape === 'wall' ? extractLineWidth(spell, rulesText) : 0,
    centeredOnCaster,
    directional,
    selectiveArea: isTemplate && (areaTags.has('MT') || excludesChosenCreatures),
    requiresConfirmation: true
  };
};

export const isValidSpellTarget = (profile, caster, target) => {
  if (!profile || !caster || !target) return false;
  if (profile.targetAffinity === 'self') return String(caster.id) === String(target.id);
  if (profile.targetAffinity === 'any') return true;
  const isAlly = areEntitiesAllied(caster, target);
  if (profile.targetAffinity === 'enemy' && isAlly && profile.allowsFriendlyFire) return true;
  return profile.targetAffinity === 'ally' ? isAlly : !isAlly;
};

export const isFriendlyFireSpellTarget = (profile, caster, target) => (
  profile?.intent === 'damage' && areEntitiesAllied(caster, target)
);

export const isAutoSuggestedSpellTarget = (profile, caster, target) => (
  isValidSpellTarget(profile, caster, target) &&
  !isFriendlyFireSpellTarget(profile, caster, target)
);

/**
 * Get suggested targets for spell
 * @param {Object} spell - Spell object
 * @param {Object} caster - Caster entity
 * @param {Object} gameState - Current game state
 * @returns {Array} Suggested targets with metadata
 */
export function getSuggestedTargets(spell, caster, gameState) {
  const profile = getSpellTargetingProfile(spell, gameState.spellCastingState?.spellLevel ?? spell.level ?? 0);
  if (profile.type === 'self') {
    return [{
      ...caster,
      hp: caster.hp ?? caster.hitPoints?.current ?? 1,
      maxHp: caster.maxHp ?? caster.hitPoints?.max ?? caster.hp ?? 1,
      distance: 0,
      distanceInFeet: 0
    }];
  }

  const range = profile.range;
  
  // Get entities in range
  let targets = getEntitiesInRange(caster, range, gameState);
  
  // Filter by line of sight
  targets = filterByLineOfSight(caster, targets, gameState);
  
  targets = targets.filter(target => isValidSpellTarget(profile, caster, target));

  const rulesText = getSpellRulesText(spell);
  const casterCanBeSelected = profile.type !== 'aoe' &&
    profile.targetAffinity !== 'enemy' &&
    !rulesText.includes('another creature') &&
    !rulesText.includes('other creature');
  if (casterCanBeSelected && !targets.some(target => String(target.id) === String(caster.id))) {
    targets.unshift({
      ...caster,
      hp: caster.hp ?? caster.hitPoints?.current ?? 1,
      maxHp: caster.maxHp ?? caster.hitPoints?.max ?? caster.hp ?? 1,
      distance: 0,
      distanceInFeet: 0
    });
  }
  
  // Keep manual friendly-fire options available, but always rank them after
  // ordinary targets so no suggestion UI can mistake them for recommendations.
  targets.sort((a, b) => {
    const suggestionRank = Number(isAutoSuggestedSpellTarget(profile, caster, b)) -
      Number(isAutoSuggestedSpellTarget(profile, caster, a));
    return suggestionRank || a.distance - b.distance;
  });
  
  return targets;
}

/**
 * Parse spell range to feet
 * @param {string|number} range - Range string or number
 * @returns {number} Range in feet
 */
export function parseRange(range) {
  if (typeof range === 'number') return range;
  if (!range || range === 'Self') return 0;
  if (range === 'Touch') return 5;
  if (range === 'Unlimited') return Infinity;

  // Handle object format: { type: 'point', distance: { ... } }
  if (typeof range === 'object') {
    if (range.distance?.type === 'self') return 0;
    if (range.distance?.type === 'touch') return 5;
    if (range.distance?.type === 'unlimited' || range.distance?.type === 'sight') return Infinity;
    if (range.distance && range.distance.amount) {
      return range.distance.amount;
    }
    if (range.type === 'point' && typeof range.distance === 'number') {
      return range.distance;
    }
  }

  // Parse string format: "60 feet", "120 ft"
  const match = String(range).match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 60;
}

/**
 * Check if position is within range of caster
 * @param {Object} caster - Caster entity
 * @param {Object} position - { gridX, gridY }
 * @param {number} range - Range in feet
 * @returns {boolean} True if in range
 */
export function isPositionInRange(caster, position, range) {
  const rangeInSquares = Math.ceil(range / 5);
  const distance = calculateDistance(caster, position);
  return distance <= rangeInSquares;
}

/**
 * Get all valid positions for AoE placement
 * @param {Object} caster - Caster entity
 * @param {number} range - Range in feet
 * @param {Object} gameState - Current game state
 * @returns {Array} Array of valid positions
 */
export function getValidAoEPositions(caster, range, gameState) {
  const rangeInSquares = Math.ceil(range / 5);
  const positions = [];
  
  const gridConfig = gameState.gridConfiguration;
  if (!gridConfig) return positions;

  for (let dx = -rangeInSquares; dx <= rangeInSquares; dx++) {
    for (let dy = -rangeInSquares; dy <= rangeInSquares; dy++) {
      const distance = Math.max(Math.abs(dx), Math.abs(dy));
      if (distance <= rangeInSquares) {
        positions.push({
          gridX: caster.gridX + dx,
          gridY: caster.gridY + dy,
          distance
        });
      }
    }
  }
  
  return positions;
}

export default {
  getEntitiesInRange,
  filterByLineOfSight,
  filterBySpellType,
  getEntitiesInFieldOfView,
  calculateDistance,
  determineSpellIntent,
  getSuggestedTargets,
  parseRange,
  isPositionInRange,
  getValidAoEPositions
};
