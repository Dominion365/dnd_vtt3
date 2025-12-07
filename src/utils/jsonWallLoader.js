/**
 * JSON Wall Data Loader
 * Utility to scan and load JSON wall data files
 */

/**
 * Get list of available JSON wall data files
 * @returns {Promise<Array>} Array of available JSON files with metadata
 */
export async function getAvailableJsonFiles() {
  try {
    const jsonPath = '/assets/maps/WEBM/JSON/';
    const response = await fetch(jsonPath);
    
    if (!response.ok) {
      console.warn('Could not access JSON directory');
      return [];
    }
    
    // Since we can't directly list directory contents via fetch,
    // we'll return a predefined list based on known files
    const knownJsonFiles = [
      'cascade-pool-grasslands.json',
      'fvtt-Scene-cascade-pool-grasslands.json',
      'fvtt-Scene-dragons-pride.json',
      'fvtt-Scene-raider-camp-cave-empty.json',
      'fvtt-Scene-raider-camp-cave.json',
      'fvtt-Scene-raider-camp-ravine-night.json',
      'fvtt-Scene-raider-camp-ravine.json',
      'fvtt-Scene-ruby-sanctum-holo-dragon.json',
      'fvtt-Scene-ruby-sanctum-no-dragon.json',
      'fvtt-Scene-tows_1-5_8.json',
      'fvtt-Scene-tows_6-7_16-18.json',
      'fvtt-Scene-tows_9-15.json',
      'fvtt-Scene-tows-19-24.json',
      'fvtt-Scene-tows-25_27.json'
    ];
    
    return knownJsonFiles.map(filename => ({
      filename,
      displayName: filename.replace('.json', '').replace(/fvtt-Scene-/g, '').replace(/_/g, ' '),
      path: `${jsonPath}${filename}`
    }));
  } catch (error) {
    console.error('Error scanning JSON files:', error);
    return [];
  }
}

/**
 * Load specific JSON wall data file
 * @param {string} filename - The JSON filename to load
 * @returns {Promise<Object|null>} Parsed wall data or null if failed
 */
export async function loadJsonWallData(filename) {
  try {
    const jsonPath = `/assets/maps/WEBM/JSON/${filename}`;
    const response = await fetch(jsonPath);
    
    if (!response.ok) {
      console.warn(`JSON file not found: ${filename}`);
      return null;
    }
    
    const wallData = await response.json();
    return wallData;
  } catch (error) {
    console.error(`Failed to load JSON wall data for ${filename}:`, error);
    return null;
  }
}

/**
 * Parse Foundry VTT wall format from loaded JSON
 * @param {Object} data - Raw JSON data
 * @returns {Object} Parsed wall data
 */
export function parseJsonWallData(data) {
  if (!data) return null;
  
  const parsed = {
    dimensions: {
      width: data.width || 1920,
      height: data.height || 1080,
      padding: data.padding || 0,
      gridSize: data.grid?.size || 55,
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

  return parsed;
}