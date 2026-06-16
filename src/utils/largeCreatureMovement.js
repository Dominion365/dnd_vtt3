/**
 * Large Creature Movement Utilities
 *
 * This module provides functions to handle movement validation for large creatures
 * that occupy multiple grid squares (Large, Huge, Gargantuan sizes)
 *
 * D&D 5e Movement Rules:
 * - You can move through a nonhostile creature's space
 * - You can move through a hostile creature's space only if it is at least 2 sizes larger or smaller
 * - You can NEVER willingly end your move in another creature's space (ally or enemy)
 */

import { getSizeSpaceOccupation, normalizeSizeToCode } from '../config/sizeModifiers';
import { isMovementBlocked } from './pathfinding';

/**
 * Size order for calculating size differences (D&D 5e)
 */
const SIZE_ORDER = { 'T': 0, 'S': 1, 'M': 2, 'L': 3, 'H': 4, 'G': 5 };

/**
 * Get the numeric size rank for a creature size code
 * @param {string|Array|Object} size - Creature size in any format
 * @returns {number} Size rank (0=Tiny, 5=Gargantuan)
 */
function getSizeRank(size) {
  const code = normalizeSizeToCode(size);
  return SIZE_ORDER[code] ?? 2; // Default to Medium
}

/**
 * Check if a moving creature can pass THROUGH another creature's space (D&D 5e rules)
 * - Allies (same isPlayer value) can always pass through each other
 * - Hostiles can pass through each other only if 2+ sizes apart
 *
 * @param {Object} movingEntity - The creature that is moving
 * @param {Object} blockingEntity - The creature occupying the space
 * @returns {boolean} True if the moving creature can pass through
 */
export function canCreaturePassThrough(movingEntity, blockingEntity) {
  if (!movingEntity || !blockingEntity) return true;
  if (movingEntity.id === blockingEntity.id) return true;

  // Check HP - dead creatures don't block
  const blockingHp = getEntityHp(blockingEntity);
  if (blockingHp <= 0) return true;

  // Allies can always pass through each other
  const isAlly = (movingEntity.isPlayer === blockingEntity.isPlayer);
  if (isAlly) return true;

  // Hostiles: can pass through if 2+ sizes apart
  const movingRank = getSizeRank(movingEntity.size);
  const blockingRank = getSizeRank(blockingEntity.size);
  const sizeDiff = Math.abs(movingRank - blockingRank);
  return sizeDiff >= 2;
}

/**
 * Get an entity's current HP from various possible formats
 */
function getEntityHp(entity) {
  if (typeof entity.hp === 'number' && !isNaN(entity.hp)) return entity.hp;
  if (typeof entity.hp === 'object' && entity.hp !== null) return entity.hp.current ?? entity.hp.value ?? 0;
  if (entity.hitPoints?.current !== undefined) return entity.hitPoints.current;
  if (entity.currentHP !== undefined) return entity.currentHP;
  return entity.maxHp ?? entity.maxHP ?? 1; // Assume alive if no HP data
}

/**
 * Check if a creature's target position overlaps with any other token
 * This is used to prevent creatures from ENDING their move on occupied squares.
 * Per D&D 5e: You can NEVER willingly end your move in another creature's space.
 *
 * @param {number} gridX - Target grid X position (top-left anchor)
 * @param {number} gridY - Target grid Y position (top-left anchor)
 * @param {string|Array|Object} size - Creature size code
 * @param {Array} allEntities - Array of all characters and enemies
 * @param {string} movingEntityId - ID of the creature that is moving (excluded from check)
 * @returns {boolean} True if the position is blocked by another token
 */
export function isPositionOccupiedByToken(gridX, gridY, size, allEntities, movingEntityId) {
  if (!allEntities || allEntities.length === 0) return false;

  const sizeOccupation = getSizeSpaceOccupation(size);
  const movingWidth = sizeOccupation.width || 1;
  const movingHeight = sizeOccupation.height || 1;

  // Build set of cells the moving creature would occupy at the target position
  const targetCells = new Set();
  for (let dx = 0; dx < movingWidth; dx++) {
    for (let dy = 0; dy < movingHeight; dy++) {
      targetCells.add(`${gridX + dx},${gridY + dy}`);
    }
  }

  // Check against all other living entities
  for (const entity of allEntities) {
    if (entity.id === movingEntityId) continue;
    if (entity.gridX === undefined || entity.gridY === undefined) continue;

    // Skip dead creatures
    const hp = getEntityHp(entity);
    if (hp <= 0) continue;

    // Get blocking entity's occupied cells
    const entityOccupation = getSizeSpaceOccupation(entity.size);
    const entityWidth = entityOccupation.width || 1;
    const entityHeight = entityOccupation.height || 1;

    for (let dx = 0; dx < entityWidth; dx++) {
      for (let dy = 0; dy < entityHeight; dy++) {
        const cellKey = `${entity.gridX + dx},${entity.gridY + dy}`;
        if (targetCells.has(cellKey)) {
          return true; // Position is occupied
        }
      }
    }
  }

  return false; // Position is free
}

/**
 * Check if a large creature can occupy a specific grid position
 * This checks if all squares that the creature occupies are valid for movement
 *
 * @param {number} gridX - Target grid X position (top-left corner of creature)
 * @param {number} gridY - Target grid Y position (top-left corner of creature)
 * @param {string} size - Creature size code (T, S, M, L, H, G)
 * @param {Array} walls - Array of wall objects
 * @param {number} gridSize - Size of each grid cell in pixels
 * @param {number} gridOffsetX - Grid offset X
 * @param {number} gridOffsetY - Grid offset Y
 * @param {Object} mapDataDimensions - Map dimensions for wall coordinate transformation
 * @param {boolean} isFreeGrid - Whether Free Grid mode is enabled
 * @param {HTMLCanvasElement} canvas - Canvas element for Free Grid coordinate calculations
 * @param {Object} gridConfig - Grid configuration object
 * @param {Array} [allEntities] - Optional: all characters/enemies for token overlap check
 * @param {string} [movingEntityId] - Optional: ID of the moving creature to exclude
 * @returns {boolean} - True if the creature can occupy this position, false otherwise
 */
export function canLargeCreatureOccupyPosition(gridX, gridY, size, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig, allEntities, movingEntityId) {
  // Get the space occupation for this creature size
  const sizeOccupation = getSizeSpaceOccupation(size);
  const occupationWidth = sizeOccupation.width || 1;
  const occupationHeight = sizeOccupation.height || 1;

  // If creature only occupies 1 square, use standard movement check
  if (occupationWidth <= 1 && occupationHeight <= 1) {
    // Still check token overlap if entities are provided
    if (allEntities && movingEntityId) {
      return !isPositionOccupiedByToken(gridX, gridY, size, allEntities, movingEntityId);
    }
    return true;
  }

  // Check if all occupied squares are valid for movement (walls check)
  for (let dx = 0; dx < occupationWidth; dx++) {
    for (let dy = 0; dy < occupationHeight; dy++) {
      const checkX = gridX + dx;
      const checkY = gridY + dy;

      // Check if this square is blocked by walls
      if (isMovementBlocked(checkX, checkY, checkX, checkY, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig)) {
        return false;
      }
    }
  }

  // Check token overlap if entities are provided
  if (allEntities && movingEntityId) {
    if (isPositionOccupiedByToken(gridX, gridY, size, allEntities, movingEntityId)) {
      return false;
    }
  }

  return true;
}

/**
 * Check if a large creature can move from one position to another
 * This validates that the movement path is clear for all squares the creature occupies
 *
 * @param {number} fromX - Starting grid X position
 * @param {number} fromY - Starting grid Y position
 * @param {number} toX - Target grid X position
 * @param {number} toY - Target grid Y position
 * @param {string} size - Creature size code (T, S, M, L, H, G)
 * @param {Array} walls - Array of wall objects
 * @param {number} gridSize - Size of each grid cell in pixels
 * @param {number} gridOffsetX - Grid offset X
 * @param {number} gridOffsetY - Grid offset Y
 * @param {Object} mapDataDimensions - Map dimensions for wall coordinate transformation
 * @param {boolean} isFreeGrid - Whether Free Grid mode is enabled
 * @param {HTMLCanvasElement} canvas - Canvas element for Free Grid coordinate calculations
 * @param {Object} gridConfig - Grid configuration object
 * @returns {boolean} - True if the creature can move to this position, false otherwise
 */
export function canLargeCreatureMove(fromX, fromY, toX, toY, size, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig) {
  // Get the space occupation for this creature size
  const sizeOccupation = getSizeSpaceOccupation(size);
  const occupationWidth = sizeOccupation.width || 1;
  const occupationHeight = sizeOccupation.height || 1;

  // If creature only occupies 1 square, use standard movement
  if (occupationWidth <= 1 && occupationHeight <= 1) {
    return true;
  }

  // Check if the target position is valid for the large creature
  if (!canLargeCreatureOccupyPosition(toX, toY, size, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig)) {
    return false;
  }

  // For large creatures, we need to check if the path between the occupied areas is clear
  // This is a simplified check - in a full implementation, we would need more complex pathfinding
  // that considers the creature's size during movement

  return true;
}

/**
 * Get the center position of a large creature
 * This is used for positioning the creature's token visually
 *
 * @param {number} gridX - Grid X position (top-left corner of creature)
 * @param {number} gridY - Grid Y position (top-left corner of creature)
 * @param {string} size - Creature size code (T, S, M, L, H, G)
 * @param {number} gridSize - Size of each grid cell in pixels
 * @param {number} gridOffsetX - Grid offset X
 * @param {number} gridOffsetY - Grid offset Y
 * @returns {Object} - Object with centerX and centerY properties
 */
export function getLargeCreatureCenter(gridX, gridY, size, gridSize, gridOffsetX, gridOffsetY) {
  const sizeOccupation = getSizeSpaceOccupation(size);
  const occupationWidth = sizeOccupation.width || 1;
  const occupationHeight = sizeOccupation.height || 1;

  // Calculate center position
  const centerX = gridOffsetX + gridX * gridSize + (occupationWidth * gridSize) / 2;
  const centerY = gridOffsetY + gridY * gridSize + (occupationHeight * gridSize) / 2;

  return { centerX, centerY };
}
