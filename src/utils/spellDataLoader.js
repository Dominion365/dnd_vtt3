/**
 * Spell Data Loader
 * Loads spell data from multiple sources with caching and filtering capabilities
 */

const SPELL_DATA_PATH = '/assets/compendium/data/spells';
const COMPENDIUM_INDEX_PATH = '/assets/compendium/index.json';

/**
 * In-memory cache for loaded spell data
 */
const cache = {
  compendiumIndex: null,
  spells: new Map(),
  sources: new Map(),
  spellFluff: new Map(),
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

// Cache for spell sources to avoid repeated HEAD requests
let cachedSpellSources = null;

/**
 * Get list of available spell sources
 * @returns {Promise<Array<string>>} - Array of source codes
 */
export const getSpellSources = async () => {
  // Return cached sources if available
  if (cachedSpellSources) {
    return cachedSpellSources;
  }

  try {
    const index = await loadCompendiumIndex();
    const spellPath = index.categories.spells?.path || 'data/spells';
    
    // Check which sources have spell data - do it in PARALLEL for speed
    const sourceChecks = index.sources.map(async (source) => {
      const testPath = `/assets/compendium/${spellPath}/${source}/spells.json`;
      try {
        const response = await fetch(testPath, { method: 'HEAD' });
        return response.ok ? source : null;
      } catch (error) {
        return null;
      }
    });
    
    const results = await Promise.all(sourceChecks);
    const sources = results.filter(Boolean);
    
    // Cache the results
    cachedSpellSources = sources;
    
    return sources;
  } catch (error) {
    console.error('Error getting spell sources:', error);
    return [];
  }
};

/**
 * Load spell data from a specific source
 * @param {string} sourceCode - Source code (e.g., 'PHB', 'XPHB')
 * @returns {Promise<Array>} - Array of spell objects
 */
export const loadSpellsBySource = async (sourceCode) => {
  if (cache.sources.has(sourceCode)) {
    return cache.sources.get(sourceCode);
  }

  try {
    const spellPath = `${SPELL_DATA_PATH}/${sourceCode}/spells.json`;
    const response = await fetch(spellPath);
    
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
    const spells = data.spell || [];

    // Load fluff data if available
    const fluffPath = `${SPELL_DATA_PATH}/${sourceCode}/fluff.json`;
    try {
      const fluffResponse = await fetch(fluffPath, {
        cache: 'no-cache' // Bypass cache to avoid cache read failures
      });
      if (fluffResponse.ok) {
        const fluffData = await fluffResponse.json();
        mergeFluffData(spells, fluffData);
      }
    } catch (error) {
      console.debug(`No fluff data for ${sourceCode}`);
    }

    cache.sources.set(sourceCode, spells);
    
    // Add to spell cache by name
    spells.forEach(spell => {
      const key = `${spell.name}|${sourceCode}`;
      cache.spells.set(key, spell);
    });

    return spells;
  } catch (error) {
    // Silent handling - missing data is expected during development
    return [];
  }
};

/**
 * Load all spells from all available sources
 * @returns {Promise<Array>} - Array of all spell objects
 */
export const loadAllSpells = async () => {
  try {
    const sources = await getSpellSources();
    const allSpells = [];
    
    for (const sourceCode of sources) {
      const spells = await loadSpellsBySource(sourceCode);
      allSpells.push(...spells);
    }
    
    return allSpells;
  } catch (error) {
    console.error('Error loading all spells:', error);
    return [];
  }
};

// Priority sources to check first for faster spell lookup
const PRIORITY_SOURCES = ['XPHB', 'PHB', 'TCE', 'XGE'];

/**
 * Get a specific spell by name with source priority
 * @param {string} spellName - Name of the spell
 * @param {string} [sourceCode] - Optional source code for direct lookup
 * @returns {Promise<Object|null>} - Spell object or null if not found
 */
export const getSpell = async (spellName, sourceCode = null) => {
  // Check cache first with source
  if (sourceCode) {
    const key = `${spellName}|${sourceCode}`;
    if (cache.spells.has(key)) {
      return cache.spells.get(key);
    }
    
    // Load from source
    const spells = await loadSpellsBySource(sourceCode);
    return spells.find(s => s.name === spellName) || null;
  }

  // Check global spell cache first (any source)
  for (const [key, spell] of cache.spells) {
    if (spell.name === spellName) {
      return spell;
    }
  }

  // Try priority sources first for faster lookup
  for (const prioritySource of PRIORITY_SOURCES) {
    const spells = await loadSpellsBySource(prioritySource);
    const found = spells.find(s => s.name === spellName);
    if (found) {
      return found;
    }
  }

  // If still not found, search all sources (this will be cached for next time)
  const allSpells = await loadAllSpells();
  return allSpells.find(s => s.name === spellName) || null;
};

/**
 * Search spells by name (case-insensitive partial match)
 * @param {string} searchTerm - Search term
 * @param {Array} [spells] - Array of spells to search (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of spells
 */
export const searchSpells = async (searchTerm, spells = null) => {
  const spellList = spells || await loadAllSpells();
  const term = searchTerm.toLowerCase();
  
  return spellList.filter(spell => 
    spell.name.toLowerCase().includes(term)
  );
};

/**
 * Filter spells by school
 * @param {string|Array<string>} schools - School(s) to filter by (A, C, D, E, I, N, T, V)
 * @param {Array} [spells] - Array of spells to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of spells
 */
export const filterBySchool = async (schools, spells = null) => {
  const spellList = spells || await loadAllSpells();
  const schoolArray = Array.isArray(schools) ? schools : [schools];
  const schoolsUpper = schoolArray.map(s => s.toUpperCase());
  
  return spellList.filter(spell => 
    schoolsUpper.includes(spell.school?.toUpperCase())
  );
};

/**
 * Filter spells by level
 * @param {number|Array<number>} levels - Level(s) to filter by (0-9)
 * @param {Array} [spells] - Array of spells to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of spells
 */
export const filterByLevel = async (levels, spells = null) => {
  const spellList = spells || await loadAllSpells();
  const levelArray = Array.isArray(levels) ? levels : [levels];
  
  return spellList.filter(spell => 
    levelArray.includes(spell.level)
  );
};

/**
 * Filter spells by class
 * @param {string|Array<string>} classes - Class name(s) to filter by
 * @param {Array} [spells] - Array of spells to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of spells
 */
export const filterByClass = async (classes, spells = null) => {
  const spellList = spells || await loadAllSpells();
  const classArray = Array.isArray(classes) ? classes : [classes];
  const classesLower = classArray.map(c => c.toLowerCase());
  
  return spellList.filter(spell => {
    if (!spell.classes) return false;
    
    const spellClasses = spell.classes.fromClassList || [];
    return spellClasses.some(cls => 
      classesLower.includes(cls.name?.toLowerCase())
    );
  });
};

/**
 * Filter spells by source
 * @param {string|Array<string>} sources - Source code(s) to filter by
 * @param {Array} [spells] - Array of spells to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of spells
 */
export const filterBySource = async (sources, spells = null) => {
  const spellList = spells || await loadAllSpells();
  const sourceArray = Array.isArray(sources) ? sources : [sources];
  
  return spellList.filter(spell => sourceArray.includes(spell.source));
};

/**
 * Apply multiple filters to spells
 * @param {Object} filters - Object containing filter criteria
 * @param {Array} [spells] - Array of spells to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of spells
 */
export const applyFilters = async (filters, spells = null) => {
  let result = spells || await loadAllSpells();
  
  if (filters.search) {
    result = await searchSpells(filters.search, result);
  }
  
  if (filters.school) {
    result = await filterBySchool(filters.school, result);
  }
  
  if (filters.level !== undefined) {
    result = await filterByLevel(filters.level, result);
  }
  
  if (filters.class) {
    result = await filterByClass(filters.class, result);
  }
  
  if (filters.source) {
    result = await filterBySource(filters.source, result);
  }
  
  return result;
};

/**
 * Merge fluff/lore data with spell data
 * @param {Array} spells - Array of spell objects
 * @param {Object} fluffData - Fluff data object
 */
const mergeFluffData = (spells, fluffData) => {
  if (!fluffData || !fluffData.spellFluff) {
    return;
  }
  
  const fluffMap = new Map();
  fluffData.spellFluff.forEach(fluff => {
    const key = `${fluff.name}|${fluff.source}`;
    fluffMap.set(key, fluff);
    cache.spellFluff.set(key, fluff);
  });
  
  spells.forEach(spell => {
    const key = `${spell.name}|${spell.source}`;
    if (fluffMap.has(key)) {
      spell.fluff = fluffMap.get(key);
    }
  });
};

/**
 * Clear all cached data
 */
export const clearCache = () => {
  cache.compendiumIndex = null;
  cache.spells.clear();
  cache.sources.clear();
  cache.spellFluff.clear();
};

/**
 * Get cache statistics
 * @returns {Object} - Cache statistics
 */
export const getCacheStats = () => {
  return {
    sourcesLoaded: cache.sources.size,
    spellsInCache: cache.spells.size,
    indexLoaded: !!cache.compendiumIndex,
  };
};

/**
 * Preload specific sources for better performance
 * @param {Array<string>} sourceCodes - Array of source codes to preload
 * @returns {Promise<void>}
 */
export const preloadSources = async (sourceCodes) => {
  const promises = sourceCodes.map(code => loadSpellsBySource(code));
  await Promise.all(promises);
};

export default {
  loadCompendiumIndex,
  getSpellSources,
  loadSpellsBySource,
  loadAllSpells,
  getSpell,
  searchSpells,
  filterBySchool,
  filterByLevel,
  filterByClass,
  filterBySource,
  applyFilters,
  clearCache,
  getCacheStats,
  preloadSources,
};
