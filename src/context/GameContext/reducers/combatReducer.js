/**
 * Combat Reducer - Main entry point that combines all combat sub-reducers
 * 
 * This file has been split into 7 smaller logical pieces for maintainability:
 * - combatCoreReducer: Basic combat flow and entity management
 * - targetingReducer: Targeting modes and action confirmations
 * - spellReducer: All spell-related actions
 * - mapReducer: Map, grid, and vision actions
 * - turnStateReducer: Turn-based action economy
 * - contestsReducer: Contested checks, saves, and conditions
 * - specialActionsReducer: Special gameplay systems (crowd favor, showboat, etc.)
 */

import { combatCoreReducer } from './combat/combatCoreReducer';
import { targetingReducer } from './combat/targetingReducer';
import { spellReducer } from './combat/spellReducer';
import { mapReducer } from './combat/mapReducer';
import { turnStateReducer } from './combat/turnStateReducer';
import { contestsReducer } from './combat/contestsReducer';
import { specialActionsReducer } from './combat/specialActionsReducer';
import { combatStatsReducer } from './combat/combatStatsReducer';

/**
 * Combat and map-related action types handled by this reducer:
 * - SELECT_CHARACTER, HIGHLIGHT_ENTITY, MOVE_CHARACTER
 * - START_COMBAT, END_COMBAT, ADVANCE_TURN, INCREMENT_ACTIONS
 * - UPDATE_HEALTH, UPDATE_HP, UPDATE_STAMINA, COMBAT_LOG, ENTITY_DEFEATED
 * - SET_MOVEMENT_MODE, SET_TARGETING_MODE, SET_INTERACTION_MODE
 * - CANCEL_ALL_MODES, SET_PENDING_MOVEMENT, CONFIRM_MOVEMENT, CANCEL_PENDING_MOVEMENT
 * - RELOAD_WEAPON
 * - UPDATE_FOW, SET_VISION_SYSTEM, UPDATE_EXPLORED_CELLS, CLEAR_EXPLORED_CELLS
 * - SET_MAP, UPDATE_GRID_CONFIGURATION, LOAD_MAP_DATA
 * - TOGGLE_DOOR
 * - CHANGE_TOKEN_SIZE, ADD_TO_COMBAT, REMOVE_FROM_COMBAT, REMOVE_TOKEN
 * - All spell targeting/casting actions
 * - All contest/saving throw/skill check actions
 * - All crowd favor/showboat actions
 * - All shapeshift/summon actions
 */

export const combatReducer = (state, action) => {
  // Try each sub-reducer in order
  // Each reducer returns null if it didn't handle the action
  return combatCoreReducer(state, action)
      ?? targetingReducer(state, action)
      ?? spellReducer(state, action)
      ?? mapReducer(state, action)
      ?? turnStateReducer(state, action)
      ?? contestsReducer(state, action)
      ?? specialActionsReducer(state, action)
      ?? combatStatsReducer(state, action)
      ?? null; // Return null if no reducer handled the action
};
