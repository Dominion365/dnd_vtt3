/**
 * Utility functions for resolving monster image paths
 * Handles token images (for headers) and hero/art images (for lore page)
 */

/**
 * Normalize a monster name for token filenames
 * Different sources use different naming conventions:
 * - AI: Title Case with spaces ("Auspicia Dran")
 * - AATM: PascalCase without spaces ("AnimatedCoffin")
 * 
 * This function tries to match the actual file naming by checking the source
 * @param {string} name - The monster name
 * @param {string} source - Source book abbreviation
 * @returns {string} - Normalized name for token files
 */
function normalizeTokenName(name, source) {
  if (!name) return '';
  
  // The import script now preserves exact monster names with spaces for ALL sources
  // So we should just return the name as-is
  // This allows token images to work regardless of source naming convention
  return name;
}

/**
 * Normalize a monster name for art filenames
 * Art images use Title Case with spaces for all sources
 * @param {string} name - The monster name
 * @returns {string} - Original name for art files
 */
function normalizeArtName(name) {
  if (!name) return '';
  
  // Art files use the original name with spaces preserved
  return name;
}

/**
 * Get the token image path for a monster
 * @param {string} name - Monster name
 * @param {string} source - Source book abbreviation (e.g., 'MM', 'VGM')
 * @returns {string} - Path to token image
 */
export function getTokenImagePath(name, source) {
  if (!name || !source) {
    return null;
  }
  
  const normalizedName = normalizeTokenName(name, source);
  const path = `/assets/monsters/images/${source}/tokens/${normalizedName}.webp`;
  
  return path;
}

/**
 * Generate filename variations for art images to handle naming mismatches
 * @param {string} name - Monster name
 * @returns {Array<string>} - Array of possible filename variations
 */
function generateArtFilenameVariations(name) {
  if (!name) return [''];
  
  const variations = [];
  
  // 1. Exact match (preserve original spacing and characters)
  variations.push(name);
  
  // 2. Remove apostrophes but keep spaces (e.g., "Donaar Blit'zen" → "Donaar Blitzen")
  variations.push(name.replace(/[']/g, ''));
  
  // 3. Remove quotes but keep spaces
  variations.push(name.replace(/["]/g, ''));
  
  // 4. Remove both apostrophes and quotes
  variations.push(name.replace(/['"]/g, ''));
  
  // Remove duplicates while preserving order
  return [...new Set(variations)];
}

/**
 * Get the hero/art image path for a monster
 * @param {string} name - Monster name
 * @param {string} source - Source book abbreviation (e.g., 'MM', 'VGM')
 * @returns {string} - Path to hero/art image
 */
export function getHeroImagePath(name, source) {
  if (!name || !source) {
    return null;
  }
  
  const normalizedName = normalizeArtName(name);
  const path = `/assets/monsters/images/${source}/art/${normalizedName}.webp`;
  
  return path;
}

/**
 * Get all possible art image paths for a monster
 * Tries multiple filename variations to find a match
 * @param {string} name - Monster name
 * @param {string} source - Source book abbreviation
 * @returns {Array<string>} - Array of possible image paths in priority order
 */
export function getHeroImageVariations(name, source) {
  if (!name || !source) {
    return [];
  }
  
  const variations = generateArtFilenameVariations(name);
  return variations.map(variation =>
    `/assets/monsters/images/${source}/art/${variation}.webp`
  );
}

/**
 * Check if an image exists at the given path
 * @param {string} imagePath - Path to check
 * @returns {Promise<boolean>} - True if image exists and loads successfully
 */
export async function imageExists(imagePath) {
  if (!imagePath) return false;
  
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = imagePath;
  });
}

/**
 * Resolve _copy references in fluff data
 * @param {Object} fluff - Fluff entry that may contain _copy
 * @param {Array} allFluff - All fluff entries to search for copy source
 * @returns {Object} - Resolved fluff data
 */
function resolveFluffCopy(fluff, allFluff) {
  if (!fluff._copy) {
    return fluff;
  }
  
  // Find the source to copy from
  const copySource = allFluff.find(
    (f) => f.name === fluff._copy.name && f.source === fluff._copy.source
  );
  
  if (!copySource) {
    console.warn(`Could not find copy source: ${fluff._copy.name} from ${fluff._copy.source}`);
    return fluff;
  }
  
  // Recursively resolve if the copy source also has a _copy
  const resolvedSource = resolveFluffCopy(copySource, allFluff);
  
  // Start with a copy of the source data
  const resolved = JSON.parse(JSON.stringify(resolvedSource));
  
  // Apply modifications from _mod
  if (fluff._copy._mod) {
    const mod = fluff._copy._mod;
    
    // Handle entries modifications
    if (mod.entries) {
      resolved.entries = resolved.entries || [];
      
      if (mod.entries.mode === 'prependArr') {
        // For prependArr, add items to the beginning
        if (Array.isArray(mod.entries.items)) {
          resolved.entries = [...mod.entries.items, ...resolved.entries];
        } else {
          resolved.entries.unshift(mod.entries.items);
        }
      } else if (mod.entries.mode === 'appendArr') {
        // For appendArr, add items to the end
        if (Array.isArray(mod.entries.items)) {
          resolved.entries = [...resolved.entries, ...mod.entries.items];
        } else {
          resolved.entries.push(mod.entries.items);
        }
      }
    }
    
    // Handle images modifications
    if (mod.images) {
      resolved.images = resolved.images || [];
      
      if (mod.images.mode === 'prependArr') {
        // For prependArr, add items to the beginning
        if (Array.isArray(mod.images.items)) {
          resolved.images = [...mod.images.items, ...resolved.images];
        } else {
          resolved.images.unshift(mod.images.items);
        }
      } else if (mod.images.mode === 'appendArr') {
        // For appendArr, add items to the end
        if (Array.isArray(mod.images.items)) {
          resolved.images = [...resolved.images, ...mod.images.items];
        } else {
          resolved.images.push(mod.images.items);
        }
      }
    }
  }
  
  // Override with original fluff's name and source
  resolved.name = fluff.name;
  resolved.source = fluff.source;
  
  // Remove the _copy reference
  delete resolved._copy;
  
  return resolved;
}

/**
 * Load fluff data for a monster
 * @param {string} name - Monster name
 * @param {string} source - Source book abbreviation
 * @returns {Promise<Object|null>} - Fluff data object or null if not found
 */
export async function loadMonsterFluff(name, source) {
  if (!name || !source) return null;
  
  try {
    const fluffPath = `/assets/monsters/data/${source}/fluff.json`;
    const response = await fetch(fluffPath, {
      cache: 'no-cache' // Bypass cache to avoid cache read failures
    });
    
    if (!response.ok) {
      return null;
    }
    
    const fluffData = await response.json();
    
    // Find matching monster by name (case-insensitive)
    const monsterFluff = fluffData.monsterFluff?.find(
      (monster) => monster.name?.toLowerCase() === name.toLowerCase() &&
                   (!monster.source || monster.source === source)
    );
    
    if (!monsterFluff) {
      return null;
    }
    
    // Resolve _copy references if present
    const resolvedFluff = resolveFluffCopy(monsterFluff, fluffData.monsterFluff);
    
    return resolvedFluff;
  } catch (error) {
    console.error(`Error loading fluff data for ${name} (${source}):`, error);
    return null;
  }
}

/**
 * Format fluff entries into readable HTML
 * Recursively processes nested entry structures
 * @param {Array} entries - Array of entry objects from fluff data
 * @returns {string} - Formatted HTML string
 */
export function formatFluffEntries(entries) {
  if (!entries || !Array.isArray(entries)) return '';
  
  return entries.map(entry => {
    // Plain string entries
    if (typeof entry === 'string') {
      return `<p>${entry}</p>`;
    }
    
    // Nested entries with type
    if (entry.type === 'entries') {
      let html = '';
      if (entry.name) {
        html += `<h3 class="fluff-section-title">${entry.name}</h3>`;
      }
      if (entry.entries) {
        html += formatFluffEntries(entry.entries);
      }
      return html;
    }
    
    // Quote blocks
    if (entry.type === 'quote') {
      const text = Array.isArray(entry.entries) ? entry.entries.join(' ') : entry.entries || '';
      const by = entry.by ? ` <cite>— ${entry.by}</cite>` : '';;
      return `<blockquote class="fluff-quote">${text}${by}</blockquote>`;
    }
    
    // Lists
    if (entry.type === 'list') {
      const items = entry.items?.map(item => `<li>${item}</li>`).join('') || '';
      return `<ul class="fluff-list">${items}</ul>`;
    }
    
    return '';
  }).join('');
}