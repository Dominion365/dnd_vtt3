/**
 * FactionQuests UI Components Index
 * 
 * This file exports all UI components for the Faction Quest system
 */

// Main display components
export { default as QuestCentralDisplay } from './QuestCentralDisplay';
export { default as QuestPlayerHUD } from './QuestPlayerHUD';

// Scene-specific components
export { default as QuestDialogue } from './QuestDialogue';
export { default as QuestChallenge } from './QuestChallenge';
export { default as QuestChoice } from './QuestChoice';
export { default as QuestBanter } from './QuestBanter';
export { default as QuestResolution } from './QuestResolution';

// Re-export all for convenience
export default {
  QuestCentralDisplay: () => import('./QuestCentralDisplay'),
  QuestPlayerHUD: () => import('./QuestPlayerHUD'),
  QuestDialogue: () => import('./QuestDialogue'),
  QuestChallenge: () => import('./QuestChallenge'),
  QuestChoice: () => import('./QuestChoice'),
  QuestBanter: () => import('./QuestBanter'),
  QuestResolution: () => import('./QuestResolution'),
};
