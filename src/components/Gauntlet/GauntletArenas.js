/**
 * Gauntlet Arena Configurations
 * Defines arena maps, spawn positions, and visual settings for Gauntlet Mode
 */

export const GAUNTLET_ARENAS = {
  FIGHTING_ARENA_NIGHT: {
    id: 'fighting_arena_night',
    name: 'The Pits of Azure Silk',
    description: 'A dark arena beneath the Drow city, lit by bioluminescent fungi and magical torches.',
    mapPath: '/assets/maps/WEBM/VIDEO/Fighting_Arena_Night-UHD_gridless.webm',
    staticFallback: '/assets/maps/WEBM/STATIC/Fighting_Arena_Night_gridless.jpg',
    isVideo: true,
    gridSize: 60,
    // Arena dimensions (in grid cells)
    width: 20,
    height: 15,
    // Player spawn positions (4 corners approach)
    playerSpawns: [
      { x: 4, y: 4 },   // Top-left
      { x: 15, y: 4 },  // Top-right
      { x: 4, y: 10 },  // Bottom-left
      { x: 15, y: 10 }, // Bottom-right
    ],
    // Enemy spawn zones (center and sides)
    enemySpawns: [
      { x: 9, y: 2, label: 'north' },
      { x: 9, y: 12, label: 'south' },
      { x: 2, y: 7, label: 'west' },
      { x: 17, y: 7, label: 'east' },
      { x: 9, y: 7, label: 'center' },
    ],
    // Visual theme
    theme: {
      ambient: 'dark',
      primaryColor: '#1a0a2e',
      accentColor: '#7b5cff',
      fogColor: 'rgba(26, 10, 46, 0.3)',
    },
    // Suitable encounter themes
    suitableThemes: ['spiders', 'drow', 'underdark', 'undead'],
  },

  INFERNAL_ARENA: {
    id: 'infernal_arena',
    name: 'The Ember Crucible',
    description: 'A hellish pit of fire and brimstone where demons are summoned for the crowd\'s entertainment.',
    mapPath: '/assets/maps/WEBM/VIDEO/Infernal_Arena_gridless_muted.webm',
    staticFallback: '/assets/maps/WEBM/STATIC/Infernal_Arena_gridless.jpg',
    isVideo: true,
    gridSize: 60,
    width: 20,
    height: 15,
    playerSpawns: [
      { x: 5, y: 5 },
      { x: 14, y: 5 },
      { x: 5, y: 10 },
      { x: 14, y: 10 },
    ],
    enemySpawns: [
      { x: 9, y: 2, label: 'north' },
      { x: 9, y: 12, label: 'south' },
      { x: 2, y: 7, label: 'west' },
      { x: 17, y: 7, label: 'east' },
      { x: 9, y: 7, label: 'center' },
    ],
    theme: {
      ambient: 'fiery',
      primaryColor: '#2a0a0a',
      accentColor: '#ff4500',
      fogColor: 'rgba(42, 10, 10, 0.2)',
    },
    suitableThemes: ['demons', 'undead', 'infernal'],
  },

  FIGHTING_ARENA_DAY: {
    id: 'fighting_arena_day',
    name: 'The Sunken Colosseum',
    description: 'A sun-bleached arena carved into the cavern ceiling breach, where daylight pours down on the blood-soaked sand.',
    mapPath: '/assets/maps/WEBM/VIDEO/Fighting_Arena_Day-UHD_gridless.webm',
    staticFallback: '/assets/maps/WEBM/STATIC/Fighting_Arena_Day_gridless.jpg',
    isVideo: true,
    gridSize: 55,
    width: 20,
    height: 15,
    playerSpawns: [
      { x: 4, y: 4 },
      { x: 15, y: 4 },
      { x: 4, y: 10 },
      { x: 15, y: 10 },
    ],
    enemySpawns: [
      { x: 9, y: 2, label: 'north' },
      { x: 9, y: 12, label: 'south' },
      { x: 2, y: 7, label: 'west' },
      { x: 17, y: 7, label: 'east' },
      { x: 9, y: 7, label: 'center' },
    ],
    theme: {
      ambient: 'bright',
      primaryColor: '#d4a855',
      accentColor: '#f0c040',
      fogColor: 'rgba(212, 168, 85, 0.15)',
    },
    suitableThemes: ['drow', 'underdark', 'beasts'],
  },
};

/**
 * Get arena by ID
 * @param {string} arenaId - Arena identifier
 * @returns {Object|null} Arena configuration
 */
export const getArenaById = (arenaId) => {
  return Object.values(GAUNTLET_ARENAS).find(arena => arena.id === arenaId) || null;
};

/**
 * Get arena suitable for a given encounter theme
 * @param {string} theme - Encounter theme (e.g., 'spiders', 'demons')
 * @returns {Object} Arena configuration
 */
export const getArenaForTheme = (theme) => {
  const themeLower = theme.toLowerCase();

  // Check Infernal Arena first for fire/demon themes
  if (['demons', 'infernal', 'devils', 'fire'].includes(themeLower)) {
    return GAUNTLET_ARENAS.INFERNAL_ARENA;
  }

  // Default to Fighting Arena for underdark themes
  return GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT;
};

/**
 * Get random arena
 * @returns {Object} Random arena configuration
 */
export const getRandomArena = () => {
  const arenas = Object.values(GAUNTLET_ARENAS);
  return arenas[Math.floor(Math.random() * arenas.length)];
};

/**
 * Get spawn position for an enemy based on index and arena
 * @param {Object} arena - Arena configuration
 * @param {number} index - Enemy index
 * @param {string} preferredZone - Preferred spawn zone ('center', 'north', etc.)
 * @returns {Object} Spawn position {x, y}
 */
export const getEnemySpawnPosition = (arena, index, preferredZone = null) => {
  const spawns = arena.enemySpawns;

  // If preferred zone specified, find it
  if (preferredZone) {
    const preferred = spawns.find(s => s.label === preferredZone);
    if (preferred) {
      // Add some randomness around the spawn point
      return {
        x: preferred.x + Math.floor(Math.random() * 3) - 1,
        y: preferred.y + Math.floor(Math.random() * 3) - 1,
      };
    }
  }

  // Otherwise, distribute enemies across spawn points
  const spawnPoint = spawns[index % spawns.length];
  return {
    x: spawnPoint.x + Math.floor(Math.random() * 3) - 1,
    y: spawnPoint.y + Math.floor(Math.random() * 3) - 1,
  };
};

/**
 * Get player spawn positions for an arena
 * @param {Object} arena - Arena configuration
 * @param {number} playerCount - Number of players (1-4)
 * @returns {Array} Array of spawn positions
 */
export const getPlayerSpawnPositions = (arena, playerCount = 4) => {
  return arena.playerSpawns.slice(0, playerCount);
};

export default {
  GAUNTLET_ARENAS,
  getArenaById,
  getArenaForTheme,
  getRandomArena,
  getEnemySpawnPosition,
  getPlayerSpawnPositions,
};
