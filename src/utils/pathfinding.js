/**
 * A* Pathfinding implementation for grid-based tactical movement
 * Updated to use unified coordinate transformations for consistent grid behavior
 * Handles wall collision, doors, and movement range limits
 */

import { transformMapToCanvas, normalizeGridConfig } from './coordinateTransform.js';

// PERFORMANCE OPTIMIZATION: Cache for transformed wall coordinates
// Walls rarely change during gameplay, so we cache their canvas coordinates
// to avoid expensive transformations every frame
const wallTransformCache = {
  walls: null,           // Reference to the walls array
  wallCount: 0,          // Number of walls when cache was built
  configHash: null,      // Hash of grid configuration
  transformedWalls: null // Map of wall index -> {p1, p2, blocksMovement, isDoor, isOpen}
};

/**
 * Build or retrieve cached transformed wall coordinates
 * Only rebuilds if walls array or grid config has changed
 */
function getTransformedWalls(walls, mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, gridConfig, isFreeGrid) {
  if (!walls || !Array.isArray(walls) || walls.length === 0) {
    return [];
  }

  // Create a config hash to detect config changes
  const config = normalizeGridConfig(gridConfig, mapDataDimensions, gridSize);
  const effectiveGridSize = config.gridCellSize || 60;
  const effectiveOffsetX = Number.isFinite(config.gridOffsetX) ? config.gridOffsetX : (Number.isFinite(gridOffsetX) ? gridOffsetX : 0);
  const effectiveOffsetY = Number.isFinite(config.gridOffsetY) ? config.gridOffsetY : (Number.isFinite(gridOffsetY) ? gridOffsetY : 0);

  const configHash = `${effectiveGridSize},${effectiveOffsetX},${effectiveOffsetY},${isFreeGrid},${config.scaleFactorX || 1},${config.scaleFactorY || 1},${config.mapPixelWidth || 0},${config.mapPixelHeight || 0}`;

  // Check if cache is still valid
  if (wallTransformCache.walls === walls &&
    wallTransformCache.wallCount === walls.length &&
    wallTransformCache.configHash === configHash &&
    wallTransformCache.transformedWalls) {
    return wallTransformCache.transformedWalls;
  }

  // Rebuild cache
  const transformedWalls = [];

  for (let i = 0; i < walls.length; i++) {
    const wall = walls[i];
    if (!wall || !wall.c || wall.c.length !== 4) continue;

    const [wx1, wy1, wx2, wy2] = wall.c;

    // Validate wall coordinates
    if (!Number.isFinite(wx1) || !Number.isFinite(wy1) ||
      !Number.isFinite(wx2) || !Number.isFinite(wy2)) {
      continue;
    }

    // Determine wall properties once
    const isDoor = wall.door === 1 || wall.door === 2;
    const isOpen = wall.ds === 1;
    const blocksMovement = wall.move === 20 || wall.sight === 20 || (!wall.move && !wall.sight);

    // Transform coordinates
    try {
      const p1 = transformMapToCanvas(
        wx1, wy1, mapDataDimensions,
        effectiveGridSize,
        effectiveOffsetX, effectiveOffsetY,
        config,
        isFreeGrid
      );
      const p2 = transformMapToCanvas(
        wx2, wy2, mapDataDimensions,
        effectiveGridSize,
        effectiveOffsetX, effectiveOffsetY,
        config,
        isFreeGrid
      );

      if (!p1 || !p2 || !Number.isFinite(p1.x) || !Number.isFinite(p1.y) ||
        !Number.isFinite(p2.x) || !Number.isFinite(p2.y)) {
        continue;
      }

      transformedWalls.push({
        p1,
        p2,
        isDoor,
        isOpen,
        blocksMovement,
        // Pre-calculate bounding box for quick rejection
        minX: Math.min(p1.x, p2.x),
        maxX: Math.max(p1.x, p2.x),
        minY: Math.min(p1.y, p2.y),
        maxY: Math.max(p1.y, p2.y)
      });
    } catch (error) {
      continue;
    }
  }

  // Update cache
  wallTransformCache.walls = walls;
  wallTransformCache.wallCount = walls.length;
  wallTransformCache.configHash = configHash;
  wallTransformCache.transformedWalls = transformedWalls;

  return transformedWalls;
}

/**
 * Clear the wall transform cache (call when walls are modified)
 */
export function clearWallTransformCache() {
  wallTransformCache.walls = null;
  wallTransformCache.wallCount = 0;
  wallTransformCache.configHash = null;
  wallTransformCache.transformedWalls = null;
}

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
 * Pure Chebyshev distance (D&D 5e: diagonals cost the same as orthogonal)
 * Used for range checks to avoid tie-breaker interference
 */
function getDistance(x1, y1, x2, y2) {
  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
}

/**
 * Quick check if the straight line between two grid cells is blocked by ANY wall
 * This is used as an early-exit optimization before running expensive A* pathfinding
 * OPTIMIZED: Uses cached transformed wall coordinates to avoid expensive transformations every frame
 * @returns {boolean} - true if direct path is blocked
 */
export function isStraightLineBlocked(fromX, fromY, toX, toY, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig = null) {
  if (!walls || !Array.isArray(walls) || walls.length === 0) return false;

  // Use normalized grid configuration for consistent behavior
  const config = normalizeGridConfig(gridConfig, mapDataDimensions, gridSize);
  const effectiveGridSize = config.gridCellSize || 60;
  const effectiveOffsetX = Number.isFinite(config.gridOffsetX) ? config.gridOffsetX : (Number.isFinite(gridOffsetX) ? gridOffsetX : 0);
  const effectiveOffsetY = Number.isFinite(config.gridOffsetY) ? config.gridOffsetY : (Number.isFinite(gridOffsetY) ? gridOffsetY : 0);

  // Convert grid coordinates to canvas pixel coordinates (center of cells)
  const fromCenterX = effectiveOffsetX + fromX * effectiveGridSize + effectiveGridSize / 2;
  const fromCenterY = effectiveOffsetY + fromY * effectiveGridSize + effectiveGridSize / 2;
  const toCenterX = effectiveOffsetX + toX * effectiveGridSize + effectiveGridSize / 2;
  const toCenterY = effectiveOffsetY + toY * effectiveGridSize + effectiveGridSize / 2;

  // OPTIMIZATION: Get cached transformed walls instead of transforming every frame
  const transformedWalls = getTransformedWalls(walls, mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, gridConfig, isFreeGrid);

  // Pre-calculate line bounding box for quick rejection
  const lineMinX = Math.min(fromCenterX, toCenterX);
  const lineMaxX = Math.max(fromCenterX, toCenterX);
  const lineMinY = Math.min(fromCenterY, toCenterY);
  const lineMaxY = Math.max(fromCenterY, toCenterY);

  // Check each cached wall for intersection with the straight line
  for (const wall of transformedWalls) {
    // Skip open doors
    if (wall.isDoor && wall.isOpen) continue;

    // Only check walls that block movement
    if (!wall.blocksMovement && !wall.isDoor) continue;

    // OPTIMIZATION: Quick bounding box rejection - skip walls that can't possibly intersect
    if (wall.maxX < lineMinX || wall.minX > lineMaxX ||
      wall.maxY < lineMinY || wall.minY > lineMaxY) {
      continue;
    }

    // Check if the straight line intersects this wall
    if (lineSegmentsIntersect(
      fromCenterX, fromCenterY, toCenterX, toCenterY,
      wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y
    )) {
      return true; // Direct path is blocked
    }
  }

  return false; // Direct path is clear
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
 * Check if movement from one cell to another is blocked by walls
 * OPTIMIZED: Uses cached transformed wall coordinates for better performance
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
  const effectiveGridSize = config.gridCellSize || 60;
  const effectiveOffsetX = Number.isFinite(config.gridOffsetX) ? config.gridOffsetX : (Number.isFinite(gridOffsetX) ? gridOffsetX : 0);
  const effectiveOffsetY = Number.isFinite(config.gridOffsetY) ? config.gridOffsetY : (Number.isFinite(gridOffsetY) ? gridOffsetY : 0);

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

  // OPTIMIZATION: Use cached transformed walls instead of transforming each time
  const transformedWalls = getTransformedWalls(wallArray, mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, gridConfig, isFreeGrid);

  // Convert grid coordinates to canvas pixel coordinates (center of cells)
  const fromCenterX = effectiveOffsetX + fromX * effectiveGridSize + effectiveGridSize / 2;
  const fromCenterY = effectiveOffsetY + fromY * effectiveGridSize + effectiveGridSize / 2;
  const toCenterX = effectiveOffsetX + toX * effectiveGridSize + effectiveGridSize / 2;
  const toCenterY = effectiveOffsetY + toY * effectiveGridSize + effectiveGridSize / 2;

  // Pre-calculate line bounding box for quick rejection
  const lineMinX = Math.min(fromCenterX, toCenterX);
  const lineMaxX = Math.max(fromCenterX, toCenterX);
  const lineMinY = Math.min(fromCenterY, toCenterY);
  const lineMaxY = Math.max(fromCenterY, toCenterY);

  // Check all cached walls to see if any block this movement
  for (const wall of transformedWalls) {
    // Skip open doors
    if (wall.isDoor && wall.isOpen) continue;

    // All walls block movement (movement walls, sight walls, and doors)
    // OPTIMIZATION: Quick bounding box rejection
    if (wall.maxX < lineMinX || wall.minX > lineMaxX ||
      wall.maxY < lineMinY || wall.minY > lineMaxY) {
      continue;
    }

    // Check if the movement line intersects with the wall line
    if (lineSegmentsIntersect(
      fromCenterX, fromCenterY, toCenterX, toCenterY,
      wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y
    )) {
      return true;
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

  // Early exit if target is too far (Chebyshev distance)
  const straightLineDistance = getDistance(startX, startY, endX, endY);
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
export function getReachableCells(startX, startY, maxDistance, walls, gridWidth, gridHeight, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig = null, tokenWidth = 1, tokenHeight = 1) {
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

/**
 * Get all grid positions that a token occupies
 */
function getTokenOccupiedPositions(anchorX, anchorY, tokenWidth, tokenHeight) {
  const positions = [];
  for (let dx = 0; dx < tokenWidth; dx++) {
    for (let dy = 0; dy < tokenHeight; dy++) {
      positions.push({
        gridX: anchorX + dx,
        gridY: anchorY + dy
      });
    }
  }
  return positions;
}

/**
 * Check if a large token can occupy a given anchor position
 * All squares the token would occupy must be within grid bounds and not blocked
 */
function canLargeTokenOccupyAnchor(anchorX, anchorY, tokenWidth, tokenHeight, gridWidth, gridHeight, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig) {
  // Check grid bounds
  if (anchorX < 0 || anchorY < 0 ||
    anchorX + tokenWidth > gridWidth ||
    anchorY + tokenHeight > gridHeight) {
    return false;
  }

  // Check each cell the token would occupy
  for (let dx = 0; dx < tokenWidth; dx++) {
    for (let dy = 0; dy < tokenHeight; dy++) {
      const cellX = anchorX + dx;
      const cellY = anchorY + dy;

      // Check if this cell is blocked (by checking movement to itself - this catches out-of-bounds)
      if (isMovementBlocked(cellX, cellY, cellX, cellY, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig)) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Check if a large token can move from one anchor position to another
 * This verifies that walls don't block the movement path for any part of the token
 */
function canLargeTokenMoveBetweenAnchors(fromAnchorX, fromAnchorY, toAnchorX, toAnchorY, tokenWidth, tokenHeight, direction, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig) {
  // For each cell in the token's footprint, check if movement is blocked
  for (let dx = 0; dx < tokenWidth; dx++) {
    for (let dy = 0; dy < tokenHeight; dy++) {
      const fromX = fromAnchorX + dx;
      const fromY = fromAnchorY + dy;
      const toX = toAnchorX + dx;
      const toY = toAnchorY + dy;

      // Check direct movement
      if (isMovementBlocked(fromX, fromY, toX, toY, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig)) {
        return false;
      }

      // For diagonal movement, also check orthogonal paths to prevent corner cutting
      if (direction.dx !== 0 && direction.dy !== 0) {
        // Check horizontal then vertical
        if (isMovementBlocked(fromX, fromY, fromX + direction.dx, fromY, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig)) {
          return false;
        }
        // Check vertical then horizontal
        if (isMovementBlocked(fromX, fromY, fromX, fromY + direction.dy, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig)) {
          return false;
        }
      }
    }
  }

  return true;
}

/**
 * Get all cells within movement range for large tokens
 * Calculates reachable ANCHOR POSITIONS considering the token's size.
 * 
 * In D&D 5e, movement for large creatures is measured from the nearest edge
 * of the creature's space. This implementation does BFS at the anchor position
 * level, moving the entire token as a unit, which correctly handles movement
 * range from all edges of the token.
 * 
 * @returns {Set<string>} - Set of "x,y" keys for reachable anchor positions
 */
export function getReachableCellsForLargeToken(startX, startY, maxDistance, walls, gridWidth, gridHeight, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig = null, tokenWidth = 1, tokenHeight = 1) {
  // For single-square tokens, use the regular function
  if (tokenWidth === 1 && tokenHeight === 1) {
    return getReachableCells(startX, startY, maxDistance, walls, gridWidth, gridHeight, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig, tokenWidth, tokenHeight);
  }

  // Use normalized grid configuration
  const config = normalizeGridConfig(gridConfig, mapDataDimensions, gridSize);

  // For large tokens, we do BFS at the ANCHOR POSITION level
  // This means each "step" moves the entire token by one square in any direction
  // The key insight: movement distance is measured from nearest edge to nearest edge,
  // which is equivalent to measuring anchor-to-anchor distance

  const validAnchors = new Set();
  const visited = new Map(); // Map of "x,y" -> distance
  const queue = [{ anchorX: startX, anchorY: startY, distance: 0 }];

  const startKey = `${startX},${startY}`;
  visited.set(startKey, 0);
  validAnchors.add(startKey);

  // 8 directions for movement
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

  // Add iteration limit to prevent infinite loops
  const maxIterations = config.gridColumns * config.gridRows * 2;
  let iterations = 0;

  while (queue.length > 0) {
    iterations++;
    if (iterations > maxIterations) {
      console.warn(`getReachableCellsForLargeToken exceeded maximum iterations (${maxIterations}). Returning current results.`);
      break;
    }

    const current = queue.shift();

    if (current.distance >= maxDistance) continue;

    // Try moving the token in each direction
    for (const dir of directions) {
      const newAnchorX = current.anchorX + dir.dx;
      const newAnchorY = current.anchorY + dir.dy;
      const newKey = `${newAnchorX},${newAnchorY}`;

      // Skip if already visited with equal or shorter distance
      if (visited.has(newKey) && visited.get(newKey) <= current.distance + 1) {
        continue;
      }

      // Check if the token can occupy this new anchor position
      if (!canLargeTokenOccupyAnchor(newAnchorX, newAnchorY, tokenWidth, tokenHeight, gridWidth, gridHeight, walls, config.gridCellSize, config.gridOffsetX, config.gridOffsetY, mapDataDimensions, isFreeGrid, canvas, config)) {
        continue;
      }

      // Check if movement from current to new anchor is valid (no walls blocking)
      if (!canLargeTokenMoveBetweenAnchors(current.anchorX, current.anchorY, newAnchorX, newAnchorY, tokenWidth, tokenHeight, dir, walls, config.gridCellSize, config.gridOffsetX, config.gridOffsetY, mapDataDimensions, isFreeGrid, canvas, config)) {
        continue;
      }

      visited.set(newKey, current.distance + 1);
      validAnchors.add(newKey);
      queue.push({
        anchorX: newAnchorX,
        anchorY: newAnchorY,
        distance: current.distance + 1
      });
    }
  }

  return validAnchors;
}

/**
 * Check if a token can fit at a given anchor position
 * All squares the token would occupy must be reachable
 */
function canTokenFitAtPosition(anchorX, anchorY, tokenWidth, tokenHeight, reachableCells, gridWidth, gridHeight) {
  // Check if token would go out of bounds
  if (anchorX < 0 || anchorY < 0 ||
    anchorX + tokenWidth > gridWidth ||
    anchorY + tokenHeight > gridHeight) {
    return false;
  }

  // Check if all squares the token would occupy are reachable
  for (let dx = 0; dx < tokenWidth; dx++) {
    for (let dy = 0; dy < tokenHeight; dy++) {
      const cellKey = `${anchorX + dx},${anchorY + dy}`;
      if (!reachableCells.has(cellKey)) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Check if movement from one cell to another is blocked by walls for a large token
 * Ensures all squares the token would occupy are free of walls
 */
export function isMovementBlockedForLargeToken(fromX, fromY, toX, toY, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig = null, tokenWidth = 1, tokenHeight = 1) {
  if (tokenWidth === 1 && tokenHeight === 1) {
    return isMovementBlocked(fromX, fromY, toX, toY, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig);
  }

  // For large tokens, check if all squares they would occupy at the destination are accessible
  // Get all positions the token would occupy at the destination
  const destinationPositions = getTokenOccupiedPositions(toX, toY, tokenWidth, tokenHeight);

  // Check if any of the destination positions are blocked
  for (const pos of destinationPositions) {
    if (isMovementBlocked(fromX, fromY, pos.gridX, pos.gridY, walls, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig)) {
      return true;
    }
  }

  return false;
}

/**
 * Get valid neighbors for a grid cell (8-directional movement for D&D 5e)
 * In D&D 5e, diagonal movement costs the same as orthogonal (5 ft per square)
 * Modified to handle large tokens
 */
function getNeighborsForLargeToken(node, walls, gridWidth, gridHeight, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig = null, tokenWidth = 1, tokenHeight = 1) {
  if (tokenWidth === 1 && tokenHeight === 1) {
    return getNeighbors(node, walls, gridWidth, gridHeight, gridSize, gridOffsetX, gridOffsetY, mapDataDimensions, isFreeGrid, canvas, gridConfig);
  }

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

    // Check if the token can fit at this new position
    if (!canTokenFitAtPosition(newX, newY, tokenWidth, tokenHeight, new Set(), effectiveGridWidth, effectiveGridHeight)) {
      continue;
    }

    // Check wall collision for all squares the token would occupy
    try {
      const tokenPositions = getTokenOccupiedPositions(newX, newY, tokenWidth, tokenHeight);
      let isBlocked = false;

      // Check if any of the token's squares are blocked
      for (const pos of tokenPositions) {
        if (isMovementBlocked(node.gridX, node.gridY, pos.gridX, pos.gridY, walls, config.gridCellSize, config.gridOffsetX, config.gridOffsetY, mapDataDimensions, isFreeGrid, canvas, config)) {
          isBlocked = true;
          break;
        }
      }

      if (isBlocked) {
        continue;
      }

      // For diagonal movement, also check that both adjacent orthogonal cells are passable
      // This prevents "corner cutting" through walls
      if (dir.dx !== 0 && dir.dy !== 0) {
        // Check horizontal adjacent cell
        const horizontalPositions = getTokenOccupiedPositions(node.gridX + dir.dx, node.gridY, tokenWidth, tokenHeight);
        let horizontalBlocked = false;
        for (const pos of horizontalPositions) {
          if (isMovementBlocked(node.gridX, node.gridY, pos.gridX, pos.gridY, walls, config.gridCellSize, config.gridOffsetX, config.gridOffsetY, mapDataDimensions, isFreeGrid, canvas, config)) {
            horizontalBlocked = true;
            break;
          }
        }
        if (horizontalBlocked) {
          continue;
        }

        // Check vertical adjacent cell
        const verticalPositions = getTokenOccupiedPositions(node.gridX, node.gridY + dir.dy, tokenWidth, tokenHeight);
        let verticalBlocked = false;
        for (const pos of verticalPositions) {
          if (isMovementBlocked(node.gridX, node.gridY, pos.gridX, pos.gridY, walls, config.gridCellSize, config.gridOffsetX, config.gridOffsetY, mapDataDimensions, isFreeGrid, canvas, config)) {
            verticalBlocked = true;
            break;
          }
        }
        if (verticalBlocked) {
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
