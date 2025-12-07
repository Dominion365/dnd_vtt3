/**
 * Race Data Loader
 * Loads race data from multiple sources with caching and filtering capabilities
 */

const RACE_DATA_PATH = '/assets/compendium/data/races';
const COMPENDIUM_INDEX_PATH = '/assets/compendium/index.json';

/**
 * In-memory cache for loaded race data
 */
const cache = {
  compendiumIndex: null,
  races: new Map(),
  sources: new Map(),
  raceFluff: new Map(),
};

/**
 * Load the compendium index
 * @returns {Promise<Object>} - Compendium index object
 */
export const loadCompendiumIndex = async () => {
  if (cache.compendiumIndex) {
    return cache.compendiumIndex;
  }

  try {
    const response = await fetch(COMPENDIUM_INDEX_PATH);
    if (!response.ok) {
      throw new Error(`Failed to load compendium index: ${response.statusText}`);
    }
    cache.compendiumIndex = await response.json();
    return cache.compendiumIndex;
  } catch (error) {
    console.error('Error loading compendium index:', error);
    return { categories: {}, sources: [], lastUpdated: null };
  }
};

/**
 * Get list of available race sources
 * @returns {Promise<Array<string>>} - Array of source codes
 */
export const getRaceSources = async () => {
  try {
    const index = await loadCompendiumIndex();
    const racePath = index.categories.races?.path || 'data/races';
    
    // Check which sources have race data
    const sources = [];
    for (const source of index.sources) {
      const testPath = `/assets/compendium/${racePath}/${source}/races.json`;
      try {
        const response = await fetch(testPath, { method: 'HEAD' });
        if (response.ok) {
          sources.push(source);
        }
      } catch (error) {
        // Source doesn't have races, skip it
        continue;
      }
    }
    
    return sources;
  } catch (error) {
    console.error('Error getting race sources:', error);
    return [];
  }
};

/**
 * Load race data from a specific source
 * @param {string} sourceCode - Source code (e.g., 'PHB', 'XPHB')
 * @returns {Promise<Array>} - Array of race objects
 */
export const loadRacesBySource = async (sourceCode) => {
  if (cache.sources.has(sourceCode)) {
    return cache.sources.get(sourceCode);
  }

  try {
    const racePath = `${RACE_DATA_PATH}/${sourceCode}/races.json`;
    const response = await fetch(racePath);
    
    if (!response.ok) {
      // Silent handling - missing data is normal
      return [];
    }

    // Check content-type before parsing
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      // Silent handling - not JSON content
      return [];
    }

    const data = await response.json();
    const races = data.race || [];

    // Load fluff data if available
    const fluffPath = `${RACE_DATA_PATH}/${sourceCode}/fluff.json`;
    try {
      const fluffResponse = await fetch(fluffPath, {
        cache: 'no-cache' // Bypass cache to avoid cache read failures
      });
      if (fluffResponse.ok) {
        const contentType = fluffResponse.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const fluffData = await fluffResponse.json();
          mergeFluffData(races, fluffData);
        }
      }
    } catch (error) {
      console.debug(`No fluff data for ${sourceCode}:`, error.message);
    }

    cache.sources.set(sourceCode, races);
    
    // Add to race cache by name
    races.forEach(race => {
      const key = `${race.name}|${sourceCode}`;
      cache.races.set(key, race);
    });

    return races;
  } catch (error) {
    // Silent handling - errors are expected for missing sources
    return [];
  }
};

/**
 * Load all races from all available sources
 * @returns {Promise<Array>} - Array of all race objects
 */
export const loadAllRaces = async () => {
  try {
    const sources = await getRaceSources();
    const allRaces = [];
    
    for (const sourceCode of sources) {
      const races = await loadRacesBySource(sourceCode);
      allRaces.push(...races);
    }
    
    return allRaces;
  } catch (error) {
    console.error('Error loading all races:', error);
    return [];
  }
};

/**
 * Get a specific race by name with source priority
 * @param {string} raceName - Name of the race
 * @param {string} [sourceCode] - Optional source code for direct lookup
 * @returns {Promise<Object|null>} - Race object or null if not found
 */
export const getRace = async (raceName, sourceCode = null) => {
  // Check cache first with source
  if (sourceCode) {
    const key = `${raceName}|${sourceCode}`;
    if (cache.races.has(key)) {
      return cache.races.get(key);
    }
    
    // Load from source
    const races = await loadRacesBySource(sourceCode);
    return races.find(r => r.name === raceName) || null;
  }

  // If no source specified, search all sources
  const allRaces = await loadAllRaces();
  return allRaces.find(r => r.name === raceName) || null;
};

/**
 * Search races by name (case-insensitive partial match)
 * @param {string} searchTerm - Search term
 * @param {Array} [races] - Array of races to search (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of races
 */
export const searchRaces = async (searchTerm, races = null) => {
  const raceList = races || await loadAllRaces();
  const term = searchTerm.toLowerCase();
  
  return raceList.filter(race => 
    race.name.toLowerCase().includes(term)
  );
};

/**
 * Filter races by size
 * @param {string|Array<string>} sizes - Size(s) to filter by (T, S, M, L, H, G)
 * @param {Array} [races] - Array of races to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of races
 */
export const filterBySize = async (sizes, races = null) => {
  const raceList = races || await loadAllRaces();
  const sizeArray = Array.isArray(sizes) ? sizes : [sizes];
  const sizesUpper = sizeArray.map(s => s.toUpperCase());
  
  return raceList.filter(race => {
    const raceSize = race.size?.[0] || race.size;
    if (!raceSize) return false;
    
    // Handle size as string or object
    const sizeValue = typeof raceSize === 'string' ? raceSize : raceSize.value;
    return sizesUpper.includes(sizeValue?.toUpperCase());
  });
};

/**
 * Filter races by source
 * @param {string|Array<string>} sources - Source code(s) to filter by
 * @param {Array} [races] - Array of races to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of races
 */
export const filterBySource = async (sources, races = null) => {
  const raceList = races || await loadAllRaces();
  const sourceArray = Array.isArray(sources) ? sources : [sources];
  
  return raceList.filter(race => sourceArray.includes(race.source));
};

/**
 * Apply multiple filters to races
 * @param {Object} filters - Object containing filter criteria
 * @param {Array} [races] - Array of races to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of races
 */
export const applyFilters = async (filters, races = null) => {
  let result = races || await loadAllRaces();
  
  if (filters.search) {
    result = await searchRaces(filters.search, result);
  }
  
  if (filters.size) {
    result = await filterBySize(filters.size, result);
  }
  
  if (filters.source) {
    result = await filterBySource(filters.source, result);
  }
  
  return result;
};

/**
 * Merge fluff/lore data with race data
 * @param {Array} races - Array of race objects
 * @param {Object} fluffData - Fluff data object
 */
const mergeFluffData = (races, fluffData) => {
  if (!fluffData || !fluffData.raceFluff) {
    return;
  }
  
  const fluffMap = new Map();
  fluffData.raceFluff.forEach(fluff => {
    const key = `${fluff.name}|${fluff.source}`;
    fluffMap.set(key, fluff);
    cache.raceFluff.set(key, fluff);
  });
  
  races.forEach(race => {
    const key = `${race.name}|${race.source}`;
    if (fluffMap.has(key)) {
      race.fluff = fluffMap.get(key);
    }
  });
};

/**
 * Clear all cached data
 */
export const clearCache = () => {
  cache.compendiumIndex = null;
  cache.races.clear();
  cache.sources.clear();
  cache.raceFluff.clear();
};

/**
 * Get cache statistics
 * @returns {Object} - Cache statistics
 */
export const getCacheStats = () => {
  return {
    sourcesLoaded: cache.sources.size,
    racesInCache: cache.races.size,
    indexLoaded: !!cache.compendiumIndex,
  };
};

/**
 * Preload specific sources for better performance
 * @param {Array<string>} sourceCodes - Array of source codes to preload
 * @returns {Promise<void>}
 */
export const preloadSources = async (sourceCodes) => {
  const promises = sourceCodes.map(code => loadRacesBySource(code));
  await Promise.all(promises);
};

export default {
  loadCompendiumIndex,
  getRaceSources,
  loadRacesBySource,
  loadAllRaces,
  getRace,
  searchRaces,
  filterBySize,
  filterBySource,
  applyFilters,
  clearCache,
  getCacheStats,
  preloadSources,
};