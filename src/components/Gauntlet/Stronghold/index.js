/**
 * Stronghold System - Index file
 * 
 * Exports all stronghold-related components and utilities
 */

// Building definitions
export { STRONGHOLD_BUILDINGS, getBuildingById, getAvailableBuildings } from './StrongholdBuildings';

// Main panels
export { default as StrongholdHubPanel } from './StrongholdHubPanel';
export { default as BuildProposalModal } from './BuildProposalModal';

// Cards and displays
export { default as BuildingCard } from './BuildingCard';
export { default as MedallionPortrait, MedallionRow, getCharacterPortraitUrl } from './MedallionPortrait';

// Contribution system
export { default as ContributionPopup } from './ContributionPopup';

// Reward popups
export { default as SkillPointPopup } from './SkillPointPopup';
export { default as SigningCeremonyPopup } from './SigningCeremonyPopup';
