/**
 * AI Profile Loader
 * 
 * Dynamically loads AI profiles from the src/data/ai_profiles directory.
 * Uses Vite's import.meta.glob feature with LAZY LOADING.
 * 
 * Profiles are only loaded when a monster is added to the battlefield,
 * not all at once at game startup.
 */

// Load all JSON profiles LAZILY - returns a map of file paths to import functions
const profileModules = import.meta.glob('../data/ai_profiles/**/*.json', { eager: false });

// Cache for loaded profiles (loaded on-demand)
const loadedProfiles = {};
const loadedProfilesByName = {};

// Build a lightweight index of profile paths for quick lookup
// This maps potential IDs/names to their file paths WITHOUT loading the content
const profilePathIndex = {};
const profileNamePathIndex = {};

// Pre-process the file paths to build the index
// This is lightweight - just string manipulation, no file loading
Object.keys(profileModules).forEach(path => {
    // Extract the filename without extension as a potential ID
    // e.g., '/src/data/ai_profiles/beasts/wolf_xmm.json' -> 'wolf_xmm'
    const filename = path.split('/').pop().replace('.json', '');
    profilePathIndex[filename] = path;
    
    // Also index by lowercase name (filename often matches monster name)
    profileNamePathIndex[filename.toLowerCase()] = path;
});

console.log(`[AIProfileLoader] Indexed ${Object.keys(profilePathIndex).length} AI profile paths (lazy loading enabled)`);

/**
 * Asynchronously load a profile from a given path
 * @param {string} path - The module path
 * @returns {Promise<Object|null>} The loaded profile or null
 */
async function loadProfileFromPath(path) {
    try {
        const module = await profileModules[path]();
        const profile = module.default || module;
        
        if (profile && profile.id) {
            // Cache by ID
            loadedProfiles[profile.id] = profile;
            
            // Cache by name if available
            if (profile.name) {
                loadedProfilesByName[profile.name.toLowerCase()] = profile;
            }
            
            return profile;
        }
        return null;
    } catch (error) {
        console.warn(`[AIProfileLoader] Failed to load profile from ${path}:`, error);
        return null;
    }
}

/**
 * Get an AI profile by its ID (async - loads on demand)
 * @param {string} profileId - The unique ID of the profile
 * @returns {Promise<Object|null>} The profile object or null if not found
 */
export async function getProfileByIdAsync(profileId) {
    if (!profileId) return null;
    
    // Check cache first
    if (loadedProfiles[profileId]) {
        return loadedProfiles[profileId];
    }
    
    // Try to find and load the profile
    // First, check if the profileId directly matches a file name
    const directPath = profilePathIndex[profileId];
    if (directPath) {
        const profile = await loadProfileFromPath(directPath);
        if (profile) return profile;
    }
    
    // If not found by direct path, we need to search through profiles
    // This is a fallback for profiles where the ID doesn't match the filename
    for (const path of Object.keys(profileModules)) {
        // Skip already loaded profiles
        if (Object.values(loadedProfiles).some(p => profilePathIndex[p.id] === path)) {
            continue;
        }
        
        const profile = await loadProfileFromPath(path);
        if (profile && profile.id === profileId) {
            return profile;
        }
    }
    
    return null;
}

/**
 * Get an AI profile by its ID (synchronous - only returns cached profiles)
 * For backward compatibility. Prefer getProfileByIdAsync for new code.
 * @param {string} profileId - The unique ID of the profile
 * @returns {Object|null} The profile object or null if not found/not loaded
 */
export function getProfileById(profileId) {
    return loadedProfiles[profileId] || null;
}

/**
 * Get an AI profile by monster name (async - loads on demand)
 * @param {string} monsterName - The name of the monster
 * @returns {Promise<Object|null>} The profile object or null if not found
 */
export async function getProfileByNameAsync(monsterName) {
    if (!monsterName) return null;
    
    const nameLower = monsterName.toLowerCase();
    
    // Check cache first
    if (loadedProfilesByName[nameLower]) {
        return loadedProfilesByName[nameLower];
    }
    
    // Try to find by normalized name in the path index
    // Convert monster name to expected filename format
    // e.g., "Giant Spider" -> "giant_spider_xmm" or similar
    const normalizedName = nameLower.replace(/\s+/g, '_');
    
    // Try common suffixes
    const suffixes = ['_xmm', '_xphb', '_xdmg', ''];
    for (const suffix of suffixes) {
        const testName = normalizedName + suffix;
        const path = profileNamePathIndex[testName];
        if (path) {
            const profile = await loadProfileFromPath(path);
            if (profile) return profile;
        }
    }
    
    // Fallback: search through all profiles
    for (const path of Object.keys(profileModules)) {
        const profile = await loadProfileFromPath(path);
        if (profile && profile.name && profile.name.toLowerCase() === nameLower) {
            return profile;
        }
    }
    
    return null;
}

/**
 * Get an AI profile by monster name (synchronous - only returns cached profiles)
 * @param {string} monsterName - The name of the monster
 * @returns {Object|null} The profile object or null if not found/not loaded
 */
export function getProfileByName(monsterName) {
    if (!monsterName) return null;
    return loadedProfilesByName[monsterName.toLowerCase()] || null;
}

/**
 * Find a suitable profile for a monster based on name, type, and role (async)
 * @param {Object} monsterData - The monster data (template or instance)
 * @returns {Promise<Object|null>} The best matching profile or null
 */
export async function findBestProfileAsync(monsterData) {
    // 1. Exact match by name
    if (monsterData.name) {
        const byName = await getProfileByNameAsync(monsterData.name);
        if (byName) return byName;
    }

    // 2. Exact match by ID (if provided in data)
    if (monsterData.aiProfileId) {
        const byId = await getProfileByIdAsync(monsterData.aiProfileId);
        if (byId) return byId;
    }

    // 3. Fallback to generic type profile if available
    if (monsterData.type) {
        const typeKey = typeof monsterData.type === 'string' ? monsterData.type : monsterData.type.type;
        const genericId = `generic_${typeKey}`;
        const genericProfile = await getProfileByIdAsync(genericId);
        if (genericProfile) return genericProfile;
    }

    return null;
}

/**
 * Find a suitable profile for a monster (synchronous - only checks cache)
 * @param {Object} monsterData - The monster data (template or instance)
 * @returns {Object|null} The best matching profile or null
 */
export function findBestProfile(monsterData) {
    // 1. Exact match by name (cached only)
    if (monsterData.name) {
        const byName = getProfileByName(monsterData.name);
        if (byName) return byName;
    }

    // 2. Exact match by ID (cached only)
    if (monsterData.aiProfileId) {
        const byId = getProfileById(monsterData.aiProfileId);
        if (byId) return byId;
    }

    // 3. Fallback to generic type profile
    if (monsterData.type) {
        const typeKey = typeof monsterData.type === 'string' ? monsterData.type : monsterData.type.type;
        const genericId = `generic_${typeKey}`;
        const genericProfile = getProfileById(genericId);
        if (genericProfile) return genericProfile;
    }

    return null;
}

/**
 * Preload a profile for a specific monster (call when adding monster to battlefield)
 * @param {Object} monsterData - The monster data
 * @returns {Promise<Object|null>} The loaded profile
 */
export async function preloadProfileForMonster(monsterData) {
    return findBestProfileAsync(monsterData);
}

/**
 * Get all loaded profiles (only returns profiles that have been loaded)
 * @returns {Object} Map of all currently loaded profiles
 */
export function getAllProfiles() {
    return loadedProfiles;
}

/**
 * Get count of available profiles (indexed, not necessarily loaded)
 * @returns {number} Total number of available profiles
 */
export function getAvailableProfileCount() {
    return Object.keys(profilePathIndex).length;
}

/**
 * Get count of loaded profiles
 * @returns {number} Number of currently loaded profiles
 */
export function getLoadedProfileCount() {
    return Object.keys(loadedProfiles).length;
}

export default {
    getProfileById,
    getProfileByIdAsync,
    getProfileByName,
    getProfileByNameAsync,
    findBestProfile,
    findBestProfileAsync,
    preloadProfileForMonster,
    getAllProfiles,
    getAvailableProfileCount,
    getLoadedProfileCount
};
