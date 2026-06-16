/**
 * GiftEvaluator.js - Gift Value and Faction Relevance System
 * 
 * Evaluates items for gifting to factions, calculating:
 * - Base value from item gold worth
 * - Relevance bonus/penalty based on faction preferences
 * - Final standing gain calculation
 */

import { FACTION_INTEL, doesItemMatchFactionPreference } from './FactionIntelData';
import { FACTION_DATA } from './SponsorDialogueData';

// ═══════════════════════════════════════════════════════════════════════════════
// GIFT CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

export const GIFT_CONSTANTS = {
  // Minimum value required for a gift
  MINIMUM_VALUE: 100,
  
  // Standing per gold value tiers
  VALUE_TIERS: [
    { maxValue: 150, standingBase: 1, label: 'Modest', color: '#888' },
    { maxValue: 250, standingBase: 2, label: 'Adequate', color: '#4a9' },
    { maxValue: 500, standingBase: 3, label: 'Generous', color: '#49a' },
    { maxValue: 1000, standingBase: 4, label: 'Impressive', color: '#94a' },
    { maxValue: Infinity, standingBase: 5, label: 'Magnificent', color: '#f90' }
  ],
  
  // Relevance multipliers
  RELEVANCE_BONUS: 1.5,      // 50% bonus for preferred items
  RELEVANCE_PENALTY: 0.5,   // 50% penalty for disliked items
  
  // Maximum standing gain from a single gift
  MAX_STANDING_FROM_GIFT: 5
};

// ═══════════════════════════════════════════════════════════════════════════════
// ITEM VALUE CALCULATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get the gold value of an item
 * Supports various item data formats
 */
export const getItemValue = (item) => {
  if (!item) return 0;
  
  // Direct value property
  if (typeof item.value === 'number') return item.value;
  
  // Price object format (from 5e-tools)
  if (item.price) {
    if (typeof item.price === 'number') return item.price;
    if (item.price.amount && item.price.unit) {
      const unitMultipliers = {
        cp: 0.01,
        sp: 0.1,
        ep: 0.5,
        gp: 1,
        pp: 10
      };
      return item.price.amount * (unitMultipliers[item.price.unit] || 1);
    }
  }
  
  // Cost property
  if (typeof item.cost === 'number') return item.cost;
  
  // Gold property
  if (typeof item.gold === 'number') return item.gold;
  
  // Rarity-based estimation
  if (item.rarity) {
    const rarityValues = {
      common: 50,
      uncommon: 250,
      rare: 2500,
      'very rare': 25000,
      legendary: 50000
    };
    return rarityValues[item.rarity.toLowerCase()] || 100;
  }
  
  // Default for unknown items
  return 50;
};

/**
 * Get the value tier for a gold amount
 */
export const getValueTier = (value) => {
  for (const tier of GIFT_CONSTANTS.VALUE_TIERS) {
    if (value <= tier.maxValue) {
      return tier;
    }
  }
  return GIFT_CONSTANTS.VALUE_TIERS[GIFT_CONSTANTS.VALUE_TIERS.length - 1];
};

// ═══════════════════════════════════════════════════════════════════════════════
// FACTION RELEVANCE CHECKING
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Extended check for faction preference with keyword analysis
 */
export const checkFactionRelevance = (item, factionId) => {
  const factionIntel = FACTION_INTEL[factionId];
  if (!factionIntel || !factionIntel.giftPreferences) {
    return { relevance: 'neutral', multiplier: 1, reason: 'Unknown faction' };
  }
  
  const prefs = factionIntel.giftPreferences;
  const itemName = (item.name || '').toLowerCase();
  const itemType = (item.type || '').toLowerCase();
  const itemDescription = (item.description || item.desc || '').toLowerCase();
  const itemTags = (item.tags || []).map(t => t.toLowerCase());
  const itemDamageType = (item.damageType || '').toLowerCase();
  
  // Combine all searchable text
  const searchText = [itemName, itemType, itemDescription, ...itemTags, itemDamageType].join(' ');
  
  // Check for disliked keywords first (higher priority)
  for (const keyword of prefs.disliked) {
    if (searchText.includes(keyword)) {
      return {
        relevance: 'disliked',
        multiplier: GIFT_CONSTANTS.RELEVANCE_PENALTY,
        reason: `This faction dislikes "${keyword}" items`,
        keyword
      };
    }
  }
  
  // Check for preferred keywords
  for (const keyword of prefs.preferred) {
    if (searchText.includes(keyword)) {
      return {
        relevance: 'preferred',
        multiplier: GIFT_CONSTANTS.RELEVANCE_BONUS,
        reason: `This faction appreciates "${keyword}" items`,
        keyword
      };
    }
  }
  
  // Special case checks for specific factions
  const specialRelevance = checkSpecialRelevance(item, factionId);
  if (specialRelevance) {
    return specialRelevance;
  }
  
  return {
    relevance: 'neutral',
    multiplier: 1,
    reason: 'Standard gift'
  };
};

/**
 * Check for special faction-specific item relevance
 */
const checkSpecialRelevance = (item, factionId) => {
  const itemName = (item.name || '').toLowerCase();
  const itemType = (item.type || '').toLowerCase();
  
  switch (factionId) {
    case 'xilraen':
      // Xil'raen likes anything spider or drow related
      if (itemName.includes('drow') || itemName.includes('lolth')) {
        return { relevance: 'preferred', multiplier: GIFT_CONSTANTS.RELEVANCE_BONUS, reason: 'Drow cultural item' };
      }
      break;
      
    case 'emberbrand':
      // Emberbrand appreciates any weapon
      if (['weapon', 'sword', 'axe', 'mace', 'bow', 'spear'].some(w => itemType.includes(w))) {
        return { relevance: 'preferred', multiplier: GIFT_CONSTANTS.RELEVANCE_BONUS, reason: 'Weapon for warriors' };
      }
      break;
      
    case 'gloomforged':
      // Gloomforged values raw gold most
      if (itemType === 'gold' || itemType === 'currency') {
        return { relevance: 'preferred', multiplier: GIFT_CONSTANTS.RELEVANCE_BONUS, reason: 'Pure currency' };
      }
      break;
      
    case 'deepbloom':
      // Deep Bloom likes any consumable (potions, etc.)
      if (itemType === 'potion' || itemType === 'consumable') {
        return { relevance: 'preferred', multiplier: GIFT_CONSTANTS.RELEVANCE_BONUS, reason: 'Alchemical product' };
      }
      break;
      
    case 'crystal':
      // Crystal Court values scrolls and books
      if (itemType === 'scroll' || itemType === 'book' || itemType === 'tome') {
        return { relevance: 'preferred', multiplier: GIFT_CONSTANTS.RELEVANCE_BONUS, reason: 'Knowledge item' };
      }
      break;
      
    case 'veins':
      // Veins of Stone likes heavy armor
      if (itemType === 'heavy armor' || itemType === 'shield') {
        return { relevance: 'preferred', multiplier: GIFT_CONSTANTS.RELEVANCE_BONUS, reason: 'Protective equipment' };
      }
      break;
  }
  
  return null;
};

// ═══════════════════════════════════════════════════════════════════════════════
// GIFT EVALUATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Evaluate a gift and calculate standing gain
 * Returns full evaluation object with preview information
 */
export const evaluateGift = (item, factionId) => {
  const faction = FACTION_DATA[factionId];
  if (!faction) {
    return { valid: false, error: 'Invalid faction' };
  }
  
  // Get item value
  const value = getItemValue(item);
  
  // Check minimum value
  if (value < GIFT_CONSTANTS.MINIMUM_VALUE) {
    return {
      valid: false,
      error: `Gift must be worth at least ${GIFT_CONSTANTS.MINIMUM_VALUE} GP`,
      value,
      minimumRequired: GIFT_CONSTANTS.MINIMUM_VALUE
    };
  }
  
  // Get value tier
  const tier = getValueTier(value);
  
  // Check faction relevance
  const relevance = checkFactionRelevance(item, factionId);
  
  // Calculate standing gain
  const baseStanding = tier.standingBase;
  const adjustedStanding = Math.round(baseStanding * relevance.multiplier);
  const finalStanding = Math.min(adjustedStanding, GIFT_CONSTANTS.MAX_STANDING_FROM_GIFT);
  
  return {
    valid: true,
    item: {
      id: item.id,
      name: item.name,
      type: item.type,
      rarity: item.rarity
    },
    value,
    tier: {
      label: tier.label,
      color: tier.color
    },
    relevance: {
      type: relevance.relevance,
      reason: relevance.reason,
      multiplier: relevance.multiplier
    },
    standing: {
      base: baseStanding,
      adjusted: adjustedStanding,
      final: finalStanding
    },
    preview: formatGiftPreview(item, value, tier, relevance, finalStanding)
  };
};

/**
 * Format a human-readable preview of the gift
 */
const formatGiftPreview = (item, value, tier, relevance, finalStanding) => {
  let preview = `${item.name} (${value} GP) - ${tier.label}`;
  
  if (relevance.relevance === 'preferred') {
    preview += ` ★ Faction favorite!`;
  } else if (relevance.relevance === 'disliked') {
    preview += ` ⚠ Faction dislikes this`;
  }
  
  preview += ` → +${finalStanding} standing`;
  
  return preview;
};

// ═══════════════════════════════════════════════════════════════════════════════
// INVENTORY FILTERING
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Filter and sort items suitable for gifting
 * Returns items grouped by relevance with evaluation data
 */
export const getGiftableItems = (inventory, factionId) => {
  if (!inventory || !Array.isArray(inventory)) {
    return { preferred: [], neutral: [], disliked: [], invalid: [] };
  }
  
  const result = {
    preferred: [],
    neutral: [],
    disliked: [],
    invalid: []
  };
  
  for (const item of inventory) {
    const evaluation = evaluateGift(item, factionId);
    
    if (!evaluation.valid) {
      result.invalid.push({ item, reason: evaluation.error });
      continue;
    }
    
    const itemWithEval = {
      item,
      evaluation
    };
    
    switch (evaluation.relevance.type) {
      case 'preferred':
        result.preferred.push(itemWithEval);
        break;
      case 'disliked':
        result.disliked.push(itemWithEval);
        break;
      default:
        result.neutral.push(itemWithEval);
    }
  }
  
  // Sort each category by standing gain (descending)
  const sortByStanding = (a, b) => b.evaluation.standing.final - a.evaluation.standing.final;
  result.preferred.sort(sortByStanding);
  result.neutral.sort(sortByStanding);
  result.disliked.sort(sortByStanding);
  
  return result;
};

/**
 * Get all items that meet minimum value requirement
 */
export const getValidGiftItems = (inventory, factionId) => {
  const grouped = getGiftableItems(inventory, factionId);
  return [...grouped.preferred, ...grouped.neutral, ...grouped.disliked];
};

/**
 * Find which characters have items suitable for a faction
 */
export const findCharactersWithRelevantGifts = (characters, factionId) => {
  const result = [];
  
  for (const character of characters) {
    if (!character.inventory) continue;
    
    const giftable = getGiftableItems(character.inventory, factionId);
    
    if (giftable.preferred.length > 0) {
      result.push({
        character,
        hasPreferred: true,
        bestItem: giftable.preferred[0],
        totalGiftable: giftable.preferred.length + giftable.neutral.length
      });
    } else if (giftable.neutral.length > 0) {
      result.push({
        character,
        hasPreferred: false,
        bestItem: giftable.neutral[0],
        totalGiftable: giftable.neutral.length
      });
    }
  }
  
  // Sort by best gifts first
  result.sort((a, b) => {
    if (a.hasPreferred !== b.hasPreferred) return a.hasPreferred ? -1 : 1;
    return b.bestItem.evaluation.standing.final - a.bestItem.evaluation.standing.final;
  });
  
  return result;
};

// ═══════════════════════════════════════════════════════════════════════════════
// GIFT GIVING EXECUTION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Process a gift being given to a faction
 * Returns result with standing change and any special effects
 */
export const processGift = (item, factionId, currentStanding = 0) => {
  const evaluation = evaluateGift(item, factionId);
  
  if (!evaluation.valid) {
    return {
      success: false,
      error: evaluation.error
    };
  }
  
  const newStanding = currentStanding + evaluation.standing.final;
  const faction = FACTION_DATA[factionId];
  
  // Generate flavor text response
  const response = generateGiftResponse(evaluation, faction, currentStanding);
  
  return {
    success: true,
    standingChange: evaluation.standing.final,
    newStanding: Math.min(100, Math.max(-50, newStanding)),
    evaluation,
    response,
    // Flag if this gift unlocked face-to-face meetings
    unlockedAccess: currentStanding < 15 && newStanding >= 15
  };
};

/**
 * Generate flavor text for gift response
 */
const generateGiftResponse = (evaluation, faction, currentStanding) => {
  const { relevance, standing } = evaluation;
  
  // Different responses based on faction and relevance
  const responses = {
    preferred: [
      `The ${faction.shortName} representative's eyes light up. "An excellent choice. The faction is... pleased."`,
      `"You understand what we value. This gift speaks well of your intentions."`,
      `A genuine smile crosses their face. "The ${faction.leader.title} will hear of this generous offering."`
    ],
    neutral: [
      `The ${faction.shortName} representative accepts your gift with a polite nod.`,
      `"Your tribute is acknowledged. The faction appreciates your... effort."`,
      `They examine the item carefully before tucking it away. "Acceptable."`
    ],
    disliked: [
      `The representative's expression sours. "This is not... what we typically value."`,
      `"You offer us THIS?" A pause. "We will... note your gesture."`,
      `Barely concealed disappointment crosses their face as they accept the gift.`
    ]
  };
  
  const responseArray = responses[relevance.type] || responses.neutral;
  const response = responseArray[Math.floor(Math.random() * responseArray.length)];
  
  return {
    text: response,
    standingMessage: standing.final > 0 
      ? `+${standing.final} standing with ${faction.name}`
      : `${standing.final} standing with ${faction.name}`
  };
};

export default {
  GIFT_CONSTANTS,
  getItemValue,
  getValueTier,
  checkFactionRelevance,
  evaluateGift,
  getGiftableItems,
  getValidGiftItems,
  findCharactersWithRelevantGifts,
  processGift
};
