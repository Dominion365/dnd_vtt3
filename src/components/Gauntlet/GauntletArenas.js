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
    // Video arenas use the board's standard 16:9 grid.
    width: 32,
    height: 18,
    // Keep the whole token footprint inside the arena's sloped movement walls.
    playerSpawns: [
      { x: 10, y: 6 },  // Top-left
      { x: 21, y: 6 },  // Top-right
      { x: 10, y: 11 }, // Bottom-left
      { x: 21, y: 11 }, // Bottom-right
    ],
    // Enemy spawn zones (center and sides)
    enemySpawns: [
      { x: 15, y: 4, label: 'north' },
      { x: 15, y: 13, label: 'south' },
      { x: 7, y: 8, label: 'west' },
      { x: 24, y: 8, label: 'east' },
      { x: 15, y: 8, label: 'center' },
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
    width: 32,
    height: 18,
    playerSpawns: [
      { x: 10, y: 6 },
      { x: 21, y: 6 },
      { x: 10, y: 11 },
      { x: 21, y: 11 },
    ],
    enemySpawns: [
      { x: 15, y: 4, label: 'north' },
      { x: 15, y: 13, label: 'south' },
      { x: 7, y: 8, label: 'west' },
      { x: 24, y: 8, label: 'east' },
      { x: 15, y: 8, label: 'center' },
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
    width: 32,
    height: 18,
    playerSpawns: [
      { x: 10, y: 6 },
      { x: 21, y: 6 },
      { x: 10, y: 11 },
      { x: 21, y: 11 },
    ],
    enemySpawns: [
      { x: 15, y: 4, label: 'north' },
      { x: 15, y: 13, label: 'south' },
      { x: 7, y: 8, label: 'west' },
      { x: 24, y: 8, label: 'east' },
      { x: 15, y: 8, label: 'center' },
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
  const formations = {
    north: [
      { x: 0, y: 0 }, { x: -2, y: 0 }, { x: 2, y: 0 },
      { x: -1, y: 2 }, { x: 1, y: 2 }, { x: -3, y: 2 }, { x: 3, y: 2 },
    ],
    south: [
      { x: 0, y: 0 }, { x: -2, y: 0 }, { x: 2, y: 0 },
      { x: -1, y: -2 }, { x: 1, y: -2 }, { x: -3, y: -2 }, { x: 3, y: -2 },
    ],
    west: [
      { x: 0, y: 0 }, { x: 0, y: -2 }, { x: 0, y: 2 },
      { x: 2, y: -1 }, { x: 2, y: 1 }, { x: 2, y: -3 }, { x: 2, y: 3 },
    ],
    east: [
      { x: 0, y: 0 }, { x: 0, y: -2 }, { x: 0, y: 2 },
      { x: -2, y: -1 }, { x: -2, y: 1 }, { x: -2, y: -3 }, { x: -2, y: 3 },
    ],
    center: [
      { x: 0, y: 0 }, { x: -2, y: 0 }, { x: 2, y: 0 },
      { x: 0, y: -2 }, { x: 0, y: 2 }, { x: -2, y: -2 }, { x: 2, y: 2 },
    ],
  };
  const formation = formations[preferredZone] || formations.center;
  const offset = formation[index % formation.length];

  // If preferred zone specified, find it
  if (preferredZone) {
    const preferred = spawns.find(s => s.label === preferredZone);
    if (preferred) {
      return {
        x: preferred.x + offset.x,
        y: preferred.y + offset.y,
      };
    }
  }

  // Otherwise, distribute enemies across spawn points
  const spawnPoint = spawns[index % spawns.length];
  return {
    x: spawnPoint.x,
    y: spawnPoint.y,
  };
};

const PLAYER_FORMATIONS = {
  'cluster-top': [
    { x: 14, y: 5 }, { x: 16, y: 5 }, { x: 15, y: 6 }, { x: 17, y: 6 },
  ],
  'cluster-bottom': [
    { x: 14, y: 12 }, { x: 16, y: 12 }, { x: 15, y: 11 }, { x: 17, y: 11 },
  ],
  center: [
    { x: 13, y: 10 }, { x: 15, y: 10 }, { x: 14, y: 11 }, { x: 16, y: 11 },
  ],
  west: [
    { x: 10, y: 7 }, { x: 11, y: 8 }, { x: 10, y: 9 }, { x: 11, y: 10 },
  ],
  east: [
    { x: 21, y: 7 }, { x: 20, y: 8 }, { x: 21, y: 9 }, { x: 20, y: 10 },
  ],
  split: [
    { x: 10, y: 8 }, { x: 11, y: 9 }, { x: 21, y: 8 }, { x: 20, y: 9 },
  ],
};

const CORNER_POOLS = [
  [{ x: 10, y: 6 }, { x: 11, y: 6 }, { x: 10, y: 7 }],
  [{ x: 21, y: 6 }, { x: 20, y: 6 }, { x: 21, y: 7 }],
  [{ x: 10, y: 11 }, { x: 11, y: 11 }, { x: 10, y: 10 }],
  [{ x: 21, y: 11 }, { x: 20, y: 11 }, { x: 21, y: 10 }],
];

const pick = (items, random) => items[Math.floor(random() * items.length)];
const shuffle = (items, random) => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
};

/**
 * Get player spawn positions for an arena
 * @param {Object} arena - Arena configuration
 * @param {number} playerCount - Number of players (1-4)
 * @returns {Array} Array of spawn positions
 */
export const getPlayerSpawnPositions = (arena, playerCount = 4, style = 'fixed', random = Math.random) => {
  if (style === 'fixed') return arena.playerSpawns.slice(0, playerCount);

  if (style === 'corners') {
    return shuffle(CORNER_POOLS.map(pool => ({ ...pick(pool, random) })), random)
      .slice(0, playerCount);
  }

  if (style === 'cluster-random') {
    const cluster = random() < 0.5 ? PLAYER_FORMATIONS['cluster-top'] : PLAYER_FORMATIONS['cluster-bottom'];
    return cluster.slice(0, playerCount).map(position => ({ ...position }));
  }

  const formation = PLAYER_FORMATIONS[style] || arena.playerSpawns;
  return formation.slice(0, playerCount).map(position => ({ ...position }));
};

export default {
  GAUNTLET_ARENAS,
  getArenaById,
  getArenaForTheme,
  getRandomArena,
  getEnemySpawnPosition,
  getPlayerSpawnPositions,
};
