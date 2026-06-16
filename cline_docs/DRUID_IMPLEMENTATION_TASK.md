# Druid Implementation Task

## Overview
Implement the Druid class for Gauntlet mode VTT, focusing on Wild Shape transformation, Circle subclasses, and spellcasting support.

## Current State Analysis

### Already Implemented ✅
- `shapeshiftReducer.js` - Basic Wild Shape actions:
  - `ENTER_WILD_SHAPE` - Transform into beast form
  - `EXIT_WILD_SHAPE` - Revert to original form
  - `RESTORE_WILD_SHAPE` - Restore uses on rest

### Needs Implementation 🔧

---

## Files to Create (4 files)

### 1. `src/utils/druidUtils.js` - Core Utility Functions

```js
// Functions to implement:

// === Level & Class Detection ===
getDruidLevel(character)           // Get Druid class level
isDruid(character)                 // Check if character is a Druid
getSubclass(character)             // 'land' | 'moon' | 'sea' | 'stars'

// === Wild Shape ===
getWildShapeUses(character)        // 2 uses (profBonus at L20)
getMaxCR(level)                    // CR 1/4→1/2→1 by level
canFly(level)                      // Level 8+
getKnownForms(character)           // 4→6→8 forms based on level
canUseWildShape(character, turnState) // Uses available, not transformed
hasWildShapeActive(character)      // Currently transformed
getWildShapeDuration(level)        // level/2 hours
getWildShapeTempHP(level)          // = Druid level

// === Wild Resurgence (L5+) ===
hasWildResurgence(character)       // Level 5+
canUseWildResurgence(character)    // 0 uses, has spell slot, 1/LR
getWildResurgenceSlotCost(level)   // Any slot level

// === Primal Order (L1 choice) ===
getPrimalOrder(character)          // 'magician' | 'warden'
hasMagicianBonus(character)        // +1 cantrip, WIS to Arcana/Nature
hasWardenProficiency(character)    // Martial weapons, medium armor

// === Elemental Fury (L7 choice) ===
getElementalFury(character)        // 'potent' | 'primal'
getPotentSpellcastingBonus(character)  // +WIS to cantrip damage
getPrimalStrikeDice(level)         // 1d8 (→2d8 at L15)

// === Circle of the Land ===
getLandType(character)             // 'arid' | 'polar' | 'temperate' | 'tropical'
getLandSpells(landType)            // Always-prepared spells by land
canUseNaturalRecovery(character, turnState)  // SR, regain slots
getNaturalRecoverySlots(level)     // slots = level/2
hasNaturesWard(character)          // L6: immune charm/poison
hasNaturesSanctuary(character)     // L10: fey/elementals charmed
canUseUnifiedNature(character)     // L14: 1/LR tree/elemental form

// === Circle of the Moon ===
getMoonMaxCR(level)                // CR 1 (L3) → CR 2 (L6) → CR 3 (L14)
canMoonFly(level)                  // L14+
canHealInWildShape(character)      // Moon L3+
getMoonHealAmount(slotLevel)       // 1d8 × slot level
hasMoonlightStep(character)        // L10: teleport in dim/dark

// === Circle of the Sea ===
hasOceanicGift(character)          // L3: swim speed, water breathing
hasAquaticAffinity(character)      // L6: amphibious forms
hasStormborn(character)            // L10: fly in storm, lightning resist
canUseLeviathanForm(character)     // L14: CR 6 aquatic

// === Circle of the Stars ===
hasStarryForm(character)           // L3+
getActiveStarryForm(character)     // 'archer' | 'chalice' | 'dragon' | null
canActivateStarryForm(character, turnState)  // Uses Wild Shape or slot
getStarryFormEffect(constellation, level)    // Effect details
hasCosmicOmen(character)           // L6: +/-1d6 to d20
hasTwinklingConstellations(character)  // L10: upgraded forms
hasFullOfStars(character)          // L14: Nova ability

// === Resource Management ===
initializeDruidResources(character)
resetDruidResourcesOnShortRest(character)
resetDruidResourcesOnLongRest(character)
```

---

### 2. `src/components/GauntletHUD/components/DruidResourceDisplay.jsx`

**Structure:**
```jsx
// Compact mode (in HUD header):
// [🐺 2] [⭐] [🌙 Heal] [🔄 Resurgence]

// Full mode (expanded):
// - Wild Shape section with uses, known forms dropdown
// - Starry Form section (Stars subclass)
// - Circle-specific abilities
// - Active form status with HP bar

Props:
- character
- compact (true/false)
- isTurn
- turnState
- onWildShape()           // Open beast selection
- onRevertWildShape()     // Exit form
- onStarryForm()          // Stars: activate
- onChangeConstellation() // Stars: switch form
- onMoonHeal()            // Moon: heal in form
- onWildResurgence()      // Spend slot for use
- onNaturalRecovery()     // Land: regain slots
```

**Display States:**
1. **Normal (not transformed)**: Show Wild Shape uses, subclass buttons
2. **Transformed**: Show beast HP, revert button, Moon heal (if Moon)
3. **Starry Form active**: Show constellation effect, switch button

---

### 3. `src/components/GauntletHUD/components/DruidResourceDisplay.css`

**Theme: Nature/Forest colors with subclass variants**
- **Base**: Forest green (#228B22), earth brown (#8B4513)
- **Land**: Earthy browns and greens
- **Moon**: Silver/moonlight (#C0C0C0, #E8E8E8)
- **Sea**: Ocean blues and teals (#006994, #40E0D0)
- **Stars**: Deep purple/cosmic (#483D8B, #9370DB)

**Key Elements:**
- Beast form HP bar with nature styling
- Starry Form constellation indicator
- Transformation animation (pulse effect)
- Subclass-specific button colors

---

### 4. `src/context/GameContext/reducers/combat/specialActions/druidActionsReducer.js`

**Action Handlers (expand shapeshiftReducer or new file):**

```js
// Core Wild Shape (already in shapeshiftReducer)
ENTER_WILD_SHAPE        // Handled ✅
EXIT_WILD_SHAPE         // Handled ✅
RESTORE_WILD_SHAPE      // Handled ✅

// New actions needed:
OPEN_BEAST_SELECTION    // Show beast picker popup
WILD_RESURGENCE         // Spend slot to regain Wild Shape use
MOON_HEAL_IN_FORM       // Spend slot to heal while transformed
ACTIVATE_STARRY_FORM    // Enter Archer/Chalice/Dragon form
CHANGE_CONSTELLATION    // Switch starry form type
END_STARRY_FORM         // Exit starry form
ARCHER_ATTACK           // Starry Archer bonus action attack
COSMIC_OMEN_ROLL        // Apply +/-1d6 modifier
NATURAL_RECOVERY        // Land: regain spell slots
NATURES_SANCTUARY       // Land L10: charm fey/elementals
UNIFIED_WITH_NATURE     // Land L14: tree/elemental form
MOONLIGHT_STEP          // Moon L10: teleport
LEVIATHAN_FORM          // Sea L14: CR6 aquatic
FULL_OF_STARS_NOVA      // Stars L14: blinding nova
```

---

## Key Features by Subclass

### Circle of the Land
| Level | Feature | Implementation |
|-------|---------|----------------|
| 3 | Land's Aid | Always-prepared bonus spells (auto-add) |
| 3 | Natural Recovery | SR: regain slots = level/2 (popup) |
| 6 | Nature's Ward | Passive: immune charm/poison from fey/elementals |
| 10 | Nature's Sanctuary | Action: charm fey/elementals in 60ft |
| 14 | Unified with Nature | 1/LR: become tree or elemental |

### Circle of the Moon
| Level | Feature | Implementation |
|-------|---------|----------------|
| 3 | Combat Wild Shape | Higher CR, heal in form |
| 6 | Improved Forms | CR 2 beasts |
| 10 | Moonlight Step | Bonus action teleport 30ft (dim/dark) |
| 14 | Lunar Form | CR 3 + fly |

### Circle of the Sea
| Level | Feature | Implementation |
|-------|---------|----------------|
| 3 | Oceanic Gift | Swim speed = walk, water breathing |
| 6 | Aquatic Affinity | Amphibious beast forms |
| 10 | Stormborn | Fly in storm, lightning resistance |
| 14 | Leviathan Form | CR 6 aquatic beast |

### Circle of the Stars
| Level | Feature | Implementation |
|-------|---------|----------------|
| 3 | Starry Form | Archer/Chalice/Dragon (Wild Shape use) |
| 6 | Cosmic Omen | +/-1d6 to d20 (reaction) |
| 10 | Twinkling Constellations | Enhanced starry effects |
| 14 | Full of Stars | Nova: CON save or blinded+prone |

---

## Starry Form Details

| Form | Base Effect | L10 Upgrade |
|------|-------------|-------------|
| **Archer** | BA: 60ft attack, 1d8+WIS radiant | +Prof to damage |
| **Chalice** | Heal spell → +1d8+WIS to target | Also heal any spell target |
| **Dragon** | Min 10 on Concentration/INT/WIS checks | Fly 20ft end of turn |

**Activation**: Bonus action, uses Wild Shape OR spell slot
**Duration**: 10 minutes (100 rounds)
**Switch**: Bonus action to change constellation

---

## Wild Shape Beast Forms

### Recommended Forms by Level

**Level 2 (CR 1/4)**:
- Rat (tiny, stealth)
- Wolf (pack tactics, knockdown)
- Spider (climb, web sense)
- Riding Horse (transport)

**Level 4 (CR 1/2)**:
- Black Bear (multiattack)
- Crocodile (grapple)
- Warhorse (charge)
- Giant Wasp (fly - if DM allows)

**Level 8 (CR 1, can fly)**:
- Brown Bear (multiattack)
- Dire Wolf (pack tactics)
- Giant Eagle (fly)
- Giant Octopus (grapple)

### Moon Druid Enhanced CRs
| Level | Max CR | Examples |
|-------|--------|----------|
| 3 | CR 1 | Brown Bear, Dire Wolf |
| 6 | CR 2 | Giant Constrictor, Polar Bear |
| 14 | CR 3 | Giant Scorpion (+ fly) |

---

## Implementation Phases

### Phase 1: Core druidUtils.js
- [ ] Level/class detection
- [ ] Wild Shape calculations (uses, CR, duration)
- [ ] Subclass detection
- [ ] Resource initialization

### Phase 2: Enhance shapeshiftReducer.js
- [ ] Add WILD_RESURGENCE action
- [ ] Add temp HP (= level) on transform
- [ ] Add overflow damage on revert
- [ ] Beast attack integration

### Phase 3: Circle of Stars
- [ ] ACTIVATE_STARRY_FORM action
- [ ] ARCHER_ATTACK action (bonus action attack)
- [ ] Chalice healing bonus integration
- [ ] Dragon minimum roll effect
- [ ] Cosmic Omen reaction

### Phase 4: Circle of the Moon
- [ ] MOON_HEAL_IN_FORM action
- [ ] Enhanced CR limits
- [ ] Moonlight Step teleport

### Phase 5: Circle of the Land
- [ ] NATURAL_RECOVERY action
- [ ] Land type spell lists
- [ ] Nature's Ward passive
- [ ] Nature's Sanctuary action

### Phase 6: Circle of the Sea
- [ ] Oceanic Gift passive (swim/breathe)
- [ ] Aquatic form access
- [ ] Stormborn abilities
- [ ] Leviathan Form

### Phase 7: DruidResourceDisplay
- [ ] Compact mode buttons
- [ ] Full mode with beast selector
- [ ] Transformed state display
- [ ] Starry form indicator
- [ ] CSS styling with subclass colors

### Phase 8: Integration
- [ ] Add druidActionsReducer to index.js
- [ ] Add DruidResourceDisplay to GauntletPlayerHUD
- [ ] Beast selection popup component
- [ ] AI awareness of Wild Shape forms

---

## Data Structures

```js
// Character state for Druid
{
  // Wild Shape
  wildShape: {
    uses: { max: 2, current: 2, reset: 'shortRest' },
    knownForms: ['wolf', 'spider', 'rat', 'riding-horse'],
    currentForm: null
  },
  wildShapeActive: false,
  originalForm: null,  // Stored when transformed
  beastForm: null,     // Current beast name
  
  // Wild Resurgence (L5+)
  wildResurgence: {
    usedThisLongRest: false
  },
  
  // Primal Order (L1 choice)
  primalOrder: 'magician', // or 'warden'
  
  // Elemental Fury (L7 choice)
  elementalFury: 'potent', // or 'primal'
  
  // Circle of the Stars
  starryForm: {
    active: false,
    constellation: null, // 'archer' | 'chalice' | 'dragon'
    startRound: null,
    endRound: null
  },
  
  // Circle of the Moon
  moon: {
    moonlightStep: { used: false, reset: 'shortRest' }
  },
  
  // Circle of the Land
  land: {
    landType: 'temperate',
    naturalRecovery: { used: false, reset: 'shortRest' }
  },
  
  // Circle of the Sea
  sea: {
    swimSpeed: 30,
    canBreatheWater: true
  },
  
  // Stars L6
  cosmicOmen: {
    available: true,
    type: 'weal' // or 'woe'
  }
}
```

---

## Reference Files
- `src/context/GameContext/reducers/combat/specialActions/shapeshiftReducer.js` (existing)
- `src/utils/bardUtils.js` (pattern reference)
- `src/components/GauntletHUD/components/SorcererResourceDisplay.jsx` (UI pattern)
- `cline_docs/XPHB_DRUID_IMPLEMENTATION.md` (source spec)
