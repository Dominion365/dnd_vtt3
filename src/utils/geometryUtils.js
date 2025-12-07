/**
 * Geometry utility functions for vision calculations
 */

export function distanceSquared(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return dx * dx + dy * dy;
}

export function getLineSegmentIntersection(p1, p2, p3, p4) {
  const x1 = p1.x, y1 = p1.y;
  const x2 = p2.x, y2 = p2.y;
  const x3 = p3.x, y3 = p3.y;
  const x4 = p4.x, y4 = p4.y;

  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  
  if (Math.abs(denom) < 1e-10) {
    return null;
  }

  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;

  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return {
      x: x1 + t * (x2 - x1),
      y: y1 + t * (y2 - y1)
    };
  }

  return null;
}

// Map Pixel Space → Grid Cell Space transformation
export function mapPixelToGridCell(mapX, mapY, mapDimensions, gridConfig = null) {
  // Grid configuration is now required for proper transformation
  if (!gridConfig || !gridConfig.gridColumns || !gridConfig.gridRows) {
    console.warn('mapPixelToGridCell: Missing gridConfig, using canvas-based fallback');
    // Use canvas dimensions as fallback for dynamic grid sizing
    const gridCols = Math.floor(window.innerWidth / 60);  // Assuming 60px grid size
    const gridRows = Math.floor(window.innerHeight / 60);
    gridConfig = {
      gridColumns: gridCols,
      gridRows: gridRows,
      mapPixelWidth: mapDimensions?.width || window.innerWidth,
      mapPixelHeight: mapDimensions?.height || window.innerHeight
    };
  }
  
  // Use the full grid area for transformations, not just wall extents
  // This ensures the entire grid is usable regardless of wall placement
  const gridCols = gridConfig.gridColumns;
  const gridRows = gridConfig.gridRows;
  
  // Use the full map pixel dimensions (which may include wall extents area)
  const mapPixelWidth = gridConfig.mapPixelWidth || mapDimensions?.width || window.innerWidth;
  const mapPixelHeight = gridConfig.mapPixelHeight || mapDimensions?.height || window.innerHeight;
  
  return {
    gridX: (mapX / mapPixelWidth) * gridCols,
    gridY: (mapY / mapPixelHeight) * gridRows
  };
}

// Grid Cell Space → Map Pixel Space transformation (inverse of above)
export function gridCellToMapPixel(gridX, gridY, mapDimensions, gridConfig = null) {
  // Grid configuration is now required for proper transformation
  if (!gridConfig || !gridConfig.gridColumns || !gridConfig.gridRows) {
    console.warn('gridCellToMapPixel: Missing gridConfig, using canvas-based fallback');
    // Use canvas dimensions as fallback for dynamic grid sizing
    const gridCols = Math.floor(window.innerWidth / 60);  // Assuming 60px grid size
    const gridRows = Math.floor(window.innerHeight / 60);
    gridConfig = {
      gridColumns: gridCols,
      gridRows: gridRows,
      mapPixelWidth: mapDimensions?.width || window.innerWidth,
      mapPixelHeight: mapDimensions?.height || window.innerHeight
    };
  }
  
  // Use the full grid area for transformations, not just wall extents
 // This ensures the entire grid is usable regardless of wall placement
  const gridCols = gridConfig.gridColumns;
  const gridRows = gridConfig.gridRows;
  
  // Use the full map pixel dimensions (which may include wall extents area)
  const mapPixelWidth = gridConfig.mapPixelWidth || mapDimensions?.width || window.innerWidth;
  const mapPixelHeight = gridConfig.mapPixelHeight || mapDimensions?.height || window.innerHeight;
  
  return {
    mapX: (gridX / gridCols) * mapPixelWidth,
    mapY: (gridY / gridRows) * mapPixelHeight
  };
}

// Grid Cell Space → Canvas Pixel Space transformation
export function gridCellToCanvasPixel(gridX, gridY, canvasGridSize, gridOffsetX, gridOffsetY) {
  return {
    canvasX: gridOffsetX + gridX * canvasGridSize,
    canvasY: gridOffsetY + gridY * canvasGridSize
  };
}

// Canvas Pixel Space → Grid Cell Space transformation (inverse of above)
export function canvasPixelToGridCell(canvasX, canvasY, canvasGridSize, gridOffsetX, gridOffsetY) {
  return {
    gridX: (canvasX - gridOffsetX) / canvasGridSize,
    gridY: (canvasY - gridOffsetY) / canvasGridSize
  };
}

// Map Pixel Space → Canvas Pixel Space transformation (composite transformation)
export function mapPixelToCanvasPixel(mapX, mapY, mapDimensions, canvasGridSize, gridOffsetX, gridOffsetY, gridConfig = null) {
  const gridSpace = mapPixelToGridCell(mapX, mapY, mapDimensions, gridConfig);
  return gridCellToCanvasPixel(gridSpace.gridX, gridSpace.gridY, canvasGridSize, gridOffsetX, gridOffsetY);
}

// Canvas Pixel Space → Map Pixel Space transformation (composite transformation)
export function canvasPixelToMapPixel(canvasX, canvasY, mapDimensions, canvasGridSize, gridOffsetX, gridOffsetY, gridConfig = null) {
  const gridSpace = canvasPixelToGridCell(canvasX, canvasY, canvasGridSize, gridOffsetX, gridOffsetY);
  return gridCellToMapPixel(gridSpace.gridX, gridSpace.gridY, mapDimensions, gridConfig);
}

export function transformMapCoordsToCanvasCoords(mapX, mapY, mapDimensions, canvasGridSize, gridOffsetX, gridOffsetY, gridConfig = null) {
  if (!mapDimensions || !mapDimensions.wallExtents) {
    return { x: mapX, y: mapY };
  }

  // Grid configuration is now required for proper transformation
  if (!gridConfig || !gridConfig.gridColumns || !gridConfig.gridRows) {
    console.warn('transformMapCoordsToCanvasCoords: Missing gridConfig, using canvas-based fallback');
    // Use canvas dimensions as fallback for dynamic grid sizing
    const gridCols = Math.floor(window.innerWidth / canvasGridSize);
    const gridRows = Math.floor(window.innerHeight / canvasGridSize);
    gridConfig = {
      gridColumns: gridCols,
      gridRows: gridRows
    };
  }

  const padding = mapDimensions.padding || 0;
  const paddingOffsetX = mapDimensions.width * padding;
 const paddingOffsetY = mapDimensions.height * padding;

  const adjustedX = mapX - paddingOffsetX;
  const adjustedY = mapY - paddingOffsetY;

  // Use the full grid area for transformations, not just wall extents
 // This ensures the entire grid is usable regardless of wall placement
  const gridCols = gridConfig.gridColumns;
  const gridRows = gridConfig.gridRows;
  const canvasGridAreaWidth = gridCols * canvasGridSize;
  const canvasGridAreaHeight = gridRows * canvasGridSize;

  // Calculate scaling based on the full map dimensions, not wall extents
  const mapPixelWidth = gridConfig.mapPixelWidth || mapDimensions?.width || window.innerWidth;
  const mapPixelHeight = gridConfig.mapPixelHeight || mapDimensions?.height || window.innerHeight;

  const scaleX = mapPixelWidth > 0 ? canvasGridAreaWidth / mapPixelWidth : 1;
  const scaleY = mapPixelHeight > 0 ? canvasGridAreaHeight / mapPixelHeight : 1;

  const targetX = gridOffsetX + adjustedX * scaleX;
  const targetY = gridOffsetY + adjustedY * scaleY;

  return { x: targetX, y: targetY };
}