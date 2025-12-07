# Player Character Sheet System Updates
**Integration with Compendium and Charactermancer**

**Version:** 1.0  
**Date:** 2025-11-09  
**Status:** Architecture & Planning Document  

---

## Table of Contents

1. [Overview](#overview)
2. [Current System Analysis](#current-system-analysis)
3. [Data Model Updates](#data-model-updates)
4. [Calculation System Enhancements](#calculation-system-enhancements)
5. [GameContext Integration](#gamecontext-integration)
6. [UI Component Updates](#ui-component-updates)
7. [Drag-and-Drop System](#drag-and-drop-system)
8. [Interactive Feature Implementation](#interactive-feature-implementation)
9. [Charactermancer Integration](#charactermancer-integration)
10. [Migration Strategy](#migration-strategy)
11. [Implementation Checklist](#implementation-checklist)

---

## Overview

### Purpose

This document outlines the comprehensive updates needed to integrate the existing Player Character Sheet System with the new **Compendium System** and **Charactermancer** (character creation wizard). These updates will transform the character sheet from a basic stat display into a fully interactive, drag-and-drop enabled interface supporting:

- **Compendium Integration**: Accept items, spells, features, and equipment via drag-and-drop
- **Charactermancer Support**: Populate character sheets from charactermancer output
- **Interactive Features**: Spell casting with automation, equipment management, status effects
- **Auto-Calculation**: Real-time stat recalculation when equipment or features change
- **Enhanced Inventory**: Equipment slots with visual indicators and stat impacts

### Integration Points

This system integrates with:

- **[`PlayerCharacter.js`](../src/models/PlayerCharacter.js:1)**: Core character data model
- **[`GameContext.jsx`](../src/context/GameContext.jsx:1)**: State management and actions
- **Compendium System** ([`COMPENDIUM_SYSTEM_ARCHITECTURE.md`](./COMPENDIUM_SYSTEM_ARCHITECTURE.md:1)): Source of draggable items
- **Charactermancer** ([`CHARACTERMANCER_ARCHITECTURE.md`](./CHARACTERMANCER_ARCHITECTURE.md:1)): Character creation output
- **[`StatusEffectSystem.js`](../src/systems/StatusEffectSystem.js:1)**: Status effect management
- **[`PCSheetManager.jsx`](../src/components/PlayerCharacterSheet/PCSheetManager.jsx:1)**: Sheet rendering

### Backward Compatibility

All updates must maintain backward compatibility with existing saved characters. Characters created before these updates should load and function properly with graceful degradation for new features.

---

## Current System Analysis

### What Exists in PlayerCharacter.js

The current [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:1) provides:

**✅ Already Implemented:**
- Basic ability scores with base + bonus structure (lines 373-380)
- Skill system with proficiency and expertise (lines 216-236)
- Saving throws with proficiency tracking (lines 395-402)
- Hit points (max, current, temp) (lines 408-412)
- Armor class with base, shield, and bonus (lines 418-422)
- Simple inventory with currency and items array (lines 244-251)
- Spellcasting structure with spell slots and known spells (lines 258-276)
- Features array for class features and traits (line 448)
- Calculation utilities: `calculateAC()`, `calculateSpellSaveDC()`, `calculateSpellAttackBonus()`, `calculateSkillModifier()` (lines 134-206)

**❌ Missing or Needs Enhancement:**
- **Equipment Slot System**: No dedicated slots (mainHand, offHand, armor, accessories)
- **Enhanced Item Schema**: Items lack compendium-compatible structure (magical properties, attunement, rarity)
- **Spell Preparation**: Has `preparedSpells` array but no preparation workflow
- **Status Effects Array**: No field for tracking active conditions
- **Derived Stat Recalculation**: Functions exist but not triggered on equipment changes
- **Automatic AC Calculation from Equipment**: Currently manual via `armorClass.base`
- **Attack Bonus Calculation**: No weapon-specific attack bonus calculation
- **Equipment Effects**: No system to apply bonuses from equipped items to stats

### What Exists in UI Components

**Current Tab Structure** (from examination):
- **[`InventoryTab.jsx`](../src/components/PlayerCharacterSheet/tabs/InventoryTab.jsx:1)**: Basic inventory display, separates weapons/armor/equipment
- **[`SpellsTab.jsx`](../src/components/PlayerCharacterSheet/tabs/SpellsTab.jsx:1)**: Spell list by level, preparation system exists
- **[`FeaturesTab.jsx`](../src/components/PlayerCharacterSheet/tabs/FeaturesTab.jsx:1)**: Displays class features, racial traits, feats

**Missing UI Components:**
- Drop zones with visual feedback
- Equipment slot display (visual representation of equipped items)
- Spell casting interface with targeting
- Status effects display component
- Drag-and-drop handlers

### What Can Stay the Same

**Keep without changes:**
- Core calculation functions (`calculateAbilityModifier`, `calculateProficiencyBonus`) - these are correct
- Skill structure - comprehensive and well-designed
- XP and level progression constants
- Saving throw structure
- Hit dice structure
- Background and appearance structures
- Factory functions (`createInventoryItem`, `createFeature`, `createSpell`)

---

## Data Model Updates

### 1. Equipment Slot System

Add a dedicated `equipment` object to [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:363):

**New Structure:**
```javascript
equipment: {
  // Armor slots
  armor: null,              // Armor item or null
  shield: null,             // Shield item or null
  
  // Weapon slots
  mainHand: null,           // Primary weapon
  offHand: null,            // Off-hand weapon or item
  
  // Accessory slots
  ring1: null,              // Ring slot 1
  ring2: null,              // Ring slot 2
  necklace: null,           // Amulet/necklace
  cloak: null,              // Cloak/cape
  boots: null,              // Boots
  gloves: null,             // Gauntlets/gloves
  belt: null,               // Belt
  headband: null,           // Headband/circlet
  
  // Special
  wondrous: []              // Array of additional wondrous items
}
```

Add to `createPlayerCharacter()` in [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:363):

```javascript
// Add after line 442 (after inventory)
// Equipment Slots
equipment: {
  armor: null,
  shield: null,
  mainHand: null,
  offHand: null,
  ring1: null,
  ring2: null,
  necklace: null,
  cloak: null,
  boots: null,
  gloves: null,
  belt: null,
  headband: null,
  wondrous: []
},
```

### 2. Enhanced Inventory Item Schema

Update `createInventoryItem()` in [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:293) to match compendium schema:

**Current (lines 293-304):**
```javascript
export function createInventoryItem(data) {
  return {
    id: crypto.randomUUID(),
    name: data.name,
    type: data.type || 'item',
    quantity: data.quantity || 1,
    weight: data.weight || 0,
    description: data.description || '',
    equipped: data.equipped || false,
    ...data
  };
}
```

**Enhanced Version:**
```javascript
export function createInventoryItem(data) {
  return {
    id: crypto.randomUUID(),
    name: data.name,
    type: data.type || 'item',
    quantity: data.quantity || 1,
    weight: data.weight || 0,
    description: data.description || '',
    
    // Equipment flags
    equipped: data.equipped || false,
    equippedSlot: data.equippedSlot || null, // 'mainHand', 'armor', etc.
    
    // Compendium integration
    source: data.source || null,              // 'PHB', 'DMG', etc.
    rarity: data.rarity || 'common',          // 'common', 'uncommon', 'rare', etc.
    requiresAttunement: data.requiresAttunement || false,
    attuned: data.attuned || false,
    
    // Magical properties
    magical: data.magical || false,
    cursed: data.cursed || false,
    bonuses: data.bonuses || [],              // Array of bonus objects
    
    // Weapon-specific
    damage: data.damage || null,              // '1d8'
    damageType: data.damageType || null,      // 'slashing', 'piercing', etc.
    weaponCategory: data.weaponCategory || null, // 'simple', 'martial'
    weaponType: data.weaponType || null,      // 'melee', 'ranged'
    properties: data.properties || [],        // ['finesse', 'versatile', 'light']
    range: data.range || null,                // { normal: 20, long: 60 }
    
    // Armor-specific
    ac: data.ac || null,                      // Base AC value
    armorType: data.armorType || null,        // 'light', 'medium', 'heavy', 'shield'
    stealthDisadvantage: data.stealthDisadvantage || false,
    strengthRequirement: data.strengthRequirement || null,
    maxDexBonus: data.maxDexBonus || null,    // For medium armor
    
    // Consumables
    consumable: data.consumable || false,
    uses: data.uses || null,                  // { max: 3, current: 3 }
    
    // Additional properties
    value: data.value || 0,                   // Gold piece value
    ...data                                   // Spread additional properties
  };
}
```

### 3. Spell Preparation and Slot Tracking

Enhance `createDefaultSpellcasting()` in [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:258):

**Current (lines 258-276):**
```javascript
export function createDefaultSpellcasting() {
  return {
    ability: null,
    spellSaveDC: 8,
    spellAttackBonus: 0,
    knownSpells: [],
    preparedSpells: [],
    spellSlots: {
      1: { max: 0, current: 0 },
      // ... 2-9
    }
  };
}
```

**Enhanced Version:**
```javascript
export function createDefaultSpellcasting() {
  return {
    ability: null,
    spellSaveDC: 8,
    spellAttackBonus: 0,
    
    // Spell lists
    knownSpells: [],          // Spells the character knows
    preparedSpells: [],       // IDs of prepared spells
    cantrips: [],             // Cantrips known (always prepared)
    
    // Slot tracking
    spellSlots: {
      1: { max: 0, current: 0 },
      2: { max: 0, current: 0 },
      3: { max: 0, current: 0 },
      4: { max: 0, current: 0 },
      5: { max: 0, current: 0 },
      6: { max: 0, current: 0 },
      7: { max: 0, current: 0 },
      8: { max: 0, current: 0 },
      9: { max: 0, current: 0 }
    },
    
    // Spell preparation limits
    maxPreparedSpells: 0,     // Calculated: class level + spellcasting ability modifier
    
    // Ritual casting
    ritualCaster: false,      // Can cast rituals without preparation
    
    // Metadata
    spellcastingClass: null,  // Primary spellcasting class
    spellcastingLevel: 0      // Effective spellcaster level
  };
}
```

### 4. Status Effects Array

Add status effects tracking to character structure:

```javascript
// Add to createPlayerCharacter() after line 448 (features array)
// Status Effects
statusEffects: [],            // Array of StatusEffect objects
```

**StatusEffect Object Structure** (extends existing [`StatusEffectSystem.js`](../src/systems/StatusEffectSystem.js:14)):

```javascript
{
  id: string,                 // Unique effect ID
  type: string,               // Effect type (from STATUS_EFFECTS constants)
  name: string,               // Display name ('Blessed', 'Hasted', etc.)
  duration: number,           // Duration in rounds (-1 = permanent, 0 = expired)
  source: string,             // Source of effect ('Bless spell', 'Potion of Speed')
  description: string,        // Effect description
  
  // Mechanical effects
  modifiers: {
    abilityScores: {},        // { str: +2 }
    ac: 0,                    // AC bonus/penalty
    saves: {},                // { dex: +1 }
    skills: {},               // { stealth: -1 }
    speed: 0,                 // Speed modifier
    attackRolls: 0,           // Attack roll modifier
    damageRolls: 0            // Damage roll modifier
  },
  
  // Visual
  icon: string,               // Icon URL or identifier
  color: string,              // Badge color
  
  // Flags
  concentration: boolean,     // Requires concentration
  visible: boolean,           // Shown to players
  
  appliedAt: number,          // Timestamp
  expiresAt: number           // Timestamp (if duration-based)
}
```

### 5. Enhanced createSpell() Function

Update [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:333) `createSpell()`:

**Current (lines 333-347):**
```javascript
export function createSpell(data) {
  return {
    id: crypto.randomUUID(),
    name: data.name,
    level: data.level,
    school: data.school,
    castingTime: data.castingTime || '1 action',
    range: data.range || 'Self',
    components: data.components || { v: false, s: false, m: '' },
    duration: data.duration || 'Instantaneous',
    description: data.description || '',
    prepared: data.prepared || false,
    ...data
  };
}
```

**Enhanced Version:**
```javascript
export function createSpell(data) {
  return {
    id: crypto.randomUUID(),
    name: data.name,
    level: data.level,                        // 0-9
    school: data.school,                      // 'evocation', 'abjuration', etc.
    
    // Casting
    castingTime: data.castingTime || '1 action',
    range: data.range || 'Self',
    components: data.components || { v: false, s: false, m: '' },
    duration: data.duration || 'Instantaneous',
    
    // Spell properties
    concentration: data.concentration || false,
    ritual: data.ritual || false,
    
    // Mechanics
    attack: data.attack || null,              // 'ranged' | 'melee' | null
    save: data.save || null,                  // 'dexterity', 'wisdom', null
    damage: data.damage || null,              // { base: '8d6', type: 'fire', scalingDice: '1d6' }
    healing: data.healing || null,            // { base: '2d8', scalingDice: '1d8' }
    areaOfEffect: data.areaOfEffect || null,  // { type: 'sphere', size: 20 }
    
    // Targeting
    targetType: data.targetType || 'single', // 'single', 'multiple', 'area', 'self'
    targetCount: data.targetCount || 1,
    
    // Description
    description: data.description || '',
    higherLevelDescription: data.higherLevelDescription || '',
    
    // State
    prepared: data.prepared || false,
    alwaysPrepared: data.alwaysPrepared || false, // From class features
    
    // Source
    source: data.source || null,              // 'PHB', 'XGE', etc.
    sourceClass: data.sourceClass || [],      // ['wizard', 'sorcerer']
    
    ...data
  };
}
```

---

## Calculation System Enhancements

### 1. Enhanced AC Calculation with Equipment

Update `calculateAC()` in [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:134):

**Current (lines 134-158):**
```javascript
export function calculateAC(character) {
  const dexMod = calculateAbilityModifier(
    getTotalAbilityScore(character.abilityScores.dexterity)
  );
  
  let ac = 10 + dexMod;
  
  if (character.armorClass?.base) {
    ac = character.armorClass.base;
  }
  
  if (character.armorClass?.shield) {
    ac += character.armorClass.shield;
  }
  
  if (character.armorClass?.bonus) {
    ac += character.armorClass.bonus;
  }
  
  return ac;
}
```

**Enhanced Version:**
```javascript
/**
 * Calculate total AC from equipped armor and modifiers
 * @param {Object} character - Player character object
 * @returns {number} Total armor class
 */
export function calculateAC(character) {
  const dexMod = calculateAbilityModifier(
    getTotalAbilityScore(character.abilityScores.dexterity)
  );
  
  let baseAC = 10;
  let dexBonus = dexMod;
  let maxDexBonus = null;
  
  // Check for equipped armor
  const equippedArmor = character.equipment?.armor;
  if (equippedArmor && equippedArmor.ac) {
    baseAC = equippedArmor.ac;
    
    // Handle armor type restrictions on Dex bonus
    if (equippedArmor.armorType === 'heavy') {
      dexBonus = 0; // Heavy armor: no Dex bonus
    } else if (equippedArmor.armorType === 'medium') {
      maxDexBonus = equippedArmor.maxDexBonus || 2; // Medium armor: max +2
      dexBonus = Math.min(dexMod, maxDexBonus);
    }
    // Light armor: full Dex bonus (no change needed)
  }
  
  let totalAC = baseAC + dexBonus;
  
  // Add shield bonus
  const equippedShield = character.equipment?.shield;
  if (equippedShield && equippedShield.ac) {
    totalAC += equippedShield.ac;
  }
  
  // Legacy support: check old armorClass structure
  if (character.armorClass?.shield && !equippedShield) {
    totalAC += character.armorClass.shield;
  }
  
  // Add misc bonuses (magical items, spells, class features)
  if (character.armorClass?.bonus) {
    totalAC += character.armorClass.bonus;
  }
  
  // Apply bonuses from equipped items
  const equipmentBonuses = calculateEquipmentACBonuses(character);
  totalAC += equipmentBonuses;
  
  // Apply status effect bonuses
  const statusBonuses = calculateStatusEffectACBonuses(character);
  totalAC += statusBonuses;
  
  return totalAC;
}

/**
 * Calculate AC bonuses from all equipped items
 * @param {Object} character - Player character object
 * @returns {number} Total AC bonus from equipment
 */
export function calculateEquipmentACBonuses(character) {
  let bonus = 0;
  
  if (!character.equipment) return bonus;
  
  // Check all equipment slots
  Object.values(character.equipment).forEach(item => {
    if (!item) return;
    
    // Handle arrays (wondrous items)
    if (Array.isArray(item)) {
      item.forEach(wonderousItem => {
        if (wonderousItem.bonuses) {
          wonderousItem.bonuses.forEach(b => {
            if (b.type === 'ac') bonus += b.value;
          });
        }
      });
    } else {
      // Single item
      if (item.bonuses) {
        item.bonuses.forEach(b => {
          if (b.type === 'ac') bonus += b.value;
        });
      }
    }
  });
  
  return bonus;
}

/**
 * Calculate AC bonuses from status effects
 * @param {Object} character - Player character object
 * @returns {number} Total AC bonus from status effects
 */
export function calculateStatusEffectACBonuses(character) {
  let bonus = 0;
  
  if (!character.statusEffects) return bonus;
  
  character.statusEffects.forEach(effect => {
    if (effect.duration !== 0 && effect.modifiers?.ac) {
      bonus += effect.modifiers.ac;
    }
  });
  
  return bonus;
}
```

### 2. Weapon Attack Bonus Calculation

Add new function to [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:1):

```javascript
/**
 * Calculate attack bonus for a weapon
 * @param {Object} character - Player character object
 * @param {Object} weapon - Weapon item object
 * @returns {Object} Attack bonus breakdown
 */
export function calculateWeaponAttackBonus(character, weapon) {
  const profBonus = calculateProficiencyBonus(character.level);
  
  // Determine ability modifier (STR for melee, DEX for ranged, finesse = choice)
  let abilityMod = 0;
  let abilityUsed = 'strength';
  
  if (weapon.weaponType === 'ranged' || weapon.properties?.includes('finesse')) {
    const strMod = calculateAbilityModifier(
      getTotalAbilityScore(character.abilityScores.strength)
    );
    const dexMod = calculateAbilityModifier(
      getTotalAbilityScore(character.abilityScores.dexterity)
    );
    
    if (weapon.properties?.includes('finesse')) {
      // Finesse: use higher of STR or DEX
      if (dexMod > strMod) {
        abilityMod = dexMod;
        abilityUsed = 'dexterity';
      } else {
        abilityMod = strMod;
      }
    } else {
      // Ranged: use DEX
      abilityMod = dexMod;
      abilityUsed = 'dexterity';
    }
  } else {
    // Melee: use STR
    abilityMod = calculateAbilityModifier(
      getTotalAbilityScore(character.abilityScores.strength)
    );
  }
  
  // Check proficiency
  let proficiencyBonus = 0;
  const weaponCategory = weapon.weaponCategory || 'simple';
  const proficiencies = character.proficiencies?.weapons || [];
  
  const isProficient = proficiencies.some(prof => {
    return prof.toLowerCase().includes(weaponCategory) || 
           prof.toLowerCase().includes(weapon.name.toLowerCase());
  });
  
  if (isProficient) {
    proficiencyBonus = profBonus;
  }
  
  // Magical weapon bonus
  let magicBonus = 0;
  if (weapon.bonuses) {
    weapon.bonuses.forEach(bonus => {
      if (bonus.type === 'attack') {
        magicBonus += bonus.value;
      }
    });
  }
  
  const totalBonus = abilityMod + proficiencyBonus + magicBonus;
  
  return {
    total: totalBonus,
    ability: abilityMod,
    proficiency: proficiencyBonus,
    magic: magicBonus,
    abilityUsed
  };
}

/**
 * Calculate damage for a weapon attack
 * @param {Object} character - Player character object
 * @param {Object} weapon - Weapon item object
 * @param {Object} attackBonus - Attack bonus breakdown from calculateWeaponAttackBonus
 * @returns {Object} Damage breakdown
 */
export function calculateWeaponDamage(character, weapon, attackBonus) {
  const baseDamage = weapon.damage || '1d4';
  const damageType = weapon.damageType || 'bludgeoning';
  
  // Ability modifier
  const abilityMod = attackBonus.ability;
  
  // Magical weapon bonus
  let magicBonus = 0;
  if (weapon.bonuses) {
    weapon.bonuses.forEach(bonus => {
      if (bonus.type === 'damage') {
        magicBonus += bonus.value;
      }
    });
  }
  
  // Two-handed versatile damage
  let versatileDamage = null;
  if (weapon.properties?.includes('versatile') && weapon.versatileDamage) {
    versatileDamage = weapon.versatileDamage;
  }
  
  return {
    dice: baseDamage,
    type: damageType,
    bonus: abilityMod + magicBonus,
    versatileDice: versatileDamage,
    breakdown: {
      ability: abilityMod,
      magic: magicBonus
    }
  };
}
```

### 3. Total Ability Score with Equipment

Add function to calculate ability scores including equipment bonuses:

```javascript
/**
 * Get total ability score including equipment and status effects
 * @param {Object} character - Player character object
 * @param {string} ability - Ability name ('strength', 'dexterity', etc.)
 * @returns {number} Total ability score
 */
export function getTotalAbilityScoreWithEffects(character, ability) {
  const abilityData = character.abilityScores[ability];
  let total = abilityData.base + (abilityData.bonus || 0);
  
  // Equipment bonuses
  if (character.equipment) {
    Object.values(character.equipment).forEach(item => {
      if (!item) return;
      
      if (Array.isArray(item)) {
        item.forEach(wonderousItem => {
          if (wonderousItem.bonuses) {
            wonderousItem.bonuses.forEach(bonus => {
              if (bonus.type === 'ability' && bonus.ability === ability) {
                total += bonus.value;
              }
            });
          }
        });
      } else if (item.bonuses) {
        item.bonuses.forEach(bonus => {
          if (bonus.type === 'ability' && bonus.ability === ability) {
            total += bonus.value;
          }
        });
      }
    });
  }
  
  // Status effect bonuses
  if (character.statusEffects) {
    character.statusEffects.forEach(effect => {
      if (effect.duration !== 0 && effect.modifiers?.abilityScores?.[ability]) {
        total += effect.modifiers.abilityScores[ability];
      }
    });
  }
  
  return total;
}
```

### 4. Carrying Capacity and Encumbrance

Add encumbrance calculation:

```javascript
/**
 * Calculate total weight of carried items
 * @param {Object} character - Player character object
 * @returns {number} Total weight in pounds
 */
export function calculateCarriedWeight(character) {
  let weight = 0;
  
  if (character.inventory?.items) {
    character.inventory.items.forEach(item => {
      weight += (item.weight || 0) * (item.quantity || 1);
    });
  }
  
  // Add currency weight (50 coins = 1 lb)
  const currency = character.inventory || {};
  const totalCoins = (currency.cp || 0) + (currency.sp || 0) + 
                     (currency.gp || 0) + (currency.ep || 0) + (currency.pp || 0);
  weight += Math.floor(totalCoins / 50);
  
  return weight;
}

/**
 * Calculate carrying capacity
 * @param {Object} character - Player character object
 * @returns {Object} Carrying capacity limits
 */
export function calculateCarryingCapacity(character) {
  const strScore = getTotalAbilityScoreWithEffects(character, 'strength');
  
  return {
    normal: strScore * 15,        // Normal carrying capacity
    pushDragLift: strScore * 30,  // Push, drag, or lift
    encumbered: strScore * 5,     // Encumbered threshold
    heavilyEncumbered: strScore * 10, // Heavily encumbered threshold
    current: calculateCarriedWeight(character)
  };
}
```

---

## GameContext Integration

### New Action Types

Add to [`GameContext.jsx`](../src/context/GameContext.jsx:251) reducer:

```javascript
// Equipment Management
case 'EQUIP_ITEM':
  // Equip item to specific slot, unequip previous if needed
  
case 'UNEQUIP_ITEM':
  // Remove item from slot, keep in inventory
  
case 'ADD_ITEM_TO_INVENTORY':
  // Add item from compendium to inventory
  
case 'REMOVE_ITEM_FROM_INVENTORY':
  // Remove item from inventory
  
case 'UPDATE_ITEM_QUANTITY':
  // Change item quantity
  
case 'ATTUNE_ITEM':
  // Attune to magical item
  
case 'UNATTUNE_ITEM':
  // Break attunement

// Spell Management
case 'ADD_SPELL_TO_CHARACTER':
  // Add spell to known spells
  
case 'REMOVE_SPELL_FROM_CHARACTER':
  // Remove spell from known spells
  
case 'PREPARE_SPELL':
  // Add spell to prepared list
  
case 'UNPREPARE_SPELL':
  // Remove spell from prepared list
  
case 'CAST_SPELL':
  // Cast spell and consume slot
  
case 'CONSUME_SPELL_SLOT':
  // Consume spell slot without casting
  
case 'RESTORE_SPELL_SLOT':
  // Restore single spell slot
  
case 'RESTORE_ALL_SPELL_SLOTS':
  // Long rest: restore all slots

// Feature Management  
case 'ADD_FEATURE_TO_CHARACTER':
  // Add class feature, feat, or racial trait
  
case 'REMOVE_FEATURE_FROM_CHARACTER':
  // Remove feature
  
case 'USE_FEATURE':
  // Track feature usage (limited use features)
  
case 'RESTORE_FEATURE_USES':
  // Restore feature uses (short/long rest)

// Status Effects
case 'ADD_STATUS_EFFECT_TO_PC':
  // Add status effect to player character
  
case 'REMOVE_STATUS_EFFECT_FROM_PC':
  // Remove specific status effect
  
case 'UPDATE_STATUS_EFFECT_DURATION':
  // Tick down effect duration
  
case 'CLEAR_ALL_STATUS_EFFECTS':
  // Clear all effects from character

// Character Updates
case 'UPDATE_CHARACTER_STATS':
  // Trigger recalculation of derived stats
  
case 'IMPORT_CHARACTER_FROM_MANCER':
  // Import character from charactermancer output
  
case 'UPDATE_ABILITY_SCORE':
  // Modify ability score
  
case 'LEVEL_UP_CHARACTER':
  // Increase character level
```

### Action Implementations

**Example: EQUIP_ITEM**

```javascript
case 'EQUIP_ITEM': {
  const { characterId, item, slot } = action.payload;
  const character = state.playerCharacters.get(characterId);
  
  if (!character) return state;
  
  const updatedCharacter = { ...character };
  
  // Unequip previous item in slot
  const previousItem = updatedCharacter.equipment[slot];
  if (previousItem) {
    previousItem.equipped = false;
    previousItem.equippedSlot = null;
  }
  
  // Equip new item
  const equippedItem = { ...item, equipped: true, equippedSlot: slot };
  updatedCharacter.equipment[slot] = equippedItem;
  
  // Update item in inventory
  updatedCharacter.inventory.items = updatedCharacter.inventory.items.map(invItem =>
    invItem.id === item.id ? equippedItem : invItem
  );
  
  // Recalculate AC if armor/shield
  if (slot === 'armor' || slot === 'shield') {
    updatedCharacter.armorClass.calculated = calculateAC(updatedCharacter);
  }
  
  updatedCharacter.updatedAt = Date.now();
  
  const newPlayerCharacters = new Map(state.playerCharacters);
  newPlayerCharacters.set(characterId, updatedCharacter);
  
  return {
    ...state,
    playerCharacters: newPlayerCharacters
  };
}
```

**Example: CAST_SPELL**

```javascript
case 'CAST_SPELL': {
  const { characterId, spell, spellLevel, targets } = action.payload;
  const character = state.playerCharacters.get(characterId);
  
  if (!character) return state;
  
  const updatedCharacter = { ...character };
  
  // Consume spell slot (if not cantrip)
  if (spellLevel > 0) {
    const slot = updatedCharacter.spellcasting.spellSlots[spellLevel];
    if (slot.current > 0) {
      slot.current--;
    } else {
      console.warn('No spell slots available');
      return state;
    }
  }
  
  updatedCharacter.updatedAt = Date.now();
  
  const newPlayerCharacters = new Map(state.playerCharacters);
  newPlayerCharacters.set(characterId, updatedCharacter);
  
  // Log to combat
  dispatch({
    type: 'COMBAT_LOG',
    payload: {
      entity: character.name,
      action: 'cast_spell',
      spell: spell.name,
      level: spellLevel,
      targets
    }
  });
  
  return {
    ...state,
    playerCharacters: newPlayerCharacters
  };
}
```

### State Structure Update

Update default state in [`GameContext.jsx`](../src/context/GameContext.jsx:80):

```javascript
// Current (line 151):
playerCharacters: new Map(),

// Enhanced:
playerCharacters: new Map(),     // Map<characterId, PlayerCharacter>
activeCharacterId: null,         // Currently selected PC
pcSheets: new Map(),             // Map<characterId, SheetUIState>
draggedCompendiumItem: null,     // Currently dragged compendium item
```

---

## UI Component Updates

### 1. Drop Zone Component

Create `src/components/PlayerCharacterSheet/DropZone.jsx`:

```javascript
import React, { useState } from 'react';
import './DropZone.css';

/**
 * DropZone - Visual drop zone for compendium items
 * Provides hover states and validation feedback
 */
const DropZone = ({ 
  onDrop, 
  acceptedTypes = [], 
  label, 
  validator = null,
  children,
  className = ''
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isValid, setIsValid] = useState(true);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      
      // Check if type is accepted
      const typeAccepted = acceptedTypes.length === 0 || 
                          acceptedTypes.includes(data.category);
      
      // Run custom validator
      const validatorPassed = !validator || validator(data.itemData);
      
      setIsValid(typeAccepted && validatorPassed);
      setIsDragOver(true);
    } catch (err) {
      setIsValid(false);
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      
      if (isValid && onDrop) {
        onDrop(data);
      }
    } catch (err) {
      console.error('Failed to parse dropped data:', err);
    }
  };

  const dropZoneClass = `
    drop-zone 
    ${className}
    ${isDragOver ? 'drop-zone--drag-over' : ''}
    ${isDragOver && !isValid ? 'drop-zone--invalid' : ''}
    ${isDragOver && isValid ? 'drop-zone--valid' : ''}
  `.trim();

  return (
    <div
      className={dropZoneClass}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {label && <div className="drop-zone__label">{label}</div>}
      {children}
      {isDragOver && (
        <div className="drop-zone__overlay">
          {isValid ? (
            <span className="drop-zone__message drop-zone__message--valid">
              ✓ Drop here
            </span>
          ) : (
            <span className="drop-zone__message drop-zone__message--invalid">
              ✗ Cannot drop this item here
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default DropZone;
```

### 2. Equipment Slot Display

Create `src/components/PlayerCharacterSheet/EquipmentSlot.jsx`:

```javascript
import React from 'react';
import { useGame } from '../../context/GameContext';
import DropZone from './DropZone';
import './EquipmentSlot.css';

/**
 * EquipmentSlot - Individual equipment slot with item display
 */
const EquipmentSlot = ({ 
  character, 
  slotName, 
  slotLabel, 
  acceptedTypes = [],
  icon 
}) => {
  const { dispatch } = useGame();
  const equippedItem = character.equipment?.[slotName];

  const handleDrop = (dragData) => {
    if (dragData.category !== 'items') return;
    
    const item = dragData.itemData;
    
    dispatch({
      type: 'EQUIP_ITEM',
      payload: {
        characterId: character.id,
        item,
        slot: slotName
      }
    });
  };

  const handleUnequip = () => {
    if (!equippedItem) return;
    
    dispatch({
      type: 'UNEQUIP_ITEM',
      payload: {
        characterId: character.id,
        slot: slotName
      }
    });
  };

  const validator = (item) => {
    // Validate item can be equipped in this slot
    if (slotName === 'armor' && item.armorType && item.armorType !== 'shield') {
      return true;
    }
    if (slotName === 'shield' && item.armorType === 'shield') {
      return true;
    }
    if ((slotName === 'mainHand' || slotName === 'offHand') && item.weaponType) {
      return true;
    }
    // Accessories accept wondrous items
    if (['ring1', 'ring2', 'necklace', 'cloak', 'boots', 'gloves', 'belt', 'headband'].includes(slotName)) {
      return item.type === 'wondrous' || item.type === 'accessory';
    }
    return false;
  };

  return (
    <DropZone
      onDrop={handleDrop}
      acceptedTypes={acceptedTypes}
      validator={validator}
      className="equipment-slot"
    >
      <div className="equipment-slot__header">
        {icon && <span className="equipment-slot__icon">{icon}</span>}
        <span className="equipment-slot__label">{slotLabel}</span>
      </div>
      
      {equippedItem ? (
        <div className="equipment-slot__item">
          <div className="equipment-slot__item-name">
            {equippedItem.name}
            {equippedItem.magical && <span className="magic-indicator">✨</span>}
          </div>
          {equippedItem.ac && (
            <div className="equipment-slot__stat">AC: {equippedItem.ac}</div>
          )}
          {equippedItem.damage && (
            <div className="equipment-slot__stat">
              Dmg: {equippedItem.damage} {equippedItem.damageType}
            </div>
          )}
          <button 
            className="equipment-slot__unequip-btn"
            onClick={handleUnequip}
            title="Unequip"
          >
            Unequip
          </button>
        </div>
      ) : (
        <div className="equipment-slot__empty">
          <span className="equipment-slot__empty-text">Empty</span>
        </div>
      )}
    </DropZone>
  );
};

export default EquipmentSlot;
```

### 3. Enhanced Inventory Tab with Drop Zones

Update [`InventoryTab.jsx`](../src/components/PlayerCharacterSheet/tabs/InventoryTab.jsx:1):

```javascript
import React, { useState } from 'react';
import { useGame } from '../../../context/GameContext';
import DropZone from '../DropZone';
import EquipmentSlot from '../EquipmentSlot';
import CarryingCapacity from './inventory/CarryingCapacity';
import WealthTracker from './inventory/WealthTracker';
import EquipmentList from './inventory/EquipmentList';
import '../PCSheet.css';

const InventoryTab = ({ character }) => {
  const { dispatch } = useGame();

  const handleInventoryDrop = (dragData) => {
    if (dragData.category !== 'items') return;
    
    dispatch({
      type: 'ADD_ITEM_TO_INVENTORY',
      payload: {
        characterId: character.id,
        item: dragData.itemData
      }
    });
  };

  return (
    <div className="pc-inventory-tab">
      {/* Equipment Slots Panel */}
      <div className="pc-inventory-equipment-slots">
        <h3>Equipment Slots</h3>
        
        <div className="equipment-grid">
          <EquipmentSlot 
            character={character}
            slotName="armor"
            slotLabel="Armor"
            acceptedTypes={['items']}
            icon="🛡️"
          />
          <EquipmentSlot 
            character={character}
            slotName="shield"
            slotLabel="Shield"
            acceptedTypes={['items']}
            icon="🛡️"
          />
          <EquipmentSlot 
            character={character}
            slotName="mainHand"
            slotLabel="Main Hand"
            acceptedTypes={['items', 'weapons']}
            icon="⚔️"
          />
          <EquipmentSlot 
            character={character}
            slotName="offHand"
            slotLabel="Off Hand"
            acceptedTypes={['items', 'weapons']}
            icon="🗡️"
          />
          
          {/* Accessories */}
          <EquipmentSlot character={character} slotName="ring1" slotLabel="Ring 1" icon="💍" />
          <EquipmentSlot character={character} slotName="ring2" slotLabel="Ring 2" icon="💍" />
          <EquipmentSlot character={character} slotName="necklace" slotLabel="Necklace" icon="📿" />
          <EquipmentSlot character={character} slotName="cloak" slotLabel="Cloak" icon="🧥" />
          <EquipmentSlot character={character} slotName="boots" slotLabel="Boots" icon="👢" />
          <EquipmentSlot character={character} slotName="gloves" slotLabel="Gloves" icon="🧤" />
          <EquipmentSlot character={character} slotName="belt" slotLabel="Belt" icon="🎗️" />
          <EquipmentSlot character={character} slotName="headband" slotLabel="Headband" icon="👑" />
        </div>
      </div>
      
      {/* Inventory List with Drop Zone */}
      <div className="pc-inventory-list-container">
        <h3>Inventory</h3>
        <DropZone
          onDrop={handleInventoryDrop}
          acceptedTypes={['items', 'weapons', 'armor']}
          label="Drop items here to add to inventory"
          className="inventory-drop-zone"
        >
          <EquipmentList character={character} />
        </DropZone>
      </div>
      
      {/* Wealth and Capacity */}
      <div className="pc-inventory-stats">
        <WealthTracker character={character} />
        <CarryingCapacity character={character} />
      </div>
    </div>
  );
};

export default InventoryTab;
```

### 4. Enhanced Spells Tab with Drop Zone

Update [`SpellsTab.jsx`](../src/components/PlayerCharacterSheet/tabs/SpellsTab.jsx:1):

```javascript
// Add at top
import DropZone from '../DropZone';

// In component render, wrap spell list:
<DropZone
  onDrop={handleSpellDrop}
  acceptedTypes={['spells']}
  label="Drop spells here to add to spellbook"
  className="spells-drop-zone"
>
  <SpellList 
    level={level}
    spells={spells}
    character={character}
    expanded={expandedLevels[level]}
    onToggle={() => toggleLevel(level)}
    onSpellClick={handleSpellClick}
  />
</DropZone>

// Add handler
const handleSpellDrop = (dragData) => {
  if (dragData.category !== 'spells') return;
  
  dispatch({
    type: 'ADD_SPELL_TO_CHARACTER',
    payload: {
      characterId: character.id,
      spell: dragData.itemData
    }
  });
};
```

### 5. Status Effects Display Component

Create `src/components/PlayerCharacterSheet/StatusEffectsDisplay.jsx`:

```javascript
import React from 'react';
import { useGame } from '../../context/GameContext';
import './StatusEffectsDisplay.css';

/**
 * StatusEffectsDisplay - Shows active status effects with durations
 */
const StatusEffectsDisplay = ({ character }) => {
  const { dispatch } = useGame();
  
  const activeEffects = character.statusEffects?.filter(
    effect => effect.duration !== 0
  ) || [];

  const handleRemoveEffect = (effectId) => {
    dispatch({
      type: 'REMOVE_STATUS_EFFECT_FROM_PC',
      payload: {
        characterId: character.id,
        effectId
      }
    });
  };

  if (activeEffects.length === 0) {
    return null;
  }

  return (
    <div className="status-effects-display">
      <h4 className="status-effects-title">Status Effects</h4>
      <div className="status-effects-list">
        {activeEffects.map(effect => (
          <div 
            key={effect.id}
            className="status-effect-badge"
            style={{ borderColor: effect.color }}
            title={effect.description}
          >
            {effect.icon && <span className="status-effect-icon">{effect.icon}</span>}
            <span className="status-effect-name">{effect.name}</span>
            {effect.duration > 0 && (
              <span className="status-effect-duration">
                ({effect.duration}r)
              </span>
            )}
            {effect.concentration && (
              <span className="status-effect-concentration" title="Requires concentration">
                ⚡
              </span>
            )}
            <button
              className="status-effect-remove"
              onClick={() => handleRemoveEffect(effect.id)}
              title="Remove effect"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatusEffectsDisplay;
```

---

## Drag-and-Drop System

### Compendium Item Drag Source

In `CompendiumPanel.jsx` (to be created), items should set drag data:

```javascript
const handleDragStart = (e, item, category) => {
  const dragData = {
    type: 'COMPENDIUM_ITEM',
    category: category,        // 'items', 'spells', 'feats', etc.
    itemId: item.id,
    itemData: item,
    source: item.source,
    timestamp: Date.now()
  };
  
  e.dataTransfer.setData('application/json', JSON.stringify(dragData));
  e.dataTransfer.effectAllowed = 'copy';
};

// On compendium item
<div
  draggable={true}
  onDragStart={(e) => handleDragStart(e, item, 'items')}
  className="compendium-item"
>
  {item.name}
</div>
```

### Drop Zone Validation Matrix

| Target Zone | Accepted Types | Validator Logic |
|-------------|---------------|-----------------|
| **Inventory** | items, weapons, armor | Always accept |
| **Equipment Slot (armor)** | items, armor | `item.armorType && item.armorType !== 'shield'` |
| **Equipment Slot (shield)** | items, armor | `item.armorType === 'shield'` |
| **Equipment Slot (mainHand)** | items, weapons | `item.weaponType` |
| **Equipment Slot (offHand)** | items, weapons | `item.weaponType` |
| **Equipment Slot (accessories)** | items | `item.type === 'wondrous'` |
| **Spells Tab** | spells | Check spell level vs character level |
| **Features Tab** | feats, abilities | Check prerequisites |

---

## Interactive Feature Implementation

### 1. Spell Casting Workflow

Create `src/systems/SpellCastingSystem.js`:

```javascript
import { calculateSpellSaveDC, calculateSpellAttackBonus } from '../models/PlayerCharacter';

export class SpellCastingSystem {
  constructor(gameState, dispatch) {
    this.gameState = gameState;
    this.dispatch = dispatch;
  }

  /**
   * Begin spell casting workflow
   */
  beginCasting(character, spell, spellLevel) {
    // Validate spell slot availability
    if (spellLevel > 0) {
      const slots = character.spellcasting.spellSlots[spellLevel];
      if (!slots || slots.current <= 0) {
        console.warn('No spell slots available');
        return;
      }
    }

    // Determine targeting mode
    if (spell.targetType === 'self') {
      this.executeSelfTargetSpell(character, spell, spellLevel);
    } else if (spell.areaOfEffect) {
      this.beginAoETargeting(character, spell, spellLevel);
    } else if (spell.targetType === 'single') {
      this.beginSingleTargeting(character, spell, spellLevel);
    } else if (spell.targetType === 'multiple') {
      this.beginMultipleTargeting(character, spell, spellLevel);
    }
  }

  /**
   * Execute self-targeted spell
   */
  executeSelfTargetSpell(character, spell, spellLevel) {
    this.dispatch({
      type: 'CAST_SPELL',
      payload: {
        characterId: character.id,
        spell,
        spellLevel,
        targets: [character]
      }
    });

    // Apply effects
    if (spell.healing) {
      this.applyHealing(character, spell, spellLevel);
    }
    
    if (spell.effects) {
      this.applySpellEffects(character, spell, [character]);
    }
  }

  /**
   * Begin AoE targeting mode
   */
  beginAoETargeting(character, spell, spellLevel) {
    const aoe = spell.areaOfEffect;
    
    this.dispatch({
      type: 'ENTER_TARGETING_MODE',
      payload: {
        characterId: character.id,
        spell,
        spellLevel,
        targetingType: 'aoe',
        aoeType: aoe.type,      // 'sphere', 'cone', 'cube', 'line'
        aoeSize: aoe.size,      // Radius/dimensions in feet
        range: this.parseRange(spell.range)
      }
    });
  }

  /**
   * Begin single target mode
   */
  beginSingleTargeting(character, spell, spellLevel) {
    this.dispatch({
      type: 'ENTER_TARGETING_MODE',
      payload: {
        characterId: character.id,
        spell,
        spellLevel,
        targetingType: 'single',
        range: this.parseRange(spell.range),
        validTargets: this.suggestTargets(character, spell)
      }
    });
  }

  /**
   * Suggest valid targets based on spell and field of view
   */
  suggestTargets(character, spell) {
    const allEntities = [
      ...this.gameState.characters,
      ...this.gameState.enemies
    ];

    const range = this.parseRange(spell.range);
    const inRange = allEntities.filter(entity => {
      const distance = this.calculateDistance(character, entity);
      return distance <= range;
    });

    // If attack spell, suggest enemies
    if (spell.attack) {
      return inRange.filter(e => !e.isPlayer);
    }
    
    // If healing/buff, suggest allies
    if (spell.healing || spell.effects?.some(e => e.beneficial)) {
      return inRange.filter(e => e.isPlayer);
    }

    return inRange;
  }

  /**
   * Execute spell on confirmed targets
   */
  executeSpell(character, spell, spellLevel, targets) {
    // Consume spell slot
    this.dispatch({
      type: 'CAST_SPELL',
      payload: {
        characterId: character.id,
        spell,
        spellLevel,
        targets
      }
    });

    // Attack roll
    if (spell.attack) {
      this.resolveSpellAttack(character, spell, spellLevel, targets);
    }
    
    // Saving throw
    if (spell.save) {
      this.resolveSpellSave(character, spell, spellLevel, targets);
    }
    
    // Automatic effects
    if (spell.healing) {
      targets.forEach(target => this.applyHealing(target, spell, spellLevel));
    }
    
    if (spell.effects) {
      this.applySpellEffects(character, spell, targets);
    }
  }

  parseRange(rangeStr) {
    if (rangeStr === 'Self') return 0;
    if (rangeStr === 'Touch') return 5;
    const match = rangeStr.match(/(\d+)/);
    return match ? parseInt(match[1]) : 60;
  }

  calculateDistance(entity1, entity2) {
    const dx = entity1.gridX - entity2.gridX;
    const dy = entity1.gridY - entity2.gridY;
    return Math.sqrt(dx * dx + dy * dy) * 5; // Convert to feet (5ft per square)
  }
}
```

### 2. Equipment Equip/Unequip with Recalculation

Extend GameContext reducer actions to trigger recalculations:

```javascript
case 'EQUIP_ITEM': {
  // ... existing equip logic ...
  
  // Trigger full stat recalculation
  updatedCharacter.armorClass.calculated = calculateAC(updatedCharacter);
  updatedCharacter.carryingCapacity = calculateCarryingCapacity(updatedCharacter);
  
  // Recalculate ability-dependent stats if item affects abilities
  if (item.bonuses?.some(b => b.type === 'ability')) {
    // Recalculate saves
    Object.keys(updatedCharacter.savingThrows).forEach(ability => {
      const save = updatedCharacter.savingThrows[ability];
      save.total = calculateSavingThrow(updatedCharacter, ability);
    });
    
    // Recalculate skills
    Object.keys(updatedCharacter.skills).forEach(skillName => {
      const skill = updatedCharacter.skills[skillName];
      skill.total = calculateSkillModifier(updatedCharacter, skillName);
    });
  }
  
  // ... rest of logic
}
```

### 3. Item Usage (Consumables, Magic Items)

Add action for using items:

```javascript
case 'USE_ITEM': {
  const { characterId, itemId, targetId } = action.payload;
  const character = state.playerCharacters.get(characterId);
  
  if (!character) return state;
  
  const item = character.inventory.items.find(i => i.id === itemId);
  if (!item) return state;
  
  const updatedCharacter = { ...character };
  
  // Consumable: reduce uses or remove
  if (item.consumable) {
    if (item.uses) {
      item.uses.current--;
      if (item.uses.current <= 0) {
        // Remove item
        updatedCharacter.inventory.items = updatedCharacter.inventory.items.filter(
          i => i.id !== itemId
        );
      }
    } else if (item.quantity > 1) {
      item.quantity--;
    } else {
      // Remove last item
      updatedCharacter.inventory.items = updatedCharacter.inventory.items.filter(
        i => i.id !== itemId
      );
    }
  }
  
  // Execute item effects (healing, buffs, etc.)
  // ... implementation depends on item.effects structure
  
  const newPlayerCharacters = new Map(state.playerCharacters);
  newPlayerCharacters.set(characterId, updatedCharacter);
  
  return {
    ...state,
    playerCharacters: newPlayerCharacters
  };
}
```

---

## Charactermancer Integration

### Character Import from Charactermancer

The charactermancer will output a complete character object matching the [`PlayerCharacter`](../src/models/PlayerCharacter.js:363) structure. Import action:

```javascript
case 'IMPORT_CHARACTER_FROM_MANCER': {
  const { characterData } = action.payload;
  
  // Validate required fields
  if (!characterData.name || !characterData.id) {
    console.error('Invalid character data from charactermancer');
    return state;
  }
  
  // Merge with defaults to ensure all fields exist
  const character = {
    ...createPlayerCharacter({
      name: characterData.name,
      race: characterData.race,
      characterClass: characterData.class,
      level: characterData.level
    }),
    ...characterData,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  
  // Calculate all derived stats
  character.armorClass.calculated = calculateAC(character);
  character.proficiencyBonus = calculateProficiencyBonus(character.level);
  character.initiative.total = calculateInitiative(character);
  
  const newPlayerCharacters = new Map(state.playerCharacters);
  newPlayerCharacters.set(character.id, character);
  
  // Auto-open character sheet
  const newPCSheets = new Map(state.pcSheets);
  newPCSheets.set(character.id, {
    position: { x: 100, y: 100 },
    minimized: false,
    zIndex: Date.now()
  });
  
  return {
    ...state,
    playerCharacters: newPlayerCharacters,
    pcSheets: newPCSheets,
    activeCharacterId: character.id
  };
}
```

### Charactermancer Output Mapping

The charactermancer outputs structured data from its steps. Map to PlayerCharacter:

```javascript
function mapCharactermancerToPlayerCharacter(mancerData) {
  return {
    id: crypto.randomUUID(),
    name: mancerData.step7_personalization.identity.name,
    
    // Identity
    race: mancerData.step3_species.species.name,
    background: mancerData.step4_background.background.name,
    alignment: mancerData.step7_personalization.identity.alignment,
    
    // Class
    class: mancerData.step5_class.characterClass.className,
    level: 1,
    
    // Ability scores (base from step 2 + racial bonuses from step 3)
    abilityScores: {
      strength: {
        base: mancerData.step2_abilityScores.abilityScores.strength.base +
              (mancerData.step3_species.species.abilityBonuses.strength || 0),
        bonus: 0
      },
      // ... repeat for all abilities
    },
    
    // Proficiencies from class and background
    proficiencies: {
      armor: mancerData.step5_class.characterClass.proficiencies.armor,
      weapons: mancerData.step5_class.characterClass.proficiencies.weapons,
      tools: [
        ...mancerData.step4_background.background.toolProficiencies
      ],
      languages: [
        ...mancerData.step3_species.species.proficiencies.languages,
        ...mancerData.step4_background.background.languages
      ]
    },
    
    // Skills from class and background
    skills: mapSkillProficiencies(
      mancerData.step5_class.skills,
      mancerData.step4_background.background.skillProficiencies
    ),
    
    // Inventory from equipment step
    inventory: {
      ...createDefaultInventory(),
      items: [
        ...mancerData.step6_equipment.classChoices.flatMap(choice => 
          Array.isArray(choice) ? choice : [choice]
        ),
        ...mancerData.step6_equipment.backgroundItems
      ],
      gp: mancerData.step6_equipment.startingGold
    },
    
    // Spellcasting (if applicable)
    spellcasting: mancerData.step5_class.spellcasting ? {
      ...createDefaultSpellcasting(),
      ability: mancerData.step5_class.characterClass.spellcastingAbility,
      cantrips: mancerData.step5_class.spellcasting.cantrips,
      knownSpells: mancerData.step5_class.spellcasting.spells,
      preparedSpells: mancerData.step5_class.spellcasting.spells.map(s => s.id),
      spellSlots: calculateSpellSlotsForLevel(1)
    } : createDefaultSpellcasting(),
    
    // Features from race and class
    features: [
      ...mancerData.step3_species.species.traits,
      ...mancerData.step5_class.features,
      mancerData.step4_background.background.feature
    ],
    
    // Biography
    appearance: mancerData.step7_personalization.identity,
    background: {
      name: mancerData.step4_background.background.name,
      trait: mancerData.step7_personalization.personality.traits.join('; '),
      ideal: mancerData.step7_personalization.personality.ideals,
      bond: mancerData.step7_personalization.personality.bonds,
      flaw: mancerData.step7_personalization.personality.flaws
    },
    notes: mancerData.step7_personalization.personality.backstory,
    
    // Images
    portrait: mancerData.step7_personalization.images.portrait,
    token: mancerData.step7_personalization.images.token
  };
}
```

---

## Migration Strategy

### Backward Compatibility for Existing Characters

All existing characters stored in localStorage must continue to function. Migration approach:

**1. Version Field:**
Add version field to PlayerCharacter:

```javascript
// In createPlayerCharacter()
modelVersion: '2.0',  // Current version with equipment slots
```

**2. Migration Function:**
Create `src/utils/characterMigration.js`:

```javascript
/**
 * Migrate character from old structure to new structure
 */
export function migrateCharacter(character) {
  const version = character.modelVersion || '1.0';
  
  if (version === '2.0') {
    return character; // Already latest version
  }
  
  // V1 -> V2 Migration
  if (version === '1.0') {
    return migrateV1ToV2(character);
  }
  
  return character;
}

function migrateV1ToV2(character) {
  const migrated = { ...character };
  
  // Add equipment slots
  if (!migrated.equipment) {
    migrated.equipment = {
      armor: null,
      shield: null,
      mainHand: null,
      offHand: null,
      ring1: null,
      ring2: null,
      necklace: null,
      cloak: null,
      boots: null,
      gloves: null,
      belt: null,
      headband: null,
      wondrous: []
    };
    
    // Migrate equipped items from inventory to slots
    if (migrated.inventory?.items) {
      migrated.inventory.items.forEach(item => {
        if (!item.equipped) return;
        
        if (item.type === 'armor' && item.armorType !== 'shield') {
          migrated.equipment.armor = item;
        } else if (item.type === 'armor' && item.armorType === 'shield') {
          migrated.equipment.shield = item;
        } else if (item.type === 'weapon' && !migrated.equipment.mainHand) {
          migrated.equipment.mainHand = item;
        } else if (item.type === 'weapon') {
          migrated.equipment.offHand = item;
        }
      });
    }
  }
  
  // Add status effects array
  if (!migrated.statusEffects) {
    migrated.statusEffects = [];
  }
  
  // Enhance inventory items with new fields
  if (migrated.inventory?.items) {
    migrated.inventory.items = migrated.inventory.items.map(item => ({
      ...item,
      source: item.source || null,
      rarity: item.rarity || 'common',
      requiresAttunement: item.requiresAttunement || false,
      attuned: item.attuned || false,
      magical: item.magical || false,
      bonuses: item.bonuses || []
    }));
  }
  
  // Update model version
  migrated.modelVersion = '2.0';
  migrated.updatedAt = Date.now();
  
  return migrated;
}
```

**3. Apply Migration on Load:**
Update `getInitialState()` in [`GameContext.jsx`](../src/context/GameContext.jsx:205):

```javascript
// Around line 218-226
if (savedPlayerCharacters) {
  try {
    const parsed = JSON.parse(savedPlayerCharacters);
    const charactersArray = Array.from(new Map(parsed));
    
    // Migrate each character
    const migratedCharacters = charactersArray.map(([id, char]) => {
      const migrated = migrateCharacter(char);
      return [id, migrated];
    });
    
    playerCharacters = new Map(migratedCharacters);
  } catch (e) {
    console.error('Failed to parse saved player characters:', e);
  }
}
```

**4. Testing Migration:**
- Create test characters with V1 structure
- Verify all fields migrate correctly
- Ensure equipped items move to equipment slots
- Confirm no data loss

---

## Implementation Checklist

### Phase 1: Data Model Foundation (Week 1)
- [ ] Add `equipment` object to `createPlayerCharacter()` in [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:363)
- [ ] Update `createInventoryItem()` with enhanced schema
- [ ] Update `createSpell()` with enhanced fields
- [ ] Add `statusEffects` array to character structure
- [ ] Update `createDefaultSpellcasting()` with preparation fields
- [ ] Add `modelVersion` field
- [ ] Create migration utility in `src/utils/characterMigration.js`
- [ ] Test migration with sample V1 characters

### Phase 2: Calculation Enhancements (Week 1-2)
- [ ] Implement `calculateAC()` with equipment slots
- [ ] Implement `calculateEquipmentACBonuses()`
- [ ] Implement `calculateStatusEffectACBonuses()`
- [ ] Implement `calculateWeaponAttackBonus()`
- [ ] Implement `calculateWeaponDamage()`
- [ ] Implement `getTotalAbilityScoreWithEffects()`
- [ ] Implement `calculateCarriedWeight()`
- [ ] Implement `calculateCarryingCapacity()`
- [ ] Add unit tests for all calculation functions

### Phase 3: GameContext Actions (Week 2)
- [ ] Implement `EQUIP_ITEM` action
- [ ] Implement `UNEQUIP_ITEM` action
- [ ] Implement `ADD_ITEM_TO_INVENTORY` action
- [ ] Implement `REMOVE_ITEM_FROM_INVENTORY` action
- [ ] Implement `ATTUNE_ITEM` / `UNATTUNE_ITEM` actions
- [ ] Implement `ADD_SPELL_TO_CHARACTER` action
- [ ] Implement `PREPARE_SPELL` / `UNPREPARE_SPELL` actions
- [ ] Implement `CAST_SPELL` action
- [ ] Implement `CONSUME_SPELL_SLOT` / `RESTORE_SPELL_SLOT` actions
- [ ] Implement `ADD_FEATURE_TO_CHARACTER` action
- [ ] Implement `USE_FEATURE` action
- [ ] Implement status effect actions (`ADD_STATUS_EFFECT_TO_PC`, etc.)
- [ ] Implement `IMPORT_CHARACTER_FROM_MANCER` action
- [ ] Test all actions with sample dispatches

### Phase 4: UI Components - Drop Zones (Week 3)
- [ ] Create `DropZone.jsx` component
- [ ] Create `DropZone.css` with hover states
- [ ] Create `EquipmentSlot.jsx` component
- [ ] Create `EquipmentSlot.css`
- [ ] Test drop zone validation logic
- [ ] Test visual feedback (valid/invalid hovers)

### Phase 5: UI Components - Equipment Display (Week 3)
- [ ] Update [`InventoryTab.jsx`](../src/components/PlayerCharacterSheet/tabs/InventoryTab.jsx:1) with equipment slots grid
- [ ] Add drop zone to inventory list
- [ ] Update `WeaponsList.jsx` to show attack/damage calculations
- [ ] Update `ArmorDisplay.jsx` to show AC calculations
- [ ] Add equipment bonuses display
- [ ] Test equip/unequip workflow

### Phase 6: UI Components - Spells (Week 4)
- [ ] Update [`SpellsTab.jsx`](../src/components/PlayerCharacterSheet/tabs/SpellsTab.jsx:1) with drop zone
- [ ] Add spell preparation UI (prepare/unprepare buttons)
- [ ] Add spell casting buttons with slot consumption
- [ ] Create spell targeting indicator
- [ ] Test spell preparation limits
- [ ] Test spell slot tracking

### Phase 7: UI Components - Status Effects (Week 4)
- [ ] Create `StatusEffectsDisplay.jsx`
- [ ] Create `StatusEffectsDisplay.css`
- [ ] Add status effect badges with icons
- [ ] Add duration display
- [ ] Add remove effect button
- [ ] Integrate into character sheet sidebar or header
- [ ] Test status effect display and removal

### Phase 8: Interactive Systems (Week 5)
- [ ] Create `SpellCastingSystem.js`
- [ ] Implement `beginCasting()` workflow
- [ ] Implement AoE targeting mode
- [ ] Implement single target mode
- [ ] Implement target suggestion algorithm
- [ ] Implement spell execution with saves/attacks
- [ ] Add item usage action handler
- [ ] Test spell casting end-to-end

### Phase 9: Charactermancer Integration (Week 5-6)
- [ ] Create `mapCharactermancerToPlayerCharacter()` utility
- [ ] Map ability scores with racial bonuses
- [ ] Map proficiencies from class + background
- [ ] Map skill selections
- [ ] Map starting equipment
- [ ] Map spellcasting if applicable
- [ ] Map features and traits
- [ ] Test import with all class types
- [ ] Test import with multiclass characters (future)

### Phase 10: Compendium Drag Source (Week 6)
- [ ] Add `draggable={true}` to compendium items
- [ ] Implement `handleDragStart()` in CompendiumPanel
- [ ] Set drag data payload with item info
- [ ] Add drag preview styling
- [ ] Test drag from all compendium categories

### Phase 11: Testing & Polish (Week 7)
- [ ] End-to-end test: Drag item → Inventory → Equip → AC recalculates
- [ ] End-to-end test: Drag spell → Spellbook → Prepare → Cast → Slot consumed
- [ ] End-to-end test: Create character in mancer → Import → Open sheet
- [ ] Test migration with legacy characters
- [ ] Test all equipment slots with different item types
- [ ] Test attunement limits (3 items max)
- [ ] Test carrying capacity warnings
- [ ] Performance test with 100+ items in inventory
- [ ] Accessibility test (keyboard navigation, screen readers)

### Phase 12: Documentation (Week 7)
- [ ] Update user guide with new features
- [ ] Document drag-and-drop workflow
- [ ] Document charactermancer import process
- [ ] Document status effects system
- [ ] Add inline code comments
- [ ] Create migration guide for developers

---

## Conclusion

This comprehensive update transforms the Player Character Sheet System from a basic display into a fully interactive, compendium-integrated character management system. The phased implementation ensures each component is built and tested incrementally, maintaining stability throughout development.

**Key Success Metrics:**
- ✅ All existing characters migrate without data loss
- ✅ Drag-and-drop works for items, spells, and features
- ✅ AC recalculates automatically when equipment changes
- ✅ Spell casting consumes slots and applies effects
- ✅ Characters from charactermancer import correctly
- ✅ Status effects display and track durations
- ✅ Performance remains smooth with large inventories

**Next Steps:**
1. Review and approve this architecture document
2. Begin Phase 1 implementation (Data Model Foundation)
3. Set up automated tests for calculation functions
4. Create mockups for new UI components
5. Coordinate with compendium and charactermancer development teams

---

**Document Control:**
- **Version:** 1.0
- **Author:** Roo (Architect Mode)
- **Last Updated:** 2025-11-09
- **Status:** Ready for Review & Implementation