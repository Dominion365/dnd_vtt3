# Ranger Implementation Task (XPHB 2024)

## Overview
This document outlines the features needed to implement the Ranger class for XPHB 2024 in Gauntlet Mode.

## Current Status: ✅ FULLY IMPLEMENTED (100%)

The Ranger class has been fully implemented with all features:
- ✅ `rangerActionsReducer.js` - All actions implemented
- ✅ `rangerUtils.js` - All helper functions
- ✅ `RangerResourceDisplay.jsx` / `.css` - HUD display

---

## Core Class Features (All Rangers)

### Level 1: Favored Enemy (Hunter's Mark)

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `CAST_HUNTERS_MARK` | 1 | **Critical** | Bonus action, 1d6 extra damage on hits |
| `MOVE_HUNTERS_MARK` | 1 | **Critical** | Bonus action when target dies |
| `RELENTLESS_HUNTER` | 13 | High | Damage can't break concentration |
| `PRECISE_HUNTER` | 17 | Medium | Advantage on attacks vs marked target |
| `FOE_SLAYER` | 20 | Low | Hunter's Mark deals d10 instead of d6 |

**Hunter's Mark Uses (no spell slot):**
| Level | Uses/LR |
|-------|---------|
| 1-8   | 2       |
| 9-12  | 3       |
| 13+   | ∞ (unlimited) |

### Level 6: Roving

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `APPLY_ROVING` | 6 | Medium | +10ft speed (no heavy armor), climb/swim = walk |

### Level 10: Tireless

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `USE_TIRELESS` | 10 | Medium | Magic action: 1d8 + WIS temp HP (WIS mod uses/LR) |
| `EXHAUSTION_RECOVERY` | 10 | Low | Reduce exhaustion by 1 on short rest |

### Level 14: Nature's Veil

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `NATURES_VEIL` | 14 | Medium | Bonus action: Invisible until end of next turn (WIS mod uses/LR) |

### Level 18: Feral Senses

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `FERAL_SENSES` | 18 | Low | Blindsight 30ft |

---

## Subclass: Beast Master

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `SUMMON_BEAST_COMPANION` | 3 | High | Choose beast type, acts on Ranger's turn |
| `COMMAND_COMPANION` | 3 | High | Bonus action: Attack, Dash, Disengage, Dodge, Help |
| `EXCEPTIONAL_TRAINING` | 7 | Medium | Companion gains bonus skills, proficiencies |
| `BESTIAL_FURY` | 11 | Medium | Companion gets multiattack |
| `SHARE_SPELLS` | 15 | Low | Self-targeting spells can affect companion |

---

## Subclass: Gloom Stalker

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `DREAD_AMBUSHER` | 3 | High | +WIS to initiative, +10ft speed first turn, extra attack with +2d8 |
| `UMBRAL_SIGHT` | 3 | High | Invisible to creatures relying on darkvision |
| `IRON_MIND` | 7 | Medium | WIS save proficiency |
| `STALKERS_FLURRY` | 11 | Medium | Miss → extra attack |
| `SHADOWY_DODGE` | 15 | Medium | Reaction: Force disadvantage on attack |

---

## Subclass: Hunter

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `COLOSSUS_SLAYER` | 3 | High | +1d8 vs wounded targets (1/turn) |
| `GIANT_KILLER` | 3 | High | Reaction attack vs Large+ creature |
| `HORDE_BREAKER` | 3 | High | Free attack vs adjacent target |
| `ESCAPE_THE_HORDE` | 7 | Medium | Disengage bonus action |
| `MULTIATTACK_DEFENSE` | 7 | Medium | +4 AC after being hit |
| `STEEL_WILL` | 7 | Medium | Advantage vs frightened |
| `VOLLEY` | 11 | Medium | Attack all in 10ft radius |
| `WHIRLWIND_ATTACK` | 11 | Medium | Attack all within reach |
| `EVASION` | 15 | Medium | DEX save: 0 damage on success |
| `STAND_AGAINST_TIDE` | 15 | Low | Redirect missed attacks |
| `UNCANNY_DODGE` | 15 | Low | Halve damage as reaction |

---

## Subclass: Fey Wanderer

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `DREADFUL_STRIKES` | 3 | High | +1d4 psychic per target/turn |
| `OTHERWORLDLY_GLAMOUR` | 7 | Medium | Advantage on CHA checks, +WIS to CHA checks |
| `BEGUILING_TWIST` | 11 | Medium | Reaction: Redirect failed charm/frighten saves |
| `MISTY_WANDERER` | 15 | Medium | Free Misty Step 1/LR, can bring ally |

---

## Files to Create

1. **`src/utils/rangerUtils.js`**
   - `getRangerLevel(character)`
   - `getHuntersMarkUses(level)`
   - `getHuntersMarkDamageDie(level)` → 'd6' or 'd10' at L20
   - `getRangerSaveDC(character)`
   - `getTirelessUses(character)` → WIS mod
   - `getNaturesVeilUses(character)` → WIS mod
   - `getSubclass(character)`

2. **`src/context/GameContext/reducers/combat/specialActions/rangerActionsReducer.js`**
   - All action handlers listed above

3. **`src/components/GauntletHUD/components/RangerResourceDisplay.jsx`**
   - Hunter's Mark status and uses
   - Tireless uses (L10+)
   - Nature's Veil uses (L14+)
   - Beast Companion status (Beast Master)

4. **`src/components/GauntletHUD/components/RangerResourceDisplay.css`**
   - Styling for Ranger HUD component

5. **Update `src/context/GameContext/reducers/combat/specialActions/index.js`**
   - Import and register `rangerActionsReducer`

6. **Update `src/components/GauntletHUD/GauntletPlayerHUD.jsx`**
   - Import and display `RangerResourceDisplay` for Ranger class

---

## Implementation Order (Recommended)

### Phase 1: Core Ranger Features ✅
1. ✅ Create `rangerUtils.js` with helper functions
2. ✅ Create `rangerActionsReducer.js` with basic structure
3. ✅ Implement `CAST_HUNTERS_MARK` (Critical)
4. ✅ Implement `MOVE_HUNTERS_MARK` (Critical)
5. ✅ Implement `RESTORE_RANGER_RESOURCES` (rest recovery)

### Phase 2: Mid-Level Features ✅
1. ✅ Implement `APPLY_ROVING` (L6 speed bonus)
2. ✅ Implement `USE_TIRELESS` (L10 temp HP)
3. ✅ Implement `NATURES_VEIL` (L14 invisibility)
4. ✅ Implement `RELENTLESS_HUNTER` (L13 concentration protection)

### Phase 3: Subclass Essentials ✅
1. ✅ Hunter: `COLOSSUS_SLAYER`, `GIANT_KILLER`, `HORDE_BREAKER`
2. ✅ Gloom Stalker: `DREAD_AMBUSHER`, `UMBRAL_SIGHT`
3. ✅ Fey Wanderer: `DREADFUL_STRIKES`
4. ✅ Beast Master: `SUMMON_BEAST_COMPANION`, `COMMAND_COMPANION`

### Phase 4: Subclass Advanced ✅
1. ✅ Hunter L7-15 features: `ESCAPE_THE_HORDE`, `MULTIATTACK_DEFENSE`, `VOLLEY`, `WHIRLWIND_ATTACK`, `HUNTER_EVASION`, `STAND_AGAINST_TIDE`, `HUNTER_UNCANNY_DODGE`
2. ✅ Gloom Stalker L7-15 features: `IRON_MIND`, `STALKERS_FLURRY`, `SHADOWY_DODGE`
3. ✅ Fey Wanderer L7-15 features: `BEGUILING_TWIST`, `MISTY_WANDERER`
4. ✅ Beast Master L7-15 features: `BESTIAL_FURY`, `SHARE_SPELLS`

### Phase 5: High-Level Features ✅
1. ✅ `PRECISE_HUNTER` (L17) - Passive utility function
2. ✅ `FERAL_SENSES` (L18) - Passive utility function
3. ✅ `FOE_SLAYER` (L20) - Handled via getHuntersMarkDamageDie

### Phase 6: HUD Integration ✅
1. ✅ Create `RangerResourceDisplay.jsx` and `.css`
2. ✅ Register reducer in index.js
3. ✅ Integrate in GauntletPlayerHUD.jsx

---

## Data Structure

```js
// Character state for Ranger
ranger: {
  favoredEnemy: {
    uses: { max: 2, current: 2, reset: 'longRest' } // Unlimited at 13+
  },
  huntersMark: {
    active: false,
    targetId: null,
    damageDie: 'd6' // 'd10' at level 20
  },
  tireless: {
    uses: { max: wisMod, current: wisMod, reset: 'longRest' }
  },
  naturesVeil: {
    uses: { max: wisMod, current: wisMod, reset: 'longRest' }
  },
  // Gloom Stalker
  dreadAmbusher: {
    usedThisCombat: false
  },
  // Beast Master
  companion: {
    id: null,
    summoned: false,
    hp: 0,
    maxHp: 0,
    actedThisTurn: false
  }
}
```

---

## Priority Summary

| Priority | Features |
|----------|----------|
| **Critical** | Hunter's Mark (cast/move), Resource display |
| **High** | Subclass L3 features, Tireless, Nature's Veil |
| **Medium** | L6-15 features, advanced subclass features |
| **Low** | L17-20 features |

---

## Notes

- Hunter's Mark is the defining Ranger feature and must be implemented first
- Beast Master requires integration with the summon system
- Gloom Stalker's Umbral Sight requires vision system integration
- Many subclass features are automatic/passive and apply during attacks
