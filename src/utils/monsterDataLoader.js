/**
 * Monster Data Loader
 * Loads monster data from multiple sources with caching and filtering capabilities
 */

const MONSTER_DATA_PATH = '/assets/monsters/data';
const MONSTER_INDEX_PATH = `${MONSTER_DATA_PATH}/index.json`;

/**
 * In-memory cache for loaded monster data
 */
const cache = {
  sourceIndex: null,
  monsters: new Map(),
  sources: new Map(),
  legendaryGroups: new Map(),
  allMonsters: new Map(), // Global cache for _copy resolution
};

/**
 * Load the master source index
 * @returns {Promise<Object>} - Source index object
 */
export const loadSourceIndex = async () => {
  if (cache.sourceIndex) {
    return cache.sourceIndex;
  }

  try {
    const response = await fetch(MONSTER_INDEX_PATH);
    if (!response.ok) {
      throw new Error(`Failed to load source index: ${response.statusText}`);
    }
    cache.sourceIndex = await response.json();
    return cache.sourceIndex;
  } catch (error) {
    console.error('Error loading monster source index:', error);
    return { sources: {}, totalMonsters: 0, lastUpdated: null };
  }
};

/**
 * Load monster data from a specific source
 * @param {string} sourceCode - Source code (e.g., 'MM', 'MPMM')
 * @returns {Promise<Array>} - Array of monster objects
 */
export const loadMonstersBySource = async (sourceCode) => {
  if (cache.sources.has(sourceCode)) {
    return cache.sources.get(sourceCode);
  }

  try {
    const index = await loadSourceIndex();
    const sourceInfo = index.sources[sourceCode];
    
    if (!sourceInfo) {
      console.warn(`Source ${sourceCode} not found in index`);
      return [];
    }

    const bestiaryPath = `${MONSTER_DATA_PATH}/${sourceInfo.file}`;
    const response = await fetch(bestiaryPath);
    
    if (!response.ok) {
      throw new Error(`Failed to load ${sourceCode}: ${response.statusText}`);
    }

    const data = await response.json();
    const monsters = data.monster || [];

    // Load fluff data if available
    if (sourceInfo.fluff) {
      const fluffPath = `${MONSTER_DATA_PATH}/${sourceInfo.fluff}`;
      try {
        const fluffResponse = await fetch(fluffPath);
        if (fluffResponse.ok) {
          const fluffData = await fluffResponse.json();
          mergeFluffData(monsters, fluffData);
        }
      } catch (error) {
        console.warn(`Could not load fluff for ${sourceCode}:`, error);
      }
    }

    // Load legendary groups data if available
    const legendaryGroupsPath = `${MONSTER_DATA_PATH}/${sourceCode}/legendarygroups.json`;
    try {
      const legendaryGroupsResponse = await fetch(legendaryGroupsPath);
      if (legendaryGroupsResponse.ok) {
        const legendaryGroupsData = await legendaryGroupsResponse.json();
        mergeLegendaryGroupsData(monsters, legendaryGroupsData, sourceCode);
      }
    } catch (error) {
      // Legendary groups are optional, so just log debug info
      console.debug(`No legendary groups for ${sourceCode}`);
    }

    // Resolve _copy references before caching
    const resolvedMonsters = resolveMonsterCopyReferences(monsters, sourceCode);
    
    cache.sources.set(sourceCode, resolvedMonsters);
    
    // Add to monster cache by name
    resolvedMonsters.forEach(monster => {
      const key = `${monster.name}|${sourceCode}`;
      cache.monsters.set(key, monster);
      
      // Also add to global cache for cross-source _copy resolution
      cache.allMonsters.set(key, monster);
    });

    return resolvedMonsters;
  } catch (error) {
    console.error(`Error loading monsters from ${sourceCode}:`, error);
    return [];
  }
};

/**
 * Load all monsters from all available sources
 * @returns {Promise<Array>} - Array of all monster objects
 */
export const loadAllMonsters = async () => {
  try {
    const index = await loadSourceIndex();
    const sourceCodes = Object.keys(index.sources);
    
    const allMonsters = [];
    
    for (const sourceCode of sourceCodes) {
      // Skip sources with no monsters
      const sourceInfo = index.sources[sourceCode];
      if (sourceInfo.monsterCount === 0) {
        continue;
      }
      
      const monsters = await loadMonstersBySource(sourceCode);
      allMonsters.push(...monsters);
    }
    
    return allMonsters;
  } catch (error) {
    console.error('Error loading all monsters:', error);
    return [];
  }
};

/**
 * Get a specific monster by name with source priority
 * @param {string} monsterName - Name of the monster
 * @param {Array<string>} sourcePriority - Array of source codes in priority order
 * @returns {Promise<Object|null>} - Monster object or null if not found
 */
export const getMonster = async (monsterName, sourcePriority = []) => {
  // Check cache first
  for (const sourceCode of sourcePriority) {
    const key = `${monsterName}|${sourceCode}`;
    if (cache.monsters.has(key)) {
      return cache.monsters.get(key);
    }
  }

  // Load from sources
  for (const sourceCode of sourcePriority) {
    const monsters = await loadMonstersBySource(sourceCode);
    const monster = monsters.find(m => m.name === monsterName);
    if (monster) {
      return monster;
    }
  }

  // If not found with priority, search all sources
  const allMonsters = await loadAllMonsters();
  return allMonsters.find(m => m.name === monsterName) || null;
};

/**
 * Search monsters by name (case-insensitive partial match)
 * @param {string} searchTerm - Search term
 * @param {Array} monsters - Array of monsters to search (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of monsters
 */
export const searchMonsters = async (searchTerm, monsters = null) => {
  const monsterList = monsters || await loadAllMonsters();
  const term = searchTerm.toLowerCase();
  
  return monsterList.filter(monster => 
    monster.name.toLowerCase().includes(term)
  );
};

/**
 * Filter monsters by type
 * @param {string|Array<string>} types - Monster type(s) to filter by
 * @param {Array} monsters - Array of monsters to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of monsters
 */
export const filterByType = async (types, monsters = null) => {
  const monsterList = monsters || await loadAllMonsters();
  const typeArray = Array.isArray(types) ? types : [types];
  const typesLower = typeArray.map(t => t.toLowerCase());
  
  return monsterList.filter(monster => {
    const monsterType = typeof monster.type === 'string' 
      ? monster.type 
      : monster.type?.type || '';
    return typesLower.includes(monsterType.toLowerCase());
  });
};

/**
 * Filter monsters by Challenge Rating
 * @param {string|number} cr - Challenge rating to filter by
 * @param {Array} monsters - Array of monsters to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of monsters
 */
export const filterByCR = async (cr, monsters = null) => {
  const monsterList = monsters || await loadAllMonsters();
  const crString = String(cr);
  
  return monsterList.filter(monster => String(monster.cr) === crString);
};

/**
 * Filter monsters by source
 * @param {string|Array<string>} sources - Source code(s) to filter by
 * @param {Array} monsters - Array of monsters to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of monsters
 */
export const filterBySource = async (sources, monsters = null) => {
  const monsterList = monsters || await loadAllMonsters();
  const sourceArray = Array.isArray(sources) ? sources : [sources];
  
  return monsterList.filter(monster => sourceArray.includes(monster.source));
};

/**
 * Filter monsters by size
 * @param {string|Array<string>} sizes - Size(s) to filter by (T, S, M, L, H, G)
 * @param {Array} monsters - Array of monsters to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of monsters
 */
export const filterBySize = async (sizes, monsters = null) => {
  const monsterList = monsters || await loadAllMonsters();
  const sizeArray = Array.isArray(sizes) ? sizes : [sizes];
  
  return monsterList.filter(monster => {
    const monsterSizes = Array.isArray(monster.size) ? monster.size : [monster.size];
    return monsterSizes.some(size => sizeArray.includes(size));
  });
};

/**
 * Apply multiple filters to monsters
 * @param {Object} filters - Object containing filter criteria
 * @param {Array} monsters - Array of monsters to filter (optional, defaults to all)
 * @returns {Promise<Array>} - Filtered array of monsters
 */
export const applyFilters = async (filters, monsters = null) => {
  let result = monsters || await loadAllMonsters();
  
  if (filters.search) {
    result = await searchMonsters(filters.search, result);
  }
  
  if (filters.type) {
    result = await filterByType(filters.type, result);
  }
  
  if (filters.cr !== undefined) {
    result = await filterByCR(filters.cr, result);
  }
  
  if (filters.source) {
    result = await filterBySource(filters.source, result);
  }
  
  if (filters.size) {
    result = await filterBySize(filters.size, result);
  }
  
  return result;
};

/**
 * Resolve _copy references in monster stat blocks
 * Implements 5etools copy mechanism for monsters
 *
 * @param {Array} monsters - Array of monster objects
 * @param {string} sourceCode - Source code for debugging
 * @returns {Array} Array of resolved monster objects
 */
const resolveMonsterCopyReferences = (monsters, sourceCode) => {
  if (!Array.isArray(monsters)) {
    return [];
  }

  /**
   * Deep merge two objects, with source overriding base
   * Arrays are replaced, not merged (5etools behavior)
   *
   * @param {Object} base - Base object
   * @param {Object} source - Source object (overrides)
   * @returns {Object} Merged object
   */
  const deepMerge = (base, source) => {
    if (!base || typeof base !== 'object') return source;
    if (!source || typeof source !== 'object') return base;
    
    // Arrays are replaced entirely, not merged
    if (Array.isArray(source)) {
      return source;
    }
    
    const result = { ...base };
    
    for (const key in source) {
      if (key === '_copy') continue; // Don't copy the _copy field itself
      
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = deepMerge(base[key], source[key]);
      } else {
        result[key] = source[key];
      }
    }
    
    return result;
  };

  /**
   * Apply _mod transformations to resolved monster
   *
   * @param {Object} resolved - Resolved monster object
   * @param {Object} _mod - Modifications object
   * @returns {Object} Modified monster object
   */
  const applyModifications = (resolved, _mod) => {
    if (!_mod) return resolved;

    const result = { ...resolved };

    for (const key in _mod) {
      const modEntry = _mod[key];
      
      if (!modEntry || typeof modEntry !== 'object') {
        continue;
      }

      const { mode, items, index, replace, with: withText } = modEntry;

      if (!mode) continue;

      switch (mode) {
        // Handle array modifications
        case 'appendArr':
          // Initialize array if it doesn't exist
          if (!result[key]) {
            result[key] = [];
          }
          if (!Array.isArray(result[key])) {
            console.warn(`Cannot apply array modification to non-array field: ${key}`);
            break;
          }
          const appendItems = Array.isArray(items) ? items : [items];
          result[key] = [...result[key], ...appendItems];
          break;
        
        case 'prependArr':
          // Initialize array if it doesn't exist
          if (!result[key]) {
            result[key] = [];
          }
          if (!Array.isArray(result[key])) {
            console.warn(`Cannot apply array modification to non-array field: ${key}`);
            break;
          }
          const prependItems = Array.isArray(items) ? items : [items];
          result[key] = [...prependItems, ...result[key]];
          break;
        
        case 'replaceArr':
          const replaceItems = Array.isArray(items) ? items : [items];
          result[key] = replaceItems;
          break;
        
        case 'removeArr':
          // Initialize array if it doesn't exist
          if (!result[key]) {
            result[key] = [];
          }
          if (!Array.isArray(result[key])) {
            console.warn(`Cannot apply array modification to non-array field: ${key}`);
            break;
          }
          const removeItems = Array.isArray(items) ? items : [items];
          result[key] = result[key].filter(item => {
            // Skip undefined items in the array
            if (!item) return true;
            
            return !removeItems.some(removeItem => {
              // Skip undefined remove items
              if (!removeItem) return false;
              
              // If removeItem has 'name' field, match by name
              if (removeItem.name && item.name) {
                return item.name === removeItem.name;
              }
              // Otherwise do deep equality check
              return JSON.stringify(item) === JSON.stringify(removeItem);
            });
          });
          break;
        
        case 'appendIfNotExistsArr':
          // Initialize array if it doesn't exist
          if (!result[key]) {
            result[key] = [];
          }
          if (!Array.isArray(result[key])) {
            console.warn(`Cannot apply array modification to non-array field: ${key}`);
            break;
          }
          const appendIfNotExistsItems = Array.isArray(items) ? items : [items];
          for (const appendItem of appendIfNotExistsItems) {
            let exists = false;
            
            // Check if item already exists in the array
            for (const existingItem of result[key]) {
              if (!existingItem || !appendItem) continue;
              
              // If items have 'name' field, match by name
              if (appendItem.name && existingItem.name) {
                if (existingItem.name === appendItem.name) {
                  exists = true;
                  break;
                }
              }
              // Otherwise do deep equality check
              else if (JSON.stringify(existingItem) === JSON.stringify(appendItem)) {
                exists = true;
                break;
              }
            }
            
            // Only add if it doesn't exist
            if (!exists) {
              result[key].push(appendItem);
            }
          }
          break;
        
        case 'insertArr':
          // Initialize array if it doesn't exist
          if (!result[key]) {
            result[key] = [];
          }
          if (!Array.isArray(result[key])) {
            console.warn(`Cannot apply array modification to non-array field: ${key}`);
            break;
          }
          const insertItems = Array.isArray(items) ? items : [items];
          // Insert items at specific index
          if (typeof index === 'number') {
            result[key] = [
              ...result[key].slice(0, index),
              ...insertItems,
              ...result[key].slice(index)
            ];
          }
          break;
        
        // Handle text/string modifications
        case 'replaceTxt':
          // Only apply to string fields
          if (typeof result[key] === 'string') {
            if (replace && withText) {
              // Handle regex pattern replacement
              if (replace.startsWith('/') && replace.includes('/')) {
                const lastSlashIndex = replace.lastIndexOf('/');
                const pattern = replace.substring(1, lastSlashIndex);
                const flags = replace.substring(lastSlashIndex + 1);
                const regex = new RegExp(pattern, flags);
                result[key] = result[key].replace(regex, withText);
              } else {
                // Simple string replacement
                result[key] = result[key].replace(replace, withText);
              }
            }
          }
          break;
          
        case 'appendTxt':
          // Only apply to string fields
          if (typeof result[key] === 'string') {
            if (withText) {
              result[key] = result[key] + withText;
            }
          }
          break;
          
        case 'prependTxt':
          // Only apply to string fields
          if (typeof result[key] === 'string') {
            if (withText) {
              result[key] = withText + result[key];
            }
          }
          break;
        
        // Handle spell modifications (specific to spellcasting field)
        case 'replaceSpells':
          // Replace the entire spells object
          if (modEntry.spells) {
            result[key] = modEntry.spells;
          }
          break;
          
        case 'addSpells':
          // Add spells to existing spellcasting
          if (modEntry.spells && result[key]) {
            // Merge spell levels
            for (const level in modEntry.spells) {
              if (!result[key][level]) {
                result[key][level] = modEntry.spells[level];
              } else {
                // Merge spells at this level
                result[key][level] = {
                  ...result[key][level],
                  ...modEntry.spells[level]
                };
              }
            }
          }
          break;
        
        default:
          console.warn(`Unknown modification mode: ${mode}`);
          break;
      }
    }

    return result;
 };

  /**
   * Recursively resolve a monster with _copy
   *
   * @param {Object} monster - Monster object (may contain _copy)
   * @param {number} depth - Recursion depth (prevent infinite loops)
   * @returns {Object} Resolved monster object
   */
  const resolveMonster = (monster, depth = 0) => {
    // Prevent infinite recursion
    if (depth > 10) {
      console.error(`Max recursion depth reached resolving ${monster.name}`);
      return monster;
    }

    // If no _copy field, return as-is
    if (!monster._copy) {
      return monster;
    }

    const { name: baseName, source: baseSource, _mod, _preserve, _trait, _action } = monster._copy;

    if (!baseName || !baseSource) {
      console.warn(`Invalid _copy reference in ${monster.name}: missing name or source`);
      // Return monster without _copy field
      const { _copy, ...rest } = monster;
      return rest;
    }

    // Look up base monster in global cache first
    const baseKey = `${baseName}|${baseSource}`;
    let baseMonster = cache.allMonsters.get(baseKey);

    // If not in global cache, search current monsters array
    if (!baseMonster) {
      baseMonster = monsters.find(m => m.name === baseName && m.source === baseSource);
    }

    // If still not found, try to find in any loaded source (for cross-source references)
    if (!baseMonster) {
      for (const [key, monster] of cache.allMonsters.entries()) {
        if (monster.name === baseName && monster.source === baseSource) {
          baseMonster = monster;
          break;
        }
      }
    }

    // If still not found, log warning and return partial monster
    if (!baseMonster) {
      console.debug(
        `Base monster "${baseName}" (${baseSource}) not found for "${monster.name}" (${monster.source}). ` +
        `Monster may be incomplete.`
      );
      
      // Return monster without _copy field to avoid breaking the UI
      const { _copy, ...rest } = monster;
      return rest;
    }

    // Recursively resolve base if it also has _copy
    const resolvedBase = resolveMonster(baseMonster, depth + 1);

    // Deep merge base with current monster (excluding _copy)
    const { _copy: _, ...monsterWithoutCopy } = monster;
    let resolved = deepMerge(resolvedBase, monsterWithoutCopy);

    // Apply _mod transformations
    if (_mod) {
      resolved = applyModifications(resolved, _mod);
    }

    // Handle _trait (specific to traits array modifications)
    if (_trait) {
      resolved = applyModifications(resolved, { trait: _trait });
    }

    // Handle _action (specific to action array modifications)
    if (_action) {
      resolved = applyModifications(resolved, { action: _action });
    }

    // Ensure name and source are preserved from the variant
    resolved.name = monster.name;
    resolved.source = monster.source;

    return resolved;
  };

  // Two-pass resolution to handle dependencies:
  // 1. First, add all base monsters (without _copy) to a temporary cache
  // 2. Then resolve monsters with _copy references
  
  const monstersWithoutCopy = [];
  const monstersWithCopy = [];
  
  // Separate monsters into two groups
  monsters.forEach(monster => {
    if (monster._copy) {
      monstersWithCopy.push(monster);
    } else {
      monstersWithoutCopy.push(monster);
      // Add base monsters to cache immediately for reference
      const key = `${monster.name}|${monster.source}`;
      cache.allMonsters.set(key, monster);
    }
  });
  
  // Resolve monsters with _copy
  const resolvedCopyMonsters = monstersWithCopy.map(monster => {
    const resolved = resolveMonster(monster);
    // Add resolved monster to cache for chained _copy references
    const key = `${resolved.name}|${resolved.source}`;
    cache.allMonsters.set(key, resolved);
    return resolved;
  });
  
  // Combine both groups
  return [...monstersWithoutCopy, ...resolvedCopyMonsters];
};

/**
 * Global fluff cache for cross-source lookups
 * Built incrementally as sources are loaded
 */
const globalFluffCache = {
  directFluff: new Map(),    // (name|source) -> fluff entry
  allFluffEntries: []        // All fluff entries for fallback searches
};

/**
 * Merge fluff/lore data with monster stat blocks.
 *
 * Implements 5etools fluff resolution:
 * 1. Direct match: fluff.(name|source) === monster.(name|source)
 * 2. Fluff with _copy: If fluff entry has _copy, resolve it recursively
 * 3. Monster _copy fallback: If monster has _copy field, look up base monster's fluff
 *
 * Supports cross-source references by maintaining a global fluff cache.
 *
 * @param {Array} monsters - Array of monster objects from bestiary
 * @param {Object} fluffData - Fluff data object (monsterFluff[])
 */
const mergeFluffData = (monsters, fluffData) => {
  if (!fluffData || !Array.isArray(fluffData.monsterFluff)) {
    return;
  }

  const fluffEntries = fluffData.monsterFluff;

  // Add this source's fluff to global cache
  for (const fluff of fluffEntries) {
    const key = `${fluff.name}|${fluff.source || ""}`;
    
    // Only add if not already present (first source wins for duplicates)
    if (!globalFluffCache.directFluff.has(key)) {
      globalFluffCache.directFluff.set(key, fluff);
    }
    
    // Always add to the complete list for fallback searches
    globalFluffCache.allFluffEntries.push(fluff);
  }

  /**
   * Resolve a fluff entry with _copy by merging with base fluff
   * @param {Object} fluff - Fluff entry (may contain _copy)
   * @param {number} depth - Recursion depth limit
   * @returns {Object} Resolved fluff
   */
  const resolveFluffCopy = (fluff, depth = 0) => {
    if (!fluff || !fluff._copy || depth > 10) {
      return fluff;
    }

    const { name: baseName, source: baseSource, _mod } = fluff._copy;
    const baseKey = `${baseName}|${baseSource}`;

    // Look up base fluff in global cache
    let baseFluff = globalFluffCache.directFluff.get(baseKey);
    
    // Fallback: search all entries
    if (!baseFluff) {
      baseFluff = globalFluffCache.allFluffEntries.find(
        f => f.name === baseName && (f.source || "") === baseSource
      );
    }

    // If base not found, create minimal structure from _mod content
    if (!baseFluff) {
      console.debug(
        `mergeFluffData: Base "${baseName}" (${baseSource}) not found for "${fluff.name}". ` +
        `Using _mod content only.`
      );
      
      // Create a basic fluff object from _mod if it has content
      const resolved = {
        name: fluff.name,
        source: fluff.source,
        entries: [],
        images: []
      };

      // Apply _mod content directly
      if (_mod) {
        if (_mod.entries && _mod.entries.items) {
          resolved.entries = Array.isArray(_mod.entries.items)
            ? [..._mod.entries.items]
            : [_mod.entries.items];
        }
        if (_mod.images && _mod.images.items) {
          resolved.images = Array.isArray(_mod.images.items)
            ? [..._mod.images.items]
            : [_mod.images.items];
        }
      }

      return resolved;
    }

    // Recursively resolve base if it also has _copy
    baseFluff = resolveFluffCopy(baseFluff, depth + 1);

    // Deep clone base
    const resolved = JSON.parse(JSON.stringify(baseFluff));

    // Apply _mod transformations (prepend/append for entries and images)
    if (_mod) {
      if (_mod.entries) {
        resolved.entries = resolved.entries || [];
        const { mode, items } = _mod.entries;
        
        if (mode === "prependArr") {
          resolved.entries = Array.isArray(items)
            ? [...items, ...resolved.entries]
            : [items, ...resolved.entries];
        } else if (mode === "appendArr") {
          resolved.entries = Array.isArray(items)
            ? [...resolved.entries, ...items]
            : [...resolved.entries, items];
        }
      }

      if (_mod.images) {
        resolved.images = resolved.images || [];
        const { mode, items } = _mod.images;
        
        if (mode === "prependArr") {
          resolved.images = Array.isArray(items)
            ? [...items, ...resolved.images]
            : [items, ...resolved.images];
        } else if (mode === "appendArr") {
          resolved.images = Array.isArray(items)
            ? [...resolved.images, ...items]
            : [...resolved.images, items];
        }
      }
    }

    // Preserve this entry's identity
    resolved.name = fluff.name;
    resolved.source = fluff.source;
    delete resolved._copy;

    return resolved;
  };

  /**
   * Get fluff for a monster following 5etools logic:
   * 1. Direct match by (name, source)
   * 2. If monster has _copy, look up base monster's fluff
   *
   * @param {Object} monster - Monster object
   * @returns {Object|null} Resolved fluff or null
   */
  const getFluffForMonster = (monster) => {
    if (!monster || !monster.name) {
      return null;
    }

    const monSource = monster.source || "";
    const monKey = `${monster.name}|${monSource}`;

    // Step 1: Direct match
    let fluff = globalFluffCache.directFluff.get(monKey);
    
    if (!fluff) {
      // Fallback: search all entries
      fluff = globalFluffCache.allFluffEntries.find(
        f => f.name === monster.name && (f.source || "") === monSource
      );
    }

    // If found, resolve any _copy in the fluff itself
    if (fluff) {
      return resolveFluffCopy(fluff);
    }

    // Step 2: Monster _copy fallback
    // If the monster has a _copy field, look up the base monster's fluff
    if (monster._copy && monster._copy.name && monster._copy.source) {
      const baseKey = `${monster._copy.name}|${monster._copy.source}`;
      
      let baseFluff = globalFluffCache.directFluff.get(baseKey);
      
      if (!baseFluff) {
        baseFluff = globalFluffCache.allFluffEntries.find(
          f => f.name === monster._copy.name &&
               (f.source || "") === monster._copy.source
        );
      }

      if (baseFluff) {
        return resolveFluffCopy(baseFluff);
      }
    }

    return null;
  };

  // Attach fluff to each monster
  monsters.forEach(monster => {
    const fluff = getFluffForMonster(monster);
    if (fluff) {
      monster.fluff = fluff;
    }
  });
};

/**
 * Merge legendary groups data with monster stat blocks
 * @param {Array} monsters - Array of monster objects
 * @param {Object} legendaryGroupsData - Legendary groups data object
 * @param {string} sourceCode - Source code for caching
 */
const mergeLegendaryGroupsData = (monsters, legendaryGroupsData, sourceCode) => {
  if (!legendaryGroupsData || !legendaryGroupsData.legendaryGroup) {
    return;
  }
  
  // Create a map of legendary groups by name
  const legendaryGroupMap = new Map();
  legendaryGroupsData.legendaryGroup.forEach(group => {
    const key = `${group.name}|${group.source}`;
    legendaryGroupMap.set(key, group);
    
    // Cache for later use
    cache.legendaryGroups.set(key, group);
  });
  
  // Merge legendary group data into monsters
  monsters.forEach(monster => {
    if (monster.legendaryGroup) {
      const groupName = typeof monster.legendaryGroup === 'string'
        ? monster.legendaryGroup
        : monster.legendaryGroup.name;
      const groupSource = typeof monster.legendaryGroup === 'object'
        ? monster.legendaryGroup.source
        : monster.source;
      
      const key = `${groupName}|${groupSource}`;
      const legendaryGroup = legendaryGroupMap.get(key);
      
      if (legendaryGroup) {
        // Add legendary group data directly to monster
        if (legendaryGroup.lairActions) {
          monster.lairActions = legendaryGroup.lairActions;
        }
        if (legendaryGroup.regionalEffects) {
          monster.regionalEffects = legendaryGroup.regionalEffects;
        }
        if (legendaryGroup.mythicEncounter) {
          monster.mythicEncounter = legendaryGroup.mythicEncounter;
        }
      }
    }
  });
};

/**
 * Clear all cached data
 */
export const clearCache = () => {
  cache.sourceIndex = null;
  cache.monsters.clear();
  cache.sources.clear();
  cache.legendaryGroups.clear();
};

/**
 * Get cache statistics
 * @returns {Object} - Cache statistics
 */
export const getCacheStats = () => {
  return {
    sourcesLoaded: cache.sources.size,
    monstersInCache: cache.monsters.size,
    indexLoaded: !!cache.sourceIndex,
  };
};

/**
 * Preload specific sources for better performance
 * @param {Array<string>} sourceCodes - Array of source codes to preload
 * @returns {Promise<void>}
 */
export const preloadSources = async (sourceCodes) => {
  const promises = sourceCodes.map(code => loadMonstersBySource(code));
  await Promise.all(promises);
};

export default {
  loadSourceIndex,
  loadMonstersBySource,
  loadAllMonsters,
  getMonster,
  searchMonsters,
  filterByType,
  filterByCR,
  filterBySource,
  filterBySize,
  applyFilters,
  clearCache,
  getCacheStats,
  preloadSources,
};