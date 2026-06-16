/**
 * combatStatsTracker.js
 * Tracks and computes combat statistics for the Gauntlet victory screen
 */

// ============================================================================
// STAT DEFINITIONS
// ============================================================================

export const COMBAT_STAT_TYPES = {
  // Damage Stats
  MOST_DAMAGE_DEALT: {
    id: 'mostDamageDealt',
    icon: '🗡️',
    title: 'Most Damage Dealt',
    category: 'damage',
    flavorTexts: [
      'Left a trail of destruction',
      'Dealt devastating blows throughout combat',
      'The enemies felt every hit',
      'A force of destruction on the battlefield'
    ]
  },
  BIGGEST_HIT: {
    id: 'biggestHit',
    icon: '💥',
    title: 'Biggest Single Hit',
    category: 'damage',
    flavorTexts: [
      'One hit, massive impact',
      'A blow that shook the arena',
      'The crowd gasped at the devastation',
      'A strike for the ages'
    ]
  },
  MOST_DAMAGE_TAKEN: {
    id: 'mostDamageTaken',
    icon: '🛡️',
    title: 'Most Damage Taken',
    category: 'damage',
    flavorTexts: [
      'The party\'s shield',
      'Absorbed punishment meant for others',
      'A true tank',
      'Stood in the line of fire'
    ]
  },
  FIRST_BLOOD: {
    id: 'firstBlood',
    icon: '⚔️',
    title: 'First Blood',
    category: 'kill',
    flavorTexts: [
      'Drew first blood!',
      'Started the fight with a bang',
      'Wasted no time',
      'The opening kill'
    ]
  },
  
  // Healing Stats
  MOST_HEALING: {
    id: 'mostHealing',
    icon: '💚',
    title: 'Most Healing Done',
    category: 'healing',
    flavorTexts: [
      'Kept the party alive',
      'A true lifesaver',
      'Mended wounds throughout the battle',
      'The party\'s guardian angel'
    ]
  },
  ALLIES_SAVED: {
    id: 'alliesSaved',
    icon: '🏥',
    title: 'Allies Revived',
    category: 'healing',
    flavorTexts: [
      'Pulled allies from death\'s door',
      'No one dies on their watch',
      'A timely intervention',
      'Snatched victory from the jaws of defeat'
    ]
  },
  
  // Combat Style Stats
  CRITICAL_STRIKER: {
    id: 'criticalStriker',
    icon: '🎯',
    title: 'Critical Striker',
    category: 'combat',
    flavorTexts: [
      'Found the weak spots',
      'Precision personified',
      'When it mattered most, they delivered',
      'Critical hits galore'
    ]
  },
  FUMBLE_KING: {
    id: 'fumbleKing',
    icon: '😬',
    title: 'Fumble Champion',
    category: 'combat',
    isNegative: true,
    flavorTexts: [
      'The dice were not kind...',
      'Better luck next time',
      'At least it was entertaining',
      'The crowd loved the suspense'
    ]
  },
  CROWD_PLEASER: {
    id: 'crowdPleaser',
    icon: '🎭',
    title: 'Crowd Pleaser',
    category: 'showmanship',
    flavorTexts: [
      'Born to entertain',
      'The crowd\'s favorite',
      'Style AND substance',
      'A true gladiator'
    ]
  },
  MOST_MOBILE: {
    id: 'mostMobile',
    icon: '🏃',
    title: 'Most Mobile',
    category: 'combat',
    flavorTexts: [
      'Never stood still',
      'Danced across the battlefield',
      'Outmaneuvered the opposition',
      'Swift as the wind'
    ]
  },
  
  // Kill Stats
  MOST_KILLS: {
    id: 'mostKills',
    icon: '💀',
    title: 'Most Kills',
    category: 'kill',
    flavorTexts: [
      'The deadliest gladiator',
      'Stacked bodies high',
      'A one-person army',
      'Left none standing'
    ]
  },
  GIANT_SLAYER: {
    id: 'giantSlayer',
    icon: '👹',
    title: 'Giant Slayer',
    category: 'kill',
    flavorTexts: [
      'Slew the mightiest foe',
      'The bigger they are...',
      'Took down the champion',
      'A legendary takedown'
    ]
  },
  QUICKEST_KILLER: {
    id: 'quickestKiller',
    icon: '⚡',
    title: 'Quickest Kill',
    category: 'kill',
    flavorTexts: [
      'Wasted no time',
      'First to strike, first to kill',
      'Lightning fast',
      'Efficiency incarnate'
    ]
  },
  
  // Spell Stats
  SPELL_SLINGER: {
    id: 'spellSlinger',
    icon: '🔥',
    title: 'Spell Slinger',
    category: 'magic',
    flavorTexts: [
      'Arcane devastation unleashed',
      'Magic flowed freely',
      'The battlefield crackled with power',
      'A true arcanist'
    ]
  },
  
  // Ranged/Melee Stats
  SHARPSHOOTER: {
    id: 'sharpshooter',
    icon: '🏹',
    title: 'Sharpshooter',
    category: 'combat',
    flavorTexts: [
      'Every arrow found its mark',
      'Death from a distance',
      'Pinpoint accuracy',
      'The enemies never saw it coming'
    ]
  },
  MELEE_MASTER: {
    id: 'meleeMaster',
    icon: '⚔️',
    title: 'Melee Master',
    category: 'combat',
    flavorTexts: [
      'Up close and personal',
      'Steel met flesh repeatedly',
      'A whirlwind of blades',
      'Close combat specialist'
    ]
  },
  
  // Special Moments
  FRIENDLY_FIRE: {
    id: 'friendlyFire',
    icon: '🤝',
    title: 'Friendly Fire',
    category: 'special',
    isNegative: true,
    flavorTexts: [
      'Accidents happen...',
      'The party will remember that',
      'Communication is key',
      'Wrong target!'
    ]
  },
  LAST_STAND: {
    id: 'lastStand',
    icon: '💪',
    title: 'Last Stand',
    category: 'special',
    flavorTexts: [
      'Refused to fall',
      'Fighting on borrowed time',
      'The crowd held their breath',
      'Against all odds'
    ]
  },
  ENTERTAINER: {
    id: 'entertainer',
    icon: '🎪',
    title: 'Entertainer',
    category: 'showmanship',
    flavorTexts: [
      'The crowd roared with approval',
      'A true performer',
      'Won hearts as well as the fight',
      'Born for the arena'
    ]
  },
  
  // Enemy Stats
  MOST_DANGEROUS_ENEMY: {
    id: 'mostDangerousEnemy',
    icon: '😈',
    title: 'Most Dangerous Foe',
    category: 'enemy',
    isEnemy: true,
    flavorTexts: [
      'A worthy adversary',
      'Put up the fiercest fight',
      'Nearly turned the tide',
      'Will be remembered'
    ]
  },
  LONGEST_SURVIVOR: {
    id: 'longestSurvivor',
    icon: '⏱️',
    title: 'Longest Survivor',
    category: 'enemy',
    isEnemy: true,
    flavorTexts: [
      'Refused to die easily',
      'Stubbornly clung to life',
      'The last to fall',
      'A tenacious foe'
    ]
  },
  
  // Additional 5e Stats
  POTION_MASTER: {
    id: 'potionMaster',
    icon: '🧪',
    title: 'Potion Master',
    category: 'healing',
    flavorTexts: [
      'Brew and drink!',
      'A potion for every occasion',
      'Alchemical expertise',
      'The party pharmacist'
    ]
  },
  MARATHON_RUNNER: {
    id: 'marathonRunner',
    icon: '🏃',
    title: 'Marathon Runner',
    category: 'movement',
    flavorTexts: [
      'Covered incredible ground',
      'Swift as the wind',
      'Never stood still',
      'Always in motion'
    ]
  },
  SHOWBOAT_CHAMPION: {
    id: 'showboatChampion',
    icon: '🎭',
    title: 'Showboat Champion',
    category: 'showmanship',
    flavorTexts: [
      'Born to perform',
      'The crowd\'s darling',
      'Style over substance? Both!',
      'A true entertainer'
    ]
  },
  CROWD_SURGE: {
    id: 'crowdSurge',
    icon: '📈',
    title: 'Crowd Surge',
    category: 'showmanship',
    flavorTexts: [
      'The crowd went wild!',
      'A performance for the ages',
      'One moment, maximum impact',
      'Peak showmanship'
    ]
  },
  IRON_CONSTITUTION: {
    id: 'ironConstitution',
    icon: '💪',
    title: 'Iron Constitution',
    category: 'survival',
    flavorTexts: [
      'Resisted everything thrown at them',
      'Unshakeable fortitude',
      'Mind over matter',
      'Will of steel'
    ]
  },
  DEATH_DEFIER: {
    id: 'deathDefier',
    icon: '☠️',
    title: 'Death Defier',
    category: 'survival',
    flavorTexts: [
      'Stared death in the face',
      'Not today!',
      'Back from the brink',
      'Cheated the reaper'
    ]
  },
  OVERKILL_KING: {
    id: 'overkillKing',
    icon: '💀',
    title: 'Overkill',
    category: 'damage',
    flavorTexts: [
      'Way more than necessary',
      'Nothing left but paste',
      'Absolute annihilation',
      'Complete overkill'
    ]
  },
  SPELL_SLOT_BURNER: {
    id: 'spellSlotBurner',
    icon: '✨',
    title: 'Spell Slot Burner',
    category: 'magic',
    flavorTexts: [
      'Magic flowed freely',
      'Burned through spell slots',
      'No holding back',
      'Full magical commitment'
    ]
  },
  DAMAGE_SPONGE: {
    id: 'damageSponge',
    icon: '🧽',
    title: 'Damage Sponge',
    category: 'survival',
    flavorTexts: [
      'Absorbed punishment like a sponge',
      'The party\'s shield',
      'A true tank',
      'Hit me, I can take it'
    ]
  },
  HIT_RATE_CHAMPION: {
    id: 'hitRateChampion',
    icon: '🎯',
    title: 'Perfect Aim',
    category: 'combat',
    flavorTexts: [
      'Never missed a shot',
      'Pinpoint accuracy',
      'Every strike found its mark',
      'Flawless execution'
    ]
  },
  COMBO_MASTER: {
    id: 'comboMaster',
    icon: '⚡',
    title: 'Multi-Kill',
    category: 'kill',
    flavorTexts: [
      'Multiple kills in one turn!',
      'Cleaved through the enemy',
      'A whirlwind of destruction',
      'Efficient elimination'
    ]
  }
};

// ============================================================================
// STAT COMPUTATION
// ============================================================================

/**
 * Initialize combat stats tracker for a new combat
 * @returns {Object} Empty combat stats object
 */
export function initializeCombatStats() {
  return {
    // Per-character tracking
    characters: {}, // { [id]: CharacterCombatStats }
    // Per-enemy tracking
    enemies: {}, // { [id]: EnemyCombatStats }
    // Global combat info
    combatInfo: {
      startTime: Date.now(),
      endTime: null,
      totalRounds: 0,
      firstBloodCharacterId: null,
      firstBloodEnemyId: null,
      firstBloodRound: null,
      firstKillCharacterId: null,
      firstKillEnemyId: null,
      firstKillRound: null
    }
  };
}

/**
 * Initialize stats for a single character
 * @param {string} id - Character ID
 * @param {string} name - Character name
 * @param {string} portraitPath - Token image path
 * @returns {Object} Character combat stats object
 */
export function initializeCharacterStats(id, name, portraitPath) {
  return {
    id,
    name,
    portraitPath,
    isPlayer: true,
    
    // Damage
    damageDealt: 0,
    damageDealtByType: {}, // { slashing: 10, fire: 5 }
    biggestHit: 0,
    biggestHitTarget: null,
    biggestHitWeapon: null,
    damageTaken: 0,
    
    // Healing
    healingDone: 0,
    healingReceived: 0,
    alliesRevived: 0,
    
    // Attacks
    attacksMade: 0,
    attacksHit: 0,
    criticalHits: 0,
    criticalMisses: 0, // Natural 1s
    
    // Spells
    spellsCast: 0,
    spellDamage: 0,
    cantripsUsed: 0,
    
    // Combat Types
    meleeDamage: 0,
    rangedDamage: 0,
    
    // Kills
    kills: 0,
    killList: [], // [{ enemyId, enemyName, enemyCR, round, weapon }]
    highestCRKill: 0,
    highestCRKillName: null,
    
    // Movement
    squaresMoved: 0,
    
    // Showmanship
    showboatAttempts: 0,
    showboatSuccesses: 0,
    crowdFavorGained: 0,
    crowdFavorLost: 0,
    
    // Special
    friendlyFireIncidents: 0,
    friendlyFireDamage: 0,
    foughtAtLowHP: false, // Fought while at 25% or less HP
    turnsAtOneHP: 0,
    
    // Timing
    firstKillRound: null,
    roundsActive: 0
  };
}

/**
 * Initialize stats for an enemy
 * @param {string} id - Enemy ID
 * @param {string} name - Enemy name
 * @param {string} portraitPath - Token image path
 * @param {number} cr - Challenge rating
 * @returns {Object} Enemy combat stats object
 */
export function initializeEnemyStats(id, name, portraitPath, cr = 0) {
  return {
    id,
    name,
    portraitPath,
    isPlayer: false,
    cr: cr,
    
    // Combat
    damageDealt: 0,
    damageTaken: 0,
    attacksMade: 0,
    attacksHit: 0,
    
    // Survival
    roundsSurvived: 0,
    killedByCharacterId: null,
    killedByWeapon: null,
    deathRound: null,
    
    // Starting HP for tracking
    startingHP: 0,
    maxHP: 0
  };
}

/**
 * Record damage dealt by a character
 * @param {Object} stats - Combat stats object
 * @param {string} attackerId - ID of attacking character
 * @param {string} targetId - ID of target
 * @param {number} damage - Damage amount
 * @param {Object} options - Additional options
 */
export function recordDamageDealt(stats, attackerId, targetId, damage, options = {}) {
  const { 
    damageType = 'unknown',
    weapon = null,
    isSpell = false,
    isCritical = false,
    isRanged = false,
    isFriendlyFire = false,
    round = 1
  } = options;
  
  // Ensure character stats exist
  if (!stats.characters[attackerId]) {
    console.warn('[CombatStats] Attacker not found:', attackerId);
    return;
  }
  
  const charStats = stats.characters[attackerId];
  
  // Update damage totals
  charStats.damageDealt += damage;
  
  // Track by damage type
  if (!charStats.damageDealtByType[damageType]) {
    charStats.damageDealtByType[damageType] = 0;
  }
  charStats.damageDealtByType[damageType] += damage;
  
  // Track biggest hit
  if (damage > charStats.biggestHit) {
    charStats.biggestHit = damage;
    charStats.biggestHitTarget = targetId;
    charStats.biggestHitWeapon = weapon;
  }
  
  // Track spell/melee/ranged damage
  if (isSpell) {
    charStats.spellDamage += damage;
  } else if (isRanged) {
    charStats.rangedDamage += damage;
  } else {
    charStats.meleeDamage += damage;
  }
  
  // Track friendly fire
  if (isFriendlyFire) {
    charStats.friendlyFireIncidents++;
    charStats.friendlyFireDamage += damage;
  }
  
  // Track first blood
  if (!stats.combatInfo.firstBloodCharacterId && damage > 0) {
    stats.combatInfo.firstBloodCharacterId = attackerId;
    stats.combatInfo.firstBloodEnemyId = targetId;
    stats.combatInfo.firstBloodRound = round;
  }
  
  // Update enemy damage taken
  if (stats.enemies[targetId]) {
    stats.enemies[targetId].damageTaken += damage;
  }
}

/**
 * Record damage taken by a character
 * @param {Object} stats - Combat stats object
 * @param {string} characterId - ID of character taking damage
 * @param {number} damage - Damage amount
 * @param {Object} options - Additional options
 */
export function recordDamageTaken(stats, characterId, damage, options = {}) {
  const { currentHP = 0, maxHP = 1 } = options;
  
  if (!stats.characters[characterId]) {
    console.warn('[CombatStats] Character not found:', characterId);
    return;
  }
  
  const charStats = stats.characters[characterId];
  charStats.damageTaken += damage;
  
  // Track low HP combat
  const hpPercent = currentHP / maxHP;
  if (hpPercent <= 0.25) {
    charStats.foughtAtLowHP = true;
  }
  if (currentHP === 1) {
    charStats.turnsAtOneHP++;
  }
}

/**
 * Record an attack attempt
 * @param {Object} stats - Combat stats object
 * @param {string} attackerId - ID of attacker
 * @param {boolean} hit - Whether attack hit
 * @param {Object} options - Additional options
 */
export function recordAttack(stats, attackerId, hit, options = {}) {
  const { isCritical = false, isFumble = false, isSpell = false } = options;
  
  if (!stats.characters[attackerId]) return;
  
  const charStats = stats.characters[attackerId];
  charStats.attacksMade++;
  
  if (hit) {
    charStats.attacksHit++;
  }
  
  if (isCritical) {
    charStats.criticalHits++;
  }
  
  if (isFumble) {
    charStats.criticalMisses++;
  }
  
  if (isSpell) {
    charStats.spellsCast++;
  }
}

/**
 * Record a kill
 * @param {Object} stats - Combat stats object
 * @param {string} killerId - ID of character who got the kill
 * @param {string} enemyId - ID of killed enemy
 * @param {Object} options - Additional options
 */
export function recordKill(stats, killerId, enemyId, options = {}) {
  const { round = 1, weapon = null } = options;
  
  if (!stats.characters[killerId]) return;
  
  const charStats = stats.characters[killerId];
  const enemyStats = stats.enemies[enemyId];
  
  charStats.kills++;
  
  // Track first kill
  if (charStats.firstKillRound === null) {
    charStats.firstKillRound = round;
  }
  
  // Global first kill
  if (!stats.combatInfo.firstKillCharacterId) {
    stats.combatInfo.firstKillCharacterId = killerId;
    stats.combatInfo.firstKillEnemyId = enemyId;
    stats.combatInfo.firstKillRound = round;
  }
  
  // Track kill details
  if (enemyStats) {
    const killInfo = {
      enemyId,
      enemyName: enemyStats.name,
      enemyCR: enemyStats.cr,
      round,
      weapon
    };
    charStats.killList.push(killInfo);
    
    // Track highest CR kill
    if (enemyStats.cr > charStats.highestCRKill) {
      charStats.highestCRKill = enemyStats.cr;
      charStats.highestCRKillName = enemyStats.name;
    }
    
    // Update enemy death info
    enemyStats.killedByCharacterId = killerId;
    enemyStats.killedByWeapon = weapon;
    enemyStats.deathRound = round;
  }
}

/**
 * Record healing done
 * @param {Object} stats - Combat stats object
 * @param {string} healerId - ID of healer
 * @param {string} targetId - ID of heal target
 * @param {number} amount - Healing amount
 * @param {Object} options - Additional options
 */
export function recordHealing(stats, healerId, targetId, amount, options = {}) {
  const { wasRevive = false } = options;
  
  if (stats.characters[healerId]) {
    stats.characters[healerId].healingDone += amount;
    if (wasRevive) {
      stats.characters[healerId].alliesRevived++;
    }
  }
  
  if (stats.characters[targetId]) {
    stats.characters[targetId].healingReceived += amount;
  }
}

/**
 * Record movement
 * @param {Object} stats - Combat stats object
 * @param {string} characterId - ID of character
 * @param {number} squares - Number of squares moved
 */
export function recordMovement(stats, characterId, squares) {
  if (stats.characters[characterId]) {
    stats.characters[characterId].squaresMoved += squares;
  }
}

/**
 * Record showboat attempt
 * @param {Object} stats - Combat stats object
 * @param {string} characterId - ID of character
 * @param {boolean} success - Whether showboat succeeded
 * @param {number} favorChange - Crowd favor change
 */
export function recordShowboat(stats, characterId, success, favorChange = 0) {
  if (!stats.characters[characterId]) return;
  
  const charStats = stats.characters[characterId];
  charStats.showboatAttempts++;
  
  if (success) {
    charStats.showboatSuccesses++;
  }
  
  if (favorChange > 0) {
    charStats.crowdFavorGained += favorChange;
  } else {
    charStats.crowdFavorLost += Math.abs(favorChange);
  }
}

/**
 * Update round survived for all enemies still alive
 * @param {Object} stats - Combat stats object
 * @param {number} round - Current round number
 */
export function updateRoundSurvived(stats, round) {
  stats.combatInfo.totalRounds = round;
  
  Object.values(stats.enemies).forEach(enemy => {
    if (enemy.deathRound === null) {
      enemy.roundsSurvived = round;
    }
  });
}

// ============================================================================
// STAT COMPUTATION FOR DISPLAY
// ============================================================================

/**
 * Compute displayable combat stats from raw tracking data
 * @param {Object} stats - Combat stats object
 * @param {Object} options - Options for stat filtering
 * @returns {Array} Array of stat display objects
 */
export function computeDisplayStats(stats, options = {}) {
  const { maxStats = 12, includeEnemyStats = true } = options;
  
  const displayStats = [];
  const characters = Object.values(stats.characters);
  const enemies = Object.values(stats.enemies);
  
  if (characters.length === 0) return displayStats;
  
  // Helper to add a stat if it meets threshold
  const addStat = (statType, entity, value, extra = {}) => {
    if (value === 0 || value === null) return;
    
    const statDef = COMBAT_STAT_TYPES[statType];
    if (!statDef) return;
    
    displayStats.push({
      ...statDef,
      entity: {
        id: entity.id,
        name: entity.name,
        portraitPath: entity.portraitPath,
        isPlayer: entity.isPlayer !== false
      },
      value,
      flavorText: statDef.flavorTexts[Math.floor(Math.random() * statDef.flavorTexts.length)],
      ...extra
    });
  };
  
  // === DAMAGE STATS ===
  
  // Most Damage Dealt
  const topDamageDealer = characters.reduce((max, c) => 
    c.damageDealt > (max?.damageDealt || 0) ? c : max, null);
  if (topDamageDealer?.damageDealt > 0) {
    addStat('MOST_DAMAGE_DEALT', topDamageDealer, topDamageDealer.damageDealt, {
      valueLabel: `${topDamageDealer.damageDealt} damage`
    });
  }
  
  // Biggest Hit
  const biggestHitter = characters.reduce((max, c) => 
    c.biggestHit > (max?.biggestHit || 0) ? c : max, null);
  if (biggestHitter?.biggestHit > 0) {
    // Get target info if available
    const targetEntity = biggestHitter.biggestHitTarget 
      ? enemies.find(e => e.id === biggestHitter.biggestHitTarget) 
      : null;
    addStat('BIGGEST_HIT', biggestHitter, biggestHitter.biggestHit, {
      valueLabel: `${biggestHitter.biggestHit} damage${targetEntity ? ` to ${targetEntity.name}` : ' in one hit'}`,
      secondaryEntity: targetEntity ? {
        id: targetEntity.id,
        name: targetEntity.name,
        portraitPath: targetEntity.portraitPath,
        isPlayer: false
      } : null
    });
  }
  
  // Most Damage Taken
  const tankiest = characters.reduce((max, c) => 
    c.damageTaken > (max?.damageTaken || 0) ? c : max, null);
  if (tankiest?.damageTaken > 0) {
    addStat('MOST_DAMAGE_TAKEN', tankiest, tankiest.damageTaken, {
      valueLabel: `${tankiest.damageTaken} damage absorbed`
    });
  }
  
  // === KILL STATS ===
  
  // First Blood
  if (stats.combatInfo.firstKillCharacterId) {
    const firstKiller = stats.characters[stats.combatInfo.firstKillCharacterId];
    const firstVictim = stats.enemies[stats.combatInfo.firstKillEnemyId];
    if (firstKiller) {
      addStat('FIRST_BLOOD', firstKiller, stats.combatInfo.firstKillRound, {
        valueLabel: `Killed ${firstVictim?.name || 'an enemy'} on round ${stats.combatInfo.firstKillRound}`,
        secondaryEntity: firstVictim ? {
          id: firstVictim.id,
          name: firstVictim.name,
          portraitPath: firstVictim.portraitPath,
          isPlayer: false
        } : null
      });
    }
  }
  
  // Most Kills
  const topKiller = characters.reduce((max, c) => 
    c.kills > (max?.kills || 0) ? c : max, null);
  if (topKiller?.kills > 1) { // Only show if more than 1 kill
    addStat('MOST_KILLS', topKiller, topKiller.kills, {
      valueLabel: `${topKiller.kills} kills`
    });
  }
  
  // Giant Slayer (highest CR kill)
  const giantSlayer = characters.reduce((max, c) => 
    c.highestCRKill > (max?.highestCRKill || 0) ? c : max, null);
  if (giantSlayer?.highestCRKill >= 1) {
    // Find the enemy for portrait
    const giantEnemy = enemies.find(e => e.name === giantSlayer.highestCRKillName);
    addStat('GIANT_SLAYER', giantSlayer, giantSlayer.highestCRKill, {
      valueLabel: `Killed ${giantSlayer.highestCRKillName} (CR ${giantSlayer.highestCRKill})`,
      secondaryEntity: giantEnemy ? {
        id: giantEnemy.id,
        name: giantEnemy.name,
        portraitPath: giantEnemy.portraitPath,
        isPlayer: false
      } : null
    });
  }
  
  // Quickest Kill
  const quickestKiller = characters.reduce((min, c) => 
    c.firstKillRound !== null && (min === null || c.firstKillRound < min.firstKillRound) ? c : min, null);
  if (quickestKiller?.firstKillRound === 1) {
    addStat('QUICKEST_KILLER', quickestKiller, quickestKiller.firstKillRound, {
      valueLabel: 'First round kill'
    });
  }
  
  // === HEALING STATS ===
  
  // Most Healing
  const topHealer = characters.reduce((max, c) => 
    c.healingDone > (max?.healingDone || 0) ? c : max, null);
  if (topHealer?.healingDone > 0) {
    addStat('MOST_HEALING', topHealer, topHealer.healingDone, {
      valueLabel: `${topHealer.healingDone} HP healed`
    });
  }
  
  // Allies Saved
  const reviver = characters.find(c => c.alliesRevived > 0);
  if (reviver) {
    addStat('ALLIES_SAVED', reviver, reviver.alliesRevived, {
      valueLabel: `${reviver.alliesRevived} ${reviver.alliesRevived === 1 ? 'ally' : 'allies'} saved`
    });
  }
  
  // === COMBAT STYLE STATS ===
  
  // Critical Striker
  const critKing = characters.reduce((max, c) => 
    c.criticalHits > (max?.criticalHits || 0) ? c : max, null);
  if (critKing?.criticalHits > 0) {
    addStat('CRITICAL_STRIKER', critKing, critKing.criticalHits, {
      valueLabel: `${critKing.criticalHits} critical ${critKing.criticalHits === 1 ? 'hit' : 'hits'}`
    });
  }
  
  // Fumble King (only if 2+ fumbles)
  const fumbleKing = characters.reduce((max, c) => 
    c.criticalMisses > (max?.criticalMisses || 0) ? c : max, null);
  if (fumbleKing?.criticalMisses >= 2) {
    addStat('FUMBLE_KING', fumbleKing, fumbleKing.criticalMisses, {
      valueLabel: `${fumbleKing.criticalMisses} natural 1s`
    });
  }
  
  // Most Mobile
  const mostMobile = characters.reduce((max, c) => 
    c.squaresMoved > (max?.squaresMoved || 0) ? c : max, null);
  if (mostMobile?.squaresMoved > 20) { // Only show if significant movement
    addStat('MOST_MOBILE', mostMobile, mostMobile.squaresMoved, {
      valueLabel: `${mostMobile.squaresMoved * 5} feet traveled`
    });
  }
  
  // === MAGIC STATS ===
  
  // Spell Slinger
  const spellSlinger = characters.reduce((max, c) => 
    c.spellDamage > (max?.spellDamage || 0) ? c : max, null);
  if (spellSlinger?.spellDamage > 10) {
    addStat('SPELL_SLINGER', spellSlinger, spellSlinger.spellDamage, {
      valueLabel: `${spellSlinger.spellDamage} spell damage`
    });
  }
  
  // Sharpshooter (ranged damage)
  const sharpshooter = characters.reduce((max, c) => 
    c.rangedDamage > (max?.rangedDamage || 0) ? c : max, null);
  if (sharpshooter?.rangedDamage > 15) {
    addStat('SHARPSHOOTER', sharpshooter, sharpshooter.rangedDamage, {
      valueLabel: `${sharpshooter.rangedDamage} ranged damage`
    });
  }
  
  // Melee Master
  const meleeMaster = characters.reduce((max, c) => 
    c.meleeDamage > (max?.meleeDamage || 0) ? c : max, null);
  if (meleeMaster?.meleeDamage > 15 && meleeMaster.id !== topDamageDealer?.id) {
    addStat('MELEE_MASTER', meleeMaster, meleeMaster.meleeDamage, {
      valueLabel: `${meleeMaster.meleeDamage} melee damage`
    });
  }
  
  // === SHOWMANSHIP STATS ===
  
  // Crowd Pleaser
  const showman = characters.reduce((max, c) => 
    c.showboatSuccesses > (max?.showboatSuccesses || 0) ? c : max, null);
  if (showman?.showboatSuccesses > 0) {
    addStat('CROWD_PLEASER', showman, showman.showboatSuccesses, {
      valueLabel: `${showman.showboatSuccesses} successful showboats`
    });
  }
  
  // Entertainer (most crowd favor)
  const entertainer = characters.reduce((max, c) => 
    c.crowdFavorGained > (max?.crowdFavorGained || 0) ? c : max, null);
  if (entertainer?.crowdFavorGained > 5) {
    addStat('ENTERTAINER', entertainer, entertainer.crowdFavorGained, {
      valueLabel: `+${entertainer.crowdFavorGained} crowd favor`
    });
  }
  
  // === SPECIAL MOMENTS ===
  
  // Friendly Fire
  const friendlyFirer = characters.find(c => c.friendlyFireIncidents > 0);
  if (friendlyFirer) {
    addStat('FRIENDLY_FIRE', friendlyFirer, friendlyFirer.friendlyFireDamage, {
      valueLabel: `${friendlyFirer.friendlyFireDamage} damage to allies`
    });
  }
  
  // Last Stand
  const lastStander = characters.find(c => c.foughtAtLowHP || c.turnsAtOneHP > 0);
  if (lastStander) {
    addStat('LAST_STAND', lastStander, lastStander.turnsAtOneHP || 1, {
      valueLabel: 'Fought while near death'
    });
  }
  
  // === ADDITIONAL 5E STATS ===
  
  // Marathon Runner (most distance traveled)
  const marathonRunner = characters.reduce((max, c) => 
    c.squaresMoved > (max?.squaresMoved || 0) ? c : max, null);
  if (marathonRunner?.squaresMoved > 30) { // At least 150 feet
    addStat('MARATHON_RUNNER', marathonRunner, marathonRunner.squaresMoved * 5, {
      valueLabel: `${marathonRunner.squaresMoved * 5} feet traveled`
    });
  }
  
  // Showboat Champion (most showboat attempts)
  const showboatChamp = characters.reduce((max, c) => 
    c.showboatAttempts > (max?.showboatAttempts || 0) ? c : max, null);
  if (showboatChamp?.showboatAttempts > 2) {
    const successRate = Math.round((showboatChamp.showboatSuccesses / showboatChamp.showboatAttempts) * 100);
    addStat('SHOWBOAT_CHAMPION', showboatChamp, showboatChamp.showboatAttempts, {
      valueLabel: `${showboatChamp.showboatAttempts} showboats (${successRate}% success)`
    });
  }
  
  // Crowd Surge (most favor gained in one round) - requires maxFavorGainedInRound field
  const crowdSurger = characters.reduce((max, c) => 
    (c.maxFavorGainedInRound || 0) > (max?.maxFavorGainedInRound || 0) ? c : max, null);
  if (crowdSurger?.maxFavorGainedInRound > 10) {
    addStat('CROWD_SURGE', crowdSurger, crowdSurger.maxFavorGainedInRound, {
      valueLabel: `+${crowdSurger.maxFavorGainedInRound} favor in one round!`
    });
  }
  
  // Hit Rate Champion (best accuracy)
  const hitRateChamp = characters.reduce((max, c) => {
    if (c.attacksMade < 3) return max; // Need at least 3 attacks
    const hitRate = c.attacksHit / c.attacksMade;
    const maxRate = max?.attacksMade > 0 ? max.attacksHit / max.attacksMade : 0;
    return hitRate > maxRate ? c : max;
  }, null);
  if (hitRateChamp?.attacksMade >= 3) {
    const hitRate = Math.round((hitRateChamp.attacksHit / hitRateChamp.attacksMade) * 100);
    if (hitRate >= 80) {
      addStat('HIT_RATE_CHAMPION', hitRateChamp, hitRate, {
        valueLabel: `${hitRate}% hit rate (${hitRateChamp.attacksHit}/${hitRateChamp.attacksMade})`
      });
    }
  }
  
  // === ENEMY STATS ===
  
  if (includeEnemyStats && enemies.length > 0) {
    // Most Dangerous Enemy
    const dangerousEnemy = enemies.reduce((max, e) => 
      e.damageDealt > (max?.damageDealt || 0) ? e : max, null);
    if (dangerousEnemy?.damageDealt > 0) {
      addStat('MOST_DANGEROUS_ENEMY', dangerousEnemy, dangerousEnemy.damageDealt, {
        valueLabel: `Dealt ${dangerousEnemy.damageDealt} damage`
      });
    }
    
    // Longest Survivor
    const longestSurvivor = enemies.reduce((max, e) => 
      e.roundsSurvived > (max?.roundsSurvived || 0) ? e : max, null);
    if (longestSurvivor?.roundsSurvived > 1) {
      addStat('LONGEST_SURVIVOR', longestSurvivor, longestSurvivor.roundsSurvived, {
        valueLabel: `Survived ${longestSurvivor.roundsSurvived} rounds`
      });
    }
  }
  
  // Sort by priority: positive player stats first, then negative, then enemy
  const priorityOrder = {
    damage: 1,
    kill: 2,
    healing: 3,
    combat: 4,
    magic: 5,
    showmanship: 6,
    special: 7,
    enemy: 8
  };
  
  displayStats.sort((a, b) => {
    // Negative stats go to the end
    if (a.isNegative && !b.isNegative) return 1;
    if (!a.isNegative && b.isNegative) return -1;
    
    // Enemy stats go after player stats
    if (a.isEnemy && !b.isEnemy) return 1;
    if (!a.isEnemy && b.isEnemy) return -1;
    
    // Sort by category priority
    return (priorityOrder[a.category] || 99) - (priorityOrder[b.category] || 99);
  });
  
  // Limit number of stats
  return displayStats.slice(0, maxStats);
}

/**
 * Generate mock stats for testing/demo purposes
 * @param {Array} characters - Array of character data
 * @param {Array} enemies - Array of enemy data
 * @returns {Object} Combat stats with random data
 */
export function generateMockStats(characters = [], enemies = []) {
  const stats = initializeCombatStats();
  
  // Initialize characters
  characters.forEach(char => {
    const charStats = initializeCharacterStats(char.id, char.name, char.portraitPath);
    
    // Generate random stats
    charStats.damageDealt = Math.floor(Math.random() * 100) + 20;
    charStats.biggestHit = Math.floor(Math.random() * 30) + 10;
    charStats.damageTaken = Math.floor(Math.random() * 50);
    charStats.kills = Math.floor(Math.random() * 4);
    charStats.criticalHits = Math.floor(Math.random() * 3);
    charStats.criticalMisses = Math.floor(Math.random() * 2);
    charStats.squaresMoved = Math.floor(Math.random() * 40) + 10;
    charStats.healingDone = Math.random() > 0.7 ? Math.floor(Math.random() * 30) : 0;
    charStats.spellDamage = Math.random() > 0.5 ? Math.floor(Math.random() * 40) : 0;
    charStats.meleeDamage = charStats.damageDealt - charStats.spellDamage;
    charStats.showboatSuccesses = Math.random() > 0.6 ? Math.floor(Math.random() * 2) : 0;
    charStats.crowdFavorGained = charStats.showboatSuccesses * (Math.floor(Math.random() * 5) + 3);
    
    if (charStats.kills > 0) {
      charStats.firstKillRound = Math.floor(Math.random() * 3) + 1;
      charStats.highestCRKill = Math.random() > 0.5 ? 1 : 0.25;
      charStats.highestCRKillName = 'Goblin';
    }
    
    stats.characters[char.id] = charStats;
  });
  
  // Initialize enemies
  enemies.forEach((enemy, index) => {
    const enemyStats = initializeEnemyStats(enemy.id, enemy.name, enemy.portraitPath, enemy.cr || 0.25);
    
    enemyStats.damageDealt = Math.floor(Math.random() * 30);
    enemyStats.roundsSurvived = Math.floor(Math.random() * 4) + 1;
    enemyStats.deathRound = enemyStats.roundsSurvived;
    
    stats.enemies[enemy.id] = enemyStats;
  });
  
  // Set first kill info
  if (characters.length > 0) {
    const firstKiller = characters[Math.floor(Math.random() * characters.length)];
    stats.combatInfo.firstKillCharacterId = firstKiller.id;
    stats.combatInfo.firstKillRound = 1;
    if (enemies.length > 0) {
      stats.combatInfo.firstKillEnemyId = enemies[0].id;
    }
  }
  
  stats.combatInfo.totalRounds = 4;
  stats.combatInfo.endTime = Date.now();
  
  return stats;
}

export default {
  COMBAT_STAT_TYPES,
  initializeCombatStats,
  initializeCharacterStats,
  initializeEnemyStats,
  recordDamageDealt,
  recordDamageTaken,
  recordAttack,
  recordKill,
  recordHealing,
  recordMovement,
  recordShowboat,
  updateRoundSurvived,
  computeDisplayStats,
  generateMockStats
};
