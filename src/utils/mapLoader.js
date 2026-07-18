/**
 * Map loader utility for loading VTT map data (Foundry VTT format initially)
 * Designed to be extensible for other VTT formats in the future
 */

/**
 * Load JSON data via IPC (Electron main process)
 * Used for files outside the web-served directories
 * @param {string} filePath - Path to the JSON file (can be local:// URL or filesystem path)
 * @returns {Promise<Object|null>} Parsed JSON data or null if failed
 */
async function loadJsonViaIPC(filePath) {
  if (typeof window !== 'undefined' && window.electronAPI?.loadJsonFile) {
    try {
      const data = await window.electronAPI.loadJsonFile(filePath);
      return data;
    } catch (error) {
      console.warn('[mapLoader] IPC JSON load failed:', error);
      return null;
    }
  }
  return null;
}

/**
 * Check if a path is a local:// URL
 * @param {string} path - Path to check
 * @returns {boolean} True if path is a local:// URL
 */
function isLocalUrl(path) {
  return path && path.startsWith('local://');
}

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

  const normalizedMapName = String(mapName).replace(/\\/g, '/');
  if (
    normalizedMapName.includes('/assets/campaign/demo_village/village/oakhaven-3d-roofed-gameplay') ||
    normalizedMapName.includes('campaign/demo_village/village/oakhaven-3d-roofed-gameplay')
  ) {
    try {
      const response = await fetch('/assets/maps/WEBM/JSON/campaign/demo_village/village/oakhaven-3d-roofed-gameplay.json');
      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const mapData = await response.json();
          return parseFoundryVTTMap(mapData);
        }
      }
    } catch (error) {
      console.warn('[mapLoader] Failed to load Oakhaven wall trace JSON:', error);
    }
  }

  if (
    normalizedMapName.includes('/assets/campaign/demo_village/village/city1-fortress') ||
    normalizedMapName.includes('campaign/demo_village/village/city1-fortress') ||
    normalizedMapName.includes('/assets/campaign/demo_village/village/oakhaven-3d-') ||
    normalizedMapName.includes('campaign/demo_village/village/oakhaven-3d-') ||
    normalizedMapName.includes('/assets/campaign/demo_village/whispering_woods/') ||
    normalizedMapName.includes('campaign/demo_village/whispering_woods/') ||
    normalizedMapName.includes('/assets/campaign/demo_village/mountain_pass/') ||
    normalizedMapName.includes('campaign/demo_village/mountain_pass/')
  ) {
    return {
      walls: [],
      doors: [],
      dimensions: {
        width: 3840,
        height: 2160,
        sceneWidth: 3840,
        sceneHeight: 2160,
        gridSize: 80,
        gridDistance: 5,
        padding: 0,
        background: {
          offsetX: 0,
          offsetY: 0
        }
      }
    };
  }

  // Handle imported maps from the "Import Map" feature
  if (mapName.startsWith('/assets/maps/imported/')) {
    try {
      // The mapName here is the full path to the image/video, e.g. /assets/maps/imported/my-map.png
      // We need to look for my-map.png.json in the same directory
      // Note: We need to use fetch because this is running in the browser context
      const jsonPath = `${mapName}.json`;
      console.log(`[mapLoader] Attempting to load imported map metadata: ${jsonPath}`);

      const response = await fetch(jsonPath);
      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const gridConfig = await response.json();
          console.log(`[mapLoader] Loaded metadata for imported map`);

          // Convert simple grid config to full map structure
          return {
            walls: [], // Imported maps start with no walls
            doors: [],
            lighting: [],
            dimensions: {
              width: gridConfig.mapPixelWidth,
              height: gridConfig.mapPixelHeight,
              sceneWidth: gridConfig.mapPixelWidth,
              sceneHeight: gridConfig.mapPixelHeight
            },
            grid: {
              size: gridConfig.gridSize,
              offsetX: gridConfig.gridOffsetX,
              offsetY: gridConfig.gridOffsetY,
              columns: gridConfig.gridColumns,
              rows: gridConfig.gridRows,
              color: gridConfig.gridColor
            }
          };
        } else {
          console.log(`[mapLoader] Metadata file at ${jsonPath} is not JSON (received ${contentType})`);
        }
      } else {
        console.log(`[mapLoader] No metadata found for imported map, using defaults`);
        return null; // Fallback to auto-scaling logic in GameBoard
      }
    } catch (error) {
      console.error(`[mapLoader] Error loading imported map metadata:`, error);
      return null;
    }
  }

  // Handle server-side local source paths (from ServerFilePicker)
  if (mapName.startsWith('/local-source/')) {
    console.log(`[mapLoader] Loading map data for server-side path: ${mapName}`);
    try {
      // Look for my-map.png.json
      const jsonPath = `${mapName}.json`;
      const response = await fetch(jsonPath);
      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await response.json();
          console.log(`[mapLoader] Loaded metadata via /local-source/`);

          // If it's a grid config (from ImportMapDialog)
          if (data.mapPixelWidth && data.gridSize) {
            return {
              walls: [],
              doors: [],
              dimensions: {
                width: data.mapPixelWidth,
                height: data.mapPixelHeight,
                sceneWidth: data.mapPixelWidth,
                sceneHeight: data.mapPixelHeight
              },
              grid: {
                size: data.gridSize,
                offsetX: data.gridOffsetX,
                offsetY: data.gridOffsetY,
                columns: data.gridColumns,
                rows: data.gridRows,
                color: data.gridColor
              }
            };
          }

          // If it's a full Foundry VTT JSON
          return parseFoundryVTTMap(data);
        } else {
          console.log(`[mapLoader] Metadata file at ${jsonPath} is not JSON (received ${contentType})`);
        }
      }
    } catch (error) {
      console.log(`[mapLoader] No JSON metadata found for server path: ${mapName}`);
    }
    return null;
  }

  // Handle local:// URLs (files from custom folders outside project)
  if (isLocalUrl(mapName)) {
    console.log(`[mapLoader] Loading map data for local:// URL: ${mapName}`);

    // Try to find corresponding JSON file
    // For local://C:/path/to/map.webp, look for local://C:/path/to/map.json
    const jsonPath = mapName.replace(/\.(webm|mp4|webp|jpg|png)$/i, '.json');

    // First try via IPC (most reliable for filesystem paths)
    const ipcData = await loadJsonViaIPC(jsonPath);
    if (ipcData) {
      console.log(`[mapLoader] Loaded JSON via IPC for local:// map`);
      return parseFoundryVTTMap(ipcData);
    }

    // Fallback: try fetch with local:// URL
    try {
      const response = await fetch(jsonPath);
      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const mapData = await response.json();
          console.log(`[mapLoader] Loaded JSON via fetch for local:// map`);
          return parseFoundryVTTMap(mapData);
        }
      }
    } catch (error) {
      console.log(`[mapLoader] No JSON data for local:// map, loading without walls`);
    }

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
      // console.log(`[mapLoader] Attempting to load JSON for media file: ${jsonPath}`);
      const response = await fetch(jsonPath);

      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const mapData = await response.json();
          // console.log(`[mapLoader] Successfully loaded JSON for ${baseFileName}`);
          return parseFoundryVTTMap(mapData);
        } else {
          // console.log(`[mapLoader] Metadata file at ${jsonPath} is not JSON (received ${contentType})`);
          return null;
        }
      } else {
        // console.log(`[mapLoader] No JSON file found for ${baseFileName}, map will load without walls`);
        return null;
      }
    } catch (error) {
      // console.log(`[mapLoader] No JSON data for media file: ${baseFileName}`, error);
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
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const mapData = await response.json();
          return parseFoundryVTTMap(mapData);
        }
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

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const mapData = await response.json();
      return parseFoundryVTTMap(mapData);
    } else {
      console.log(`[mapLoader] Metadata file at ${jsonPath} is not JSON (received ${contentType})`);
      return null;
    }
  } catch (error) {
    // If it's a 404 or network error for JSON file, return null silently
    // Maps without JSON data are perfectly valid (they just won't have walls/doors)
    if (error.message?.includes('404') || error.message?.includes('Failed to fetch')) {
      return null;
    }
    // Only log unexpected errors
    console.warn(`Failed to load map data for ${mapName}:`, error);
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
  // Use gridConfig for map pixel dimensions if mapDimensions is missing
  const mapWidth = mapDimensions?.width || gridConfig?.mapPixelWidth || 1920;
  const mapHeight = mapDimensions?.height || gridConfig?.mapPixelHeight || 1080;

  // Calculate padding offset in original map pixels
  const padding = mapDimensions?.padding || 0;
  const paddingOffsetX = mapWidth * padding;
  const paddingOffsetY = mapHeight * padding;

  // Adjust original coordinates by subtracting the padding offset
  // Map coordinates (mapX) are file-relative (0,0 is top-left of image).
  // The grid (playable area) starts at (paddingOffsetX, paddingOffsetY) in the file.
  const adjustedX = mapX - paddingOffsetX;
  const adjustedY = mapY - paddingOffsetY;

  // Use the stored scale factors from the resize handler (renderedMapWidth / mapPixelWidth)
  // These match the CSS object-fit:contain scale exactly, unlike gridCols*gridSize which has rounding error
  const scaleX = gridConfig?.scaleFactorX || (mapWidth > 0 ? (window.innerWidth / mapWidth) : 1);
  const scaleY = gridConfig?.scaleFactorY || (mapHeight > 0 ? (window.innerHeight / mapHeight) : 1);

  // Apply background offsets to align with the video background
  // These come from the FVTT JSON background.offsetX and background.offsetY
  const bgOffsetX = (mapDimensions?.background?.offsetX || 0) * scaleX;
  const bgOffsetY = (mapDimensions?.background?.offsetY || 0) * scaleY;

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
