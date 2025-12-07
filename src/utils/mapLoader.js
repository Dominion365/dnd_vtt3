/**
 * Map loader utility for loading VTT map data (Foundry VTT format initially)
 * Designed to be extensible for other VTT formats in the future
 */

/**
 * Loads map data from JSON file based on map name
 * @param {string} mapName - Base name of the map (e.g., 'fvtt-christmas-club-party')
 * @returns {Promise<Object>} Map data including walls, dimensions, doors
 */
export async function loadMapData(mapName) {
  if (!mapName || mapName === 'map1_vid') {
    // Default map has no JSON data
    return null;
  }

  // Extract filename from full paths (e.g., '/assets/maps/WEBM/VIDEO/map.webm' -> 'map')
  let baseFileName = mapName;
  if (mapName.startsWith('/') ||
      mapName.includes('.webm') ||
      mapName.includes('.mp4') ||
      mapName.includes('.webp') ||
      mapName.includes('.jpg') ||
      mapName.includes('.png')) {
    // Extract just the filename without path and extension
    const pathParts = mapName.split('/');
    const filename = pathParts[pathParts.length - 1];
    baseFileName = filename.replace(/\.(webm|mp4|webp|jpg|png)$/, '');
    
    // Try to load corresponding JSON file
    try {
      const jsonPath = `/assets/maps/WEBM/JSON/${baseFileName}.json`;
      console.log(`[mapLoader] Attempting to load JSON for media file: ${jsonPath}`);
      const response = await fetch(jsonPath);
      
      if (response.ok) {
        const mapData = await response.json();
        console.log(`[mapLoader] Successfully loaded JSON for ${baseFileName}`);
        return parseFoundryVTTMap(mapData);
      } else {
        console.log(`[mapLoader] No JSON file found for ${baseFileName}, map will load without walls`);
        return null;
      }
    } catch (error) {
      console.log(`[mapLoader] No JSON data for media file: ${baseFileName}`, error);
      return null;
    }
  }

  // Handle D&D fantasy maps - try public folder JSON first
  const dndMaps = {
    // Gauntlet Arena Maps
    'Infernal_Arena_gridless_muted': 'fvtt-Scene-infernal-arena',
    // D&D Fantasy Maps
    'cascade-pool-grasslands': 'fvtt-Scene-cascade-pool-grasslands',
    'dragons-pride': 'fvtt-Scene-dragons-pride',
    'ruby-sanctum-holo-dragon': 'fvtt-Scene-ruby-sanctum-holo-dragon',
    'ruby-sanctum-no-dragon': 'fvtt-Scene-ruby-sanctum-no-dragon',
    // Raider Camp Maps
    'raider-camp-cave-empty': 'fvtt-Scene-raider-camp-cave-empty',
    'raider-camp-cave': 'fvtt-Scene-raider-camp-cave',
    'raider-camp-ravine': 'fvtt-Scene-raider-camp-ravine',
    'raider-camp-ravine-night': 'fvtt-Scene-raider-camp-ravine-night',
    // Halls of Spidergod Cult Maps
    'halls-spidergod-1-4': 'fvtt-Scene-tows_1-5_8',
    'halls-spidergod-5-6-10-11': 'fvtt-Scene-tows_6-7_16-18',
    'halls-spidergod-7-8': 'fvtt-Scene-tows_9-15',
    'halls-spidergod-9-12': 'fvtt-Scene-tows-19-24',
    // The Old Witch's Shack Maps
    'tows-1-5-8': 'fvtt-Scene-tows_1-5_8',
    'tows-6-7-16-18': 'fvtt-Scene-tows_6-7_16-18',
    'tows-9-15': 'fvtt-Scene-tows_9-15',
    'tows-19-24': 'fvtt-Scene-tows-19-24',
    'tows-25-27': 'fvtt-Scene-tows-25_27'
  };
  
  if (dndMaps[mapName]) {
    try {
      // Try loading from public folder with Foundry VTT filename
      const publicJsonPath = `/assets/maps/WEBM/JSON/${dndMaps[mapName]}.json`;
      const response = await fetch(publicJsonPath);
      if (response.ok) {
        const mapData = await response.json();
        return parseFoundryVTTMap(mapData);
      }
    } catch (error) {
      console.log(`No JSON file found for ${mapName}, using embedded data`);
    }
    // Fallback to embedded data
    return loadEmbeddedMapData(mapName);
  }

  try {
    const jsonPath = `/assets/maps/WEBM/JSON/${mapName}.json`;
    const response = await fetch(jsonPath);
    
    if (!response.ok) {
      console.warn(`Map JSON not found for ${mapName}, using map without walls`);
      return null;
    }

    const mapData = await response.json();
    return parseFoundryVTTMap(mapData);
  } catch (error) {
    console.error(`Failed to load map data for ${mapName}:`, error);
    return null;
  }
}

/**
 * Load embedded D&D fantasy map data
 */
function loadEmbeddedMapData(mapName) {
  const dndMapData = {
    'cascade-pool-grasslands': {
      width: 1920,
      height: 1080,
      grid: { size: 55, distance: 5 },
      walls: [
        { _id: '1', c: [495, 220, 2411, 218], move: 20, sight: 0, sound: 0, door: 0, ds: 0 },
        { _id: '2', c: [496, 1298, 495, 220], move: 20, sight: 0, sound: 0, door: 0, ds: 0 },
        { _id: '3', c: [2412, 1298, 496, 1301], move: 20, sight: 0, sound: 0, door: 0, ds: 0 },
        { _id: '4', c: [2413, 217, 2412, 1299], move: 20, sight: 0, sound: 0, door: 0, ds: 0 }
      ]
    },
    'dragons-pride': {
      width: 1920,
      height: 1080,
      grid: { size: 55, distance: 5 },
      walls: []
    },
    'ruby-sanctum-holo-dragon': {
      width: 1920,
      height: 1080,
      grid: { size: 55, distance: 5 },
      walls: []
    },
    'ruby-sanctum-no-dragon': {
      width: 1920,
      height: 1080,
      grid: { size: 55, distance: 5 },
      walls: []
    }
  };

  const data = dndMapData[mapName];
  return data ? parseFoundryVTTMap(data) : null;
}

/**
 * Parse Foundry VTT map format
 * Can be extended with other parsers for different VTT systems
 */
function parseFoundryVTTMap(data) {
  const parsed = {
    dimensions: {
      width: data.width || 3840,
      height: data.height || 2160,
      padding: data.padding || 0,
      gridSize: data.grid?.size || 100,
      gridDistance: data.grid?.distance || 5,
      background: {
        offsetX: data.background?.offsetX || 0,
        offsetY: data.background?.offsetY || 0
      }
    },
    walls: [],
    doors: [],
    lights: data.lights || [],
    tokens: data.tokens || []
  };

  // Process walls
  if (Array.isArray(data.walls)) {
    data.walls.forEach(wall => {
      const processedWall = {
        _id: wall._id,
        c: wall.c, // Coordinates [x1, y1, x2, y2]
        door: wall.door || 0, // 0 = wall, 1 = door, 2 = secret door
        ds: wall.ds || 0, // Door state: 0 = closed, 1 = open, 2 = locked
        sight: wall.sight || 0, // 0 = transparent, 20 = blocks sight
        light: wall.light || 0,
        sound: wall.sound || 0,
        move: wall.move || 0
      };

      parsed.walls.push(processedWall);

      // Separate doors for easy access
      if (processedWall.door === 1 || processedWall.door === 2) {
        parsed.doors.push(processedWall);
      }
    });
  }

  // Calculate wall extents
  if (parsed.walls.length > 0) {
    parsed.dimensions.wallExtents = calculateWallExtents(parsed.walls, parsed.dimensions);
  }

  return parsed;
}

/**
 * Calculate wall extents within padded area
 */
export function calculateWallExtents(walls, dimensions) {
  if (!walls || walls.length === 0 || !dimensions) {
    return null;
  }

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const paddingOffsetX = (dimensions.width || 0) * (dimensions.padding || 0);
  const paddingOffsetY = (dimensions.height || 0) * (dimensions.padding || 0);

  walls.forEach(wall => {
    if (wall.c && wall.c.length === 4) {
      const [x0, y0, x1, y1] = wall.c;
      const adjX0 = x0 - paddingOffsetX;
      const adjY0 = y0 - paddingOffsetY;
      const adjX1 = x1 - paddingOffsetX;
      const adjY1 = y1 - paddingOffsetY;

      minX = Math.min(minX, adjX0, adjX1);
      maxX = Math.max(maxX, adjX0, adjX1);
      minY = Math.min(minY, adjY0, adjY1);
      maxY = Math.max(maxY, adjY0, adjY1);
    }
  });

  if (minX !== Infinity) {
    return { minX, maxX, minY, maxY };
  }

  return null;
}

/**
 * Transform map coordinates to canvas coordinates using wall extents
 */
export function transformMapCoordsToCanvas(mapX, mapY, mapDimensions, canvasGridSize, gridOffsetX, gridOffsetY, gridConfig = null) {
  if (!mapDimensions) {
    // No mapDimensions - return coordinates with grid offsets
    return {
      x: gridOffsetX + mapX,
      y: gridOffsetY + mapY
    };
  }

  if (!mapDimensions.wallExtents) {
    // No wallExtents - create default fallback based on map dimensions
    const defaultWallExtents = {
      minX: 0,
      maxX: mapDimensions.width || 1920,
      minY: 0,
      maxY: mapDimensions.height || 1080
    };
    mapDimensions.wallExtents = defaultWallExtents;
  }

  // Calculate padding offset in original map pixels (same as free grid mode)
  const padding = mapDimensions.padding || 0;
  const paddingOffsetX = mapDimensions.width * padding;
  const paddingOffsetY = mapDimensions.height * padding;

  // Adjust original coordinates by subtracting the padding offset
  const adjustedX = mapX - paddingOffsetX;
  const adjustedY = mapY - paddingOffsetY;

  // Use the full grid area for transformations, not just wall extents
  // Grid configuration is now required for proper wall transformation
  if (!gridConfig || !gridConfig.gridColumns || !gridConfig.gridRows) {
    console.warn('transformMapCoordsToCanvas: Missing gridConfig, using canvas-based fallback');
    // Use canvas dimensions as fallback for dynamic grid sizing
    const gridCols = Math.floor(window.innerWidth / canvasGridSize);
    const gridRows = Math.floor(window.innerHeight / canvasGridSize);
    gridConfig = {
      gridColumns: gridCols,
      gridRows: gridRows,
      mapPixelWidth: mapDimensions?.width || window.innerWidth,
      mapPixelHeight: mapDimensions?.height || window.innerHeight
    };
  }
  
  const gridCols = gridConfig.gridColumns;
  const gridRows = gridConfig.gridRows;
  const canvasGridAreaWidth = gridCols * canvasGridSize;
  const canvasGridAreaHeight = gridRows * canvasGridSize;

  // Calculate scaling based on the full map dimensions, not wall extents
  const mapPixelWidth = gridConfig.mapPixelWidth || mapDimensions?.width || window.innerWidth;
  const mapPixelHeight = gridConfig.mapPixelHeight || mapDimensions?.height || window.innerHeight;

  const scaleX = mapPixelWidth > 0 ? canvasGridAreaWidth / mapPixelWidth : 1;
  const scaleY = mapPixelHeight > 0 ? canvasGridAreaHeight / mapPixelHeight : 1;

  // Apply background offsets to align with the video background
  // These come from the FVTT JSON background.offsetX and background.offsetY
  const bgOffsetX = (mapDimensions.background?.offsetX || 0) * scaleX;
  const bgOffsetY = (mapDimensions.background?.offsetY || 0) * scaleY;

  // Align walls correctly to the video (centered within grid area)
  // The grid area (canvasGridAreaWidth) might not perfectly match the canvas width
  // We assume gridOffsetX handles the centering of the grid area on the canvas

  // Adjust for manual/physical grid modes where canvasGridArea might differ from rendered map size?
  // No, standard logic assumes:
  // Map Video is rendered to fill (gridCols * gridSize, gridRows * gridSize)
  // Walls are transformed to match that area.

  const targetX = gridOffsetX + adjustedX * scaleX + bgOffsetX;
  const targetY = gridOffsetY + adjustedY * scaleY + bgOffsetY;

  return { x: targetX, y: targetY };
}

/**
 * Transform map coordinates to canvas coordinates for Free Grid mode
 * In this mode, walls maintain their original pixel positions relative to the canvas/video
 */
export function transformMapCoordsToCanvasFreeGrid(mapX, mapY, mapDimensions, canvasWidth, canvasHeight, videoElement, gridConfig = null) {
  if (!mapDimensions) {
    console.warn('[transformMapCoordsToCanvasFreeGrid] Missing mapDimensions');
    return { x: mapX, y: mapY };
  }

  // Apply the same coordinate space handling as the standard mode
  // Wall coordinates are in a padded coordinate space
  const padding = mapDimensions.padding || 0;
  const paddingOffsetX = mapDimensions.width * padding;
  const paddingOffsetY = mapDimensions.height * padding;
  
  // Adjust coordinates by subtracting padding offset (same as standard mode)
  const adjustedX = mapX - paddingOffsetX;
  const adjustedY = mapY - paddingOffsetY;

  let scale, offsetX, offsetY;

  if (videoElement && videoElement.videoWidth > 0 && videoElement.videoHeight > 0) {
    const videoWidth = videoElement.videoWidth;
    const videoHeight = videoElement.videoHeight;
    const videoAspect = videoWidth / videoHeight;
    const canvasAspect = canvasWidth / canvasHeight;
    
    // Calculate video's rendered dimensions (object-fit: contain)
    let renderedWidth, renderedHeight;
    if (canvasAspect > videoAspect) {
      // Canvas is wider - video constrained by height
      renderedHeight = canvasHeight;
      renderedWidth = canvasHeight * videoAspect;
    } else {
      // Canvas is taller - video constrained by width
      renderedWidth = canvasWidth;
      renderedHeight = canvasWidth / videoAspect;
    }
    
    // Video is centered in canvas
    offsetX = (canvasWidth - renderedWidth) / 2;
    offsetY = (canvasHeight - renderedHeight) / 2;
    
    // Use dynamic map dimensions if gridConfig is provided, otherwise use mapDimensions
    const effectiveWidth = gridConfig?.mapPixelWidth || gridConfig?.mapWidth || mapDimensions.width || 1920;
    const effectiveHeight = gridConfig?.mapPixelHeight || gridConfig?.mapHeight || mapDimensions.height || 1080;
    scale = Math.min(renderedWidth / effectiveWidth, renderedHeight / effectiveHeight);

  } else {
    // Fallback when no video element
    // Use dynamic map dimensions if gridConfig is provided, otherwise use mapDimensions
    const effectiveWidth = gridConfig?.mapPixelWidth || gridConfig?.mapWidth || mapDimensions.width || 1920;
    const effectiveHeight = gridConfig?.mapPixelHeight || gridConfig?.mapHeight || mapDimensions.height || 1080;
    const scaleX = canvasWidth / effectiveWidth;
    const scaleY = canvasHeight / effectiveHeight;
    scale = Math.min(scaleX, scaleY);
    
    const scaledWidth = effectiveWidth * scale;
    const scaledHeight = effectiveHeight * scale;
    offsetX = (canvasWidth - scaledWidth) / 2;
    offsetY = (canvasHeight - scaledHeight) / 2;
  }

  // Apply fine-tuned offsets for pixel-perfect alignment
  // The outer rectangle (wall boundary) should fit just inside the screen
  const fineOffsetX = -12; // Move further left to fit boundary rectangle inside screen
  const fineOffsetY = -10; // Move up (negative Y)
  
  // Apply the background offset plus fine-tuning
  const bgOffsetX = 2; // From FVTT JSON: background.offsetX
  const bgOffsetY = 55; // From FVTT JSON: background.offsetY
  
  const finalAdjustedX = adjustedX + bgOffsetX + fineOffsetX;
  const finalAdjustedY = adjustedY + bgOffsetY + fineOffsetY;
  
  // Transform to canvas pixels
  const targetX = offsetX + finalAdjustedX * scale;
  const targetY = offsetY + finalAdjustedY * scale;

  return { x: targetX, y: targetY };
}

/**
 * Check if a wall blocks sight (for fog of war)
 */
export function wallBlocksSight(wall) {
  const isDoor = wall.door === 1 || wall.door === 2;
  const isClosedOrLocked = wall.ds === 0 || wall.ds === 2;
  const blocksSight = wall.sight === 20;

  if (isDoor) {
    return isClosedOrLocked;
  }
  return blocksSight;
}

// Export for use in main process
if (typeof module !== 'undefined' && module.exports) {
 module.exports = {
    loadMapData,
    calculateWallExtents,
    transformMapCoordsToCanvas,
    transformMapCoordsToCanvasFreeGrid,
    wallBlocksSight
  };
}
