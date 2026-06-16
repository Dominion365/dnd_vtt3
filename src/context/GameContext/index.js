/**
 * GameContext Module Entry Point
 * Provides backward compatibility while using the new modular structure
 */

// Export the main GameProvider and hook
export { GameProvider, useGame } from './GameProvider';

// Export combat event utilities for Gauntlet mode
export {
  COMBAT_EVENTS,
  processCombatEvent,
  handleKillEvent,
  handleAttackResult,
  handleHealEvent,
  handleCharacterDown,
  handleCombatEnd,
  handleCreativeEnvironmentUse,
  createCombatEventHandler
} from '../../utils/combatEventHandler';

// Re-export coordinate utilities for backward compatibility
export * as coordinateUtils from './coordinateUtils';

// For backward compatibility, also export the individual reducers if needed
export { combatReducer } from './reducers/combatReducer';
export { playerCharacterReducer } from './reducers/playerCharacterReducer';
export { uiReducer } from './reducers/uiReducer';
export { networkReducer } from './reducers/networkReducer';
export { createInitialState } from './gameState';

// Export network manager for direct access if needed
export { default as networkManager } from '../../systems/NetworkManager';

// Note: Action creators are now available through the useGame hook
// The old direct exports are removed to avoid confusion and maintain clean architecture
// All action creators should be accessed via: const { selectCharacter, updateHealth, etc } = useGame();

// Also export the coordinate functions directly for convenience
export {
  mapPixelsToGridCell,
  gridCellToCanvas,
  mapPixelsToCanvas,
  canvasToGridCell,
  gridCellToMapPixels
} from './coordinateUtils';
