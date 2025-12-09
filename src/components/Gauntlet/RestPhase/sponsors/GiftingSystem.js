/**
 * GiftingSystem.js - Gift Value Calculation and Gift Response System
 * 
 * Handles the calculation of gift values for faction sponsors and
 * generates appropriate dialogue responses based on gift quality.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// GIFT VALUE CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

export const GIFT_VALUES = {
  // By item rarity (magic items)
  rarity: {
    common: 2,
    uncommon: 5,
    rare: 10,
    veryRare: 20,
    legendary: 50
  },
  
  // Treasure (by gold value)
  treasure: {
    perGold: 25,    // 1 standing per 25 gp value
    gems: 1.2,      // Gems get 20% bonus
    art: 1.1,       // Art objects get 10% bonus
    coins: 0.8      // Raw coins are less impressive
  },
  
  // Special item bonuses
  special: {
    'faction_token': 5,        // Tokens from rival factions
    'arena_trophy': 8,         // Trophies from defeated bosses
    'ancient_relic': 15,       // Rare finds from exploration
    'monster_part': 3,         // Monster drops
    'legendary_weapon': 25,    // Legendary items
    'unique_artifact': 30      // One-of-a-kind items
  },
  
  // Category multipliers based on faction preferences
  factionPreferences: {
    xilraen: {
      poison: 1.5,
      shadow: 1.5,
      dagger: 1.2,
      cloak: 1.2,
      spider: 2.0
    },
    zauvirr: {
      weapon: 1.3,
      armor: 1.3,
      jewelry: 1.5,
      perfection: 1.5
    },
    emberbrand: {
      fire: 1.5,
      weapon: 1.3,
      trophy: 1.5,
      honorable: 1.3
    },
    gloomforged: {
      metal: 1.2,
      tool: 1.3,
      rare_material: 1.5,
      coin: 1.2  // They like money more than others
    },
    deepbloom: {
      nature: 1.5,
      plant: 1.5,
      healing: 1.3,
      organic: 1.2
    },
    obsidian: {
      necrotic: 1.5,
      death: 1.5,
      skull: 1.5,
      undead: 1.3
    },
    crystal: {
      psionic: 1.5,
      crystal: 1.5,
      mind: 1.3,
      gem: 1.3
    },
    veins: {
      earth: 1.5,
      stone: 1.5,
      metal: 1.3,
      gem: 1.2
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// GIFT RESPONSES
// ═══════════════════════════════════════════════════════════════════════════════

export const GIFT_RESPONSES = {
  rejected: [
    "This? You insult me with... mundane garbage?",
    "Do I look like a merchant? Take this worthless trinket away.",
    "A broken weapon? Is this a joke?",
    "You bring me refuse from the arena floor?",
    "This is beneath our notice. Try again."
  ],
  
  poor: [ // 1-3 standing
    "A modest offering. Noted.",
    "Hmm. It will do... barely.",
    "The gesture is... acknowledged.",
    "Not impressive, but not insulting either.",
    "We accept this... modest tribute."
  ],
  
  adequate: [ // 4-7 standing
    "Acceptable. You understand the game.",
    "A worthy tribute. Our ledger reflects your generosity.",
    "You have taste. Perhaps there's hope for you.",
    "This pleases us. Continue in this manner.",
    "A respectable offering. Well done."
  ],
  
  impressive: [ // 8-12 standing
    "Now THIS is a gift befitting our house!",
    "Excellent! You climb higher in our esteem.",
    "Such generosity deserves recognition. You have it.",
    "A gift worthy of champions!",
    "You honor us with this tribute."
  ],
  
  magnificent: [ // 13+ standing
    "MAGNIFICENT! You honor us beyond measure!",
    "A kingly gift! Our house is in your debt.",
    "Few have offered such tribute. You will not be forgotten.",
    "This... this is extraordinary. You have our deepest gratitude.",
    "By the powers we serve, this is a treasure worthy of legends!"
  ]
};

// Faction-specific gift responses
export const FACTION_GIFT_RESPONSES = {
  xilraen: {
    magnificent: [
      "Lolth herself would approve of such a gift. House Xil'raen remembers this.",
      "The shadows themselves seem pleased with your offering.",
      "A gift worthy of the Spider Queen's favor. You rise in our web."
    ],
    impressive: [
      "Cunning and generous. A rare combination. House Xil'raen is pleased.",
      "You understand the value of tribute. The shadows favor you."
    ]
  },
  emberbrand: {
    magnificent: [
      "By the eternal flame! This is a gift of TRUE honor!",
      "Your generosity burns as bright as our forges. The Legion salutes you!",
      "A warrior's gift, given with warrior's honor. We are moved."
    ],
    impressive: [
      "An honorable tribute! The flames of our respect burn brighter.",
      "You give as a true warrior gives - with pride and purpose."
    ]
  },
  gloomforged: {
    magnificent: [
      "Now THAT'S what I call an investment! You've got good business sense.",
      "Top-tier merchandise! Our partnership just got a lot more profitable.",
      "Premium goods! Consider yourself a preferred customer from now on."
    ],
    impressive: [
      "Quality merchandise! Your credit with us just went up significantly.",
      "Good trade goods. You know how to do business."
    ]
  },
  deepbloom: {
    magnificent: [
      "The cycle of generosity continues... your gift brings growth to all.",
      "The spores whisper of your kindness. You are part of the bloom now.",
      "Such organic beauty... the Consortium welcomes you as kin."
    ],
    impressive: [
      "A gift in harmony with nature. The Deep Bloom remembers.",
      "You understand the cycle. Give and receive. Grow and thrive."
    ]
  },
  obsidian: {
    magnificent: [
      "A sacrifice worthy of the void! The Choir will sing your praises.",
      "Death itself seems pleased with this offering. You understand us.",
      "This will fuel our rituals for many cycles. The darkness thanks you."
    ],
    impressive: [
      "A worthy offering to entropy. The Choir acknowledges you.",
      "You understand the value of surrender. This pleases us."
    ]
  },
  crystal: {
    magnificent: [
      "Fascinating... your gift reveals a surprisingly sophisticated mind.",
      "Even we are impressed. And we are not easily impressed.",
      "A gift worthy of the Crystal Court itself. You have earned our attention."
    ],
    impressive: [
      "Adequate. Perhaps there is more to you than we initially calculated.",
      "Your offering shows... promise. We will remember this."
    ]
  },
  veins: {
    magnificent: [
      "Like a vein of precious ore... your gift enriches us deeply.",
      "The earth itself seems to approve. You have the patience of stone.",
      "A gift that will endure. As will our gratitude."
    ],
    impressive: [
      "Solid. Dependable. Like good stone. We are pleased.",
      "You give as the mountain gives - generously and without pretense."
    ]
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// GIFT VALUE CALCULATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Calculate the standing value of a gift item
 * @param {Object} item - The item being gifted
 * @param {string} factionId - The faction receiving the gift
 * @returns {number} The standing value of the gift
 */
export const calculateGiftValue = (item, factionId = null) => {
  if (!item) return 0;
  
  let baseValue = 0;
  
  // Magic items by rarity
  if (item.rarity && item.type !== 'mundane') {
    const rarityKey = item.rarity.toLowerCase().replace(/[\s-]/g, '');
    baseValue = GIFT_VALUES.rarity[rarityKey] || GIFT_VALUES.rarity.common;
  }
  // Treasure items
  else if (item.type === 'treasure' || item.type === 'gem' || item.type === 'art') {
    const goldValue = item.value || item.price || 0;
    baseValue = Math.floor(goldValue / GIFT_VALUES.treasure.perGold);
    
    // Apply type multiplier
    if (item.type === 'gem') {
      baseValue = Math.floor(baseValue * GIFT_VALUES.treasure.gems);
    } else if (item.type === 'art') {
      baseValue = Math.floor(baseValue * GIFT_VALUES.treasure.art);
    }
  }
  // Gold coins
  else if (item.type === 'gold' || item.type === 'coins') {
    const goldValue = item.value || item.amount || 0;
    baseValue = Math.floor((goldValue / GIFT_VALUES.treasure.perGold) * GIFT_VALUES.treasure.coins);
  }
  // Special items
  else if (item.specialType && GIFT_VALUES.special[item.specialType]) {
    baseValue = GIFT_VALUES.special[item.specialType];
  }
  // Items with explicit gift value
  else if (item.giftValue) {
    baseValue = item.giftValue;
  }
  // Fallback: calculate from gold value
  else if (item.value || item.price) {
    const goldValue = item.value || item.price;
    baseValue = Math.floor(goldValue / GIFT_VALUES.treasure.perGold);
  }
  
  // Apply faction preference multipliers
  if (factionId && GIFT_VALUES.factionPreferences[factionId]) {
    const preferences = GIFT_VALUES.factionPreferences[factionId];
    const itemTags = getItemTags(item);
    
    let maxMultiplier = 1.0;
    for (const tag of itemTags) {
      if (preferences[tag] && preferences[tag] > maxMultiplier) {
        maxMultiplier = preferences[tag];
      }
    }
    
    baseValue = Math.floor(baseValue * maxMultiplier);
  }
  
  // Minimum value of 0, maximum of 50
  return Math.min(50, Math.max(0, baseValue));
};

/**
 * Get tags for an item to match faction preferences
 * @param {Object} item - The item to tag
 * @returns {string[]} Array of tags
 */
const getItemTags = (item) => {
  const tags = [];
  
  // Type-based tags
  if (item.type) tags.push(item.type.toLowerCase());
  
  // Name-based tags
  if (item.name) {
    const nameLower = item.name.toLowerCase();
    
    // Weapon types
    if (nameLower.includes('dagger')) tags.push('dagger');
    if (nameLower.includes('sword')) tags.push('weapon');
    if (nameLower.includes('axe')) tags.push('weapon');
    if (nameLower.includes('bow')) tags.push('weapon');
    
    // Material types
    if (nameLower.includes('gold') || nameLower.includes('silver')) tags.push('metal');
    if (nameLower.includes('crystal')) tags.push('crystal');
    if (nameLower.includes('gem') || nameLower.includes('ruby') || nameLower.includes('emerald')) tags.push('gem');
    if (nameLower.includes('stone') || nameLower.includes('rock')) tags.push('stone');
    
    // Element types
    if (nameLower.includes('fire') || nameLower.includes('flame') || nameLower.includes('ember')) tags.push('fire');
    if (nameLower.includes('poison') || nameLower.includes('venom')) tags.push('poison');
    if (nameLower.includes('shadow') || nameLower.includes('dark')) tags.push('shadow');
    if (nameLower.includes('nature') || nameLower.includes('plant') || nameLower.includes('bloom')) tags.push('nature');
    if (nameLower.includes('death') || nameLower.includes('necrotic')) tags.push('death');
    if (nameLower.includes('mind') || nameLower.includes('psionic') || nameLower.includes('psychic')) tags.push('psionic');
    if (nameLower.includes('earth') || nameLower.includes('stone') || nameLower.includes('mountain')) tags.push('earth');
    
    // Other types
    if (nameLower.includes('cloak') || nameLower.includes('robe')) tags.push('cloak');
    if (nameLower.includes('armor') || nameLower.includes('shield')) tags.push('armor');
    if (nameLower.includes('trophy') || nameLower.includes('head') || nameLower.includes('skull')) tags.push('trophy');
    if (nameLower.includes('spider') || nameLower.includes('web')) tags.push('spider');
    if (nameLower.includes('healing') || nameLower.includes('potion')) tags.push('healing');
    if (nameLower.includes('tool') || nameLower.includes('kit')) tags.push('tool');
  }
  
  // Damage type tags
  if (item.damageType) {
    tags.push(item.damageType.toLowerCase());
  }
  
  // Custom tags from item
  if (item.tags && Array.isArray(item.tags)) {
    tags.push(...item.tags.map(t => t.toLowerCase()));
  }
  
  return [...new Set(tags)]; // Remove duplicates
};

/**
 * Check if an item can be gifted to a sponsor
 * @param {Object} item - The item to check
 * @returns {boolean} Whether the item can be gifted
 */
export const isGiftable = (item) => {
  if (!item) return false;
  
  // Can't gift equipped items
  if (item.equipped) return false;
  
  // Can't gift quest items
  if (item.quest || item.isQuestItem) return false;
  
  // Can't gift bound items
  if (item.bound || item.soulbound) return false;
  
  // Must have some gift value
  return calculateGiftValue(item) > 0;
};

/**
 * Get the appropriate gift response based on standing gained
 * @param {number} standingGain - The amount of standing gained
 * @param {string} factionId - The faction receiving the gift (optional)
 * @returns {string} The response text
 */
export const getGiftResponse = (standingGain, factionId = null) => {
  // Determine response category
  let category;
  if (standingGain <= 0) category = 'rejected';
  else if (standingGain <= 3) category = 'poor';
  else if (standingGain <= 7) category = 'adequate';
  else if (standingGain <= 12) category = 'impressive';
  else category = 'magnificent';
  
  // Try faction-specific responses first for impressive/magnificent gifts
  if (factionId && FACTION_GIFT_RESPONSES[factionId]) {
    const factionResponses = FACTION_GIFT_RESPONSES[factionId][category];
    if (factionResponses && factionResponses.length > 0) {
      return randomChoice(factionResponses);
    }
  }
  
  // Fall back to generic responses
  return randomChoice(GIFT_RESPONSES[category]);
};

/**
 * Get the category label for a standing gain amount
 * @param {number} standingGain - The amount of standing gained
 * @returns {string} The category label
 */
export const getGiftCategory = (standingGain) => {
  if (standingGain <= 0) return 'rejected';
  if (standingGain <= 3) return 'poor';
  if (standingGain <= 7) return 'adequate';
  if (standingGain <= 12) return 'impressive';
  return 'magnificent';
};

/**
 * Get the color for a gift category
 * @param {string} category - The gift category
 * @returns {string} CSS color value
 */
export const getGiftCategoryColor = (category) => {
  switch (category) {
    case 'rejected': return '#dc143c';
    case 'poor': return '#808080';
    case 'adequate': return '#4169e1';
    case 'impressive': return '#9b59b6';
    case 'magnificent': return '#ffd700';
    default: return '#808080';
  }
};

/**
 * Filter giftable items from an inventory
 * @param {Object[]} inventory - Array of items
 * @returns {Object[]} Array of giftable items with calculated values
 */
export const getGiftableItems = (inventory, factionId = null) => {
  if (!inventory || !Array.isArray(inventory)) return [];
  
  return inventory
    .filter(isGiftable)
    .map(item => ({
      ...item,
      giftValue: calculateGiftValue(item, factionId),
      giftCategory: getGiftCategory(calculateGiftValue(item, factionId))
    }))
    .sort((a, b) => b.giftValue - a.giftValue); // Sort by value descending
};

/**
 * Random choice from array
 */
const randomChoice = (array) => {
  return array[Math.floor(Math.random() * array.length)];
};

// ═══════════════════════════════════════════════════════════════════════════════
// GIFT PREVIEW UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get a preview description of what gifting an item would do
 * @param {Object} item - The item to gift
 * @param {string} factionId - The faction to gift to
 * @returns {Object} Preview information
 */
export const getGiftPreview = (item, factionId) => {
  const value = calculateGiftValue(item, factionId);
  const category = getGiftCategory(value);
  const color = getGiftCategoryColor(category);
  
  return {
    item,
    factionId,
    standingGain: value,
    category,
    color,
    description: getGiftPreviewDescription(category, value)
  };
};

/**
 * Get a description of the expected reaction
 * @param {string} category - Gift category
 * @param {number} value - Standing value
 * @returns {string} Preview description
 */
const getGiftPreviewDescription = (category, value) => {
  switch (category) {
    case 'rejected':
      return 'This item has no value as a gift.';
    case 'poor':
      return `A modest gift. (+${value} standing)`;
    case 'adequate':
      return `A respectable gift. (+${value} standing)`;
    case 'impressive':
      return `An impressive gift! (+${value} standing)`;
    case 'magnificent':
      return `A magnificent gift! (+${value} standing)`;
    default:
      return `Gift value: +${value} standing`;
  }
};

export default {
  GIFT_VALUES,
  GIFT_RESPONSES,
  FACTION_GIFT_RESPONSES,
  calculateGiftValue,
  isGiftable,
  getGiftResponse,
  getGiftCategory,
  getGiftCategoryColor,
  getGiftableItems,
  getGiftPreview
};
