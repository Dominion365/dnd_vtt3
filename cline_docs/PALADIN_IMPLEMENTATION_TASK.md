# Paladin Class Implementation Task

## Task Overview
Implement full functionality for Paladin class abilities in the GauntletHUD. Currently, pressing class ability buttons only shows a popup with the ability name - actual gameplay mechanics need to be implemented.

## Reference Document
See `cline_docs/XPHB_PALADIN_IMPLEMENTATION.md` for the complete specification.

---

## Files to Modify/Create

### 1. Create Utility File
**File**: `src/utils/paladinUtils.js`
- `getLayOnHandsPool(level)` - Returns max pool (5 × level)
- `calculateSmiteDamage(slotLevel, isUndeadOrFiend)` - Returns dice string
- `getAuraRange(level)` - Returns 10 or 30 based on level
- `getPaladinSpellDC(character)` - Returns 8 + prof + CHA mod
- `getChannelDivinityUses(level)` - Returns 2 (1/SR at 11+)

### 2. Create HUD Component
**File**: `src/components/GauntletHUD/components/PaladinResourceDisplay.jsx`
**CSS**: `src/components/GauntletHUD/components/PaladinResourceDisplay.css`

Display:
- Lay on Hands pool (current/max)
- Channel Divinity uses (current/max)
- Active aura indicator
- Subclass-specific buttons (Sacred Weapon, Vow of Enmity, etc.)

### 3. Update Special Actions Reducer
**File**: `src/context/GameContext/reducers/combat/specialActionsReducer.js`

Add action types:
```js
LAY_ON_HANDS: { /* heal target, decrement pool */ }
DIVINE_SMITE: { /* on hit, expend slot, deal radiant damage */ }
CHANNEL_DIVINE_SENSE: { /* mark enemy types visible */ }
CHANNEL_ABJURE_FOES: { /* frighten multiple targets */ }
SACRED_WEAPON: { /* add CHA to attacks */ }
VOW_OF_ENMITY: { /* mark target for advantage */ }
```

### 4. Update AI Controller
**File**: `src/systems/ai/NewAIController.js`

Add Paladin-related logic:
- Aura of Protection save bonus for allies
- Frightened condition handling (speed 0, disadvantage)
- Vow of Enmity advantage tracking
- Target prioritization when Paladin has high Lay on Hands pool

### 5. Update GauntletPlayerHUD
**File**: `src/components/GauntletHUD/GauntletPlayerHUD.jsx`

Add `PaladinResourceDisplay` component rendering for Paladin characters.

### 6. Update Player Character Reducer
**File**: `src/context/GameContext/reducers/playerCharacterReducer.js`

Add Paladin state initialization and updates.

---

## Implementation Priority Order

### Phase 1: Core Resources (Start Here)
1. Create `paladinUtils.js` with helper functions
2. Create `PaladinResourceDisplay.jsx` with basic display
3. Add Paladin state to character initialization

### Phase 2: Lay on Hands
1. Add `LAY_ON_HANDS` action type
2. Create healing popup with target selection
3. Add condition removal at level 14

### Phase 3: Divine Smite
1. Add `DIVINE_SMITE` action type
2. Trigger popup on melee weapon hit
3. Calculate and apply radiant damage

### Phase 4: Channel Divinity
1. Add `CHANNEL_DIVINE_SENSE` action
2. Add `CHANNEL_ABJURE_FOES` action (level 9+)
3. Add subclass-specific channels

### Phase 5: Auras & Passives
1. Implement Aura of Protection (level 6+)
2. Implement Aura of Courage (level 10+)
3. Implement Radiant Strikes (level 11+)

### Phase 6: Subclass Features
1. Oath of Devotion: Sacred Weapon, Turn the Unholy
2. Oath of Vengeance: Vow of Enmity, Abjure Enemy
3. Oath of the Ancients: Nature's Wrath, Turn the Faithless
4. Oath of Glory: Channel abilities

---

## Key Data Structures

### Character State
```js
paladinState: {
  layOnHands: {
    pool: 5 * level,
    current: 5 * level,
    reset: 'longRest'
  },
  channelDivinity: {
    uses: { max: 2, current: 2, reset: 'shortRest' }
  },
  auras: {
    protection: { range: 10, bonus: chaMod, active: true },
    courage: { range: 10, active: level >= 10 }
  },
  // Subclass-specific
  vowTarget: null,           // Vengeance
  sacredWeapon: {            // Devotion
    active: false,
    weaponId: null,
    endRound: null
  }
}
```

### Action Payloads
```js
// Lay on Hands
{ type: 'LAY_ON_HANDS', targetId, healAmount, removeCondition }

// Divine Smite
{ type: 'DIVINE_SMITE', targetId, slotLevel, attackId }

// Abjure Foes
{ type: 'CHANNEL_ABJURE_FOES', targetIds: [], dc }

// Vow of Enmity
{ type: 'VOW_OF_ENMITY', targetId }
```

---

## Existing Patterns to Follow

### Look at these files for reference:
- `src/utils/barbarianUtils.js` - Utility function patterns
- `src/utils/clericUtils.js` - Spell DC and Channel Divinity patterns
- `src/components/GauntletHUD/components/BarbarianResourceDisplay.jsx` - HUD component patterns
- `src/components/GauntletHUD/components/ClericResourceDisplay.jsx` - Channel Divinity display
- `src/context/GameContext/reducers/combat/specialActionsReducer.js` - Action handling

---

## Testing Checklist

- [ ] Lay on Hands heals target correctly
- [ ] Lay on Hands pool decrements properly
- [ ] Divine Smite popup appears on melee hit
- [ ] Divine Smite damage calculated correctly (+1d8 vs undead/fiend)
- [ ] Divine Smite expends spell slot
- [ ] Channel Divinity uses track correctly
- [ ] Divine Sense highlights enemy types
- [ ] Abjure Foes applies frightened condition
- [ ] Aura of Protection adds CHA to ally saves
- [ ] Aura range increases at level 18
- [ ] Subclass features work per oath

---

## Start Command

Begin implementation with:
```
Implement Paladin class features from cline_docs/XPHB_PALADIN_IMPLEMENTATION.md. 
Start with Phase 1: Create paladinUtils.js and PaladinResourceDisplay.jsx.
Follow patterns from existing class implementations (barbarianUtils.js, ClericResourceDisplay.jsx).
