/**
 * HaggleSystem.js - Skill-based Haggling for Merchant Transactions
 * 
 * Implements D&D 5e-style skill checks for negotiating prices:
 * - Persuasion: Friendly approach
 * - Intimidation: Aggressive approach
 * - Deception: Sneaky approach
 * 
 * Includes critical success/failure mechanics and price modifiers.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Base DCs by item rarity
 * Higher rarity = harder to haggle
 */
export const HAGGLE_DC = {
  common: 10,
  uncommon: 12,
  rare: 15,
  veryRare: 18,
  legendary: 22
};

/**
 * Haggle result outcomes
 */
export const HAGGLE_RESULTS = {
  criticalSuccess: {
    type: 'criticalSuccess',
    buyPriceModifier: 0.85,    // 15% discount when buying
    sellPriceModifier: 0.50,   // 50% of value when selling (vs normal 30%)
    nextPurchaseModifier: 0.95, // 5% discount on next purchase from this merchant
    relationChange: 5,          // Improve merchant relationship
    message: "Impressed by your charm, the merchant offers an exceptional deal!",
    icon: '🌟'
  },
  success: {
    type: 'success',
    buyPriceModifier: 0.90,    // 10% discount when buying
    sellPriceModifier: 0.40,   // 40% of value when selling
    nextPurchaseModifier: 1.0, // No change
    relationChange: 1,          // Slight improvement
    message: "The merchant nods and adjusts the price in your favor.",
    icon: '✓'
  },
  failure: {
    type: 'failure',
    buyPriceModifier: 1.0,     // No change
    sellPriceModifier: 0.30,   // Standard 30% of value
    nextPurchaseModifier: 1.0, // No change
    relationChange: 0,          // No change
    message: "The merchant shakes their head. 'Price is firm.'",
    icon: '✗'
  },
  criticalFailure: {
    type: 'criticalFailure',
    buyPriceModifier: 1.10,    // 10% price INCREASE
    sellPriceModifier: 0.20,   // Only 20% of value
    nextPurchaseModifier: 1.05, // 5% markup on future purchases
    relationChange: -5,         // Damage relationship
    lockedTurns: 1,             // Can't haggle next rest phase
    message: "The merchant is offended! Prices increase and they refuse further negotiation.",
    icon: '💢'
  }
};

/**
 * Skill options with flavor text
 */
export const HAGGLE_SKILLS = {
  persuasion: {
    id: 'persuasion',
    name: 'Persuasion',
    ability: 'charisma',
    icon: '💬',
    flavor: "Appeal to the merchant's better nature",
    examples: [
      "This would really help my companions survive...",
      "I'll be sure to recommend your shop to others.",
      "We've been loyal customers, haven't we?"
    ]
  },
  intimidation: {
    id: 'intimidation',
    name: 'Intimidation',
    ability: 'charisma',
    icon: '😠',
    flavor: "Pressure the merchant with your presence",
    examples: [
      "You don't want me as an enemy in the arena...",
      "I've killed bigger things than you for less.",
      "That price better change, or things might get... difficult."
    ]
  },
  deception: {
    id: 'deception',
    name: 'Deception',
    ability: 'charisma',
    icon: '🎭',
    flavor: "Trick the merchant with lies",
    examples: [
      "I heard the other merchant is selling for half that...",
      "This item is clearly damaged, look here...",
      "My friend bought the same thing for much less yesterday."
    ]
  }
};

/**
 * Merchant personality modifiers
 * Each merchant responds differently to different approaches
 */
export const MERCHANT_PERSONALITY_MODS = {
  zyraxis: {
    // Drow alchemist - respects cunning
    persuasion: 0,
    intimidation: -2,
    deception: +2
  },
  velindra: {
    // Drow enchantress - favors bold buyers
    persuasion: +1,
    intimidation: +1,
    deception: -1
  },
  brom: {
    // Duergar blacksmith - respects direct approach
    persuasion: +2,
    intimidation: 0,
    deception: -3
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// DICE ROLLING
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Roll a d20
 * @returns {number} Result between 1 and 20
 */
export const rollD20 = () => {
  return Math.floor(Math.random() * 20) + 1;
};

/**
 * Calculate skill modifier from ability score
 * @param {number} abilityScore - The ability score (e.g., 16)
 * @returns {number} The modifier (e.g., +3)
 */
export const getAbilityModifier = (abilityScore) => {
  return Math.floor((abilityScore - 10) / 2);
};

/**
 * Get a character's skill bonus for a specific skill
 * @param {Object} character - The character object
 * @param {string} skillId - The skill ID (persuasion, intimidation, deception)
 * @returns {number} Total skill bonus
 */
export const getSkillBonus = (character, skillId) => {
  if (!character) return 0;
  
  // Get skill info
  const skill = HAGGLE_SKILLS[skillId];
  if (!skill) return 0;
  
  // Get ability score
  const abilityScore = character.abilities?.[skill.ability] || 
                       character.stats?.[skill.ability] ||
                       character[skill.ability] ||
                       10;
  
  const abilityMod = getAbilityModifier(abilityScore);
  
  // Check for proficiency
  const proficiencyBonus = character.proficiencyBonus || 
                           Math.ceil(1 + (character.level || 1) / 4);
  
  const isProficient = character.skills?.[skillId]?.proficient ||
                       character.skillProficiencies?.includes(skillId) ||
                       false;
  
  const isExpert = character.skills?.[skillId]?.expertise ||
                   character.expertiseSkills?.includes(skillId) ||
                   false;
  
  let totalBonus = abilityMod;
  
  if (isExpert) {
    totalBonus += proficiencyBonus * 2;
  } else if (isProficient) {
    totalBonus += proficiencyBonus;
  }
  
  return totalBonus;
};

// ═══════════════════════════════════════════════════════════════════════════════
// HAGGLE ATTEMPT
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Attempt to haggle for a better price
 * @param {Object} character - The character attempting to haggle
 * @param {string} merchantId - The merchant being haggled with
 * @param {string} skillId - The skill being used (persuasion, intimidation, deception)
 * @param {Object} item - The item being haggled over
 * @param {Object} merchantRelation - Current relationship with merchant
 * @returns {Object} Haggle result
 */
export const attemptHaggle = (character, merchantId, skillId, item, merchantRelation = {}) => {
  // Roll the d20
  const roll = rollD20();
  
  // Get skill bonus
  const skillBonus = getSkillBonus(character, skillId);
  
  // Get merchant personality modifier
  const personalityMod = MERCHANT_PERSONALITY_MODS[merchantId]?.[skillId] || 0;
  
  // Calculate total
  const total = roll + skillBonus + personalityMod;
  
  // Get DC based on item rarity
  const baseDC = HAGGLE_DC[item.rarity] || HAGGLE_DC.common;
  
  // Adjust DC based on existing relationship
  const relationMod = merchantRelation.priceModifier ? 
    Math.round((1 - merchantRelation.priceModifier) * 10) : 0;
  const adjustedDC = baseDC - relationMod;
  
  // Determine result
  let result;
  
  if (roll === 20) {
    // Natural 20 - Critical Success
    result = { ...HAGGLE_RESULTS.criticalSuccess };
  } else if (roll === 1) {
    // Natural 1 - Critical Failure
    result = { ...HAGGLE_RESULTS.criticalFailure };
  } else if (total >= adjustedDC) {
    // Success
    result = { ...HAGGLE_RESULTS.success };
  } else {
    // Failure
    result = { ...HAGGLE_RESULTS.failure };
  }
  
  // Add roll details to result
  return {
    ...result,
    roll,
    skillBonus,
    personalityMod,
    total,
    dc: adjustedDC,
    baseDC,
    skillUsed: skillId,
    characterName: character.name,
    merchantId,
    itemName: item.name,
    itemRarity: item.rarity,
    originalPrice: item.price,
    finalPrice: Math.floor(item.price * result.buyPriceModifier)
  };
};

/**
 * Calculate sell price with haggle result
 * @param {Object} item - The item being sold
 * @param {Object} haggleResult - Result from attemptHaggle (optional)
 * @returns {number} Final sell price
 */
export const calculateSellPrice = (item, haggleResult = null) => {
  const baseValue = item.price || 0;
  
  if (haggleResult) {
    return Math.floor(baseValue * haggleResult.sellPriceModifier);
  }
  
  // Default sell price is 30% of value
  return Math.floor(baseValue * 0.30);
};

/**
 * Check if character can haggle with a merchant
 * @param {string} characterId - The character ID
 * @param {string} merchantId - The merchant ID
 * @param {Object} merchantRelation - Current merchant relationship state
 * @returns {Object} { canHaggle: boolean, reason: string }
 */
export const canHaggle = (characterId, merchantId, merchantRelation = {}) => {
  // Check if merchant is locked
  if (merchantRelation.lockedUntilWave) {
    return {
      canHaggle: false,
      reason: `Merchant won't negotiate until wave ${merchantRelation.lockedUntilWave}`
    };
  }
  
  // Check if already haggled this rest phase
  if (merchantRelation.haggleUsedThisPhase) {
    return {
      canHaggle: false,
      reason: 'Already attempted to haggle this rest phase'
    };
  }
  
  return {
    canHaggle: true,
    reason: null
  };
};

/**
 * Get a random flavor line for a skill
 * @param {string} skillId - The skill ID
 * @returns {string} A random example dialogue
 */
export const getRandomFlavorLine = (skillId) => {
  const skill = HAGGLE_SKILLS[skillId];
  if (!skill || !skill.examples.length) return '';
  
  const index = Math.floor(Math.random() * skill.examples.length);
  return skill.examples[index];
};

/**
 * Get merchant's response to haggle attempt
 * @param {string} merchantId - The merchant ID
 * @param {Object} result - Haggle result
 * @returns {string} Merchant dialogue
 */
export const getMerchantResponse = (merchantId, result) => {
  const responses = {
    zyraxis: {
      criticalSuccess: "Hmm... You have the tongue of a serpent. Very well, take it at this price.",
      success: "Acceptable. You drive a hard bargain.",
      failure: "The price is the price. Take it or leave it.",
      criticalFailure: "You insult me with such games! The price just went UP."
    },
    velindra: {
      criticalSuccess: "How... intriguing. You've earned this discount.",
      success: "Your audacity amuses me. A small reduction.",
      failure: "Power comes at a cost. This is mine.",
      criticalFailure: "You waste my time with parlor tricks? Begone!"
    },
    brom: {
      criticalSuccess: "Bah! Fine. You've got stones, I'll give you that.",
      success: "Fair enough. A small cut for you.",
      failure: "Price is price. Steel doesn't bargain.",
      criticalFailure: "Try that again and you'll find my forge a lot less welcoming."
    }
  };
  
  return responses[merchantId]?.[result.type] || result.message;
};

/**
 * Format haggle result for display
 * @param {Object} result - Haggle result object
 * @returns {Object} Formatted display data
 */
export const formatHaggleResult = (result) => {
  return {
    title: result.type === 'criticalSuccess' ? 'Critical Success!' :
           result.type === 'success' ? 'Success!' :
           result.type === 'failure' ? 'Failed' :
           'Critical Failure!',
    rollDisplay: `🎲 [${result.roll}]${result.skillBonus >= 0 ? ' + ' : ' - '}${Math.abs(result.skillBonus)}${result.personalityMod !== 0 ? (result.personalityMod > 0 ? ` + ${result.personalityMod}` : ` - ${Math.abs(result.personalityMod)}`) : ''} = ${result.total}`,
    dcDisplay: `DC ${result.dc}`,
    outcome: result.message,
    priceChange: result.type === 'criticalSuccess' ? '-15%' :
                 result.type === 'success' ? '-10%' :
                 result.type === 'criticalFailure' ? '+10%' :
                 'No change',
    newPrice: result.finalPrice,
    originalPrice: result.originalPrice,
    isCritical: result.type === 'criticalSuccess' || result.type === 'criticalFailure',
    isSuccess: result.type === 'criticalSuccess' || result.type === 'success'
  };
};

export default {
  HAGGLE_DC,
  HAGGLE_RESULTS,
  HAGGLE_SKILLS,
  MERCHANT_PERSONALITY_MODS,
  rollD20,
  getAbilityModifier,
  getSkillBonus,
  attemptHaggle,
  calculateSellPrice,
  canHaggle,
  getRandomFlavorLine,
  getMerchantResponse,
  formatHaggleResult
};
