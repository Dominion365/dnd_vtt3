/**
 * hudConstants.js
 * Shared constants and helper functions for GauntletPlayerHUD components
 */

// Tab icons
export const TabIcons = {
  chat: '💬',
  initiative: '⚔️',
  skills: '📊',
  inventory: '🎒',
  equipment: '🛡️',
  spells: '✨',
  actions: '▶️'
};

// Ability Scores configuration
export const ABILITY_SCORES = [
  { key: 'strength', abbrev: 'STR', label: 'Strength' },
  { key: 'dexterity', abbrev: 'DEX', label: 'Dexterity' },
  { key: 'constitution', abbrev: 'CON', label: 'Constitution' },
  { key: 'intelligence', abbrev: 'INT', label: 'Intelligence' },
  { key: 'wisdom', abbrev: 'WIS', label: 'Wisdom' },
  { key: 'charisma', abbrev: 'CHA', label: 'Charisma' }
];

// Skills configuration
export const SKILLS_CONFIG = [
  { key: 'acrobatics', label: 'Acrobatics', ability: 'DEX' },
  { key: 'animalHandling', label: 'Animal Handling', ability: 'WIS' },
  { key: 'arcana', label: 'Arcana', ability: 'INT' },
  { key: 'athletics', label: 'Athletics', ability: 'STR' },
  { key: 'deception', label: 'Deception', ability: 'CHA' },
  { key: 'history', label: 'History', ability: 'INT' },
  { key: 'insight', label: 'Insight', ability: 'WIS' },
  { key: 'intimidation', label: 'Intimidation', ability: 'CHA' },
  { key: 'investigation', label: 'Investigation', ability: 'INT' },
  { key: 'medicine', label: 'Medicine', ability: 'WIS' },
  { key: 'nature', label: 'Nature', ability: 'INT' },
  { key: 'perception', label: 'Perception', ability: 'WIS' },
  { key: 'performance', label: 'Performance', ability: 'CHA' },
  { key: 'persuasion', label: 'Persuasion', ability: 'CHA' },
  { key: 'religion', label: 'Religion', ability: 'INT' },
  { key: 'sleightOfHand', label: 'Sleight of Hand', ability: 'DEX' },
  { key: 'stealth', label: 'Stealth', ability: 'DEX' },
  { key: 'survival', label: 'Survival', ability: 'WIS' },
];

// Equipment slots - Must match EquipmentManagementPanel.jsx and InventoryTab.jsx
export const EQUIPMENT_SLOTS = [
  { key: 'mainHand', label: 'Main Hand', icon: '⚔️', types: ['weapon'] },
  { key: 'offHand', label: 'Off Hand', icon: '✋', types: ['weapon', 'shield'] },
  { key: 'armor', label: 'Armor', icon: '🛡️', types: ['armor'] },
  { key: 'shield', label: 'Shield', icon: '🛡️', types: ['shield'] },
  { key: 'headband', label: 'Head', icon: '👑', types: ['wondrous'] },
  { key: 'necklace', label: 'Necklace', icon: '📿', types: ['wondrous'] },
  { key: 'cloak', label: 'Cloak', icon: '🧥', types: ['wondrous'] },
  { key: 'gloves', label: 'Gloves', icon: '🧤', types: ['wondrous'] },
  { key: 'ring1', label: 'Ring 1', icon: '💍', types: ['ring'] },
  { key: 'ring2', label: 'Ring 2', icon: '💍', types: ['ring'] },
  { key: 'belt', label: 'Belt', icon: '🎗️', types: ['wondrous'] },
  { key: 'boots', label: 'Boots', icon: '👢', types: ['wondrous'] }
];

// Get slide direction based on corner
// For top corners (topLeft, topRight), we swap the direction so popups open on opposite sides
// This creates the 180° rotation effect for equipment management popups
export const getSlideDirection = (corner) => {
  switch (corner) {
    case 'bottomLeft':
      return 'right';
    case 'topRight':
      return 'left';  // Changed from 'right' to 'left'
    case 'topLeft':
      return 'right'; // Changed from 'left' to 'right'
    case 'bottomRight':
      return 'left';
    default:
      return 'right';
  }
};

// Get descriptive health status for monsters
export const getHealthStatus = (current, max) => {
  const percent = (current / max) * 100;
  if (percent >= 100) return 'Uninjured';
  if (percent >= 75) return 'Barely Injured';
  if (percent >= 50) return 'Injured';
  if (percent >= 25) return 'Badly Injured';
  return 'Near Death';
};

// Get icon based on item type
export const getItemTypeIcon = (type) => {
  switch (type) {
    case 'weapon': return '⚔️';
    case 'armor': return '🛡️';
    case 'consumable': return '🧪';
    case 'gear': return '📦';
    case 'potion': return '🧪';
    case 'scroll': return '📜';
    case 'wand': return '🪄';
    default: return '✨';
  }
};

// Get spell school icon (emoji fallback)
export const getSchoolIcon = (school) => {
  const schools = {
    'Abjuration': '🛡️',
    'Conjuration': '🌀',
    'Divination': '👁️',
    'Enchantment': '💫',
    'Evocation': '💥',
    'Illusion': '🌫️',
    'Necromancy': '💀',
    'Transmutation': '🔄'
  };
  return schools[school] || '✨';
};

// Calculate cantrip damage scaling based on character level
export const getCantripDamageScaling = (characterLevel) => {
  if (characterLevel >= 17) return { dice: 4, label: '4d' };
  if (characterLevel >= 11) return { dice: 3, label: '3d' };
  if (characterLevel >= 5) return { dice: 2, label: '2d' };
  return { dice: 1, label: '1d' };
};
