/**
 * Utility functions for loading and accessing item data from the 5e compendium
 */

// Cache for loaded compendium data
let compendiumCache = new Map();

// Cache for the combined loadAllItems result
let allItemsCache = null;
let allItemsLoading = null; // Promise to prevent parallel loading

/**
 * Load compendium data from JSON files
 * @param {string} source - The source to load from ('PHB', 'XPHB', etc.)
 * @returns {Promise<Object>} - Promise that resolves to the loaded data
 */
export async function loadCompendiumData(source) {
  const cacheKey = `compendium_${source}`;

  // Return cached data if available
  if (compendiumCache.has(cacheKey)) {
    return compendiumCache.get(cacheKey);
  }

  try {
    // Try to fetch from both PHB and XPHB directories
    const response = await fetch(`/assets/compendium/data/items/${source}/items.json`);
    const data = await response.json();

    // Cache the data
    compendiumCache.set(cacheKey, data);

    return data;
  } catch (error) {
    console.error(`Failed to load ${source} compendium data:`, error);
    return null;
  }
}

/**
 * Get item by name from compendium data
 * @param {string} itemName - The name of the item to find
 * @param {string} source - The source to search in ('PHB', 'XPHB', etc.)
 * @returns {Object|null} - The item object or null if not found
 */
export function getItemByName(itemName, source = 'XPHB') {
  const data = compendiumCache.get(`compendium_${source}`);

  if (!data || !data.item) {
    console.warn(`Compendium data not loaded for source: ${source}`);
    return null;
  }

  // Search for the item by name (case-insensitive)
  const items = data.item;
  const foundItem = items.find(item =>
    item.name.toLowerCase() === itemName.toLowerCase()
  );

  return foundItem || null;
}

/**
 * Get item by name and source (with source fallback)
 * @param {string} itemName - The name of the item to find
 * @param {string} preferredSource - Preferred source ('PHB', 'XPHB')
 * @returns {Object|null} - The item object or null if not found
 */
export function getItemByNameWithSource(itemName, preferredSource = 'XPHB') {
  // Try preferred source first
  let item = getItemByName(itemName, preferredSource);

  // Fallback to PHB if not found in XPHB
  if (!item && preferredSource !== 'PHB') {
    item = getItemByName(itemName, 'PHB');
  }

  return item;
}

/**
 * Create a proper item reference for character inventory
 * @param {Object} itemData - The compendium item data
 * @param {number} quantity - Quantity of the item (default: 1)
 * @returns {Object} - Item reference object
 */
export function createItemReference(itemData, quantity = 1) {
  if (!itemData) {
    console.warn('Invalid item data provided to createItemReference');
    return null;
  }

  // Normalize name and quantity (e.g., "Arrows (20)" -> name: "Arrows", quantity: 20)
  let name = itemData.name || 'Unknown Item';
  let finalQuantity = quantity;
  let itemWeight = itemData.weight || 0;

  // Pattern to match numbers in parentheses at the end of the name
  const quantityMatch = name.match(/^(.*?)\s*\((\d+)\)$/);
  if (quantityMatch) {
    name = quantityMatch[1].trim();
    // If the input quantity is 1 (default), use the quantity from the name
    if (finalQuantity === 1) {
      finalQuantity = parseInt(quantityMatch[2], 10);

      // If we extracted a quantity from the name, we should also adjust the weight
      // Compendium weight is usually for the whole bundle (e.g., 20 arrows = 1 lb)
      // Dividing by quantity gives the per-item weight for our stacking system.
      if (itemWeight > 0 && finalQuantity > 0) {
        itemWeight = itemWeight / finalQuantity;
      }
    }
  }

  return {
    id: `${name.toLowerCase().replace(/\s+/g, '-')}_${itemData.source?.toLowerCase() || 'xphb'}`,
    name: name,
    source: itemData.source || 'XPHB',
    quantity: finalQuantity,
    // Add essential properties for the item system
    type: itemData.type || 'unknown',
    rarity: itemData.rarity || 'none',
    value: itemData.value || 0,
    weight: itemWeight,
    // Weapon properties
    weaponCategory: itemData.weaponCategory,
    dmg1: itemData.dmg1,
    dmgType: itemData.dmgType,
    dmg2: itemData.dmg2,
    range: itemData.range,
    property: itemData.property || [],
    // Armor properties
    ac: itemData.ac,
    strength: itemData.strength,
    stealth: itemData.stealth || false,
    // Special properties
    entries: itemData.entries || [],
    // Focus properties
    scfType: itemData.scfType,
    // Tool properties
    entries: itemData.entries || [],
    // Container properties
    containerCapacity: itemData.containerCapacity || null,
    // Misc properties
    miscTags: itemData.miscTags || [],
    // Reference to original compendium data
    _compendiumData: itemData
  };
}

/**
 * Get starting equipment for a D&D 5e class
 * @param {string} className - The D&D class name
 * @returns {Array} - Array of starting equipment items
 */
export function getStartingEquipment(className) {
  // Starting equipment by class (simplified for common classes)
  const startingEquipment = {
    'Barbarian': [
      { name: 'Greataxe', quantity: 1 },
      { name: 'Handaxe', quantity: 2 },
      { name: 'Javelin', quantity: 4 },
      { name: 'Explorer\'s Pack', quantity: 1 },
      { name: 'Leather Armor', quantity: 1 },
      { name: 'Shield', quantity: 1 }
    ],
    'Bard': [
      { name: 'Rapier', quantity: 1 },
      { name: 'Lute', quantity: 1 },
      { name: 'Leather Armor', quantity: 1 },
      { name: 'Shortsword', quantity: 1 },
      { name: 'Explorer\'s Pack', quantity: 1 }
    ],
    'Cleric': [
      { name: 'Mace', quantity: 1 },
      { name: 'Scale Mail', quantity: 1 },
      { name: 'Shield', quantity: 1 },
      { name: 'Warhammer', quantity: 1 }
    ],
    'Druid': [
      { name: 'Leather Armor', quantity: 1 },
      { name: 'Shield', quantity: 1 },
      { name: 'Scimitar', quantity: 1 },
      { name: 'Explorer\'s Pack', quantity: 1 }
    ],
    'Fighter': [
      { name: 'Chain Mail', quantity: 1 },
      { name: 'Longbow', quantity: 1 },
      { name: 'Shield', quantity: 1 }
    ],
    'Monk': [
      { name: 'Quarterstaff', quantity: 1 },
      { name: 'Explorer\'s Pack', quantity: 1 }
    ],
    'Paladin': [
      { name: 'Longsword', quantity: 1 },
      { name: 'Shield', quantity: 1 },
      { name: 'Plate Armor', quantity: 1 },
      { name: 'Warhammer', quantity: 1 }
    ],
    'Ranger': [
      { name: 'Longbow', quantity: 1 },
      { name: 'Shortsword', quantity: 2 },
      { name: 'Leather Armor', quantity: 1 },
      { name: 'Explorer\'s Pack', quantity: 1 }
    ],
    'Rogue': [
      { name: 'Rapier', quantity: 1 },
      { name: 'Leather Armor', quantity: 1 },
      { name: 'Shortbow', quantity: 1 },
      { name: 'Shortsword', quantity: 1 },
      { name: 'Explorer\'s Pack', quantity: 1 },
      { name: 'Leather Armor', quantity: 1 },
      { name: 'Thieves\' Tools', quantity: 1 },
      { name: 'Shortsword', quantity: 1 }
    ],
    'Sorcerer': [
      { name: 'Dagger', quantity: 2 },
      { name: 'Quarterstaff', quantity: 1 },
      { name: 'Component Pouch', quantity: 1 },
      { name: 'Explorer\'s Pack', quantity: 1 }
    ],
    'Warlock': [
      { name: 'Dagger', quantity: 1 },
      { name: 'Quarterstaff', quantity: 1 },
      { name: 'Component Pouch', quantity: 1 },
      { name: 'Explorer\'s Pack', quantity: 1 }
    ]
  };

  return startingEquipment[className] || [];
}

/**
 * Load all items from all available compendium sources
 * @returns {Promise<Array>} - Promise that resolves to an array of all items
 */
export async function loadAllItems() {
  // Return cached result if available
  if (allItemsCache !== null) {
    return allItemsCache;
  }

  // If already loading, wait for that promise to resolve
  if (allItemsLoading !== null) {
    return allItemsLoading;
  }

  // Start loading and cache the promise
  allItemsLoading = loadAllItemsInternal();

  try {
    allItemsCache = await allItemsLoading;
    return allItemsCache;
  } finally {
    allItemsLoading = null;
  }
}

/**
 * Internal function to load all items (called only once)
 */
async function loadAllItemsInternal() {
  const allItems = [];

  // Core D&D 5e sources that are verified to have items.json files
  const sources = [
    // Core Books
    'PHB',     // Player's Handbook - Core items
    'XPHB',    // Eberron: Rising from the Last War - Eberron items
    'DMG',     // Dungeon Master's Guide - Magic items
    'MM',      // Monster Manual - Some monster equipment/items

    // Major Supplements
    'TCE',     // Tasha's Cauldron of Everything - New items/subclasses
    'XGE',     // Xanathar's Guide to Everything - New items/subclasses
    'SCAG',    // Sword Coast Adventurer's Guide - Regional items

    // Critical Role & Acquisitions Incorporated (AI content is in BMT)
    'BMT',     // Book of Many Things (contains AI content: 23 items)
    'CRCotN',  // Critical Role: Call of the Netherdeep - Adventure items
    'PaBTSO',  // Phandelver's Below: The Missing Appendix
    'EGW',     // Explorer's Guide to Wildemount

    // Adventure Modules
    'CoS',     // Curse of Strahd - Adventure items
    'SKT',     // Storm King's Thunder - Adventure items
    'LMoP',    // Lost Mine of Phandelver - Adventure items
    'OotA',    // Out of the Abyss - Adventure items
    'CoA',     // Princes of the Apocalypse - Adventure items
    'HotDQ',    // Hoard of the Dragon Queen - Adventure items
    'RoT',     // Rise of Tiamat - Adventure items
    'PotA',    // Princes of the Apocalypse - Adventure items
    'TTP',     // Tales from the Yawning Portal - Collection items
    'ToA',     // Tomb of Annihilation - Adventure items
    'WDH',     // Waterdeep: Dungeon of the Mad Mage - Adventure items
    'WDMM',    // Waterdeep: Dragon Heist - Adventure items
    'WBtW',    // Waterdeep: Dragon Heist - Adventure items
    'DitLCoT', // Dungeon of the Mad Mage - Adventure items
    'VEoR',    // Vecna: Eve of Ruin - Adventure items
    'IDRotF',  // Icewind Dale: Rime of the Frostmaiden - Adventure items

    // Setting Books
    'GGR',     // Guildmasters' Guide to Ravnica - Setting items
    'ERLW',    // Explorer's Guide to Wildemount - Setting items
    'VRGR',    // Van Richten's Guide to Ravenloft - Horror items
    'MTF',     // Mythic Odysseys of Theros - Setting items
    'SDW',     // Strixhaven: A Curriculum of Chaos - Setting items
    'SatO',    // Saltmarsh
    'FTD',     // Fizban's Treasury of Dragons - Dragon items
    'BGG',     // Bigby Presents: Glory of the Giants - Giant items
    'EET',     // Eberron: Exploring Eberron - Setting items

    // Recent Releases
    'CM',      // Candlekeep Mysteries
    'DSotDQ',  // Descent into the Lost Caverns of the Underdark
    // 'HftT',    // The Hand of Vecna (no items.json file)
    'HotB',    // Hunt for the Thessalhydra
    // 'JttRC',    // Journeys through the Radiant Citadel (no items.json file)
    // 'LLK',     // Locathah Rising (no items.json file)
    // 'QftIS',   // Quests from the Infinite Stairway (no items.json file)
    // 'TDCSR',   // The Dragon Citadel: Shadow over Rathmore (no items.json file)
    'UtHftLH', // Under the Dark Moon
    'VGM',     // Volo's Guide to Monsters (additional)
    'WttHC',    // Waterdeep: The Heist
    'RoTOS',   // Rise of Tiamat: One Shot
    'RMBRE',   // Radiant Citadel Revisited

    // One-Shots & Special Content
    'OGA',     // One Grump Above
    'NRH-AT',  // Netheril: Apprentice's Tale
    'NRH-TLT', // Netheril: The Lost Tales
    'IMR',     // Infernal Machine Rebuild
    'GoS',     // Ghosts of Saltmarsh
    'TftYP',   // Tales from the Yawning Portal (separate from TTP)
    'XDMG',    // Xanathar's Guide to Everything (DMG)
    'XMM',     // Xanathar's Guide to Everything (Monsters)
    'XMtS',    // Xanathar's Guide to Everything (Spells)

    // Campaign Settings & Legacy
    'AAG',     // Acquisitions Incorporated: Book of
    'AitFR-AVT', // Aurora's Whole Realms: Vanrakard
    'AitFR-THP', // Aurora's Whole Realms: The Pirate's
    'AZfyT',   // A-Z Fantasy Tales
    'BAM',     // Bigby's Hand
    'BGDIA',   // Baldur's Gate: Descent into Avernus
    'DC',      // Divine Contention
    'HAT-LMI', // Hearth & Home: Little Magic Items
    'KftGV',   // Kingdoms from the Gray Vale
    'LoX',     // Lost Odyssey
    'MCV2DC',  // Monster Card Variant: Deck

    // UA & Playtest
    'SCC',     // Strixhaven: Curriculum of Chaos
    'MOT',     // Mordenkainen's Tome of Foes
    // 'MPMM',    // Mordenkainen Presents: Monsters of the Multiverse (no items.json file)

    // Only include sources that actually have items.json files
    'PSX'      // Plane Shift: Innistrad (verified - has 50 items)
  ];

  for (const source of sources) {
    try {
      const data = await loadCompendiumData(source);
      if (data && data.item && Array.isArray(data.item)) {
        // Add source information to each item if not present
        const itemsWithSource = data.item.map(item => ({
          ...item,
          source: item.source || source
        }));
        console.log(`Loaded ${itemsWithSource.length} items from ${source}`);
        allItems.push(...itemsWithSource);
      } else {
        console.log(`No items found in ${source}`);
      }
    } catch (error) {
      console.warn(`Failed to load items from source ${source}:`, error);
    }
  }

  console.log(`Total items before deduplication: ${allItems.length}`);

  // Remove duplicates based on name (keeping the first occurrence from highest priority source)
  const uniqueItems = allItems.filter((item, index, self) =>
    index === self.findIndex((t) => t.name.toLowerCase() === item.name.toLowerCase())
  );

  console.log(`Total unique items after deduplication: ${uniqueItems.length}`);
  console.log(`Expected ~6000 items, loaded ${uniqueItems.length} items. Missing ${6000 - uniqueItems.length} items.`);
  return uniqueItems;
}
