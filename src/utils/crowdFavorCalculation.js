/**
 * crowdFavorCalculation.js
 * Starting favor and event calculations for the Gauntlet Mode Crowd Favor system
 */

import { COMBAT_EVENT_FAVOR_CHANGES, getCrowdFavorDescriptor } from '../systems/ShowboatSystem';

// ============================================================================
// STARTING FAVOR CALCULATION
// ============================================================================

/**
 * Check if equipment has flashy properties (gold, silver, ornate, etc.)
 */
function hasFlashyEquipment(equipment) {
  if (!equipment) return false;
  
  const flashyKeywords = ['gold', 'silver', 'ornate', 'jeweled', 'gleaming', 'radiant', 'brilliant'];
  
  const checkItem = (item) => {
    if (!item) return false;
    const itemName = (item.name || '').toLowerCase();
    const itemDesc = (item.description || '').toLowerCase();
    return flashyKeywords.some(keyword => 
      itemName.includes(keyword) || itemDesc.includes(keyword)
    );
  };
  
  return (
    checkItem(equipment.mainHand) ||
    checkItem(equipment.offHand) ||
    checkItem(equipment.armor) ||
    checkItem(equipment.head) ||
    checkItem(equipment.neck) ||
    checkItem(equipment.cloak)
  );
}

/**
 * Calculate starting crowd favor for a character at combat start
 * @param {Object} character - The player character
 * @param {Object} gauntletState - Current gauntlet game state
 * @returns {number} Starting favor value (0-100)
 */
export function calculateStartingFavor(character, gauntletState = {}) {
  let baseFavor = 25; // Default starting point
  
  // === Equipment Bonuses ===
  const equipment = character.equipment || {};
  
  // Check for "Crowd Pleaser" trait on weapons/armor
  if (equipment.mainHand?.crowdFavorBonus) {
    baseFavor += equipment.mainHand.crowdFavorBonus;
  }
  if (equipment.armor?.crowdFavorBonus) {
    baseFavor += equipment.armor.crowdFavorBonus;
  }
  // Flashy equipment (gold/silver) gives +2-5
  if (hasFlashyEquipment(equipment)) {
    baseFavor += 3;
  }
  
  // === Previous Wave Performance ===
  const lastWaveStats = gauntletState.lastWaveStats?.[character.id];
  if (lastWaveStats) {
    // Bonus for kills
    baseFavor += (lastWaveStats.kills || 0) * 2;
    // Bonus for dramatic moments
    baseFavor += (lastWaveStats.criticalHits || 0) * 3;
    // Penalty for going down
    baseFavor -= (lastWaveStats.timesDown || 0) * 5;
  }
  
  // === Faction Standing ===
  const standings = gauntletState.factionStandings || {};
  let highestStanding = 0;
  Object.values(standings).forEach(standing => {
    if (standing > highestStanding) highestStanding = standing;
  });
  // High favor with any faction gives starting bonus
  if (highestStanding >= 50) baseFavor += 10;
  else if (highestStanding >= 25) baseFavor += 5;
  
  // === Rest Phase Events ===
  const restEvents = gauntletState.restEvents?.[character.id] || [];
  restEvents.forEach(event => {
    switch(event.type) {
      case 'crowd_interaction':
        baseFavor += 5; // Met fans
        break;
      case 'publicity_stunt':
        baseFavor += 8; // Staged event
        break;
      case 'scandal':
        baseFavor -= 10; // Bad press
        break;
      case 'mysterious_reputation':
        baseFavor += 3; // Intrigue
        break;
      default:
        break;
    }
  });
  
  // === Character Traits ===
  // Certain backgrounds/feats
  const background = character.background?.name || character.background;
  if (background === 'Entertainer') baseFavor += 5;
  if (background === 'Gladiator') baseFavor += 8;
  if (background === 'Criminal' || background === 'Charlatan') baseFavor -= 3; // Seen as dishonorable
  if (background === 'Noble') baseFavor += 3; // Has fans in high places
  if (background === 'Folk Hero') baseFavor += 4; // People's champion
  if (background === 'Soldier') baseFavor += 2; // Military discipline respected
  
  // === Class Bonuses ===
  const characterClass = character.class || character.classes?.[0]?.name;
  if (characterClass === 'Bard') baseFavor += 3; // Natural performer
  if (characterClass === 'Paladin') baseFavor += 2; // Honorable fighter
  if (characterClass === 'Barbarian') baseFavor += 2; // Crowd loves berserkers
  
  // === Win Streak Bonus ===
  const winStreak = gauntletState.winStreak || 0;
  if (winStreak >= 5) baseFavor += 10;
  else if (winStreak >= 3) baseFavor += 5;
  else if (winStreak >= 1) baseFavor += 2;
  
  // === Crowd Memory (favor from previous combat, decayed) ===
  const previousFavor = gauntletState.crowdFavor?.[character.id]?.current || 0;
  if (previousFavor > baseFavor) {
    // Carry over some of the previous favor (decayed by 20%)
    const carryOver = Math.floor((previousFavor - baseFavor) * 0.8);
    baseFavor += carryOver;
  }
  
  // Clamp to valid range
  return Math.max(0, Math.min(100, Math.floor(baseFavor)));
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
  const startingFavor = calculateStartingFavor(character, gauntletState);
  
  return {
    current: startingFavor,
    starting: startingFavor,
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
