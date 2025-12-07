import { Weapon, Consumable, Grenade, Armor, Equipment, UtilityItem, WEAPON_TYPES, ARMOR_TYPES, RARITY } from '../systems/InventorySystem';

export const WEAPONS = {
  // Melee Weapons
  COMBAT_KNIFE: new Weapon({
    id: 'combat_knife',
    name: 'Combat Knife',
    weaponType: WEAPON_TYPES.MELEE,
    hands: 1,
    damage: 2,
    range: 1,
    rarity: RARITY.COMMON,
    description: 'A standard-issue tactical blade.',
    value: 50,
    weight: 1
  }),

  MONO_BLADE: new Weapon({
    id: 'mono_blade',
    name: 'Mono-Molecular Blade',
    weaponType: WEAPON_TYPES.MELEE,
    hands: 1,
    damage: 3,
    range: 1,
    rarity: RARITY.RARE,
    description: 'Cuts through armor like butter with its molecular edge.',
    value: 500,
    weight: 1,
    specialProperties: ['armor_piercing']
  }),

  SHOCK_BATON: new Weapon({
    id: 'shock_baton',
    name: 'Shock Baton',
    weaponType: WEAPON_TYPES.MELEE,
    hands: 1,
    damage: 2,
    range: 1,
    rarity: RARITY.UNCOMMON,
    description: 'Electrified baton that can stun targets.',
    value: 200,
    weight: 2,
    specialProperties: ['stun_chance']
  }),

  // Pistols
  LIGHT_PISTOL: new Weapon({
    id: 'light_pistol',
    name: 'Light Pistol',
    weaponType: WEAPON_TYPES.PISTOL,
    hands: 1,
    damage: 2,
    range: 6,
    magazineSize: 12,
    currentAmmo: 12,
    ammoType: '9mm',
    rarity: RARITY.COMMON,
    description: 'Reliable sidearm for close-quarters combat.',
    value: 150,
    weight: 2,
    specialProperties: ['quick_draw', 'piercing_shot']
  }),

  HEAVY_PISTOL: new Weapon({
    id: 'heavy_pistol',
    name: 'Heavy Pistol',
    weaponType: WEAPON_TYPES.PISTOL,
    hands: 1,
    damage: 3,
    range: 3,
    magazineSize: 8,
    currentAmmo: 8,
    ammoType: '.45',
    rarity: RARITY.UNCOMMON,
    description: 'High-caliber handgun with stopping power.',
    value: 300,
    weight: 3
  }),

  SMART_PISTOL: new Weapon({
    id: 'smart_pistol',
    name: 'Smart Pistol',
    weaponType: WEAPON_TYPES.PISTOL,
    hands: 1,
    damage: 2,
    range: 5,
    magazineSize: 15,
    currentAmmo: 15,
    ammoType: 'smart_ammo',
    rarity: RARITY.EPIC,
    description: 'Auto-tracking rounds for enhanced accuracy.',
    value: 800,
    weight: 2,
    attackBonus: 1,
    specialProperties: ['smart_targeting']
  }),

  // SMGs
  RAPID_SMG: new Weapon({
    id: 'rapid_smg',
    name: 'Rapid SMG',
    weaponType: WEAPON_TYPES.SMG,
    hands: 2,
    damage: 2,
    range: 3,
    magazineSize: 30,
    currentAmmo: 30,
    ammoType: '9mm',
    rarity: RARITY.COMMON,
    description: 'High rate of fire, moderate damage.',
    value: 250,
    weight: 3,
    specialProperties: ['burst_fire']
  }),

  PLASMA_SMG: new Weapon({
    id: 'plasma_smg',
    name: 'Plasma SMG',
    weaponType: WEAPON_TYPES.SMG,
    hands: 2,
    damage: 3,
    range: 4,
    magazineSize: 25,
    currentAmmo: 25,
    ammoType: 'plasma_cell',
    rarity: RARITY.RARE,
    description: 'Superheated plasma rounds melt through targets.',
    value: 600,
    weight: 4,
    specialProperties: ['burning']
  }),

  // Rifles
  ASSAULT_RIFLE: new Weapon({
    id: 'assault_rifle',
    name: 'Assault Rifle',
    weaponType: WEAPON_TYPES.RIFLE,
    hands: 2,
    damage: 3,
    range: 9,
    magazineSize: 30,
    currentAmmo: 30,
    ammoType: '5.56mm',
    rarity: RARITY.COMMON,
    description: 'Versatile automatic rifle for mid-range combat.',
    value: 400,
    weight: 5,
    specialProperties: ['full_auto', 'overwhelm']
  }),

  PRECISION_RIFLE: new Weapon({
    id: 'precision_rifle',
    name: 'Precision Rifle',
    weaponType: WEAPON_TYPES.RIFLE,
    hands: 2,
    damage: 4,
    range: 8,
    magazineSize: 20,
    currentAmmo: 20,
    ammoType: '7.62mm',
    rarity: RARITY.UNCOMMON,
    description: 'Semi-automatic rifle with enhanced accuracy.',
    value: 550,
    weight: 6,
    attackBonus: 1
  }),

  // Shotguns
  COMBAT_SHOTGUN: new Weapon({
    id: 'combat_shotgun',
    name: 'Combat Shotgun',
    weaponType: WEAPON_TYPES.SHOTGUN,
    hands: 2,
    damage: 4,
    range: 6,
    magazineSize: 8,
    currentAmmo: 8,
    ammoType: '12_gauge',
    rarity: RARITY.COMMON,
    description: 'Devastating at close range. +2 damage within 3 tiles.',
    value: 350,
    specialProperties: ['close_range_bonus'],
    closeRangeBonus: { range: 3, bonus: 2 },
    weight: 6
  }),

  AUTO_SHOTGUN: new Weapon({
    id: 'auto_shotgun',
    name: 'Auto Shotgun',
    weaponType: WEAPON_TYPES.SHOTGUN,
    hands: 2,
    damage: 3,
    range: 3,
    magazineSize: 12,
    currentAmmo: 12,
    ammoType: '12_gauge',
    rarity: RARITY.RARE,
    description: 'Fully automatic shotgun for sustained fire.',
    value: 700,
    weight: 7,
    specialProperties: ['full_auto']
  }),

  // Sniper Rifles
  SNIPER_RIFLE: new Weapon({
    id: 'sniper_rifle',
    name: 'Sniper Rifle',
    weaponType: WEAPON_TYPES.SNIPER,
    hands: 2,
    damage: 5,
    range: 12,
    magazineSize: 5,
    currentAmmo: 5,
    ammoType: '.50_cal',
    rarity: RARITY.UNCOMMON,
    description: 'Long-range precision weapon.',
    value: 900,
    weight: 8,
    attackBonus: 2,
    specialProperties: ['scope', 'deadly_strike']
  }),

  RAILGUN: new Weapon({
    id: 'railgun',
    name: 'Railgun',
    weaponType: WEAPON_TYPES.SNIPER,
    hands: 2,
    damage: 6,
    range: 15,
    magazineSize: 3,
    currentAmmo: 3,
    ammoType: 'rail_slug',
    rarity: RARITY.LEGENDARY,
    description: 'Electromagnetic accelerator fires hypersonic projectiles.',
    value: 2000,
    weight: 10,
    attackBonus: 3,
    specialProperties: ['armor_piercing', 'penetration']
  }),

  // Heavy Weapons
  MINIGUN: new Weapon({
    id: 'minigun',
    name: 'Minigun',
    weaponType: WEAPON_TYPES.HEAVY,
    hands: 2,
    damage: 3,
    range: 5,
    magazineSize: 200,
    currentAmmo: 200,
    ammoType: '7.62mm',
    rarity: RARITY.RARE,
    description: 'Rotary cannon with extreme rate of fire.',
    value: 1500,
    weight: 15,
    specialProperties: ['suppression', 'heavy_weapon']
  }),

  ROCKET_LAUNCHER: new Weapon({
    id: 'rocket_launcher',
    name: 'Rocket Launcher',
    weaponType: WEAPON_TYPES.HEAVY,
    hands: 2,
    damage: 8,
    range: 10,
    magazineSize: 1,
    currentAmmo: 1,
    ammoType: 'rocket',
    rarity: RARITY.EPIC,
    description: 'Shoulder-fired explosive ordnance.',
    value: 2500,
    weight: 12,
    specialProperties: ['explosive', 'area_damage']
  })
};

export const CONSUMABLES = {
  // Healing Items
  MEDKIT: new Consumable({
    id: 'medkit',
    name: 'Medkit',
    effect: 'heal',
    effectValue: 5,
    maxStack: 3,
    rarity: RARITY.COMMON,
    description: 'Standard medical supplies. Restores 5 HP.',
    value: 100,
    weight: 1
  }),

  ADVANCED_MEDKIT: new Consumable({
    id: 'advanced_medkit',
    name: 'Advanced Medkit',
    effect: 'heal',
    effectValue: 10,
    maxStack: 2,
    rarity: RARITY.UNCOMMON,
    description: 'Advanced medical supplies. Restores 10 HP.',
    value: 250,
    weight: 1
  }),

  NANO_REPAIR: new Consumable({
    id: 'nano_repair',
    name: 'Nano-Repair Kit',
    effect: 'heal',
    effectValue: 15,
    maxStack: 2,
    rarity: RARITY.RARE,
    description: 'Nanobots repair tissue damage. Restores 15 HP.',
    value: 500,
    weight: 0.5
  }),

  // Stamina Items
  ENERGY_DRINK: new Consumable({
    id: 'energy_drink',
    name: 'Energy Drink',
    effect: 'restore_sp',
    effectValue: 2,
    maxStack: 5,
    rarity: RARITY.COMMON,
    description: 'Restores 2 SP.',
    value: 50,
    weight: 0.5
  }),

  COMBAT_STIM: new Consumable({
    id: 'combat_stim',
    name: 'Combat Stimulant',
    effect: 'restore_sp',
    effectValue: 4,
    maxStack: 3,
    rarity: RARITY.UNCOMMON,
    description: 'Military-grade stimulant. Restores 4 SP.',
    value: 150,
    weight: 0.5
  }),

  // Buff Items
  ADRENALINE_SHOT: new Consumable({
    id: 'adrenaline_shot',
    name: 'Adrenaline Shot',
    effect: 'buff',
    effectValue: 0,
    maxStack: 2,
    rarity: RARITY.RARE,
    description: 'Increases agility and attack speed for 3 turns.',
    value: 300,
    weight: 0.5
  }),

  TACTICAL_ENHANCER: new Consumable({
    id: 'tactical_enhancer',
    name: 'Tactical Enhancer',
    effect: 'buff',
    effectValue: 0,
    maxStack: 2,
    rarity: RARITY.RARE,
    description: 'Enhances all combat rolls for 2 turns.',
    value: 400,
    weight: 0.5
  })
};

export const GRENADES = {
  FRAG_GRENADE: new Grenade({
    id: 'frag_grenade',
    name: 'Frag Grenade',
    damage: 5,
    radius: 1,
    effectType: 'explosive',
    maxStack: 3,
    rarity: RARITY.COMMON,
    description: 'Standard fragmentation grenade. 5 damage center, 3 adjacent.',
    value: 100,
    weight: 1,
    specialProperties: ['ignores_cover']
  }),

  PLASMA_GRENADE: new Grenade({
    id: 'plasma_grenade',
    name: 'Plasma Grenade',
    damage: 6,
    radius: 1,
    effectType: 'burning',
    maxStack: 2,
    rarity: RARITY.UNCOMMON,
    description: 'Superheated plasma explosion. Applies burning.',
    value: 250,
    weight: 1
  }),

  EMP_GRENADE: new Grenade({
    id: 'emp_grenade',
    name: 'EMP Grenade',
    damage: 3,
    radius: 2,
    effectType: 'emp',
    maxStack: 2,
    rarity: RARITY.RARE,
    description: 'Electromagnetic pulse disables electronics. Larger radius.',
    value: 300,
    weight: 1
  }),

  FLASHBANG: new Grenade({
    id: 'flashbang',
    name: 'Flashbang',
    damage: 0,
    radius: 2,
    effectType: 'stun',
    maxStack: 3,
    rarity: RARITY.COMMON,
    description: 'Stuns enemies in blast radius.',
    value: 75,
    weight: 0.5
  }),

  SMOKE_GRENADE: new Grenade({
    id: 'smoke_grenade',
    name: 'Smoke Grenade',
    damage: 0,
    radius: 2,
    effectType: 'smoke',
    maxStack: 3,
    rarity: RARITY.COMMON,
    description: 'Creates smoke cover for 3 turns.',
    value: 50,
    weight: 0.5
  })
};

export const ARMOR = {
  TACTICAL_HELMET: new Armor({
    id: 'tactical_helmet',
    name: 'Tactical Helmet',
    armorType: ARMOR_TYPES.HEAD,
    armorValue: 1,
    rarity: RARITY.COMMON,
    description: 'Standard combat helmet. +1 armor.',
    value: 150,
    weight: 2
  }),

  CYBER_VISOR: new Armor({
    id: 'cyber_visor',
    name: 'Cyber Visor',
    armorType: ARMOR_TYPES.HEAD,
    armorValue: 0,
    rarity: RARITY.UNCOMMON,
    description: 'AR targeting system. No armor, but grants tactical bonuses.',
    value: 300,
    weight: 1,
    specialProperties: ['targeting_assist', '+1_ranged']
  }),

  COMBAT_VEST: new Armor({
    id: 'combat_vest',
    name: 'Combat Vest',
    armorType: ARMOR_TYPES.BODY,
    armorValue: 2,
    rarity: RARITY.COMMON,
    description: 'Kevlar vest. +2 armor.',
    value: 250,
    weight: 5
  }),

  POWERED_ARMOR: new Armor({
    id: 'powered_armor',
    name: 'Powered Armor',
    armorType: ARMOR_TYPES.BODY,
    armorValue: 4,
    rarity: RARITY.EPIC,
    description: 'Exoskeleton suit. +4 armor, +1 melee damage.',
    value: 1500,
    weight: 20,
    specialProperties: ['strength_boost', '+1_melee']
  }),

  STEALTH_SUIT: new Armor({
    id: 'stealth_suit',
    name: 'Stealth Suit',
    armorType: ARMOR_TYPES.BODY,
    armorValue: 1,
    rarity: RARITY.RARE,
    description: 'Active camo suit. +1 armor, +2 stealth.',
    value: 800,
    weight: 3,
    specialProperties: ['active_camo', '+2_stealth']
  })
};

export const UTILITIES = {
  MED_SCANNER: new UtilityItem({
    id: 'med_scanner',
    name: 'Medical Scanner',
    effect: 'scan_health',
    charges: 3,
    maxCharges: 3,
    rarity: RARITY.UNCOMMON,
    description: 'Scans nearby entities for HP status. 3 charges.',
    value: 200,
    weight: 1
  }),

  MOTION_TRACKER: new UtilityItem({
    id: 'motion_tracker',
    name: 'Motion Tracker',
    effect: 'detect_movement',
    charges: null,
    maxCharges: null,
    rarity: RARITY.RARE,
    description: 'Reveals enemy positions within range. No charges.',
    value: 400,
    weight: 1,
    specialProperties: ['enemy_detection']
  }),

  SHIELD_GENERATOR: new UtilityItem({
    id: 'shield_generator',
    name: 'Shield Generator',
    effect: 'temp_hp',
    charges: 2,
    maxCharges: 2,
    rarity: RARITY.EPIC,
    description: 'Grants temporary HP shield. 2 charges.',
    value: 600,
    weight: 2,
    specialProperties: ['shield']
  }),

  GRAPPLE_HOOK: new UtilityItem({
    id: 'grapple_hook',
    name: 'Grapple Hook',
    effect: 'vertical_movement',
    charges: null,
    maxCharges: null,
    rarity: RARITY.UNCOMMON,
    description: 'Allows vertical traversal. No charges.',
    value: 250,
    weight: 2,
    specialProperties: ['climbing']
  })
};

export function getWeapon(weaponId) {
  return WEAPONS[weaponId.toUpperCase()];
}

export function getConsumable(consumableId) {
  return CONSUMABLES[consumableId.toUpperCase()];
}

export function getGrenade(grenadeId) {
  return GRENADES[grenadeId.toUpperCase()];
}

export function getArmor(armorId) {
  return ARMOR[armorId.toUpperCase()];
}

export function getUtility(utilityId) {
  return UTILITIES[utilityId.toUpperCase()];
}

export function getAllWeapons() {
  return Object.values(WEAPONS);
}

export function getAllConsumables() {
  return Object.values(CONSUMABLES);
}

export function getAllGrenades() {
  return Object.values(GRENADES);
}

export function getAllArmor() {
  return Object.values(ARMOR);
}

export function getAllUtilities() {
  return Object.values(UTILITIES);
}