# Warlock Class Implementation Task

## Task Overview
Implement Warlock class features for Gauntlet Mode following established patterns from Rogue, Barbarian, Cleric, Fighter, and Paladin implementations.

## Files to Create

### 1. `src/utils/warlockUtils.js`
Core utility functions following pattern from `rogueUtils.js`:
- `getWarlockLevel(character)` - Extract level
- `getPactSlotLevel(level)` - Returns slot level (1-5th based on level)
- `getPactSlotCount(level)` - Returns number of slots (1-4)
- `getEldritchBlastBeams(level)` - Returns beam count (1-4)
- `calculateEldritchBlastDamage(character, beamHits, invocations)` - With Agonizing Blast
- `getMysticArcanumSlots(level)` - Returns available arcanum levels (6-9)
- `getHealingLightPool(level)` - Celestial patron d6 pool
- `calculateDarkOnesBlessing(character)` - CHA mod + level temp HP
- `initializeWarlockResources(character)` - Set up pact slots, invocations, patron
- `resetWarlockResourcesOnShortRest(character)` - Restore pact slots
- `resetWarlockResourcesOnLongRest(character)` - Full restore + Mystic Arcanum

### 2. `src/components/GauntletHUD/components/WarlockResourceDisplay.jsx`
HUD component following pattern from `RogueResourceDisplay.jsx`:
- Compact view showing Pact Magic slots
- Eldritch Blast quick-cast button
- Hex indicator (when active)
- Invocations list (collapsed)
- Patron-specific abilities:
  - **Archfey**: Fey Presence button
  - **Celestial**: Healing Light pool + button
  - **Fiend**: Dark One's Blessing indicator
  - **Great Old One**: Entropic Ward button
- Mystic Arcanum section (Level 11+)
- Magical Cunning button

### 3. `src/components/GauntletHUD/components/WarlockResourceDisplay.css`
Styling with dark eldritch purple/green theme:
- `.warlock-resource-display` container
- `.pact-slot` styling (different from regular spell slots)
- `.eldritch-blast-btn` with beam indicator
- `.hex-active` glow effect
- `.invocation-list` collapsible
- `.patron-ability` patron-specific colors:
  - Archfey: Fey green/silver
  - Celestial: Golden/white
  - Fiend: Fiery red/orange
  - GOO: Purple/void

### 4. `src/context/GameContext/reducers/combat/specialActions/warlockActionsReducer.js`
Combat action handlers:
- `CAST_ELDRITCH_BLAST` - Multi-beam attack with invocation effects
- `CAST_HEX` - Apply Hex curse to target
- `MOVE_HEX` - Transfer Hex to new target
- `MAGICAL_CUNNING` - Restore half pact slots
- `USE_MYSTIC_ARCANUM` - Cast 6-9th level spell
- `FEY_PRESENCE` - Archfey AoE charm/frighten
- `HEALING_LIGHT` - Celestial bonus action heal
- `DARK_ONES_BLESSING` - Auto temp HP on kill
- `ENTROPIC_WARD` - GOO reaction disadvantage
- `USE_PACT_SLOT` - Consume pact magic slot
- `RESTORE_PACT_SLOTS` - Short rest restoration

## Files to Update

### 5. `src/context/GameContext/reducers/combat/specialActions/index.js`
Add import and registration:
```js
import { warlockActionsReducer } from './warlockActionsReducer';
// Add to combinedReducer
```

### 6. `src/components/GauntletHUD/GauntletPlayerHUD.jsx`
Add Warlock display:
```jsx
import WarlockResourceDisplay from './components/WarlockResourceDisplay';
// Add condition: character.class === 'warlock' || character.class === 'Warlock'
```

### 7. `src/systems/ai/NewAIController.js` (Optional)
Add Warlock-specific AI handling:
- Charmed condition (from Fey Presence)
- Frightened condition handling
- Hex target tracking
- Eldritch Blast beam optimization

## Data Structures

### Pact Magic Slots
```js
pactMagicSlots: { 
  level: 5,      // All slots are this level
  max: 2,
  current: 2,
  reset: 'shortRest'
}
```

### Invocations
```js
invocations: ['agonizing-blast', 'repelling-blast', 'devils-sight']
```

### Mystic Arcanum (Level 11+)
```js
mysticArcanum: {
  6: { spell: 'circle-of-death', used: false },
  7: { spell: 'finger-of-death', used: false },
  8: { spell: null, used: false },  // Unlocked at 15
  9: { spell: null, used: false }   // Unlocked at 17
}
```

### Patron-Specific Resources
```js
// Celestial
healingLight: { pool: { max: 1 + level, current: max } }

// Fiend
darkOnesBlessing: { passive: true }

// Archfey
feyPresence: { used: false, reset: 'shortRest' }

// Great Old One
entropicWard: { used: false, reset: 'shortRest', hasAdvantage: false }
```

### Hex Tracking
```js
hexTarget: null,          // Entity ID
hexAbility: null,         // 'str', 'dex', etc.
hexConcentration: true
```

## Key Implementation Notes

### Pact Magic vs Regular Spellcasting
- Pact slots are ALL the same level (unlike other casters)
- Slots recover on SHORT REST (major difference)
- Limited number of slots (2-4) but higher level

### Eldritch Blast Scaling
| Level | Beams | With Agonizing Blast |
|-------|-------|---------------------|
| 1-4   | 1     | 1d10 + CHA         |
| 5-10  | 2     | 2d10 + 2×CHA       |
| 11-16 | 3     | 3d10 + 3×CHA       |
| 17+   | 4     | 4d10 + 4×CHA       |

### Invocation Modifiers for Eldritch Blast
- **Agonizing Blast**: +CHA mod damage per beam
- **Repelling Blast**: Push 10ft per hit
- **Eldritch Spear**: Range 300ft (default 120)
- **Grasp of Hadar**: Pull 10ft (1/turn)
- **Lance of Lethargy**: -10ft speed (1/turn)

### Patron Subclass Features (Level 3)
| Patron | Level 3 Feature | Combat Use |
|--------|-----------------|------------|
| Archfey | Fey Presence | AoE charm/frighten |
| Celestial | Healing Light | Bonus action heal pool |
| Fiend | Dark One's Blessing | Auto temp HP on kill |
| Great Old One | Awakened Mind | 30ft telepathy |

## Implementation Phases

### Phase 1: Core Infrastructure
- [ ] Create warlockUtils.js with slot/beam calculations
- [ ] Create WarlockResourceDisplay.jsx basic structure
- [ ] Create WarlockResourceDisplay.css styling
- [ ] Create warlockActionsReducer.js with basic actions

### Phase 2: Integration
- [ ] Register reducer in index.js
- [ ] Add to GauntletPlayerHUD.jsx
- [ ] Test Pact slot display

### Phase 3: Eldritch Blast
- [ ] Implement multi-beam attack logic
- [ ] Add Agonizing Blast damage bonus
- [ ] Add Repelling Blast push effect

### Phase 4: Patron Abilities
- [ ] Implement Healing Light (Celestial)
- [ ] Implement Fey Presence (Archfey)
- [ ] Implement Dark One's Blessing (Fiend)
- [ ] Implement Entropic Ward (GOO)

### Phase 5: Advanced Features
- [ ] Hex spell tracking and damage
- [ ] Mystic Arcanum (Level 11+)
- [ ] Magical Cunning restoration

## Reference Files
- Pattern: `src/utils/rogueUtils.js`
- Pattern: `src/components/GauntletHUD/components/RogueResourceDisplay.jsx`
- Pattern: `src/context/GameContext/reducers/combat/specialActions/rogueActionsReducer.js`
- Spec: `cline_docs/XPHB_WARLOCK_IMPLEMENTATION.md`

## Testing Checklist
- [ ] Pact slots display correctly
- [ ] Pact slots recover on short rest
- [ ] Eldritch Blast fires correct number of beams
- [ ] Agonizing Blast adds CHA to each beam
- [ ] Hex adds 1d6 necrotic per hit
- [ ] Patron abilities function correctly
- [ ] Mystic Arcanum casts without slots (Level 11+)
