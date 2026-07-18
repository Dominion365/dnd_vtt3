/**
 * crowdFavorCalculation.js
 * Starting favor and event calculations for the Gauntlet Mode Crowd Favor system
 */

import { COMBAT_EVENT_FAVOR_CHANGES, getCrowdFavorDescriptor } from '../systems/ShowboatSystem';

export const CROWD_FAVOR_RULES_VERSION = 6;

// ============================================================================
// STARTING FAVOR CALCULATION
// ============================================================================

/**
 * Check if equipment has flashy properties (gold, silver, ornate, etc.)
 */
const FLASHY_EQUIPMENT_KEYWORDS = ['gold', 'silver', 'ornate', 'jeweled', 'gleaming', 'radiant', 'brilliant'];

function getEquippedItems(equipment = {}) {
  return Object.entries(equipment).flatMap(([slot, value]) => {
    if (Array.isArray(value)) {
      return value.filter(Boolean).map(item => ({ item, slot }));
    }
    return value ? [{ item: value, slot }] : [];
  });
}

function isFlashyEquipmentItem(item) {
  if (!item) return false;
  const searchableText = `${item.name || ''} ${item.description || ''}`.toLowerCase();
  return FLASHY_EQUIPMENT_KEYWORDS.some(keyword => searchableText.includes(keyword));
}

function getEquipmentHeatModifier(item) {
  return Number(
    item?.crowdFavorBonus ??
    item?.favorBonus ??
    item?.merchantProperties?.favorBonus ??
    0
  ) || 0;
}

/**
 * Calculate starting crowd favor for a character at combat start
 * @param {Object} character - The player character
 * @param {Object} gauntletState - Current gauntlet game state
 * @returns {number} Starting favor value (0-100)
 */
export function calculateStartingFavorBreakdown(character, gauntletState = {}) {
  let total = 0;
  const modifiers = [];
  const addModifier = (label, amount) => {
    const numericAmount = Math.floor(Number(amount) || 0);
    if (numericAmount === 0) return;
    total += numericAmount;
    modifiers.push({ label, amount: numericAmount });
  };

  addModifier('Arena baseline', 10);

  const equipment = character.equipment || {};
  const equippedItems = getEquippedItems(equipment);
  equippedItems.forEach(({ item, slot }) => {
    addModifier(`${item.name || slot} (equipment)`, getEquipmentHeatModifier(item));
  });
  const flashyItem = equippedItems.find(({ item }) => isFlashyEquipmentItem(item));
  if (flashyItem) addModifier(`Flashy equipment: ${flashyItem.item.name || flashyItem.slot}`, 3);

  const lastWaveStats = gauntletState.lastWaveStats?.[character.id];
  if (lastWaveStats) {
    addModifier('Previous fight: kills', (lastWaveStats.kills || 0) * 2);
    addModifier('Previous fight: critical hits', (lastWaveStats.criticalHits || 0) * 3);
    addModifier('Previous fight: times downed', (lastWaveStats.timesDown || 0) * -5);
  }

  const standings = gauntletState.factionStandings || {};
  const highestStanding = Math.max(0, ...Object.values(standings).map(value => Number(value) || 0));
  if (highestStanding >= 50) addModifier('Strong faction reputation', 10);
  else if (highestStanding >= 25) addModifier('Known to a faction', 5);

  const restEvents = gauntletState.restEvents?.[character.id] || [];
  restEvents.forEach(event => {
    if (event.type === 'crowd_interaction') addModifier('Met the fans', 5);
    if (event.type === 'publicity_stunt') addModifier('Publicity stunt', 8);
    if (event.type === 'scandal') addModifier('Scandal', -10);
    if (event.type === 'mysterious_reputation') addModifier('Mysterious reputation', 3);
  });

  const nextFightHeatBonuses = gauntletState.nextFightHeatBonuses?.[character.id] || [];
  nextFightHeatBonuses.forEach(bonus => {
    addModifier(`${bonus.label || 'Temporary bonus'} (this fight only)`, bonus.amount);
  });

  const background = character.background?.name || character.background;
  const backgroundModifiers = {
    Entertainer: 5,
    Gladiator: 8,
    Criminal: -3,
    Charlatan: -3,
    Noble: 3,
    'Folk Hero': 4,
    Soldier: 2
  };
  addModifier(`${background || 'Unknown'} background`, backgroundModifiers[background]);

  const characterClass = character.class || character.classes?.[0]?.name;
  const classModifiers = { Bard: 3, Paladin: 2, Barbarian: 2 };
  addModifier(`${characterClass || 'Unknown'} reputation`, classModifiers[characterClass]);

  const winStreak = gauntletState.winStreak || 0;
  if (winStreak >= 5) addModifier(`${winStreak}-fight win streak`, 10);
  else if (winStreak >= 3) addModifier(`${winStreak}-fight win streak`, 5);
  else if (winStreak >= 1) addModifier(`${winStreak}-fight win streak`, 2);

  const previousFavorState = gauntletState.crowdFavor?.[character.id];
  const configuredRetentionRate = Number(gauntletState.heatRetentionRate ?? 0.25);
  const retentionRate = Math.max(0, Math.min(1, configuredRetentionRate));
  if (previousFavorState) {
    const previousStartingFavor = Number(previousFavorState.starting) || 0;
    const previousEndingFavor = Number(previousFavorState.current) || 0;
    const heatEarnedInCombat = Math.max(0, previousEndingFavor - previousStartingFavor);
    const retainedHeat = Math.floor(heatEarnedInCombat * retentionRate);
    addModifier(`Arena memory (${Math.round(retentionRate * 100)}% of ${heatEarnedInCombat} earned)`, retainedHeat);
  }

  const unclampedTotal = total;
  total = Math.max(0, Math.min(100, Math.floor(total)));
  if (total !== unclampedTotal) {
    modifiers.push({ label: total === 100 ? 'Maximum Heat' : 'Minimum Heat', amount: total - unclampedTotal });
  }

  return { total, modifiers, retentionRate };
}

export function calculateStartingFavor(character, gauntletState = {}) {
  return calculateStartingFavorBreakdown(character, gauntletState).total;
}

// ============================================================================
// COMBAT EVENT FAVOR UPDATES
// ============================================================================

/**
 * Calculate favor change from a combat event
 * @param {string} eventType - Type of combat event (from COMBAT_EVENT_FAVOR_CHANGES keys)
 * @param {Object} eventData - Additional data about the event
 * @returns {Object} { change: number, description: string }
 */
export function calculateCombatEventFavor(eventType, eventData = {}) {
  const eventConfig = COMBAT_EVENT_FAVOR_CHANGES[eventType];
  
  if (!eventConfig) {
    console.warn(`Unknown combat event type: ${eventType}`);
    return { change: 0, description: 'Unknown event' };
  }
  
  let change = eventConfig.change;
  let description = eventConfig.description;
  
  // Apply modifiers based on event data
  switch (eventType) {
    case 'KILL_ENEMY':
      // Extra favor for killing powerful enemies
      if (eventData.targetCR >= 5) {
        change += 3;
        description = 'Slew a mighty foe!';
      } else if (eventData.targetCR >= 2) {
        change += 1;
        description = 'Vanquished a worthy opponent';
      }
      break;
      
    case 'OVERKILL':
      // Scale with overkill amount
      if (eventData.overkillPercent >= 100) {
        change += 5;
        description = 'DEVASTATING overkill!';
      }
      break;
      
    case 'CRITICAL_HIT':
      // Bonus for crit on first attack of combat
      if (eventData.isFirstAttack) {
        change += 3;
        description = 'Critical hit on opening strike!';
      }
      break;
      
    case 'QUICK_COMBAT':
      // Scale with how fast combat ended
      if (eventData.rounds <= 2) {
        change += 5;
        description = 'Lightning-fast victory!';
      }
      break;
      
    case 'FRIENDLY_FIRE':
      // Worse if it killed an ally
      if (eventData.killedAlly) {
        change = -20;
        description = 'Killed your own ally!';
      }
      break;
      
    default:
      break;
  }
  
  return { change, description };
}

/**
 * Update crowd favor from a combat event
 * @param {number} currentFavor - Current favor value
 * @param {string} eventType - Type of combat event
 * @param {Object} eventData - Additional event data
 * @returns {Object} { newFavor: number, change: number, description: string }
 */
export function updateFavorFromCombatEvent(currentFavor, eventType, eventData = {}) {
  const { change, description } = calculateCombatEventFavor(eventType, eventData);
  
  const newFavor = Math.max(0, Math.min(100, currentFavor + change));
  
  return {
    newFavor,
    change,
    description,
    oldFavor: currentFavor,
    eventType
  };
}

// ============================================================================
// FAVOR HISTORY TRACKING
// ============================================================================

/**
 * Create a favor history entry
 * @param {number} round - Combat round number
 * @param {number} change - Favor change amount
 * @param {string} reason - Reason for the change
 * @param {string} source - Source of the change (showboat, combat_event, etc.)
 * @returns {Object} History entry
 */
export function createFavorHistoryEntry(round, change, reason, source = 'combat_event') {
  return {
    round,
    change,
    reason,
    source,
    timestamp: Date.now()
  };
}

/**
 * Initialize crowd favor state for a character
 * @param {Object} character - The character
 * @param {Object} gauntletState - Current gauntlet state
 * @returns {Object} Initial crowd favor state
 */
export function initializeCrowdFavor(character, gauntletState = {}) {
  const startingBreakdown = calculateStartingFavorBreakdown(character, gauntletState);
  const startingFavor = startingBreakdown.total;
  
  return {
    rulesVersion: CROWD_FAVOR_RULES_VERSION,
    current: startingFavor,
    starting: startingFavor,
    startingBreakdown,
    history: [{
      round: 0,
      change: startingFavor,
      reason: 'Starting favor',
      source: 'initialization',
      timestamp: Date.now()
    }],
    // Combat stats tracking for wave end calculations
    combatStats: {
      kills: 0,
      criticalHits: 0,
      criticalMisses: 0,
      timesDown: 0,
      alliesRevived: 0,
      overkills: 0,
      showboatsAttempted: 0,
      showboatsSucceeded: 0,
      friendlyFireIncidents: 0
    }
  };
}

// ============================================================================
// END-OF-WAVE CALCULATIONS
// ============================================================================

/**
 * Calculate end-of-wave favor bonuses and effects
 * @param {Object} crowdFavorState - Character's crowd favor state
 * @param {number} waveNumber - Current wave number
 * @param {boolean} victory - Whether the wave was won
 * @returns {Object} { favorChange, effects, newFavor }
 */
export function calculateWaveEndFavor(crowdFavorState, waveNumber, victory) {
  const { current, combatStats } = crowdFavorState;
  let favorChange = 0;
  const effects = [];
  
  if (victory) {
    // Base victory bonus
    favorChange += 5;
    effects.push({ type: 'victory', description: 'Wave victory', change: 5 });
    
    // Wave progression bonus
    if (waveNumber >= 5) {
      favorChange += 3;
      effects.push({ type: 'late_wave', description: 'Deep run bonus', change: 3 });
    }
    
    // Performance bonuses
    if (combatStats.kills >= 3) {
      favorChange += 2;
      effects.push({ type: 'multi_kill', description: 'Multi-kill performance', change: 2 });
    }
    
    if (combatStats.showboatsSucceeded >= 2) {
      favorChange += 3;
      effects.push({ type: 'entertainer', description: 'Entertainment master', change: 3 });
    }
    
    // Flawless bonus (no downs)
    if (combatStats.timesDown === 0) {
      favorChange += 5;
      effects.push({ type: 'flawless', description: 'Flawless victory', change: 5 });
    }
  } else {
    // Defeat penalty
    favorChange -= 10;
    effects.push({ type: 'defeat', description: 'Wave defeat', change: -10 });
    
    // Partial recovery if fought well
    if (combatStats.kills >= 2) {
      favorChange += 3;
      effects.push({ type: 'fighting_spirit', description: 'Fought bravely', change: 3 });
    }
  }
  
  const newFavor = Math.max(0, Math.min(100, current + favorChange));
  
  return {
    favorChange,
    effects,
    newFavor,
    descriptor: getCrowdFavorDescriptor(newFavor)
  };
}

// ============================================================================
// FAVOR TIER BENEFITS
// ============================================================================

/**
 * Calculate shop price with crowd favor discount
 * @param {number} basePrice - Base item price
 * @param {number} crowdFavor - Current crowd favor value
 * @returns {Object} { finalPrice, discount, percentOff }
 */
export function calculateShopPrice(basePrice, crowdFavor) {
  let discount = 0;
  
  if (crowdFavor >= 86) discount = 0.20;
  else if (crowdFavor >= 71) discount = 0.15;
  else if (crowdFavor >= 56) discount = 0.10;
  else if (crowdFavor >= 41) discount = 0.05;
  
  const finalPrice = Math.floor(basePrice * (1 - discount));
  
  return {
    finalPrice,
    discount: Math.floor(basePrice * discount),
    percentOff: Math.floor(discount * 100)
  };
}

/**
 * Check if character gets healing boon at wave end
 * @param {number} crowdFavor - Current crowd favor
 * @returns {Object} { hasHealing, amount }
 */
export function getWaveEndHealing(crowdFavor) {
  if (crowdFavor >= 86) {
    return { hasHealing: true, fullHeal: true, amount: 'full' };
  } else if (crowdFavor >= 71) {
    return { hasHealing: true, fullHeal: false, amount: 5 };
  }
  return { hasHealing: false, fullHeal: false, amount: 0 };
}

/**
 * Check if character might receive a free potion between waves
 * @param {number} crowdFavor - Current crowd favor
 * @returns {Object} { possible, chance }
 */
export function getFreePotionChance(crowdFavor) {
  if (crowdFavor >= 86) {
    return { possible: true, chance: 0.50 }; // 50% chance
  } else if (crowdFavor >= 56) {
    return { possible: true, chance: 0.25 }; // 25% chance
  }
  return { possible: false, chance: 0 };
}

/**
 * Roll for free potion
 * @param {number} crowdFavor - Current crowd favor
 * @returns {boolean} Whether a free potion is received
 */
export function rollForFreePotion(crowdFavor) {
  const { possible, chance } = getFreePotionChance(crowdFavor);
  if (!possible) return false;
  return Math.random() < chance;
}

/**
 * Check if legendary items are available in shop
 * @param {number} crowdFavor - Current crowd favor
 * @returns {boolean}
 */
export function canAccessLegendaryItems(crowdFavor) {
  return crowdFavor >= 86;
}

/**
 * Check if crowd throws debris (negative favor effect)
 * @param {number} crowdFavor - Current crowd favor
 * @returns {Object} { active, damageChance, damage }
 */
export function getDebrisEffect(crowdFavor) {
  if (crowdFavor <= 10) {
    return {
      active: true,
      damageChance: 0.20, // 20% chance per round
      damage: 1
    };
  }
  return { active: false, damageChance: 0, damage: 0 };
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  calculateStartingFavor,
  calculateStartingFavorBreakdown,
  calculateCombatEventFavor,
  updateFavorFromCombatEvent,
  createFavorHistoryEntry,
  initializeCrowdFavor,
  calculateWaveEndFavor,
  calculateShopPrice,
  getWaveEndHealing,
  getFreePotionChance,
  rollForFreePotion,
  canAccessLegendaryItems,
  getDebrisEffect
};
