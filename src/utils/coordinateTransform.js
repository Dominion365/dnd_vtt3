/**
 * Unified Coordinate Transformation System for DND VTT
 * Provides consistent coordinate transformations across all systems (rendering, pathfinding, vision)
 */

import { transformMapCoordsToCanvas, transformMapCoordsToCanvasFreeGrid } from './mapLoader.js';

/**
 * Validate and normalize grid configuration
 */
export function normalizeGridConfig(gridConfig, mapDimensions = null, canvasGridSize = 60) {
  if (!gridConfig) {
    console.warn('normalizeGridConfig: Missing gridConfig, using canvas-based fallback');
    const gridCols = Math.floor(window.innerWidth / canvasGridSize);
    const gridRows = Math.floor(window.innerHeight / canvasGridSize);
    return {
      gridColumns: gridCols,
      gridRows: gridRows,
      gridCellSize: canvasGridSize,
      gridOffsetX: 0,
      gridOffsetY: 0,
      mapPixelWidth: mapDimensions?.width || window.innerWidth,
      mapPixelHeight: mapDimensions?.height || window.innerHeight
    };
  }

  return {
    gridColumns: gridConfig.gridColumns || Math.floor(window.innerWidth / canvasGridSize),
    gridRows: gridConfig.gridRows || Math.floor(window.innerHeight / canvasGridSize),
    gridCellSize: gridConfig.gridCellSize || canvasGridSize,
    gridOffsetX: gridConfig.gridOffsetX || 0,
    gridOffsetY: gridConfig.gridOffsetY || 0,
    mapPixelWidth: gridConfig.mapPixelWidth || mapDimensions?.width || window.innerWidth,
    mapPixelHeight: gridConfig.mapPixelHeight || mapDimensions?.height || window.innerHeight,
    scaleFactorX: gridConfig.scaleFactorX || 1,
    scaleFactorY: gridConfig.scaleFactorY || 1
  };
}

/**
 * Unified coordinate transformation for map coordinates to canvas coordinates
 * Handles all grid modes consistently: standard, manual, and freegrid
 */
export function transformMapToCanvas(mapX, mapY, mapDimensions, canvasGridSize, gridOffsetX, gridOffsetY, gridConfig = null, isFreeGrid = false) {
  // Normalize inputs to ensure consistency
  const normalizedConfig = normalizeGridConfig(gridConfig, mapDimensions, canvasGridSize);
  const effectiveGridOffsetX = gridOffsetX || normalizedConfig.gridOffsetX || 0;
  const effectiveGridOffsetY = gridOffsetY || normalizedConfig.gridOffsetY || 0;
  const effectiveCanvasGridSize = canvasGridSize || normalizedConfig.gridCellSize || 60;

  if (isFreeGrid) {
    // Use free grid transformation for free grid mode
    return transformMapCoordsToCanvasFreeGrid(
      mapX, mapY, mapDimensions, 
      window.innerWidth, window.innerHeight, 
      null, // video element would be passed from caller if available
      normalizedConfig
    );
  }

  // Use standard transformation for manual/standard grid modes
  return transformMapCoordsToCanvas(
    mapX, mapY, mapDimensions,
    effectiveCanvasGridSize,
    effectiveGridOffsetX,
    effectiveGridOffsetY,
    normalizedConfig
  );
}

/**
 * Transform canvas coordinates to grid cell coordinates
 */
export function canvasToGrid(canvasX, canvasY, gridConfig, canvasGridSize = 60) {
  const config = normalizeGridConfig(gridConfig, null, canvasGridSize);
  const gridSize = config.gridCellSize;
  const offsetX = config.gridOffsetX;
  const offsetY = config.gridOffsetY;

  return {
    gridX: Math.floor((canvasX - offsetX) / gridSize),
    gridY: Math.floor((canvasY - offsetY) / gridSize)
  };
}

/**
 * Transform grid cell coordinates to canvas coordinates
 */
export function gridToCanvas(gridX, gridY, gridConfig, canvasGridSize = 60) {
  const config = normalizeGridConfig(gridConfig, null, canvasGridSize);
  const gridSize = config.gridCellSize;
  const offsetX = config.gridOffsetX;
  const offsetY = config.gridOffsetY;

  return {
    canvasX: offsetX + (gridX * gridSize) + (gridSize / 2), // Center of cell
    canvasY: offsetY + (gridY * gridSize) + (gridSize / 2)  // Center of cell
  };
}

/**
 * Transform map coordinates to grid cell coordinates
 */
export function mapToGrid(mapX, mapY, mapDimensions, gridConfig) {
  const config = normalizeGridConfig(gridConfig, mapDimensions);
  
  // First transform map to canvas pixels
  const canvasPos = transformMapToCanvas(
    mapX, mapY, mapDimensions,
    config.gridCellSize,
    config.gridOffsetX,
    config.gridOffsetY,
    config,
    false // not free grid
  );

  // Then canvas pixels to grid cells
  return canvasToGrid(canvasPos.x, canvasPos.y, config, config.gridCellSize);
}

/**
 * Transform grid cell coordinates to map coordinates
 */
export function gridToMap(gridX, gridY, mapDimensions, gridConfig) {
  const config = normalizeGridConfig(gridConfig, mapDimensions);
  
  // First transform grid to canvas pixels
  const canvasPos = gridToCanvas(gridX, gridY, config, config.gridCellSize);
  
  // Then calculate inverse transformation from canvas to map
  // This is a simplified inverse - in practice, you'd need the full inverse transformation
  const gridCols = config.gridColumns;
  const gridRows = config.gridRows;
  const mapWidth = config.mapPixelWidth || mapDimensions?.width || window.innerWidth;
  const mapHeight = config.mapPixelHeight || mapDimensions?.height || window.innerHeight;
  
  return {
    mapX: (gridX / gridCols) * mapWidth,
    mapY: (gridY / gridRows) * mapHeight
  };
}

/**
 * Check if grid coordinates are within bounds
 */
export function isGridInBounds(gridX, gridY, gridConfig) {
  const config = normalizeGridConfig(gridConfig);
  return (
    gridX >= 0 && 
    gridX < config.gridColumns && 
    gridY >= 0 && 
    gridY < config.gridRows
  );
}

/**
 * Snap canvas coordinates to nearest grid cell
 */
export function snapToGrid(canvasX, canvasY, gridConfig, canvasGridSize = 60) {
  const config = normalizeGridConfig(gridConfig, null, canvasGridSize);
  const gridSize = config.gridCellSize;
  const offsetX = config.gridOffsetX;
  const offsetY = config.gridOffsetY;

  const snappedX = Math.round((canvasX - offsetX) / gridSize) * gridSize + offsetX;
  const snappedY = Math.round((canvasY - offsetY) / gridSize) * gridSize + offsetY;

  return {
    canvasX: snappedX,
    canvasY: snappedY,
    gridX: Math.round((canvasX - offsetX) / gridSize),
    gridY: Math.round((canvasY - offsetY) / gridSize)
  };
}

/**
 * Calculate wall blocking in grid space
 * This provides a consistent interface for pathfinding and vision systems
 */
export function calculateWallBlocking(gridFromX, gridFromY, gridToX, gridToY, walls, mapDimensions, gridConfig, canvasGridSize = 60, gridOffsetX = 0, gridOffsetY = 0, isFreeGrid = false) {
  if (!walls || walls.length === 0) return false;

  const config = normalizeGridConfig(gridConfig, mapDimensions, canvasGridSize);
  
  for (const wall of walls) {
    if (!wall.c || wall.c.length !== 4) continue;
    
    const [wx1, wy1, wx2, wy2] = wall.c;
    
    // Transform wall endpoints to canvas coordinates
    const p1 = transformMapToCanvas(wx1, wy1, mapDimensions, config.gridCellSize, gridOffsetX, gridOffsetY, config, isFreeGrid);
    const p2 = transformMapToCanvas(wx2, wy2, mapDimensions, config.gridCellSize, gridOffsetX, gridOffsetY, config, isFreeGrid);
    
    // Transform path endpoints to canvas coordinates
    const fromCanvas = gridToCanvas(gridFromX, gridFromY, config, config.gridCellSize);
    const toCanvas = gridToCanvas(gridToX, gridToY, config, config.gridCellSize);
    
    // Check line intersection (simplified)
    if (linesIntersect(fromCanvas.canvasX, fromCanvas.canvasY, toCanvas.canvasX, toCanvas.canvasY, p1.x, p1.y, p2.x, p2.y)) {
      // Check if wall blocks movement based on wall properties
      if (wall.move === 20) return true; // Movement blocked
      
      // For doors, check if they're closed
      if (wall.door === 1 || wall.door === 2) {
        return wall.ds === 0 || wall.ds === 2; // Closed or locked doors block movement
      }
    }
  }
  
  return false;
}

/**
 * Simple line intersection test
 */
function linesIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(denom) < 1e-10) return false; // Parallel lines
  
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;
  
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

/**
 * Update grid configuration when grid is resized
 * This ensures all systems stay synchronized
 */
export function updateGridConfiguration(oldConfig, newGridSize, newGridColumns, newGridRows, mapDimensions = null) {
  const oldNormalized = normalizeGridConfig(oldConfig, mapDimensions, oldConfig?.gridCellSize || 60);
  
  // Calculate new offsets to maintain centering
  const newOffsetX = (window.innerWidth - (newGridColumns * newGridSize)) / 2;
  const newOffsetY = (window.innerHeight - (newGridRows * newGridSize)) / 2;
  
  // Calculate scale factors for coordinate transformations
  const newScaleX = newGridSize / oldNormalized.gridCellSize;
  const newScaleY = newGridSize / oldNormalized.gridCellSize;
  
  return {
    gridColumns: newGridColumns,
    gridRows: newGridRows,
    gridCellSize: newGridSize,
    gridOffsetX: newOffsetX,
    gridOffsetY: newOffsetY,
    mapPixelWidth: oldNormalized.mapPixelWidth,
    mapPixelHeight: oldNormalized.mapPixelHeight,
    scaleFactorX: newScaleX,
    scaleFactorY: newScaleY
  };
}