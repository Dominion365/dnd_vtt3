# Bard Class Implementation Task

## Task Overview
Implement Bard class features for Gauntlet Mode following established patterns from Rogue, Barbarian, Cleric, Fighter, Paladin, Warlock, and Sorcerer implementations.

## Files to Create

### 1. `src/utils/bardUtils.js`
Core utility functions following pattern from `sorcererUtils.js`:
- `getBardLevel(character)` - Extract level
- `getBardicInspirationDie(level)` - Returns d6/d8/d10/d12 based on level
- `getBardicInspirationUses(character)` - Returns CHA mod (min 1)
- `hasBardicInspiration(character)` - Check if uses available
- `getExpertiseSkills(character)` - Returns expertise skill list
- `getJackOfAllTradesBonus(character)` - Returns half proficiency for non-prof skills
- `getSubclass(character)` - Returns 'dance', 'glamour', 'lore', 'valor'
- `hasFontOfInspiration(character)` - Level 5+ check
- `hasCountercharm(character)` - Level 7+ check
- `hasMagicalSecrets(character)` - Level 10+ check
- `initializeBardResources(character)` - Set up Inspiration, Expertise, subclass
- `resetBardResourcesOnShortRest(character)` - Font of Inspiration (L5+)
- `resetBardResourcesOnLongRest(character)` - Full restore
- `getInspiredAllies(character)` - Get list of allies with inspiration
- `canUseCuttingWords(character)` - Lore subclass check
- `canUseMantleOfInspiration(character)` - Glamour subclass check
- `canUseDancingSteps(character)` - Dance subclass check
- `hasExtraAttack(character)` - Valor L6+ check

### 2. `src/components/GauntletHUD/components/BardResourceDisplay.jsx`
HUD component following pattern from `SorcererResourceDisplay.jsx`:
- Compact view showing Bardic Inspiration dice pool (🎵)
- Inspiration die size indicator (d6/d8/d10/d12)
- Uses counter (current/max)
- Give Inspiration button (target ally popup)
- Font of Inspiration button (L5+)
- Countercharm reaction indicator (L7+)
- Subclass-specific abilities:
  - **Dance**: Dancing Steps button
  - **Glamour**: Mantle of Inspiration button, Mantle of Majesty (L6+)
  - **Lore**: Cutting Words reaction button, Peerless Skill (L14+)
  - **Valor**: Extra Attack indicator (L6+), Battle Magic (L14+)
- Inspired Allies tracker (shows who has inspiration dice)

### 3. `src/components/GauntletHUD/components/BardResourceDisplay.css`
Styling with musical/performance theme:
- `.bard-resource-display` container
- `.bardic-inspiration` dice pool with musical note styling
- `.inspiration-die` die size indicator
- `.inspiration-uses` counter
- `.give-inspiration-btn` button styling
- `.inspired-ally` ally indicator
- `.subclass-ability` subclass-specific colors:
  - Dance: Purple/graceful gradient
  - Glamour: Gold/pink/glamorous
  - Lore: Blue/scholarly
  - Valor: Red/bronze/martial

### 4. `src/context/GameContext/reducers/combat/specialActions/bardActionsReducer.js`
Combat action handlers:
- `BARDIC_INSPIRATION` - Give inspiration die to ally
- `USE_BARDIC_INSPIRATION` - Ally uses their inspiration die
- `FONT_OF_INSPIRATION` - Convert spell slot to regain 1 use
- `CUTTING_WORDS` - Reaction: subtract from enemy roll (Lore)
- `MANTLE_OF_INSPIRATION` - Grant temp HP + movement (Glamour)
- `MANTLE_OF_MAJESTY` - Cast Command as bonus (Glamour L6+)
- `DANCING_STEPS` - Ally moves half speed no OA (Dance)
- `LEADING_EVASION` - Dodge + ally disengage (Dance L6+)
- `COUNTERCHARM` - Reaction: reroll charm/fright with advantage
- `PEERLESS_SKILL` - Add inspiration to own check (Lore L14+)
- `BATTLE_MAGIC` - Bonus attack after cantrip (Valor L14+)
- `UNBREAKABLE_MAJESTY` - Charm immunity (Glamour L14+)
- `RESTORE_BARD_RESOURCES` - Rest restoration
- `EXPIRE_BARDIC_INSPIRATION` - Remove expired dice (1 hour timeout)

## Files to Update

### 5. `src/context/GameContext/reducers/combat/specialActions/index.js`
Add import and registration:
```js
import { bardActionsReducer } from './bardActionsReducer';
// Add to combinedReducer and SPECIAL_ACTION_TYPES
```

### 6. `src/components/GauntletHUD/GauntletPlayerHUD.jsx`
Add Bard display:
```jsx
import BardResourceDisplay from './components/BardResourceDisplay';
// Add condition: character.class === 'bard' || character.class === 'Bard'
```

## Data Structures

### Bardic Inspiration
```js
bardicInspiration: { 
  die: 'd6',        // 'd6', 'd8', 'd10', 'd12' by level
  uses: { 
    max: chaMod,    // CHA modifier (min 1)
    current: chaMod,
    reset: 'longRest'  // Changes to 'shortRest' at L5+
  }
}
```

### Inspired Allies Tracking
```js
inspiredAllies: {
  [allyId]: {
    die: 'd8',                    // Die size when given
    grantedBy: characterId,        // Bard who gave it
    expiresAt: timestamp + 3600000 // 1 hour expiration
  }
}
```

### Font of Inspiration (Level 5+)
```js
fontOfInspiration: {
  shortRestRegain: true,
  slotToUse: true   // Can spend slot to regain 1 use
}
```

### Expertise
```js
expertise: ['persuasion', 'performance']  // 2 at L2, +2 at L9
```

### Jack of All Trades
```js
jackOfAllTrades: true  // Half prof to non-proficient checks
```

### Dance Subclass
```js
dance: {
  dancingStepsUsed: false,  // Reset each turn
  leadingEvasion: { used: false, reset: 'shortRest' }  // L6+
}
```

### Glamour Subclass
```js
glamour: {
  mantleOfInspiration: true,       // L3+
  mantleOfMajesty: { 
    used: false, 
    active: false,
    reset: 'longRest' 
  },  // L6+
  unbreakableMajesty: { used: false, reset: 'shortRest' }  // L14+
}
```

### Lore Subclass
```js
lore: {
  cuttingWords: true,              // L3+, uses Bardic Inspiration
  additionalMagicalSecrets: true,  // L6+ (2 extra spells any class)
  peerlessSkill: true              // L14+ (add inspiration to own check)
}
```

### Valor Subclass
```js
valor: {
  bonusProficiencies: true,  // Medium armor, martial weapons, shields
  extraAttack: true,         // L6+
  battleMagic: true          // L14+ (bonus attack after cantrip)
}
```

## Key Implementation Notes

### Bardic Inspiration Die by Level
| Level | Die |
|-------|-----|
| 1-4 | d6 |
| 5-9 | d8 |
| 10-14 | d10 |
| 15+ | d12 |

### Bardic Inspiration Usage Flow
1. **Bard grants**: Bonus Action, select ally within 60ft
2. **Ally stores**: Inspiration die added to ally's state
3. **Ally uses**: On d20 failure, popup offers to add die
4. **Die consumed**: Removed from ally's state

### Cutting Words (Lore) - Key Points
- **Reaction** to enemy roll within 60ft
- Subtracts Bardic Inspiration die from attack/ability/damage
- Uses Bardic Inspiration resource
- Can turn hits into misses, successes into failures

### Mantle of Inspiration (Glamour) - Key Points
- **Bonus Action**, uses Bardic Inspiration
- Up to CHA mod creatures within 60ft
- Each gains 2 × Bard level temp HP
- Each can move half speed without opportunity attacks

### Countercharm (Level 7+) - Key Points
- **Reaction** when ally within 30ft fails charm/frighten save
- Ally rerolls with **Advantage**
- No resource cost

### Font of Inspiration (Level 5+)
- Bardic Inspiration regains on **Short Rest** (not just Long Rest)
- Can also spend spell slot to regain 1 use anytime

### Superior Inspiration (Level 18+)
- If 0 uses at initiative roll, regain 2 uses

## Implementation Phases

### Phase 1: Core Infrastructure
- [ ] Create bardUtils.js with inspiration calculations
- [ ] Create BardResourceDisplay.jsx basic structure
- [ ] Create BardResourceDisplay.css styling
- [ ] Create bardActionsReducer.js with basic actions

### Phase 2: Integration
- [ ] Register reducer in index.js
- [ ] Add to GauntletPlayerHUD.jsx
- [ ] Test inspiration display and give button

### Phase 3: Inspiration System
- [ ] Implement give inspiration targeting
- [ ] Implement ally inspiration storage
- [ ] Add ally-side "Use Inspiration?" popup on d20 failure
- [ ] Implement inspiration expiration (1 hour)
- [ ] Track inspired allies in HUD

### Phase 4: Font & Countercharm
- [ ] Implement Font of Inspiration (L5+)
- [ ] Add spell slot to inspiration conversion
- [ ] Implement Countercharm reaction (L7+)
- [ ] Add Superior Inspiration (L18+)

### Phase 5: Subclass Abilities
- [ ] **Dance**: Dancing Steps, Leading Evasion
- [ ] **Glamour**: Mantle of Inspiration, Mantle of Majesty, Unbreakable Majesty
- [ ] **Lore**: Cutting Words, Peerless Skill
- [ ] **Valor**: Extra Attack indicator, Battle Magic

### Phase 6: Advanced Features
- [ ] Expertise and Jack of All Trades integration
- [ ] Magical Secrets spell list expansion (L10+)
- [ ] Words of Creation (L20)

## Reference Files
- Pattern: `src/utils/sorcererUtils.js`
- Pattern: `src/components/GauntletHUD/components/SorcererResourceDisplay.jsx`
- Pattern: `src/context/GameContext/reducers/combat/specialActions/sorcererActionsReducer.js`
- Spec: `cline_docs/XPHB_BARD_IMPLEMENTATION.md`

## Testing Checklist
- [ ] Bardic Inspiration die size scales with level
- [ ] Uses = CHA modifier (min 1)
- [ ] Give Inspiration targets ally within 60ft
- [ ] Inspired ally can use die on failed d20 test
- [ ] Inspiration expires after 1 hour
- [ ] Font of Inspiration works on short rest (L5+)
- [ ] Slot → Inspiration conversion works
- [ ] Cutting Words subtracts from enemy roll (Lore)
- [ ] Mantle of Inspiration grants temp HP + movement (Glamour)
- [ ] Countercharm allows reroll with advantage (L7+)
- [ ] Resources restore on appropriate rests
