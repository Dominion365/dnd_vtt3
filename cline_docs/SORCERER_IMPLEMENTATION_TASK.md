# Sorcerer Class Implementation Task

## Task Overview
Implement Sorcerer class features for Gauntlet Mode following established patterns from Rogue, Barbarian, Cleric, Fighter, Paladin, and Warlock implementations.

## Files to Create

### 1. `src/utils/sorcererUtils.js`
Core utility functions following pattern from `warlockUtils.js`:
- `getSorcererLevel(character)` - Extract level
- `getSorceryPoints(level)` - Returns max SP based on level (2-20)
- `getSpellSlotCost(slotLevel)` - Returns SP cost to create slot (2-7)
- `getSlotToSpCost(slotLevel)` - Returns SP gained from slot (equals level)
- `getMetamagicOptions(character)` - Returns available metamagic choices
- `getMetamagicCost(metamagicType, spellLevel)` - Returns SP cost
- `canApplyMetamagic(character, type, spellLevel)` - Check if valid
- `canTwinSpell(spell)` - Check if spell is valid for Twinned
- `getInnateSorceryBonus(character)` - Returns +1 DC if active
- `getBendLuckUses(character)` - Wild Magic uses (3/LR)
- `getSubclass(character)` - Returns 'aberrant', 'clockwork', 'draconic', 'wildMagic'
- `initializeSorcererResources(character)` - Set up SP, Metamagic, subclass
- `resetSorcererResourcesOnShortRest(character)` - Sorcerous Restoration (L5+)
- `resetSorcererResourcesOnLongRest(character)` - Full restore

### 2. `src/components/GauntletHUD/components/SorcererResourceDisplay.jsx`
HUD component following pattern from `WarlockResourceDisplay.jsx`:
- Compact view showing Sorcery Points (💎)
- Innate Sorcery button with active indicator
- Metamagic quick-select buttons
- Spell slot ↔ SP conversion buttons
- Subclass-specific abilities:
  - **Aberrant**: Psionic Sorcery indicator
  - **Clockwork**: Trance of Order button (L6+)
  - **Draconic**: Elemental Affinity type + Wings button (L14+)
  - **Wild Magic**: Surge indicator, Bend Luck button (L6+)
- Sorcerous Restoration button (L5+)

### 3. `src/components/GauntletHUD/components/SorcererResourceDisplay.css`
Styling with arcane magical theme:
- `.sorcerer-resource-display` container
- `.sorcery-points` pool with gem styling
- `.metamagic-btn` for each option
- `.innate-sorcery-active` glow effect
- `.conversion-panel` for slot ↔ SP
- `.subclass-ability` subclass-specific colors:
  - Aberrant: Deep purple/psychic
  - Clockwork: Bronze/gold/mechanical
  - Draconic: Elemental color based on dragon type
  - Wild Magic: Rainbow/chaos gradient

### 4. `src/context/GameContext/reducers/combat/specialActions/sorcererActionsReducer.js`
Combat action handlers:
- `INNATE_SORCERY` - Activate +1 DC, advantage on spell attacks
- `CONVERT_SLOT_TO_SP` - Trade spell slot for Sorcery Points
- `CREATE_SLOT_FROM_SP` - Spend SP to create spell slot
- `APPLY_METAMAGIC` - Apply metamagic to spell cast
- `CAREFUL_SPELL` - Protect allies from spell save
- `DISTANT_SPELL` - Double range
- `EMPOWERED_SPELL` - Reroll damage dice
- `EXTENDED_SPELL` - Double duration
- `HEIGHTENED_SPELL` - Disadvantage on save
- `QUICKENED_SPELL` - Cast as bonus action
- `SEEKING_SPELL` - Reroll spell attack
- `SUBTLE_SPELL` - No V/S components
- `TRANSMUTED_SPELL` - Change damage type
- `TWINNED_SPELL` - Target second creature
- `WILD_MAGIC_SURGE` - Roll d100, apply effect
- `BEND_LUCK` - Reaction ±1d4 to any roll
- `SORCEROUS_RESTORATION` - Regain half level SP (1/LR)
- `RESTORE_SORCERER_RESOURCES` - Rest restoration

## Files to Update

### 5. `src/context/GameContext/reducers/combat/specialActions/index.js`
Add import and registration:
```js
import { sorcererActionsReducer } from './sorcererActionsReducer';
// Add to combinedReducer and SPECIAL_ACTION_TYPES
```

### 6. `src/components/GauntletHUD/GauntletPlayerHUD.jsx`
Add Sorcerer display:
```jsx
import SorcererResourceDisplay from './components/SorcererResourceDisplay';
// Add condition: character.class === 'sorcerer' || character.class === 'Sorcerer'
```

## Data Structures

### Sorcery Points
```js
sorceryPoints: { 
  max: level,      // 2 at L2, up to 20 at L20
  current: max,
  reset: 'longRest'
}
```

### Innate Sorcery
```js
innateSorcery: {
  uses: { max: 2, current: 2, reset: 'longRest' },
  active: false,
  endRound: null    // When effect expires
}
```

### Metamagic Options
```js
metamagic: ['quickened', 'twinned']  // Chosen options (2 base, +2 at 10/17)
metamagicUsedThisTurn: []            // Track for level 7+ (2 per turn max)
```

### Sorcerous Restoration (Level 5+)
```js
sorcerousRestoration: {
  used: false,
  reset: 'longRest'
}
```

### Wild Magic Subclass
```js
wildMagic: {
  surgeActive: false,
  lastSurgeRoll: null,
  surgeTable: [] // Stored effects
},
bendLuck: {
  uses: { max: 3, current: 3, reset: 'longRest' }
}
```

### Draconic Subclass
```js
draconic: {
  ancestorType: 'red',     // Dragon type
  elementType: 'fire',     // Associated element
  wingsActive: false       // Level 14+
}
```

### Clockwork Subclass
```js
clockwork: {
  tranceOfOrder: { used: false, reset: 'shortRest' },  // Level 6+
  perfectOrder: { used: false, reset: 'longRest' }     // Level 18+
}
```

### Aberrant Subclass
```js
aberrant: {
  psionicSorceryUsed: false,  // Free metamagic 1/turn
  warpingImplosion: { used: false, reset: 'longRest' }  // Level 14+
}
```

## Key Implementation Notes

### Sorcery Points by Level
| Level | SP | Notes |
|-------|-----|-------|
| 2 | 2 | Font of Magic unlocked |
| 3-4 | 3 | Subclass unlocked |
| 5-6 | 5 | Sorcerous Restoration |
| 7-8 | 6 | 2 Metamagic/turn |
| 9-10 | 7 | +2 Metamagic options |
| 11+ | level | Full scaling |

### Spell Slot Creation Cost (SP)
| Slot Level | SP Cost |
|------------|---------|
| 1st | 2 SP |
| 2nd | 3 SP |
| 3rd | 5 SP |
| 4th | 6 SP |
| 5th | 7 SP |

### Metamagic Costs
| Metamagic | SP Cost | Notes |
|-----------|---------|-------|
| Careful | 1 | CHA mod creatures auto-succeed |
| Distant | 1 | Double range |
| Empowered | 1 | Reroll CHA mod damage dice |
| Extended | 1 | Double duration, Adv concentration |
| Heightened | 2 | One target has Disadv save |
| Quickened | 2 | Bonus Action cast |
| Seeking | 1 | Reroll missed attack |
| Subtle | 1 | No V/S/M (except consumed) |
| Transmuted | 1 | Change damage type |
| Twinned | 1+level | Target second creature |

### Twinned Spell Validation
Valid for Twinned:
- Single target spells only
- Not self-range spells
- Cannot have multiple attack rolls

### Quickened Spell Restriction
- Casting a Quickened spell means NO other L1+ spells this turn
- Can still cast cantrips with Action

### Wild Magic Surge Table (d100)
Key effects to implement:
| Roll | Effect |
|------|--------|
| 01-02 | Roll every turn for 1 minute |
| 07-08 | Cast Fireball on self |
| 21-22 | All in 30ft invisible 1 min |
| 33-34 | Maximize next spell damage |
| 99-00 | Regain all spell slots |

## Implementation Phases

### Phase 1: Core Infrastructure
- [ ] Create sorcererUtils.js with SP calculations
- [ ] Create SorcererResourceDisplay.jsx basic structure
- [ ] Create SorcererResourceDisplay.css styling
- [ ] Create sorcererActionsReducer.js with basic actions

### Phase 2: Integration
- [ ] Register reducer in index.js
- [ ] Add to GauntletPlayerHUD.jsx
- [ ] Test SP display

### Phase 3: Metamagic System
- [ ] Implement all 10 Metamagic options
- [ ] Add Metamagic popup during spell cast
- [ ] Add Twinned Spell validation
- [ ] Add Quickened Spell restrictions

### Phase 4: Font of Magic
- [ ] Implement slot → SP conversion
- [ ] Implement SP → slot creation
- [ ] Add conversion UI buttons
- [ ] Implement Innate Sorcery

### Phase 5: Subclass Abilities
- [ ] Wild Magic Surge (d100 table)
- [ ] Bend Luck reaction
- [ ] Draconic Elemental Affinity
- [ ] Clockwork Trance of Order
- [ ] Aberrant Psionic Sorcery

### Phase 6: Advanced Features
- [ ] Sorcerous Restoration (L5+)
- [ ] 2 Metamagic per turn (L7+)
- [ ] Dragon Wings (Draconic L14+)
- [ ] Arcane Apotheosis (L20)

## Reference Files
- Pattern: `src/utils/warlockUtils.js`
- Pattern: `src/components/GauntletHUD/components/WarlockResourceDisplay.jsx`
- Pattern: `src/context/GameContext/reducers/combat/specialActions/warlockActionsReducer.js`
- Spec: `cline_docs/XPHB_SORCERER_IMPLEMENTATION.md`

## Testing Checklist
- [ ] Sorcery Points display correctly
- [ ] SP math: slot conversion works both ways
- [ ] Metamagic costs deduct properly
- [ ] Twinned validates single-target only
- [ ] Quickened restricts other L1+ spells
- [ ] Wild Magic Surge rolls d100 and applies effect
- [ ] Bend Luck modifies rolls ±1d4
- [ ] Innate Sorcery gives +1 DC and advantage
- [ ] Resources restore on appropriate rests
