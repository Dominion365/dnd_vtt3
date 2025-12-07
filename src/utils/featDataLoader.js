/**
 * Feat Data Loader
 * Loads feat data from multiple sources with caching and filtering capabilities
 */

const FEAT_DATA_PATH = '/assets/compendium/data/feats';
const COMPENDIUM_INDEX_PATH = '/assets/compendium/index.json';

/**
 * In-memory cache for loaded feat data
 */
const cache = {
  compendiumIndex: null,
  feats: new Map(),
  sources: new Map(),
  featFluff: new Map(),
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
 * Get list of available feat sources
 * @returns {Promise<Array<string>>} - Array of source codes
 */
export const getFeatSources = async () => {
  try {
    const index = await loadCompendiumIndex();
    const featPath = index.categories.feats?.path || 'data/feats';
    
    // Check which sources have feat data
    const sources = [];
    for (const source of index.sources) {
      const testPath = `/assets/compendium/${featPath}/${source}/feats.json`;
      try {
        const response = await fetch(testPath, { method: 'HEAD' });
        if (response.ok) {
          sources.push(source);
        }
      } catch (error) {
        // Source doesn't have feats, skip it
        continue;
      }
    }
    
    return sources;
  } catch (error) {
    console.error('Error getting feat sources:', error);
    return [];
  }
};

/**
 * Load feat data from a specific source
 * @param {string} sourceCode - Source code (e.g., 'PHB', 'XPHB')
 * @returns {Promise<Array>} - Array of feat objects
 */
export const loadFeatsBySource = async (sourceCode) => {
  if (cache.sources.has(sourceCode)) {
    return cache.sources.get(sourceCode);
  }

  try {
    const featPath = `${FEAT_DATA_PATH}/${sourceCode}/feats.json`;
    const response = await fetch(featPath);
    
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
    const feats = data.feat || [];

    // Load fluff data if available
    const fluffPath = `${FEAT_DATA_PATH}/${sourceCode}/fluff.json`;
    try {
      const fluffResponse = await fetch(fluffPath, {
        cache: 'no-cache' // Bypass cache to avoid cache read failures
      });
      if (fluffResponse.ok) {
        const fluffData = await fluffResponse.json();
        mergeFluffData(feats, fluffData);
      }
    } catch (error) {
      console.debug(`No fluff data for ${sourceCode}`);
    }

    cache.sources.set(sourceCode, feats);
    
    // Add to feat cache by name
    feats.forEach(feat => {
      const key = `${feat.name}|${sourceCode}`;
      cache.feats.set(key, feat);
    });

    return feats;
  } catch (error) {
    // Silent handling - errors are expected for missing sources
    return [];
  }
};

/**
 * Load all feats from all available sources
 * @returns {Promise<Array>} - Array of all feat objects
 */
export const loadAllFeats = async () => {
  try {
    const sources = await getFeatSources();
    const allFeats = [];
    
    for (const sourceCode of sources) {
      const feats = await loadFeatsBySource(sourceCode);
      allFeats.push(...feats);
    }
    
    return allFeats;
  } catch (error) {
    console.error('Error loading all feats:', error);
    return [];
  }
};

/**
 * Get a specific feat by name with source priority
 * @param {string} featName - Name of the feat
 * @param {string} [sourceCode] - Optional source code for direct lookup
 * @returns {Promise<Object|null>} - Feat object or null if not found
 */
export const getFeat = async (featName, sourceCode = null) => {
  // Check cache first with source
  if (sourceCode) {
    const key = `${featName}|${sourceCode}`;
    if (cache.feats.has(key)) {
      return cache.feats.get(key);
    }
    
    // Load from source
    const feats = await loadFeatsBySource(sourceCode);
    return feats.find(f => f.name === featName) || null;
  }

  // If no source specified, search all sources
  const allFeats = await loadAllFeats();
  return allFeats.find(f => f.name === featName) || null;
};

/**
 * Search feats by name (case-insensitive partial match)
 * @param {string} searchTerm - Search term
 * @param {Array} [feats] - Array of feats to search (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of feats
 */
export const searchFeats = async (searchTerm, feats = null) => {
  const featList = feats || await loadAllFeats();
  const term = searchTerm.toLowerCase();
  
  return featList.filter(feat => 
    feat.name.toLowerCase().includes(term)
  );
};

/**
 * Filter feats by prerequisite type
 * @param {string} prereqType - Type of prerequisite (e.g., 'ability', 'level', 'proficiency')
 * @param {Array} [feats] - Array of feats to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of feats
 */
export const filterByPrerequisite = async (prereqType, feats = null) => {
  const featList = feats || await loadAllFeats();
  const prereqTypeLower = prereqType.toLowerCase();
  
  return featList.filter(feat => {
    if (!feat.prerequisite) return false;
    
    // Check various prerequisite formats
    const prereqs = Array.isArray(feat.prerequisite) ? feat.prerequisite : [feat.prerequisite];
    
    return prereqs.some(prereq => {
      if (typeof prereq === 'string') {
        return prereq.toLowerCase().includes(prereqTypeLower);
      }
      
      // Check object-based prerequisites
      if (typeof prereq === 'object') {
        if (prereqTypeLower === 'ability' && prereq.ability) return true;
        if (prereqTypeLower === 'level' && prereq.level) return true;
        if (prereqTypeLower === 'proficiency' && prereq.proficiency) return true;
        if (prereqTypeLower === 'race' && prereq.race) return true;
        if (prereqTypeLower === 'spell' && prereq.spell) return true;
        if (prereqTypeLower === 'feat' && prereq.feat) return true;
      }
      
      return false;
    });
  });
};

/**
 * Filter feats that have no prerequisites
 * @param {Array} [feats] - Array of feats to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of feats with no prerequisites
 */
export const filterNoPrerequisites = async (feats = null) => {
  const featList = feats || await loadAllFeats();
  
  return featList.filter(feat => !feat.prerequisite || 
    (Array.isArray(feat.prerequisite) && feat.prerequisite.length === 0)
  );
};

/**
 * Filter feats by source
 * @param {string|Array<string>} sources - Source code(s) to filter by
 * @param {Array} [feats] - Array of feats to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of feats
 */
export const filterBySource = async (sources, feats = null) => {
  const featList = feats || await loadAllFeats();
  const sourceArray = Array.isArray(sources) ? sources : [sources];
  
  return featList.filter(feat => sourceArray.includes(feat.source));
};

/**
 * Apply multiple filters to feats
 * @param {Object} filters - Object containing filter criteria
 * @param {Array} [feats] - Array of feats to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of feats
 */
export const applyFilters = async (filters, feats = null) => {
  let result = feats || await loadAllFeats();
  
  if (filters.search) {
    result = await searchFeats(filters.search, result);
  }
  
  if (filters.prerequisite) {
    result = await filterByPrerequisite(filters.prerequisite, result);
  }
  
  if (filters.noPrerequisites) {
    result = await filterNoPrerequisites(result);
  }
  
  if (filters.source) {
    result = await filterBySource(filters.source, result);
  }
  
  return result;
};

/**
 * Merge fluff/lore data with feat data
 * @param {Array} feats - Array of feat objects
 * @param {Object} fluffData - Fluff data object
 */
const mergeFluffData = (feats, fluffData) => {
  if (!fluffData || !fluffData.featFluff) {
    return;
  }
  
  const fluffMap = new Map();
  fluffData.featFluff.forEach(fluff => {
    const key = `${fluff.name}|${fluff.source}`;
    fluffMap.set(key, fluff);
    cache.featFluff.set(key, fluff);
  });
  
  feats.forEach(feat => {
    const key = `${feat.name}|${feat.source}`;
    if (fluffMap.has(key)) {
      feat.fluff = fluffMap.get(key);
    }
  });
};

/**
 * Clear all cached data
 */
export const clearCache = () => {
  cache.compendiumIndex = null;
  cache.feats.clear();
  cache.sources.clear();
  cache.featFluff.clear();
};

/**
 * Get cache statistics
 * @returns {Object} - Cache statistics
 */
export const getCacheStats = () => {
  return {
    sourcesLoaded: cache.sources.size,
    featsInCache: cache.feats.size,
    indexLoaded: !!cache.compendiumIndex,
  };
};

/**
 * Preload specific sources for better performance
 * @param {Array<string>} sourceCodes - Array of source codes to preload
 * @returns {Promise<void>}
 */
export const preloadSources = async (sourceCodes) => {
  const promises = sourceCodes.map(code => loadFeatsBySource(code));
  await Promise.all(promises);
};

export default {
  loadCompendiumIndex,
  getFeatSources,
  loadFeatsBySource,
  loadAllFeats,
  getFeat,
  searchFeats,
  filterByPrerequisite,
  filterNoPrerequisites,
  filterBySource,
  applyFilters,
  clearCache,
  getCacheStats,
  preloadSources,
};