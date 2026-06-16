/**
 * Combat Stats Reducer
 * Tracks combat statistics during gauntlet fights for the victory screen display
 */

/**
 * Initialize combat stats for a new fight
 */
const initializeCombatStats = (characters, enemies) => {
  const stats = {
    characters: {},
    enemies: {},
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

  // Initialize character stats
  characters.forEach(char => {
    stats.characters[char.id] = {
      id: char.id,
      name: char.name,
      portraitPath: char.portraitPath || char.images?.token || char.images?.portrait,
      characterClass: char.characterClass || char.class,
      isPlayer: true,
      
      // Damage
      damageDealt: 0,
      damageDealtByType: {},
      biggestHit: 0,
      biggestHitTarget: null,
      biggestHitTargetName: null,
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
      criticalMisses: 0,
      
      // Spells
      spellsCast: 0,
      spellDamage: 0,
      
      // Combat Types
      meleeDamage: 0,
      rangedDamage: 0,
      
      // Kills
      kills: 0,
      killList: [],
      highestCRKill: 0,
      highestCRKillName: null,
      
      // Movement
      squaresMoved: 0,
      
      // Showmanship
      showboatAttempts: 0,
      showboatSuccesses: 0,
      crowdFavorGained: 0,
      
      // Special
      friendlyFireIncidents: 0,
      friendlyFireDamage: 0,
      foughtAtLowHP: false,
      
      // Timing
      firstKillRound: null,
      roundsActive: 0
    };
  });

  // Initialize enemy stats
  enemies.forEach(enemy => {
    stats.enemies[enemy.id] = {
      id: enemy.id,
      name: enemy.name,
      portraitPath: enemy.portraitPath,
      isPlayer: false,
      cr: enemy.cr || 0,
      
      // Combat
      damageDealt: 0,
      damageTaken: 0,
      attacksMade: 0,
      attacksHit: 0,
      
      // Survival
      roundsSurvived: 0,
      killedByCharacterId: null,
      killedByCharacterName: null,
      killedByWeapon: null,
      deathRound: null,
      
      // Starting HP
      startingHP: enemy.hp || enemy.maxHp || 0,
      maxHP: enemy.maxHp || enemy.hp || 0
    };
  });

  return stats;
};

export const combatStatsReducer = (state, action) => {
  switch (action.type) {
    case 'INIT_COMBAT_STATS': {
      const { characters, enemies } = action.payload;
      const combatStats = initializeCombatStats(characters, enemies);
      
      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats
        }
      };
    }

    case 'RECORD_COMBAT_DAMAGE': {
      const { 
        attackerId, 
        targetId, 
        damage, 
        damageType = 'unknown',
        weapon = null,
        isSpell = false,
        isCritical = false,
        isRanged = false,
        isFriendlyFire = false,
        round = 1,
        attackerName = null,
        targetName = null
      } = action.payload;

      const combatStats = state.gauntletState?.combatStats;
      if (!combatStats) return null;

      const newStats = JSON.parse(JSON.stringify(combatStats));

      // Update attacker stats (if player)
      if (newStats.characters[attackerId]) {
        const charStats = newStats.characters[attackerId];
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
          charStats.biggestHitTargetName = targetName || newStats.enemies[targetId]?.name;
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
        if (!newStats.combatInfo.firstBloodCharacterId && damage > 0 && !isFriendlyFire) {
          newStats.combatInfo.firstBloodCharacterId = attackerId;
          newStats.combatInfo.firstBloodEnemyId = targetId;
          newStats.combatInfo.firstBloodRound = round;
        }
      }

      // Update enemy attacker stats (if enemy dealt damage)
      if (newStats.enemies[attackerId]) {
        newStats.enemies[attackerId].damageDealt += damage;
      }

      // Update target damage taken
      if (newStats.characters[targetId]) {
        newStats.characters[targetId].damageTaken += damage;
      }
      if (newStats.enemies[targetId]) {
        newStats.enemies[targetId].damageTaken += damage;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats: newStats
        }
      };
    }

    case 'RECORD_COMBAT_ATTACK': {
      const { 
        attackerId, 
        hit, 
        isCritical = false, 
        isFumble = false, 
        isSpell = false 
      } = action.payload;

      const combatStats = state.gauntletState?.combatStats;
      if (!combatStats) return null;

      const newStats = JSON.parse(JSON.stringify(combatStats));

      if (newStats.characters[attackerId]) {
        const charStats = newStats.characters[attackerId];
        charStats.attacksMade++;
        if (hit) charStats.attacksHit++;
        if (isCritical) charStats.criticalHits++;
        if (isFumble) charStats.criticalMisses++;
        if (isSpell) charStats.spellsCast++;
      }

      if (newStats.enemies[attackerId]) {
        const enemyStats = newStats.enemies[attackerId];
        enemyStats.attacksMade++;
        if (hit) enemyStats.attacksHit++;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats: newStats
        }
      };
    }

    case 'RECORD_COMBAT_KILL': {
      const { 
        killerId, 
        enemyId, 
        round = 1, 
        weapon = null,
        killerName = null
      } = action.payload;

      const combatStats = state.gauntletState?.combatStats;
      if (!combatStats) return null;

      const newStats = JSON.parse(JSON.stringify(combatStats));
      const enemyStats = newStats.enemies[enemyId];

      if (newStats.characters[killerId] && enemyStats) {
        const charStats = newStats.characters[killerId];
        charStats.kills++;

        // Track first kill for this character
        if (charStats.firstKillRound === null) {
          charStats.firstKillRound = round;
        }

        // Global first kill
        if (!newStats.combatInfo.firstKillCharacterId) {
          newStats.combatInfo.firstKillCharacterId = killerId;
          newStats.combatInfo.firstKillEnemyId = enemyId;
          newStats.combatInfo.firstKillRound = round;
        }

        // Track kill details
        charStats.killList.push({
          enemyId,
          enemyName: enemyStats.name,
          enemyCR: enemyStats.cr,
          round,
          weapon
        });

        // Track highest CR kill
        if (enemyStats.cr > charStats.highestCRKill) {
          charStats.highestCRKill = enemyStats.cr;
          charStats.highestCRKillName = enemyStats.name;
        }

        // Update enemy death info
        enemyStats.killedByCharacterId = killerId;
        enemyStats.killedByCharacterName = killerName || newStats.characters[killerId]?.name;
        enemyStats.killedByWeapon = weapon;
        enemyStats.deathRound = round;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats: newStats
        }
      };
    }

    case 'RECORD_COMBAT_HEALING': {
      const { healerId, targetId, amount, wasRevive = false } = action.payload;

      const combatStats = state.gauntletState?.combatStats;
      if (!combatStats) return null;

      const newStats = JSON.parse(JSON.stringify(combatStats));

      if (newStats.characters[healerId]) {
        newStats.characters[healerId].healingDone += amount;
        if (wasRevive) {
          newStats.characters[healerId].alliesRevived++;
        }
      }

      if (newStats.characters[targetId]) {
        newStats.characters[targetId].healingReceived += amount;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats: newStats
        }
      };
    }

    case 'RECORD_COMBAT_MOVEMENT': {
      const { characterId, squares } = action.payload;

      const combatStats = state.gauntletState?.combatStats;
      if (!combatStats) return null;

      const newStats = JSON.parse(JSON.stringify(combatStats));

      if (newStats.characters[characterId]) {
        newStats.characters[characterId].squaresMoved += squares;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats: newStats
        }
      };
    }

    case 'RECORD_COMBAT_SHOWBOAT': {
      const { characterId, success, favorChange = 0 } = action.payload;

      const combatStats = state.gauntletState?.combatStats;
      if (!combatStats) return null;

      const newStats = JSON.parse(JSON.stringify(combatStats));

      if (newStats.characters[characterId]) {
        const charStats = newStats.characters[characterId];
        charStats.showboatAttempts++;
        if (success) {
          charStats.showboatSuccesses++;
        }
        if (favorChange > 0) {
          charStats.crowdFavorGained += favorChange;
        }
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats: newStats
        }
      };
    }

    case 'UPDATE_COMBAT_ROUND': {
      const { round } = action.payload;

      const combatStats = state.gauntletState?.combatStats;
      if (!combatStats) return null;

      const newStats = JSON.parse(JSON.stringify(combatStats));
      newStats.combatInfo.totalRounds = round;

      // Update rounds survived for enemies still alive
      Object.values(newStats.enemies).forEach(enemy => {
        if (enemy.deathRound === null) {
          enemy.roundsSurvived = round;
        }
      });

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats: newStats
        }
      };
    }

    case 'RECORD_LOW_HP_COMBAT': {
      const { characterId } = action.payload;

      const combatStats = state.gauntletState?.combatStats;
      if (!combatStats) return null;

      const newStats = JSON.parse(JSON.stringify(combatStats));

      if (newStats.characters[characterId]) {
        newStats.characters[characterId].foughtAtLowHP = true;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats: newStats
        }
      };
    }

    case 'FINALIZE_COMBAT_STATS': {
      const combatStats = state.gauntletState?.combatStats;
      if (!combatStats) return null;

      const newStats = JSON.parse(JSON.stringify(combatStats));
      newStats.combatInfo.endTime = Date.now();

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats: newStats
        }
      };
    }

    case 'CLEAR_COMBAT_STATS': {
      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          combatStats: null
        }
      };
    }

    default:
      return null;
  }
};
