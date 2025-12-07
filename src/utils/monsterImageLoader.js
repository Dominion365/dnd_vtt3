/**
 * Monster Image Loader
 * Maps monster names to token images with multi-source support
 * Supports both new structure (/assets/monsters/images/{SOURCE}/tokens/)
 * and legacy structure (/assets/ruleset/dnd5e/tokens/)
 */

const MONSTER_IMAGE_BASE_PATH = '/assets/monsters/images';
const LEGACY_IMAGE_BASE_PATH = '/assets/ruleset/dnd5e/tokens';

// Legacy hardcoded paths for backward compatibility
const LEGACY_MONSTER_IMAGE_PATHS = {
  'Ghast': '/assets/ruleset/dnd5e/tokens/undead/Ghast.webp',
  'Ghost': '/assets/ruleset/dnd5e/tokens/undead/Ghost.webp',
  'Ghoul': '/assets/ruleset/dnd5e/tokens/undead/Ghoul.webp',
  'Lich': '/assets/ruleset/dnd5e/tokens/undead/Lich.webp',
  'Mummy': '/assets/ruleset/dnd5e/tokens/undead/Mummy.webp',
  'Mummy Lord': '/assets/ruleset/dnd5e/tokens/undead/MummyLord.webp',
  'Shadow': '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp',
  'Skeleton': '/assets/ruleset/dnd5e/tokens/undead/Skeleton.webp',
  'Specter': '/assets/ruleset/dnd5e/tokens/undead/Specter.webp',
  'Vampire': '/assets/ruleset/dnd5e/tokens/undead/Vampire.webp',
  'Vampire Spawn': '/assets/ruleset/dnd5e/tokens/undead/VampireSpawn.webp',
  'Wight': '/assets/ruleset/dnd5e/tokens/undead/Wight.webp',
  'Will-o\'-Wisp': '/assets/ruleset/dnd5e/tokens/undead/WilloWisp.webp',
  'Wraith': '/assets/ruleset/dnd5e/tokens/undead/Wraith.webp',
  'Zombie': '/assets/ruleset/dnd5e/tokens/undead/Zombie.webp',
  'Ogre Zombie': '/assets/ruleset/dnd5e/tokens/undead/OgreZombie.webp',
  'Minotaur Skeleton': '/assets/ruleset/dnd5e/tokens/undead/MinotaurSkeleton.webp',
  'Warhorse Skeleton': '/assets/ruleset/dnd5e/tokens/undead/WarhorseSkeleton.webp',
};

/**
 * Generate filename variations for monster names to handle different naming conventions
 * @param {string} name - Monster name
 * @returns {Array<string>} - Array of possible filename variations
 */
const generateFilenameVariations = (name) => {
  if (!name) return [''];
  
  const variations = [];
  
  // 1. Exact match (preserve original spacing and characters)
  variations.push(name);
  
  // 2. Remove all spaces (e.g., "Jim Darkmagic" → "JimDarkmagic")
  const noSpaces = name.replace(/\s/g, '');
  variations.push(noSpaces);
  
  // 3. Remove apostrophes and quotes but keep spaces (e.g., "K'thriss Drow'b" → "Kthriss Drowb")
  variations.push(name.replace(/['"]/g, ''));
  
  // 4. Remove all spaces, apostrophes, and quotes (e.g., "K'thriss Drow'b" → "KthrissDrowb")
  variations.push(name.replace(/['"\s]/g, ''));
  
  // 5. Handle " of " to "of" conversion (e.g., "Heralds of Dust" → "HeraldsofDust")
  if (name.includes(' of ')) {
    variations.push(name.replace(/\s+of\s+/g, 'of').replace(/\s/g, ''));
  }
  
  // 6. Handle special Unicode characters (æ, ø, å, ô, etc.)
  const unicodeMap = {
    'æ': 'ae', 'Æ': 'Ae',
    'ø': 'o', 'Ø': 'O',
    'å': 'a', 'Å': 'A',
    'ö': 'o', 'Ö': 'O',
    'ô': 'o', 'Ô': 'O',
    'ä': 'a', 'Ä': 'A',
    'ü': 'u', 'Ü': 'U',
    'é': 'e', 'É': 'E',
    'è': 'e', 'È': 'E',
    'ê': 'e', 'Ê': 'E',
    'à': 'a', 'À': 'A',
    'â': 'a', 'Â': 'A',
    'î': 'i', 'Î': 'I',
    'ï': 'i', 'Ï': 'I',
    'û': 'u', 'Û': 'U',
    'ù': 'u', 'Ù': 'U',
    'ç': 'c', 'Ç': 'C'
  };
  
  let normalized = name;
  for (const [char, replacement] of Object.entries(unicodeMap)) {
    normalized = normalized.replace(new RegExp(char, 'g'), replacement);
  }
  
  if (normalized !== name) {
    // Add normalized with spaces
    variations.push(normalized);
    // Add normalized without spaces
    variations.push(normalized.replace(/\s/g, ''));
    // Add normalized without spaces, apostrophes, and quotes
    variations.push(normalized.replace(/['"\s]/g, ''));
  }
  
  // 7. Remove all special characters and spaces (legacy behavior)
  variations.push(name.replace(/['"\s]/g, '').replace(/[^a-zA-Z0-9-]/g, ''));
  
  // Remove duplicates while preserving order
  return [...new Set(variations)];
};

/**
 * Sanitize monster name for use in file paths (legacy function)
 * @param {string} name - Monster name
 * @returns {string} - Sanitized name
 */
const sanitizeMonsterName = (name) => {
  if (!name) return '';
  return name
    .replace(/['"\s]/g, '')
    .replace(/[^a-zA-Z0-9-]/g, '');
};

/**
 * Get the image path for a monster from a specific source
 * Tries multiple filename variations to find a match
 * @param {string} monsterName - The name of the monster
 * @param {string} sourceCode - The source code (e.g., 'MM', 'MPMM', 'AI')
 * @returns {string} - The first matching image path
 */
export const getMonsterImageBySource = (monsterName, sourceCode) => {
  const variations = generateFilenameVariations(monsterName);
  
  // DEBUG: Log variations for AATM monsters
  const debugMonsters = ['Animated Coffin', 'Factol Skall', 'Heralds of Dust Exorcist', 'Môrgæn'];
  if (debugMonsters.includes(monsterName)) {
    console.log(`[DEBUG] Monster: "${monsterName}" (source: ${sourceCode})`);
    console.log(`[DEBUG] Generated ${variations.length} variations:`, variations);
    console.log(`[DEBUG] Returning first variation path: ${MONSTER_IMAGE_BASE_PATH}/${sourceCode}/tokens/${variations[0]}.webp`);
  }
  
  // Return the first variation path (actual file existence will be tested during image load)
  // The browser will naturally handle 404s, and we'll try variations in order
  const firstVariation = variations[0] || sanitizeMonsterName(monsterName);
  return `${MONSTER_IMAGE_BASE_PATH}/${sourceCode}/tokens/${firstVariation}.webp`;
};

/**
 * Get all possible image paths for a monster from a specific source
 * Useful for trying multiple variations
 * @param {string} monsterName - The name of the monster
 * @param {string} sourceCode - The source code (e.g., 'MM', 'MPMM', 'AI')
 * @returns {Array<string>} - Array of possible image paths in priority order
 */
export const getMonsterImageVariations = (monsterName, sourceCode) => {
  const variations = generateFilenameVariations(monsterName);
  return variations.map(variation =>
    `${MONSTER_IMAGE_BASE_PATH}/${sourceCode}/tokens/${variation}.webp`
  );
};

/**
 * Get the image path for a monster (backward compatible)
 * @param {string} monsterName - The name of the monster
 * @param {string} sourceCode - The source code (optional)
 * @returns {string|null} - The image path or null if not found
 */
export const getMonsterImage = (monsterName, sourceCode = null) => {
  // Check legacy hardcoded paths first for backward compatibility
  if (LEGACY_MONSTER_IMAGE_PATHS[monsterName]) {
    return LEGACY_MONSTER_IMAGE_PATHS[monsterName];
  }
  
  // Try new structure with specific source
  if (sourceCode) {
    return getMonsterImageBySource(monsterName, sourceCode);
  }
  
  return null;
};

/**
 * Verify if an image URL exists (async check)
 * @param {string} url - Image URL to check
 * @returns {Promise<boolean>} - True if image exists
 */
const imageExists = (url) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
};

/**
 * Get the first existing image path from variations
 * @param {string} monsterName - The name of the monster
 * @param {string} sourceCode - The source code
 * @returns {Promise<string|null>} - Promise resolving to first found image path or null
 */
export const getMonsterImageWithValidation = async (monsterName, sourceCode) => {
  const variations = getMonsterImageVariations(monsterName, sourceCode);
  
  for (const imagePath of variations) {
    const exists = await imageExists(imagePath);
    if (exists) {
      return imagePath;
    }
  }
  
  return null;
};

/**
 * Get a generic token image based on monster type
 * @param {string|object} type - The monster type (string or object with type property)
 * @param {string} size - The size of the monster
 * @returns {string} - A generic token image path
 */
export const getGenericMonsterImage = (type, size = null) => {
  const typeStr = typeof type === 'string' ? type : type?.type || 'unknown';
  
  // Legacy fallback images based on type
  const typeDefaults = {
    'undead': '/assets/ruleset/dnd5e/tokens/undead/Skeleton.webp',
    'aberration': '/assets/ruleset/dnd5e/tokens/undead/Ghost.webp',
    'beast': '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp',
    'celestial': '/assets/ruleset/dnd5e/tokens/undead/Specter.webp',
    'construct': '/assets/ruleset/dnd5e/tokens/undead/Skeleton.webp',
    'dragon': '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp',
    'elemental': '/assets/ruleset/dnd5e/tokens/undead/WilloWisp.webp',
    'fey': '/assets/ruleset/dnd5e/tokens/undead/Specter.webp',
    'fiend': '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp',
    'giant': '/assets/ruleset/dnd5e/tokens/undead/OgreZombie.webp',
    'humanoid': '/assets/ruleset/dnd5e/tokens/undead/Zombie.webp',
    'monstrosity': '/assets/ruleset/dnd5e/tokens/undead/MinotaurSkeleton.webp',
    'ooze': '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp',
    'plant': '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp'
  };

  return typeDefaults[typeStr.toLowerCase()] || '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp';
};

/**
 * Get monster image with fallback to generic
 * @param {object} monster - The monster data object
 * @returns {string} - The image path
 */
export const getMonsterImageWithFallback = (monster) => {
  if (!monster) return '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp';
  
  // DEBUG: Log monster data for AATM monsters
  const debugMonsters = ['Animated Coffin', 'Factol Skall', 'Heralds of Dust Exorcist', 'Môrgæn'];
  if (debugMonsters.includes(monster.name)) {
    console.log(`[DEBUG] getMonsterImageWithFallback called for: "${monster.name}"`);
    console.log(`[DEBUG] Monster source:`, monster.source);
  }
  
  // Try specific image from source
  const specificImage = getMonsterImage(monster.name, monster.source);
  if (specificImage) return specificImage;
  
  // Fall back to generic type-based image
  return getGenericMonsterImage(monster.type, monster.size);
};

/**
 * Preload monster images for better performance
 * @param {Array} monsters - Array of monster objects
 * @returns {Promise} - Promise that resolves when images are loaded
 */
export const preloadMonsterImages = (monsters) => {
  const imagePromises = monsters.map(monster => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = resolve;
      img.onerror = resolve;
      img.src = getMonsterImageWithFallback(monster);
    });
  });

  return Promise.all(imagePromises);
};

/**
 * Get all available monster images
 * @returns {Object} - Object mapping monster names to image paths
 */
export const getAllMonsterImages = () => {
  return { ...LEGACY_MONSTER_IMAGE_PATHS };
};

export default {
  getMonsterImage,
  getMonsterImageBySource,
  getMonsterImageVariations,
  getMonsterImageWithValidation,
  getGenericMonsterImage,
  getMonsterImageWithFallback,
  preloadMonsterImages,
  getAllMonsterImages,
  sanitizeMonsterName
};