# Dynamic Character System Implementation Plan

## Overview

Transform the Gauntlet mode character sheets from hardcoded static data to dynamic, compendium-backed characters that auto-update when players level up or acquire new skills/items/spells.

## Requirements

1. **Spells and items must be dynamic** - loaded from the 5e compendium
2. **Gauntlet HUD must show correct actions** - based on character chosen at game start
3. **Character sheets must be living/auto-updating** - when player levels up or adds new skills/items/spells
4. **Fresh start on new run** - level 3 with no equipment (just clothing)
5. **Level progression** - Wave 5 → Level 4, Wave 12 → Level 5, Wave 20 → Final fight
6. **Rest system** - Restores HP, spell slots, status effects; allows spell preparation

---

## Implementation Status

### ✅ Phase 1: Spell Reference System (COMPLETE)

**File:** `src/utils/spellReference.js`

Created utility to load full spell data from compendium with:
- `createSpellReference()` - Converts raw compendium spell to usable format
- `getSpellReference(spellName)` - Load single spell by name
- `getSpellReferences(spellNames[])` - Batch load spells
- `getClassSpells(className, maxLevel)` - Get all spells for a class
- `getClassCantrips(className)` - Get cantrips only
- `getSpellSlots(className, characterLevel)` - Get spell slot tables
- `getMaxSpellLevel(className, characterLevel)` - Max spell level at level

Spell references include:
- Full casting details (time, range, components, duration)
- Mechanics (attack roll, save DC, damage, healing)
- Description text
- School, concentration, ritual flags
- Classes that can use the spell

### ✅ Phase 2: Character Template System (COMPLETE)

**File:** `src/config/coopHeroes.js`

Refactored hero definitions to:
- Define HERO_TEMPLATES with class/race/skills/features (no equipment)
- Use `getSpellReferences()` to load spells from compendium
- Characters start with empty equipment slots
- `createFreshGauntletCharacter(heroTemplate)` - Resets character for new run
- `getCoopHeroes()` - Async function that builds full characters from templates

### ✅ Phase 2.5: Character Actions Utility (COMPLETE)

**File:** `src/utils/characterActions.js`

Created utility to derive available actions from character data:
- `getCharacterActions(character)` - Returns categorized actions:
  - `attacks[]` - Weapon attacks from equipped items + unarmed strike
  - `cantrips[]` - Cantrip spell actions
  - `spells[]` - Prepared spell actions
  - `features[]` - Class feature actions with uses
  - `standard[]` - Standard D&D actions (Dash, Dodge, etc.)
  - `bonus[]` - Bonus action abilities
  - `reactions[]` - Reaction abilities
- `getWeaponAttack(character, weapon)` - Generate attack action from weapon
- `getUnarmedStrike(character)` - Generate unarmed strike (with Monk handling)
- `getSpellAction(character, spell)` - Generate spell action with DC/attack bonus
- `getFeatureAction(character, feature)` - Generate feature action
- `canCastSpell(character, spellLevel)` - Check if has available slots
- `canUseFeature(feature)` - Check if has remaining uses

---

### ✅ Phase 3: Update GauntletPlayerHUD ActionsTab (COMPLETE)

**File modified:** `src/components/GauntletHUD/GauntletPlayerHUD.jsx`

Changes completed:
1. ✅ Imported `getCharacterActions`, `canCastSpell`, `canUseFeature` from characterActions.js
2. ✅ Replaced hardcoded action list with `useMemo` that calls `getCharacterActions(character)`
3. ✅ Render categorized sections: Attacks, Cantrips, Spells, Features, Bonus Actions, Reactions, Standard Actions
4. ✅ Show attack bonus and damage dice for weapon attacks
5. ✅ Show spell level and slot availability for spells
6. ✅ Show uses remaining for class features
7. ✅ Disable/gray out actions that can't be used (unavailable class)
8. ✅ Added comprehensive CSS styling in GauntletPlayerHUD.css

---

## 🔲 Remaining Work

### Phase 4: Create HUD Panels (Slide-out from Player HUD)

All panels should be slide-out panels from the GauntletPlayerHUD (like existing MerchantPanel).

#### 4a. Equipment Management Panel
**New file:** `src/components/GauntletHUD/panels/EquipmentManagementPanel.jsx`

Features:
- Show all equipment slots (mainHand, offHand, armor, shield, etc.)
- Show inventory items
- Drag-drop or click to equip/unequip
- Show item stats on hover

#### 4b. Spell Preparation Panel
**New file:** `src/components/GauntletHUD/panels/SpellPreparationPanel.jsx`

Features:
- Only available during Hub/Rest phase
- Show all spells known to the character's class at current level
- Let prepared casters (Cleric, Druid, Wizard, Paladin) swap prepared spells
- Enforce max prepared limit (level + spellcasting modifier)
- Known casters (Sorcerer, Bard, Warlock) see their fixed list

#### 4c. Level Up Panel
**New file:** `src/components/GauntletHUD/panels/LevelUpPanel.jsx`

Features:
- Shows when level up is available (after wave 5 or 12)
- HP increase display (average + CON mod)
- New spell slots gained
- New spells available for selection
- ASI/Feat choice at level 4
- Subclass features gained

### Phase 5: Update MerchantPanel

**File:** `src/components/GauntletHUD/panels/MerchantPanel.jsx`

Current state: Basic shop UI
Target state: Integrated with character gold and inventory

Changes needed:
1. Connect to character's gold from state
2. Add items to character's inventory on purchase
3. Show equipped status for weapons/armor
4. Category filtering (weapons, armor, potions, etc.)

### Phase 6: Level Up Progression Logic

**File to modify:** `src/components/Gauntlet/GauntletManager.jsx`

Add level up triggers:
```javascript
const LEVEL_UP_WAVES = {
  5: 4,   // After wave 5, characters become level 4
  12: 5   // After wave 12, characters become level 5
};
```

On wave completion:
1. Check if wave triggers level up
2. Update character level
3. Recalculate HP (add average die + CON mod)
4. Update spell slots via `getSpellSlots()`
5. Show level up panel for spell/ASI choices

### Phase 7: Rest System Integration

**File to modify:** `src/components/Gauntlet/GauntletManager.jsx`

On entering Hub phase:
1. Restore all HP to max
2. Restore all spell slots to max
3. Clear all status effects
4. Reset short-rest feature uses
5. Enable spell preparation panel access

---

## Key Files Reference

### Utilities (already created)
- `src/utils/spellReference.js` - Spell compendium loading
- `src/utils/characterActions.js` - Action derivation from character
- `src/utils/itemDataLoader.js` - Item compendium loading (pre-existing)
- `src/utils/spellDataLoader.js` - Spell data loading (pre-existing)

### Config (modified)
- `src/config/coopHeroes.js` - Hero templates and character building

### Components to modify
- `src/components/GauntletHUD/GauntletPlayerHUD.jsx` - Main HUD component
- `src/components/Gauntlet/GauntletManager.jsx` - Game state management

### Components to create
- `src/components/GauntletHUD/panels/EquipmentManagementPanel.jsx`
- `src/components/GauntletHUD/panels/SpellPreparationPanel.jsx`
- `src/components/GauntletHUD/panels/LevelUpPanel.jsx`

### Context/State
- `src/context/GauntletContext.jsx` - Gauntlet-specific state
- `src/context/GameContext/reducers/playerCharacterReducer.js` - Character state updates

---

## Data Flow

```
Character Selection (DemoCharacterSelection)
    ↓
getCoopHeroes() loads templates with compendium spells
    ↓
GauntletManager adds characters to state
    ↓
GauntletPlayerHUD renders for each character
    ↓
ActionsTab calls getCharacterActions(character)
    ↓
Dynamic actions based on:
  - character.equipment (weapon attacks)
  - character.spellcasting.cantrips (cantrip actions)
  - character.spellcasting.knownSpells + preparedSpells (spell actions)
  - character.features (feature actions)
```

---

## Testing Checklist

- [ ] Character selection loads heroes with proper spells from compendium
- [ ] Characters start at level 3 with no equipment
- [ ] ActionsTab shows weapon attacks when weapons equipped
- [ ] ActionsTab shows cantrips and prepared spells
- [ ] Spell slots update correctly on spell cast
- [ ] Rest restores HP and spell slots
- [ ] Spell preparation panel allows swapping spells
- [ ] Equipment panel allows equip/unequip
- [ ] Level up triggers at waves 5 and 12
- [ ] Level up increases HP and spell slots correctly
- [ ] New gauntlet run resets character to fresh level 3
