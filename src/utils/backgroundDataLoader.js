/**
 * Background Data Loader
 * Loads background data from multiple sources with caching and filtering capabilities
 */

const BACKGROUND_DATA_PATH = '/assets/compendium/data/backgrounds';
const COMPENDIUM_INDEX_PATH = '/assets/compendium/index.json';

/**
 * In-memory cache for loaded background data
 */
const cache = {
  compendiumIndex: null,
  backgrounds: new Map(),
  sources: new Map(),
  backgroundFluff: new Map(),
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
 * Get list of available background sources
 * @returns {Promise<Array<string>>} - Array of source codes
 */
export const getBackgroundSources = async () => {
  try {
    const index = await loadCompendiumIndex();
    const backgroundPath = index.categories.backgrounds?.path || 'data/backgrounds';
    
    // Check which sources have background data
    const sources = [];
    for (const source of index.sources) {
      const testPath = `/assets/compendium/${backgroundPath}/${source}/backgrounds.json`;
      try {
        const response = await fetch(testPath, { method: 'HEAD' });
        if (response.ok) {
          sources.push(source);
        }
      } catch (error) {
        // Source doesn't have backgrounds, skip it
        continue;
      }
    }
    
    return sources;
  } catch (error) {
    console.error('Error getting background sources:', error);
    return [];
  }
};

/**
 * Load background data from a specific source
 * @param {string} sourceCode - Source code (e.g., 'PHB', 'XPHB')
 * @returns {Promise<Array>} - Array of background objects
 */
export const loadBackgroundsBySource = async (sourceCode) => {
  if (cache.sources.has(sourceCode)) {
    return cache.sources.get(sourceCode);
  }

  try {
    const backgroundPath = `${BACKGROUND_DATA_PATH}/${sourceCode}/backgrounds.json`;
    const response = await fetch(backgroundPath);
    
    if (!response.ok) {
      // Source doesn't have backgrounds, return empty array silently
      return [];
    }

    // Check if response is JSON
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      // Not JSON, likely HTML error page - silently return empty array
      return [];
    }

    const data = await response.json();
    let backgrounds = data.background || [];

    // Resolve _copy references
    backgrounds = await resolveCopyReferences(backgrounds, sourceCode);

    // Load fluff data if available
    const fluffPath = `${BACKGROUND_DATA_PATH}/${sourceCode}/fluff.json`;
    try {
      const fluffResponse = await fetch(fluffPath, {
        cache: 'no-cache' // Bypass cache to avoid cache read failures
      });
      if (fluffResponse.ok) {
        const contentType = fluffResponse.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const fluffData = await fluffResponse.json();
          mergeFluffData(backgrounds, fluffData);
        }
      }
    } catch (error) {
      // Silently ignore missing fluff data
    }

    cache.sources.set(sourceCode, backgrounds);
    
    // Add to background cache by name
    backgrounds.forEach(background => {
      const key = `${background.name}|${sourceCode}`;
      cache.backgrounds.set(key, background);
    });

    return backgrounds;
  } catch (error) {
    // Silently handle errors - source may not have backgrounds
    return [];
  }
};

/**
 * Load all backgrounds from all available sources
 * @returns {Promise<Array>} - Array of all background objects
 */
export const loadAllBackgrounds = async () => {
  try {
    const sources = await getBackgroundSources();
    const allBackgrounds = [];
    
    for (const sourceCode of sources) {
      const backgrounds = await loadBackgroundsBySource(sourceCode);
      allBackgrounds.push(...backgrounds);
    }
    
    return allBackgrounds;
  } catch (error) {
    console.error('Error loading all backgrounds:', error);
    return [];
  }
};

/**
 * Get a specific background by name with source priority
 * @param {string} backgroundName - Name of the background
 * @param {string} [sourceCode] - Optional source code for direct lookup
 * @returns {Promise<Object|null>} - Background object or null if not found
 */
export const getBackground = async (backgroundName, sourceCode = null) => {
  // Check cache first with source
  if (sourceCode) {
    const key = `${backgroundName}|${sourceCode}`;
    if (cache.backgrounds.has(key)) {
      return cache.backgrounds.get(key);
    }
    
    // Load from source
    const backgrounds = await loadBackgroundsBySource(sourceCode);
    return backgrounds.find(b => b.name === backgroundName) || null;
  }

  // If no source specified, search all sources
  const allBackgrounds = await loadAllBackgrounds();
  return allBackgrounds.find(b => b.name === backgroundName) || null;
};

/**
 * Search backgrounds by name (case-insensitive partial match)
 * @param {string} searchTerm - Search term
 * @param {Array} [backgrounds] - Array of backgrounds to search (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of backgrounds
 */
export const searchBackgrounds = async (searchTerm, backgrounds = null) => {
  const backgroundList = backgrounds || await loadAllBackgrounds();
  const term = searchTerm.toLowerCase();
  
  return backgroundList.filter(background => 
    background.name.toLowerCase().includes(term)
  );
};

/**
 * Filter backgrounds by source
 * @param {string|Array<string>} sources - Source code(s) to filter by
 * @param {Array} [backgrounds] - Array of backgrounds to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of backgrounds
 */
export const filterBySource = async (sources, backgrounds = null) => {
  const backgroundList = backgrounds || await loadAllBackgrounds();
  const sourceArray = Array.isArray(sources) ? sources : [sources];
  
  return backgroundList.filter(background => sourceArray.includes(background.source));
};

/**
 * Apply multiple filters to backgrounds
 * @param {Object} filters - Object containing filter criteria
 * @param {Array} [backgrounds] - Array of backgrounds to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of backgrounds
 */
export const applyFilters = async (filters, backgrounds = null) => {
  let result = backgrounds || await loadAllBackgrounds();
  
  if (filters.search) {
    result = await searchBackgrounds(filters.search, result);
  }
  
  if (filters.source) {
    result = await filterBySource(filters.source, result);
  }
  
  return result;
};

/**
 * Resolve _copy references in background data
 * @param {Array} backgrounds - Array of background objects
 * @param {string} currentSource - Current source code being loaded
 * @returns {Promise<Array>} - Array with resolved references
 */
const resolveCopyReferences = async (backgrounds, currentSource) => {
  const resolved = [];
  
  for (const background of backgrounds) {
    if (background._copy) {
      // Need to copy from another background
      const { name: sourceName, source: sourceCode, _mod } = background._copy;
      
      // Load the source background directly without using getBackground to avoid circular dependency
      let sourceBackground = null;
      
      // Check cache first
      const cacheKey = `${sourceName}|${sourceCode}`;
      if (cache.backgrounds.has(cacheKey)) {
        sourceBackground = cache.backgrounds.get(cacheKey);
      } else {
        // Load the source if not in cache
        try {
          const backgroundPath = `${BACKGROUND_DATA_PATH}/${sourceCode}/backgrounds.json`;
          const response = await fetch(backgroundPath);
          
          if (response.ok) {
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
              const data = await response.json();
              const sourceBackgrounds = data.background || [];
              
              // Find the specific background we need
              sourceBackground = sourceBackgrounds.find(b => b.name === sourceName);
              
              // Cache all backgrounds from this source
              sourceBackgrounds.forEach(bg => {
                const key = `${bg.name}|${sourceCode}`;
                cache.backgrounds.set(key, bg);
              });
            }
          }
        } catch (error) {
          console.warn(`Error loading source background ${sourceName} from ${sourceCode}:`, error);
        }
      }
      
      if (sourceBackground) {
        // Deep clone the source background to avoid mutation
        const clonedSource = JSON.parse(JSON.stringify(sourceBackground));
        
        // Merge the source data with the current background
        // Keep the current background's name and source
        const merged = {
          ...clonedSource,
          name: background.name,
          source: background.source,
          page: background.page,
          additionalSources: background.additionalSources,
        };
        
        // Apply modifications if specified
        if (_mod && _mod.entries) {
          merged.entries = applyEntryModifications(clonedSource.entries || [], _mod.entries);
        }
        
        // Preserve other fields from the background that uses _copy
        Object.keys(background).forEach(key => {
          if (key !== '_copy' && key !== 'name' && key !== 'source' && key !== 'page' && key !== 'additionalSources') {
            merged[key] = background[key];
          }
        });
        
        resolved.push(merged);
      } else {
        console.warn(`Could not resolve _copy reference: ${sourceName} from ${sourceCode}`);
        resolved.push(background);
      }
    } else {
      resolved.push(background);
    }
  }
  
  return resolved;
};

/**
 * Apply entry modifications from _mod field
 * @param {Array} entries - Original entries array
 * @param {Object} mod - Modification object
 * @returns {Array} - Modified entries array
 */
const applyEntryModifications = (entries, mod) => {
  if (!entries) return [];
  
  const result = [...entries];
  
  if (mod.mode === 'insertArr') {
    // Insert items at specified index
    const index = mod.index ?? 0;
    const items = Array.isArray(mod.items) ? mod.items : [mod.items];
    result.splice(index, 0, ...items);
  } else if (mod.mode === 'replaceArr') {
    // Replace entry with matching name
    const replaceIndex = result.findIndex(entry =>
      entry && entry.name === mod.replace
    );
    if (replaceIndex !== -1) {
      const items = Array.isArray(mod.items) ? mod.items : [mod.items];
      result.splice(replaceIndex, 1, ...items);
    }
  } else if (mod.mode === 'appendArr') {
    // Append items to end
    const items = Array.isArray(mod.items) ? mod.items : [mod.items];
    result.push(...items);
  }
  
  return result;
};

/**
 * Merge fluff/lore data with background data
 * @param {Array} backgrounds - Array of background objects
 * @param {Object} fluffData - Fluff data object
 */
const mergeFluffData = (backgrounds, fluffData) => {
  if (!fluffData || !fluffData.backgroundFluff) {
    return;
  }
  
  const fluffMap = new Map();
  fluffData.backgroundFluff.forEach(fluff => {
    const key = `${fluff.name}|${fluff.source}`;
    fluffMap.set(key, fluff);
    cache.backgroundFluff.set(key, fluff);
  });
  
  backgrounds.forEach(background => {
    const key = `${background.name}|${background.source}`;
    if (fluffMap.has(key)) {
      background.fluff = fluffMap.get(key);
    }
  });
};

/**
 * Clear all cached data
 */
export const clearCache = () => {
  cache.compendiumIndex = null;
  cache.backgrounds.clear();
  cache.sources.clear();
  cache.backgroundFluff.clear();
};

/**
 * Get cache statistics
 * @returns {Object} - Cache statistics
 */
export const getCacheStats = () => {
  return {
    sourcesLoaded: cache.sources.size,
    backgroundsInCache: cache.backgrounds.size,
    indexLoaded: !!cache.compendiumIndex,
  };
};

/**
 * Preload specific sources for better performance
 * @param {Array<string>} sourceCodes - Array of source codes to preload
 * @returns {Promise<void>}
 */
export const preloadSources = async (sourceCodes) => {
  const promises = sourceCodes.map(code => loadBackgroundsBySource(code));
  await Promise.all(promises);
};

export default {
  loadCompendiumIndex,
  getBackgroundSources,
  loadBackgroundsBySource,
  loadAllBackgrounds,
  getBackground,
  searchBackgrounds,
  filterBySource,
  applyFilters,
  clearCache,
  getCacheStats,
  preloadSources,
};