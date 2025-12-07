export const ITEM_TYPES = {
  WEAPON: 'weapon',
  CONSUMABLE: 'consumable',
  ARMOR: 'armor',
  EQUIPMENT: 'equipment',
  UTILITY: 'utility',
  GRENADE: 'grenade',
  AMMO: 'ammo',
  KEY_ITEM: 'key_item'
};

export const WEAPON_TYPES = {
  MELEE: 'melee',
  PISTOL: 'pistol',
  SMG: 'smg',
  RIFLE: 'rifle',
  SHOTGUN: 'shotgun',
  SNIPER: 'sniper',
  HEAVY: 'heavy'
};

export const EQUIPMENT_SLOTS = {
  MAIN_HAND: 'main_hand',
  OFF_HAND: 'off_hand',
  HEAD: 'head',
  BODY: 'body',
  UTILITY: 'utility',
  GRENADE: 'grenade'
};

export const ARMOR_TYPES = {
  HEAD: 'head',
  BODY: 'body'
};

export const RARITY = {
  COMMON: 'common',
  UNCOMMON: 'uncommon',
  RARE: 'rare',
  EPIC: 'epic',
  LEGENDARY: 'legendary'
};

export class Item {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.type = config.type;
    this.rarity = config.rarity || RARITY.COMMON;
    this.description = config.description || '';
    this.stackable = config.stackable || false;
    this.maxStack = config.maxStack || 1;
    this.value = config.value || 0;
    this.weight = config.weight || 0;
  }

  use(entity) {
    console.log(`[Inventory] ${entity.role || entity.name} uses ${this.name}`);
    return { success: false, message: 'This item cannot be used' };
  }
}

export class Weapon extends Item {
  constructor(config) {
    super({ ...config, type: ITEM_TYPES.WEAPON });
    this.weaponType = config.weaponType;
    this.hands = config.hands || 1;
    this.damage = config.damage;
    this.range = config.range || 1;
    this.ammoType = config.ammoType || null;
    this.magazineSize = config.magazineSize || null;
    this.currentAmmo = config.magazineSize || null;
    this.reloadCost = config.reloadCost || 1;
    this.attackBonus = config.attackBonus || 0;
    this.specialProperties = config.specialProperties || [];
  }

  needsReload() {
    if (this.magazineSize === null) return false;
    return this.currentAmmo === 0;
  }

  canFire() {
    if (this.magazineSize === null) return true;
    return this.currentAmmo > 0;
  }

  fire() {
    if (this.magazineSize !== null) {
      this.currentAmmo = Math.max(0, this.currentAmmo - 1);
    }
  }

  reload() {
    if (this.magazineSize !== null) {
      this.currentAmmo = this.magazineSize;
      return true;
    }
    return false;
  }
}

export class Consumable extends Item {
  constructor(config) {
    super({ ...config, type: ITEM_TYPES.CONSUMABLE, stackable: true });
    this.effect = config.effect;
    this.effectValue = config.effectValue;
    this.maxStack = config.maxStack || 5;
  }

  use(entity, dispatch) {
    console.log(`[Inventory] ${entity.role || entity.name} uses ${this.name}`);

    switch (this.effect) {
      case 'heal':
        dispatch({
          type: 'UPDATE_HP',
          payload: {
            entityId: entity.id,
            newHp: Math.min(entity.maxHp, entity.hp + this.effectValue),
            healing: this.effectValue,
            isPlayer: entity.isPlayer
          }
        });
        return { success: true, message: `Restored ${this.effectValue} HP` };

      case 'restore_sp':
        dispatch({
          type: 'UPDATE_SP',
          payload: {
            entityId: entity.id,
            newSp: Math.min(entity.maxSp, entity.sp + this.effectValue),
            spGain: this.effectValue,
            isPlayer: entity.isPlayer
          }
        });
        return { success: true, message: `Restored ${this.effectValue} SP` };

      case 'buff':
        return { success: true, message: `Applied ${this.name} buff` };

      default:
        return { success: false, message: 'Unknown effect' };
    }
  }
}

export class Grenade extends Item {
  constructor(config) {
    super({ ...config, type: ITEM_TYPES.GRENADE, stackable: true });
    this.damage = config.damage;
    this.radius = config.radius || 1;
    this.effectType = config.effectType || 'explosive';
    this.maxStack = config.maxStack || 3;
  }
}

export class Armor extends Item {
  constructor(config) {
    super({ ...config, type: ITEM_TYPES.ARMOR });
    this.armorType = config.armorType;
    this.armorValue = config.armorValue || 0;
    this.specialProperties = config.specialProperties || [];
  }
}

export class Equipment extends Item {
  constructor(config) {
    super({ ...config, type: ITEM_TYPES.EQUIPMENT });
    this.equipmentType = config.equipmentType;
    this.bonus = config.bonus || {};
    this.specialProperties = config.specialProperties || [];
  }
}

export class UtilityItem extends Item {
  constructor(config) {
    super({ ...config, type: ITEM_TYPES.UTILITY });
    this.effect = config.effect;
    this.charges = config.charges || null;
    this.maxCharges = config.maxCharges || null;
    this.specialProperties = config.specialProperties || [];
  }
  
  use(entity, dispatch) {
    if (this.charges !== null && this.charges <= 0) {
      return { success: false, message: 'No charges remaining' };
    }
    
    if (this.charges !== null) {
      this.charges--;
    }
    
    console.log(`[Inventory] ${entity.role || entity.name} uses ${this.name}`);
    return { success: true, message: `Used ${this.name}` };
  }
  
  recharge() {
    if (this.maxCharges !== null) {
      this.charges = this.maxCharges;
      return true;
    }
    return false;
  }
}

export class InventorySystem {
  constructor(entity, maxSlots = 20) {
    this.entity = entity;
    this.maxSlots = maxSlots;
    this.items = [];
    
    this.equipped = {
      [EQUIPMENT_SLOTS.MAIN_HAND]: null,
      [EQUIPMENT_SLOTS.OFF_HAND]: null,
      [EQUIPMENT_SLOTS.HEAD]: null,
      [EQUIPMENT_SLOTS.BODY]: null,
      [EQUIPMENT_SLOTS.UTILITY]: null,
      [EQUIPMENT_SLOTS.GRENADE]: null
    };
    
    this.equippedWeapon = null;
    this.equippedArmor = null;
  }

  addItem(item, quantity = 1) {
    if (item.stackable) {
      const existingStack = this.items.find(
        slot => slot.item.id === item.id && slot.quantity < slot.item.maxStack
      );

      if (existingStack) {
        const spaceLeft = existingStack.item.maxStack - existingStack.quantity;
        const addAmount = Math.min(quantity, spaceLeft);
        existingStack.quantity += addAmount;
        quantity -= addAmount;

        console.log(`[Inventory] Added ${addAmount} ${item.name} to existing stack`);
      }

      while (quantity > 0 && this.items.length < this.maxSlots) {
        const addAmount = Math.min(quantity, item.maxStack);
        this.items.push({ item, quantity: addAmount });
        quantity -= addAmount;

        console.log(`[Inventory] Added ${addAmount} ${item.name} to new stack`);
      }

      if (quantity > 0) {
        console.warn(`[Inventory] Could not add all items, ${quantity} remaining`);
        return { success: false, remaining: quantity };
      }

      return { success: true, remaining: 0 };
    } else {
      if (this.items.length >= this.maxSlots) {
        console.warn('[Inventory] Inventory full');
        return { success: false, message: 'Inventory full' };
      }

      this.items.push({ item, quantity: 1 });
      console.log(`[Inventory] Added ${item.name}`);
      return { success: true };
    }
  }

  removeItem(itemId, quantity = 1) {
    const itemIndex = this.items.findIndex(slot => slot.item.id === itemId);

    if (itemIndex === -1) {
      console.warn(`[Inventory] Item ${itemId} not found`);
      return { success: false, message: 'Item not found' };
    }

    const slot = this.items[itemIndex];

    if (slot.quantity < quantity) {
      console.warn(`[Inventory] Not enough ${slot.item.name}`);
      return { success: false, message: 'Not enough items' };
    }

    slot.quantity -= quantity;

    if (slot.quantity === 0) {
      this.items.splice(itemIndex, 1);
    }

    console.log(`[Inventory] Removed ${quantity} ${slot.item.name}`);
    return { success: true };
  }

  getItem(itemId) {
    const slot = this.items.find(slot => slot.item.id === itemId);
    return slot ? slot.item : null;
  }

  hasItem(itemId, quantity = 1) {
    const slot = this.items.find(slot => slot.item.id === itemId);
    return slot && slot.quantity >= quantity;
  }

  getItemCount(itemId) {
    const totalCount = this.items
      .filter(slot => slot.item.id === itemId)
      .reduce((sum, slot) => sum + slot.quantity, 0);
    return totalCount;
  }

  equipItem(itemId, slot) {
    const item = this.getItem(itemId);
    
    if (!item) {
      return { success: false, message: 'Item not found' };
    }
    
    const validationResult = this.validateEquipSlot(item, slot);
    if (!validationResult.success) {
      return validationResult;
    }
    
    if (item.type === ITEM_TYPES.WEAPON) {
      return this.equipWeapon(item, slot);
    } else if (item.type === ITEM_TYPES.ARMOR) {
      return this.equipArmor(item);
    } else if (item.type === ITEM_TYPES.EQUIPMENT) {
      return this.equipEquipment(item);
    } else if (item.type === ITEM_TYPES.UTILITY) {
      return this.equipUtility(item);
    } else if (item.type === ITEM_TYPES.GRENADE) {
      return this.equipGrenade(item);
    }
    
    return { success: false, message: 'Cannot equip this item' };
  }
  
  validateEquipSlot(item, slot) {
    if (item.type === ITEM_TYPES.WEAPON) {
      if (!item.hands) {
        return { success: false, message: 'Weapon missing hand requirement' };
      }
      
      if (item.hands === 2) {
        if (slot !== EQUIPMENT_SLOTS.MAIN_HAND) {
          return { success: false, message: 'Two-handed weapons must go in main hand' };
        }
        if (this.equipped[EQUIPMENT_SLOTS.OFF_HAND]) {
          return { success: false, message: 'Cannot equip 2H weapon with off-hand item equipped' };
        }
      } else if (item.hands === 1) {
        if (slot !== EQUIPMENT_SLOTS.MAIN_HAND && slot !== EQUIPMENT_SLOTS.OFF_HAND) {
          return { success: false, message: 'Weapons go in weapon slots' };
        }
        
        const mainHand = this.equipped[EQUIPMENT_SLOTS.MAIN_HAND];
        if (mainHand && mainHand.hands === 2) {
          return { success: false, message: 'Cannot equip with 2H weapon equipped' };
        }
      }
    }
    
    return { success: true };
  }
  
  equipWeapon(weapon, slot = EQUIPMENT_SLOTS.MAIN_HAND) {
    if (weapon.type !== ITEM_TYPES.WEAPON) {
      return { success: false, message: 'Not a weapon' };
    }
    
    if (weapon.hands === 2) {
      if (this.equipped[EQUIPMENT_SLOTS.OFF_HAND]) {
        this.unequipItem(EQUIPMENT_SLOTS.OFF_HAND);
      }
      this.equipped[EQUIPMENT_SLOTS.MAIN_HAND] = weapon;
      this.equipped[EQUIPMENT_SLOTS.OFF_HAND] = null;
    } else {
      this.equipped[slot] = weapon;
    }
    
    this.equippedWeapon = weapon;
    console.log(`[Inventory] Equipped ${weapon.name} in ${slot}`);
    
    return { success: true, weapon, slot };
  }
  
  equipArmor(armor) {
    if (armor.type !== ITEM_TYPES.ARMOR) {
      return { success: false, message: 'Not armor' };
    }
    
    const slot = armor.armorType === ARMOR_TYPES.HEAD ? EQUIPMENT_SLOTS.HEAD : EQUIPMENT_SLOTS.BODY;
    
    if (this.equipped[slot]) {
      console.log(`[Inventory] Unequipped ${this.equipped[slot].name}`);
    }
    
    this.equipped[slot] = armor;
    this.equippedArmor = armor;
    console.log(`[Inventory] Equipped ${armor.name} in ${slot}`);
    
    return { success: true, armor, slot };
  }
  
  equipEquipment(equipment) {
    if (equipment.type !== ITEM_TYPES.EQUIPMENT) {
      return { success: false, message: 'Not equipment' };
    }
    
    const slot = equipment.equipmentType === 'head' ? EQUIPMENT_SLOTS.HEAD : EQUIPMENT_SLOTS.BODY;
    
    if (this.equipped[slot]) {
      console.log(`[Inventory] Unequipped ${this.equipped[slot].name}`);
    }
    
    this.equipped[slot] = equipment;
    console.log(`[Inventory] Equipped ${equipment.name} in ${slot}`);
    
    return { success: true, equipment, slot };
  }
  
  equipUtility(utility) {
    if (utility.type !== ITEM_TYPES.UTILITY) {
      return { success: false, message: 'Not a utility item' };
    }
    
    if (this.equipped[EQUIPMENT_SLOTS.UTILITY]) {
      console.log(`[Inventory] Unequipped ${this.equipped[EQUIPMENT_SLOTS.UTILITY].name}`);
    }
    
    this.equipped[EQUIPMENT_SLOTS.UTILITY] = utility;
    console.log(`[Inventory] Equipped ${utility.name} in utility slot`);
    
    return { success: true, utility };
  }
  
  equipGrenade(grenade) {
    if (grenade.type !== ITEM_TYPES.GRENADE) {
      return { success: false, message: 'Not a grenade' };
    }
    
    if (this.equipped[EQUIPMENT_SLOTS.GRENADE]) {
      console.log(`[Inventory] Unequipped ${this.equipped[EQUIPMENT_SLOTS.GRENADE].name}`);
    }
    
    this.equipped[EQUIPMENT_SLOTS.GRENADE] = grenade;
    console.log(`[Inventory] Equipped ${grenade.name} in grenade slot`);
    
    return { success: true, grenade };
  }
  
  unequipItem(slot) {
    if (!this.equipped[slot]) {
      return { success: false, message: 'Nothing equipped in that slot' };
    }
    
    const item = this.equipped[slot];
    this.equipped[slot] = null;
    
    if (slot === EQUIPMENT_SLOTS.MAIN_HAND || slot === EQUIPMENT_SLOTS.OFF_HAND) {
      if (!this.equipped[EQUIPMENT_SLOTS.MAIN_HAND] && !this.equipped[EQUIPMENT_SLOTS.OFF_HAND]) {
        this.equippedWeapon = null;
      } else {
        this.equippedWeapon = this.equipped[EQUIPMENT_SLOTS.MAIN_HAND] || this.equipped[EQUIPMENT_SLOTS.OFF_HAND];
      }
    }
    
    console.log(`[Inventory] Unequipped ${item.name} from ${slot}`);
    return { success: true, item };
  }

  unequipWeapon() {
    const mainResult = this.unequipItem(EQUIPMENT_SLOTS.MAIN_HAND);
    const offResult = this.unequipItem(EQUIPMENT_SLOTS.OFF_HAND);
    
    return {
      success: mainResult.success || offResult.success,
      items: [mainResult.item, offResult.item].filter(Boolean)
    };
  }
  
  getEquippedWeapons() {
    return {
      mainHand: this.equipped[EQUIPMENT_SLOTS.MAIN_HAND],
      offHand: this.equipped[EQUIPMENT_SLOTS.OFF_HAND]
    };
  }
  
  getTotalArmorValue() {
    let total = 0;
    
    if (this.equipped[EQUIPMENT_SLOTS.HEAD]?.armorValue) {
      total += this.equipped[EQUIPMENT_SLOTS.HEAD].armorValue;
    }
    
    if (this.equipped[EQUIPMENT_SLOTS.BODY]?.armorValue) {
      total += this.equipped[EQUIPMENT_SLOTS.BODY].armorValue;
    }
    
    return total;
  }
  
  getEquipmentBonuses() {
    const bonuses = {};
    
    Object.values(this.equipped).forEach(item => {
      if (item?.bonus) {
        Object.entries(item.bonus).forEach(([key, value]) => {
          bonuses[key] = (bonuses[key] || 0) + value;
        });
      }
    });
    
    return bonuses;
  }

  useItem(itemId, entity, dispatch) {
    const slot = this.items.find(slot => slot.item.id === itemId);

    if (!slot) {
      return { success: false, message: 'Item not found' };
    }

    const result = slot.item.use(entity, dispatch);

    if (result.success && slot.item.type === ITEM_TYPES.CONSUMABLE) {
      this.removeItem(itemId, 1);
    }

    return result;
  }

  getInventoryWeight() {
    return this.items.reduce((total, slot) => {
      return total + (slot.item.weight * slot.quantity);
    }, 0);
  }

  getInventoryValue() {
    return this.items.reduce((total, slot) => {
      return total + (slot.item.value * slot.quantity);
    }, 0);
  }

  sortByName() {
    this.items.sort((a, b) => a.item.name.localeCompare(b.item.name));
  }

  sortByType() {
    this.items.sort((a, b) => a.item.type.localeCompare(b.item.type));
  }

  sortByRarity() {
    const rarityOrder = {
      [RARITY.COMMON]: 0,
      [RARITY.UNCOMMON]: 1,
      [RARITY.RARE]: 2,
      [RARITY.EPIC]: 3,
      [RARITY.LEGENDARY]: 4
    };

    this.items.sort((a, b) => {
      return rarityOrder[b.item.rarity] - rarityOrder[a.item.rarity];
    });
  }

  getItemsByType(type) {
    return this.items.filter(slot => slot.item.type === type);
  }

  getWeapons() {
    return this.getItemsByType(ITEM_TYPES.WEAPON);
  }

  getConsumables() {
    return this.getItemsByType(ITEM_TYPES.CONSUMABLE);
  }

  getGrenades() {
    return this.getItemsByType(ITEM_TYPES.GRENADE);
  }

  isEmpty() {
    return this.items.length === 0;
  }

  isFull() {
    return this.items.length >= this.maxSlots;
  }

  clear() {
    this.items = [];
    this.equippedWeapon = null;
    this.equippedArmor = null;
    console.log('[Inventory] Cleared all items');
  }
}

export function createInventorySystem(entity, maxSlots = 20) {
  return new InventorySystem(entity, maxSlots);
}