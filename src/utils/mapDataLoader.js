/**
 * Map Data Loader
 * Loads map configurations including video, walls (JSON), and ambient sounds (MP3)
 */

const MAP_CONFIGS = {
  'cascade-pool-grasslands': {
    name: 'Cascade Pool - Grasslands',
    video: 'cascade-pool-grasslands',
    videoPath: 'Cascade_Pool-Grasslands_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: [
      { c: [495, 220, 2411, 218], move: 20 },
      { c: [496, 1298, 495, 220], move: 20 },
      { c: [2412, 1298, 496, 1301], move: 20 },
      { c: [2413, 217, 2412, 1299], move: 20 }
    ]
  },
  'dragons-pride': {
    name: 'Dragons Pride',
    video: 'dragons-pride',
    videoPath: 'Dragons_Pride_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'ruby-sanctum-holo-dragon': {
    name: 'Ruby Sanctum (Holo Dragon)',
    video: 'ruby-sanctum-holo-dragon',
    videoPath: 'Ruby_Sanctum_holo_dragon_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'ruby-sanctum-no-dragon': {
    name: 'Ruby Sanctum (No Dragon)',
    video: 'ruby-sanctum-no-dragon',
    videoPath: 'Ruby_Sanctum_no_dragon_gridles_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  // Raider Camp Maps
  'raider-camp-cave-empty': {
    name: 'Raider Camp - Cave (Empty)',
    video: 'raider-camp-cave-empty',
    videoPath: 'Raider_Camp_Cave_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'raider-camp-cave': {
    name: 'Raider Camp - Cave',
    video: 'raider-camp-cave',
    videoPath: 'Raider_Camp_Cave_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'raider-camp-ravine': {
    name: 'Raider Camp - Ravine',
    video: 'raider-camp-ravine',
    videoPath: 'Raider_Camp_Ravine_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'raider-camp-ravine-night': {
    name: 'Raider Camp - Ravine (Night)',
    video: 'raider-camp-ravine-night',
    videoPath: 'Raider_Camp_Ravine_night_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  // Halls of Spidergod Cult Maps
  'halls-spidergod-1-4': {
    name: 'Halls of Spidergod Cult - Foyer/Shrine/Ritual/Hallway',
    video: 'halls-spidergod-1-4',
    videoPath: '1_Foyer_2_Shrine_3_Ritual_Chamber_4_Hallway-Halls_of_The_Spidergod_Cult__gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'halls-spidergod-5-6-10-11': {
    name: 'Halls of Spidergod Cult - Jail/Quarters/Tunnel',
    video: 'halls-spidergod-5-6-10-11',
    videoPath: '5_6_Jail_Chambers_10_Cultists_Quarters_Mess_Hall_11_Tunnel-Halls_of_The_Spidergod_Cult__gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'halls-spidergod-7-8': {
    name: 'Halls of Spidergod Cult - Intriguing Chamber',
    video: 'halls-spidergod-7-8',
    videoPath: '7_8_Intriguing_Chamber-Halls_of_The_Spidergod_Cult_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'halls-spidergod-9-12': {
    name: 'Halls of Spidergod Cult - Spider Dragon\'s Cavern',
    video: 'halls-spidergod-9-12',
    videoPath: '9_12_Spider_dragon\'s_Cavern_Halls_of_The_Spidergod_Cult_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  // The Old Witch's Shack Maps
  'tows-1-5-8': {
    name: 'The Old Witch\'s Shack - Areas 1-5, 8',
    video: 'tows-1-5-8',
    videoPath: 'TOWS_1-5_8_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'tows-6-7-16-18': {
    name: 'The Old Witch\'s Shack - Areas 6-7, 16-18',
    video: 'tows-6-7-16-18',
    videoPath: 'TOWS_6-7_16-18_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'tows-9-15': {
    name: 'The Old Witch\'s Shack - Areas 9-15',
    video: 'tows-9-15',
    videoPath: 'TOWS_9-15_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'tows-19-24': {
    name: 'The Old Witch\'s Shack - Areas 19-24',
    video: 'tows-19-24',
    videoPath: 'TOWS_19-24_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  'tows-25-27': {
    name: 'The Old Witch\'s Shack - Areas 25-27',
    video: 'tows-25-27',
    videoPath: 'TOWS_25-27_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  },
  // Other Maps
  'sigil-sanctum-ruined-first-floor': {
    name: 'The Sigil Sanctum - Ruined First Floor',
    video: 'sigil-sanctum-ruined-first-floor',
    videoPath: 'The_Sigil_Sanctum_Ruined_First_Floor_gridless_muted',
    gridSize: 55,
    width: 1920,
    height: 1080,
    walls: []
  }
};

/**
 * Get map configuration by ID
 * @param {string} mapId - The map identifier
 * @returns {Object|null} - Map configuration or null if not found
 */
export const getMapConfig = (mapId) => {
  return MAP_CONFIGS[mapId] || null;
};

/**
 * Load walls data from config (embedded)
 * @param {string} mapId - The map identifier
 * @returns {Array} - Array of wall objects
 */
export const loadMapWalls = (mapId) => {
  const config = getMapConfig(mapId);
  if (!config || !config.walls) {
    return [];
  }
  return config.walls;
};

/**
 * Convert Foundry VTT wall format to application format
 * @param {Array} foundryWalls - Walls from Foundry JSON
 * @param {number} gridSize - Grid size in pixels
 * @returns {Array} - Converted walls
 */
export const convertFoundryWalls = (foundryWalls, gridSize = 55) => {
  return foundryWalls.map(wall => {
    // Foundry wall format: { c: [x1, y1, x2, y2], move: 20, sight: 0, sound: 0, door: 0 }
    const [x1, y1, x2, y2] = wall.c;
    
    return {
      id: wall._id,
      x1,
      y1,
      x2,
      y2,
      blocksMovement: wall.move === 20, // 20 = blocks all movement
      blocksSight: wall.sight === 20,
      blocksSound: wall.sound === 20,
      isDoor: wall.door > 0,
      doorState: wall.ds === 1 ? 'open' : 'closed' // ds: 1 = open, 0 = closed
    };
  });
};

/**
 * Load complete map data including walls
 * @param {string} mapId - The map identifier
 * @returns {Object} - Complete map data
 */
export const loadMapData = (mapId) => {
  const config = getMapConfig(mapId);
  if (!config) {
    return { config: null, walls: [], dimensions: null };
  }

  const foundryWalls = loadMapWalls(mapId);
  const walls = convertFoundryWalls(foundryWalls, config.gridSize);

  // Calculate wall extents from foundry wall data to determine actual playable area
  let wallExtents = null;
  if (foundryWalls && foundryWalls.length > 0) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    
    foundryWalls.forEach(wall => {
      if (wall.c && wall.c.length === 4) {
        const [x0, y0, x1, y1] = wall.c;
        minX = Math.min(minX, x0, x1);
        maxX = Math.max(maxX, x0, x1);
        minY = Math.min(minY, y0, y1);
        maxY = Math.max(maxY, y0, y1);
      }
    });

    if (minX !== Infinity) {
      wallExtents = { minX, maxX, minY, maxY };
    }
  }

  // Calculate grid dimensions based on wall extents or map dimensions
  let effectiveWidth = config.width;
  let effectiveHeight = config.height;
  
  if (wallExtents) {
    // Use wall extents to determine the actual playable area
    const wallWidth = wallExtents.maxX - wallExtents.minX;
    const wallHeight = wallExtents.maxY - wallExtents.minY;
    // Use the larger of map dimensions or wall extents to ensure all content is accessible
    effectiveWidth = Math.max(effectiveWidth, wallWidth);
    effectiveHeight = Math.max(effectiveHeight, wallHeight);
  }

  // Calculate grid dimensions from effective area
  const gridCols = Math.ceil(effectiveWidth / config.gridSize);
  const gridRows = Math.ceil(effectiveHeight / config.gridSize);

  return {
    config,
    walls,
    gridSize: config.gridSize,
    dimensions: {
      width: config.width,
      height: config.height,
      gridSize: config.gridSize,
      gridDistance: 5, // Default 5ft per grid square
      wallExtents,     // Add wall extents for dynamic grid calculation
      effectiveWidth,  // Effective map width based on wall extents
      effectiveHeight, // Effective map height based on wall extents
      gridCols,        // Calculated grid columns based on effective dimensions
      gridRows         // Calculated grid rows based on effective dimensions
    }
  };
};

/**
 * Check if a map has walls data
 * @param {string} mapId - The map identifier
 * @returns {boolean} - True if map has walls
 */
export const hasWallsData = (mapId) => {
  const config = getMapConfig(mapId);
  return config && Array.isArray(config.walls) && config.walls.length > 0;
};

/**
 * Check if a map has ambient sound
 * @param {string} mapId - The map identifier
 * @returns {boolean} - True if map has sound
 */
export const hasAmbientSound = (mapId) => {
  const config = getMapConfig(mapId);
  return config && !!config.videoPath;
};

/**
 * Get all available map IDs
 * @returns {Array<string>} - Array of map IDs
 */
export const getAllMapIds = () => {
  return Object.keys(MAP_CONFIGS);
};

/**
 * Get all map configurations
 * @returns {Object} - All map configurations
 */
export const getAllMapConfigs = () => {
  return { ...MAP_CONFIGS };
};

/**
 * Get video path for map
 * @param {string} mapId - The map identifier
 * @returns {string} - Video file path
 */
export const getMapVideoPath = (mapId) => {
  const config = getMapConfig(mapId);
  if (!config) return null;
  return `/assets/maps/WEBM/VIDEO/${config.videoPath}.webm`;
};

/**
 * Get audio path for map
 * @param {string} mapId - The map identifier
 * @returns {string|null} - Audio file path or null
 */
export const getMapAudioPath = (mapId) => {
  const config = getMapConfig(mapId);
  if (!config || !config.videoPath) return null;
  return `/assets/maps/WEBM/MP3/${config.videoPath}.mp3`;
};

export default {
  getMapConfig,
  loadMapWalls,
  convertFoundryWalls,
  loadMapData,
  hasWallsData,
  hasAmbientSound,
  getAllMapIds,
  getAllMapConfigs,
  createMapAudio
};
// Create map audio element for ambient sound
export const createMapAudio = (mapId) => {
  const audioPath = getMapAudioPath(mapId);
  if (!audioPath) return null;

  const audio = new Audio();
  audio.src = audioPath;
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 0.5; // Default volume

  return audio;
};

// Export for use in main process if needed
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getMapConfig,
    loadMapWalls,
    convertFoundryWalls,
    loadMapData,
    hasWallsData,
    hasAmbientSound,
    getAllMapIds,
    getAllMapConfigs,
    getMapVideoPath,
    getMapAudioPath,
    createMapAudio
  };
}