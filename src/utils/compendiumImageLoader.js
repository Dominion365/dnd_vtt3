import { getDnDItemIcon } from '../config/itemIcons/DnDItemIconMappings';

/**
 * Compendium Image Loader
 * Maps compendium items to their images with multi-source support
 * Supports items, spells, classes, races, backgrounds, and feats
 */

const COMPENDIUM_IMAGE_BASE_PATH = '/assets/compendium/images';
const ICON_BASE_PATH = '/assets/icons';

/**
 * Add cache-busting parameter to URL
 * @param {string} url - Original URL
 * @returns {string} - URL with cache-busting parameter
 */
const addCacheBuster = (url) => {
  const cacheBuster = new URLSearchParams({
    't': Date.now(),
    'v': '1'
  }).toString();
  return `${url}${url.includes('?') ? '&' : '?'}${cacheBuster}`;
};

// Cache for image indexes
let imageIndexCache = {};
// Cache for image existence checks to prevent excessive network requests
const imageExistenceCache = new Map();

/**
 * Load image index for a category
 * @param {string} category - Category name (items, spells, classes, races, backgrounds, feats)
 * @returns {Promise<Object>} - Image index mapping item names to paths
 */
const loadImageIndex = async (category) => {
  if (imageIndexCache[category]) {
    return imageIndexCache[category];
  }

  try {
    const response = await fetch(`${COMPENDIUM_IMAGE_BASE_PATH}/${category}/image-index.json`, {
      cache: 'no-cache',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });
    if (response.ok) {
      const index = await response.json();
      imageIndexCache[category] = index;
      return index;
    }
  } catch (error) {
    // Silently handle missing image indexes - not all categories may have them
  }

  return {};
};

/**
 * Generate filename variations for item names to handle different naming conventions
 * @param {string} name - Item name
 * @returns {Array<string>} - Array of possible filename variations
 */
const generateFilenameVariations = (name) => {
  if (!name) return [''];

  const variations = [];

  // 1. Exact match (preserve original spacing and characters)
  variations.push(name);

  // 1.1. Lowercase version for case-insensitive matching
  variations.push(name.toLowerCase());

  // 2. Remove all spaces (e.g., "Holy Avenger" → "HolyAvenger")
  const noSpaces = name.replace(/\s/g, '');
  variations.push(noSpaces);

  // 3. Remove apostrophes and quotes but keep spaces
  variations.push(name.replace(/['"`]/g, ''));

  // 4. Remove all spaces, apostrophes, and quotes
  variations.push(name.replace(/['"`\s]/g, ''));

  // 5. Handle " of " to "of" conversion (e.g., "Cloak of Invisibility" → "CloakofInvisibility")
  if (name.includes(' of ')) {
    variations.push(name.replace(/\s+of\s+/g, 'of').replace(/\s/g, ''));
  }

  // 6. Handle special characters commonly found in D&D items
  const normalized = name
    .replace(/'/g, "'")  // Normalize apostrophes
    .replace(/"/g, '"')  // Normalize quotes
    .replace(/–/g, '-')  // Normalize dashes
    .replace(/—/g, '-');

  if (normalized !== name) {
    variations.push(normalized);
    variations.push(normalized.replace(/\s/g, ''));
    variations.push(normalized.replace(/['"`\s]/g, ''));
  }

  // 7. Handle parentheses - remove content in parentheses
  if (name.includes('(')) {
    const withoutParens = name.replace(/\s*\([^)]*\)/g, '').trim();
    variations.push(withoutParens);
    variations.push(withoutParens.replace(/\s/g, ''));
  }

  // 8. Handle special suffixes (e.g., "+1", "+2", "+3")
  const withoutPlus = name.replace(/\s*\+\d+/g, '');
  if (withoutPlus !== name) {
    variations.push(withoutPlus);
    variations.push(withoutPlus.replace(/\s/g, ''));
  }

  // 9. Preserve hyphens for names that contain them (fix for Shadar-kai, Yuan-ti, etc.)
  if (name.includes('-')) {
    // For names with hyphens, also add variation without character replacements
    // This preserves the original hyphenated name
    variations.push(name.replace(/['"`]/g, '').replace(/'/g, '').replace(/"/g, ''));
  }

  // Remove duplicates while preserving order
  return [...new Set(variations)];
};

/**
 * Get the image path for a compendium item from a specific source
 * @param {string} itemName - The name of the item
 * @param {string} sourceCode - The source code (e.g., 'PHB', 'DMG', 'XGE')
 * @param {string} category - Category (items, spells, classes, races, backgrounds, feats)
 * @returns {string|null} - The image path or null
 */
export const getCompendiumImageBySource = (itemName, sourceCode, category) => {
  if (!itemName || !sourceCode || !category) return null;

  const variations = generateFilenameVariations(itemName);
  const firstVariation = variations[0];

  return `${COMPENDIUM_IMAGE_BASE_PATH}/${category}/${sourceCode}/${firstVariation}.webp`;
};

/**
 * Get all possible image paths for a compendium item from a specific source
 * @param {string} itemName - The name of the item
 * @param {string} sourceCode - The source code
 * @param {string} category - Category
 * @returns {Array<string>} - Array of possible image paths in priority order
 */
export const getCompendiumImageVariations = (itemName, sourceCode, category) => {
  if (!itemName || !sourceCode || !category) return [];

  const variations = generateFilenameVariations(itemName);
  return variations.map(variation =>
    `${COMPENDIUM_IMAGE_BASE_PATH}/${category}/${sourceCode}/${variation}.webp`
  );
};

/**
 * Get the image path for a compendium item using the image index
 * @param {string} itemName - The name of the item
 * @param {string} category - Category
 * @returns {Promise<string|null>} - Promise resolving to image path or null
 */
export const getCompendiumImageFromIndex = async (itemName, category) => {
  if (!itemName || !category) return null;

  const index = await loadImageIndex(category);
  const variations = generateFilenameVariations(itemName);

  // Try each variation in the index
  for (const variation of variations) {
    if (index[variation] && index[variation].length > 0) {
      // Return the first available image path WITHOUT validation
      // Let the browser handle image loading errors naturally
      return `${COMPENDIUM_IMAGE_BASE_PATH}/${category}/${index[variation][0]}`;
    }
  }

  return null;
};

/**
 * Verify if an image URL exists (async check)
 * @param {string} url - Image URL to check
 * @returns {Promise<boolean>} - True if image exists
 */
const imageExists = async (url) => {
  // First check if URL is valid
  if (!url || url.trim() === '') {
    return false;
  }

  // Check if result is already cached
  if (imageExistenceCache.has(url)) {
    return imageExistenceCache.get(url);
  }

  try {
    // Use HEAD request to check content-type without downloading the full image
    const response = await fetch(url, {
      method: 'HEAD',
      cache: 'no-cache',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

    // Check if response is OK and content-type is an image
    const exists = response.ok && response.status >= 200 && response.status < 300;

    // Cache the result (valid for a short time to prevent excessive requests)
    imageExistenceCache.set(url, exists);

    // Set a timeout to remove the cache entry after 5 minutes to keep the cache fresh
    setTimeout(() => {
      imageExistenceCache.delete(url);
    }, 5 * 60 * 1000); // 5 minutes in milliseconds

    return exists;
  } catch (error) {
    // Cache the failure result too to prevent repeated attempts
    imageExistenceCache.set(url, false);
    setTimeout(() => {
      imageExistenceCache.delete(url);
    }, 5 * 60 * 1000); // 5 minutes in milliseconds

    // Silently handle network errors, 404s, etc.
    return false;
  }
};

/**
 * Get the first existing image path from variations
 * @param {string} itemName - The name of the item
 * @param {string} sourceCode - The source code
 * @param {string} category - Category
 * @returns {Promise<string|null>} - Promise resolving to first found image path or null
 */
export const getCompendiumImageWithValidation = async (itemName, sourceCode, category) => {
  const variations = getCompendiumImageVariations(itemName, sourceCode, category);

  for (const imagePath of variations) {
    const exists = await imageExists(imagePath);
    if (exists) {
      return imagePath;
    }
  }

  return null;
};

/**
 * Get compendium item image with fallback
 * @param {object} item - The item data object
 * @param {string} category - Category
 * @returns {Promise<string|null>} - Promise resolving to image path or null
 */
export const getCompendiumImageWithFallback = async (item, category) => {
  if (!item || !category) return null;

  try {
    const lookupName = item.originalName || item.name;
    // Try getting image from index first (fastest and most reliable)
    // Return path directly without validation - let browser handle loading
    const indexImage = await getCompendiumImageFromIndex(lookupName, category);
    if (indexImage) {
      return indexImage;
    }

    // Custom Gauntlet equipment and core items can use the shared item-art map
    // even when they do not have source-specific compendium artwork.
    if (category === 'items') {
      const mappedItemImage = getDnDItemIcon(lookupName);
      if (mappedItemImage) return mappedItemImage;
    }

    // Try specific source if available (also without validation)
    if (item.source) {
      const firstVariation = generateFilenameVariations(lookupName)[0];
      if (firstVariation) {
        return `${COMPENDIUM_IMAGE_BASE_PATH}/${category}/${item.source}/${firstVariation}.webp`;
      }
    }

    // For spells, try fallback icons only if no image index entry exists
    if (category === 'spells' && item.school) {
      const schoolImage = getMagicSchoolImage(item.school);
      if (schoolImage) return schoolImage;
    }

    if (category === 'spells' && item.level !== undefined) {
      const tierImage = getSpellTierImage(item.level);
      if (tierImage) return tierImage;
    }
  } catch (error) {
    // Silently handle errors - image loading failures should not break the UI
  }

  // No image found
  return null;
};

/**
 * Preload compendium images for better performance
 * @param {Array} items - Array of item objects
 * @param {string} category - Category
 * @returns {Promise} - Promise that resolves when images are loaded
 */
export const preloadCompendiumImages = async (items, category) => {
  const imagePromises = items.map(async (item) => {
    return new Promise(async (resolve) => {
      const imagePath = await getCompendiumImageWithFallback(item, category);
      if (imagePath) {
        const img = new Image();
        img.onload = resolve;
        img.onerror = resolve;
        // Add cache-busting parameter to avoid browser cache issues
        img.src = addCacheBuster(imagePath);
      } else {
        resolve();
      }
    });
  });

  return Promise.all(imagePromises);
};

/**
 * Clear the image index cache
 */
export const clearImageIndexCache = () => {
  imageIndexCache = {};
};

/**
 * Clear the image existence cache
 */
export const clearImageExistenceCache = () => {
  imageExistenceCache.clear();
};

/**
 * Get image for specific category items
 */
export const getItemImage = (item) => getCompendiumImageWithFallback(item, 'items');
export const getSpellImage = (spell) => getCompendiumImageWithFallback(spell, 'spells');
export const getClassImage = (classItem) => getCompendiumImageWithFallback(classItem, 'classes');
export const getRaceImage = (race) => getCompendiumImageWithFallback(race, 'races');
export const getBackgroundImage = async (background) => {
  const image = await getCompendiumImageWithFallback(background, 'backgrounds');
  // If no specific image found, use fallback image
  if (!image) {
    return `${COMPENDIUM_IMAGE_BASE_PATH}/backgrounds/Fallback/square/div_background5.jpg`;
  }
  return image;
};
// Magic school mapping to image files
const MAGIC_SCHOOL_IMAGES = {
  'abjuration': 'abjuration.svg',
  'conjuration': 'conjuration.svg',
  'divination': 'divination.svg',
  'enchantment': 'enchantment.svg',
  'evocation': 'evocation.svg',
  'illusion': 'illusion.svg',
  'necromancy': 'necromancy.svg',
  'transmutation': 'transmutation.svg'
};

/**
 * Get magic school image path
 * @param {string} school - The magic school name
 * @returns {string|null} - Image path or null if not found
 */
export const getMagicSchoolImage = (school) => {
  if (!school) return null;

  const schoolKey = school.toLowerCase();
  const imageFile = MAGIC_SCHOOL_IMAGES[schoolKey];

  if (imageFile) {
    return `${ICON_BASE_PATH}/schools/${imageFile}`;
  }

  return null;
};

/**
 * Get spell tier image path
 * @param {number} level - The spell level (0-9)
 * @returns {string|null} - Image path or null if not found
 */
export const getSpellTierImage = (level) => {
  if (level === undefined || level === null || level < 0 || level > 9) return null;

  // Ensure level is within valid range and convert to appropriate filename
  const tierLevel = Math.min(9, Math.max(0, Math.floor(level)));
  const imageFile = `spell${tierLevel}.webp`;

  return `${ICON_BASE_PATH}/spell-tiers/${imageFile}`;
};

/**
 * Get magic icon image path based on intelligent matching of spell name and description
 * @param {object} spell - The spell object containing name and description
 * @returns {Promise<string|null>} - Promise resolving to image path or null
 */
export const getMagicIconImage = async (spell) => {
  if (!spell || !spell.name) return null;

  // Create a combined search string from spell name and description
  const searchName = spell.name.toLowerCase();
  const searchDescription = (spell.description || spell.desc || '').toLowerCase();
  const combinedSearch = `${searchName} ${searchDescription}`;

  // Define keyword mappings to magic icon categories
  const keywordMappings = [
    // Fire-related keywords
    { keywords: ['fire', 'burning', 'flame', 'heat', 'blazing', 'inferno', 'scorching', 'torch', 'ignite', 'combustion'], category: 'fire' },
    // Cold/Ice-related keywords
    { keywords: ['cold', 'ice', 'frost', 'freezing', 'freeze', 'frozen', 'blizzard', 'arctic', 'icy', 'winter'], category: 'water' }, // Using water for ice
    // Healing-related keywords
    { keywords: ['healing', 'heal', 'restore', 'cure', 'mend', 'revive', 'renew', 'health', 'vitality', 'regenerate'], category: 'life' },
    // Protection/Defensive keywords
    { keywords: ['protection', 'protect', 'ward', 'shield', 'guard', 'defensive', 'defend', 'barrier', 'armor', 'fortify'], category: 'defensive' },
    // Lightning/Electricity keywords
    { keywords: ['lightning', 'thunder', 'electricity', 'electric', 'shock', 'bolt', 'storm', 'zap', 'spark', 'current'], category: 'lightning' },
    // Poison/Acid keywords
    { keywords: ['poison', 'acid', 'toxic', 'venom', 'corrosive', 'caustic', 'noxious', 'venomous'], category: 'acid' },
    // Control/Charm keywords
    { keywords: ['control', 'charm', 'dominate', 'command', 'influence', 'persuade', 'beguile', 'compel', 'subdue'], category: 'control' },
    // Death/Necromancy keywords
    { keywords: ['death', 'undead', 'necro', 'necromancy', 'skull', 'corpse', 'skeleton', 'zombie', 'wight', 'ghoul'], category: 'death' },
    // Holy/Blessed keywords
    { keywords: ['holy', 'blessed', 'sacred', 'bless', 'divine', 'hallowed', 'sanctified', 'pure', 'righteous'], category: 'holy' },
    // Unholy/Curse keywords
    { keywords: ['unholy', 'curse', 'evil', 'cursed', 'damn', 'wicked', 'sinister', 'profane', 'malevolent'], category: 'unholy' },
    // Nature/Earth keywords
    { keywords: ['nature', 'plant', 'earth', 'stone', 'wood', 'tree', 'forest', 'growth', 'natural', 'vegetation'], category: 'nature' },
    // Time-related keywords
    { keywords: ['time', 'slow', 'haste', 'temporal', 'speed', 'delay', 'quicken', 'accelerate', 'chronos'], category: 'time' },
    // Light-related keywords
    { keywords: ['light', 'bright', 'illuminate', 'glow', 'radiant', 'luminous', 'shining', 'dawn', 'sunlight'], category: 'light' },
    // Perception/Detection keywords
    { keywords: ['perception', 'see', 'detect', 'sense', 'scry', 'observe', 'vision', 'awareness', 'clairvoyance'], category: 'perception' },
    // Air/Wind keywords
    { keywords: ['air', 'wind', 'gust', 'breeze', 'tornado', 'cyclone', 'gale', 'hurricane', 'suffocate', 'breath'], category: 'air' },
    // Earth keywords
    { keywords: ['earth', 'stone', 'rock', 'mountain', 'crystal', 'gem', 'cave', 'ground', 'terrain', 'dirt'], category: 'earth' },
  ];

  // Try to match keywords to find appropriate category
  for (const mapping of keywordMappings) {
    for (const keyword of mapping.keywords) {
      if (combinedSearch.includes(keyword)) {
        // Find an appropriate image in the matched category
        const imagePath = await findMagicIconInCategory(mapping.category, searchName);
        if (imagePath) {
          return imagePath;
        }
      }
    }
  }

  // If no keyword matches, try to match based on school if available
  if (spell.school) {
    const schoolCategory = getSchoolBasedCategory(spell.school);
    if (schoolCategory) {
      const imagePath = await findMagicIconInCategory(schoolCategory, searchName);
      if (imagePath) {
        return imagePath;
      }
    }
  }

  return null;
};

/**
 * Find an appropriate magic icon in a specific category based on the spell name
 * @param {string} category - The magic icon category (e.g., 'fire', 'water', 'life')
 * @param {string} spellName - The name of the spell to match against
 * @returns {Promise<string|null>} - Promise resolving to image path or null
 */
const findMagicIconInCategory = async (category, spellName) => {
  // For now, we'll try to find a relevant image in the category by looking for files that might match
  // In a more advanced implementation, we might have an index of images per category
  // For now, we'll just return the first available image in the category that exists

  try {
    // This would require a more sophisticated approach to actually check what files exist in each category
    // For now, we'll create a potential path and check if any image exists in that category
    // We'll try different image extensions to find what's available in the category
    const extensions = ['.webp', '.png', '.jpg', '.svg'];
    const categoryPath = `${ICON_BASE_PATH}/magic/${category}`;

    // We'll try to fetch the directory contents to see what files exist
    // For now, we'll just try to find a common pattern or return a default approach
    // In a real implementation, we might have a manifest of available files per category
    // For now, let's just return the first image we can find in the category by testing common names
    const commonNames = [
      spellName.toLowerCase().replace(/\s+/g, '-'),
      spellName.toLowerCase().replace(/\s+/g, '_'),
      spellName.toLowerCase().replace(/\s+/g, ''),
      'orb',
      'symbol',
      'effect',
      'icon'
    ];

    for (const name of commonNames) {
      for (const ext of extensions) {
        const imagePath = `${categoryPath}/${name}${ext}`;
        const exists = await imageExists(imagePath);
        if (exists) {
          return imagePath;
        }
      }
    }

    // If we can't find a specific match, try to get a generic image from the category
    // Since we can't easily list directory contents, we'll try a few common generic names
    const genericNames = ['effect', 'symbol', 'orb', 'icon', 'spell', 'magic'];
    for (const name of genericNames) {
      for (const ext of extensions) {
        const imagePath = `${categoryPath}/${name}${ext}`;
        const exists = await imageExists(imagePath);
        if (exists) {
          return imagePath;
        }
      }
    }
  } catch (error) {
    // Silently handle errors
  }

  return null;
};

/**
 * Map magic school to appropriate magic icon category
 * @param {string} school - The magic school name
 * @returns {string|null} - The corresponding magic icon category or null
 */
const getSchoolBasedCategory = (school) => {
  if (!school) return null;

  const schoolCategoryMap = {
    'evocation': 'fire',      // Evocation often involves fire/energy
    'abjuration': 'defensive', // Abjuration for protection
    'enchantment': 'control',  // Enchantment for control/charm
    'illusion': 'perception',  // Illusion for perception
    'necromancy': 'death',     // Necromancy for death
    'conjuration': 'symbols',  // Conjuration for summoning symbols
    'divination': 'perception', // Divination for perception
    'transmutation': 'nature'   // Transmutation for nature/elemental changes
  };

  const schoolKey = school.toLowerCase();
  return schoolCategoryMap[schoolKey] || null;
};

export const getFeatImage = (feat) => getCompendiumImageWithFallback(feat, 'feats');

/**
 * Function to add cache-busting to image URLs
 * @param {string} url - Image URL to add cache-busting to
 * @returns {string} - URL with cache-busting parameter
 */
export const addImageCacheBuster = (url) => addCacheBuster(url);

export default {
  getCompendiumImageBySource,
  getCompendiumImageVariations,
  getCompendiumImageFromIndex,
  getCompendiumImageWithValidation,
  getCompendiumImageWithFallback,
  preloadCompendiumImages,
  clearImageIndexCache,
  clearImageExistenceCache,
  getItemImage,
  getSpellImage,
  getClassImage,
  getRaceImage,
  getBackgroundImage,
  getFeatImage,
  getMagicSchoolImage,
  getSpellTierImage,
  getMagicIconImage,
  addImageCacheBuster
};
