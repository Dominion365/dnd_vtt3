  /**
 * RestPhase - Module Exports
 * 
 * This module contains all components for the Gauntlet Rest Phase
 * (Arena Preparation Hall) between-fights hub.
 */

// Core Components
export { default as HudPopup } from './HudPopup';
export { default as RestPhaseScreen } from './RestPhaseScreen';
export { default as RestActivitiesPanel } from './RestActivitiesPanel';
export { default as PartyEquipmentPanel } from './PartyEquipmentPanel';

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 2: MERCHANT SYSTEM
// ═══════════════════════════════════════════════════════════════════════════════

// Merchant Components
export { default as MerchantSelector } from './merchants/MerchantSelector';
export { default as EnhancedMerchantPanel } from './merchants/EnhancedMerchantPanel';

// Merchant Data & Logic
export { 
  MERCHANTS, 
  ALCHEMY_ITEMS, 
  MAGIC_ITEMS, 
  GENERAL_ITEMS,
  getMerchant, 
  getAllMerchants, 
  getMerchantPool,
  getMerchantFaction,
  getFactionBonusItems,
  getRarityClass,
  formatPrice
} from './merchants/MerchantData';

export {
  generateMerchantInventory,
  generateAllMerchantInventories,
  restockMerchantInventory,
  getSpecialStockItems,
  calculateInventoryValue,
  getInventoryStats
} from './merchants/MerchantInventoryGenerator';

export {
  HAGGLE_DC,
  HAGGLE_RESULTS,
  HAGGLE_SKILLS,
  MERCHANT_PERSONALITY_MODS,
  rollD20,
  getAbilityModifier,
  getSkillBonus,
  attemptHaggle,
  calculateSellPrice,
  canHaggle,
  getRandomFlavorLine,
  getMerchantResponse,
  formatHaggleResult
} from './merchants/HaggleSystem';

// Storage Components
export { default as StoragePanel } from './storage/StoragePanel';

// Storage Logic
export {
  STORAGE_CONFIG,
  canAddToStorage,
  createStorageSlot,
  addToStorage,
  removeFromStorage,
  canPurchaseFromStorage,
  purchaseFromStorage,
  checkExpiredItems,
  getStorageStats,
  formatStorageSlot,
  getMerchantDisplayName
} from './storage/StorageSystem';

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 3: TAVERN SYSTEM
// ═══════════════════════════════════════════════════════════════════════════════

// Tavern Components
export { default as TavernPanel } from './tavern/TavernPanel';
export { default as PerformanceMinigame } from './tavern/PerformanceMinigame';
export { default as GamblingMinigame } from './tavern/GamblingMinigame';
export { default as BarFightMinigame } from './tavern/BarFightMinigame';

// Tavern Data & Logic
export {
  TAVERN_ACTIVITIES,
  PERFORMANCE_CONFIG,
  GAMBLING_CONFIG,
  BAR_FIGHT_CONFIG,
  BAR_FIGHT_OPPONENTS,
  BAR_FIGHT_OUTCOMES,
  rollD20 as tavernRollD20,
  rollDice,
  getSkillModifier,
  resolvePerformance,
  resolveGamble,
  selectBarFightOpponent
} from './tavern/TavernData';

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 4: RANDOM ENCOUNTERS SYSTEM
// ═══════════════════════════════════════════════════════════════════════════════

// Encounter Components
export { default as WalkTheGroundsPanel } from './encounters/WalkTheGroundsPanel';

// Encounter Data & Logic
export {
  ARENA_LOCATIONS,
  ENCOUNTERS,
  ENCOUNTER_TYPES,
  OUTCOME_TYPES,
  CLASS_SPECIFIC_ENCOUNTERS,
  WALK_CONFIG,
  rollDice as encounterRollDice,
  rollD20 as encounterRollD20,
  getSkillModifier as encounterGetSkillModifier,
  getCharacterClass,
  getClassBonus,
  selectEncounter,
  resolveSkillCheck
} from './encounters/RandomEncounterData';

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 5: SPONSOR SYSTEM
// ═══════════════════════════════════════════════════════════════════════════════

// Sponsor Components
export { default as SponsorDialoguePanel } from './sponsors/SponsorDialoguePanel';
export { default as SponsorMissionPanel } from './sponsors/SponsorMissionPanel';
export { default as GiftPanel } from './sponsors/GiftPanel';

// Sponsor Data & Logic
export {
  FACTION_DATA,
  MISSION_TYPES,
  FACTION_SPECIFIC_MISSIONS,
  DIALOGUE_TREES,
  STANDING_THRESHOLDS,
  FACTION_REWARDS,
  getStandingLevel,
  getStandingLabel,
  getStandingColor,
  getAvailableMissions,
  getMissionById,
  getFactionById,
  getAllFactionIds,
  randomChoice as sponsorRandomChoice
} from './sponsors/SponsorDialogueData';

export {
  GIFT_VALUES,
  GIFT_RESPONSES,
  FACTION_GIFT_RESPONSES,
  calculateGiftValue,
  isGiftable,
  getGiftResponse,
  getGiftCategory,
  getGiftCategoryColor,
  getGiftableItems,
  getGiftPreview
} from './sponsors/GiftingSystem';

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 6: POLISH & INTEGRATION UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

// Sound Effects
export { default as restPhaseSFX } from './utils/RestPhaseSFX';
export { RestPhaseSFX } from './utils/RestPhaseSFX';
export { default as useRestPhaseSFX } from './utils/useRestPhaseSFX';

// Animation styles are imported via CSS, no JS exports needed
// Import './utils/RestPhaseAnimations.css' in your component
