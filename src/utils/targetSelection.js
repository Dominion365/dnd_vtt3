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

  // Collect all entities from both new Map-based storage and legacy array storage
  const allEntities = [
    // New Map-based storage (used in main game)
    ...Array.from(gameState.playerCharacters?.values() || []),
    ...Array.from(gameState.entityInstances?.values() || []),
    // Legacy array storage (used in Gauntlet/Tutorial fights)
    ...(Array.isArray(gameState.characters) ? gameState.characters : []),
    ...(Array.isArray(gameState.enemies) ? gameState.enemies : [])
  ];

  allEntities.forEach(entity => {
    // Skip caster (usually)
    if (entity.id === caster.id) return;

    // Skip dead entities - handle multiple HP formats
    const currentHp = entity.hp ?? entity.hitPoints?.current ?? entity.currentHp ?? 1;
    if (currentHp <= 0) {
      return;
    }
    
    // Skip entities without valid grid positions
    if (entity.gridX === undefined || entity.gridY === undefined) {
      return;
    }

    // Get entity's grid position - also check tokens if needed
    let entityGridX = entity.gridX;
    let entityGridY = entity.gridY;
    
    // If entity doesn't have grid position, try to find from tokens
    if (entityGridX === undefined || entityGridY === undefined) {
      const boardTokens = gameState.tokens || [];
      const entityToken = boardTokens.find(t => t.characterId === entity.id || t.id === entity.id);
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
        maxHp: entity.maxHp ?? entity.hitPoints?.max ?? entity.hpMax ?? currentHp,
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

  // Determine if caster is a player character
  // Check multiple properties to be robust
  const casterIsPlayer = caster.isPlayer === true || 
                         caster.type === 'PC' || 
                         caster.characterClass !== undefined ||
                         caster.class !== undefined;

  return entities.filter(entity => {
    // Determine if entity is a player character
    const entityIsPlayer = entity.isPlayer === true || 
                           entity.type === 'PC' || 
                           entity.characterClass !== undefined ||
                           entity.class !== undefined;
    
    // Healing/buff spells target allies
    if (spellIntent === 'healing' || spellIntent === 'buff') {
      return entityIsPlayer === casterIsPlayer;
    }
    
    // Damage/debuff spells target enemies
    if (spellIntent === 'damage' || spellIntent === 'debuff') {
      return entityIsPlayer !== casterIsPlayer;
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

/**
 * Get suggested targets for spell
 * @param {Object} spell - Spell object
 * @param {Object} caster - Caster entity
 * @param {Object} gameState - Current game state
 * @returns {Array} Suggested targets with metadata
 */
export function getSuggestedTargets(spell, caster, gameState) {
  const range = parseRange(spell.range);
  
  // Get entities in range
  let targets = getEntitiesInRange(caster, range, gameState);
  
  // Filter by line of sight
  targets = filterByLineOfSight(caster, targets, gameState);
  
  // Filter by spell type
  const spellIntent = determineSpellIntent(spell);
  targets = filterBySpellType(spell, targets, caster);
  
  // Sort by distance
  targets.sort((a, b) => a.distance - b.distance);
  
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
