/**
 * A* Pathfinding implementation for grid-based tactical movement
 * Updated to use unified coordinate transformations for consistent grid behavior
 * Handles wall collision, doors, and movement range limits
 */

import { transformMapToCanvas, normalizeGridConfig } from './coordinateTransform.js';

class PathNode {
  constructor(gridX, gridY, g = 0, h = 0, parent = null) {
    this.gridX = gridX;
    this.gridY = gridY;
    this.g = g; // Cost from start
    this.h = h; // Heuristic to goal
    this.f = g + h; // Total cost
    this.parent = parent;
  }

  get key() {
    return `${this.gridX},${this.gridY}`;
  }
}

/**
 * Chebyshev distance heuristic (D&D 5e: diagonals cost the same as orthogonal)
 * This is better for 8-directional movement
 * Added a small tie-breaker to prefer more direct paths
 */
function heuristic(x1, y1, x2, y2) {
  const dx = Math.abs(x1 - x2);
  const dy = Math.abs(y1 - y2);
  // Chebyshev distance with small tie-breaker for straight paths
  // The 0.001 factor ensures paths going more directly toward goal are preferred
  return Math.max(dx, dy) + 0.001 * Math.min(dx, dy);
}

/**
 * Check if a wall segment blocks movement between two adjacent grid cells
 * Uses unified coordinate transformation system
 */
export function wallBlocksMovement(wall, fromX, fromY, toX, toY, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig = null) {
  if (!wall || !wall.c || wall.c.length !== 4) return false;
  
  // Early validation of input coordinates - if any are invalid, skip this wall check
  if (!Number.isFinite(fromX) || !Number.isFinite(fromY) || 
      !Number.isFinite(toX) || !Number.isFinite(toY)) {
    return false;
  }
  
  // Doors that are open don't block movement
  const isDoor = wall.door === 1 || wall.door === 2;
  if (isDoor && wall.ds === 1) return false; // Open door
  
  // All walls block movement (both white walls and light grey movement walls)
  // Only exception is open doors (handled above)
  
  const [wx1, wy1, wx2, wy2] = wall.c;
  
  // Validate wall coordinates are numeric
  if (!Number.isFinite(wx1) || !Number.isFinite(wy1) || 
      !Number.isFinite(wx2) || !Number.isFinite(wy2)) {
    return false;
  }
  
  // Use normalized grid configuration for consistent behavior
  const config = normalizeGridConfig(gridConfig, mapDataDimensions, gridSize);
  const effectiveGridSize = config.gridCellSize || 60; // Fallback to 60 if undefined
  const effectiveOffsetX = Number.isFinite(config.gridOffsetX) ? config.gridOffsetX : (Number.isFinite(gridOffsetX) ? gridOffsetX : 0);
  const effectiveOffsetY = Number.isFinite(config.gridOffsetY) ? config.gridOffsetY : (Number.isFinite(gridOffsetY) ? gridOffsetY : 0);
  
  // Ensure effectiveGridSize is valid
  if (!Number.isFinite(effectiveGridSize) || effectiveGridSize <= 0) {
    return false;
  }
  
  // Convert grid coordinates to canvas pixel coordinates (center of cells)
  const fromCenterX = effectiveOffsetX + fromX * effectiveGridSize + effectiveGridSize / 2;
  const fromCenterY = effectiveOffsetY + fromY * effectiveGridSize + effectiveGridSize / 2;
  const toCenterX = effectiveOffsetX + toX * effectiveGridSize + effectiveGridSize / 2;
  const toCenterY = effectiveOffsetY + toY * effectiveGridSize + effectiveGridSize / 2;
  
  // Validate movement center coordinates
  if (!Number.isFinite(fromCenterX) || !Number.isFinite(fromCenterY) ||
      !Number.isFinite(toCenterX) || !Number.isFinite(toCenterY)) {
    return false;
  }
  
  // Convert wall coordinates from map space to canvas space using unified transformation
  let p1, p2;
  try {
    p1 = transformMapToCanvas(
      wx1, wy1, mapDataDimensions, 
      effectiveGridSize, 
      effectiveOffsetX, effectiveOffsetY, 
      config, 
      isFreeGrid
    );
    p2 = transformMapToCanvas(
      wx2, wy2, mapDataDimensions, 
      effectiveGridSize, 
      effectiveOffsetX, effectiveOffsetY, 
      config, 
      isFreeGrid
    );
    
    // Validate transformed coordinates - silently skip invalid walls
    if (!p1 || !p2 || !Number.isFinite(p1.x) || !Number.isFinite(p1.y) || 
        !Number.isFinite(p2.x) || !Number.isFinite(p2.y)) {
      return false;
    }
  } catch (error) {
    // Silently skip walls that can't be transformed
    return false;
  }
  
  // Check if the movement line intersects with the wall line
  return lineSegmentsIntersect(
    fromCenterX, fromCenterY, toCenterX, toCenterY,
    p1.x, p1.y, p2.x, p2.y
  );
}

/**
 * Check if two line segments intersect
 * Note: All coordinate validation should be done BEFORE calling this function
 */
function lineSegmentsIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
  const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
  
  // Check for parallel or collinear lines
  if (Math.abs(denom) < 1e-10) return false; // Using epsilon instead of exact 0 to handle floating point precision
  
  const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
  const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom;
  
  // Check for numerical errors in calculations - silently return false
  if (!Number.isFinite(ua) || !Number.isFinite(ub)) {
    return false;
  }
  
  return ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1;
}

/**
 * Check if movement from one cell to another is blocked by walls
 * Uses unified coordinate system for consistent behavior
 */
export function isMovementBlocked(fromX, fromY, toX, toY, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig = null) {
  if (!walls) return false;
  
  // Validate input coordinates are finite numbers
  if (!Number.isFinite(fromX) || !Number.isFinite(fromY) ||
      !Number.isFinite(toX) || !Number.isFinite(toY)) {
    return true; // Block movement for invalid coordinates
  }
  
  // Use normalized grid configuration for boundary checks
  const config = normalizeGridConfig(gridConfig, mapDataDimensions, gridSize);
  
  // Check if coordinates are within grid bounds
  const effectiveGridWidth = config.gridColumns;
  const effectiveGridHeight = config.gridRows;
  
  // Ensure grid dimensions are valid
  if (!Number.isFinite(effectiveGridWidth) || !Number.isFinite(effectiveGridHeight) ||
      effectiveGridWidth <= 0 || effectiveGridHeight <= 0) {
    return true; // Block movement if grid dimensions are invalid
  }
  
  if (fromX < 0 || fromX >= effectiveGridWidth || fromY < 0 || fromY >= effectiveGridHeight ||
      toX < 0 || toX >= effectiveGridWidth || toY < 0 || toY >= effectiveGridHeight) {
    return true; // Block movement if coordinates are outside grid bounds
  }
  
  // Ensure walls is an array
  const wallArray = Array.isArray(walls) ? walls : [];
  if (wallArray.length === 0) return false;
  
  // Check all walls to see if any block this movement
  for (const wall of wallArray) {
    try {
      if (wallBlocksMovement(wall, fromX, fromY, toX, toY, config.gridCellSize, config.gridOffsetX, config.gridOffsetY, mapDataDimensions, isFreeGrid, canvas, config)) {
        return true;
      }
    } catch (error) {
      console.warn('Error in wall blocking check:', error);
      // Continue to check other walls if one causes an error
    }
  }
  
  return false;
}

/**
 * Get valid neighbors for a grid cell (8-directional movement for D&D 5e)
 * In D&D 5e, diagonal movement costs the same as orthogonal (5 ft per square)
 */
function getNeighbors(node, walls, gridWidth, gridHeight, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig = null) {
  const neighbors = [];
  // 8 directions: N, NE, E, SE, S, SW, W, NW
  const directions = [
    { dx: 0, dy: -1 },  // North
    { dx: 1, dy: -1 },  // Northeast
    { dx: 1, dy: 0 },   // East
    { dx: 1, dy: 1 },   // Southeast
    { dx: 0, dy: 1 },   // South
    { dx: -1, dy: 1 },  // Southwest
    { dx: -1, dy: 0 },  // West
    { dx: -1, dy: -1 }  // Northwest
  ];
  
  // Use normalized grid configuration for bounds checking
  const config = normalizeGridConfig(gridConfig, mapDataDimensions, gridSize);
  const effectiveGridWidth = config.gridColumns;
  const effectiveGridHeight = config.gridRows;
  
  for (const dir of directions) {
    const newX = node.gridX + dir.dx;
    const newY = node.gridY + dir.dy;
    
    // Check grid bounds using effective grid dimensions
    if (newX < 0 || newX >= effectiveGridWidth || newY < 0 || newY >= effectiveGridHeight) {
      continue;
    }
    
    // Check wall collision using unified coordinate system
    try {
      if (isMovementBlocked(node.gridX, node.gridY, newX, newY, walls, config.gridCellSize, config.gridOffsetX, config.gridOffsetY, mapDataDimensions, isFreeGrid, canvas, config)) {
        continue;
      }
      
      // For diagonal movement, also check that both adjacent orthogonal cells are passable
      // This prevents "corner cutting" through walls
      if (dir.dx !== 0 && dir.dy !== 0) {
        // Check horizontal adjacent cell
        if (isMovementBlocked(node.gridX, node.gridY, node.gridX + dir.dx, node.gridY, walls, config.gridCellSize, config.gridOffsetX, config.gridOffsetY, mapDataDimensions, isFreeGrid, canvas, config)) {
          continue;
        }
        // Check vertical adjacent cell
        if (isMovementBlocked(node.gridX, node.gridY, node.gridX, node.gridY + dir.dy, walls, config.gridCellSize, config.gridOffsetX, config.gridOffsetY, mapDataDimensions, isFreeGrid, canvas, config)) {
          continue;
        }
      }
    } catch (error) {
      console.error('Error in movement blocking check:', error);
      continue; // Skip this neighbor if there's an error
    }
    
    neighbors.push({ gridX: newX, gridY: newY });
  }
  
  return neighbors;
}

/**
 * A* pathfinding algorithm with unified coordinate transformations
 * @param {number} startX - Starting grid X
 * @param {number} startY - Starting grid Y
 * @param {number} endX - Target grid X
 * @param {number} endY - Target grid Y
 * @param {Array} walls - Array of wall objects
 * @param {number} maxDistance - Maximum path length (movement range)
 * @param {number} gridWidth - Grid width in cells
 * @param {number} gridHeight - Grid height in cells
 * @param {number} gridSize - Size of each grid cell in pixels
 * @param {number} gridOffsetX - Grid offset X
 * @param {number} gridOffsetY - Grid offset Y
 * @param {Object} mapDataDimensions - Map dimensions for wall coordinate transformation
 * @param {boolean} isFreeGrid - Whether Free Grid mode is enabled
 * @param {HTMLCanvasElement} canvas - Canvas element for Free Grid coordinate calculations
 * @returns {Array|null} - Array of {gridX, gridY} positions, or null if no path
 */
export function findPath(startX, startY, endX, endY, walls, maxDistance, gridWidth, gridHeight, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig = null) {
  // Early exit if start = end
  if (startX === endX && startY === endY) {
    return [{ gridX: startX, gridY: startY }];
  }
  
  // Use normalized grid configuration for bounds checking
  const config = normalizeGridConfig(gridConfig, mapDataDimensions, gridSize);
  const effectiveGridWidth = config.gridColumns;
  const effectiveGridHeight = config.gridRows;
  
  // Early exit if target is out of bounds
  if (endX < 0 || endX >= effectiveGridWidth || endY < 0 || endY >= effectiveGridHeight) {
    return null;
  }
  
  // Early exit if target is too far (Manhattan distance)
  const straightLineDistance = heuristic(startX, startY, endX, endY);
  if (maxDistance && straightLineDistance > maxDistance) {
    return null;
  }
  
  const openSet = [new PathNode(startX, startY, 0, heuristic(startX, startY, endX, endY))];
  const closedSet = new Set();
  const gScores = new Map();
  gScores.set(`${startX},${startY}`, 0);
  
  // Add iteration limit to prevent infinite loops in complex wall configurations
  const maxIterations = effectiveGridWidth * effectiveGridHeight; // At most one iteration per cell
  let iterations = 0;
  
  while (openSet.length > 0) {
    // Prevent infinite loops in complex wall configurations
    iterations++;
    if (iterations > maxIterations) {
      console.warn(`Pathfinding exceeded maximum iterations (${maxIterations}). Returning null to prevent crash.`);
      return null;
    }
    
    // Get node with lowest f score
    openSet.sort((a, b) => a.f - b.f);
    const current = openSet.shift();
    
    // Found the goal
    if (current.gridX === endX && current.gridY === endY) {
      const path = [];
      let node = current;
      while (node) {
        path.unshift({ gridX: node.gridX, gridY: node.gridY });
        node = node.parent;
      }
      
      // Check if path exceeds movement range
      if (maxDistance && path.length - 1 > maxDistance) {
        return null;
      }
      
      return path;
    }
    
    closedSet.add(current.key);
    
    // Get neighbors using unified coordinate system
    const neighbors = getNeighbors(current, walls, gridWidth, gridHeight, config.gridCellSize, config.gridOffsetX, config.gridOffsetY, mapDataDimensions, isFreeGrid, canvas, config);
    
    for (const neighborPos of neighbors) {
      const neighborKey = `${neighborPos.gridX},${neighborPos.gridY}`;
      
      if (closedSet.has(neighborKey)) continue;
      
      // In D&D 5e, diagonal movement costs the same as orthogonal (5ft per square)
      // Cost is always 1 regardless of direction
      const tentativeG = current.g + 1;
      
      // Early exit if this path is already too long
      if (maxDistance && tentativeG > maxDistance) continue;
      
      const currentG = gScores.get(neighborKey);
      
      if (currentG === undefined || tentativeG < currentG) {
        gScores.set(neighborKey, tentativeG);
        
        const h = heuristic(neighborPos.gridX, neighborPos.gridY, endX, endY);
        const neighbor = new PathNode(neighborPos.gridX, neighborPos.gridY, tentativeG, h, current);
        
        // Remove old instance if exists
        const existingIndex = openSet.findIndex(n => n.key === neighborKey);
        if (existingIndex !== -1) {
          openSet.splice(existingIndex, 1);
        }
        
        openSet.push(neighbor);
      }
    }
  }
  
  return null; // No path found
}

/**
 * Get all cells within movement range, considering walls
 * Uses unified coordinate transformations for consistent behavior
 * @returns {Set<string>} - Set of "x,y" keys for reachable cells
 */
export function getReachableCells(startX, startY, maxDistance, walls, gridWidth, gridHeight, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig = null) {
  const reachable = new Set();
  const visited = new Set();
  const queue = [{ gridX: startX, gridY: startY, distance: 0 }];
  
  reachable.add(`${startX},${startY}`);
  visited.add(`${startX},${startY}`);
  
  // Use normalized grid configuration
  const config = normalizeGridConfig(gridConfig, mapDataDimensions, gridSize);
  
  // Add iteration limit to prevent infinite loops in complex wall configurations
  const maxIterations = config.gridColumns * config.gridRows * 2; // At most 2 iterations per cell
  let iterations = 0;
  
  while (queue.length > 0) {
    // Prevent infinite loops in complex wall configurations
    iterations++;
    if (iterations > maxIterations) {
      console.warn(`getReachableCells exceeded maximum iterations (${maxIterations}). Returning current results to prevent crash.`);
      break;
    }
    
    const current = queue.shift();
    
    if (current.distance >= maxDistance) continue;
    
    const neighbors = getNeighbors(
      { gridX: current.gridX, gridY: current.gridY },
      walls,
      gridWidth,
      gridHeight,
      config.gridCellSize,
      config.gridOffsetX,
      config.gridOffsetY,
      mapDataDimensions,
      isFreeGrid,
      canvas,
      config
    );
    
    for (const neighbor of neighbors) {
      const key = `${neighbor.gridX},${neighbor.gridY}`;
      
      if (!visited.has(key)) {
        visited.add(key);
        reachable.add(key);
        queue.push({
          gridX: neighbor.gridX,
          gridY: neighbor.gridY,
          distance: current.distance + 1
        });
      }
    }
  }
  
  return reachable;
}
