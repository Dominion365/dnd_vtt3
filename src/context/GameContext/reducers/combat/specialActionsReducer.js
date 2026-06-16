/**
 * Special Actions Reducer - Special gameplay systems
 * 
 * This file has been refactored into multiple modular reducer files for better maintainability.
 * The actual reducer logic is now in the ./specialActions/ directory.
 * 
 * Modules:
 * - crowdFavorReducer: Crowd favor, showboat, and combat log actions
 * - floorItemsReducer: Floor item pickup system
 * - tokenActionsReducer: Token context menu and dominated creature control
 * - classFeatureReducer: Generic class feature usage
 * - monkActionsReducer: Monk Focus Point abilities (XPHB 2024)
 * - fighterActionsReducer: Fighter combat abilities (XPHB 2024)
 * - clericActionsReducer: Cleric Channel Divinity and Divine abilities
 * - barbarianActionsReducer: Barbarian Rage and combat abilities
 * - paladinActionsReducer: Paladin Divine Smite and abilities
 * - shapeshiftReducer: Wild Shape and transformation abilities
 * - summonReducer: Summoned creatures and companions
 */

// Re-export everything from the modular index
export { 
  specialActionsReducer,
  // Individual reducers for direct access
  crowdFavorReducer,
  floorItemsReducer,
  tokenActionsReducer,
  classFeatureReducer,
  monkActionsReducer,
  fighterActionsReducer,
  clericActionsReducer,
  barbarianActionsReducer,
  paladinActionsReducer,
  shapeshiftReducer,
  summonReducer,
  // Action types documentation
  SPECIAL_ACTION_TYPES
} from './specialActions/index.js';
