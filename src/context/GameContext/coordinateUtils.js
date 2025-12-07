/**
 * Coordinate Transformation Utilities for GameContext
 * Handles conversion between map pixels, grid cells, and canvas coordinates
 */

// Calculate physical grid size based on screen dimensions
export const calculatePhysicalGridSize = (screenInches) => {
  if (!screenInches) return null; // Use default grid size
  
  // Get screen dimensions
  const screenWidth = window.screen.width;
  const screenHeight = window.screen.height;
  const diagonalPixels = Math.sqrt(screenWidth ** 2 + screenHeight ** 2);
  
  // Calculate PPI (pixels per inch)
  const ppi = diagonalPixels / parseFloat(screenInches);
  
  // Return pixels needed for 1 physical inch
  return Math.round(ppi);
};

// Map Pixel Space → Grid Cell Space transformation
export const mapPixelsToGridCell = (mapX, mapY, gridConfig) => {
  const { mapPixelWidth, mapPixelHeight, gridColumns, gridRows } = gridConfig;
  
  return {
    gridX: Math.floor((mapX / mapPixelWidth) * gridColumns),
    gridY: Math.floor((mapY / mapPixelHeight) * gridRows)
  };
};

// Grid Cell Space → Canvas Pixel Space transformation
export const gridCellToCanvas = (gridX, gridY, gridConfig) => {
  const { gridCellSize, gridOffsetX, gridOffsetY } = gridConfig;
  
  return {
    canvasX: gridOffsetX + (gridX * gridCellSize),
    canvasY: gridOffsetY + (gridY * gridCellSize)
  };
};

// Map Pixel Space → Canvas Pixel Space transformation (composite)
export const mapPixelsToCanvas = (mapX, mapY, gridConfig) => {
  const { scaleFactorX, scaleFactorY, gridOffsetX, gridOffsetY } = gridConfig;
  
  return {
    canvasX: gridOffsetX + (mapX * scaleFactorX),
    canvasY: gridOffsetY + (mapY * scaleFactorY)
  };
};

// Canvas Pixel Space → Grid Cell Space transformation
export const canvasToGridCell = (canvasX, canvasY, gridConfig) => {
  const { gridCellSize, gridOffsetX, gridOffsetY } = gridConfig;
  
  return {
    gridX: Math.floor((canvasX - gridOffsetX) / gridCellSize),
    gridY: Math.floor((canvasY - gridOffsetY) / gridCellSize)
  };
};

// Grid Cell Space → Map Pixel Space transformation
export const gridCellToMapPixels = (gridX, gridY, gridConfig) => {
  const { gridColumns, gridRows, mapPixelWidth, mapPixelHeight } = gridConfig;
  
  return {
    mapX: (gridX / gridColumns) * mapPixelWidth,
    mapY: (gridY / gridRows) * mapPixelHeight
  };
};
