import { findPath } from './pathfinding';

/**
 * Calculate a grid path with wall-aware pathfinding
 * This function wraps the A* pathfinding algorithm to provide a valid path
 * that respects walls and obstacles
 *
 * @param {number} startGridX - Starting grid X coordinate
 * @param {number} startGridY - Starting grid Y coordinate
 * @param {number} endGridX - Ending grid X coordinate
 * @param {number} endGridY - Ending grid Y coordinate
 * @param {Array} walls - Array of wall objects (optional, for pathfinding)
 * @param {number} gridWidth - Grid width in cells (optional)
 * @param {number} gridHeight - Grid height in cells (optional)
 * @param {number} gridSize - Size of grid cells in pixels (optional)
 * @param {number} gridOffsetX - Grid X offset (optional)
 * @param {number} gridOffsetY - Grid Y offset (optional)
 * @param {Object} mapDimensions - Map dimensions object (optional)
 * @param {boolean} isFreeGrid - Whether using free grid mode (optional)
 * @param {HTMLCanvasElement} canvas - Canvas element (optional)
 * @param {Object} gridConfig - Grid configuration object (optional)
 * @returns {Array} Array of {gridX, gridY} path positions
 */
export const calculateGridPath = (
  startGridX,
  startGridY,
  endGridX,
  endGridY,
  walls = null,
  gridWidth = null,
  gridHeight = null,
  gridSize = null,
  gridOffsetX = 0,
  gridOffsetY = 0,
  mapDimensions = null,
  isFreeGrid = false,
  canvas = null,
  gridConfig = null
) => {
  // If we have all the necessary parameters for pathfinding, use A* algorithm
  if (walls && gridWidth && gridHeight && gridSize !== null && mapDimensions) {
    let path;
    try {
      path = findPath(
        startGridX, startGridY,
        endGridX, endGridY,
        walls,
        null, // No max distance limit for ruler
        gridWidth,
        gridHeight,
        gridSize,
        gridOffsetX,
        gridOffsetY,
        mapDimensions,
        isFreeGrid,
        canvas,
        gridConfig
      );
    } catch (error) {
      console.error('Error in pathfinding for drag ruler:', error);
      path = null;
    }
    
    // If A* finds a valid path, return it
    if (path) return path;
  }
  
  // Fallback to simple Bresenham line algorithm if pathfinding unavailable or no path found
  
  // Fallback to simple Bresenham line algorithm if pathfinding unavailable or no path found
  const path = [];
  
  let x = startGridX;
  let y = startGridY;
  
  const dx = Math.abs(endGridX - startGridX);
  const dy = Math.abs(endGridY - startGridY);
  const sx = startGridX < endGridX ? 1 : -1;
  const sy = startGridY < endGridY ? 1 : -1;
  let err = dx - dy;
  
  while (true) {
    path.push({ gridX: x, gridY: y });
    
    if (x === endGridX && y === endGridY) break;
    
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
  
  return path;
};

export const calculatePathDistance = (path) => {
  if (!path || path.length === 0) return 0;
  return path.length - 1;
};

export const formatDistance = (squares, unit) => {
  if (unit === 'feet') {
    return `${squares * 5} ft`;
  }
  return `${squares} sq`;
};

export const getPathMidpoint = (path) => {
  if (!path || path.length === 0) return null;
  
  const midIndex = Math.floor(path.length / 2);
  return path[midIndex];
};