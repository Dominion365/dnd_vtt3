/**
 * Summon Reducer - Handles summoned creatures and companions
 * Part of the specialActionsReducer refactoring
 */

import { getSizeScale, getSizeSpaceOccupation } from '../../../../../config/sizeModifiers';

const getEntityOccupiedCells = (entity) => {
  const sizeOccupation = entity.sizeOccupation || getSizeSpaceOccupation(entity.size || 'Medium');
  const width = sizeOccupation.width || 1;
  const height = sizeOccupation.height || 1;
  const cells = [];
  const baseX = Math.floor(entity.gridX || 0);
  const baseY = Math.floor(entity.gridY || 0);

  for (let dx = 0; dx < width; dx++) {
    for (let dy = 0; dy < height; dy++) {
      cells.push(`${baseX + dx},${baseY + dy}`);
    }
  }

  return cells;
};

const isSummonSpaceOccupied = (state, gridX, gridY, sizeOccupation) => {
  const occupiedCells = new Set(
    [...(state.characters || []), ...(state.enemies || [])]
      .flatMap(getEntityOccupiedCells)
  );
  const width = sizeOccupation.width || 1;
  const height = sizeOccupation.height || 1;

  for (let dx = 0; dx < width; dx++) {
    for (let dy = 0; dy < height; dy++) {
      if (occupiedCells.has(`${Math.floor(gridX) + dx},${Math.floor(gridY) + dy}`)) {
        return true;
      }
    }
  }

  return false;
};

export const summonReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // SUMMON/COMPANION ACTIONS
    // ========================================================================
    
    case 'SUMMON_CREATURE': {
      // Summon a creature to the battlefield
      const { summonerId, creature, gridX, gridY, duration } = action.payload;
      
      const summonId = `summon-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const sizeOccupation = creature.sizeOccupation || getSizeSpaceOccupation(creature.size || 'Medium');
      const summonDuration = typeof duration === 'object'
        ? duration.rounds || 10
        : duration || creature.duration?.rounds || creature.summonDuration || 10;
      const summoner = state.characters?.find(c => c.id === summonerId);
      const isPlayerSummon = summoner?.isPlayer || state.playerCharacters?.has(summonerId);

      if ((creature.requiresUnoccupiedSpace || creature.occupiesSpace) && isSummonSpaceOccupied(state, gridX, gridY, sizeOccupation)) {
        return {
          ...state,
          actionResultPopup: {
            actorName: summoner?.name || 'Caster',
            actionName: 'Summon',
            actionIcon: 'âœ¨',
            result: 'That space is occupied.',
            isSuccess: false,
            timestamp: Date.now()
          }
        };
      }
      
      const summonedCreature = {
        ...creature,
        id: summonId,
        gridX,
        gridY,
        summonerId,
        isSummon: true,
        summonDuration, // rounds
        summonedRound: state.rightPanel?.round || 1,
        sizeScale: getSizeScale(creature.size || 'Medium'),
        sizeOccupation
      };
      
      return {
        ...state,
        characters: isPlayerSummon 
          ? [...state.characters, summonedCreature]
          : state.characters,
        enemies: !isPlayerSummon
          ? [...state.enemies, summonedCreature]
          : state.enemies,
        summonedCreatures: {
          ...state.summonedCreatures,
          [summonId]: {
            summonerId,
            creatureName: creature.displayName || creature.name,
            duration: summonDuration,
            startRound: state.rightPanel?.round || 1
          }
        },
        actionResultPopup: {
          actorName: summoner?.name || 'Caster',
          actionName: 'Summon',
          actionIcon: '✨',
          result: `Summoned ${creature.name}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'creature_summoned',
            summonerId,
            summonerName: summoner?.name,
            creatureId: summonId,
            creatureName: creature.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'DISMISS_SUMMON': {
      // Dismiss a summoned creature
      const { summonId, reason } = action.payload;
      
      const summonedCreatures = { ...state.summonedCreatures };
      const dismissedCreature = summonedCreatures[summonId];
      delete summonedCreatures[summonId];
      
      return {
        ...state,
        characters: state.characters.filter(c => c.id !== summonId),
        enemies: state.enemies.filter(e => e.id !== summonId),
        turnOrder: state.turnOrder.filter(t => t.id !== summonId),
        summonedCreatures,
        combatLog: dismissedCreature ? [
          ...(state.combatLog || []),
          {
            type: 'summon_dismissed',
            summonId,
            creatureName: dismissedCreature.creatureName,
            reason: reason || 'dismissed',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ] : state.combatLog
      };
    }
    
    case 'COMMAND_SUMMON': {
      // Command a summoned creature to take an action
      const { summonId, command, targetId } = action.payload;
      
      return {
        ...state,
        summonCommandState: {
          active: true,
          summonId,
          command,
          targetId,
          awaitingResolution: true
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'summon_commanded',
            summonId,
            command,
            targetId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESOLVE_SUMMON_COMMAND': {
      // Resolve a summon's commanded action
      return {
        ...state,
        summonCommandState: {
          active: false,
          summonId: null,
          command: null,
          targetId: null,
          awaitingResolution: false
        }
      };
    }
    
    case 'CHECK_SUMMON_DURATIONS': {
      // Check and dismiss expired summons (called at round end)
      const currentRound = state.rightPanel?.round || 1;
      const expiredSummons = [];
      
      Object.entries(state.summonedCreatures || {}).forEach(([summonId, data]) => {
        const roundsActive = currentRound - data.startRound;
        if (roundsActive >= data.duration) {
          expiredSummons.push(summonId);
        }
      });
      
      if (expiredSummons.length === 0) return state;
      
      const summonedCreatures = { ...state.summonedCreatures };
      expiredSummons.forEach(id => delete summonedCreatures[id]);
      
      return {
        ...state,
        characters: state.characters.filter(c => !expiredSummons.includes(c.id)),
        enemies: state.enemies.filter(e => !expiredSummons.includes(e.id)),
        turnOrder: state.turnOrder.filter(t => !expiredSummons.includes(t.id)),
        summonedCreatures,
        combatLog: [
          ...(state.combatLog || []),
          ...expiredSummons.map(id => ({
            type: 'summon_expired',
            summonId: id,
            timestamp: Date.now(),
            round: currentRound
          }))
        ]
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
