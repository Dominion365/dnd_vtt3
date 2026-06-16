# XPHB Ranger Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Hunter's Mark uses, half-caster spells.

## Base Class Features (All Levels)

### Level 1: Spellcasting
- **Prepared Spells**: Half level (rounded up)
- WIS ability
- Druidic Focus
- Change 1/LR

### Level 1: Favored Enemy (Hunter's Mark always prepared)
Uses (cast no slot):
| Level | Uses/LR |
|-------|---------|
| 1     | 2       |
| 9     | 3       |
| 13    | ∞       |

**Level 13 Relentless Hunter**: Damage no break Concentration.

**Level 17 Precise Hunter**: Adv attacks vs marked.

**Level 20 Foe Slayer**: d10 damage die.

### Level 1: Weapon Mastery
2 proficient weapons. Change LR.

### Level 2: Deft Explorer
**Expertise** 1 skill. **Languages** 2.

**Level 9 Expertise** 2 more skills.

### Level 2: Fighting Style (Feat choice)
Fighting Style or Druidic Warrior (+2 Druid cantrips).

### Level 6: Roving
+10ft speed (no Heavy), Climb/Swim = speed.

### Level 10: Tireless
**Temp HP** (Magic, WIS mod uses/LR): 1d8 + WIS
**Exhaustion** -1 SR.

### Level 14: Nature's Veil (Bonus, WIS mod uses/LR)
Invisible until end next turn.

### Level 18: Feral Senses
Blindsight 30ft.

## Spell Slots Table
Half-caster progression.

### Level 3: Ranger Subclass (Popup: 4 options)

### Level 4/8/12/16: ASI/Feat

### Level 5: Extra Attack

## Subclasses (Level 3 Popup)

### Beast Master
- **3**: Ranger's Companion (summon beast, acts independently)
- **7**: Exceptional Training (Bonus attack, skills)
- **11**: Bestial Fury (multiattack)
- **15**: Share Spells (target companion)

### Fey Wanderer
- **3**: Fey Wanderer Magic, Dreadful Strikes (+1d4 psy vs charmed/frightened)
- **7**: Otherworldly Glamour (Adv CHA checks)
- **11**: Beguiling Twist (reaction charm save disadv)
- **15**: Misty Wanderer (teleport 60ft misty step 1/LR)

### Gloom Stalker
- **3**: Gloom Stalker Magic, Umbral Sight (inv visible dark), Dread Ambusher (+WIS first turn init dmg/speed)
- **7**: Iron Mind (WIS save prof)
- **11**: Stalker's Flurry (miss → extra attack)
- **15**: Shadowy Dodge (reaction disadv attack)

### Hunter
- **3**: Hunter's Prey (Colossus Slayer/ Giant Killer/ Horde Breaker)
- **7**: Defensive Tactics (Escape/ Multiattack Defense/ Steelwill)
- **11**: Superior Hunter's Prey
- **15**: Superior Hunter's Defense

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Hunter's Mark | Bonus/Action | Uses available |

## Player Input Popups
1. **Level 2**: Fighting Style choice
2. **Level 3**: Subclass choice
3. **Hunter's Mark**: Target selection
4. **Hunter**: Prey/Defense choice at levels

**Popup Specs**: Moveable, resizable, top HUD 180° rotate.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Hunter's Mark Button 🎯

**Location**: RangerResourceDisplay compact view  
**Action**: `CAST_HUNTERS_MARK` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `favoredEnemy.uses.current >= 1` (or unlimited at 13+) |
| 2. Target Selection | Select one enemy within 90ft |
| 3. Resource Cost | Decrements Favored Enemy uses (free at 13+) |
| 4. Action Cost | Uses **Bonus Action** |
| 5. Mark Target | Sets `huntersMark.targetId` |
| 6. Concentration | Requires Concentration (1 hour) |
| 7. UI Update | Marked target gets visual indicator |

**On Each Hit vs Marked Target**:
| Step | What Happens |
|------|--------------|
| 1. Hit Confirmed | Attack hits marked target |
| 2. Bonus Damage | Roll `1d6` (or `1d10` at level 20) |
| 3. Apply Damage | Add bonus damage to weapon damage |

**Dice Rolled**: 1d6 extra per hit (1d10 at level 20)  
**Enemy Save**: None  
**AI Reaction**: AI may try to break Ranger's concentration

---

### Move Hunter's Mark Button 🔄

**Location**: RangerResourceDisplay (when mark target drops to 0 HP)  
**Action**: `MOVE_HUNTERS_MARK` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | Marked target drops to 0 HP |
| 2. Popup | "Move Hunter's Mark?" prompt |
| 3. Target Selection | Select new target within 90ft |
| 4. Action Cost | Uses **Bonus Action** |
| 5. No Resource Cost | Free to move (Concentration continues) |
| 6. Mark Transfer | `huntersMark.targetId` updated |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: None

---

### Tireless Button 💪 (Level 10+)

**Location**: RangerResourceDisplay  
**Action**: `USE_TIRELESS` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `tireless.uses.current >= 1` |
| 2. Resource Cost | Decrements Tireless uses |
| 3. Action Cost | Uses **Magic Action** |
| 4. Roll Temp HP | `1d8 + WIS modifier` |
| 5. Apply Temp HP | Sets character's temporary HP |

**Dice Rolled**: 1d8 + WIS temp HP  
**Enemy Save**: None  
**AI Reaction**: None

---

### Nature's Veil Button 👻 (Level 14+)

**Location**: RangerResourceDisplay  
**Action**: `NATURES_VEIL` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `naturesVeil.uses.current >= 1` |
| 2. Resource Cost | Decrements Nature's Veil uses |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Apply Invisibility | Adds `'invisible'` condition |
| 5. Duration | Until end of your next turn |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**:
- AI cannot target invisible creatures directly
- AI may use AoE attacks
- Attacks against invisible have **Disadvantage**

---

### Beast Master: Command Companion 🐻

**Location**: RangerResourceDisplay (Beast Master subclass)  
**Action**: `COMMAND_COMPANION` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Opens companion action menu |
| 2. Select Action | Attack, Dash, Disengage, Dodge, Help |
| 3. Action Cost | Uses Ranger's **Bonus Action** |
| 4. Execute Action | Companion performs chosen action |
| 5. Level 11+ | Companion gets multiattack |

**Companion Attack Roll**: `1d20 + prof + beast's attack mod`  
**Companion Damage**: Beast's damage dice  
**Enemy Save**: Varies by beast attack  
**AI Reaction**: AI may target companion as threat

---

### Gloom Stalker: Dread Ambusher ⚡

**Location**: Automatic on first turn  
**Action**: `DREAD_AMBUSHER` dispatch (automatic)

| Step | What Happens |
|------|--------------|
| 1. Trigger | First turn of combat |
| 2. Speed Bonus | +10ft movement this turn |
| 3. Initiative Bonus | +WIS to initiative roll |
| 4. Extra Attack | One additional attack (Attack action) |
| 5. Bonus Damage | +2d8 damage if extra attack hits |

**Dice Rolled**: Extra attack: normal + 2d8  
**Enemy Save**: None  
**AI Reaction**: None (surprise burst damage)

---

### Hunter: Colossus Slayer 💥

**Location**: Automatic on hit  
**Action**: Applied automatically (once per turn)

| Step | What Happens |
|------|--------------|
| 1. Trigger | Hit creature below max HP |
| 2. Check Once/Turn | Only first qualifying hit |
| 3. Bonus Damage | +1d8 damage |

**Dice Rolled**: 1d8 extra (once per turn)  
**Enemy Save**: None  
**AI Reaction**: None

---

### Fey Wanderer: Dreadful Strikes 💜

**Location**: Applied automatically on hits  
**Action**: Applied automatically

| Step | What Happens |
|------|--------------|
| 1. Trigger | Hit with weapon attack |
| 2. Bonus Damage | +1d4 Psychic (once per target per turn) |
| 3. Against Charmed/Frightened | Bonus damage increases |

**Dice Rolled**: 1d4 Psychic per target per turn  
**Enemy Save**: None  
**AI Reaction**: None

---

## AI Implementation Details

`NewAIController.js` handles the following Ranger-related logic:

```js
// Hunter's Mark tracking
if (ranger.huntersMark?.targetId === target.id) {
  // This target is marked
  // Ranger deals +1d6 on hits
  bonusDamage.push({ dice: '1d6', type: 'huntersMark' });
}

// Level 17 Precise Hunter
if (ranger.level >= 17 && ranger.huntersMark?.targetId === target.id) {
  attackRoll.advantage = true;
}

// Invisible (Nature's Veil)
if (target.conditions?.includes('invisible')) {
  // Cannot target directly
  canDirectTarget = false;
  // Attacks have disadvantage
  attackRoll.disadvantage = true;
}

// Break concentration targeting
if (ranger.concentration === 'huntersMark' && ranger.hp < ranger.maxHp * 0.3) {
  // Focus low-HP ranger to break mark
  targetPriority += 1;
}

// Beast Master companion
if (companion.hp > 0) {
  // Companion acts on Ranger's initiative
  // Can be targeted
  if (companion.isThreat) {
    targetPriority += 0.5;
  }
}

// Gloom Stalker invisibility in darkness
if (ranger.subclass === 'gloomStalker' && lighting === 'dark') {
  // Cannot see Gloom Stalker
  canSee = false;
}
```

## Data Structure
```js
favoredEnemy: { 
  uses: { max: 2, current: 2, reset: 'longRest' } // Unlimited at 13+
},
huntersMark: {
  targetId: null,
  active: false,
  damageDie: 'd6' // d10 at level 20
},
tireless: {
  uses: { max: wisMod, current: wisMod, reset: 'longRest' }
},
naturesVeil: {
  uses: { max: wisMod, current: wisMod, reset: 'longRest' }
},
companion: { // Beast Master
  id: null,
  hp: 0,
  maxHp: 0,
  attacks: [],
  actedThisTurn: false
},
dreadAmbusher: { // Gloom Stalker
  usedThisCombat: false
}
```

---
Next: Rogue MD.
