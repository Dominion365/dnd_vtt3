/**
 * Item Icon Mappings - Master Index
 * Central export for all D&D item icon mappings
 * 
 * Usage:
 *   import { WEAPON_ICONS, ARMOR_ICONS, getIconForItem } from 'src/config/itemIcons';
 *   
 *   // Get a specific weapon icon
 *   const swordIcon = WEAPON_ICONS.swords.longsword;
 *   
 *   // Get default icon for a category
 *   const defaultSword = WEAPON_ICONS.defaults.sword;
 *   
 *   // Use helper function to get icon based on item data
 *   const icon = getIconForItem(item);
 */

// Import all icon modules
import WEAPON_ICONS, {
  SWORD_ICONS,
  DAGGER_ICONS,
  AXE_ICONS,
  BOW_ICONS,
  AMMUNITION_ICONS,
  CLUB_ICONS,
  HAMMER_ICONS,
  MACE_ICONS,
  POLEARM_ICONS,
  STAFF_ICONS,
  WAND_ICONS,
  CROSSBOW_ICONS,
  SLING_ICONS,
  THROWN_ICONS,
  FIST_ICONS,
  ARTILLERY_ICONS,
  DEFAULT_WEAPON_ICONS,
} from './WeaponIcons';

import ARMOR_ICONS, {
  CAPE_ICONS,
  CLOAK_ICONS,
  CHEST_ARMOR_ICONS,
  BOOT_ICONS,
  RING_ICONS,
  SHIELD_ICONS,
  HELMET_ICONS,
  GLOVE_ICONS,
  NECKLACE_ICONS,
  BELT_ICONS,
  LEG_ARMOR_ICONS,
  SHOULDER_ICONS,
  WRIST_ICONS,
  DEFAULT_ARMOR_ICONS,
} from './ArmorIcons';

import CONSUMABLE_ICONS, {
  POTION_ICONS,
  FOOD_ICONS,
  DRINK_ICONS,
  FRUIT_ICONS,
  GRAIN_ICONS,
  EGG_ICONS,
  DEFAULT_CONSUMABLE_ICONS,
} from './ConsumableIcons';

import COMMODITY_ICONS, {
  GEM_ICONS,
  CURRENCY_ICONS,
  TREASURE_ICONS,
  BONE_ICONS,
  BIOLOGICAL_ICONS,
  DEFAULT_COMMODITY_ICONS,
} from './CommodityIcons';

import TOOL_ICONS, {
  HAND_TOOL_ICONS,
  COOKING_ICONS,
  FISHING_ICONS,
  INSTRUMENT_ICONS,
  LABORATORY_ICONS,
  NAVIGATION_ICONS,
  NAUTICAL_ICONS,
  FASTENER_ICONS,
  DEFAULT_TOOL_ICONS,
} from './ToolIcons';

import SUNDRY_ICONS, {
  SCROLL_ICONS,
  BOOK_ICONS,
  DOCUMENT_ICONS,
  FLAG_ICONS,
  GAMING_ICONS,
  LIGHT_ICONS,
  DEFAULT_SUNDRY_ICONS,
} from './SundryIcons';

import CONTAINER_ICONS, {
  BAG_ICONS,
  CHEST_ICONS,
  BOX_ICONS,
  BARREL_ICONS,
  AMMO_CONTAINER_ICONS,
  DEFAULT_CONTAINER_ICONS,
} from './ContainerIcons';

import DnDItemMappings, {
  DND_WEAPON_ICONS,
  DND_ARMOR_ICONS,
  DND_POTION_ICONS,
  DND_SCROLL_ICONS,
  DND_CONTAINER_ICONS,
  DND_GEM_ICONS,
  DND_CURRENCY_ICONS,
  DND_TOOL_ICONS,
  DND_GEAR_ICONS,
  getDnDItemIcon,
} from './DnDItemIconMappings';

/**
 * All item icons organized by major category
 */
export const ALL_ITEM_ICONS = {
  weapons: WEAPON_ICONS,
  armor: ARMOR_ICONS,
  consumables: CONSUMABLE_ICONS,
  commodities: COMMODITY_ICONS,
  tools: TOOL_ICONS,
  sundries: SUNDRY_ICONS,
  containers: CONTAINER_ICONS,
};

/**
 * Default fallback icons for each major category
 */
export const DEFAULT_CATEGORY_ICONS = {
  weapon: '/assets/icons/weapons/swords/sword-guard.webp',
  armor: '/assets/icons/equipment/chest/breastplate-layered-steel.webp',
  consumable: '/assets/icons/consumables/potions/potion-flask-corked-shiny-red.webp',
  commodity: '/assets/icons/commodities/currency/coin-plain-gold.webp',
  tool: '/assets/icons/tools/hand/hammer-and-nail.webp',
  sundry: '/assets/icons/sundries/scrolls/scroll-bound-brown-tan.webp',
  container: '/assets/icons/containers/bags/pack-leather-brown.webp',
  unknown: '/assets/icons/containers/bags/pouch-simple-brown.webp',
};

/**
 * Maps D&D item types to their icon categories
 * This helps the getIconForItem function determine which icon set to use
 */
const ITEM_TYPE_TO_CATEGORY = {
  // Weapons
  sword: 'weapons.swords',
  longsword: 'weapons.swords',
  shortsword: 'weapons.swords',
  greatsword: 'weapons.swords',
  scimitar: 'weapons.swords',
  rapier: 'weapons.swords',
  dagger: 'weapons.daggers',
  knife: 'weapons.daggers',
  axe: 'weapons.axes',
  handaxe: 'weapons.axes',
  battleaxe: 'weapons.axes',
  greataxe: 'weapons.axes',
  bow: 'weapons.bows',
  shortbow: 'weapons.bows',
  longbow: 'weapons.bows',
  crossbow: 'weapons.crossbows',
  arrow: 'weapons.ammunition',
  bolt: 'weapons.ammunition',
  ammunition: 'weapons.ammunition',
  club: 'weapons.clubs',
  hammer: 'weapons.hammers',
  warhammer: 'weapons.hammers',
  mace: 'weapons.maces',
  morningstar: 'weapons.maces',
  spear: 'weapons.polearms',
  javelin: 'weapons.polearms',
  halberd: 'weapons.polearms',
  glaive: 'weapons.polearms',
  pike: 'weapons.polearms',
  trident: 'weapons.polearms',
  staff: 'weapons.staves',
  quarterstaff: 'weapons.staves',
  wand: 'weapons.wands',
  sling: 'weapons.slings',
  dart: 'weapons.thrown',

  // Armor
  cape: 'armor.capes',
  cloak: 'armor.cloaks',
  armor: 'armor.chest',
  breastplate: 'armor.chest',
  chainmail: 'armor.chest',
  leather: 'armor.chest',
  robe: 'armor.chest',
  boots: 'armor.boots',
  ring: 'armor.rings',
  shield: 'armor.shields',
  helmet: 'armor.helmets',
  helm: 'armor.helmets',
  gloves: 'armor.gloves',
  gauntlets: 'armor.gloves',
  necklace: 'armor.necklaces',
  amulet: 'armor.necklaces',
  belt: 'armor.belts',

  // Consumables
  potion: 'consumables.potions',
  food: 'consumables.food',
  ration: 'consumables.food',
  drink: 'consumables.drinks',
  fruit: 'consumables.fruits',
  bread: 'consumables.grains',
  egg: 'consumables.eggs',

  // Commodities
  gem: 'commodities.gems',
  jewel: 'commodities.gems',
  pearl: 'commodities.gems',
  coin: 'commodities.currency',
  gold: 'commodities.currency',
  silver: 'commodities.currency',
  copper: 'commodities.currency',
  platinum: 'commodities.currency',
  treasure: 'commodities.treasure',
  bone: 'commodities.bones',
  skull: 'commodities.bones',
  horn: 'commodities.bones',

  // Tools
  tool: 'tools.hand',
  hammer_tool: 'tools.hand',
  shovel: 'tools.hand',
  saw: 'tools.hand',
  instrument: 'tools.instruments',
  lute: 'tools.instruments',
  flute: 'tools.instruments',
  drum: 'tools.instruments',
  alchemist: 'tools.laboratory',
  herbalism: 'tools.laboratory',
  fishing: 'tools.fishing',
  compass: 'tools.navigation',
  map: 'tools.navigation',

  // Sundries
  scroll: 'sundries.scrolls',
  book: 'sundries.books',
  tome: 'sundries.books',
  spellbook: 'sundries.books',
  document: 'sundries.documents',
  letter: 'sundries.documents',
  banner: 'sundries.flags',
  flag: 'sundries.flags',
  dice: 'sundries.gaming',
  cards: 'sundries.gaming',
  candle: 'sundries.lights',
  torch: 'sundries.lights',

  // Containers
  bag: 'containers.bags',
  backpack: 'containers.bags',
  pouch: 'containers.bags',
  sack: 'containers.bags',
  chest: 'containers.chests',
  crate: 'containers.boxes',
  box: 'containers.boxes',
  barrel: 'containers.barrels',
  quiver: 'containers.ammunition',
};

/**
 * Maps 5eTools specific 1-2 letter type abbreviated codes
 */
const TYPE_CODE_TO_CATEGORY = {
  // Armor & Shields
  'la': 'armor.chest',
  'ma': 'armor.chest',
  'ha': 'armor.chest',
  's': 'armor.shields',
  // Weapons
  'm': 'weapons.swords',
  'r': 'weapons.bows',
  // Ammunition
  'a': 'weapons.ammunition',
  'af': 'weapons.ammunition',
  // Potions & Scrolls
  'p': 'consumables.potions',
  'sc': 'sundries.scrolls',
  // Wondrous & Magic Items
  'wd': 'weapons.wands',
  'rd': 'weapons.staves',
  'st': 'weapons.staves',
  'rg': 'armor.rings',
  // Gear & Tools
  'at': 'tools.hand',
  't': 'tools.hand',
  'g': 'containers.bags',
  'ins': 'tools.instruments',
};

/**
 * Helper function to get an icon path based on item data
 * @param {Object} item - The item object containing type, subtype, name, etc.
 * @returns {string} The path to the appropriate icon
 */
export function getIconForItem(item) {
  if (!item) return DEFAULT_CATEGORY_ICONS.unknown;

  // If item has a direct iconPath, use it
  if (item.iconPath) return item.iconPath;
  if (item.icon) return item.icon;

  // Check for an exact or fuzzy name match using DnDItemMappings
  if (item.name) {
    const specificIcon = getDnDItemIcon(item.name);
    if (specificIcon) return specificIcon;
  }

  // Try to determine category from item type
  const itemType = (item.type || item.itemType || '').toLowerCase();
  const subType = (item.subtype || item.subType || '').toLowerCase();

  // Check if we have a mapping for this type
  const categoryPath = ITEM_TYPE_TO_CATEGORY[itemType] || ITEM_TYPE_TO_CATEGORY[subType] ||
    TYPE_CODE_TO_CATEGORY[itemType] || TYPE_CODE_TO_CATEGORY[subType];

  if (categoryPath) {
    const [mainCategory, subCategory] = categoryPath.split('.');
    const icons = ALL_ITEM_ICONS[mainCategory]?.[subCategory];

    if (icons) {
      // Return the first icon in the category as default
      const iconKeys = Object.keys(icons);
      if (iconKeys.length > 0) {
        return icons[iconKeys[0]];
      }
    }
  }

  // Try to match item name to an icon (only matching exact distinct noun strings to avoid false positives)
  const itemName = (item.name || '').toLowerCase();
  for (const [type, path] of Object.entries(ITEM_TYPE_TO_CATEGORY)) {
    // Only search for word-boundary matched exact types (e.g. "plate" vs "breastplate", "sword" vs "longsword")
    // Use regex to ensure types with 2+ letters are checked strictly against boundaries
    if (type.length > 2) {
      const regex = new RegExp(`\\b${type}\\b`, 'i');
      if (regex.test(itemName)) {
        const [mainCategory, subCategory] = path.split('.');
        const icons = ALL_ITEM_ICONS[mainCategory]?.[subCategory];
        if (icons) {
          const iconKeys = Object.keys(icons);
          if (iconKeys.length > 0) {
            return icons[iconKeys[0]];
          }
        }
      }
    }
  }

  // Return fallback based on major category
  if (itemType.includes('weapon') || subType.includes('weapon') || itemType === 'm' || itemType === 'r') {
    return DEFAULT_CATEGORY_ICONS.weapon;
  }
  if (itemType.includes('armor') || subType.includes('armor') || itemType.includes('equipment') || itemType === 'la' || itemType === 'ma' || itemType === 'ha' || itemType === 's') {
    return DEFAULT_CATEGORY_ICONS.armor;
  }
  if (itemType.includes('potion') || itemType.includes('consumable') || itemType === 'p') {
    return DEFAULT_CATEGORY_ICONS.consumable;
  }
  if (itemType.includes('tool') || itemType === 't' || itemType === 'at') {
    return DEFAULT_CATEGORY_ICONS.tool;
  }
  if (itemType === 'g') {
    return DEFAULT_CATEGORY_ICONS.container; // using a bag/pouch for generic adventuring gear
  }

  return DEFAULT_CATEGORY_ICONS.unknown;
}

/**
 * Get a random icon from a specific category
 * @param {string} category - The category path (e.g., 'weapons.swords')
 * @returns {string} A random icon path from that category
 */
export function getRandomIcon(category) {
  const [mainCategory, subCategory] = category.split('.');
  const icons = ALL_ITEM_ICONS[mainCategory]?.[subCategory];

  if (!icons) return DEFAULT_CATEGORY_ICONS.unknown;

  const iconValues = Object.values(icons);
  if (iconValues.length === 0) return DEFAULT_CATEGORY_ICONS.unknown;

  const randomIndex = Math.floor(Math.random() * iconValues.length);
  return iconValues[randomIndex];
}

/**
 * Get all icons for a specific category
 * @param {string} category - The category path (e.g., 'weapons.swords')
 * @returns {Object} All icons in that category
 */
export function getIconsForCategory(category) {
  const [mainCategory, subCategory] = category.split('.');
  return ALL_ITEM_ICONS[mainCategory]?.[subCategory] || {};
}

// Re-export individual icon modules
export {
  // D&D Item Mappings (with magical variants)
  DnDItemMappings,
  DND_WEAPON_ICONS,
  DND_ARMOR_ICONS,
  DND_POTION_ICONS,
  DND_SCROLL_ICONS,
  DND_CONTAINER_ICONS,
  DND_GEM_ICONS,
  DND_CURRENCY_ICONS,
  DND_TOOL_ICONS,
  DND_GEAR_ICONS,
  getDnDItemIcon,

  // Main category exports
  WEAPON_ICONS,
  ARMOR_ICONS,
  CONSUMABLE_ICONS,
  COMMODITY_ICONS,
  TOOL_ICONS,
  SUNDRY_ICONS,
  CONTAINER_ICONS,

  // Weapon sub-exports
  SWORD_ICONS,
  DAGGER_ICONS,
  AXE_ICONS,
  BOW_ICONS,
  AMMUNITION_ICONS,
  CLUB_ICONS,
  HAMMER_ICONS,
  MACE_ICONS,
  POLEARM_ICONS,
  STAFF_ICONS,
  WAND_ICONS,
  CROSSBOW_ICONS,
  SLING_ICONS,
  THROWN_ICONS,
  FIST_ICONS,
  ARTILLERY_ICONS,
  DEFAULT_WEAPON_ICONS,

  // Armor sub-exports
  CAPE_ICONS,
  CLOAK_ICONS,
  CHEST_ARMOR_ICONS,
  BOOT_ICONS,
  RING_ICONS,
  SHIELD_ICONS,
  HELMET_ICONS,
  GLOVE_ICONS,
  NECKLACE_ICONS,
  BELT_ICONS,
  LEG_ARMOR_ICONS,
  SHOULDER_ICONS,
  WRIST_ICONS,
  DEFAULT_ARMOR_ICONS,

  // Consumable sub-exports
  POTION_ICONS,
  FOOD_ICONS,
  DRINK_ICONS,
  FRUIT_ICONS,
  GRAIN_ICONS,
  EGG_ICONS,
  DEFAULT_CONSUMABLE_ICONS,

  // Commodity sub-exports
  GEM_ICONS,
  CURRENCY_ICONS,
  TREASURE_ICONS,
  BONE_ICONS,
  BIOLOGICAL_ICONS,
  DEFAULT_COMMODITY_ICONS,

  // Tool sub-exports
  HAND_TOOL_ICONS,
  COOKING_ICONS,
  FISHING_ICONS,
  INSTRUMENT_ICONS,
  LABORATORY_ICONS,
  NAVIGATION_ICONS,
  NAUTICAL_ICONS,
  FASTENER_ICONS,
  DEFAULT_TOOL_ICONS,

  // Sundry sub-exports
  SCROLL_ICONS,
  BOOK_ICONS,
  DOCUMENT_ICONS,
  FLAG_ICONS,
  GAMING_ICONS,
  LIGHT_ICONS,
  DEFAULT_SUNDRY_ICONS,

  // Container sub-exports
  BAG_ICONS,
  CHEST_ICONS,
  BOX_ICONS,
  BARREL_ICONS,
  AMMO_CONTAINER_ICONS,
  DEFAULT_CONTAINER_ICONS,
};

export default ALL_ITEM_ICONS;
