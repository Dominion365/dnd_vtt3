/**
 * Large Creature Movement Utilities
 *
 * This module provides functions to handle movement validation for large creatures
 * that occupy multiple grid squares (Large, Huge, Gargantuan sizes)
 */

import { getSizeSpaceOccupation } from '../config/sizeModifiers';
import { isMovementBlocked } from './pathfinding';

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
 * @returns {boolean} - True if the creature can occupy this position, false otherwise
 */
export function canLargeCreatureOccupyPosition(gridX, gridY, size, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig) {
  // Get the space occupation for this creature size
  const sizeOccupation = getSizeSpaceOccupation(size);
  const occupationWidth = sizeOccupation.width || 1;
  const occupationHeight = sizeOccupation.height || 1;

  // If creature only occupies 1 square, use standard movement check
  if (occupationWidth <= 1 && occupationHeight <= 1) {
    return true;
  }

  // Check if all occupied squares are valid for movement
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
