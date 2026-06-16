/**
 * GauntletHUD Tabs Index
 * Re-exports all tab components for cleaner imports
 */

export { default as ChatTab } from './ChatTab';
export { default as InitiativeTab } from './InitiativeTab';
export { default as SkillsTab } from './SkillsTab';
export { default as InventoryTab, getEquipSlotForItem, isItemEquipped } from './InventoryTab';
export { default as SpellsTab, EquipmentTab } from './SpellsTab';
export { default as ActionsTab, ManualRollPrompt } from './ActionsTab';
