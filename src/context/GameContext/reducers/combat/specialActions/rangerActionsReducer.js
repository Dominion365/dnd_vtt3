/**
 * Ranger Actions Reducer - Handles Ranger Hunter's Mark and abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

import { 
  getWisdomModifier, 
  getRangerSaveDC, 
  getHuntersMarkUses, 
  getHuntersMarkDamageDie,
  hasUnlimitedHuntersMark,
  hasTireless,
  getTirelessUses,
  hasNaturesVeil,
  getNaturesVeilUses,
  hasRelentlessHunter,
  hasPreciseHunter,
  isGloomStalker,
  getDreadAmbusherDetails,
  hasStalkersFlurry,
  hasShadowyDodge,
  isHunter,
  getHuntersPreyChoice,
  getDefensiveTacticsChoice,
  isFeyWanderer,
  getDreadfulStrikesDetails,
  hasBeguilingTwist,
  hasMistyWanderer,
  isBeastMaster,
  getBeastCompanionStats
} from '../../../../../utils/rangerUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../../../../../models/PlayerCharacter.js';

export const rangerActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // HUNTER'S MARK ACTIONS (XPHB 2024)
    // ========================================================================
    
    case 'CAST_HUNTERS_MARK': {
      // Ranger casts Hunter's Mark (free cast from Favored Enemy)
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      const level = ranger.level || 1;
      const maxUses = getHuntersMarkUses(level);
      const isUnlimited = hasUnlimitedHuntersMark(level);
      
      // Get current uses from ranger state
      const favoredEnemy = ranger.favoredEnemy || { 
        uses: { max: maxUses === -1 ? 999 : maxUses, current: maxUses === -1 ? 999 : maxUses } 
      };
      
      // Check if uses available (unless unlimited)
      if (!isUnlimited && favoredEnemy.uses.current < 1) {
        return state; // No uses remaining
      }
      
      // Get damage die based on level
      const damageDie = getHuntersMarkDamageDie(level);
      
      // Find target name
      let targetName = 'Target';
      const target = state.enemies?.find(e => e.id === targetId) ||
                     state.characters?.find(c => c.id === targetId);
      if (target) targetName = target.name;
      
      // Update ranger state
      const updatedFavoredEnemy = {
        ...favoredEnemy,
        uses: isUnlimited ? favoredEnemy.uses : {
          ...favoredEnemy.uses,
          current: favoredEnemy.uses.current - 1
        }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        favoredEnemy: updatedFavoredEnemy,
        huntersMark: {
          active: true,
          targetId,
          targetName,
          damageDie,
          concentration: true,
          startRound: state.rightPanel?.round || 1
        },
        concentration: 'huntersMark',
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: "Hunter's Mark",
          actionIcon: '🎯',
          result: `Marked ${targetName}! +1${damageDie} damage on hits.`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'hunters_mark',
            characterId,
            characterName: ranger.name,
            targetId,
            targetName,
            damageDie,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'MOVE_HUNTERS_MARK': {
      // Move Hunter's Mark to a new target (when marked target dies)
      const { characterId, newTargetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !ranger.huntersMark?.active) return state;
      
      // Find new target name
      let newTargetName = 'Target';
      const newTarget = state.enemies?.find(e => e.id === newTargetId) ||
                        state.characters?.find(c => c.id === newTargetId);
      if (newTarget) newTargetName = newTarget.name;
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        huntersMark: {
          ...ranger.huntersMark,
          targetId: newTargetId,
          targetName: newTargetName
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: "Move Hunter's Mark",
          actionIcon: '🔄🎯',
          result: `Mark moved to ${newTargetName}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'move_hunters_mark',
            characterId,
            characterName: ranger.name,
            newTargetId,
            newTargetName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'END_HUNTERS_MARK': {
      // End Hunter's Mark concentration
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        huntersMark: {
          active: false,
          targetId: null,
          targetName: null,
          damageDie: 'd6'
        },
        concentration: null,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'end_hunters_mark',
            characterId,
            characterName: ranger.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // TIRELESS (Level 10+) - Temp HP
    // ========================================================================
    
    case 'USE_TIRELESS': {
      // Ranger uses Tireless to gain temp HP
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      const level = ranger.level || 1;
      if (!hasTireless(level)) return state;
      
      // Check uses
      const tireless = ranger.tireless || { 
        uses: { max: getTirelessUses(ranger), current: getTirelessUses(ranger) } 
      };
      
      if (tireless.uses.current < 1) {
        return state; // No uses remaining
      }
      
      // Roll temp HP: 1d8 + WIS
      const wisMod = getWisdomModifier(ranger);
      const roll = Math.floor(Math.random() * 8) + 1;
      const tempHP = roll + wisMod;
      
      // Apply temp HP (take higher of current or new)
      const currentTemp = ranger.hitPoints?.temp || 0;
      const newTemp = Math.max(currentTemp, tempHP);
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        tireless: {
          ...tireless,
          uses: {
            ...tireless.uses,
            current: tireless.uses.current - 1
          }
        },
        hitPoints: {
          ...ranger.hitPoints,
          temp: newTemp
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          actionUsed: true // Magic action
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Tireless',
          actionIcon: '💪',
          result: `Gained ${tempHP} temp HP! (${roll} + ${wisMod})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'tireless',
            characterId,
            characterName: ranger.name,
            roll,
            wisMod,
            tempHP,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // NATURE'S VEIL (Level 14+) - Invisibility
    // ========================================================================
    
    case 'NATURES_VEIL': {
      // Ranger uses Nature's Veil to become invisible
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      const level = ranger.level || 1;
      if (!hasNaturesVeil(level)) return state;
      
      // Check uses
      const naturesVeil = ranger.naturesVeil || { 
        uses: { max: getNaturesVeilUses(ranger), current: getNaturesVeilUses(ranger) } 
      };
      
      if (naturesVeil.uses.current < 1) {
        return state; // No uses remaining
      }
      
      // Add invisible condition
      const currentConditions = ranger.conditions || [];
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        naturesVeil: {
          ...naturesVeil,
          uses: {
            ...naturesVeil.uses,
            current: naturesVeil.uses.current - 1
          },
          active: true,
          endRound: (state.rightPanel?.round || 1) + 1 // Until end of next turn
        },
        conditions: [...new Set([...currentConditions, 'invisible'])],
        conditionSources: {
          ...(ranger.conditionSources || {}),
          invisible: {
            source: "Nature's Veil",
            duration: 1,
            appliedRound: state.rightPanel?.round || 1
          }
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: "Nature's Veil",
          actionIcon: '👻',
          result: 'Invisible until end of next turn!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'natures_veil',
            characterId,
            characterName: ranger.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'END_NATURES_VEIL': {
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      // Remove invisible condition if it came from Nature's Veil
      const conditions = (ranger.conditions || []).filter(c => {
        if (c === 'invisible') {
          return ranger.conditionSources?.invisible?.source !== "Nature's Veil";
        }
        return true;
      });
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        naturesVeil: {
          ...ranger.naturesVeil,
          active: false
        },
        conditions,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters
      };
    }
    
    // ========================================================================
    // ROVING (Level 6+) - Speed bonus
    // ========================================================================
    
    case 'APPLY_ROVING': {
      // Apply Roving speed bonus (passive, called when needed)
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      const level = ranger.level || 1;
      if (level < 6) return state;
      
      // Check for heavy armor
      const armor = ranger.equipment?.armor;
      const isHeavyArmor = armor?.armorType?.toLowerCase() === 'heavy' ||
                           armor?.type?.toLowerCase() === 'heavy';
      
      if (isHeavyArmor) return state; // No bonus in heavy armor
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        roving: {
          active: true,
          speedBonus: 10
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters
      };
    }
    
    // ========================================================================
    // GLOOM STALKER FEATURES
    // ========================================================================
    
    case 'DREAD_AMBUSHER': {
      // Apply Dread Ambusher on first turn (automatic)
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isGloomStalker(ranger)) return state;
      
      const dreadAmbusher = getDreadAmbusherDetails(ranger);
      if (!dreadAmbusher) return state;
      
      // Check if already used this combat
      if (ranger.dreadAmbusher?.usedThisCombat) return state;
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        dreadAmbusher: {
          usedThisCombat: true,
          active: true,
          speedBonus: dreadAmbusher.speedBonus,
          extraAttackAvailable: true,
          extraAttackDamage: dreadAmbusher.extraAttackDamage
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          movementMax: (state.turnState?.movementMax || 30) + dreadAmbusher.speedBonus
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Dread Ambusher',
          actionIcon: '⚡',
          result: `+${dreadAmbusher.speedBonus}ft speed, extra attack with +${dreadAmbusher.extraAttackDamage}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'dread_ambusher',
            characterId,
            characterName: ranger.name,
            speedBonus: dreadAmbusher.speedBonus,
            extraAttackDamage: dreadAmbusher.extraAttackDamage,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'USE_DREAD_AMBUSHER_ATTACK': {
      // Use the extra Dread Ambusher attack
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !ranger.dreadAmbusher?.extraAttackAvailable) return state;
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        dreadAmbusher: {
          ...ranger.dreadAmbusher,
          extraAttackAvailable: false
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        // The actual attack/damage is handled by combat system
        // This just tracks that the extra attack was used
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'dread_ambusher_attack',
            characterId,
            characterName: ranger.name,
            targetId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'STALKERS_FLURRY': {
      // Stalker's Flurry - make extra attack on miss
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      const level = ranger.level || 1;
      if (!hasStalkersFlurry(level)) return state;
      
      // Check if already used this turn
      if (ranger.stalkersFlurry?.usedThisTurn) return state;
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        stalkersFlurry: {
          usedThisTurn: true
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: "Stalker's Flurry",
          actionIcon: '🔄⚔️',
          result: 'Missed! Making extra attack...',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'stalkers_flurry',
            characterId,
            characterName: ranger.name,
            targetId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'SHADOWY_DODGE': {
      // Shadowy Dodge - reaction to impose disadvantage
      const { characterId, attackerId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      const level = ranger.level || 1;
      if (!hasShadowyDodge(level)) return state;
      
      // Get attacker name
      let attackerName = 'Attacker';
      const attacker = state.enemies?.find(e => e.id === attackerId) ||
                       state.characters?.find(c => c.id === attackerId);
      if (attacker) attackerName = attacker.name;
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        shadowyDodge: {
          active: true,
          characterId,
          attackerId
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Shadowy Dodge',
          actionIcon: '👤',
          result: `${attackerName}'s attack has disadvantage!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'shadowy_dodge',
            characterId,
            characterName: ranger.name,
            attackerId,
            attackerName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // HUNTER FEATURES
    // ========================================================================
    
    case 'COLOSSUS_SLAYER': {
      // Colossus Slayer - extra 1d8 vs wounded (once per turn)
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isHunter(ranger)) return state;
      
      const preyChoice = getHuntersPreyChoice(ranger);
      if (preyChoice !== 'colossus-slayer') return state;
      
      // Check if already used this turn
      if (ranger.colossusSlayer?.usedThisTurn) return state;
      
      // Check if target is wounded
      const target = state.enemies?.find(e => e.id === targetId);
      if (!target) return state;
      
      const currentHP = target.hp ?? target.hitPoints?.current ?? 0;
      const maxHP = target.maxHp ?? target.hitPoints?.max ?? currentHP;
      if (currentHP >= maxHP) return state; // Not wounded
      
      // Roll 1d8 damage
      const bonusDamage = Math.floor(Math.random() * 8) + 1;
      
      // Apply damage
      let updatedEnemies = state.enemies.map(e => {
        if (e.id === targetId) {
          const newHP = Math.max(0, currentHP - bonusDamage);
          return {
            ...e,
            hp: newHP,
            hitPoints: e.hitPoints ? { ...e.hitPoints, current: newHP } : undefined
          };
        }
        return e;
      });
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        colossusSlayer: {
          usedThisTurn: true
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        enemies: updatedEnemies,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'colossus_slayer',
            characterId,
            characterName: ranger.name,
            targetId,
            targetName: target.name,
            bonusDamage,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'GIANT_KILLER': {
      // Giant Killer - reaction attack vs Large+ creature
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isHunter(ranger)) return state;
      
      const preyChoice = getHuntersPreyChoice(ranger);
      if (preyChoice !== 'giant-killer') return state;
      
      // Check target size
      const target = state.enemies?.find(e => e.id === targetId);
      if (!target) return state;
      
      const size = (target.size || 'medium').toLowerCase();
      const largeOrBigger = ['large', 'huge', 'gargantuan'].includes(size);
      if (!largeOrBigger) return state;
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        giantKillerAttack: {
          active: true,
          characterId,
          targetId
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Giant Killer',
          actionIcon: '⚔️',
          result: `Reaction attack against ${target.name}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'giant_killer',
            characterId,
            characterName: ranger.name,
            targetId,
            targetName: target.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'HORDE_BREAKER': {
      // Horde Breaker - free attack vs adjacent target
      const { characterId, targetId, originalTargetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isHunter(ranger)) return state;
      
      const preyChoice = getHuntersPreyChoice(ranger);
      if (preyChoice !== 'horde-breaker') return state;
      
      // Check if already used this turn
      if (ranger.hordeBreaker?.usedThisTurn) return state;
      
      const target = state.enemies?.find(e => e.id === targetId);
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        hordeBreaker: {
          usedThisTurn: true
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        hordeBreakerAttack: {
          active: true,
          characterId,
          targetId
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Horde Breaker',
          actionIcon: '⚔️⚔️',
          result: `Free attack against ${target?.name || 'target'}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'horde_breaker',
            characterId,
            characterName: ranger.name,
            targetId,
            targetName: target?.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'MULTIATTACK_DEFENSE': {
      // Multiattack Defense - +4 AC after being hit
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isHunter(ranger)) return state;
      
      const tacticsChoice = getDefensiveTacticsChoice(ranger);
      if (tacticsChoice !== 'multiattack-defense') return state;
      
      // Already active?
      if (ranger.multiattackDefense?.active) return state;
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        multiattackDefense: {
          active: true,
          acBonus: 4,
          appliedRound: state.rightPanel?.round || 1
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'multiattack_defense',
            characterId,
            characterName: ranger.name,
            acBonus: 4,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'ESCAPE_THE_HORDE': {
      // Escape the Horde - Disengage as bonus action
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isHunter(ranger)) return state;
      
      const tacticsChoice = getDefensiveTacticsChoice(ranger);
      if (tacticsChoice !== 'escape-horde') return state;
      
      // Add disengage condition
      const currentConditions = ranger.conditions || [];
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        conditions: [...new Set([...currentConditions, 'disengaged'])],
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Escape the Horde',
          actionIcon: '🏃',
          result: 'Disengaged! Opportunity attacks cannot be made against you.',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'escape_the_horde',
            characterId,
            characterName: ranger.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'VOLLEY': {
      // Volley - Attack all enemies in 10ft radius (ranged AoE)
      const { characterId, centerX, centerY, targetIds } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isHunter(ranger)) return state;
      
      const level = ranger.level || 1;
      if (level < 11) return state;
      
      const multiattackChoice = ranger.hunterMultiattackChoice || ranger.multiattackChoice;
      if (multiattackChoice !== 'volley') return state;
      
      // Check if already used this turn
      if (ranger.volley?.usedThisTurn) return state;
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        volley: {
          usedThisTurn: true,
          targetIds: targetIds || []
        },
        updatedAt: Date.now()
      });
      
      const targetCount = targetIds?.length || 0;
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        volleyAttack: {
          active: true,
          characterId,
          centerX,
          centerY,
          targetIds: targetIds || [],
          radius: 10
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Volley',
          actionIcon: '🏹💨',
          result: `Attacking ${targetCount} targets in 10ft radius!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'volley',
            characterId,
            characterName: ranger.name,
            centerX,
            centerY,
            targetCount,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'WHIRLWIND_ATTACK': {
      // Whirlwind Attack - Attack all enemies within melee reach
      const { characterId, targetIds } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isHunter(ranger)) return state;
      
      const level = ranger.level || 1;
      if (level < 11) return state;
      
      const multiattackChoice = ranger.hunterMultiattackChoice || ranger.multiattackChoice;
      if (multiattackChoice !== 'whirlwind') return state;
      
      // Check if already used this turn
      if (ranger.whirlwindAttack?.usedThisTurn) return state;
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        whirlwindAttack: {
          usedThisTurn: true,
          targetIds: targetIds || []
        },
        updatedAt: Date.now()
      });
      
      const targetCount = targetIds?.length || 0;
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        whirlwindAttack: {
          active: true,
          characterId,
          targetIds: targetIds || []
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Whirlwind Attack',
          actionIcon: '🌀⚔️',
          result: `Attacking ${targetCount} targets within reach!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'whirlwind_attack',
            characterId,
            characterName: ranger.name,
            targetCount,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'HUNTER_EVASION': {
      // Evasion - DEX save: 0 damage on success, half on fail
      const { characterId, damageAmount, saveRoll, saveDC, dexMod } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isHunter(ranger)) return state;
      
      const level = ranger.level || 1;
      if (level < 15) return state;
      
      const superiorChoice = ranger.hunterSuperiorChoice || ranger.superiorDefenseChoice;
      if (superiorChoice !== 'evasion') return state;
      
      const saveTotal = saveRoll + dexMod;
      const savedSuccess = saveTotal >= saveDC;
      
      // On success: 0 damage, on fail: half damage
      const finalDamage = savedSuccess ? 0 : Math.floor(damageAmount / 2);
      
      return {
        ...state,
        evasionResult: {
          characterId,
          originalDamage: damageAmount,
          finalDamage,
          savedSuccess,
          saveTotal,
          saveDC
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Evasion',
          actionIcon: '💨',
          result: savedSuccess 
            ? `Save succeeded (${saveTotal} vs DC ${saveDC})! Took 0 damage!`
            : `Save failed (${saveTotal} vs DC ${saveDC}). Took ${finalDamage} damage (halved).`,
          isSuccess: savedSuccess,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'hunter_evasion',
            characterId,
            characterName: ranger.name,
            originalDamage: damageAmount,
            finalDamage,
            saveRoll,
            saveTotal,
            saveDC,
            success: savedSuccess,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'STAND_AGAINST_TIDE': {
      // Stand Against the Tide - Redirect missed attack to another creature
      const { characterId, attackerId, newTargetId } = action.payload;
      
      const ranger = state.playerCharacters?.get(characterId);
      
      if (!ranger || !isHunter(ranger)) return state;
      
      const level = ranger.level || 1;
      if (level < 15) return state;
      
      const superiorChoice = ranger.hunterSuperiorChoice || ranger.superiorDefenseChoice;
      if (superiorChoice !== 'stand-against-tide') return state;
      
      // Get attacker and new target names
      let attackerName = 'Attacker';
      let newTargetName = 'Target';
      
      const attacker = state.enemies?.find(e => e.id === attackerId);
      const newTarget = state.enemies?.find(e => e.id === newTargetId) ||
                        state.playerCharacters?.get(newTargetId);
      
      if (attacker) attackerName = attacker.name;
      if (newTarget) newTargetName = newTarget.name;
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        standAgainstTide: {
          active: true,
          characterId,
          attackerId,
          newTargetId
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Stand Against the Tide',
          actionIcon: '🔄⚔️',
          result: `Redirected ${attackerName}'s attack to ${newTargetName}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'stand_against_tide',
            characterId,
            characterName: ranger.name,
            attackerId,
            attackerName,
            newTargetId,
            newTargetName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'HUNTER_UNCANNY_DODGE': {
      // Uncanny Dodge - Halve damage from an attack as reaction
      const { characterId, attackerId, damageAmount } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isHunter(ranger)) return state;
      
      const level = ranger.level || 1;
      if (level < 15) return state;
      
      const superiorChoice = ranger.hunterSuperiorChoice || ranger.superiorDefenseChoice;
      if (superiorChoice !== 'uncanny-dodge') return state;
      
      const reducedDamage = Math.floor(damageAmount / 2);
      
      // Get attacker name
      let attackerName = 'Attacker';
      const attacker = state.enemies?.find(e => e.id === attackerId);
      if (attacker) attackerName = attacker.name;
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        uncannyDodgeResult: {
          characterId,
          attackerId,
          originalDamage: damageAmount,
          reducedDamage
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Uncanny Dodge',
          actionIcon: '🛡️',
          result: `Halved damage from ${attackerName}! (${damageAmount} → ${reducedDamage})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'hunter_uncanny_dodge',
            characterId,
            characterName: ranger.name,
            attackerId,
            attackerName,
            originalDamage: damageAmount,
            reducedDamage,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // FEY WANDERER FEATURES
    // ========================================================================
    
    case 'DREADFUL_STRIKES': {
      // Dreadful Strikes - +1d4 psychic per target per turn (automatic)
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isFeyWanderer(ranger)) return state;
      
      const dreadfulStrikes = getDreadfulStrikesDetails(ranger);
      if (!dreadfulStrikes) return state;
      
      // Track which targets have been struck this turn
      const struckTargets = ranger.dreadfulStrikes?.struckTargets || [];
      if (struckTargets.includes(targetId)) return state; // Already struck this target
      
      // Roll 1d4 psychic damage
      const psychicDamage = Math.floor(Math.random() * 4) + 1;
      
      // Apply damage
      let updatedEnemies = state.enemies;
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) {
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            const currentHP = e.hp ?? e.hitPoints?.current ?? 0;
            const newHP = Math.max(0, currentHP - psychicDamage);
            return {
              ...e,
              hp: newHP,
              hitPoints: e.hitPoints ? { ...e.hitPoints, current: newHP } : undefined
            };
          }
          return e;
        });
      }
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        dreadfulStrikes: {
          struckTargets: [...struckTargets, targetId]
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        enemies: updatedEnemies,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'dreadful_strikes',
            characterId,
            characterName: ranger.name,
            targetId,
            targetName: target?.name,
            damage: psychicDamage,
            damageType: 'psychic',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'BEGUILING_TWIST': {
      // Beguiling Twist - redirect charm/frighten save
      const { characterId, targetId, effectType } = action.payload;
      
      const ranger = state.playerCharacters?.get(characterId);
      
      if (!ranger) return state;
      
      const level = ranger.level || 1;
      if (!hasBeguilingTwist(level)) return state;
      
      const saveDC = getRangerSaveDC(ranger);
      
      // Target makes WIS save
      const target = state.enemies?.find(e => e.id === targetId);
      if (!target) return state;
      
      const wisMod = target.abilityScores?.wisdom?.modifier ?? 
                     (target.wis ? Math.floor((target.wis - 10) / 2) : 0);
      const saveRoll = Math.floor(Math.random() * 20) + 1;
      const saveTotal = saveRoll + wisMod;
      const savedSuccess = saveTotal >= saveDC;
      
      let updatedEnemies = state.enemies;
      if (!savedSuccess) {
        // Apply charmed or frightened
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            return {
              ...e,
              conditions: [...new Set([...(e.conditions || []), effectType])],
              conditionSources: {
                ...(e.conditionSources || {}),
                [effectType]: {
                  source: 'Beguiling Twist',
                  duration: 1,
                  appliedRound: state.rightPanel?.round || 1
                }
              }
            };
          }
          return e;
        });
      }
      
      return {
        ...state,
        enemies: updatedEnemies,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Beguiling Twist',
          actionIcon: '🌀',
          result: savedSuccess 
            ? `${target.name} saved! (${saveTotal} vs DC ${saveDC})`
            : `${target.name} is ${effectType}! (${saveTotal} vs DC ${saveDC})`,
          isSuccess: !savedSuccess,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'beguiling_twist',
            characterId,
            characterName: ranger.name,
            targetId,
            targetName: target.name,
            effectType,
            saveRoll,
            saveTotal,
            saveDC,
            success: !savedSuccess,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'MISTY_WANDERER': {
      // Misty Wanderer - free Misty Step, can bring ally
      const { characterId, destinationX, destinationY, allyId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      const level = ranger.level || 1;
      if (!hasMistyWanderer(level)) return state;
      
      // Check if already used this long rest
      if (ranger.mistyWanderer?.usedThisLongRest) return state;
      
      // Find ally if specified
      let allyName = null;
      if (allyId) {
        const ally = updatedPlayerCharacters.get(allyId);
        if (ally) allyName = ally.name;
      }
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        mistyWanderer: {
          usedThisLongRest: true
        },
        gridX: destinationX,
        gridY: destinationY,
        updatedAt: Date.now()
      });
      
      // Move ally too if specified
      if (allyId) {
        const ally = updatedPlayerCharacters.get(allyId);
        if (ally) {
          updatedPlayerCharacters.set(allyId, {
            ...ally,
            gridX: destinationX,
            gridY: destinationY,
            updatedAt: Date.now()
          });
        }
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Misty Wanderer',
          actionIcon: '🌫️',
          result: allyName ? `Teleported with ${allyName}!` : 'Teleported!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'misty_wanderer',
            characterId,
            characterName: ranger.name,
            allyId,
            allyName,
            destinationX,
            destinationY,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // BEAST MASTER FEATURES
    // ========================================================================
    
    case 'SUMMON_BEAST_COMPANION': {
      // Summon beast companion
      const { characterId, beastType } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !isBeastMaster(ranger)) return state;
      
      const companionStats = getBeastCompanionStats(ranger);
      if (!companionStats) return state;
      
      // Create companion token
      const companionId = `companion-${characterId}-${Date.now()}`;
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        companion: {
          id: companionId,
          summoned: true,
          type: beastType || 'beast-of-the-land',
          hp: companionStats.hp,
          maxHp: companionStats.hp,
          ac: companionStats.ac,
          actedThisTurn: false
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Summon Companion',
          actionIcon: '🐻',
          result: `Beast companion summoned! HP: ${companionStats.hp}, AC: ${companionStats.ac}`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'summon_beast_companion',
            characterId,
            characterName: ranger.name,
            companionId,
            beastType,
            hp: companionStats.hp,
            ac: companionStats.ac,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'COMMAND_COMPANION': {
      // Command companion to take an action
      const { characterId, commandType, targetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger || !ranger.companion?.summoned) return state;
      
      // Check if companion already acted
      if (ranger.companion.actedThisTurn) return state;
      
      // Execute command based on type
      let commandResult = '';
      switch (commandType) {
        case 'attack':
          commandResult = 'Companion attacks!';
          break;
        case 'dash':
          commandResult = 'Companion dashes!';
          break;
        case 'disengage':
          commandResult = 'Companion disengages!';
          break;
        case 'dodge':
          commandResult = 'Companion dodges!';
          break;
        case 'help':
          commandResult = 'Companion helps!';
          break;
        default:
          commandResult = 'Companion acts!';
      }
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        companion: {
          ...ranger.companion,
          actedThisTurn: true
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: ranger.name || 'Ranger',
          actionName: 'Command Companion',
          actionIcon: '🐾',
          result: commandResult,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'command_companion',
            characterId,
            characterName: ranger.name,
            commandType,
            targetId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'DISMISS_COMPANION': {
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        companion: {
          id: null,
          summoned: false,
          hp: 0,
          maxHp: 0,
          actedThisTurn: false
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters
      };
    }
    
    // ========================================================================
    // RESTORE RANGER RESOURCES (Rest)
    // ========================================================================
    
    case 'RESTORE_RANGER_RESOURCES': {
      const { characterId, restType } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      const level = ranger.level || 1;
      let updates = {};
      
      // Short rest recovery
      if (restType === 'short') {
        // Tireless: Reduce exhaustion by 1 (if level 10+)
        if (hasTireless(level) && ranger.exhaustion > 0) {
          updates.exhaustion = Math.max(0, (ranger.exhaustion || 0) - 1);
        }
        
        // Reset companion acted status
        if (ranger.companion?.summoned) {
          updates.companion = {
            ...ranger.companion,
            actedThisTurn: false
          };
        }
      }
      
      // Long rest recovery
      if (restType === 'long') {
        // Restore Favored Enemy / Hunter's Mark uses
        const maxUses = getHuntersMarkUses(level);
        updates.favoredEnemy = {
          uses: { 
            max: maxUses === -1 ? 999 : maxUses, 
            current: maxUses === -1 ? 999 : maxUses 
          }
        };
        
        // Clear Hunter's Mark
        updates.huntersMark = {
          active: false,
          targetId: null,
          targetName: null,
          damageDie: getHuntersMarkDamageDie(level)
        };
        updates.concentration = null;
        
        // Restore Tireless uses
        if (hasTireless(level)) {
          updates.tireless = {
            uses: { 
              max: getTirelessUses(ranger), 
              current: getTirelessUses(ranger) 
            }
          };
        }
        
        // Restore Nature's Veil uses
        if (hasNaturesVeil(level)) {
          updates.naturesVeil = {
            uses: { 
              max: getNaturesVeilUses(ranger), 
              current: getNaturesVeilUses(ranger) 
            },
            active: false
          };
        }
        
        // Reset Gloom Stalker features
        updates.dreadAmbusher = { usedThisCombat: false };
        
        // Reset Fey Wanderer features
        updates.mistyWanderer = { usedThisLongRest: false };
        
        // Reset companion
        if (ranger.companion?.summoned) {
          const companionStats = getBeastCompanionStats(ranger);
          updates.companion = {
            ...ranger.companion,
            hp: companionStats?.hp || ranger.companion.maxHp,
            actedThisTurn: false
          };
        }
        
        // Clear temporary effects
        updates.multiattackDefense = { active: false };
      }
      
      // Reset per-turn features (on turn end or rest)
      updates.colossusSlayer = { usedThisTurn: false };
      updates.hordeBreaker = { usedThisTurn: false };
      updates.stalkersFlurry = { usedThisTurn: false };
      updates.dreadfulStrikes = { struckTargets: [] };
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        ...updates,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters
      };
    }
    
    // ========================================================================
    // RESET TURN-BASED FEATURES
    // ========================================================================
    
    case 'RESET_RANGER_TURN': {
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const ranger = updatedPlayerCharacters.get(characterId);
      
      if (!ranger) return state;
      
      // Remove disengage condition from Escape the Horde
      const conditions = (ranger.conditions || []).filter(c => c !== 'disengaged');
      
      updatedPlayerCharacters.set(characterId, {
        ...ranger,
        conditions,
        colossusSlayer: { usedThisTurn: false },
        hordeBreaker: { usedThisTurn: false },
        stalkersFlurry: { usedThisTurn: false },
        dreadfulStrikes: { struckTargets: [] },
        multiattackDefense: { active: false },
        volley: { usedThisTurn: false },
        whirlwindAttack: { usedThisTurn: false },
        companion: ranger.companion ? { ...ranger.companion, actedThisTurn: false } : undefined,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
