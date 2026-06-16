/**
 * SaveLoad Module Index
 * 
 * Exports all save/load related components for Gauntlet mode
 */

export { default as SaveLoadMenu, formatPlayTime, formatTimestamp } from './SaveLoadMenu';
export { default as SaveSlotCard } from './SaveSlotCard';

// Re-export save manager utilities
export {
  SAVE_SLOTS,
  SAVE_VERSION,
  SAVE_DIR,
  MAX_MANUAL_SAVES,
  createSaveData,
  saveGame,
  loadGame,
  deleteSave,
  autoSave,
  getMostRecentAutosave,
  getSaveMetadata,
  getAllSaves,
  hasSave,
  restoreCharacter,
  createRestoreActions,
  createGauntletRestoreActions,
  createDefaultLifetimeStats,
  mergeLifetimeStats,
  addCharacterEvent,
  captureThumbnail,
  generateUUID
} from '../../../systems/GauntletSaveManager';
