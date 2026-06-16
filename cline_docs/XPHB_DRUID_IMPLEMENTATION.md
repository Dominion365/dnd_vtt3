# XPHB Druid Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Full Wild Shape with beast selection popup using **recommended XPHB forms**.

## Base Class Features (All Levels)

### Level 1: Druidic
Speak Druidic, always prepared **Speak with Animals**. Leave/read hidden messages (DC15 Investigation).

### Level 1: Primal Order (Player Choice Popup)
- **Magician**: +1 cantrip, WIS to Arcana/Nature (min +1)
- **Warden**: Martial weapons, Medium armor prof

### Level 1: Spellcasting
- **Cantrips**: 2 (WIS), +1 at 4/10
- **Prepared Spells**: WIS mod + level
- Change LR
- Druidic Focus
- Recommended: Druidcraft, Produce Flame, Animal Friendship, Cure Wounds, Faerie Fire, Thunderwave

### Level 2: Wild Companion
Magic action: Find Familiar (Fey, LR) w/ spell slot or Wild Shape use.

### Level 2: Wild Shape (Bonus Action, 2 uses, 1/SR all/LR)
**Known Forms** (choose LR):
| Level | Known | Max CR | Fly |
|-------|-------|--------|-----|
| 2     | 4     | 1/4    | No  |
| 4     | 6     | 1/2    | No  |
| 8     | 8     | 1      | Yes |

**Recommended Level 2 forms**: Rat, Riding Horse, Spider, Wolf

**Rules**:
- Duration: Level/2 hours or end Bonus
- Temp HP = Druid level
- Retain: Personality, mental stats, class features, proficiencies (use higher)
- No spells, equipment merges/falls/worn (DM discretion)

**Level 5 Wild Resurgence**: No uses → spend slot for 1. 1/LR slot from use.

**Level 18 Beast Spells**: Cast spells in form (no costly Mat).

**Level 20 Archdruid**:
- Initiative no uses → regain 1
- Convert uses to slots (2 lvl/use, 1/LR)

## Spell Slots Table
Standard progression.

### Level 3: Druid Subclass (Popup: 4 options)

### Level 4/8/12/16: ASI/Feat

### Level 7: Elemental Fury (Player Choice)
- **Potent Spellcasting**: WIS cantrip damage → range +300ft (10ft+) at 15
- **Primal Strike**: 1d8 elemental on weapon/Beast hit → 2d8 (15)

## Subclasses (Level 3 Popup)

### Circle of the Land
Land choice (Arid/Polar/Temperate/Tropical) → always prepared spells.
- **3**: Natural Recovery (SR: regain slots = level/2)
- **6**: Nature's Ward (immune charm/poison from elementals/feys)
- **10**: Nature's Sanctuary (fey/elementals charmed)
- **14**: Unified with Nature (1/LR tree/elemental form)

### Circle of the Moon
- **3**: Combat Wild Shape (Bonus action, heal self 1 action)
- **6**: Improved Forms (CR1, no fly → CR2)
- **10**: Moonlight Step (teleport dim/dark)
- **14**: Lunar Form (CR3 fly)

### Circle of the Sea
- **3**: Oceanic Gift (swim speed, water breathing)
- **6**: Aquatic Affinity (amphibious forms)
- **10**: Stormborn (fly speed in storm, lightning resist)
- **14**: Leviathan Form (CR6 aquatic)

### Circle of the Stars
- **3**: Starry Form (Archer/Chalice/Dragon, Bonus change)
- **6**: Cosmic Omen (+/-1d6 to d20 tests)
- **10**: Twinkling Constellations (upgraded forms)
- **14**: Full of Stars ( Nova: CON save or blinded/prone )

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Wild Shape | Bonus | Uses available |

## Player Input Popups
1. **Level 1**: Primal Order choice
2. **Level 2+**: Wild Shape beast selection (recommended list)
3. **Level 3**: Subclass choice
4. **Level 7**: Elemental Fury choice
5. **Land**: Land type choice

**Popup Specs**: Moveable, resizable, top HUD 180° rotate. Beast list searchable.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Wild Shape Button 🐺

**Location**: DruidResourceDisplay compact view  
**Action**: `OPEN_SHAPESHIFT_UI` dispatch → then `APPLY_SHAPESHIFT`

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `wildShape.uses.current >= 1` |
| 2. Opens Popup | Beast selection UI with known forms |
| 3. Select Beast | Player chooses from known forms (filtered by CR/level) |
| 4. Resource Cost | Decrements Wild Shape uses by 1 |
| 5. Action Cost | Uses **Bonus Action** |
| 6. Store Original | Saves original stats to `shapeshiftStates[characterId]` |
| 7. Apply Form | Character gains beast's physical stats, HP, attacks |
| 8. Grant Temp HP | Adds `level` temp HP on top of beast HP |
| 9. Token Update | Visual token changes to beast form |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: AI may prioritize Wild Shaped druid as tank, or ignore if beast HP is low

---

### Revert Wild Shape Button ↩️

**Location**: DruidResourceDisplay (when transformed)  
**Action**: `REVERT_SHAPESHIFT` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Ends Wild Shape immediately |
| 2. Restore Stats | Returns to original Druid stats from `shapeshiftStates` |
| 3. HP Calculation | If beast HP dropped to 0, overflow damage applies |
| 4. Clear State | Removes shapeshift state entry |
| 5. Token Update | Visual token returns to Druid form |

**Dice Rolled**: None  
**Enemy Save**: None  
**Overflow Damage**: If beast took 20 damage when at 5 HP, Druid takes 15 damage

---

### Circle of Stars: Starry Form Button ⭐

**Location**: DruidResourceDisplay (Stars subclass)  
**Action**: `ACTIVATE_STARRY_FORM` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Uses Wild Shape use OR spell slot |
| 2. Select Constellation | Archer, Chalice, or Dragon |
| 3. Apply Form | Gains luminous starlight appearance |
| 4. Duration | 10 minutes |
| 5. Effect Based on Form | (see below) |

**Starry Form Effects**:
| Form | Effect | Dice/Save |
|------|--------|-----------|
| Archer | Bonus Action: 60ft ranged attack | 1d8+WIS Radiant (attack roll) |
| Chalice | Heal self or ally when casting heal spell | 1d8+WIS (no save, bonus healing) |
| Dragon | Min 10 on Concentration/INT/WIS checks | None |

**Level 10 Twinkling**:
| Form | Upgrade |
|------|---------|
| Archer | +Prof to damage |
| Chalice | Also heal target of any spell |
| Dragon | Fly 20ft at end of turn |

**Dice Rolled**: Archer: 1d8+WIS attack; Chalice: 1d8+WIS heal  
**Enemy Save**: None (Archer is attack roll)  
**AI Reaction**: None specific

---

### Circle of the Moon: Combat Wild Shape 🌙

**Location**: DruidResourceDisplay (Moon subclass)  
**Action**: Enhanced Wild Shape behavior

| Step | What Happens |
|------|--------------|
| 1. Higher CR | Can transform into CR 1 beasts (CR 2 at level 6) |
| 2. Heal in Form | Magic Action: Spend spell slot to heal |
| 3. Heal Amount | `1d8 × slot level` HP while transformed |

**Dice Rolled**: 1d8 per slot level (healing in form)  
**Enemy Save**: None  
**AI Reaction**: AI recognizes Moon Druid as high-HP threat

---

### Wild Resurgence (Level 5+) 🔄

**Location**: DruidResourceDisplay (when 0 Wild Shape uses)  
**Action**: `USE_WILD_RESURGENCE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | Wild Shape uses at 0 |
| 2. Spend Slot | Expends one spell slot |
| 3. Regain Use | Regains 1 Wild Shape use |
| 4. Once per LR | Can only do this once per Long Rest |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: None

---

## Wild Shape Combat Mechanics

### Beast Form Attack Sequence

| Step | What Happens |
|------|--------------|
| 1. Select Beast Attack | Choose from beast's attack options |
| 2. Attack Roll | `1d20 + beast's attack modifier` |
| 3. On Hit | Roll beast's damage dice |
| 4. Apply Damage | Target takes damage |
| 5. Special Effects | Some beasts have knockdown, grapple, etc. |

**Common Beast Attacks**:
| Beast | Attack | Damage | Special |
|-------|--------|--------|---------|
| Wolf | Bite | 2d4+2 | STR save or prone |
| Brown Bear | Multiattack | Bite 1d8+4, Claws 2d6+4 | None |
| Giant Spider | Bite | 1d8+3 + 2d8 poison | CON save or poisoned |

### Beast Form Damage Reception

| Step | What Happens |
|------|--------------|
| 1. Take Damage | Beast form HP reduced |
| 2. If 0 HP | Form ends automatically |
| 3. Overflow | Excess damage applies to Druid |
| 4. Revert | Return to Druid form (see above) |

---

## AI Implementation Details

`NewAIController.js` handles the following Druid-related logic:

```js
// Wild Shape form recognition
if (target.shapeshiftStates?.[target.id]) {
  // Target is in Wild Shape
  const formHp = target.shapeshiftStates[target.id].transformedForm?.currentHp;
  // If beast HP is low, prioritize - will force revert
  if (formHp < 10) {
    targetPriority += 1;
  }
  // If beast HP is high, deprioritize (tank)
  if (formHp > 30) {
    targetPriority -= 1;
  }
}

// Starry Form effects
if (druid.starryForm === 'dragon') {
  // Cannot break concentration easily
  concentrationDC = Math.max(10, concentrationDC);
}

// Beast attack special effects
if (attackResult.special === 'knockdown') {
  // STR save or prone
  const saveRoll = rollD20() + target.strSave;
  if (saveRoll < attackResult.saveDC) {
    target.conditions.push('prone');
  }
}
```

## Data Structure
```js
wildShape: {
  uses: { max: 2, current: 2, reset: 'shortRest' },
  knownForms: ['wolf', 'brown-bear', 'giant-spider', 'riding-horse'],
  currentForm: null
},
shapeshiftStates: {
  [characterId]: {
    transformType: 'wildShape',
    originalStats: { hp, ac, speed, ... },
    transformedForm: { name, hp, maxHp, ac, attacks, ... },
    startTime: timestamp,
    duration: levelHours
  }
},
starryForm: {
  active: false,
  constellation: null, // 'archer' | 'chalice' | 'dragon'
  startRound: null
}
```

---
Next: Paladin MD.
