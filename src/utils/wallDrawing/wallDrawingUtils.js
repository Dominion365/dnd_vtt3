/**
 * Wall Drawing Utility Functions
 * Helper functions for wall creation, manipulation, and conversion
 */

/**
 * Generate a unique wall ID
 */
export function generateWallId() {
  return `wall-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Create a wall object with Foundry VTT format
 * @param {number} x1 - Start X coordinate
 * @param {number} y1 - Start Y coordinate
 * @param {number} x2 - End X coordinate
 * @param {number} y2 - End Y coordinate
 * @param {string} wallType - 'movement' | 'sight' | 'door'
 * @returns {object} Wall object
 */
export function createWall(x1, y1, x2, y2, wallType = 'movement') {
  const wall = {
    _id: generateWallId(),
    c: [Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2)],
    door: 0,
    ds: 0,
    sight: 0,
    light: 0,
    sound: 0,
    move: 0,
    dir: 0
  };

  // Set wall properties based on type
  switch (wallType) {
    case 'movement':
      wall.move = 20; // Blocks movement
      break;
    case 'sight':
      wall.sight = 20; // Blocks sight
      wall.light = 20; // Also blocks light
      break;
    case 'door':
      wall.door = 1; // Door type
      wall.ds = 0; // Closed by default
      wall.sight = 20;
      wall.move = 20;
      wall.sound = 20;
      wall.light = 20;
      break;
  }

  return wall;
}

/**
 * Snap coordinates to grid
 * @param {number} x - X coordinate
 * @param {number} y - Y coordinate
 * @param {number} gridSize - Grid cell size in pixels
 * @param {number} gridOffsetX - Grid offset X
 * @param {number} gridOffsetY - Grid offset Y
 * @returns {object} Snapped coordinates {x, y}
 */
export function snapToGrid(x, y, gridSize, gridOffsetX, gridOffsetY) {
  const snappedX = Math.round((x - gridOffsetX) / gridSize) * gridSize + gridOffsetX;
  const snappedY = Math.round((y - gridOffsetY) / gridSize) * gridSize + gridOffsetY;
  return { x: snappedX, y: snappedY };
}

/**
 * Create rectangular walls
 * @param {number} x1 - Start X
 * @param {number} y1 - Start Y
 * @param {number} x2 - End X
 * @param {number} y2 - End Y
 * @param {string} wallType - Wall type
 * @returns {array} Array of 4 walls forming a rectangle
 */
export function createRectangleWalls(x1, y1, x2, y2, wallType) {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);

  return [
    createWall(minX, minY, maxX, minY, wallType), // Top
    createWall(maxX, minY, maxX, maxY, wallType), // Right
    createWall(maxX, maxY, minX, maxY, wallType), // Bottom
    createWall(minX, maxY, minX, minY, wallType)  // Left
  ];
}

/**
 * Create circular walls (polygonal approximation)
 * @param {number} centerX - Center X
 * @param {number} centerY - Center Y
 * @param {number} radius - Radius
 * @param {string} wallType - Wall type
 * @param {number} segments - Number of segments (default 16)
 * @returns {array} Array of walls forming a circle
 */
export function createCircleWalls(centerX, centerY, radius, wallType, segments = 16) {
  const walls = [];
  const angleStep = (Math.PI * 2) / segments;

  for (let i = 0; i < segments; i++) {
    const angle1 = i * angleStep;
    const angle2 = (i + 1) * angleStep;
    
    const x1 = centerX + radius * Math.cos(angle1);
    const y1 = centerY + radius * Math.sin(angle1);
    const x2 = centerX + radius * Math.cos(angle2);
    const y2 = centerY + radius * Math.sin(angle2);
    
    walls.push(createWall(x1, y1, x2, y2, wallType));
  }

  return walls;
}

/**
 * Check if a point is near a wall endpoint
 * @param {number} x - Point X
 * @param {number} y - Point Y
 * @param {object} wall - Wall object
 * @param {number} threshold - Distance threshold (default 10)
 * @returns {object|null} {endpoint: 'start'|'end', x, y} or null
 */
export function findNearbyWallEndpoint(x, y, wall, threshold = 10) {
  const [x1, y1, x2, y2] = wall.c;
  
  const distToStart = Math.sqrt(Math.pow(x - x1, 2) + Math.pow(y - y1, 2));
  const distToEnd = Math.sqrt(Math.pow(x - x2, 2) + Math.pow(y - y2, 2));
  
  if (distToStart < threshold) {
    return { endpoint: 'start', x: x1, y: y1, wall };
  }
  if (distToEnd < threshold) {
    return { endpoint: 'end', x: x2, y: y2, wall };
  }
  
  return null;
}

/**
 * Check if a point is on a wall segment
 * @param {number} x - Point X
 * @param {number} y - Point Y
 * @param {object} wall - Wall object
 * @param {number} threshold - Distance threshold (default 5)
 * @returns {boolean} True if point is on wall
 */
export function isPointOnWall(x, y, wall, threshold = 5) {
  const [x1, y1, x2, y2] = wall.c;
  
  // Calculate distance from point to line segment
  const A = x - x1;
  const B = y - y1;
  const C = x2 - x1;
  const D = y2 - y1;
  
  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;
  
  if (lenSq !== 0) {
    param = dot / lenSq;
  }
  
  let xx, yy;
  
  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }
  
  const dx = x - xx;
  const dy = y - yy;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  return distance < threshold;
}

/**
 * Get wall color based on type
 * @param {string} wallType - Wall type
 * @returns {string} Color string
 */
export function getWallColor(wallType) {
  switch (wallType) {
    case 'movement':
      return '#FFFFFF'; // White
    case 'sight':
      return '#4A90E2'; // Blue
    case 'door':
      return '#FFD700'; // Gold
    default:
      return '#888888'; // Gray
  }
}

/**
 * Calculate wall length
 * @param {object} wall - Wall object
 * @returns {number} Length in pixels
 */
export function getWallLength(wall) {
  const [x1, y1, x2, y2] = wall.c;
  return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
}

/**
 * Calculate the distance from a point to a line segment
 * @param {number} px - Point X coordinate
 * @param {number} py - Point Y coordinate
 * @param {number} x1 - Line start X
 * @param {number} y1 - Line start Y
 * @param {number} x2 - Line end X
 * @param {number} y2 - Line end Y
 * @returns {number} Distance from point to line segment
 */
export const pointToLineDistance = (px, py, x1, y1, x2, y2) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  
  if (lengthSquared === 0) {
    // Line segment is a point
    return Math.sqrt((px - x1) * (px - x1) + (py - y1) * (py - y1));
  }
  
  // Calculate projection of point onto line
  let t = ((px - x1) * dx + (py - y1) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t)); // Clamp to segment
  
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  
  return Math.sqrt((px - projX) * (px - projX) + (py - projY) * (py - projY));
};

/**
 * Find the wall at a given point (for selection)
 * @param {number} x - X coordinate in map space
 * @param {number} y - Y coordinate in map space
 * @param {Array} walls - Array of walls to check
 * @param {number} threshold - Distance threshold for selection (default 10px)
 * @returns {object|null} The wall closest to the point, or null if none within threshold
 */
export const findWallAtPoint = (x, y, walls, threshold = 10) => {
  if (!walls || walls.length === 0) return null;
  
  let closestWall = null;
  let closestDistance = threshold;
  
  for (const wall of walls) {
    // customWalls use x1, y1, x2, y2 format
    const x1 = wall.x1 !== undefined ? wall.x1 : (wall.c ? wall.c[0] : 0);
    const y1 = wall.y1 !== undefined ? wall.y1 : (wall.c ? wall.c[1] : 0);
    const x2 = wall.x2 !== undefined ? wall.x2 : (wall.c ? wall.c[2] : 0);
    const y2 = wall.y2 !== undefined ? wall.y2 : (wall.c ? wall.c[3] : 0);
    
    const distance = pointToLineDistance(x, y, x1, y1, x2, y2);
    
    if (distance < closestDistance) {
      closestDistance = distance;
      closestWall = wall;
    }
  }
  
  return closestWall;
};

/**
 * Convert canvas/screen coordinates to map data coordinates
 * This is the inverse of transformMapCoordsToCanvas from mapLoader.js
 * @param {number} canvasX - Canvas X coordinate (world space, not screen pixels)
 * @param {number} canvasY - Canvas Y coordinate (world space, not screen pixels)
 * @param {object} mapDataDimensions - Map data dimensions object {width, height}
 * @param {number} gridSize - Current grid cell size in pixels
 * @param {number} gridOffsetX - Current grid offset X
 * @param {number} gridOffsetY - Current grid offset Y
 * @param {object} gridConfiguration - Grid configuration object
 * @returns {object} {x, y} in map data coordinate space
 */
export function canvasToMapCoords(canvasX, canvasY, mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, gridConfiguration) {
  if (!mapDataDimensions || !gridConfiguration) {
    // Fallback to direct coordinates if no map data
    return { x: canvasX - gridOffsetX, y: canvasY - gridOffsetY };
  }

  // Calculate padding offset (same as transformMapCoordsToCanvas)
  const padding = mapDataDimensions.padding || 0;
  const paddingOffsetX = mapDataDimensions.width * padding;
  const paddingOffsetY = mapDataDimensions.height * padding;

  // Get grid configuration
  const gridCols = gridConfiguration.gridColumns;
  const gridRows = gridConfiguration.gridRows;
  const canvasGridAreaWidth = gridCols * gridSize;
  const canvasGridAreaHeight = gridRows * gridSize;

  // Get map pixel dimensions
  const mapPixelWidth = gridConfiguration.mapPixelWidth || mapDataDimensions.width || 1920;
  const mapPixelHeight = gridConfiguration.mapPixelHeight || mapDataDimensions.height || 1080;

  // Calculate scale factors (same as transformMapCoordsToCanvas)
  const scaleX = mapPixelWidth > 0 ? canvasGridAreaWidth / mapPixelWidth : 1;
  const scaleY = mapPixelHeight > 0 ? canvasGridAreaHeight / mapPixelHeight : 1;

  // Calculate background offsets (same as transformMapCoordsToCanvas)
  const bgOffsetX = (mapDataDimensions.background?.offsetX || 0) * scaleX;
  const bgOffsetY = (mapDataDimensions.background?.offsetY || 0) * scaleY;

  // Inverse transformation:
  // Forward: canvasX = gridOffsetX + adjustedX * scaleX + bgOffsetX
  // Inverse: adjustedX = (canvasX - gridOffsetX - bgOffsetX) / scaleX
  const adjustedX = (canvasX - gridOffsetX - bgOffsetX) / scaleX;
  const adjustedY = (canvasY - gridOffsetY - bgOffsetY) / scaleY;

  // Add back padding offset to get map coordinates
  // Forward: adjustedX = mapX - paddingOffsetX
  // Inverse: mapX = adjustedX + paddingOffsetX
  const mapX = adjustedX + paddingOffsetX;
  const mapY = adjustedY + paddingOffsetY;

  return { x: Math.round(mapX), y: Math.round(mapY) };
}

/**
 * Validate wall data
 * @param {object} wall - Wall object
 * @returns {boolean} True if valid
 */
export function isValidWall(wall) {
  if (!wall || !wall.c || wall.c.length !== 4) {
    return false;
  }
  
  const [x1, y1, x2, y2] = wall.c;
  
  // Check if coordinates are numbers
  if (typeof x1 !== 'number' || typeof y1 !== 'number' || 
      typeof x2 !== 'number' || typeof y2 !== 'number') {
    return false;
  }
  
  // Check if wall has non-zero length
  if (x1 === x2 && y1 === y2) {
    return false;
  }
  
  return true;
}

/**
 * Export walls as Foundry VTT JSON
 * @param {array} walls - Array of wall objects
 * @param {object} mapDimensions - Map dimensions
 * @returns {object} Foundry VTT compatible JSON
 */
export function exportWallsAsJSON(walls, mapDimensions = {}) {
  // Handle null mapDimensions
  const dims = mapDimensions || {};
  
  return {
    version: "1.0",
    name: `Custom Walls - ${new Date().toISOString()}`,
    created: new Date().toISOString(),
    width: dims.width || 1920,
    height: dims.height || 1080,
    grid: {
      size: dims.gridSize || 55,
      distance: 5
    },
    background: {
      offsetX: dims.background?.offsetX || 0,
      offsetY: dims.background?.offsetY || 0
    },
    walls: walls.filter(isValidWall)
  };
}

/**
 * Copy walls to clipboard
 * @param {array} walls - Array of wall objects
 * @param {object} mapDimensions - Map dimensions
 * @returns {Promise<boolean>} Success status
 */
export async function copyWallsToClipboard(walls, mapDimensions) {
  try {
    const data = exportWallsAsJSON(walls, mapDimensions);
    const json = JSON.stringify(data, null, 2);
    await navigator.clipboard.writeText(json);
    return true;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}

/**
 * Download walls as JSON file
 * @param {array} walls - Array of wall objects
 * @param {object} mapDimensions - Map dimensions
 */
export function downloadWallsAsJSON(walls, mapDimensions) {
  const data = exportWallsAsJSON(walls, mapDimensions);
  const blob = new Blob([JSON.stringify(data, null, 2)], { 
    type: 'application/json' 
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `walls-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Download walls and zones as JSON file
 * @param {Array} walls - Array of wall objects
 * @param {Object} zones - Zone data object
 * @param {Object} mapDimensions - Optional map dimension info
 */
export function downloadWallsAndZonesAsJSON(walls, zones, mapDimensions) {
  const exportData = {
    ...exportWallsAsJSON(walls, mapDimensions),
    zones: {
      noTouchZones: zones?.noTouchZones || [],
      monsterSpawnZones: zones?.monsterSpawnZones || [],
      playerSpawnZones: zones?.playerSpawnZones || [],
      specialSpawnA: zones?.specialSpawnA || [],
      specialSpawnB: zones?.specialSpawnB || []
    },
    zoneCount: {
      noTouch: zones?.noTouchZones?.length || 0,
      monsterSpawn: zones?.monsterSpawnZones?.length || 0,
      playerSpawn: zones?.playerSpawnZones?.length || 0,
      specialA: zones?.specialSpawnA?.length || 0,
      specialB: zones?.specialSpawnB?.length || 0
    }
  };

  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `map-walls-and-zones-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Check if a point is inside a polygon zone
 * @param {number} x - X coordinate
 * @param {number} y - Y coordinate
 * @param {Array} points - Array of [x, y] polygon vertices
 * @returns {boolean}
 */
export function isPointInPolygon(x, y, points) {
  if (!points || points.length < 3) return false;
  
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const xi = points[i][0], yi = points[i][1];
    const xj = points[j][0], yj = points[j][1];
    
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Check if a point is inside a rectangular zone
 * @param {number} x - X coordinate
 * @param {number} y - Y coordinate
 * @param {Object} zone - Zone object with startX, startY, endX, endY
 * @returns {boolean}
 */
export function isPointInRectZone(x, y, zone) {
  const minX = Math.min(zone.startX, zone.endX);
  const maxX = Math.max(zone.startX, zone.endX);
  const minY = Math.min(zone.startY, zone.endY);
  const maxY = Math.max(zone.startY, zone.endY);
  return x >= minX && x <= maxX && y >= minY && y <= maxY;
}

/**
 * Check if a point is inside a circular zone
 * @param {number} x - X coordinate  
 * @param {number} y - Y coordinate
 * @param {Object} zone - Zone object with startX, startY (center) and endX, endY (edge point)
 * @returns {boolean}
 */
export function isPointInCircleZone(x, y, zone) {
  const centerX = zone.startX;
  const centerY = zone.startY;
  const radius = Math.sqrt(
    Math.pow(zone.endX - zone.startX, 2) + 
    Math.pow(zone.endY - zone.startY, 2)
  );
  const distance = Math.sqrt(
    Math.pow(x - centerX, 2) + 
    Math.pow(y - centerY, 2)
  );
  return distance <= radius;
}

/**
 * Check if a grid cell is in any zone of a specific type
 * @param {number} gridX - Grid X coordinate
 * @param {number} gridY - Grid Y coordinate
 * @param {Array} zones - Array of zone objects
 * @returns {boolean}
 */
export function isGridCellInZones(gridX, gridY, zones) {
  if (!zones || zones.length === 0) return false;
  
  for (const zone of zones) {
    if (zone.gridCells) {
      if (zone.gridCells.some(c => c[0] === gridX && c[1] === gridY)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Check if a point is in any no-touch zone
 * @param {number} x - X coordinate (map pixels)
 * @param {number} y - Y coordinate (map pixels)
 * @param {Array} noTouchZones - Array of no-touch zone objects
 * @returns {boolean}
 */
export function isPointInNoTouchZone(x, y, noTouchZones) {
  if (!noTouchZones || noTouchZones.length === 0) return false;
  
  for (const zone of noTouchZones) {
    if (zone.shape === 'polygon' && zone.points) {
      if (isPointInPolygon(x, y, zone.points)) return true;
    } else if (zone.shape === 'rectangle') {
      if (isPointInRectZone(x, y, zone)) return true;
    } else if (zone.shape === 'circle') {
      if (isPointInCircleZone(x, y, zone)) return true;
    }
  }
  return false;
}
