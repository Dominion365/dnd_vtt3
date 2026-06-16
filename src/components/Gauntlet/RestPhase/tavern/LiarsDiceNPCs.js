/**
 * LiarsDiceNPCs.js - NPC Characters and AI for Liar's Dice
 * 
 * Contains a pool of in-world tavern characters and AI logic for
 * making bidding decisions during the game.
 */

// ============================================================================
// NPC CHARACTER POOL
// ============================================================================

export const NPC_POOL = [
  {
    id: 'grimbold',
    name: 'Grimbold the Unlucky',
    race: 'Dwarf',
    description: 'A grumpy dwarf who always claims to have the best roll',
    avatar: '🧔',
    personality: 'boastful',
    difficulty: 'easy',
    catchphrases: [
      "By me beard, that's a fine roll!",
      "Ha! You'll never beat a dwarf at dice!",
      "I've got stones better than gold here!"
    ]
  },
  {
    id: 'slippery_sal',
    name: 'Slippery Sal',
    race: 'Halfling',
    description: 'A halfling gambler with a suspicious smile',
    avatar: '🤵',
    personality: 'sly',
    difficulty: 'medium',
    catchphrases: [
      "Now, now... let's not be hasty.",
      "I've got a good feeling about this one.",
      "Trust me, I know what I'm doing."
    ]
  },
  {
    id: 'one_eyed_oreg',
    name: 'One-Eyed Oreg',
    race: 'Half-Orc',
    description: 'A half-orc who lost his eye in a betting dispute',
    avatar: '👹',
    personality: 'aggressive',
    difficulty: 'medium',
    catchphrases: [
      "LIAR! I can smell your bluff!",
      "You dare challenge Oreg?!",
      "My one eye sees all your tricks!"
    ]
  },
  {
    id: 'mira',
    name: 'Mira the Mathematician',
    race: 'Gnome',
    description: 'A gnome who overthinks everything with probability',
    avatar: '🧙‍♀️',
    personality: 'analytical',
    difficulty: 'hard',
    catchphrases: [
      "Statistically speaking, that's improbable...",
      "The odds are 73.2% in my favor.",
      "Let me calculate... hmm, interesting."
    ]
  },
  {
    id: 'drunk_darius',
    name: 'Drunk Darius',
    race: 'Human',
    description: 'A human who forgets his own bids',
    avatar: '🍺',
    personality: 'chaotic',
    difficulty: 'easy',
    catchphrases: [
      "*hic* Was it my turn?",
      "I'll raise to... wait, what was the bid?",
      "These dice keep moving on me!"
    ]
  },
  {
    id: 'whiskers',
    name: 'Whiskers McGee',
    race: 'Tabaxi',
    description: 'A tabaxi with far too much confidence',
    avatar: '🐱',
    personality: 'confident',
    difficulty: 'medium',
    catchphrases: [
      "Luck favors the bold, friend.",
      "I've never lost at dice. Well, rarely.",
      "My whiskers are tingling with victory!"
    ]
  },
  {
    id: 'baroness',
    name: 'Baroness Bluffington',
    race: 'Human',
    description: 'A human noble who cheats poorly',
    avatar: '👸',
    personality: 'pompous',
    difficulty: 'easy',
    catchphrases: [
      "A lady never reveals her dice!",
      "I simply cannot lose to commoners.",
      "*adjusts monocle* How vulgar."
    ]
  },
  {
    id: 'trixie',
    name: 'Trixie Tumblefoot',
    race: 'Halfling',
    description: 'A halfling with loaded dice... allegedly',
    avatar: '🎭',
    personality: 'mischievous',
    difficulty: 'hard',
    catchphrases: [
      "Oops! How did those get there?",
      "Lady Luck and I are old friends.",
      "Would I cheat? Never!"
    ]
  },
  {
    id: 'stone_face',
    name: 'Stone Face Grundy',
    race: 'Goliath',
    description: 'A goliath with an unreadable expression',
    avatar: '🗿',
    personality: 'stoic',
    difficulty: 'hard',
    catchphrases: [
      "...",
      "*stares intensely*",
      "I bid."
    ]
  },
  {
    id: 'lucky_lou',
    name: 'Lucky Lou',
    race: 'Human',
    description: 'A suspiciously lucky human with a four-leaf clover',
    avatar: '🍀',
    personality: 'lucky',
    difficulty: 'medium',
    catchphrases: [
      "Fortune smiles upon me!",
      "My lucky charm never fails!",
      "What can I say? I was born lucky!"
    ]
  }
];

// ============================================================================
// AI DECISION MAKING
// ============================================================================

/**
 * Difficulty settings affect AI decision making
 */
const DIFFICULTY_SETTINGS = {
  easy: {
    bluffThreshold: 0.85,    // Very high - easily fooled
    aggressiveness: 0.3,     // Rarely raises high
    spotOnChance: 0.05,      // Rarely calls spot-on
    mistakeChance: 0.2,      // Sometimes makes bad calls
    bidVariance: 0.3         // Conservative bids
  },
  medium: {
    bluffThreshold: 0.65,    // Moderate - reasonable judgment
    aggressiveness: 0.5,     // Balanced raises
    spotOnChance: 0.1,       // Occasionally calls spot-on
    mistakeChance: 0.1,      // Occasional mistakes
    bidVariance: 0.5         // Moderate bids
  },
  hard: {
    bluffThreshold: 0.45,    // Low - sees through bluffs
    aggressiveness: 0.7,     // Aggressive raises
    spotOnChance: 0.15,      // More likely to call spot-on
    mistakeChance: 0.02,     // Rarely makes mistakes
    bidVariance: 0.7         // Aggressive bids
  }
};

/**
 * Count how many dice match a specific value in the NPC's hand
 */
export const countOwnDice = (dice, faceValue) => {
  return dice.filter(d => d === faceValue || d === 1).length; // 1s are wild
};

/**
 * Estimate the total number of a face value across all players
 */
export const estimateTotalDice = (faceValue, totalDice, ownDice) => {
  const ownCount = countOwnDice(ownDice, faceValue);
  const unknownDice = totalDice - ownDice.length;
  
  // Average probability of any die being a specific value or wild (1)
  // P(value) + P(1) = 1/6 + 1/6 = 2/6 = 1/3
  const expectedFromOthers = unknownDice * (2 / 6);
  
  return ownCount + expectedFromOthers;
};

/**
 * Calculate probability that a bid is truthful
 */
export const calculateBidProbability = (bid, totalDice, ownDice) => {
  const ownCount = countOwnDice(ownDice, bid.faceValue);
  const unknownDice = totalDice - ownDice.length;
  const needed = Math.max(0, bid.quantity - ownCount);
  
  if (needed === 0) return 1; // We have enough ourselves
  if (needed > unknownDice) return 0; // Impossible
  
  // Simplified probability calculation using binomial approximation
  const p = 2 / 6; // Probability of matching (value or wild)
  const mean = unknownDice * p;
  const variance = unknownDice * p * (1 - p);
  const stdDev = Math.sqrt(variance);
  
  // Z-score for the needed count
  const z = (needed - mean) / stdDev;
  
  // Approximate probability using normal distribution
  // This is a simplified calculation
  const probability = 1 - normalCDF(z);
  
  return Math.max(0, Math.min(1, probability));
};

/**
 * Simplified normal CDF approximation
 */
const normalCDF = (z) => {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  
  const sign = z < 0 ? -1 : 1;
  z = Math.abs(z) / Math.sqrt(2);
  
  const t = 1.0 / (1.0 + p * z);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);
  
  return 0.5 * (1.0 + sign * y);
};

/**
 * Generate a safe bid for the NPC
 */
export const generateSafeBid = (currentBid, ownDice, totalDice, difficulty) => {
  const settings = DIFFICULTY_SETTINGS[difficulty] || DIFFICULTY_SETTINGS.medium;
  
  // If no current bid, start conservatively
  if (!currentBid) {
    const bestValue = findBestValue(ownDice);
    const ownCount = countOwnDice(ownDice, bestValue);
    const bidQuantity = Math.max(1, Math.floor(ownCount + Math.random() * settings.bidVariance * 2));
    return { quantity: bidQuantity, faceValue: bestValue };
  }
  
  // Options: raise quantity OR raise face value
  const options = [];
  
  // Option 1: Same quantity, higher face value
  if (currentBid.faceValue < 6) {
    for (let face = currentBid.faceValue + 1; face <= 6; face++) {
      const estimate = estimateTotalDice(face, totalDice, ownDice);
      const buffer = estimate - currentBid.quantity;
      if (buffer > -1 * settings.aggressiveness) {
        options.push({ quantity: currentBid.quantity, faceValue: face, safety: buffer });
      }
    }
  }
  
  // Option 2: Higher quantity
  for (let qty = currentBid.quantity + 1; qty <= totalDice; qty++) {
    for (let face = 1; face <= 6; face++) {
      // Higher quantity with any face value is valid
      const estimate = estimateTotalDice(face, totalDice, ownDice);
      const buffer = estimate - qty;
      if (buffer > -2 * settings.aggressiveness) {
        options.push({ quantity: qty, faceValue: face, safety: buffer });
      }
    }
  }
  
  if (options.length === 0) {
    // No safe options, make a desperate bid
    if (currentBid.faceValue < 6) {
      return { quantity: currentBid.quantity, faceValue: currentBid.faceValue + 1 };
    }
    return { quantity: currentBid.quantity + 1, faceValue: Math.floor(Math.random() * 6) + 1 };
  }
  
  // Sort by safety and pick one of the safer options
  options.sort((a, b) => b.safety - a.safety);
  const topOptions = options.slice(0, Math.min(3, options.length));
  const chosen = topOptions[Math.floor(Math.random() * topOptions.length)];
  
  return { quantity: chosen.quantity, faceValue: chosen.faceValue };
};

/**
 * Find the best face value to bid based on own dice
 */
const findBestValue = (dice) => {
  const counts = [0, 0, 0, 0, 0, 0, 0]; // Index 0 unused
  dice.forEach(d => counts[d]++);
  
  // Find the value with the most dice (excluding 1s which are wild)
  let best = 2;
  let bestCount = counts[2] + counts[1]; // Include wilds
  
  for (let v = 3; v <= 6; v++) {
    const count = counts[v] + counts[1];
    if (count >= bestCount) {
      best = v;
      bestCount = count;
    }
  }
  
  return best;
};

/**
 * Main NPC decision function
 */
export const getNPCDecision = (npc, currentBid, ownDice, totalDice, enableSpotOn = true) => {
  const difficulty = npc.difficulty || 'medium';
  const settings = DIFFICULTY_SETTINGS[difficulty];
  
  // Add some randomness for personality
  const personalityMod = getPersonalityModifier(npc.personality);
  
  // Check if this is the first bid (no current bid)
  if (!currentBid) {
    const bid = generateSafeBid(null, ownDice, totalDice, difficulty);
    return {
      action: 'bid',
      bid,
      message: getRandomCatchphrase(npc)
    };
  }
  
  // Calculate probability that the current bid is true
  const bidProbability = calculateBidProbability(currentBid, totalDice, ownDice);
  
  // Apply mistake chance for easy NPCs
  const actualProbability = Math.random() < settings.mistakeChance 
    ? 1 - bidProbability  // Flip the assessment
    : bidProbability;
  
  // Decide action based on probability and personality
  const effectiveThreshold = settings.bluffThreshold * personalityMod.bluffMod;
  
  // Check for spot-on call (exact match)
  if (enableSpotOn && bidProbability > 0.3 && bidProbability < 0.7) {
    const estimate = estimateTotalDice(currentBid.faceValue, totalDice, ownDice);
    if (Math.abs(estimate - currentBid.quantity) < 0.5 && Math.random() < settings.spotOnChance) {
      return {
        action: 'spotOn',
        message: "Spot on! That's exactly right!"
      };
    }
  }
  
  // Call bluff if probability is too low
  if (actualProbability < (1 - effectiveThreshold)) {
    return {
      action: 'bluff',
      message: getBluffCallMessage(npc)
    };
  }
  
  // Otherwise, make a bid
  const bid = generateSafeBid(currentBid, ownDice, totalDice, difficulty);
  return {
    action: 'bid',
    bid,
    message: getBidMessage(npc, bid)
  };
};

/**
 * Get personality-based modifiers
 */
const getPersonalityModifier = (personality) => {
  switch (personality) {
    case 'aggressive':
      return { bluffMod: 0.8, bidMod: 1.3 };
    case 'cautious':
      return { bluffMod: 1.2, bidMod: 0.7 };
    case 'chaotic':
      return { bluffMod: 0.5 + Math.random(), bidMod: 0.5 + Math.random() };
    case 'analytical':
      return { bluffMod: 1.0, bidMod: 1.0 };
    case 'confident':
      return { bluffMod: 0.9, bidMod: 1.2 };
    case 'sly':
      return { bluffMod: 1.1, bidMod: 1.1 };
    case 'pompous':
      return { bluffMod: 0.7, bidMod: 1.4 }; // Overconfident
    case 'mischievous':
      return { bluffMod: 1.0, bidMod: 1.2 };
    case 'stoic':
      return { bluffMod: 1.0, bidMod: 1.0 };
    case 'lucky':
      return { bluffMod: 0.9, bidMod: 1.1 };
    default:
      return { bluffMod: 1.0, bidMod: 1.0 };
  }
};

/**
 * Get a random catchphrase from the NPC
 */
const getRandomCatchphrase = (npc) => {
  if (!npc.catchphrases || npc.catchphrases.length === 0) {
    return "I bid.";
  }
  return npc.catchphrases[Math.floor(Math.random() * npc.catchphrases.length)];
};

/**
 * Get a bluff call message
 */
const getBluffCallMessage = (npc) => {
  const messages = [
    "LIAR! I don't believe you!",
    "That's a bluff if I ever saw one!",
    "You're lying through your teeth!",
    "I call your bluff!"
  ];
  
  // Use catchphrase if aggressive personality
  if (npc.personality === 'aggressive' && npc.catchphrases?.length > 0) {
    return npc.catchphrases[Math.floor(Math.random() * npc.catchphrases.length)];
  }
  
  return messages[Math.floor(Math.random() * messages.length)];
};

/**
 * Get a bid message
 */
const getBidMessage = (npc, bid) => {
  if (Math.random() < 0.3) {
    return getRandomCatchphrase(npc);
  }
  
  const faceNames = ['', 'ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
  return `${bid.quantity} ${faceNames[bid.faceValue]}!`;
};

/**
 * Select random NPCs for the game
 */
export const selectRandomNPCs = (count, excludeIds = []) => {
  const available = NPC_POOL.filter(npc => !excludeIds.includes(npc.id));
  const shuffled = [...available].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
};

/**
 * Get NPC by ID
 */
export const getNPCById = (id) => {
  return NPC_POOL.find(npc => npc.id === id) || null;
};

export default NPC_POOL;
