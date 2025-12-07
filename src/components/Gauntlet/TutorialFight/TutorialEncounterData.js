/**
 * TutorialEncounterData.js
 * Configuration data for the Gauntlet Tutorial Fight
 * Uses spawn zones from map JSON data for random placement
 */

// Path to the tutorial mission JSON with spawn zones
export const TUTORIAL_MAP_JSON_PATH = '/assets/campaign/gauntlet/mission_json/Fighting_Arena_Night_Tutorial.json';

// Cache for loaded map data
let cachedMapData = null;

/**
 * Load the tutorial map JSON data with spawn zones
 * @returns {Promise<Object>} Map data including spawn zones
 */
export async function loadTutorialMapData() {
  if (cachedMapData) {
    return cachedMapData;
  }
  
  try {
    const response = await fetch(TUTORIAL_MAP_JSON_PATH);
    if (!response.ok) {
      console.warn('[TutorialEncounterData] Failed to load map JSON, using fallback zones');
      return null;
    }
    cachedMapData = await response.json();
    console.log('[TutorialEncounterData] Loaded map data with spawn zones:', Object.keys(cachedMapData.spawnZones || {}));
    return cachedMapData;
  } catch (error) {
    console.error('[TutorialEncounterData] Error loading map JSON:', error);
    return null;
  }
}

/**
 * Pick random unique positions from a zone
 * @param {Array} gridCells - Array of {x, y} grid cells
 * @param {number} count - Number of positions to pick
 * @param {Set} usedPositions - Set of already used positions as "x,y" strings
 * @returns {Array} Array of {x, y} positions
 */
function pickRandomFromZone(gridCells, count, usedPositions = new Set()) {
  const available = gridCells.filter(cell => !usedPositions.has(`${cell.x},${cell.y}`));
  const selected = [];
  
  // Shuffle available cells
  const shuffled = [...available].sort(() => Math.random() - 0.5);
  
  for (let i = 0; i < Math.min(count, shuffled.length); i++) {
    const cell = shuffled[i];
    selected.push({ x: cell.x, y: cell.y });
    usedPositions.add(`${cell.x},${cell.y}`);
  }
  
  return selected;
}

// Tutorial encounter configuration
export const TUTORIAL_ENCOUNTER = {
  name: "The Culling",
  map: "Fighting_Arena_Night-UHD_gridless.webm",
  mapPath: "/assets/maps/WEBM/VIDEO/Fighting_Arena_Night-UHD_gridless.webm",
  staticFallback: "/assets/maps/WEBM/STATIC/Fighting_Arena_Night-UHD_gridless.webp",
  mapJsonPath: TUTORIAL_MAP_JSON_PATH,
  isVideo: true,
  gridSize: 55, // Updated to match map JSON grid size
  
  // Fallback player spawn positions (used if map JSON fails to load)
  playerSpawnsFallback: [
    { corner: 'topLeft', x: 15, y: 5 },
    { corner: 'topRight', x: 18, y: 5 },
    { corner: 'bottomLeft', x: 15, y: 14 },
    { corner: 'bottomRight', x: 18, y: 14 }
  ],
  
  // Enemy configuration
  enemies: {
    pool: ['Goblin', 'Giant Rat'],
    count: { min: 5, max: 8 },
    // Fallback spawn zone (used if map JSON fails to load)
    spawnZoneFallback: { centerX: 17, centerY: 10, radius: 5 },
    // Tutorial modifiers to make enemies easier
    modifiers: {
      hpMultiplier: 0.75,    // 75% of normal HP
      damageMultiplier: 0.5, // 50% of normal damage
      acModifier: -2         // -2 AC from normal
    }
  },
  
  // Items scattered on the arena floor
  items: [
    { id: 'club', name: 'Club', icon: '🪵', type: 'weapon', damage: '1d4', properties: ['light'], image: '/assets/compendium/images/items/XPHB/Club.webp' },
    { id: 'dagger-1', name: 'Dagger', icon: '🗡️', type: 'weapon', damage: '1d4', properties: ['finesse', 'light', 'thrown'], image: '/assets/compendium/images/items/XPHB/Dagger.webp' },
    { id: 'dagger-2', name: 'Dagger', icon: '🗡️', type: 'weapon', damage: '1d4', properties: ['finesse', 'light', 'thrown'], image: '/assets/compendium/images/items/XPHB/Dagger.webp' },
    { id: 'handaxe', name: 'Handaxe', icon: '🪓', type: 'weapon', damage: '1d6', properties: ['light', 'thrown'], image: '/assets/compendium/images/items/XPHB/Handaxe.webp' },
    { id: 'spear', name: 'Spear', icon: '🔱', type: 'weapon', damage: '1d6', properties: ['thrown', 'versatile'], image: '/assets/compendium/images/items/XPHB/Spear.webp' },
    { id: 'javelin', name: 'Javelin', icon: '🎯', type: 'weapon', damage: '1d6', properties: ['thrown'], range: '30/120', image: '/assets/compendium/images/items/XPHB/Javelin.webp' },
    { id: 'shortbow', name: 'Shortbow', icon: '🏹', type: 'weapon', damage: '1d6', properties: ['ammunition', 'two-handed'], range: '80/320', ammunitionType: 'arrow', image: '/assets/compendium/images/items/XPHB/Shortbow.webp' },
    { id: 'quiver', name: 'Quiver', icon: '🏹', type: 'ammunition', ammunitionType: 'arrow', quantity: { min: 6, max: 20 }, image: '/assets/compendium/images/items/XPHB/Quiver.webp' },
    { id: 'shield', name: 'Shield', icon: '🛡️', type: 'armor', acBonus: 2, image: '/assets/compendium/images/items/XPHB/Shield.webp' },
    { id: 'potion-1', name: 'Potion of Healing', icon: '🧪', type: 'consumable', healing: '2d4+2' },
    { id: 'potion-2', name: 'Potion of Healing', icon: '🧪', type: 'consumable', healing: '2d4+2' },
    { id: 'torch', name: 'Torch', icon: '🔥', type: 'gear', damage: '1', light: true }
  ],
  
  // Rewards
  rewards: {
    complete: 50, // GP for completing tutorial
    skip: 30      // GP for skipping
  }
};

/**
 * Generate player spawn positions based on HUD positions
 * Top HUD players spawn in playerZoneTop, Bottom HUD players spawn in playerZoneBottom
 * @param {Object} mapData - Loaded map data with spawn zones
 * @param {Array} selectedCharacters - Array of 4 selected characters with hudPosition (topLeft, topRight, bottomLeft, bottomRight)
 * @returns {Array} Array of player spawn positions with character info
 */
export const generatePlayerSpawns = async (selectedCharacters = []) => {
  const mapData = await loadTutorialMapData();
  const usedPositions = new Set();
  const spawns = [];
  
  if (!mapData || !mapData.spawnZones) {
    // Fallback to hardcoded positions
    console.warn('[TutorialEncounterData] Using fallback player spawns');
    return TUTORIAL_ENCOUNTER.playerSpawnsFallback.map((spawn, index) => ({
      ...spawn,
      character: selectedCharacters[index] || null
    }));
  }
  
  const { playerZoneTop, playerZoneBottom } = mapData.spawnZones;
  
  // Separate characters by HUD position
  const topPlayers = selectedCharacters.filter(c => 
    c.hudPosition === 'topLeft' || c.hudPosition === 'topRight'
  );
  const bottomPlayers = selectedCharacters.filter(c => 
    c.hudPosition === 'bottomLeft' || c.hudPosition === 'bottomRight'
  );
  
  // Spawn top players in top zone
  if (playerZoneTop && playerZoneTop.gridCells) {
    const topSpawns = pickRandomFromZone(playerZoneTop.gridCells, topPlayers.length, usedPositions);
    topSpawns.forEach((pos, index) => {
      spawns.push({
        corner: topPlayers[index]?.hudPosition || `top-${index}`,
        x: pos.x,
        y: pos.y,
        character: topPlayers[index] || null
      });
    });
  }
  
  // Spawn bottom players in bottom zone
  if (playerZoneBottom && playerZoneBottom.gridCells) {
    const bottomSpawns = pickRandomFromZone(playerZoneBottom.gridCells, bottomPlayers.length, usedPositions);
    bottomSpawns.forEach((pos, index) => {
      spawns.push({
        corner: bottomPlayers[index]?.hudPosition || `bottom-${index}`,
        x: pos.x,
        y: pos.y,
        character: bottomPlayers[index] || null
      });
    });
  }
  
  console.log('[TutorialEncounterData] Generated player spawns:', spawns);
  return spawns;
};

/**
 * Generate random item spawn positions from spawnA zone
 * @param {Array} playerPositions - Already occupied player positions
 * @param {Array} monsterPositions - Already occupied monster positions
 * @returns {Promise<Array>} Array of item spawns with grid positions
 */
export const generateItemSpawns = async (playerPositions = [], monsterPositions = []) => {
  const mapData = await loadTutorialMapData();
  const items = [...TUTORIAL_ENCOUNTER.items];
  const spawns = [];
  const usedPositions = new Set([
    ...playerPositions.map(p => `${p.x},${p.y}`),
    ...monsterPositions.map(p => `${p.gridX},${p.gridY}`)
  ]);
  
  if (!mapData || !mapData.spawnZones || !mapData.spawnZones.spawnA) {
    // Fallback to old zone-based spawning
    console.warn('[TutorialEncounterData] Using fallback item spawn logic');
    const centerX = 17, centerY = 10;
    const zones = [
      { minX: centerX - 4, maxX: centerX - 1, minY: centerY - 4, maxY: centerY - 1 },
      { minX: centerX + 1, maxX: centerX + 4, minY: centerY - 4, maxY: centerY - 1 },
      { minX: centerX - 4, maxX: centerX - 1, minY: centerY + 1, maxY: centerY + 4 },
      { minX: centerX + 1, maxX: centerX + 4, minY: centerY + 1, maxY: centerY + 4 },
    ];
    
    items.forEach((item, index) => {
      let attempts = 0;
      let x, y;
      const zone = zones[index % zones.length];
      
      do {
        x = Math.floor(Math.random() * (zone.maxX - zone.minX + 1)) + zone.minX;
        y = Math.floor(Math.random() * (zone.maxY - zone.minY + 1)) + zone.minY;
        attempts++;
      } while (usedPositions.has(`${x},${y}`) && attempts < 20);
      
      usedPositions.add(`${x},${y}`);
      spawns.push({ ...item, gridX: x, gridY: y });
    });
    
    return spawns;
  }
  
  // Use spawnA zone from map data
  const { spawnA } = mapData.spawnZones;
  const itemSpawnPositions = pickRandomFromZone(spawnA.gridCells, items.length, usedPositions);
  
  items.forEach((item, index) => {
    if (itemSpawnPositions[index]) {
      const spawnedItem = {
        ...item,
        gridX: itemSpawnPositions[index].x,
        gridY: itemSpawnPositions[index].y
      };
      
      // Handle random quantity for ammunition/stackable items
      if (item.quantity && typeof item.quantity === 'object' && item.quantity.min && item.quantity.max) {
        spawnedItem.quantity = Math.floor(Math.random() * (item.quantity.max - item.quantity.min + 1)) + item.quantity.min;
      }
      
      spawns.push(spawnedItem);
    }
  });
  
  console.log('[TutorialEncounterData] Generated item spawns:', spawns.length, 'items');
  return spawns;
};

/**
 * Generate random enemy spawn positions from monsterZone
 * @param {Array} playerPositions - Already occupied player positions
 * @returns {Promise<Array>} Array of monster spawns with grid positions
 */
export const generateEnemySpawns = async (playerPositions = []) => {
  const mapData = await loadTutorialMapData();
  const { enemies } = TUTORIAL_ENCOUNTER;
  const count = Math.floor(Math.random() * (enemies.count.max - enemies.count.min + 1)) + enemies.count.min;
  const spawns = [];
  const usedPositions = new Set(playerPositions.map(p => `${p.x},${p.y}`));
  
  if (!mapData || !mapData.spawnZones || !mapData.spawnZones.monsterZone) {
    // Fallback to old circular spawning
    console.warn('[TutorialEncounterData] Using fallback enemy spawn logic');
    const { spawnZoneFallback } = enemies;
    
    for (let i = 0; i < count; i++) {
      const monsterType = enemies.pool[Math.floor(Math.random() * enemies.pool.length)];
      let attempts = 0;
      let x, y;
      
      do {
        const angle = Math.random() * 2 * Math.PI;
        const distance = 3 + Math.random() * (spawnZoneFallback.radius - 3);
        x = Math.round(spawnZoneFallback.centerX + Math.cos(angle) * distance);
        y = Math.round(spawnZoneFallback.centerY + Math.sin(angle) * distance);
        attempts++;
      } while (usedPositions.has(`${x},${y}`) && attempts < 30);
      
      usedPositions.add(`${x},${y}`);
      spawns.push({
        type: monsterType,
        gridX: x,
        gridY: y,
        id: `tutorial-enemy-${i}`
      });
    }
    
    return spawns;
  }
  
  // Use monsterZone from map data
  const { monsterZone } = mapData.spawnZones;
  const monsterSpawnPositions = pickRandomFromZone(monsterZone.gridCells, count, usedPositions);
  
  monsterSpawnPositions.forEach((pos, index) => {
    const monsterType = enemies.pool[Math.floor(Math.random() * enemies.pool.length)];
    spawns.push({
      type: monsterType,
      gridX: pos.x,
      gridY: pos.y,
      id: `tutorial-enemy-${index}`
    });
  });
  
  console.log('[TutorialEncounterData] Generated enemy spawns:', spawns.length, 'monsters');
  return spawns;
};

/**
 * Generate all spawns for the tutorial encounter
 * Ensures no duplicate positions across players, monsters, and items
 * @param {Array} selectedCharacters - Array of 4 selected characters with hudPosition
 * @returns {Promise<Object>} Object containing playerSpawns, enemySpawns, itemSpawns
 */
export const generateAllSpawns = async (selectedCharacters = []) => {
  // Generate player spawns first
  const playerSpawns = await generatePlayerSpawns(selectedCharacters);
  
  // Generate enemy spawns (avoiding player positions)
  const enemySpawns = await generateEnemySpawns(playerSpawns);
  
  // Generate item spawns (avoiding player and monster positions)
  const itemSpawns = await generateItemSpawns(playerSpawns, enemySpawns);
  
  return {
    playerSpawns,
    enemySpawns,
    itemSpawns
  };
};

// Tutorial steps for interactive walkthrough
export const TUTORIAL_STEPS = [
  {
    id: 'intro',
    type: 'cinematic',
    title: 'THE CULLING',
    text: 'The gates open. The crowd\'s roar fills the arena.\nYou are weaponless, but not helpless.\nSurvive.',
    duration: 5000,
    skippable: true
  },
  {
    id: 'skip-option',
    type: 'skip-choice',
    title: 'Tutorial',
    text: 'Would you like to learn the basics of combat?\\n\\nIf you skip, you\'ll receive 30 GP to buy starting equipment instead of the tutorial rewards (50 GP).\\n\\nTip: You can always access the main menu by long-pressing the ☰ button in your HUD.',
    requireAction: 'choice'
  },
  {
    id: 'initiative-roll',
    type: 'highlight',
    target: '.hud-tab-btn[data-tab="initiative"]',
    title: 'Roll for Initiative!',
    text: 'Combat begins! Click the Initiative tab (⚔️) to roll for turn order.\nThis determines who acts first in battle.',
    requireAction: 'initiative-or-next',
    highlightAll: true  // Center tooltip so it doesn't hide under HUD
  },
  {
    id: 'hud-intro',
    type: 'highlight',
    target: '.gauntlet-player-hud',
    title: 'Your HUD',
    text: 'This is your Player HUD. It shows your character info, health, and action tabs.',
    requireAction: 'click-or-next',
    highlightAll: true
  },
  {
    id: 'portrait',
    type: 'highlight',
    target: '.hud-character-info',
    title: 'Character Info',
    text: 'See your character name, class, health bar, and Armor Class here.\\nThe gold ring shows your character portrait.',
    requireAction: 'click-or-next',
    highlightAll: true  // Center tooltip so it doesn't hide under HUD
  },
  {
    id: 'menu-buttons',
    type: 'highlight',
    target: '.hud-header-controls',
    title: 'HUD Controls',
    text: '☰ Menu - Tap to toggle panels, LONG-PRESS to open main menu\\n✥ Move - Drag to reposition your HUD\\n— Minimize - Collapse your HUD\\n↔ Flip - Move HUD to opposite side',
    requireAction: 'click-or-next',
    highlightAll: true  // Center tooltip so it doesn't hide under HUD
  },
  {
    id: 'settings-button',
    type: 'highlight',
    target: '.hud-settings-btn',
    title: 'Settings ⚙',
    text: 'Click the cogwheel (⚙) to open Settings.\\n\\nHere you can customize your HUD appearance, change dice rolling mode, and adjust other preferences.',
    requireAction: 'click-or-next',
    highlightAll: true  // Center tooltip so it doesn't hide under HUD
  },
  {
    id: 'tabs-overview',
    type: 'highlight', 
    target: '.hud-tab-bar',
    title: 'Action Tabs',
    text: '💬 Chat - See combat log\\n⚔️ Initiative - Turn order\\n📊 Skills - Character abilities\\n🎒 Inventory - Items and equipment\\n🛡️ Equipment - Equipped gear\\n✨ Spells - Magic abilities\\n▶️ Actions - Combat moves',
    requireAction: 'click-or-next',
    highlightAll: true  // Center tooltip so it doesn't hide under HUD
  },
  {
    id: 'movement',
    type: 'highlight',
    target: '.game-board-container',
    title: 'Movement',
    text: 'Click highlighted tiles to move your character.\nCollect glowing weapons scattered on the arena floor!',
    requireAction: 'move-or-next',
    highlightAll: true  // Center tooltip so it doesn't hide under HUD
  },
  {
    id: 'items',
    type: 'info',
    title: 'Pick Up Items',
    text: 'Walk over glowing items to automatically pick them up.\nCheck your Inventory tab (🎒) to equip weapons and gear!',
    requireAction: 'click-or-next'
  },
  {
    id: 'combat',
    type: 'highlight',
    target: '.hud-tab-btn[data-tab="actions"]',
    title: 'Combat Actions',
    text: 'Click an enemy to target them, then use the Actions tab (▶️) to Attack!\nSpellcasters can use the Spells tab (✨) for magic.',
    requireAction: 'attack-or-next',
    highlightAll: true  // Center tooltip so it doesn't hide under HUD
  },
  {
    id: 'crowd-favor',
    type: 'highlight',
    target: '.crowd-favor-widget',
    title: 'Crowd Favor',
    text: 'Perform exciting actions to gain Crowd Favor!\nHigher favor means better rewards from the crowd.',
    requireAction: 'click-or-next',
    highlightAll: true  // Center tooltip so it doesn't hide under HUD
  },
  {
    id: 'begin',
    type: 'cinematic',
    title: 'FIGHT!',
    text: 'Defeat all enemies to survive the culling.\nGood luck, gladiator.',
    duration: 2000,
    skippable: false
  }
];

// Contextual tips that appear during combat
export const COMBAT_TIPS = {
  firstDamage: {
    title: 'Taking Damage!',
    text: 'Use potions from your Inventory tab to heal!',
    icon: '💊'
  },
  firstKill: {
    title: 'First Blood!',
    text: 'The crowd cheers! Keep fighting!',
    icon: '🎉'
  },
  lowHealth: {
    title: 'Health Low!',
    text: 'Drink a potion or be careful!',
    icon: '⚠️'
  },
  noWeapon: {
    title: 'No Weapon!',
    text: 'Pick up a weapon or use unarmed attacks.',
    icon: '👊'
  },
  spellcaster: {
    title: 'Spellcaster',
    text: 'Use your cantrips - they don\'t require weapons!',
    icon: '✨'
  }
};

export default TUTORIAL_ENCOUNTER;
