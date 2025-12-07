import { createInventorySystem } from '../systems/InventorySystem';
import { WEAPONS, ARMOR, UTILITIES, CONSUMABLES, GRENADES } from './items';

export const gridSize = 70;
export const moveRange = 4;
export const characterRadius = 25;
export const MAX_ACTIONS_PER_TURN = 2;

export const actionCosts = {
  MOVE: 1,
  STRIKE: 1,
  SHOOT: 1,
  THROW: 2,
  RELOAD: 1,
  AIM: 1
};

function createGunnerLoadout() {
  const inventory = createInventorySystem({ role: 'Gunner' }, 20);
  
  inventory.addItem(WEAPONS.ASSAULT_RIFLE);
  inventory.equipItem(WEAPONS.ASSAULT_RIFLE.id, 'main_hand');
  
  inventory.addItem(ARMOR.COMBAT_VEST);
  inventory.equipItem(ARMOR.COMBAT_VEST.id, 'body');
  
  inventory.addItem(UTILITIES.MED_SCANNER);
  inventory.equipItem(UTILITIES.MED_SCANNER.id, 'utility');
  
  inventory.addItem(GRENADES.FRAG_GRENADE, 2);
  inventory.equipItem(GRENADES.FRAG_GRENADE.id, 'grenade');
  
  inventory.addItem(CONSUMABLES.MEDKIT, 1);
  
  return inventory;
}

function createEnforcerLoadout() {
  const inventory = createInventorySystem({ role: 'Enforcer' }, 20);
  
  inventory.addItem(WEAPONS.COMBAT_SHOTGUN);
  inventory.equipItem(WEAPONS.COMBAT_SHOTGUN.id, 'main_hand');
  
  inventory.addItem(ARMOR.POWERED_ARMOR);
  inventory.equipItem(ARMOR.POWERED_ARMOR.id, 'body');
  
  inventory.addItem(UTILITIES.SHIELD_GENERATOR);
  inventory.equipItem(UTILITIES.SHIELD_GENERATOR.id, 'utility');
  
  inventory.addItem(GRENADES.FLASHBANG, 2);
  inventory.equipItem(GRENADES.FLASHBANG.id, 'grenade');
  
  inventory.addItem(CONSUMABLES.COMBAT_STIM, 1);
  
  return inventory;
}

function createBruteLoadout() {
  const inventory = createInventorySystem({ role: 'Brute' }, 20);
  
  inventory.addItem(WEAPONS.MONO_BLADE);
  inventory.equipItem(WEAPONS.MONO_BLADE.id, 'main_hand');
  
  inventory.addItem(WEAPONS.HEAVY_PISTOL);
  inventory.equipItem(WEAPONS.HEAVY_PISTOL.id, 'off_hand');
  
  inventory.addItem(ARMOR.TACTICAL_HELMET);
  inventory.equipItem(ARMOR.TACTICAL_HELMET.id, 'head');
  
  inventory.addItem(ARMOR.COMBAT_VEST);
  inventory.equipItem(ARMOR.COMBAT_VEST.id, 'body');
  
  inventory.addItem(GRENADES.FRAG_GRENADE, 2);
  inventory.equipItem(GRENADES.FRAG_GRENADE.id, 'grenade');
  
  inventory.addItem(CONSUMABLES.ADVANCED_MEDKIT, 1);
  
  return inventory;
}

function createMedicLoadout() {
  const inventory = createInventorySystem({ role: 'Medic' }, 20);
  
  inventory.addItem(WEAPONS.LIGHT_PISTOL);
  inventory.equipItem(WEAPONS.LIGHT_PISTOL.id, 'main_hand');
  
  inventory.addItem(ARMOR.STEALTH_SUIT);
  inventory.equipItem(ARMOR.STEALTH_SUIT.id, 'body');
  
  inventory.addItem(UTILITIES.MED_SCANNER);
  inventory.equipItem(UTILITIES.MED_SCANNER.id, 'utility');
  
  inventory.addItem(GRENADES.SMOKE_GRENADE, 2);
  inventory.equipItem(GRENADES.SMOKE_GRENADE.id, 'grenade');
  
  inventory.addItem(CONSUMABLES.ADVANCED_MEDKIT, 2);
  inventory.addItem(CONSUMABLES.NANO_REPAIR, 1);
  
  return inventory;
}

export const initialCharactersData = [];

export const initialEnemyData = [];

export const musicFiles = [
  '/assets/music/song1.mp3',
  '/assets/music/song2.mp3',
  '/assets/music/song3.mp3',
  '/assets/music/song4.mp3',
  '/assets/music/song5.mp3',
  '/assets/music/song6.mp3'
];