/**
 * Crowd Favor Reducer - Handles crowd favor, showboat, and combat log actions
 * Part of the specialActionsReducer refactoring
 */

import { initializeCrowdFavor, createFavorHistoryEntry, updateFavorFromCombatEvent } from '../../../../../utils/crowdFavorCalculation';
import { resolveShowboat, getAvailableShowboatOptions, buildCombatContext } from '../../../../../systems/ShowboatSystem';

export const crowdFavorReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // CROWD FAVOR ACTIONS
    // ========================================================================
    
    case 'INITIALIZE_CROWD_FAVOR': {
      // Initialize crowd favor for a character at combat start
      const { characterId: initCharId, character: initChar } = action.payload;
      // Individual Heat lives at the root of game state. Include the previous
      // scores when calculating the next fight so the crowd remembers champions.
      const initialFavor = initializeCrowdFavor(initChar, {
        ...state.gauntletState,
        crowdFavor: state.crowdFavor
      });
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [initCharId]: initialFavor
        }
      };
    }

    case 'GRANT_NEXT_FIGHT_HEAT_BONUS': {
      const { characterId, bonus } = action.payload || {};
      if (!characterId || !bonus) return state;

      const currentBonuses = state.gauntletState?.nextFightHeatBonuses?.[characterId] || [];
      const normalizedBonus = {
        id: bonus.id || `heat-bonus-${Date.now()}`,
        label: bonus.label || 'Temporary Heat bonus',
        amount: Math.floor(Number(bonus.amount) || 0),
        source: bonus.source || 'rest_activity',
        fightsRemaining: 1,
        awardedAt: Date.now()
      };
      if (normalizedBonus.amount === 0) return state;

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          nextFightHeatBonuses: {
            ...(state.gauntletState?.nextFightHeatBonuses || {}),
            [characterId]: [
              ...currentBonuses.filter(existing => existing.id !== normalizedBonus.id),
              normalizedBonus
            ]
          }
        }
      };
    }

    case 'CONSUME_NEXT_FIGHT_HEAT_BONUSES': {
      if (!state.gauntletState?.nextFightHeatBonuses) return state;
      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          nextFightHeatBonuses: {}
        }
      };
    }
    
    case 'UPDATE_CROWD_FAVOR': {
      // Update crowd favor for a character
      const { characterId: favorCharId, change: favorChange, reason: favorReason, source: favorSource } = action.payload;
      const currentFavorState = state.crowdFavor[favorCharId] || { current: 10, starting: 10, history: [], combatStats: {} };
      const newFavorValue = Math.max(0, Math.min(100, currentFavorState.current + favorChange));
      const currentRound = state.rightPanel?.round || 1;
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [favorCharId]: {
            ...currentFavorState,
            current: newFavorValue,
            history: [
              ...currentFavorState.history,
              createFavorHistoryEntry(currentRound, favorChange, favorReason, favorSource)
            ]
          }
        }
      };
    }
    
    case 'UPDATE_CROWD_FAVOR_COMBAT_STATS': {
      // Update combat stats for crowd favor tracking
      const { characterId: statsCharId, stat: statName, value: statValue } = action.payload;
      const charFavorState = state.crowdFavor[statsCharId] || { current: 10, starting: 10, history: [], combatStats: {} };
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [statsCharId]: {
            ...charFavorState,
            combatStats: {
              ...charFavorState.combatStats,
              [statName]: (charFavorState.combatStats[statName] || 0) + (statValue || 1)
            }
          }
        }
      };
    }
    
    case 'PROCESS_COMBAT_EVENT_FAVOR': {
      // Process a combat event and update crowd favor accordingly
      const { characterId: eventCharId, eventType, eventData } = action.payload;
      const eventFavorState = state.crowdFavor[eventCharId];
      if (!eventFavorState) return state;
      
      const favorUpdate = updateFavorFromCombatEvent(eventFavorState.current, eventType, eventData);
      const eventRound = state.rightPanel?.round || 1;
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [eventCharId]: {
            ...eventFavorState,
            current: favorUpdate.newFavor,
            history: [
              ...eventFavorState.history,
              createFavorHistoryEntry(eventRound, favorUpdate.change, favorUpdate.description, 'combat_event')
            ]
          }
        }
      };
    }
    
    // ========================================================================
    // COMBAT LOG ACTIONS
    // ========================================================================
    
    case 'ADD_COMBAT_LOG_ENTRY': {
      // Add an entry to the combat log (used for showboat context)
      return {
        ...state,
        combatLog: [
          ...state.combatLog,
          {
            ...action.payload,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'CLEAR_COMBAT_LOG':
      return {
        ...state,
        combatLog: []
      };
    
    // ========================================================================
    // SHOWBOAT ACTIONS
    // ========================================================================
    
    case 'OPEN_SHOWBOAT_PANEL': {
      // Open the showboat panel and calculate available options
      const showboatCharId = action.payload?.characterId;
      const showboatChar = showboatCharId 
        ? (state.characters.find(c => c.id === showboatCharId) || 
           state.turnOrder.find(t => t.id === showboatCharId))
        : null;
      
      const combatContext = buildCombatContext(state, showboatCharId);
      const availableOptions = showboatChar 
        ? getAvailableShowboatOptions(showboatChar, combatContext)
        : [];
      
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          panelOpen: true,
          selectedOption: null,
          availableOptions,
          characterId: showboatCharId
        }
      };
    }
    
    case 'CLOSE_SHOWBOAT_PANEL':
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          panelOpen: false,
          selectedOption: null,
          pendingRoll: null
        }
      };
    
    case 'SELECT_SHOWBOAT_OPTION':
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          selectedOption: action.payload
        }
      };
    
    case 'SET_SHOWBOAT_PENDING_ROLL': {
      // Set up a pending showboat roll (before dice are rolled)
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          pendingRoll: {
            option: action.payload.option,
            characterId: action.payload.characterId
          }
        }
      };
    }
    
    case 'RESOLVE_SHOWBOAT': {
      // Resolve a showboat attempt after dice roll
      const { rollResult } = action.payload;
      const pendingRoll = state.showboatState.pendingRoll;
      
      if (!pendingRoll) return state;
      
      const { option: showboatOption, characterId: rollCharId } = pendingRoll;
      const rollChar = state.characters.find(c => c.id === rollCharId) || 
                       state.turnOrder.find(t => t.id === rollCharId);
      
      if (!rollChar || !showboatOption) return state;
      
      // Resolve the showboat
      const showboatResult = resolveShowboat(rollChar, showboatOption, rollResult);
      
      // Update crowd favor
      const charFavor = state.crowdFavor[rollCharId] || { current: 10, starting: 10, history: [], combatStats: {} };
      const newFavor = Math.max(0, Math.min(100, charFavor.current + showboatResult.favorChange));
      const resolveRound = state.rightPanel?.round || 1;
      
      // Determine action cost
      const usedBonusAction = showboatOption.actionCost === 'bonus';
      
      // Update gauntlet combat stats for victory screen
      let updatedGauntletState = state.gauntletState;
      if (state.gauntletState?.combatStats?.characters?.[rollCharId]) {
        const combatStats = state.gauntletState.combatStats;
        const charStats = combatStats.characters[rollCharId];
        updatedGauntletState = {
          ...state.gauntletState,
          combatStats: {
            ...combatStats,
            characters: {
              ...combatStats.characters,
              [rollCharId]: {
                ...charStats,
                showboatAttempts: (charStats.showboatAttempts || 0) + 1,
                showboatSuccesses: (charStats.showboatSuccesses || 0) + (showboatResult.success ? 1 : 0),
                crowdFavorGained: (charStats.crowdFavorGained || 0) + (showboatResult.favorChange > 0 ? showboatResult.favorChange : 0),
                crowdFavorLost: (charStats.crowdFavorLost || 0) + (showboatResult.favorChange < 0 ? Math.abs(showboatResult.favorChange) : 0)
              }
            }
          }
        };
      }
      
      return {
        ...state,
        gauntletState: updatedGauntletState,
        crowdFavor: {
          ...state.crowdFavor,
          [rollCharId]: {
            ...charFavor,
            current: newFavor,
            history: [
              ...charFavor.history,
              createFavorHistoryEntry(
                resolveRound, 
                showboatResult.favorChange, 
                `${showboatOption.name} - ${showboatResult.success ? 'Success' : 'Failure'}`,
                'showboat'
              )
            ],
            combatStats: {
              ...charFavor.combatStats,
              showboatsAttempted: (charFavor.combatStats?.showboatsAttempted || 0) + 1,
              showboatsSucceeded: (charFavor.combatStats?.showboatsSucceeded || 0) + (showboatResult.success ? 1 : 0)
            }
          }
        },
        turnState: {
          ...state.turnState,
          bonusActionUsed: usedBonusAction ? true : state.turnState.bonusActionUsed,
          actionUsed: !usedBonusAction ? true : state.turnState.actionUsed
        },
        showboatState: {
          ...state.showboatState,
          panelOpen: false,
          selectedOption: null,
          pendingRoll: null,
          lastShowboatRound: resolveRound,
          lastResult: showboatResult
        }
      };
    }
    
    case 'CLEAR_SHOWBOAT_RESULT':
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          lastResult: null
        }
      };
    
    // ========================================================================
    // CROWD FAVOR POPUP ACTIONS
    // ========================================================================
    
    case 'SHOW_CROWD_FAVOR_POPUP': {
      // Show a popup for crowd favor change
      return {
        ...state,
        crowdFavorPopup: {
          ...action.payload,
          timestamp: Date.now()
        }
      };
    }
    
    case 'CLEAR_CROWD_FAVOR_POPUP':
      return {
        ...state,
        crowdFavorPopup: null
      };
    
    case 'ADD_TO_FAVOR_POPUP_QUEUE': {
      // Add a favor change to the popup queue
      const currentQueue = state.crowdFavorPopupQueue || [];
      return {
        ...state,
        crowdFavorPopupQueue: [
          ...currentQueue,
          {
            ...action.payload,
            timestamp: Date.now()
          }
        ]
      };
    }
    
    case 'CLEAR_FAVOR_POPUP_QUEUE':
      return {
        ...state,
        crowdFavorPopupQueue: []
      };
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
