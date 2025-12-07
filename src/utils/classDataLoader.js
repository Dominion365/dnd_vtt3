/**
 * Class Data Loader
 * Loads class data from multiple sources with caching and filtering capabilities
 */

const CLASS_DATA_PATH = '/assets/compendium/data/classes';
const COMPENDIUM_INDEX_PATH = '/assets/compendium/index.json';

/**
 * In-memory cache for loaded class data
 */
const cache = {
  compendiumIndex: null,
  classes: new Map(),
  sources: new Map(),
  classFluff: new Map(),
  subclasses: new Map(),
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
 * Get list of available class sources
 * @returns {Promise<Array<string>>} - Array of source codes
 */
export const getClassSources = async () => {
  try {
    const index = await loadCompendiumIndex();
    const classPath = index.categories.classes?.path || 'data/classes';
    
    // Check which sources have class data
    const sources = [];
    for (const source of index.sources) {
      const testPath = `/assets/compendium/${classPath}/${source}/classes.json`;
      try {
        const response = await fetch(testPath, { method: 'HEAD' });
        if (response.ok) {
          sources.push(source);
        }
      } catch (error) {
        // Source doesn't have classes, skip it
        continue;
      }
    }
    
    return sources;
  } catch (error) {
    console.error('Error getting class sources:', error);
    return [];
  }
};

/**
 * Load class data from a specific source
 * @param {string} sourceCode - Source code (e.g., 'PHB', 'XPHB')
 * @returns {Promise<Array>} - Array of class objects
 */
export const loadClassesBySource = async (sourceCode) => {
  if (cache.sources.has(sourceCode)) {
    return cache.sources.get(sourceCode);
  }

  try {
    const classPath = `${CLASS_DATA_PATH}/${sourceCode}/classes.json`;
    const response = await fetch(classPath);
    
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
    const classes = data.class || [];

    // Merge subclasses from the source file into their respective class objects
    if (data.subclass && Array.isArray(data.subclass)) {
      data.subclass.forEach(subclass => {
        const className = subclass.className;
        const classSource = subclass.classSource || sourceCode;

        // Find matching class in this file or cache
        const parentClass = classes.find(c => c.name === className && (c.source === classSource || c.source === sourceCode));

        if (parentClass) {
          if (!parentClass.subclasses) {
            parentClass.subclasses = [];
          }
          parentClass.subclasses.push(subclass);
        }
      });
    }

    // Load fluff data if available
    const fluffPath = `${CLASS_DATA_PATH}/${sourceCode}/fluff.json`;
    try {
      const fluffResponse = await fetch(fluffPath, {
        cache: 'no-cache' // Bypass cache to avoid cache read failures
      });
      if (fluffResponse.ok) {
        const fluffData = await fluffResponse.json();
        mergeFluffData(classes, fluffData);
      }
    } catch (error) {
      console.debug(`No fluff data for ${sourceCode}`);
    }

    cache.sources.set(sourceCode, classes);
    
    // Add to class cache by name
    classes.forEach(classData => {
      const key = `${classData.name}|${sourceCode}`;
      cache.classes.set(key, classData);
      
      // Cache subclasses for quick lookup
      if (classData.subclasses) {
        classData.subclasses.forEach(subclass => {
          const subclassKey = `${classData.name}|${subclass.name}|${subclass.source || sourceCode}`;
          cache.subclasses.set(subclassKey, {
            ...subclass,
            className: classData.name,
            classSource: sourceCode
          });
        });
      }
    });

    return classes;
  } catch (error) {
    // Silent handling - errors are expected for missing sources
    return [];
  }
};

/**
 * Load all classes from all available sources
 * @returns {Promise<Array>} - Array of all class objects
 */
export const loadAllClasses = async () => {
  try {
    const sources = await getClassSources();
    const allClasses = [];
    
    for (const sourceCode of sources) {
      const classes = await loadClassesBySource(sourceCode);
      allClasses.push(...classes);
    }
    
    return allClasses;
  } catch (error) {
    console.error('Error loading all classes:', error);
    return [];
  }
};

/**
 * Get a specific class by name with source priority
 * @param {string} className - Name of the class
 * @param {string} [sourceCode] - Optional source code for direct lookup
 * @returns {Promise<Object|null>} - Class object or null if not found
 */
export const getClass = async (className, sourceCode = null) => {
  // Check cache first with source
  if (sourceCode) {
    const key = `${className}|${sourceCode}`;
    if (cache.classes.has(key)) {
      return cache.classes.get(key);
    }
    
    // Load from source
    const classes = await loadClassesBySource(sourceCode);
    return classes.find(c => c.name === className) || null;
  }

  // If no source specified, search all sources
  const allClasses = await loadAllClasses();
  return allClasses.find(c => c.name === className) || null;
};

/**
 * Get subclasses for a specific class
 * @param {string} className - Name of the parent class
 * @param {string} [sourceCode] - Optional source code to filter subclasses
 * @returns {Promise<Array>} - Array of subclass objects
 */
export const getSubclasses = async (className, sourceCode = null) => {
  const classData = await getClass(className, sourceCode);
  
  if (!classData) {
    return [];
  }
  
  return classData.subclasses || [];
};

/**
 * Get all subclasses from all classes
 * @returns {Promise<Array>} - Array of all subclass objects with parent class info
 */
export const getAllSubclasses = async () => {
  const allClasses = await loadAllClasses();
  const subclasses = [];
  
  allClasses.forEach(classData => {
    if (classData.subclasses) {
      classData.subclasses.forEach(subclass => {
        subclasses.push({
          ...subclass,
          className: classData.name,
          classSource: classData.source
        });
      });
    }
  });
  
  return subclasses;
};

/**
 * Search classes by name (case-insensitive partial match)
 * @param {string} searchTerm - Search term
 * @param {Array} [classes] - Array of classes to search (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of classes
 */
export const searchClasses = async (searchTerm, classes = null) => {
  const classList = classes || await loadAllClasses();
  const term = searchTerm.toLowerCase();
  
  return classList.filter(classData => 
    classData.name.toLowerCase().includes(term)
  );
};

/**
 * Filter classes by source
 * @param {string|Array<string>} sources - Source code(s) to filter by
 * @param {Array} [classes] - Array of classes to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of classes
 */
export const filterBySource = async (sources, classes = null) => {
  const classList = classes || await loadAllClasses();
  const sourceArray = Array.isArray(sources) ? sources : [sources];
  
  return classList.filter(classData => sourceArray.includes(classData.source));
};

/**
 * Apply multiple filters to classes
 * @param {Object} filters - Object containing filter criteria
 * @param {Array} [classes] - Array of classes to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of classes
 */
export const applyFilters = async (filters, classes = null) => {
  let result = classes || await loadAllClasses();
  
  if (filters.search) {
    result = await searchClasses(filters.search, result);
  }
  
  if (filters.source) {
    result = await filterBySource(filters.source, result);
  }
  
  return result;
};

/**
 * Merge fluff/lore data with class data
 * @param {Array} classes - Array of class objects
 * @param {Object} fluffData - Fluff data object
 */
const mergeFluffData = (classes, fluffData) => {
  if (!fluffData || !fluffData.classFluff) {
    return;
  }
  
  const fluffMap = new Map();
  fluffData.classFluff.forEach(fluff => {
    const key = `${fluff.name}|${fluff.source}`;
    fluffMap.set(key, fluff);
    cache.classFluff.set(key, fluff);
  });
  
  classes.forEach(classData => {
    const key = `${classData.name}|${classData.source}`;
    if (fluffMap.has(key)) {
      classData.fluff = fluffMap.get(key);
    }
  });
};

/**
 * Clear all cached data
 */
export const clearCache = () => {
  cache.compendiumIndex = null;
  cache.classes.clear();
  cache.sources.clear();
  cache.classFluff.clear();
  cache.subclasses.clear();
};

/**
 * Get cache statistics
 * @returns {Object} - Cache statistics
 */
export const getCacheStats = () => {
  return {
    sourcesLoaded: cache.sources.size,
    classesInCache: cache.classes.size,
    subclassesInCache: cache.subclasses.size,
    indexLoaded: !!cache.compendiumIndex,
  };
};

/**
 * Preload specific sources for better performance
 * @param {Array<string>} sourceCodes - Array of source codes to preload
 * @returns {Promise<void>}
 */
export const preloadSources = async (sourceCodes) => {
  const promises = sourceCodes.map(code => loadClassesBySource(code));
  await Promise.all(promises);
};

export default {
  loadCompendiumIndex,
  getClassSources,
  loadClassesBySource,
  loadAllClasses,
  getClass,
  getSubclasses,
  getAllSubclasses,
  searchClasses,
  filterBySource,
  applyFilters,
  clearCache,
  getCacheStats,
  preloadSources,
};